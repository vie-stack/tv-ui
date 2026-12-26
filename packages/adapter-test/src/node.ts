import { children as resolveChildren, createRenderEffect, createSignal, flush, untrack, type Accessor } from "solid-js";
import { listStep, nextListIndex, type Direction, type Orientation } from "@tv-ui/core";
import type { BoxStyle, HostLayout, HostPointerEvent, StateName } from "@tv-ui/base";
import type { TestHost } from "./adapter";

export type TestNodeKind = "box" | "text" | "focusable" | "list" | "virtual" | "overlay" | "scope" | "image" | "live" | "backdrop";

const STATE_ORDER: StateName[] = ["$focus", "$pressed", "$disabled"];

/**
 * What a host component of the test adapter renders: its kind, its live props, its resolved
 * children and, for focusables and lists, a place in the test focus engine.
 */
export class TestNode {
  parent: TestNode | null = null;
  readonly #children: Accessor<unknown>;
  readonly #selected: Accessor<number>;
  readonly #setSelected: (index: number) => void;

  constructor(
    readonly kind: TestNodeKind,
    readonly props: Record<string, any>,
    readonly host: TestHost,
    children: () => unknown,
  ) {
    this.#children = resolveChildren(children as () => any);
    const [selected, setSelected] = createSignal<number>(untrack(() => props.selected as number | undefined) ?? 0, { ownedWrite: true });
    this.#selected = selected;
    this.#setSelected = setSelected;
    // A list's `selected` is where focus enters it, and follows its prop when the prop changes, as a
    // renderer's node property does: a change of the prop moves it there, as a move does.
    if (kind === "list" || kind === "virtual") {
      let first = true;
      createRenderEffect(
        () => props.selected as number | undefined,
        (index) => {
          if (!first && index !== undefined) setSelected(index);
          first = false;
        },
      );
    }
  }

  /** Child nodes, in order. Strings and numbers (text content) are left out; see {@link text}. */
  get children(): TestNode[] {
    const out = this.#flat().filter((c): c is TestNode => c instanceof TestNode);
    for (const child of out) child.parent = this;
    return out;
  }

  /** The text of a text node: its children joined. */
  get text(): string {
    return this.#flat()
      .filter((c) => typeof c === "string" || typeof c === "number")
      .join("");
  }

