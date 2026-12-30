// Scroll margins: a list with `scrollMargin` keeps the room it asks for between its focused child and
// the ends of the part of it that shows, as the focus moves. Moving down a page, the focused row stops
// `end` pixels before the view's end (a peek of the next row); moving up, `start` pixels after its
// start (clear of a header over the page). It works on top of the list's `scroll` (`edge` moves as
// little as it takes; `auto` and `always` rest the focused child `start` in), for every focus that
// lands without the pointer: a key, Back, `useFocus`, the arrow after the pointer scrolled (which
// `nearestVisible` lands between the margins). As without margins, a key that moves the selection
// rests the list as its `scroll` says, and other focus moves it only when the child is hidden; then
// the margins apply. The wheel, a drag and a bar scroll as they always do; a click moves no list, as
// under the reveal. The list's own scrolling (@solidtv/solid's
// withScrolling) is kept off (`scroll="none"`) and this moves it instead, eased by the list's own
// transition as a key's scroll is. Event-driven: it runs once per focus change and per layout of a
// list that holds the focus, never per frame.
// Opt-in: `createRendererWith([scrollMargin], options, target)`, from
// `@tv-ui/adapter-solidtv/scroll-margin`. It applies `reveal`. Without it, `scrollMargin` is ignored.
import { createEffect, createRoot, runWithOwner } from "solid-js";
import { ElementNode, activeElement } from "@solidtv/solid";
import { centerInMargin, keepInMargin, scrollMarginOf, type ScrollMargin } from "@tv-ui/core";
import type { HostAdapterExtension } from "@tv-ui/base";
import { AXIS } from "./held-edge";
import { listHooks } from "./list-hooks";
import { withoutAnimation } from "./instant";
import { restList, reveal } from "./reveal";
import { axisOf, fixedSlot, heldBy, isList, orientationOf, placeOf, restingMetrics, sizeOf, zones } from "./view";

/**
 * A list's margins, or `null` when it has none (or keeps its focus at a fixed place instead). Only a kit
 * List (`AXIS`) has them: a VirtualList's need ./virtual-scroll-margin, which draws it as one.
 */
function marginOf(list: ElementNode): { start: number; end: number; center: boolean } | null {
  const margin = (list as { scrollMargin?: number | ScrollMargin }).scrollMargin;
  return margin === undefined || !(AXIS in list) || fixedSlot(list) !== null ? null : scrollMarginOf(margin);
}

// How each list with margins scrolls (its `scroll`, as the host last set it: `none` while it fits),
// kept here while the node's own scrolling stays off.
const modes = new WeakMap<ElementNode, string>();
// The offset this extension last moved each list to: a list the pointer moved since stays where it is
// when it lays out again.
const placed = new WeakMap<ElementNode, number>();

/** Keeps the list's own scrolling off, remembering how it would have scrolled. */
function own(list: ElementNode): void {
  if (list.scroll !== "none") {
    // No `scroll` at all is @solidtv/solid's default, `auto`.
    modes.set(list, (list.scroll as string | undefined) ?? "auto");
    list.scroll = "none";
  }
}

// The lists whose selection moved while they held the focus (a key, `useFocus` to another child):
// they rest as their `scroll` says before the margins; others move only when the child is hidden.
const moved = new Set<ElementNode>();

/**
 * Moves `list` so its `child` (or, when the child is longer than the room between the margins, the
 * focused node in it) sits between the margins. A click's focus moves no list, as without margins.
 */
function keep(list: ElementNode, child: ElementNode, focused: ElementNode, instant: boolean, click: boolean): void {
  const margin = marginOf(list);
  if (!margin) return;
  own(list);
  const mode = modes.get(list) ?? "none";
  const changed = moved.delete(list) && !instant;
  if (mode === "none") return;
  const o = orientationOf(list);
  const axis = axisOf(o);
  if (click) return;
  const size = sizeOf(o);
  const metrics = restingMetrics(list, o);
  const max = Math.max(0, metrics.content - metrics.viewport);
  let at = (child[axis] as number) || 0;
  let length = (child[size] as number) || 0;
  if (margin.center) {
    // The row to centre: the innermost child of a list along this one's axis around the focus (a
    // grid's row, else the child itself), so Left and Right in it keep the same place.
    // The first child, when it fits in the view (a billboard at the page's top), is centred whole:
    // the rows inside it never scroll the page past its start.
    const kids = list.children.filter((c): c is ElementNode => c instanceof ElementNode);
    let row = child;
    for (let n = focused; n.parent && n !== child && !(child === kids[0] && length <= metrics.viewport); n = n.parent) {
      if (isList(n.parent) && orientationOf(n.parent) === o) {
        row = n;
        break;
      }
    }
    const lastChild = kids[kids.length - 1];
    const lastEnd = lastChild ? ((lastChild[axis] as number) || 0) + ((lastChild[size] as number) || 0) : 0;
    const next = centerInMargin(placeOf(row, o) - placeOf(list, o), (row[size] as number) || 0, metrics.viewport, max, margin.start, margin.end, lastEnd);
    placed.set(list, next);
    if (Math.abs(next - metrics.offset) < 0.5) return;
    if (instant) withoutAnimation(() => restList(list, o, next));
    else restList(list, o, next);
    return;
  }
  if (length > metrics.viewport - margin.start - margin.end && focused !== child) {
    at = placeOf(focused, o) - placeOf(list, o);
    length = (focused[size] as number) || 0;
  }
  // Where the list's own scrolling would rest it (a child it shows in full stays, unless a key moved
  // to it), then the margins on top.
  const first = list.children.find((c): c is ElementNode => c instanceof ElementNode);
  const shown = at >= metrics.offset - 0.5 && at + length <= metrics.offset + metrics.viewport + 0.5;
  const base =
    mode === "edge" || (shown && !changed) ? metrics.offset : mode === "center" ? at + length / 2 - metrics.viewport / 2 : at - ((first?.[axis] as number) || 0);
  const next = keepInMargin(Math.min(max, Math.max(0, base)), at, length, metrics.viewport, max, margin.start, margin.end);
  placed.set(list, next);
  if (Math.abs(next - metrics.offset) < 0.5) return;
  if (instant) withoutAnimation(() => restList(list, o, next));
  else restList(list, o, next);
}

