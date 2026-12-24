// Focus that lands without a list's own arrows must still be seen, and a long grid makes only the rows
// near the view. Under this adapter the core already brings focus into view however it lands (a key
// into a list the pointer scrolled, focus memory, `useFocus`): each list around it that leaves it out
// of view moves to where its keys would rest it. This extension adds, as adapter-solidtv's `reveal`:
// - `view` and `onScroll`, with which a long Card Grid makes only the rows near the view;
// - focus revealed again when a list around a just-given focus lays out (a row a grid makes as focus
//   comes to it, rows that come after the focus), until it settles;
// - an item a click (or a tap) focuses scrolls no list, even one that cuts it: the pointer's focus
//   lands where the item shows, and only the keys (and focus given without the pointer) move a list,
//   but in a list whose `selected` the app sets (the press chooses: genre chips, tabs) it comes into view;
// - a list not drawn yet (laid out for the first time since the last frame) moves at once.
// Event-driven: it runs once per focus change and per list move, never per frame on its own.
// A held key's eased scroll starts each new leg no further than SCROLL_LAG steps behind its target
// (`catchUp`), so on a slow TV the row never falls behind the focus and catches up as the key is let go.
// Opt-in: `render(app, renderer, { extensions: [reveal] })`, from `@tv-ui/adapter-viestack/reveal`.
// The `scroll` extension applies it too.
import { untrack } from "solid-js";
import type { Node } from "@js-stack/renderer";
import type { HostAdapterExtension, HostListState, HostView } from "@tv-ui/base";
import { catchUp, type Orientation, microtask } from "@tv-ui/core";
import { contains, internalOf, metas, type Meta, type VieStackInternal } from "./kit";

const applied = new WeakSet<VieStackInternal>();

/**
 * The slot a list with `fixedFocus` keeps the focus at, or null without it. Here, not in
 * ./fixed-focus, so an extension that only reads it (`nearestVisible`) carries none of that module.
 */
export const fixedSlot = (m: Meta | undefined): number | null => {
  const fixed = m?.content && !m.virtual ? (m.props.fixedFocus as boolean | number | undefined) : undefined;
  return fixed === undefined || fixed === false ? null : fixed === true ? 0 : Math.max(0, fixed);
};

/**
 * The part of `node` the stage shows along `o` once the lists around it get where they are going, in
 * the node's own pixels from its start: cut by the stage and by each clipping parent.
 */
export function viewOf(k: VieStackInternal, node: Node, o: Orientation): HostView {
  const v = o === "vertical";
  const at = k.placeOf(node, o);
  let start = 0;
  let end = v ? k.stage.height : k.stage.width;
  for (let p = node.parent; p; p = p.parent) {
    if (!p._clip) continue;
    const from = k.placeOf(p, o);
    start = Math.max(start, from);
    end = Math.min(end, from + (v ? p._h : p._w));
  }
  return { start: start - at, end: end - at };
}

/** Moves each list around `node` that leaves it out of view to where its keys would rest it. */
export function revealNode(k: VieStackInternal, node: Node, instant = false): void {
  let child = node;
  for (let list = k.kitParent(node); list; child = list, list = k.kitParent(list)) {
    if (!metas.get(list)?.content) continue;
    const next = k.restingOffset(list, child);
    if (next !== null) k.setOffset(list, next, !instant);
  }
}

/** Reads a list's target scroll offset, maximum offset and remembered child index, or `null` for other nodes. */
export function listState(k: VieStackInternal, node: unknown): HostListState | null {
  const n = node as Node;
  const m = metas.get(n);
  if (!m?.content) return null;
  const g = k.geometry(n);
  return {
    offset: Math.max(0, m.offset),
    max: g.max,
    selected: Math.max(0, m.virtual ? m.virtual.start() + m.selected : m.selected),
  };
}

/**
 * Places a list at `state` (`offset` and `selected`) at once without animation, and notifies
 * `onScroll` listeners when its offset changed. Returns whether the list was long enough to reach
 * the requested offset and selected index. A list whose `selected` prop the app sets keeps the app's
 * index: a grid's rows follow one column, and a row put back at the index it had once would send the
 * next Up or Down to an older column.
 */
export function restoreList(k: VieStackInternal, node: unknown, state: { offset?: number; selected?: number }): boolean {
  const n = node as Node;
  const m = metas.get(n);
  if (!m?.content) return false;
  const g = k.geometry(n);
  let offsetDone = true;
  if (state.offset !== undefined) {
    const target = Math.max(0, state.offset);
    const clamped = Math.min(target, g.max);
    if (Math.abs(clamped - m.offset) >= 0.5) k.setOffset(n, clamped, false);
    offsetDone = g.max >= target - 1;
  }
  let selectedDone = true;
  if (state.selected !== undefined && untrack(() => m.props.selected) === undefined) {
    const want = Math.max(0, state.selected);
    const count = m.virtual ? m.virtual.count() : m.content.children.length;
    if (count > want) {
      if (m.virtual) {
        const child = m.virtual.show(want);
        if (child) m.selected = m.content.children.indexOf(child);
      } else {
        m.selected = want;
      }
    } else if (want === 0) {
      m.selected = 0;
    } else {
      if (count > 0) m.selected = m.virtual ? Math.max(0, m.content.children.length - 1) : count - 1;
      selectedDone = false;
    }
  }
  return offsetDone && selectedDone;
}

