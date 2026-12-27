import { createRenderEffect, createSignal, flush, mapArray, onCleanup, runWithOwner, untrack, type Accessor, type Element } from "solid-js";
import { truncateText, type Direction } from "@tv-ui/core";
import type { HostAdapter, HostFile, HostKeyEvent, HostNode, HostPasteData, HostRightClick, PointerOptions, TextFont, TextInputHandle, TextInputSession, ViewportScale } from "@tv-ui/base";
import { TestNode, type TestNodeKind } from "./node";

/** A platform text entry the test adapter opened: what a field asked for, and what it holds now. */
export interface TestTextInput {
  session: TextInputSession;
  value: string;
  selectionStart: number;
  selectionEnd: number;
  masked: boolean;
  open: boolean;
  /** Types `text` as an on-screen keyboard or an input method would: over the selection, through `onInput`. */
  input(text: string, options?: { composing?: boolean }): void;
  /**
   * Pastes `text` as the platform would: `onPaste` first, then `onInput` unless it was handled.
   * With `files`, `onPaste` gets them too, as an adapter that hands files over does.
   */
  paste(text: string, files?: HostFile[]): void;
  /** Closes it from the platform's side, as dismissing an on-screen keyboard does. */
  dismiss(): void;
}

/** Modifiers of a key sent with {@link TestHost.keyDown}. */
export type TestKeyModifiers = Partial<Pick<HostKeyEvent, "shift" | "ctrl" | "alt" | "meta" | "repeat">>;

/**
 * The test adapter's text measurement: half the font size per character (code point). Simple to
 * reason about in a test: "abc" at fontSize 20 is 30 wide.
 */
export const testMeasureText = (text: string, font: TextFont) => [...text].length * (font.fontSize ?? 30) * 0.5;

/** The test adapter plus what a test reads and drives: focus, keys, speech and pointer calls. */
export interface TestHost extends HostAdapter {
  focused: Accessor<TestNode | null>;
  setFocused(node: TestNode | null): void;
  /** Everything `announce` was asked to speak, in order. */
  spoken: string[];
  /** The options of every `usePointer` call. */
  pointers: PointerOptions[];
  /**
   * A remote key: the focused node's `onKeyDown` sees it first; unless it consumes it, Enter presses
   * the focused node and an arrow moves focus in the nearest list along it.
   */
  key(key: "enter" | Direction): boolean;
  /**
   * Any key, by its keyboard `key` ("a", "Backspace", "ArrowLeft", "Back"…), to the focused node's
   * `onKeyDown`; an unconsumed Enter or arrow then acts as {@link key}. Settles updates after it.
   */
  keyDown(key: string, modifiers?: TestKeyModifiers): boolean;
  /** Each character of `text` as a {@link keyDown}. */
  type(text: string): void;
  /** Every text entry `openTextInput` opened, in order; the last one is the current one. */
  textInputs: TestTextInput[];
  /** The text entry open now, or undefined. */
  readonly textInput: TestTextInput | undefined;
  /**
   * The platform clipboard: what `clipboard.writeText` wrote and `clipboard.read` returns. Set
   * `clipboardDenied` to make both refuse, as a browser without permission does.
   */
  clipboardData: HostPasteData;
  clipboardDenied: boolean;
  /** The image nodes mounted now, in the order they mounted. Drive them with `load()` and `fail()`. */
  readonly images: TestNode[];
  /** The overlays mounted now, in the order they opened. */
  readonly overlays: TestNode[];
  /** A pointer press on the stage outside every node (empty space): each overlay hears `onPressOutside`. */
  pressOutside(): void;
  /**
   * A right click at (`x`, `y`) on the stage over `node` (none: empty space) that nothing there took: the
   * `onRightClick` listeners hear it. Returns whether one took it. A node's own is {@link TestNode.contextMenu}.
   */
  rightClick(x: number, y: number, node?: TestNode): boolean;
  /** The frame clock's time, in milliseconds: it moves only through {@link advance}. */
  time: number;
  /** Lets `ms` milliseconds pass on the frame clock, one frame per `step` (default 16), then settles updates. */
  advance(ms: number, step?: number): void;
  /** How many callbacks the frame clock calls now: 0 once no animation runs. */
  readonly frameListeners: number;
  /** Sets what `reducedMotion` reports, as a platform's accessibility setting would. */
  setReducedMotion(reduced: boolean): void;
  /** Gives the stage another size, which `viewport()` reports; the scale it was given is {@link viewportScale}. */
  setViewport(width: number, height: number, scale?: ViewportScale): void;
  /** The scale and pixel ratio last given to `setViewport`. */
  viewportScale: ViewportScale | undefined;
  /** The cursor currently held by `setCursor`, or `""`. */
  cursor: string;
  /** Tells `onScroll` listeners that `list` scrolled or laid out. */
  notifyScroll(list?: HostNode): void;
}

