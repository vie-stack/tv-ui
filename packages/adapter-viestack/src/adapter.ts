// tv-ui on @js-stack/renderer. The renderer draws a retained tree of nodes and lays out rows and
// columns; it has no focus, keys or pointer of its own (its Solid binding's focus props are left
// unused). So this adapter keeps the kit's own focus model over the nodes: a focused node, lists
// that move it with the arrows, scopes and overlays that hear the keys left over, as the test
// adapter does. Nodes are made here and filled with Solid's universal renderer of
// @js-stack/renderer/solid (`insert`), so the app shares that binding's tree.
//
// This is the core, the same contract as @tv-ui/adapter-solidtv's `solidtv`: Box, Text, Focusable,
// List, VirtualList, the pointer (hover, click, presses, the wheel as arrows), focus, text. The rest
// are opt-in extensions, one module each, with the names and the behaviour of adapter-solidtv's:
// overlay, focus-scope, image, clipboard, motion, hover, right-click, paste-files, scroll, reveal,
// drag-scroll, touch, focus-entry, focus-visible. They reach the core through `internalOf` (./kit).
import { createComponent, createRenderEffect, createSignal, flush, mapArray, merge, omit, onCleanup, untrack, useContext, type Element } from "solid-js";
import { Node, runLayout, toRgba, type Renderer, type TextLayout } from "@js-stack/renderer";
import { createAnimator, type Animator } from "@js-stack/renderer/animation";
import { insert, liveRect, renderInto } from "@js-stack/renderer/solid";
import { easingToFunction, listStep, nextListIndex, type Direction, type Orientation, microtask } from "@tv-ui/core";
import {
  HostProvider,
  extendAdapter,
  themeSwitch,
  keyHeld,
  fontFace,
  openTextInput,
  watchKeyHold,
  toHostKey,
  type BoxProps,
  type BoxStyle,
  type FocusOptions,
  type HostAdapter,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
  type HostPointerEvent,
  type HostPointerType,
  type KeyLike,
  type StateName,
  type TextFont,
} from "@tv-ui/base";
import {
  Forward,
  KitNode,
  ListContent,
  call,
  contains,
  startOf,
  isDisabled,
  kitChildren,
  metas,
  setInternal,
  type DomKey,
  type Kind,
  type ListGeometry,
  type Meta,
  type PointerLayer,
  type Reveal,
  type Stage,
  type StagePoint,
  type VieStackInternal,
  type VieStackOptions,
  type VirtualWindow,
  type WheelLike,
  roots,
} from "./kit";

export { metaOf, kitChildren, internalOf } from "./kit";
export type { Stage, VieStackOptions, VieStackInternal, StagePoint, PointerLayer } from "./kit";

/** A point on the stage and what pressed there. */
export interface StagePointer {
  pointerType?: HostPointerType;
  /** The pointer's id: a second finger of a pinch has its own. */
  id?: number;
  shift?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
  button?: number;
  buttons?: number;
}

/** The adapter, plus what its `render` and its tests drive. */
export interface VieStackAdapter extends HostAdapter {
  /** The node the app is rendered into, under the renderer's root. */
  readonly app: Node;
  /** The overlays mounted now, lowest layer first. */
  overlays(): Node[];
  /** A key through the focus engine alone (no extension hears it). Returns whether a component took it. */
  keyDown(event: HostKeyEvent): boolean;
  /**
   * A key as the document hands it over: the extensions hear a real one first (the scroll
   * extension, focus-visible), then the focus engine. Returns whether it was taken.
   */
  handleKey(event: KeyLike & DomKey): boolean;
  /** The pointer, at stage coordinates: what the canvas's pointer events call, through every layer. */
  pointer: {
    down(x: number, y: number, options?: StagePointer): void;
    /** A move: a drag while a press is held, else a hover (at once, without the hover throttle). */
    move(x: number, y: number): void;
    up(x: number, y: number, canceled?: boolean): void;
    /** A move without a press; `null` when the pointer leaves the stage. */
    hover(x: number | null, y?: number): void;
    /** The wheel turned over (x, y). */
    wheel(x: number, y: number, deltaX: number, deltaY: number, deltaMode?: number): void;
    /** A right click. Returns whether a component took it. */
    contextMenu(x: number, y: number): boolean;
  };
  /**
   * Moves focus to `node`; with `instant`, each list around it is placed at once, without a scroll
   * animation; with `scroll: false`, no list moves (as a click's focus).
   */
  focus(node: HostNode, options?: FocusOptions): void;
  /** The kit node a node is in: a list's item's is the list. Null at the top. */
  parentNode(node: HostNode): HostNode | null;
  /** The kit nodes inside a node: a list's are its items. */
  childNodes(node: HostNode): readonly HostNode[];
  /** Lays out what changed and calls the `onLayout`s whose box moved: after each frame, and in tests. */
  flushLayout(): void;
  /** Renders `code` into {@link app} under `<HostProvider adapter={this}>`; returns the function that removes it and the adapter's nodes. */
  render(code: () => Element): () => void;
}

const STYLE_KEYS = ["x", "y", "width", "height", "direction", "gap", "padding", "justify", "align", "grow", "color", "gradient", "colorEnd", "radius", "border", "alpha", "scale", "rotation", "clip", "hidden"] as const;
type StyleKey = (typeof STYLE_KEYS)[number];
// A later state wins: the press over the hover look, the focus look over both (a focused control keeps
// its focus fill and takes the press's fade), disabled over everything.
const STATES: StateName[] = ["$hover", "$active", "$focus", "$pressed", "$disabled"];
const LAYOUT_KEYS = new Set<StyleKey>(["gap", "padding", "justify", "align"]);
// What a key goes back to when no prop or state sets it, so leaving a state restores it.
const DEFAULTS: Partial<Record<StyleKey, unknown>> = { color: 0, radius: 0, border: null, alpha: 1, scale: 1, clip: false, hidden: false, gap: 0, padding: 0, justify: "start", align: "start", grow: 0 };
const ANIMATED = new Set(["x", "y", "scale", "alpha"]);
const DIRECTIONS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
/** The wheel's events within this many ms come to one arrow, as under adapter-solidtv. */
const WHEEL_THROTTLE = 250;
/** A tap this soon after a touch is the touch's: a long press's `contextmenu` is kept from the page. */
const AFTER_TOUCH = 1000;

function padding(value: unknown): [number, number, number, number] {
  if (!Array.isArray(value)) return [0, 0, 0, 0].fill((value as number | undefined) ?? 0) as [number, number, number, number];
  return value.length === 2 ? [value[0], value[1], value[0], value[1]] : (value as [number, number, number, number]);
}

