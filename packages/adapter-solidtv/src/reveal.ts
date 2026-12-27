// Focus that lands without a list's own key scroll must still be seen. A key that moves focus inside
// a list scrolls it (@solidtv/solid's withScrolling); focus that arrives another way does not: a key
// that enters a rail the pointer scrolled (the rail's remembered card is where it was), focus given
// back to a far row of a page (focus memory, `useFocus`), a row a grid creates as focus comes to it.
// After each focus change, every list around the focused node that leaves it fully or partly out of
// view moves so it rests where the keys would have put it. Event-driven: it runs once per focus
// change, never per frame, and does nothing when the focus is in view.
// Opt-in, with the adapter's `view` and `onScroll` (a long grid makes only the rows near the view with
// them): `createRendererWith([reveal], options, target)`, from `@tv-ui/adapter-solidtv/reveal`.
// The `scroll` extension applies it too. A click (or a tap) scrolls no list: the item it focuses stays
// where it shows, even when a list cuts it at an edge; only the keys (and focus given without the
// pointer) move a list.
import { createEffect, createRoot, runWithOwner } from "solid-js";
import { Config, ElementNode, activeElement } from "@solidtv/solid";
import type { HostAdapterExtension, HostListState } from "@tv-ui/base";
import { appSelected, listHooks } from "./list-hooks";
import { withoutAnimation } from "./instant";
import { absOf, axisOf, fixedSlot, isList, onScroll, orientationOf, placeOf, restOf, restingMetrics, scrolled, sizeOf, view, type ListNode } from "./view";
import { catchUp, type Orientation } from "@tv-ui/core";

/**
 * Where `list` would rest, as an offset from its start, for `child` to sit where the keys put it, or
 * `null` when the child shows in full (or the list does not scroll). A list that keeps the focused
 * child at its start (`scroll` `auto` or `always`) brings it to the start, as far as its end allows;
 * `center` centers it; `edge` scrolls as little as it can, the list's gap around the child, and at
 * the view's end as far in as the list keeps there (`trail`).
 */
export function restingOffset(list: ElementNode, child: ElementNode, o: Orientation = orientationOf(list)): number | null {
  const mode = list.scroll;
  if (mode === "none") return null;
  const metrics = restingMetrics(list, o);
  const view = metrics.viewport - metrics.trail;
  const whole = child;
  let start = (child[axisOf(o)] as number) || 0;
  let length = (child[sizeOf(o)] as number) || 0;
  const foot = start + length;
  // A child longer than the view (a grid with more rows than the stage shows) is shown by the row of it with the focus.
  child = aimOf(child, o, view);
  if (child !== whole) {
    start += placeOf(child, o) - placeOf(whole, o);
    length = (child[sizeOf(o)] as number) || 0;
  }
  // The focused node inside the child with its `reach` (its ring) on each side, which must show whole.
  let lo = start;
  let hi = start + length;
  const focused = activeElement() as ElementNode | undefined;
  const reach = focused instanceof ElementNode ? ((focused as { reach?: number }).reach ?? 0) : 0;
  if (reach && inside(child, focused!)) {
    const from = start + placeOf(focused!, o) - placeOf(child, o);
    // At most its reach past the child's own box: a node that lies outside it (a child that
    // overflows its box) is the lists inside the child's to show.
    lo = Math.min(lo, Math.max(from, start) - reach);
    hi = Math.max(hi, Math.min(from + ((focused![sizeOf(o)] as number) || 0), start + length) + reach);
  }
  // Its end is the view's less the inset the list keeps there (`trail`), as the keys' end: a tab the
  // row scrolls to rests as far in from the edge as the row starts.
  if (lo >= metrics.offset - 0.5 && hi <= metrics.offset + view + 0.5) return null;
  // A ring that would be cut at the list's end still shows whole: the list goes that much further. One
  // that lies in the inset kept there (`trail`) shows already, so the list stops at its end.
  const max = Math.max(0, metrics.content - metrics.viewport, hi - metrics.viewport);
  const clamp = (v: number) => Math.min(max, Math.max(0, v));
  // The child's start as long as the focus shows from there, else the focused row's.
  const top = (whole[axisOf(o)] as number) || 0;
  if (mode === "auto" || mode === "always") return clamp(hi <= top + view ? top : start);
  if (mode === "center") return clamp(start + length / 2 - metrics.viewport / 2);
  // As little as it takes, with the list's gap around the child: to its start from before, to its end
  // from after; the last child rests the list at its end.
  const margin = (list.gap as number) || 0;
  const last = whole === list.children[list.children.length - 1] && start + length >= foot - 0.5;
  const before = Math.min(start - margin, lo);
  const after = Math.max(start + length + margin, hi);
  const next = clamp(lo < metrics.offset || after - before > view ? before : last ? max : after - view);
  return Math.abs(next - metrics.offset) < 0.5 ? null : next;
}