/** Each list with margins around `node` keeps it between them. */
function keepAround(node: ElementNode, instant: boolean, click: boolean): void {
  for (let child = node, list = node.parent; list; child = list, list = list.parent) keep(list, child, node, instant, click);
}

const contains = (outer: ElementNode, node: ElementNode | undefined) => {
  for (let n = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

// The focus as this extension last saw it, the node a click is about to focus, and one given at once.
let last: ElementNode | undefined;
let pressed: ElementNode | undefined;
let instantNode: ElementNode | undefined;
let lastInstant = false;
// The focus last given was a click's: a layout after it moves no list either.
let lastClick = false;

let watching = false;
/** Follows the focus, once for the app: the first List calls it. */
function watchFocus(): void {
  if (watching) return;
  watching = true;
  // Under no owner: the root outlives the screen whose first List made it.
  runWithOwner(null, () =>
    createRoot(() =>
      createEffect(activeElement, (focused) => {
        const node = focused instanceof ElementNode ? focused : undefined;
        const click = !!pressed && contains(pressed, node);
        const instant = !!instantNode && contains(instantNode, node);
        pressed = instantNode = undefined;
        last = node;
        lastInstant = instant;
        lastClick = click;
        if (node) keepAround(node, instant, click);
        moved.clear();
      }),
    ),
  );
}

/**
 * A list inside a centred one along the same axis whose own box holds all its rows (a grid in a page,
 * as tall as its rows) does not scroll itself, even where the stage cuts it: the page centres its rows.
 * One in a clip box shorter than its rows scrolls itself there.
 * The host sets its scrolling again on each key: it is turned off just before it runs.
 */
function held(list: ElementNode): boolean {
  const o = orientationOf(list);
  for (let p = list.parent; p; p = p.parent)
    if (isList(p) && orientationOf(p) === o && marginOf(p)?.center) return heldBy(list, p, o);
  return false;
}

let hooked = false;

/**
 * Turns on `scrollMargin` on the adapter's lists: the focused child keeps the room the list asks for
 * from the ends of its view as the focus moves. It applies `reveal` too.
 */
export const scrollMargin: HostAdapterExtension = (adapter) => {
  adapter = reveal(adapter);
  if (hooked) return adapter;
  hooked = true;
  const { made, selected, laidOut, pointerFocus, instant, held: prevHeld } = listHooks;
  listHooks.held = (list) => !!prevHeld?.(list) || held(list);
  listHooks.made = () => {
    made?.();
    watchFocus();
  };
  // A key moved the selection: the host just set the list's scrolling again; it stays off, and the
  // focus, once it lands, moves the list.
  listHooks.selected = (list) => {
    selected?.(list);
    if (list.scroll !== "none" && held(list)) list.scroll = "none";
    if (!marginOf(list)) return;
    own(list);
    if (last && contains(list, last)) moved.add(list);
  };
  // Its children took their sizes: the focused child moved with them goes back between the margins,
  // unless the pointer scrolled the list since.
  // Every list with margins around the focus is put back, not only the one that laid out: the reveal
  // may move the page when a grid in it lays out (to show the whole grid).
  listHooks.laidOut = (list) => {
    const focus = last && contains(list, last) ? last : undefined;
    // The lists around the focus still where this extension placed them, before the other hooks run.
    const kept: ElementNode[] = [];
    for (let p = focus?.parent; p; p = p.parent) {
      if (!marginOf(p)) continue;
      const at = placed.get(p);
      if (at === undefined || Math.abs(restingMetrics(p, orientationOf(p)).offset - at) < 0.5) kept.push(p);
    }
    laidOut?.(list);
    if (marginOf(list)) own(list);
    if (!focus || last !== focus) return;
    for (const p of kept) {
      let child: ElementNode | undefined = focus;
      while (child && child.parent !== p) child = child.parent;
      if (child) keep(p, child, focus, lastInstant, lastClick);
    }
  };
  listHooks.pointerFocus = (node) => {
    pointerFocus?.(node);
    pressed = node;
  };
  listHooks.instant = (node) => {
    instant?.(node);
    instantNode = node;
    setTimeout(() => instantNode === node && (instantNode = undefined));
  };
  // The nearest-visible focus counts only what shows between the margins.
  zones.of = (list, o, v) => {
    const margin = marginOf(list);
    return margin ? { ...v, at: v.at + margin.start, end: v.end - margin.end } : v;
  };
  return adapter;
};