const same = (a: unknown, b: unknown) =>
  a === b || (!!a && !!b && typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

/** Two `0xRRGGBBAA` colors mixed, `k` of the way from `a` to `b`. */
function mix(a: number, b: number, k: number): number {
  let out = 0;
  for (let shift = 24; shift >= 0; shift -= 8) out = out * 256 + Math.round(((a >>> shift) & 255) + (((b >>> shift) & 255) - ((a >>> shift) & 255)) * k);
  return out >>> 0;
}

/**
 * tv-ui on `renderer`: hand it to `<HostProvider>`, or call its `render`. `options.extensions` adds
 * the opt-in extensions. See {@link render} for the usual setup.
 */
export function viestack(stage: Stage, options: VieStackOptions = {}): VieStackAdapter {
  const fontFamily = options.fontFamily ?? "sans-serif";
  // The renderer's weight for a text: its loaded face (`fontFace`), the regular one as "normal", as
  // the renderer's own default, so a text with no weight keeps its layouts' cache keys.
  const weightOf = (font: TextFont): number | "normal" => {
    const w = fontFace(font.fontFamily ?? fontFamily, font.fontWeight);
    return w === 400 ? "normal" : w;
  };
  const fontSize = options.fontSize ?? 30;
  const app = new Node();
  const overlayRoot = new Node();
  stage.root.insert(app);
  stage.root.insert(overlayRoot);
  if (stage.root.owner) roots.set(stage.root.owner, stage.root);

  const reducedQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const [reduced, setReduced] = createSignal(!!reducedQuery?.matches, { ownedWrite: true });
  reducedQuery?.addEventListener?.("change", (e) => setReduced(e.matches));
  const [focusLook, setFocusLook] = createSignal(true, { ownedWrite: true });

  // Stopping only turns the ticker off: the renderer takes it out when it returns `false`, at its next
  // frame. Taking it out of the renderer's array as well, from inside a frame (a tween that ends),
  // made the renderer's loop take out the ticker after it too (the next animation, an FPS counter),
  // which then never ran again.
  const frames = (callback: (time: number) => void) => {
    let on = true;
    stage.addTicker((time) => {
      if (on) {
        callback(time);
        // What it set reaches the nodes before this frame is drawn, not after: else every frame shows
        // the one before, and a frame that comes late shows the wrong place for as long as it stays.
        flush();
      }
      return on;
    });
    stage.requestFrame();
    return () => void (on = false);
  };

  // An instant focus (focus given back on Back) runs no animation: its lists and its focus look land at once.
  let instant = false;
  const moving = () => !instant && options.animate !== false && !untrack(reduced) && "canvas" in stage;
  let animator: Animator | undefined;
  const animate = (node: Node, prop: "x" | "y" | "scale" | "alpha", value: number, duration: number, easing?: (t: number) => number) => {
    if (duration <= 0 || !moving()) {
      animator?.stop(node, prop);
      node[prop] = value;
      return;
    }
    animator ??= createAnimator(stage as Renderer);
    animator.tween(node, { [prop]: value }, { duration, easing });
  };
  // Width, height and color: the renderer's animator moves only x, y, scale and alpha, so these step on its ticker here.
  const tweens = new Map<Node, Map<string, () => void>>();
  const tween = (node: Node, prop: "w" | "h" | "color", to: number, duration: number, easing?: (t: number) => number) => {
    tweens.get(node)?.get(prop)?.();
    const from = prop === "color" ? toRgba(node._color) : node[prop];
    if (duration <= 0 || !moving() || from === to || (prop === "color" && themeSwitch.on)) {
      node[prop] = to;
      return;
    }
    const ease = easing ?? ((t: number) => 1 - (1 - t) ** 3);
    let start: number | undefined;
    const running = tweens.get(node) ?? new Map<string, () => void>();
    tweens.set(node, running);
    const stop = frames((time) => {
      start ??= time;
      const t = Math.min(1, (time - start) / duration);
      node[prop] = prop === "color" ? mix(from, to, ease(t)) : from + (to - from) * ease(t);
      if (t >= 1) end();
    });
    const end = () => {
      stop();
      running.delete(prop);
      // The node goes with its last tween: held here, a card unmounted after a focus color stayed for good.
      if (!running.size && tweens.get(node) === running) tweens.delete(node);
    };
    running.set(prop, end);
  };

  // --- focus ---

  let focused: Node | null = null;
  const [active, setActive] = createSignal<Node | null>(null, { ownedWrite: true });
  const hooks: VieStackInternal["hooks"] = {};
  // While a focus change moves its lists: where each was sent to, and where it drew, before it. One
  // change may send a list on twice (its own `scroll`, then its margins), which is still one step.
  let steps: Map<Node, { target: number; drawn: number }> | undefined;

  /** The nearest node above `node` the kit made (a list's content and an image's picture are not). */
  const kitParent = (node: Node): Node | null => {
    for (let p = node.parent; p; p = p.parent) if (metas.has(p)) return p;
    return null;
  };
  const canTakeFocus = (node: Node): boolean => {
    const m = metas.get(node);
    if (m?.kind === "focusable") return !isDisabled(m);
    return kitChildren(node).some(canTakeFocus);
  };
  /** Where focus given to `node` lands: itself, a list's selected child, a box's first focusable. */
  const entry = (node: Node, top = true): Node | null => {
    const m = metas.get(node);
    // Given focus itself, a disabled one takes it; looked for inside a box or a list, it is passed over.
    if (m?.kind === "focusable") return top || !isDisabled(m) ? node : null;
    const kids = kitChildren(node);
    if (m?.content) {
      const selected = kids[m.selected];
      const inside = selected && entry(selected, false);
      if (inside) return inside;
    }
    for (const kid of kids) {
      const inside = entry(kid, false);
      if (inside) return inside;
    }
    // A focus scope with nothing focusable inside takes focus itself, to hear Back.
    return top && m?.kind === "scope" ? node : null;
  };

  const scopesOf = (node: Node | null) => {
    const out: Node[] = [];
    for (let n = node; n; n = n.parent) if (metas.get(n)?.kind === "scope") out.push(n);
    return out;
  };

  /** The list's index, as the app counts it: a virtual list's item, else the child. */
  const reported = (m: Meta, index: number) => (m.virtual ? m.virtual.start() + index : index);

  function setFocus(node: Node | null, reveal: Reveal = "keys", instant = false): void {
    const previous = focused;
    if (previous === node) return;
    focused = node;
    setActive(() => node);
    if (previous) metas.get(previous)?.setFocused(false);
    if (node) metas.get(node)?.setFocused(true);
    const outer = steps;
    steps ??= new Map();
    try {
      // Each list around the focus selects the child that holds it, so the next arrow goes on from there.
      if (node) {
        let child = node;
        for (let p = kitParent(node); p; child = p, p = kitParent(p)) {
          const m = metas.get(p)!;
          if (!m.content) continue;
          const index = m.content.children.indexOf(child);
          if (index < 0) continue;
          const changed = index !== m.selected;
          if (changed) {
            m.selected = index;
            call(() => m.props.onSelectedChange?.(reported(m, index)));
          }
          // A key that moved the selection scrolls as the list's arrows do; focus that entered a list
          // on the child it remembered, or came from outside, moves it only when that child is hidden.
          if (reveal === "none") continue;
          const offset = reveal === "keys" && changed ? offsetFor(p, m, child) : restingOffset(p, child);
          if (offset !== null && offset !== m.offset) setOffset(p, offset, !instant);
        }
      }
      hooks.focused?.(node, reveal === "none", instant);
    } finally {
      steps = outer;
    }
    if (previous) call(() => metas.get(previous)?.props.onFocusChange?.(false));
    if (node) {
      const m = metas.get(node)!;
      call(() => m.props.onFocusChange?.(true));
      if (m.props.label && options.announcer) speak(m.props.label, true);
    }
    const before = scopesOf(previous);
    const after = scopesOf(node);
    for (const s of before) if (!after.includes(s)) call(() => metas.get(s)!.props.onFocusWithin?.(false));
    for (const s of after) if (!before.includes(s)) call(() => metas.get(s)!.props.onFocusWithin?.(true));
  }

  function focusNode(node: Node, reveal: Reveal = "keys", instant = false): boolean {
    const target = entry(node);
    if (!target) return false;
    setFocus(target, reveal, instant);
    return true;
  }

  /** Moves focus one step along `direction` in `list`. False when the list does not move. */
  function move(list: Node, direction: Direction): boolean {
    const m = metas.get(list)!;
    const step = listStep(m.vertical ? "vertical" : "horizontal", direction);
    if (step === 0) return false;
    const kids = m.content!.children;
    const virtual = m.virtual;
    const base = virtual ? virtual.start() : 0;
    const at = focused ? kids.findIndex((k) => contains(k, focused!)) : -1;
    const from = (at >= 0 ? at : m.selected) + base;
    const count = virtual ? virtual.count() : kids.length;
    const next = nextListIndex({ count, from, step, wrap: !!m.props.wrap, enabled: (i) => (kids[i - base] ? canTakeFocus(kids[i - base]!) : true) });
    if (next === null) return false;
    const child = virtual ? virtual.show(next) : kids[next];
    return !!child && focusNode(child);
  }

  // --- lists ---

  const sizeOf = (n: Node, v: boolean) => (v ? n._h : n._w);

  /** Where `node` starts on the stage along `o`, once the lists around it get where they are going. */
  function placeOf(node: Node, o: Orientation): number {
    const v = o === "vertical";
    let at = 0;
    for (let n: Node | null = node; n && n !== stage.root; n = n.parent) {
      const m = n.parent && metas.get(n.parent);
      at += m?.content === n && m.vertical === v ? -m.offset : startOf(n, v);
    }
    return at;
  }

  /**
   * Whether a list lies around `list` along its axis, with no box between the two that clips (a list in
   * a clip box of its own scrolls itself there), nor one `length` runs past (a rail longer than the page
   * it is in, beside a menu), unless that list is its owner's to move (`scroll="none"`).
   */
  function ownedAlong(list: Node, v: boolean, length: number): boolean {
    let past = false;
    for (let p = list.parent; p && p !== stage.root; p = p.parent) {
      const m = metas.get(p);
      if (m?.content && m.vertical === v) return !past || m.props.scroll === "none";
      if (sizeOf(p, v) < length - 0.5) past = true;
      if (p._clip) return false;
    }
    return false;
  }

  function geometry(list: Node): ListGeometry {
    runLayout(stage.root);
    const m = metas.get(list)!;
    const content = m.content!;
    const v = m.vertical;
    const o: Orientation = v ? "vertical" : "horizontal";
    const kids = content.children;
    const first = kids[0];
    const last = kids[kids.length - 1];
    // A virtual list's items not made yet are room before the first one that is.
    const start = first ? startOf(first, v) - (m.virtual ? m.virtual.lead() : 0) : 0;
    const length = last ? startOf(last, v) + sizeOf(last, v) + content._padding[v ? 2 : 1] : 0;
    // The part that shows: the list's own box. Only when its children reach past the end that cuts
    // it (its nearest clipping ancestor's, else the stage's) is the view cut there, and it leaves
    // there the list's inset from where that view starts (the stage's start; for a row, also its
    // clipping ancestor's: a row of tabs in a page that clips ends as far in as it starts), as
    // adapter-solidtv does.
    const origin = placeOf(list, o);
    let clipper = list.parent;
    while (clipper && !clipper._clip) clipper = clipper.parent;
    const clip = clipper && clipper !== stage.root ? clipper : null;
    const end = clip ? placeOf(clip, o) + sizeOf(clip, v) : v ? stage.height : stage.width;
    const trail = Math.max(0, clip ? (v ? 0 : origin - end + sizeOf(clip, v)) : origin);
    const own = sizeOf(list, v);
    // A list as long as its rows inside another along its axis (a grid in a page, the rows of a dialog's
    // body) is that list's to scroll: it never cuts itself.
    const owned = length <= own + 0.5 && ownedAlong(list, v, length);
    const fits = origin + length <= end + 0.5 || owned;
    const cutAt = end - origin - trail;
    const view = fits ? own : Math.min(own, cutAt);
    const g = { start, length, view, max: Math.max(0, length - view), origin, end, trail, cut: !fits && cutAt <= own, room: owned ? Infinity : list._clip ? own : end - origin };
    return hooks.geometry ? hooks.geometry(list, g) : g;
  }

  /**
   * What `list` shows for the focus in `child`: the child, or where it is longer than the `view` (a grid with more
   * rows than the stage shows) the row of it that holds the focus.
   */
  function aimOf(m: Meta, child: Node, view: number): Node {
    const v = m.vertical;
    let aim = child;
    while (sizeOf(aim, v) > view && focused && aim !== focused && contains(aim, focused)) {
      let next: Node = focused;
      for (let n = focused; n !== aim; n = n.parent!) {
        const p = kitParent(n);
        const list = p && metas.get(p);
        if (p !== aim.parent && list && list.content && list.vertical === v && contains(aim, p)) next = n;
      }
      aim = next;
    }
    return aim;
  }

  /**
   * The part of a list's child kept in view for the focus (`aim`: the child, or its row), along the list's axis, in
   * its content's coordinates: its own box, and the focused node inside it with its `reach` (its ring) on each side,
   * so the whole ring shows.
   */
  function extentOf(m: Meta, child: Node, aim: Node): [number, number] {
    const v = m.vertical;
    const at = startOf(child, v) + (aim === child ? 0 : placeOf(aim, v ? "vertical" : "horizontal") - placeOf(child, v ? "vertical" : "horizontal"));
    child = aim;
    let lo = at;
    let hi = at + sizeOf(child, v);
    const f = focused;
    const reach = f ? (metas.get(f)?.props.reach as number | undefined) : undefined;
    if (f && reach && contains(child, f)) {
      const o: Orientation = v ? "vertical" : "horizontal";
      const from = at + placeOf(f, o) - placeOf(child, o);
      // At most its reach past the child's own box: a node that lies outside it (a child that
      // overflows its box) is the lists inside the child's to show.
      lo = Math.min(lo, Math.max(from, at) - reach);
      hi = Math.max(hi, Math.min(from + sizeOf(f, v), at + sizeOf(child, v)) + reach);
    }
    return [lo, hi];
  }

  /** Where `list` scrolls when its arrows move to `child`, as its `scroll` says; null when it does not scroll. */
  function offsetFor(list: Node, m: Meta, child: Node): number | null {
    const mode = m.props.scroll ?? "auto";
    if (mode === "none") return null;
    const g = geometry(list);
    if (g.view <= 0) return null;
    const v = m.vertical;
    const aim = aimOf(m, child, g.view);
    const [lo, hi] = extentOf(m, child, aim);
    // A list that fits never moves: a ring past its own box (a row of chips as wide as its chips) still
    // shows, up to where the list is cut.
    if (g.length <= g.view + 0.5 && hi <= g.room + 0.5) return 0;
    const at = startOf(child, v);
    const kids = m.content!.children;
    let offset = m.offset;
    if (mode === "edge") {
      // The first child rests the list at its start, the last at its end (its end padding after it);
      // a focus ring that would be cut there still shows whole, the list going that much further.
      const most = Math.max(g.max, hi - g.room);
      if (lo < offset) offset = child === kids[0] && lo <= at ? 0 : lo;
      else if (hi > offset + g.view) offset = child === kids[kids.length - 1] && hi >= at + sizeOf(child, v) - 0.5 ? most : hi - g.view;
      return Math.min(Math.max(0, offset), most);
    }
    // The child's start as long as the focus shows from there, else the focused row's.
    offset = (aim === child || hi <= at - g.start + g.view ? at : lo) - g.start;
    return mode === "auto" ? Math.min(Math.max(0, offset), g.max) : offset;
  }

  /** Where `list` rests for `child` to show where its keys would put it, or null when it shows in full. */
  function restingOffset(list: Node, child: Node): number | null {
    const m = metas.get(list)!;
    if ((m.props.scroll ?? "auto") === "none") return null;
    const g = geometry(list);
    const [lo, hi] = extentOf(m, child, aimOf(m, child, g.view));
    if (lo >= m.offset - 0.5 && hi <= m.offset + g.view + 0.5) return null;
    const next = offsetFor(list, m, child);
    return next === null || Math.abs(next - m.offset) < 0.5 ? null : next;
  }

  function setOffset(list: Node, offset: number, animated = false): void {
    const m = metas.get(list)!;
    const content = m.content!;
    const axis = m.vertical ? "y" : "x";
    // Only a focus change's scroll is a step its ease may start nearer for: a list sent on because it
    // laid out again goes on from where it draws.
    if (animated && steps && hooks.easing) {
      let step = steps.get(list);
      if (!step) steps.set(list, (step = { target: -m.offset, drawn: content[axis] }));
      content[axis] = step.drawn;
      hooks.easing(content, axis, step.target, -offset);
    }
    m.offset = offset;
    if (!(animated && hooks.scroll && moving() && hooks.scroll(list, content, axis, -offset, !!steps, (animator ??= createAnimator(stage as Renderer)))))
      animate(content, axis, -offset, animated ? (options.scrollDuration ?? 250) : 0);
    hooks.scrolled?.(list);
  }

  const position = (list: Node) => {
    const m = metas.get(list)!;
    return -startOf(m.content!, m.vertical) || 0;
  };

  function keyDown(event: HostKeyEvent): boolean {
    const current = focused;
    if (!current) return false;
    const m = metas.get(current)!;
    let handled = !isDisabled(m) && call(() => m.props.onKeyDown?.(event)) === true;
    if (!handled && hooks.key?.(event, current)) handled = true;
    else if (!handled && event.key === "Enter" && m.kind === "focusable") {
      press(current);
      handled = true;
    } else if (!handled) {
      // Up the tree: a list moves along its axis, a focus scope hears what is left (and with `trap`
      // keeps the arrows), and an overlay's content ends there.
      // A held arrow that reached the end of its list (`edge`) goes on only to a list along the same
      // axis with no list across it on the way (`crossed`: a grid's last row on to the page's next
      // row); it stops before a focus scope or such a list (a rail's first card into the menu beside
      // the page, a page's top into a fixed bar). A new press goes on as before.
      const direction = DIRECTIONS[event.key];
      const held = !!direction && keyHeld();
      let edge = false;
      let crossed = false;
      for (let n = kitParent(current); n && !handled; n = kitParent(n)) {
        const p = metas.get(n)!;
        if (direction && p.content) {
          const along = listStep(p.vertical ? "vertical" : "horizontal", direction) !== 0;
          if (edge && along && crossed) handled = true;
          else if (move(n, direction)) handled = true;
          else if (held && along) edge = true;
          else if (edge) crossed = true;
        } else if (p.kind === "scope") {
          handled = edge || call(() => p.props.onKeyDown?.(event)) === true || (!!direction && !!p.props.trap);
        }
        if (p.kind === "overlay") break;
      }
    }
    return handled;
  }

  const press = (node: Node) => {
    const m = metas.get(node);
    if (m?.kind === "focusable" && !isDisabled(m)) call(() => m.props.onPress?.());
  };

  const keyLayers: ((e: DomKey) => boolean | void)[] = [];
  function handleKey(e: KeyLike & DomKey): boolean {
    let taken = false;
    // Every layer hears a real key, even one an earlier layer took (focus-visible shows the ring again).
    if (e.isTrusted !== false) for (const layer of [...keyLayers]) if (layer(e) === true) taken = true;
    return taken || keyDown(toHostKey(e));
  }

  // --- pointer ---

  const inside = (node: Node, x: number, y: number) => {
    const r = liveRect(node);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  };
  /** The deepest enabled focusable at (x, y) under `node`; a clipping box cuts its subtree off. */
  const hit = (node: Node, x: number, y: number): Node | null => {
    if (node._hidden || node._alpha === 0 || (node._clip && !inside(node, x, y))) return null;
    for (let i = node.children.length - 1; i >= 0; i--) {
      const found = hit(node.children[i]!, x, y);
      if (found) return found;
    }
    const m = metas.get(node);
    return m?.kind === "focusable" && !isDisabled(m) && inside(node, x, y) ? node : null;
  };
  /** What a press at (x, y) lands on, and the overlay whose box it is in (which keeps it from the app). */
  const target = (x: number, y: number): { node: Node | null; overlay: Node | null } => {
    runLayout(stage.root);
    const overlays = overlayRoot.children;
    for (let i = overlays.length - 1; i >= 0; i--) {
      const o = overlays[i]!;
      if (metas.get(o)?.props.inert) continue;
      const node = hit(o, x, y);
      if (node) return { node, overlay: o };
      if (inside(o, x, y)) return { node: null, overlay: o };
    }
    return { node: hit(app, x, y), overlay: null };
  };
  const pressableAt = (x: number, y: number) => target(x, y).node;
  const local = (node: Node, x: number, y: number) => {
    const r = liveRect(node);
    const s = r.w && node._w ? r.w / node._w : 1;
    return { x: (x - r.x) / s, y: (y - r.y) / s };
  };
  const eventAt = (node: Node, p: StagePoint, clicks: number): HostPointerEvent => {
    const { x, y, clientX: _x, clientY: _y, type, id: _id, ...held } = p;
    return { ...local(node, x, y), clicks, pointerType: type, ...held };
  };

  // The canvas's mouse cursor: `pointer` over what a click presses, the page's own elsewhere. Only
  // the pointer's own handlers set it, and only when it changes.
  let shownCursor = "";
  let hoverCursor = "";
  let heldCursor: string | undefined;
  const showCursor = (c: string) => {
    const style = (stage.canvas as { style?: { cursor: string } } | undefined)?.style;
    if (!style || c === shownCursor) return;
    shownCursor = c;
    style.cursor = c;
  };
  const cursor: VieStackInternal["cursor"] = {
    set(c) {
      hoverCursor = c;
      showCursor(heldCursor ?? c);
    },
    hold(c) {
      heldCursor = c;
      showCursor(c ?? hoverCursor);
    },
    clear() {
      heldCursor = undefined;
      hoverCursor = "";
      showCursor("");
    },
  };

  const layers: PointerLayer[] = [];
  const addLayer = (layer: PointerLayer) => {
    layers.push(layer);
    layers.sort((a, b) => a.order - b.order);
    return () => {
      const i = layers.indexOf(layer);
      if (i >= 0) layers.splice(i, 1);
    };
  };
  const addKeyLayer = (fn: (e: DomKey) => boolean | void) => {
    keyLayers.push(fn);
    return () => {
      const i = keyLayers.indexOf(fn);
      if (i >= 0) keyLayers.splice(i, 1);
    };
  };
  function dispatch<K extends "down" | "move" | "up" | "wheel" | "menu">(kind: K, p: StagePoint, extra?: unknown, only = hooks.input?.(kind, p)): boolean {
    for (const layer of [...layers]) {
      if (only && !only(layer)) continue;
      const fn = layer[kind] as ((p: StagePoint, extra?: unknown) => boolean | void) | undefined;
      if (fn && fn.call(layer, p, extra) === true) return true;
    }
    return false;
  }

  // The core's layers. A press a focusable takes (`onPointerDown`) is its, with the moves it keeps
  // (`onPointerMove` returns true) and its release; a move it does not keep goes on to the layers after
  // it (a vertical drag over a hero's swipe surface or a carousel scrolls the page through drag-scroll),
  // and so does the release after one, as under adapter-solidtv. Any other press is a click, which focuses and presses what it lands on when it ends. The hover look
  // follows the mouse; the wheel steps the lists as the arrows do.
  let lastClick = { node: null as Node | null, time: 0, clicks: 0 };
  let taken: { node: Node; clicks: number; handed?: boolean } | null = null;
  let clicking = false;
  let lastTouch = -Infinity;
  let hovered: Node | null = null;
  let hoverPoint: StagePoint | null = null;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let throttle = 100;
  const setHover = (node: Node | null) => {
    if (node === hovered) return;
    if (hovered) metas.get(hovered)?.setHovered(false);
    hovered = node;
    if (node) metas.get(node)?.setHovered(true);
  };
  const hoverNow = () => {
    const p = hoverPoint;
    if (!p) return;
    const node = pressableAt(p.x, p.y);
    setHover(node);
    const nodeCursor = node ? (metas.get(node)?.props.cursor as string | undefined) : undefined;
    cursor.set(node ? (nodeCursor ?? "pointer") : (cursor.area?.(p.x, p.y) ?? ""));
  };
  const hoverTick = () => {
    hoverTimer = undefined;
    if (!hoverPoint) return;
    hoverNow();
  };
  const leave = () => {
    clearTimeout(hoverTimer);
    hoverTimer = undefined;
    hoverPoint = null;
    setHover(null);
    cursor.clear();
  };

  addLayer({
    order: 20,
    down(p) {
      if (p.type === "touch") lastTouch = Date.now();
      const node = pressableAt(p.x, p.y);
      if (!node) return;
      const m = metas.get(node)!;
      const now = Date.now();
      const clicks = lastClick.node === node && now - lastClick.time < 500 ? Math.min(3, lastClick.clicks + 1) : 1;
      lastClick = { node, time: now, clicks };
      if (!m.props.onPointerDown) return;
      // A press a focusable takes focuses it, where it is: no list scrolls to it.
      if (focused !== node) focusNode(node, "none");
      if (call(() => m.props.onPointerDown?.(eventAt(node, p, clicks))) !== true) return;
      taken = { node, clicks };
      return true;
    },
    move(p) {
      if (!taken) return;
      const { node, clicks } = taken;
      if (call(() => metas.get(node)?.props.onPointerMove?.(eventAt(node, p, clicks))) === true) return true;
      taken.handed = true;
      return false;
    },
    up(p, canceled) {
      const t = taken;
      if (!t) return;
      taken = null;
      clicking = false;
      call(() => metas.get(t.node)?.props.onPointerUp?.({ ...eventAt(t.node, p, t.clicks), ...(canceled ? { canceled: true } : {}) }));
      // A press whose moves went on: its release goes on too (a drag that scrolled the page ends there).
      return !t.handed;
    },
  });
  addLayer({
    order: 40,
    down() {
      clicking = true;
    },
    move(p) {
      if (clicking || p.buttons || p.type !== "mouse") return;
      hoverPoint = p;
      hoverTimer ??= setTimeout(hoverTick, throttle);
    },
    up(p, canceled) {
      if (!clicking) return;
      clicking = false;
      if (canceled) return;
      // The click lands where the press ends, as a page's click does (in the layer it went down on,
      // with the overlay extension): focused there, then pressed.
      const node = hooks.click ? hooks.click(p.x, p.y) : pressableAt(p.x, p.y);
      if (!node) return;
      if (focused !== node) focusNode(node, "none");
      press(node);
    },
    leave,
    menu() {
      // A phone's long press opens the page's menu: not while the app has the touch.
      return Date.now() - lastTouch < AFTER_TOUCH;
    },
  });
  let wheelEvent: WheelLike | undefined;
  let wheelTimer: ReturnType<typeof setTimeout> | undefined;
  addLayer({
    order: 90,
    // The wheel and the trackpad as the arrow keys, throttled: the events within 250 ms come to one
    // arrow, 250 ms after the first, along the axis and in the direction of the last.
    wheel(_p, e) {
      wheelEvent = e as WheelLike;
      wheelTimer ??= setTimeout(() => {
        wheelTimer = undefined;
        const w = wheelEvent!;
        const sideways = Math.abs(w.deltaX) > Math.abs(w.deltaY);
        const delta = sideways ? w.deltaX : w.deltaY;
        if (delta === 0) return;
        keyDown({ key: sideways ? (delta < 0 ? "ArrowLeft" : "ArrowRight") : delta < 0 ? "ArrowUp" : "ArrowDown", shift: false, ctrl: false, alt: false, meta: false, repeat: false });
      }, WHEEL_THROTTLE);
    },
  });
  // A real key goes back to the remote: the hover look and the cursor go with the pointer.
  // Modifier-only keys (Shift/Alt/Control/Meta/CapsLock) keep the held drag cursor intact.
  addKeyLayer((e) => {
    if ((hovered || hoverPoint) && !/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key ?? "")) leave();
  });

  const point = (x: number, y: number, buttons = 0, opts: StagePointer = {}): StagePoint => ({
    x,
    y,
    clientX: x,
    clientY: y,
    type: opts.pointerType ?? "mouse",
    buttons,
    button: 0,
    shift: false,
    ctrl: false,
    alt: false,
    meta: false,
    ...opts,
  });
  const pointer: VieStackAdapter["pointer"] = {
    down: (x, y, opts = {}) => void dispatch("down", point(x, y, 1, opts)),
    move(x, y) {
      const held = clicking || !!taken;
      dispatch("move", point(x, y, held ? 1 : 0));
      if (!held) hoverNow();
    },
    up: (x, y, canceled = false) => void dispatch("up", point(x, y), canceled),
    hover(x, y = 0) {
      if (x === null) {
        for (const layer of [...layers]) layer.leave?.();
        return;
      }
      dispatch("move", point(x, y));
      hoverNow();
    },
    wheel: (x, y, deltaX, deltaY, deltaMode = 0) => void dispatch("wheel", point(x, y), { deltaX, deltaY, deltaMode }),
    contextMenu: (x, y) => dispatch("menu", point(x, y)),
  };

  function usePointer(opts: Parameters<HostAdapter["usePointer"]>[0]): void {
    throttle = opts.throttle ?? 100;
    hooks.pointer?.(opts);
    const canvas = stage.canvas;
    if (!canvas) return;
    const enabled = () => (typeof opts.enabled === "function" ? opts.enabled() : opts.enabled !== false);
    // The canvas takes touches as the app's: no double-tap zoom, no long-press callout or text selection.
    const style = canvas.style as CSSStyleDeclaration & Record<string, string>;
    if (style && style.touchAction !== "none") Object.assign(style, { touchAction: "manipulation", userSelect: "none", webkitUserSelect: "none", webkitTouchCallout: "none" });
    const at = (e: MouseEvent, buttons = e.buttons ?? 0): StagePoint => {
      const r = canvas.getBoundingClientRect();
      const pe = e as PointerEvent;
      const type: HostPointerType = pe.pointerType === "touch" || pe.pointerType === "pen" ? pe.pointerType : "mouse";
      return {
        x: ((e.clientX - r.left) * stage.width) / (r.width || stage.width),
        y: ((e.clientY - r.top) * stage.height) / (r.height || stage.height),
        clientX: e.clientX,
        clientY: e.clientY,
        scale: stage.width / (r.width || stage.width),
        type,
        id: pe.pointerId,
        primary: pe.isPrimary,
        button: e.button ?? 0,
        buttons,
        shift: !!e.shiftKey,
        ctrl: !!e.ctrlKey,
        alt: !!e.altKey,
        meta: !!e.metaKey,
        time: e.timeStamp,
      };
    };
    // The pointer's last event, for where it was.
    let last: PointerEvent | undefined;
    const onDown = (e: PointerEvent) => {
      if (!enabled() || (e.button !== undefined && e.button !== 0)) return;
      canvas.setPointerCapture?.(e.pointerId);
      if (dispatch("down", at(e, 1)) && e.cancelable) e.preventDefault();
      last = e;
    };
    const onMove = (e: PointerEvent) => {
      if (enabled()) dispatch("move", at(e));
      last = e;
    };
    const onUp = (e: PointerEvent) => {
      if (!enabled()) return;
      const canceled = e.type === "pointercancel";
      // Where a finger lifted is a move too: a flick's last (or only) one may come with the lift. A
      // cancel's place counts for nothing (a browser may send 0, 0).
      if (!canceled && e.pointerType === "touch" && last?.pointerId === e.pointerId && (e.clientX !== last.clientX || e.clientY !== last.clientY)) dispatch("move", at(e, 1));
      last = undefined;
      dispatch("up", at(e, 0), canceled);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") for (const layer of [...layers]) layer.leave?.();
    };
    const onWheel = (e: WheelEvent) => {
      if (enabled()) dispatch("wheel", at(e), e);
    };
    const onMenu = (e: MouseEvent) => {
      if (enabled() && dispatch("menu", at(e, 2))) e.preventDefault();
    };
    const events: [string, EventListener, AddEventListenerOptions?][] = [
      ["pointerdown", onDown as EventListener],
      ["pointermove", onMove as EventListener, { passive: true }],
      ["pointerup", onUp as EventListener],
      ["pointercancel", onUp as EventListener],
      ["pointerleave", onLeave as EventListener],
      ["wheel", onWheel as EventListener, { passive: true }],
      ["contextmenu", onMenu as EventListener],
    ];
    for (const [name, fn, o] of events) canvas.addEventListener(name, fn, o);
    onCleanup(() => {
      for (const [name, fn] of events) canvas.removeEventListener(name, fn);
      leave();
    });
  }

  // --- layout callbacks ---

  const layoutListeners = new Set<{ node: Node; props: BoxProps; last: string }>();
  function flushLayout(): void {
    runLayout(stage.root);
    for (const l of [...layoutListeners]) {
      const layout: HostLayout = { x: startOf(l.node, false), y: startOf(l.node, true), width: l.node._w, height: l.node._h };
      const key = `${layout.x},${layout.y},${layout.width},${layout.height}`;
      if (key === l.last) continue;
      l.last = key;
      call(() => l.props.onLayout?.(layout));
    }
  }
  const stopFrames = stage.onFrame(flushLayout);

  // --- nodes ---

  function made(kind: Kind, props: Record<string, any>, node: Node = new Node()): Meta {
    const [focusedOn, setFocused] = createSignal(false, { ownedWrite: true });
    const [hoveredOn, setHovered] = createSignal(false, { ownedWrite: true });
    const [pressedOn, setPressedOn] = kind === "focusable" ? createSignal(false, { ownedWrite: true }) : [];
    const m: Meta = {
      kind,
      props,
      focused: focusedOn,
      setFocused,
      hovered: hoveredOn,
      setHovered,
      pressedOn,
      setPressedOn,
      selected: 0,
      offset: 0,
      vertical: false,
      userW: false,
      userH: false,
    };
    metas.set(node, m);
    untrack(() => {
      if (typeof props.ref === "function") props.ref(node);
      if (props.autofocus) microtask(() => focusNode(node, "show"));
      if (props.onLayout) {
        const listener = { node, props: props as BoxProps, last: "" };
        layoutListeners.add(listener);
        onCleanup(() => layoutListeners.delete(listener));
        microtask(flushLayout);
      }
    });
    onCleanup(() =>
      microtask(() => {
        if (focused && contains(node, focused)) setFocus(null);
        if (hovered && contains(node, hovered)) hovered = null;
      }),
    );
    return m;
  }

  /** Keeps `node` in step with a box's props and states; a list's layout goes to its content. */
  function styleBox(node: Node, m: Meta, props: BoxProps & Record<string, any>): void {
    const shown: Partial<Record<StyleKey, unknown>> = {};
    const forwarded = m.kind === "focusable" ? null : useContext(Forward);
    createRenderEffect(
      () => {
        const style = (props.style ?? {}) as Record<string, any>;
        const on: Record<StateName, boolean> = {
          // The node that holds the focus shows its focus look alone while that look shows; while the
          // pointer hides it (focus-visible) it looks like any control, so it takes the hover look too.
          $hover: (m.hovered() && !(m.focused() && focusLook())) || !!forwarded?.hovered(),
          // The focus look hides while the pointer is in use (the focus-visible extension).
          $focus: (m.focused() || !!forwarded?.focused()) && focusLook(),
          $pressed: !!props.states?.$pressed,
          $active: !!m.pressedOn?.() || !!forwarded?.active(),
          $disabled: m.kind === "focusable" && isDisabled(m),
        };
        const out: Record<string, unknown> = { ...style };
        // The props over the style, then the looks of the states that are on (most often none).
        for (const from of [props, ...STATES.map((s) => on[s] && style[s])]) if (from) for (const key of STYLE_KEYS) if (from[key] !== undefined) out[key] = from[key];
        // A press look going eases out its own keys (the touch extension's `pressMotion`).
        return { out, transition: internal.pressMotion ? internal.pressMotion(node, on.$active, style.$active, props.transition) : props.transition };
      },
      ({ out, transition }) => {
        m.userW = out.width !== undefined;
        m.userH = out.height !== undefined;
        for (const key of STYLE_KEYS) {
          const value = out[key];
          if (same(value, shown[key])) continue;
          const first = !(key in shown);
          shown[key] = value;
          applyKey(node, m, key, value, first ? undefined : (transition as BoxProps["transition"]));
        }
      },
    );
  }

  function applyKey(node: Node, m: Meta, key: StyleKey, value: unknown, transition: BoxProps["transition"]): void {
    const content = m.content;
    const into = content && LAYOUT_KEYS.has(key) ? content : node;
    const motion = transition?.[key as "x"];
    const easing = motion?.easing === undefined ? undefined : easingToFunction(motion.easing);
    switch (key) {
      case "width":
      case "height":
        if (value === undefined) {
          // The size it was given goes: a row, a column or a list takes its children's again.
          for (const n of content ? [node, content] : [node]) {
            n[key === "width" ? "_userW" : "_userH"] = false;
            n.markLayout();
          }
          return;
        }
        tween(node, key === "width" ? "w" : "h", value as number, motion?.duration ?? 0, easing);
        if (content) content[key] = value as number;
        return;
      case "direction":
        // A box that stops being a row or a column places its children by their own x and y again.
        if (!content) node.layout = (value as "row" | "column" | undefined) ?? null;
        return;
      case "padding":
        if (m.pad) m.pad(padding(value));
        else into.padding = padding(value);
        return;
      case "rotation":
        // Renderer gap: no rotation. Kept for the probe and ignored by the drawing.
        return;
      case "color":
        if (m.kind === "image") return;
        m.fill = value as string | undefined;
        // A box with an image is drawn by its image alone: nothing (no white) while it loads.
        if (m.picture) return;
        tween(node, "color", toRgba((value as string | undefined) ?? 0), motion?.duration ?? 0, easing);
        return;
      case "gradient":
        // Before its end color, which keeps the way set here: the renderer draws the box's one quad as the gradient.
        if (value !== undefined) node.gradient = value as "vertical" | "horizontal";
        return;
      case "colorEnd":
        if (m.kind === "image" || m.picture) return;
        if (value !== undefined) node.colorEnd = toRgba(value as string);
        else if (node._gradient) {
          // Back to a plain fill: the end color is set to the start's (which marks the node to draw again), then dropped.
          node.colorEnd = node._color;
          node._gradient = 0;
        }
        return;
      case "border":
        (node as KitNode).setBorder((value as BoxStyle["border"]) ?? null);
        return;
    }
    if (key === "x" || key === "y") {
      const k = node as KitNode;
      const at = (value as number | undefined) ?? 0;
      if (key === "x") k.kitX = at;
      else k.kitY = at;
      // In a row or column the line places it; its own offset is added across the line (see KitNode).
      if (k.parent?._layout) {
        k[key] = at;
        return;
      }
    }
    if (ANIMATED.has(key) && value !== undefined) {
      animate(node, key as "x", value as number, motion?.duration ?? 0, easing);
      return;
    }
    if (value === undefined && (key === "x" || key === "y")) return;
    (into as unknown as Record<string, unknown>)[key] = value ?? DEFAULTS[key];
  }

  function boxOf(kind: Kind) {
    return (props: Record<string, any>): Element =>
      untrack(() => {
        const node = new KitNode();
        const m = made(kind, props, node);
        if (props.textGroup) node.textGroup = true;
        // Before its style: the first color it gets is already the image's tint.
        if ("src" in props) boxImage(node, m, props);
        // A translate layer is drawn between pixels while it moves; text anywhere else goes on whole ones.
        if (props.smooth) node.layer = true;
        styleBox(node, m, props);
        // A focusable's states reach the boxes inside it only with @solidtv/solid's `forwardStates`.
        const forward = kind === "focusable" ? (props.forwardStates ? { focused: () => m.focused() && focusLook(), hovered: () => m.hovered() && !(m.focused() && focusLook()), active: () => !!m.pressedOn?.() } : null) : useContext(Forward);
        insert(node, () =>
          createComponent(Forward, {
            value: forward,
            get children() {
              return props.children;
            },
          }),
        );
        return node as unknown as Element;
      });
  }

  /**
   * @solidtv/solid's image props on a plain box, which the blocks use (a card's artwork): `src`
   * stretched to the box, and `onEvent.loaded` / `failed` from the renderer's own `onLoad` / `onError`,
   * once the image is drawn (not when the browser has the file: a placeholder let go then would leave
   * a gap until the upload). As under @solidtv/solid, the box's `color` is then the image's tint, not a
   * fill: nothing is drawn until the image arrives, so whatever is under the box (a skeleton) shows
   * while it loads, never white.
   */
  function boxImage(node: Node, m: Meta, props: Record<string, any>): void {
    // The src shown now: an event for an older src is not reported.
    let current: string | undefined;
    const events = () => props.onEvent as Record<string, ((...args: unknown[]) => void) | undefined> | undefined;
    node.onLoad = (_, size) => current && call(() => events()?.loaded?.(node, { type: "texture", dimensions: size }));
    node.onError = (_, error) => current && call(() => events()?.failed?.(node, error));
    createRenderEffect(
      () => props.src as string | undefined,
      (src) => {
        if (src === current) return;
        current = src;
        node.src = src || null;
        if (m.picture !== !!src) {
          m.picture = !!src;
          node.color = src ? 0 : toRgba(m.fill ?? 0);
        }
      },
    );
  }

  function Text(props: Record<string, any>): Element {
    return untrack(() => {
      const node = new KitNode();
      made("text", props, node);
      // The last cut and what it was made of: a change of color, alpha or place (a focus move, a
      // recycled card) reruns this compute, and must not measure the same text again.
      let cutOf: unknown[] = [];
      let cutText = "";
      createRenderEffect(
        () => {
          const c = props.children;
          const text = Array.isArray(c) ? c.join("") : c == null || c === false ? "" : String(c);
          if (internal.cut) {
            const of = [text, props.width, props.maxLines, props.fontFamily, props.fontWeight, props.fontSize, props.truncate];
            if (of.some((v, i) => v !== cutOf[i])) {
              cutOf = of;
              cutText = internal.cut(text, props);
            }
          }
          return {
            // With the truncate extension, text cut by maxLines comes as lines that each fit.
            text: internal.cut ? cutText : text,
            x: props.x ?? 0,
            y: props.y ?? 0,
            w: props.width,
            maxLines: props.maxLines ?? 0,
            fontFamily: props.fontFamily ?? fontFamily,
            // The face loaded for the weight, else the nearest lighter one, else regular: never a
            // weight the browser would make up from the regular face.
            fontWeight: weightOf(props),
            fontSize: props.fontSize ?? fontSize,
            lineHeight: props.lineHeight ?? 0,
            color: props.color ?? "#ffffffff",
            alpha: props.alpha ?? 1,
          };
        },
        (t) => {
          const { w, x, y, ...rest } = t;
          if (w !== undefined) node.w = w;
          node.set(rest);
          node.kitX = x;
          node.kitY = y;
          node.x = x;
          node.y = y;
        },
      );
      return node as unknown as Element;
    });
  }

  function makeList(props: Record<string, any>, children: () => unknown, virtual?: (node: Node, m: Meta) => VirtualWindow): Element {
    return untrack(() => {
      const node = new KitNode();
      const content = new ListContent();
      const m = made("list", props, node);
      m.content = content;
      m.vertical = props.orientation === "vertical";
      m.selected = props.selected ?? 0;
      m.resized = () => hooks.laidOut?.(node);
      content.layout = m.vertical ? "column" : "row";
      // A translate layer: its scroll moves the children on the GPU without writing their quads.
      content.layer = true;
      node.insert(content);
      if (virtual) m.virtual = virtual(node, m);
      styleBox(node, m, props);
      let first = true;
      createRenderEffect(
        () => props.selected as number | undefined,
        (index) => {
          if (!first && index !== undefined) {
            if (!m.virtual) m.selected = index;
            else {
              const child = m.virtual.show(index);
              if (child) m.selected = content.children.indexOf(child);
            }
          }
          first = false;
        },
      );
      insert(content, children as () => Element);
      return node as unknown as Element;
    });
  }

  const List = (props: Record<string, any>): Element => makeList(props, () => props.children);

  /**
   * A list that makes only the items near its selection: `displaySize` plus `bufferSize` on each side.
   * The items it has not made are space (padding) before and after the ones it has, as long as one item
   * and its gap, so the list scrolls and its bar measures as if every item were there. The arrows move
   * the window before focus moves, so the next item always exists. Renderer gap: @js-stack/renderer/virtual
   * places items by a fixed size the kit's items do not give; once its measured items land (stack PR
   * #13), the window can be the renderer's.
   */
  function VirtualList(props: Record<string, any>): Element {
    return untrack(() => {
      const buffer = () => props.bufferSize ?? 2;
      const span = () => Math.max(1, (props.displaySize ?? 1) + 2 * buffer());
      const all = () => (props.each || []) as readonly unknown[];
      const fit = (s: number) => Math.max(0, Math.min(s, all().length - span()));
      const [start, setStart] = createSignal(fit((props.selected ?? 0) - buffer()), { ownedWrite: true });
      const [stride, setStride] = createSignal(0, { ownedWrite: true });
      const items = mapArray(
        () => all().slice(start(), start() + span()),
        (item, index) => props.children(() => item, () => start() + index()),
      );
      const rest = merge(omit(props, "each", "children", "displaySize", "bufferSize", "scrollIndex", "onEndReached", "onEndReachedThreshold", "onSelectedChange"), {
        onSelectedChange(index: number) {
          props.onSelectedChange?.(index);
          if (props.onEndReached && all().length - 1 - index <= (props.onEndReachedThreshold ?? 0)) props.onEndReached();
        },
      });
      return makeList(
        rest,
        items,
        (_node, m): VirtualWindow => {
          const content = m.content!;
          let own: [number, number, number, number] = [0, 0, 0, 0];
          const place = () => {
            const s = stride();
            const before = start() * s;
            const after = Math.max(0, all().length - start() - content.children.length) * s;
            content.padding = m.vertical ? [own[0] + before, own[1], own[2] + after, own[3]] : [own[0], own[1] + after, own[2], own[3] + before];
          };
          m.pad = (p) => {
            own = p;
            place();
          };
          const measured = m.resized!;
          m.resized = () => {
            const first = content.children[0];
            const s = first ? sizeOf(first, m.vertical) + content._gap : 0;
            if (s > 0 && s !== untrack(stride)) setStride(s);
            measured();
          };
          createRenderEffect(() => [start(), stride(), all().length] as const, place);
          return {
            start,
            lead: () => untrack(start) * untrack(stride),
            count: () => all().length,
            show(index) {
              const s = untrack(start);
              const n = span();
              const b = buffer();
              let next = s;
              if (index < s + Math.min(b, s)) next = fit(index - b - (props.scrollIndex ?? 0));
              else if (index > s + n - 1 - b) next = fit(index - n + 1 + b);
              if (next !== s) {
                // The window moves by whole items: the content shifts back by as many as it dropped.
                const shift = (next - s) * untrack(stride);
                setStart(next);
                flush();
                m.selected = Math.max(0, Math.min(m.selected - (next - s), content.children.length - 1));
                if (shift) runLayout(stage.root);
              }
              return content.children[index - untrack(start)];
            },
          };
        },
      );
    });
  }

  // --- the rest of the contract ---

  const speak = (message: string, interrupt: boolean) => {
    if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return;
    if (interrupt) speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(message));
  };

  const measure = (text: string, font: TextFont): number =>
    text === "" ? 0 : (stage.measureText(text, { fontFamily: font.fontFamily ?? fontFamily, fontWeight: weightOf(font), fontSize: font.fontSize ?? fontSize }) as TextLayout).width;

  const internal: VieStackInternal = {
    stage,
    options,
    app,
    overlayRoot,
    viewport: () => ({ width: stage.width, height: stage.height }),
    flushLayout,
    focused: () => focused,
    active,
    cancelClick() {
      clicking = false;
    },
    focusNode,
    moveIn: (list, way) => move(list, way),
    entry: (node) => entry(node),
    kitParent,
    canTakeFocus,
    focusLook,
    setFocusLook,
    made,
    styleBox,
    boxOf,
    geometry,
    restingOffset,
    setOffset,
    position,
    placeOf,
    rect: (node) => {
      runLayout(stage.root);
      return liveRect(node);
    },
    addLayer,
    addKeyLayer,
    dispatch,
    pressableAt,
    hitIn: (node, x, y) => (runLayout(stage.root), hit(node, x, y)),
    local,
    eventAt,
    cursor,
    reduced,
    frames,
    animations: () => (animator?.running ?? 0) + [...tweens.values()].reduce((n, t) => n + t.size, 0),
    tweened: () => tweens.size,
    hooks,
  };

  const adapter: VieStackAdapter = {
    name: "viestack",
    app,
    Box: boxOf("box") as HostAdapter["Box"],
    Text: Text as HostAdapter["Text"],
    Focusable: boxOf("focusable") as HostAdapter["Focusable"],
    List: List as HostAdapter["List"],
    VirtualList: VirtualList as HostAdapter["VirtualList"],
    usePointer,
    announce(message, opts) {
      if (options.announcer) speak(message, !!opts?.interrupt);
    },
    focus(node, opts) {
      // `scroll: false` gives the focus as a click does: every list around it stays where it is.
      const reveal: Reveal = opts?.scroll === false ? "none" : "show";
      if (!opts?.instant) return void focusNode(node as Node, reveal);
      // The style effects the focus change sets off run in this flush, without their transitions.
      instant = true;
      try {
        focusNode(node as Node, reveal, true);
        flush();
      } finally {
        instant = false;
      }
    },
    measureText: measure,
    openTextInput,
    viewport: () => internal.viewport(),
    parentNode: (node) => kitParent(node as Node),
    childNodes: (node) => kitChildren(node as Node),
    overlays: () => [...overlayRoot.children],
    keyDown,
    handleKey,
    pointer,
    flushLayout,
    render(this: VieStackAdapter, code) {
      const provided = this ?? adapter;
      const dispose = renderInto(
        () =>
          createComponent(HostProvider, {
            adapter: provided,
            get children() {
              return code();
            },
          }),
        app,
      );
      stage.requestFrame();
      return () => {
        dispose();
        stopFrames();
        stage.root.remove(app);
        stage.root.remove(overlayRoot);
      };
    },
  };
  setInternal(adapter, internal);
  return (options.extensions?.length ? extendAdapter(adapter, ...options.extensions) : adapter) as VieStackAdapter;
}

/**
 * Renders a tv-ui app with `renderer`: the adapter (with `options.extensions`), keys from the
 * document (remote keys included, Back as `"Back"`) and frames that call `onLayout`. Returns the
 * adapter; `dispose()` it to stop.
 */
export function render(code: () => Element, renderer: Stage, options?: VieStackOptions): VieStackAdapter & { dispose(): void } {
  const adapter = viestack(renderer, options);
  const stop = adapter.render(code);
  const onKey = (e: KeyboardEvent) => {
    if (options?.ignoreTarget?.(e.target)) return;
    if (adapter.handleKey(e as KeyLike & DomKey)) e.preventDefault();
  };
  watchKeyHold(document);
  document.addEventListener("keydown", onKey);
  return Object.assign(adapter, {
    dispose() {
      document.removeEventListener("keydown", onKey);
      stop();
    },
  });
}