/** What a list shows for the focus in `child`: the child, or where it is longer than the `view` the row of it that holds the focus. */
function aimOf(child: ElementNode, o: Orientation, view: number): ElementNode {
  const focused = activeElement() as ElementNode | undefined;
  let aim = child;
  while (((aim[sizeOf(o)] as number) || 0) > view && focused instanceof ElementNode && aim !== focused && inside(aim, focused)) {
    let next: ElementNode = focused;
    for (let n: ElementNode = focused; n !== aim; n = n.parent!) if (isList(n.parent!) && orientationOf(n.parent!) === o) next = n;
    aim = next;
  }
  return aim;
}

/** Whether `node` is `child` or lies inside it. */
const inside = (child: ElementNode, node: ElementNode) => {
  for (let n: ElementNode | undefined = node; n; n = n.parent) if (n === child) return true;
  return false;
};

/**
 * Before a list's eased scroll goes on to `next` along `axis`, brings it within SCROLL_LAG steps of
 * it (`catchUp`): a held key's scroll, which each new target starts again from where it is, never
 * falls further behind the focus, and catches up at once when the key is let go. Called before the
 * new target is written, while the node still holds the last one.
 */
export function trailAtMost(list: ElementNode, axis: "x" | "y", next: number): void {
  const lng = list.lng as unknown as Record<"x" | "y", number> | undefined;
  if (!lng || !list.rendered || !Config.animationsEnabled) return;
  // A list whose own selection has not moved yet (the focus moves in a list inside it) eases as its keys would.
  const eased = list as { transitionDown?: ElementNode["transition"]; transitionRight?: ElementNode["transition"] };
  list.transition ??= axis === "y" ? eased.transitionDown : eased.transitionRight;
  // A spring scroll takes it over, with no catch-up jump.
  if (listHooks.scrolling?.(list, axis, next)) return;
  const now = lng[axis];
  const from = catchUp(now, (list[axis] as number) ?? now, next);
  // The renderer's running ease starts its next leg from where the node is.
  if (from !== now) lng[axis] = from;
  listHooks.sent?.(list, from - now);
}

/** @solidtv/solid's own scrolling tells a list where it goes next (`onScrolled`) just before it writes it. */
const onScrolled = (list: ElementNode, next: number) => trailAtMost(list, list.flexDirection === "column" ? "y" : "x", next);

/** Has a list's own scrolling (@solidtv/solid's) start each leg within the lag too. */
const trailing = (list: ElementNode) => {
  const node = list as ElementNode & { onScrolled?: typeof onScrolled };
  if (!node.onScrolled) node.onScrolled = onScrolled;
};

/**
 * Puts a list at `offset` from its start, eased by its own transition as a key's scroll is. Before
 * its first scroll, it records what @solidtv/solid's own scrolling records then, so the keys go on
 * from here and can still scroll back to the start.
 */