const KEY_NAMES: Record<"enter" | Direction, string> = { enter: "Enter", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
const DIRECTIONS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** A fresh test adapter; each test gets its own focus and speech. */
export function createTestHost(): TestHost {
  const [focused, setFocusedSignal] = createSignal<TestNode | null>(null);
  const setFocused = (node: TestNode | null) => {
    const previous = focused();
    if (previous === node) return;
    setFocusedSignal(() => node);
    // Tests read focus right after a key: settle the write now, as a real focus engine does.
    flush();
    previous?.props.onFocusChange?.(false);
    node?.props.onFocusChange?.(true);
    // Focus scopes hear focus leave and enter them, as every node of a focus path does.
    const scopes = (n: TestNode | null) => {
      const out: TestNode[] = [];
      for (let p = n; p; p = p.parent) if (p.kind === "scope") out.push(p);
      return out;
    };
    const before = scopes(previous);
    const after = scopes(node);
    for (const s of before) if (!after.includes(s)) s.props.onFocusWithin?.(false);
    for (const s of after) if (!before.includes(s)) s.props.onFocusWithin?.(true);
    // Lists with `fixedFocus`: the ones the focus left report no place; the ones it is in hold it at their slot.
    const lists = (n: TestNode | null) => {
      const out: [TestNode, number][] = [];
      for (let child = n, p = n?.parent ?? null; child && p; child = p, p = p.parent) if (p.fixedSlot() !== null) out.push([p, p.children.indexOf(child)]);
      return out;
    };
    const held = lists(node);
    for (const [list] of lists(previous)) if (!held.some(([l]) => l === list)) list.props.onFocusPlace?.(null);
    for (const [list, index] of held) list.holdFocus(index, instantFocus, node!, stillFocus);
    flush();
  };
  // Set while `focus(node, { instant: true })` gives the focus.
  let instantFocus = false;
  // Set while `focus(node, { scroll: false })` gives the focus: no list moves.
  let stillFocus = false;

  const [reducedMotion, setReducedMotion] = createSignal(false);
  const [viewportSignal, setViewportSignal] = createSignal({ width: 1920, height: 1080 });
  const globalScopes: TestNode[] = [];
  const frameCallbacks = new Set<(time: number) => void>();
  const scrollListeners = new Set<(lists?: readonly TestNode[]) => void>();
  const dirtyLists = new Set<TestNode>();
  let scrollQueued = false;
  const notifyScroll = (list?: HostNode) => {
    if (list) dirtyLists.add(list as TestNode);
    if (scrollQueued || scrollListeners.size === 0) return;
    scrollQueued = true;
    queueMicrotask(() => {
      scrollQueued = false;
      const batch = dirtyLists.size ? [...dirtyLists] : undefined;
      dirtyLists.clear();
      scrollListeners.forEach((fn) => fn(batch));
    });
  };

  // A host component reads its setup props (ref, autofocus, onLayout, onMount) once, as it is made.
  const node = (kind: TestNodeKind) => (props: Record<string, any>) => untrack(() => makeNode(kind, props));
  const makeNode = (kind: TestNodeKind, props: Record<string, any>, children: () => unknown = () => props.children) => {
    const created = new TestNode(kind, props, host, children);
    if (kind === "image") {
      host.images.push(created);
      onCleanup(() => host.images.splice(host.images.indexOf(created), 1));
    }
    // A backdrop here draws nothing, as if its blur were drawn: it says so once mounted.
    if (kind === "backdrop" && props.onActive) queueMicrotask(() => props.onActive(props.enabled !== false, null));
    if (kind === "overlay") {
      host.overlays.push(created);
      if (props.onMount) queueMicrotask(() => props.onMount());
      onCleanup(() => host.overlays.splice(host.overlays.indexOf(created), 1));
      // Not in the tree a renderer observes: observe it here, so its content is made and kept up to date.
      const visit = (n: TestNode): void => n.children.forEach(visit);
      createRenderEffect(
        () => visit(created),
        () => {},
      );
    }
    if (kind === "scope" && props.global) {
      globalScopes.push(created);
      onCleanup(() => {
        const i = globalScopes.indexOf(created);
        if (i >= 0) globalScopes.splice(i, 1);
      });
    }
    if (typeof props.ref === "function") props.ref(created);
    if (props.autofocus) queueMicrotask(() => created.focus());
    // There is no layout pass: a box with onLayout hears its own position and size, once.
    if (props.onLayout) queueMicrotask(() => created.layout({}));
    // A focused node that unmounts drops focus, after the cleanup: Solid refuses writes inside one.
    onCleanup(() =>
      queueMicrotask(() => {
        const current = focused();
        if (current && created.contains(current)) setFocused(null);
      }),
    );
    return created as unknown as Element;
  };

  const rightClicks = new Set<(event: HostRightClick) => boolean | void>();
  const host: TestHost = {
    name: "test",
    Overlay: node("overlay") as HostAdapter["Overlay"],
    bounds: (target) => (target as TestNode).bounds(),
    clipboard: {
      async writeText(text) {
        if (host.clipboardDenied) return false;
        host.clipboardData = { text, files: [] };
        return true;
      },
      async read() {
        return host.clipboardDenied ? null : host.clipboardData;
      },
    },
    FocusScope: node("scope") as HostAdapter["FocusScope"],
    viewport: () => viewportSignal(),
    viewportScale: undefined,
    setViewport(width: number, height: number, scale?: ViewportScale) {
      host.viewportScale = scale;
      runWithOwner(null, () => setViewportSignal({ width, height }));
      flush();
    },
    cursor: "",
    setCursor(cursor?: string) {
      host.cursor = cursor ?? "";
    },
    isEditingText: () => !!host.textInput,
    activeNode: () => focused(),
    hasFocusable: (node) => (node as TestNode).hasFocusable(),
    parentNode: (node) => (node as TestNode).parent,
    childNodes: (node) => (node as TestNode).children,
    isHidden: (node) => !!(node as TestNode).props.hidden,
    layerOf(node) {
      let n = node as TestNode | null;
      while (n && n.kind !== "overlay") n = n.parent;
      return n;
    },
    onScroll(callback) {
      scrollListeners.add(callback as (lists?: readonly TestNode[]) => void);
      return () => void scrollListeners.delete(callback as (lists?: readonly TestNode[]) => void);
    },
    listState(node) {
      const n = node as TestNode;
      if (!n.orientation) return null;
      return untrack(() => ({ offset: n.scrollOffset, max: n.scrollMax, selected: n.selected }));
    },
    restoreList(node, state) {
      const n = node as TestNode;
      if (!n.orientation) return false;
      return untrack(() => {
        const max = n.scrollMax;
        let offsetDone = true;
        if (state.offset !== undefined) {
          const target = Math.max(0, state.offset);
          const clamped = Math.min(target, max);
          if (Math.abs(clamped - n.scrollOffset) >= 0.5) {
            n.scrollOffset = clamped;
            notifyScroll(n);
          }
          offsetDone = max >= target - 1;
        }
        let selectedDone = true;
        // A list whose `selected` the app sets keeps the app's index, as under the renderer adapters.
        if (state.selected !== undefined && n.props.selected === undefined) {
          const want = Math.max(0, state.selected);
          const count = n.children.length;
          if (count > want) n.setSelected(want);
          else if (want === 0) n.setSelected(0);
          else {
            if (count > 0) n.setSelected(count - 1);
            selectedDone = false;
          }
        }
        return offsetDone && selectedDone;
      });
    },
    notifyScroll,
    Box: node("box"),
    // Text cut by `maxLines` as every adapter cuts it (truncateText), measured by testMeasureText.
    Text: (props: Record<string, any>) =>
      untrack(() =>
        makeNode("text", props, () => {
          const c = props.children;
          if ((typeof c !== "string" && typeof c !== "number") || !props.width || !props.maxLines || props.truncate === "word") return c;
          return truncateText(String(c), props.width, props.maxLines, (s) => testMeasureText(s, props));
        }),
      ),
    Image: node("image") as HostAdapter["Image"],
    LiveTexture: node("live") as unknown as HostAdapter["LiveTexture"],
    Backdrop: node("backdrop") as unknown as HostAdapter["Backdrop"],
    Focusable: node("focusable"),
    List: node("list"),
    VirtualList: (props) => {
      // Every item is mounted: there is no screen to fill, so no window to keep.
      const items = mapArray(
        () => props.each || [],
        (item, index) => props.children(() => item, index),
      );
      const created = new TestNode("virtual", props as Record<string, any>, host, items);
      untrack(() => {
        if (typeof (props as { ref?: unknown }).ref === "function") (props as { ref: (n: TestNode) => void }).ref(created);
        if (props.autofocus) queueMicrotask(() => created.focus());
      });
      return created as unknown as Element;
    },
    usePointer(options) {
      host.pointers.push(options);
    },
    announce(message) {
      host.spoken.push(message);
    },
    // No animations here: an instant focus is the same move, reported as instant to a focus mask.
    focus(target, options) {
      instantFocus = !!options?.instant;
      stillFocus = options?.scroll === false;
      try {
        (target as TestNode).focus();
      } finally {
        instantFocus = false;
        stillFocus = false;
      }
    },
    measureText: testMeasureText,
    openTextInput(session) {
      let composing = false;
      const entry: TestTextInput = {
        session,
        value: session.value,
        selectionStart: session.selectionStart,
        selectionEnd: session.selectionEnd,
        masked: !!session.masked,
        open: true,
        input(text, options = {}) {
          if (!entry.open || session.readOnly) return;
          entry.value = entry.value.slice(0, entry.selectionStart) + text + entry.value.slice(entry.selectionEnd);
          entry.selectionStart = entry.selectionEnd = entry.selectionStart + text.length;
          composing = !!options.composing;
          session.onInput(entry.value, entry.selectionStart, entry.selectionEnd, composing);
          flush();
        },
        paste(text, files) {
          if (session.onPaste?.(text, files ? { text, files } : undefined) === true) return;
          if (text) entry.input(text);
        },
        dismiss() {
          entry.open = false;
          session.onClose?.();
          flush();
        },
      };
      host.textInputs.push(entry);
      const handle: TextInputHandle = {
        update(value, selectionStart, selectionEnd, options) {
          Object.assign(entry, { value, selectionStart, selectionEnd, masked: options?.masked ?? entry.masked });
        },
        commit() {
          if (!composing) return;
          composing = false;
          session.onInput(entry.value, entry.selectionStart, entry.selectionEnd, false);
          flush();
        },
        close() {
          entry.open = false;
          // As the browser's: a word still being built is committed.
          if (composing) flush(() => session.onInput(entry.value, entry.selectionStart, entry.selectionEnd, (composing = false)));
        },
      };
      return handle;
    },
    focused,
    setFocused,
    spoken: [],
    pointers: [],
    textInputs: [],
    clipboardData: { text: "", files: [] },
    clipboardDenied: false,
    overlays: [],
    images: [],
    time: 0,
    frames(callback) {
      frameCallbacks.add(callback);
      return () => void frameCallbacks.delete(callback);
    },
    reducedMotion,
    setReducedMotion(reduced) {
      setReducedMotion(reduced);
      flush();
    },
    get frameListeners() {
      return frameCallbacks.size;
    },
    advance(ms, step = 16) {
      const end = host.time + ms;
      while (host.time < end) {
        host.time = Math.min(end, host.time + step);
        for (const callback of [...frameCallbacks]) callback(host.time);
        flush();
      }
    },
    pressOutside() {
      for (const overlay of [...host.overlays]) overlay.props.onPressOutside?.();
      flush();
    },
    onRightClick(listener) {
      rightClicks.add(listener);
      return () => void rightClicks.delete(listener);
    },
    rightClick(x, y, node) {
      const event: HostRightClick = {
        x,
        y,
        node: (node ?? null) as HostRightClick["node"],
        href: node?.props.href,
        retry: () => host.rightClick(x, y, node),
      };
      const taken = [...rightClicks].some((listener) => listener(event) === true);
      flush();
      return taken;
    },
    get textInput() {
      const last = host.textInputs[host.textInputs.length - 1];
      return last?.open ? last : undefined;
    },
    key(key) {
      return host.keyDown(KEY_NAMES[key]);
    },
    keyDown(key, modifiers = {}) {
      const event: HostKeyEvent = { key, shift: false, ctrl: false, alt: false, meta: false, repeat: false, ...modifiers };
      const current = focused();
      if (!current) {
        let handled = false;
        for (let i = globalScopes.length - 1; i >= 0; i--) {
          const scope = globalScopes[i]!;
          if (scope.props.ignoreWhileEditing !== false && host.isEditingText?.()) continue;
          if (scope.props.onKeyDown?.(event) === true) {
            handled = true;
            break;
          }
        }
        flush();
        return handled;
      }
      let handled = current.disabled ? false : current.props.onKeyDown?.(event) === true;
      if (!handled && key === "Enter" && current.kind === "focusable") {
        current.press();
        handled = true;
      } else if (!handled) {
        // Up the tree, as a focus engine bubbles a key: a list moves along it, a focus scope hears
        // what is left (and with `trap` keeps the arrows), and an overlay's content ends there.
        const direction = DIRECTIONS[key];
        for (let n = current.parent; n && !handled; n = n.parent) {
          if (direction && n.move(direction)) handled = true;
          else if (n.kind === "scope") {
            const skip = (n.props.ignoreWhileEditing ?? !!n.props.global) && !!host.isEditingText?.();
            handled = (!skip && n.props.onKeyDown?.(event) === true) || (!!direction && !!n.props.trap);
          }
          if (n.kind === "overlay") break;
        }
      }
      flush();
      return handled;
    },
    type(text) {
      for (const ch of text) host.keyDown(ch);
    },
  };
  return host;
}