/**
 * Adds the adapter's `view`, `onScroll`, `listState` and `restoreList` (a long Card Grid or Content
 * Rail makes only the items near the view with `view`/`onScroll`, and focus memory restores every
 * list's scroll position on Back with `listState`/`restoreList`), and reveals a just-given focus
 * again when a list around it lays out. `scroll` applies it too.
 */
export const reveal: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  if (applied.has(k)) return adapter;
  applied.add(k);
  const listeners = new Set<(lists?: readonly Node[]) => void>();
  const dirty = new Set<Node>();
  let queued = false;
  /** Tells the `onScroll` listeners, once after the current task, that a list moved or was laid out. */
  const scrolled = (list?: Node) => {
    if (list) dirty.add(list);
    if (queued || listeners.size === 0) return;
    queued = true;
    microtask(() => {
      queued = false;
      const batch = dirty.size ? [...dirty] : undefined;
      dirty.clear();
      listeners.forEach((fn) => fn(batch));
    });
  };
  // The focus last given, until it settles: a list around it that lays out brings it into view again.
  // It settles after a while, or when the pointer scrolls, so a later layout never pulls a list back
  // from where the pointer left it.
  let fresh: Node | undefined;
  let instant: Node | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  const { scrolled: prevScrolled, laidOut: prevLaidOut, focused: prevFocused } = k.hooks;
  const prevSettle = k.settle;
  k.settle = () => {
    prevSettle?.();
    fresh = instant = undefined;
  };
  k.hooks.scrolled = (list) => {
    prevScrolled?.(list);
    scrolled(list);
  };
  // Lists that took their first size since the last frame: they have not been drawn yet, so they move
  // at once (a row made with its chosen item focused, a page loaded or reloaded on it, shows it in
  // place on its first frame). Cleared by the next frame, and by a key: the remote's moves always ease.
  const seen = new WeakSet<Node>();
  const young = new Set<Node>();
  let drawn: (() => void) | undefined;
  k.addKeyLayer(() => void young.clear());
  k.hooks.laidOut = (list) => {
    prevLaidOut?.(list);
    if (!seen.has(list)) {
      seen.add(list);
      young.add(list);
      drawn ??= k.stage.onFrame(() => {
        young.clear();
        // Out of the renderer's loop over its listeners: taking one out inside it skips the next.
        const off = drawn;
        drawn = undefined;
        if (off) microtask(off);
      });
    }
    if (fresh && contains(list, fresh)) revealNode(k, fresh, fresh === instant);
    scrolled(list);
  };
  const prevScroll = k.hooks.scroll;
  k.hooks.scroll = (list, content, axis, to, step, animator) => {
    if (!young.has(list)) return !!prevScroll?.(list, content, axis, to, step, animator);
    content[axis] = to;
    return true;
  };
  // A held key's scroll trails its target by at most SCROLL_LAG steps, so it catches up at once when let go.
  const prevEasing = k.hooks.easing;
  k.hooks.easing = (content, axis, previous, next) => {
    prevEasing?.(content, axis, previous, next);
    content[axis] = catchUp(content[axis], previous, next);
  };
  k.hooks.focused = (node, byPointer, isInstant) => {
    prevFocused?.(node, byPointer, isInstant);
    // A click or a tap in a list whose `selected` the app sets (a row of genres, filters or tabs: the
    // press chooses) brings the item into view, as a key would; any other list stays where it shows.
    let child = node;
    if (byPointer && child)
      for (let list = k.kitParent(child); list; child = list, list = k.kitParent(list)) {
        const m = metas.get(list);
        if (!m?.content || untrack(() => m.props.selected) === undefined || fixedSlot(m) !== null) continue;
        const next = k.restingOffset(list, child);
        if (next !== null) k.setOffset(list, next, true);
      }
    clearTimeout(settle);
    fresh = byPointer || !node ? undefined : node;
    instant = isInstant && fresh ? fresh : undefined;
    if (fresh) settle = setTimeout(() => (fresh = instant = undefined), 2000);
  };
  return {
    ...adapter,
    view: (node, o) => viewOf(k, node as Node, o),
    onScroll(callback) {
      listeners.add(callback as (lists?: readonly Node[]) => void);
      return () => void listeners.delete(callback as (lists?: readonly Node[]) => void);
    },
    listState: (node) => listState(k, node),
    restoreList(node, state) {
      const done = restoreList(k, node, state);
      // Back put the list where it was: rows that come after it move it no more to rest the focus elsewhere.
      if (done && state.offset !== undefined && fresh && contains(node as Node, fresh)) k.settle?.();
      return done;
    },
  };
};