export function restList(node: ElementNode, o: Orientation, offset: number): void {
  const list = node as ListNode;
  const axis = axisOf(o);
  const rest = restOf(list, o);
  list._initialPosition ??= rest;
  list.offset ??= rest;
  list._screenOffset ??= absOf(list, o) - ((list.lng[axis] as number) ?? 0);
  const position = rest - offset;
  trailAtMost(list, axis, position);
  list._targetPosition = position;
  list[axis] = position;
  scrolled(list);
}

const AT_ONCE = { duration: 0 };

/** Reads a list's target scroll offset, maximum offset and remembered child index, or `null` for other nodes. */
export function listState(node: unknown): HostListState | null {
  const n = node as ElementNode;
  if (!isList(n)) return null;
  const o = orientationOf(n);
  const m = restingMetrics(n, o);
  return {
    offset: m.offset > 0 ? m.offset : 0,
    max: m.content > m.viewport ? m.content - m.viewport : 0,
    selected: Math.max(0, n.selected || 0),
  };
}

/**
 * Places a list at `state` (`offset` and `selected`) at once without animation, and notifies
 * `onScroll` listeners when its offset changed. Returns whether the list was long enough to reach
 * the requested offset and selected index.
 */
export function restoreList(node: unknown, state: { offset?: number; selected?: number }): boolean {
  const list = node as ListNode;
  if (!isList(list)) return false;
  const o = orientationOf(list);
  const m = restingMetrics(list, o);
  const max = Math.max(0, m.content - m.viewport);
  let offsetDone = true;
  if (state.offset !== undefined) {
    const target = Math.max(0, state.offset);
    const clamped = Math.min(target, max);
    if (Math.abs(clamped - m.offset) >= 0.5) {
      withoutAnimation(() => {
        const axis = axisOf(o);
        const rest = restOf(list, o);
        list._initialPosition ??= rest;
        list.offset ??= rest;
        list._screenOffset ??=
          list.lng[o === "vertical" ? "absY" : "absX"] !== undefined
            ? absOf(list, o) - ((list.lng[axis] as number) ?? 0)
            : list.parent
              ? placeOf(list.parent, o)
              : 0;
        const position = rest - clamped;
        list._targetPosition = position;
        const lng = list.lng as { animateProp?: (name: string, value: number, settings: object) => unknown } & Record<string, unknown>;
        lng.animateProp?.(axis, position, AT_ONCE);
        lng[axis] = position;
        list[axis] = position;
      });
      scrolled(list);
    }
    offsetDone = max >= target - 1;
    // Back put the list where it was: rows that come after it move it no more to rest the focus elsewhere.
    for (let n = offsetDone ? fresh?.parent : undefined; n; n = n.parent) if (n === list) settleFocus();
  }
  let selectedDone = true;
  // A list whose `selected` the app sets keeps the app's index (a grid's rows follow one column).
  if (state.selected !== undefined && !appSelected.has(list)) {
    const want = Math.max(0, state.selected);
    const count = list.children.length;
    if (count > want) list.selected = want;
    else if (want === 0) list.selected = 0;
    else {
      if (count > 0) list.selected = count - 1;
      selectedDone = false;
    }
  }
  return offsetDone && selectedDone;
}

/**
 * Moves each list around `node` that leaves it out of view to where the keys would rest it, and
 * selects in each the child that holds it, so the next arrow goes on from there (a list that held the
 * focus already hears no focus change when it moves inside it).
 */
export function revealNode(node: ElementNode): void {
  for (let child = node, list = node.parent; list; child = list, list = list.parent) {
    if (!isList(list)) continue;
    const index = list.children.indexOf(child);
    if (index >= 0 && list.selected !== index) list.selected = index;
    const o = orientationOf(list);
    const next = restingOffset(list, child, o);
    if (next !== null) restList(list, o, next);
  }
}