  #flat(): unknown[] {
    const value = this.#children();
    return (Array.isArray(value) ? value.flat(Infinity) : [value]).filter((c) => c != null && c !== false && c !== true);
  }

  /**
   * The states the node is in now: `$focus` from the focus engine, the rest from props, plus its
   * parent's when the parent has `forwardStates` (a card's artwork takes the card's focus look), as
   * the renderers' adapters do.
   */
  get states(): Set<StateName> {
    const states = new Set<StateName>();
    if (this.host.focused() === this) states.add("$focus");
    if (this.props.states?.$pressed) states.add("$pressed");
    if (this.disabled) states.add("$disabled");
    if (this.parent?.props.forwardStates) for (const state of this.parent.states) states.add(state);
    return states;
  }

  /**
   * A style property as the node shows it now: the base `style`, then props set directly,
   * then the `style` override of each state the node is in ($focus, $pressed, $disabled).
   */
  get<K extends keyof BoxStyle>(key: K): BoxStyle[K] {
    const style = this.props.style ?? {};
    let value = this.props[key] !== undefined ? this.props[key] : style[key];
    const states = this.states;
    for (const state of STATE_ORDER) if (states.has(state) && style[state]?.[key] !== undefined) value = style[state][key];
    return value;
  }

  get label(): string | undefined {
    return this.props.label;
  }

  get cursor(): string | undefined {
    return this.props.cursor;
  }

  get disabled(): boolean {
    return !!this.props.disabled || !!this.props.states?.$disabled;
  }

  get focusable(): boolean {
    return this.kind === "focusable" && !this.disabled;
  }

  get orientation(): Orientation | undefined {
    return this.kind === "list" || this.kind === "virtual" ? ((this.props.orientation as Orientation | undefined) ?? "horizontal") : undefined;
  }

  /** The selected child of a list. */
  get selected(): number {
    return this.#selected();
  }

  /** How far a list has scrolled along its axis, in stage pixels. */
  scrollOffset = 0;

  /** Sets the selected child index of a list (for `restoreList`). */
  setSelected(index: number): void {
    this.#setSelected(index);
  }

  /** Maximum scrollable offset of a list, from its children's sizes and gap against its viewport. */
  get scrollMax(): number {
    const o = this.orientation;
    if (!o) return 0;
    const sizeKey = o === "vertical" ? "height" : "width";
    const gap = typeof this.props.gap === "number" ? this.props.gap : 0;
    const kids = this.children;
    let content = 0;
    for (let i = 0; i < kids.length; i++) {
      const s = kids[i]!.get(sizeKey);
      content += typeof s === "number" ? s : 0;
      if (i > 0) content += gap;
    }
    const own = this.get(sizeKey);
    const viewport = typeof own === "number" ? own : o === "vertical" ? 1080 : 1920;
    // With `scrollPastEnd`, as far as it takes to bring the last child to the fixed slot.
    const slot = this.fixedSlot();
    const past = slot !== null && this.props.scrollPastEnd && kids.length ? this.#startOf(kids.length - 1) - this.#startOf(Math.min(slot, kids.length - 1)) : 0;
    return Math.max(0, content - viewport, past);
  }

  /** Enter: calls `onPress` unless disabled, as every adapter's Focusable does. */
  press(): void {
    if (this.kind === "focusable" && !this.disabled) this.props.onPress?.();
  }

  // The press in progress: its event fields, and whether onPointerDown took it.
  #press: { base: Omit<HostPointerEvent, "x" | "y">; taken: boolean } | null = null;

  /**
   * A pointer press at (`x`, `y`) in this node's own coordinates, as `usePointer` delivers one:
   * focuses it and calls `onPointerDown`. Returns whether that took the press. Nothing on a disabled
   * node. Options default to one mouse click without Shift.
   */
  pointerDown(x = 0, y = 0, options: Partial<Omit<HostPointerEvent, "x" | "y">> = {}): boolean {
    this.#pressOverlaysOutside();
    if (this.kind !== "focusable" || this.disabled) return false;
    if (this.host.focused() !== this) this.focus();
    const base = { clicks: 1, shift: false, pointerType: "mouse" as const, ...options };
    const taken = this.props.onPointerDown?.({ x, y, ...base }) === true;
    this.#press = { base, taken };
    flush();
    return taken;
  }

  /** The press moves to (`x`, `y`): `onPointerMove`, when the press was taken. Returns what it returned (whether it kept the move). */
  pointerMove(x: number, y: number, options: Partial<Omit<HostPointerEvent, "x" | "y">> = {}): boolean {
    const press = this.#press;
    if (!press?.taken) return false;
    const kept = this.props.onPointerMove?.({ x, y, ...press.base, ...options }) === true;
    flush();
    return kept;
  }

  /**
   * The press ends at (`x`, `y`): `onPointerUp` when the press was taken; otherwise, unless canceled,
   * the click presses the node (`onPress`).
   */
  pointerUp(x: number, y: number, options: { canceled?: boolean } = {}): void {
    const press = this.#press;
    this.#press = null;
    if (!press) return;
    if (press.taken) this.props.onPointerUp?.({ x, y, ...press.base, ...(options.canceled ? { canceled: true } : {}) });
    else if (!options.canceled) this.press();
    flush();
  }

  /**
   * A pointer click (or a tap, with `pointerType: "touch"`) at (`x`, `y`): {@link pointerDown}
   * then {@link pointerUp} at the same point. Without a taken press, it calls `onPress`.
   */
  click(x = 0, y = 0, options: Partial<Omit<HostPointerEvent, "x" | "y">> = {}): void {
    if (this.kind !== "focusable" || this.disabled) return;
    this.pointerDown(x, y, options);
    this.pointerUp(x, y);
  }

  /** A press here is outside every overlay that does not hold this node: they hear `onPressOutside`. */
  #pressOverlaysOutside(): void {
    for (const overlay of [...this.host.overlays]) if (!overlay.contains(this)) overlay.props.onPressOutside?.();
  }

  /**
   * A right click at (`x`, `y`) in this node's own coordinates: focuses it and calls `onContextMenu`; one
   * it does not take goes to the host's `onRightClick` listeners.
   * Returns whether that took it (the platform's own menu would not show).
   */
  contextMenu(x = 0, y = 0, options: Partial<Omit<HostPointerEvent, "x" | "y">> = {}): boolean {
    if (this.kind !== "focusable" || this.disabled) return false;
    if (this.props.onContextMenu && this.host.focused() !== this) this.focus();
    const taken = this.props.onContextMenu?.({ x, y, clicks: 1, shift: false, pointerType: "mouse", ...options }) === true;
    flush();
    const { x: left, y: top } = this.bounds();
    return taken || this.host.rightClick(left + x, top + y, this);
  }

  /** The pointer hovers at (`x`, `y`) without pressing (`onHover` and enclosing `FocusScope.onHoverWithin`), or leaves (`null`). */
  hover(at: ({ x: number; y: number } & Partial<Omit<HostPointerEvent, "x" | "y">>) | null): void {
    if (this.disabled) return;
    this.props.onHover?.(at ? { clicks: 0, shift: false, pointerType: "mouse", ...at } : null);
    for (let n = this.parent; n; n = n.parent) {
      if (n.kind === "scope") n.props.onHoverWithin?.(!!at, at ? this : undefined);
    }
    flush();
  }

  /**
   * Where the node is on the stage. The test adapter has no layout pass: each node sits at its own
   * `x` and `y` inside its parent, an overlay at the stage's origin.
   */
  bounds(): HostLayout {
    const own = this.#ownLayout();
    let x = own.x;
    let y = own.y;
    for (let n = this.parent; n && n.kind !== "overlay"; n = n.parent) {
      const p = n.#ownLayout();
      x += p.x;
      y += p.y;
    }
    return { x, y, width: own.width, height: own.height };
  }

  /**
   * Reports a layout to the node's `onLayout`, as an adapter's layout pass would. The test adapter
   * lays nothing out itself: at mount it reports the node's own `x`, `y`, `width` and `height`.
   */
  layout(layout: Partial<HostLayout>): void {
    const own = this.#ownLayout();
    this.props.onLayout?.({ ...own, ...layout });
    flush();
  }

  #ownLayout(): HostLayout {
    const n = (v: unknown) => (typeof v === "number" ? v : 0);
    const style = this.props.style ?? {};
    return {
      x: n(this.props.x ?? style.x),
      y: n(this.props.y ?? style.y),
      width: n(this.props.width ?? style.width),
      height: n(this.props.height ?? style.height),
    };
  }

  /** Gives this node focus; a list hands it to its selected child, a box to its first focusable. */
  focus(): boolean {
    const target = this.#entry();
    if (!target) return false;
    this.host.setFocused(target);
    return true;
  }

  #entry(top = true): TestNode | null {
    // Given focus itself, a disabled one takes it; looked for inside a box or a list, it is passed over.
    if (this.kind === "focusable") return top || !this.disabled ? this : null;
    const all = this.children;
    const kids = all.filter((c) => c.kind !== "overlay");
    if (this.orientation) {
      const selected = all[this.selected];
      const first = selected ? selected.#entry(false) : null;
      if (first) return first;
    }
    for (const child of kids) {
      const target = child.#entry(false);
      if (target) return target;
    }
    // A focus scope given focus with nothing focusable inside takes it itself, to hear Back.
    return top && this.kind === "scope" ? this : null;
  }

  /** Whether focusing this node lands on a focusable one: itself, or one inside. */
  hasFocusable(): boolean {
    return this.kind === "overlay" ? this.children.some((c) => c.#canTakeFocus()) : this.#canTakeFocus();
  }

  #canTakeFocus(): boolean {
    if (this.kind === "focusable") return !this.disabled;
    // An overlay is not part of its parent's navigation: it is drawn above the app.
    if (this.kind === "overlay") return false;
    return this.children.some((c) => c.#canTakeFocus());
  }

  /**
   * An image node's image arrives, as a platform's loader reports it: `onLoad` with its own size.
   * A plain box with a `src` (the blocks' artwork) hears its `onEvent.loaded` instead, as a renderer
   * sends it. The test adapter loads nothing itself: a test decides when an image loads or fails.
   */
  load(width = 100, height = 100): void {
    const events = this.#events();
    if (events) events.loaded?.(this, { type: "texture", dimensions: { width, height } });
    else this.props.onLoad?.({ width, height });
    flush();
  }

  /** An image node's image cannot load: `onError` (a plain box with a `src`: `onEvent.failed`). */
  fail(message = "image failed to load"): void {
    const events = this.#events();
    if (events) events.failed?.(this, new Error(message));
    else this.props.onError?.(new Error(message));
    flush();
  }

  /** A plain box's image events, or `undefined` for an image node; throws for anything else. */
  #events(): Record<string, ((...args: unknown[]) => void) | undefined> | undefined {
    if (this.kind === "image") return undefined;
    if (this.kind === "box" && "src" in this.props) return (this.props.onEvent ?? {}) as Record<string, ((...args: unknown[]) => void) | undefined>;
    throw new Error(`a ${this.kind} node is not an image`);
  }

  /** Moves focus inside this list one step in `direction`. False when the list does not move. */
  move(direction: Direction): boolean {
    const orientation = this.orientation;
    if (!orientation) return false;
    const step = listStep(orientation, direction);
    if (step === 0) return false;
    const kids = this.children;
    const focused = this.host.focused();
    const from = focused ? kids.findIndex((k) => k.contains(focused)) : this.selected;
    const next = nextListIndex({ count: kids.length, from, step, wrap: !!this.props.wrap, enabled: (i) => kids[i]!.#canTakeFocus() });
    if (next === null) return false;
    this.#setSelected(next);
    // A list with `fixedFocus` scrolls as the focus lands (`holdFocus`, from the host's focus change).
    if (this.props.scroll !== "none" && !this.fixedSlot()) {
      const sizeKey = orientation === "vertical" ? "height" : "width";
      const gap = typeof this.props.gap === "number" ? this.props.gap : 0;
      let start = 0;
      for (let i = 0; i < next; i++) {
        const s = kids[i]!.get(sizeKey);
        start += (typeof s === "number" ? s : 0) + gap;
      }
      const nextOffset = Math.min(start, this.scrollMax);
      if (nextOffset !== this.scrollOffset) {
        this.scrollOffset = nextOffset;
        this.host.notifyScroll(this);
      }
    }
    this.props.onSelectedChange?.(next);
    return kids[next]!.focus();
  }

  /** The slot a list with `fixedFocus` keeps the focus at, or null without it. */
  fixedSlot(): number | null {
    const fixed = this.props.fixedFocus as boolean | number | undefined;
    return fixed === undefined || fixed === false ? null : fixed === true ? 0 : Math.max(0, fixed);
  }

  /** Where child `index` of a list starts along its axis: the sizes and gaps before it. */
  #startOf(index: number): number {
    const sizeKey = this.orientation === "vertical" ? "height" : "width";
    const gap = typeof this.props.gap === "number" ? this.props.gap : 0;
    let start = 0;
    for (let i = 0; i < index; i++) {
      const s = this.children[i]!.get(sizeKey);
      start += (typeof s === "number" ? s : 0) + gap;
    }
    return start;
  }

  /**
   * A list with `fixedFocus` that holds the focus (in its child `index`, on `focused`): scrolls so that
   * child sits at its slot, as far as its ends allow, and reports where the focused node shows
   * (`onFocusPlace`), in the list's box as it rests. A focused node of no size reports nothing. `still`
   * (focus given with `scroll: false`) leaves the list where it is and reports where the node shows.
   */
  holdFocus(index: number, instant: boolean, focused: TestNode, still = false): void {
    const slot = this.fixedSlot();
    const kids = this.children;
    if (slot === null || !kids[index]) return;
    const start = this.#startOf(index);
    const offset = still ? this.scrollOffset : Math.min(this.scrollMax, Math.max(0, start - this.#startOf(Math.min(slot, kids.length - 1))));
    if (offset !== this.scrollOffset) {
      this.scrollOffset = offset;
      this.host.notifyScroll(this);
    }
    const num = (n: TestNode, key: "x" | "y" | "width" | "height") => (typeof n.get(key) === "number" ? (n.get(key) as number) : 0);
    const width = num(focused, "width");
    const height = num(focused, "height");
    if (!width || !height) return;
    // Up from the focused node: a list places a child by the sizes and gaps before it, less its scroll; a box by `x` and `y`.
    let x = 0;
    let y = 0;
    for (let n: TestNode | null = focused; n && n !== this; n = n.parent) {
      const p = n.parent;
      if (p?.orientation) {
        const along = p.#startOf(p.children.indexOf(n)) - p.scrollOffset;
        const vertical = p.orientation === "vertical";
        x += vertical ? num(n, "x") : along;
        y += vertical ? along : num(n, "y");
      } else {
        x += num(n, "x");
        y += num(n, "y");
      }
    }
    this.props.onFocusPlace?.({ x, y, width, height, instant });
  }

  contains(node: TestNode): boolean {
    for (let n: TestNode | null = node; n; n = n.parent) if (n === this) return true;
    return false;
  }

  /** The nodes below this one, depth first, this one included. */
  *walk(): Generator<TestNode> {
    yield this;
    for (const child of this.children) yield* child.walk();
  }

  /** The first node below this one (or this one) that matches. */
  find(match: (node: TestNode) => boolean): TestNode | undefined {
    for (const node of this.walk()) if (match(node)) return node;
    return undefined;
  }
}