/**
 * A click or a tap in a list whose `selected` the app sets (a row of genres, filters or tabs: the
 * press chooses) brings the item into view, as a key would; any other list stays where it shows.
 */
function revealChosen(node: ElementNode): void {
  for (let child = node, list = node.parent; list; child = list, list = list.parent) {
    if (!isList(list) || !appSelected.has(list) || fixedSlot(list) !== null) continue;
    const o = orientationOf(list);
    const next = restingOffset(list, child, o);
    if (next !== null) restList(list, o, next);
  }
}

// The nodes a click focused, oldest first (a hero's swipe surface hands the focus on at once, so two may wait): the
// reveal leaves them where they show, and no list scrolls for them, even one that cuts them.
let pressed: ElementNode[] = [];
/** Marks the focus the pointer is about to give `node`, which the reveal leaves alone. */
const focusedByPointer = (node: ElementNode) => void pressed.push(node);

// The focus last given, until it settles: a list around it that lays out (rows that come after the
// focus, a grid that creates the focused row) brings it into view again. It settles after a while, or
// when the pointer scrolls, so a later layout never pulls a list back from where the pointer left it.
let fresh: ElementNode | undefined;
let settle: ReturnType<typeof setTimeout> | undefined;
// The focus given at once (`focus(node, { instant: true })`) until it settles: its lists move without
// a transition, also when they lay out after it.
let instant: ElementNode | undefined;
/** Forgets the focus last given: the pointer moved a list since. */
export const settleFocus = () => void (fresh = instant = undefined);

/** A list laid out: if it holds the focus last given, that focus comes into view again. */
function revealAfterLayout(list: ElementNode): void {
  for (let n = fresh?.parent; n; n = n.parent) {
    if (n !== list) continue;
    const node = fresh!;
    if (node === instant) withoutAnimation(() => revealNode(node));
    else revealNode(node);
    return;
  }
}

let watching = false;
/** Starts the reveal, once for the app: the first List calls it. */
function watchFocus(): void {
  if (watching) return;
  watching = true;
  // Under no owner: the root outlives the screen whose first List made it.
  runWithOwner(null, () =>
    createRoot(() =>
      createEffect(activeElement, (node) => {
        let at = -1;
        for (let n = node as ElementNode | undefined; n && at < 0; n = n.parent) at = pressed.lastIndexOf(n);
        const skip = at >= 0;
        // Those given after it still come; none of them: a focus no click gave, so none is waited for.
        pressed = skip ? pressed.slice(at + 1) : [];
        fresh = undefined;
        if (!(node instanceof ElementNode)) return;
        if (skip) return revealChosen(node);
        fresh = node;
        if (node !== instant) instant = undefined;
        clearTimeout(settle);
        settle = setTimeout(settleFocus, 2000);
        if (node === instant) withoutAnimation(() => revealNode(node));
        else revealNode(node);
      }),
    ),
  );
}

/**
 * Brings focus into view however it lands (focus memory, `useFocus`, a key into a list the pointer
 * scrolled, a row a grid makes as focus comes to it), and adds the adapter's `view` and `onScroll`,
 * with which a long Card Grid makes only the rows near the view. A held key's eased scroll starts each
 * new leg no further than SCROLL_LAG steps behind its target (`trailAtMost`). `scroll` applies it too.
 */
export const reveal: HostAdapterExtension = (adapter) => {
  // Once: `fixedFocus` applies it first and chains its own hooks after these, which stay.
  if (listHooks.made) return { ...adapter, view, onScroll, listState, restoreList };
  listHooks.made = watchFocus;
  listHooks.selected = (list) => {
    trailing(list);
    scrolled(list);
  };
  listHooks.laidOut = (list) => {
    trailing(list);
    revealAfterLayout(list);
    scrolled(list);
  };
  listHooks.pointerFocus = focusedByPointer;
  listHooks.instant = (node) => void (instant = node);
  return { ...adapter, view, onScroll, listState, restoreList };
};
