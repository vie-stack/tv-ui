// Fixed focus: a list with `fixedFocus` keeps the focused child at one place on screen and scrolls
// under it, and tells a focus mask (`onFocusPlace`) where the focus shows. A key that moves the focus
// in such a list moves the row, not the focus, until the list cannot scroll further (near its start
// and its end); focus that enters it, or comes back on Back, is brought to its place the same way. An
// item a click or a tap focuses stays where it shows: the row does not move, and the mask goes to it. The list's own scrolling (@solidtv/solid's withScrolling) is kept off
// (`scroll="none"`) and this moves it instead, eased by the list's own transition as a key's scroll is.
// Event-driven: it runs once per focus change and per list move, never per frame on its own.
// Opt-in: `createRendererWith([fixedFocus], options, target)`, from `@tv-ui/adapter-solidtv/fixed-focus`.
// Without it, `fixedFocus` is ignored (the list scrolls as its `scroll` says) and no place is reported.
import { createEffect, createRoot, runWithOwner } from "solid-js";
import { ElementNode, activeElement } from "@solidtv/solid";
import type { FocusPlace, HostAdapterExtension } from "@tv-ui/base";
import { listHooks } from "./list-hooks";
import { withoutAnimation } from "./instant";
import { maskSlides, slideMask } from "./mask-slide";
import { restList, reveal } from "./reveal";
import { axisOf, fixedSlot, goingTo, onScroll, orientationOf, restingMetrics, type ListNode } from "./view";

export { fixedSlot };

/** A kit List under this adapter: the props `fixedFocus` and `onFocusPlace` land on the node. */
interface FixedNode extends ListNode {
  fixedFocus?: boolean | number;
  onFocusPlace?: (place: FocusPlace | null) => void;
}


const contains = (outer: ElementNode, node: ElementNode | undefined) => {
  for (let n = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

/** The child of `list` that holds `node`. */
const childOf = (list: ElementNode, node: ElementNode) => {
  let n: ElementNode | undefined = node;
  while (n && n.parent !== list) n = n.parent;
  return n;
};

// The place each list reported last: the same place is not reported again.
const reported = new WeakMap<ElementNode, string>();
// Where each list last showed its focused child along its line, from its own start as it rests.
const shownAt = new WeakMap<ElementNode, number>();

/** Where `child` shows along `list`'s line once the list gets where it is going. */
const alongOf = (list: ElementNode, child: ElementNode) => {
  const o = orientationOf(list);
  return ((child[axisOf(o)] as number) || 0) - restingMetrics(list, o).offset;
};

/**
 * Tells a list's focus mask where the focused node shows once the lists get where they are going, in
 * the list's own box as it rests: the focused node itself, not only the list's child that holds it
 * (a card in a grid's row, the thumbnail of a row with text beside it). Nothing is reported while the
 * focus is not in `child` yet (a key's selection, before the focus lands) or sits on a node of no size
 * (a windowed row's stand-in, which hands the focus on to its row once made).
 */
function report(list: FixedNode, child: ElementNode, instant: boolean): void {
  const o = orientationOf(list);
  shownAt.set(list, alongOf(list, child));
  const call = list.onFocusPlace;
  const focused = last && contains(child, last) ? last : undefined;
  if (!call || !focused) return;
  const width = (focused.width as number) || 0;
  const height = (focused.height as number) || 0;
  if (!width || !height) return;
  let x = 0;
  let y = 0;
  for (let n: ElementNode | undefined = focused; n && n !== list; n = n.parent) {
    x += goingTo(n, "horizontal");
    y += goingTo(n, "vertical");
  }
  const offset = restingMetrics(list, o).offset;
  if (o === "vertical") y -= offset;
  else x -= offset;
  const place = { x, y, width, height, instant };
  const key = `${x} ${y} ${width} ${height}`;
  if (reported.get(list) === key) return;
  reported.set(list, key);
  // Outside any owner, as the list's other callbacks run: the app may set signals in it.
  runWithOwner(null, () => call(place));
}

// While this module moves a list itself, the place it reports is the one that counts.
let holding = false;

/** Moves `list` so `child` sits at its slot, as far as the list's ends allow, and reports where it shows. */
function hold(list: FixedNode, slot: number, child: ElementNode, instant: boolean, click = false): void {
  const o = orientationOf(list);
  // The list's own scrolling stays off: this moves it.
  if (list.scroll !== "none") list.scroll = "none";
  const kids = list.children as ElementNode[];
  const metrics = restingMetrics(list, o);
  const max = Math.max(0, metrics.content - metrics.viewport);
  const axis = axisOf(o);
  const at = (child[axis] as number) || 0;
  const from = (kids[Math.min(slot, kids.length - 1)]?.[axis] as number) || 0;
  const offset = click
    ? metrics.offset
    : metrics.content <= metrics.viewport + 0.5 || listHooks.held?.(list)
      ? 0
      : Math.min(max, Math.max(0, at - from));
  if (Math.abs(offset - metrics.offset) >= 0.5) {
    holding = true;
    try {
      if (instant) withoutAnimation(() => restList(list, o, offset));
      else restList(list, o, offset);
    } finally {
      holding = false;
    }
  }
  report(list, child, instant);
}

// The focus as this module last saw it, one given at once, and the node a click is about to focus.
let last: ElementNode | undefined;
let instantNode: ElementNode | undefined;
let pressedNode: ElementNode | undefined;

/** Each list with `fixedFocus` around `node` holds it at its slot; a click's focus stays where it shows. */
function holdAround(node: ElementNode | undefined, instant: boolean, click: boolean): void {
  for (let child = node, list = node?.parent; child && list; child = list, list = list.parent) {
    const slot = fixedSlot(list);
    if (slot !== null) hold(list as FixedNode, slot, child, instant, click);
  }
}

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
        // Focus given at once to `instantNode` lands on it or inside it (a list hands it on).
        const instant = !!instantNode && contains(instantNode, node);
        const click = !!pressedNode && contains(pressedNode, node);
        instantNode = pressedNode = undefined;
        // The lists the focus left show no mask.
        for (let p = last?.parent; p; p = p.parent) {
          const call = (p as FixedNode).onFocusPlace;
          if (call && fixedSlot(p) !== null && !contains(p, node)) {
            reported.delete(p);
            runWithOwner(null, () => call(null));
          }
        }
        last = node;
        holdAround(node, instant, click);
      }),
    ),
  );
  // The pointer moved a list under the focus (the wheel, a drag, a bar): its mask follows the focused child at once.
  onScroll((lists) => {
    if (holding || !last || !lists) return;
    for (const list of lists) {
      if (fixedSlot(list) === null || !contains(list, last)) continue;
      const child = childOf(list, last);
      if (child) report(list as FixedNode, child, true);
    }
  });
}

let hooked = false;

/**
 * Turns on `fixedFocus` and `onFocusPlace` on the adapter's lists: the focus stays at the list's slot
 * while the list scrolls under it, and a focus mask hears where it shows (and moves with the page around
 * it: `slideMask`). It applies `reveal` too.
 */
export const fixedFocus: HostAdapterExtension = (adapter) => {
  // The reveal comes first (its `view`, `onScroll`, `listState` and `restoreList` too), and these hooks after its own.
  adapter = reveal(adapter);
  adapter = { ...adapter, slideMask };
  if (hooked) return adapter;
  hooked = true;
  maskSlides();
  const { made, selected, laidOut, instant, pointerFocus } = listHooks;
  listHooks.pointerFocus = (node) => {
    pointerFocus?.(node);
    pressedNode = node;
  };
  listHooks.made = () => {
    made?.();
    watchFocus();
  };
  // A key moved the selection: the list moves before its own scrolling would run (kept off here).
  listHooks.selected = (list) => {
    selected?.(list);
    const slot = fixedSlot(list);
    const child = list.children[list.selected ?? 0] as ElementNode | undefined;
    if (slot === null || !child) return;
    // Only a list that holds the focus moves: a selection set from outside waits for the focus.
    if (last && contains(list, last)) hold(list as FixedNode, slot, child, false);
    else if (list.scroll !== "none") list.scroll = "none";
  };
  // Its children took their sizes. A page appended after the focus leaves the focused child where it
  // shows: the row stays (a jump would show cards not made yet), and the next key moves on from there.
  // Children before it that moved it (cards made, the first layout) put it back at its slot.
  listHooks.laidOut = (list) => {
    laidOut?.(list);
    // A list inside one with fixed focus laid out (a grid's row made, as on Back): the focused card
    // took its place in it, and the mask goes there at once.
    for (let p = list.parent; p && last && contains(list, last); p = p.parent) {
      const child = fixedSlot(p) !== null ? childOf(p, last) : undefined;
      if (child) report(p as FixedNode, child, true);
    }
    const slot = fixedSlot(list);
    if (slot === null) return;
    const child = last && contains(list, last) ? childOf(list, last) : undefined;
    const at = shownAt.get(list);
    if (child && at !== undefined && Math.abs(alongOf(list, child) - at) < 0.5) return report(list as FixedNode, child, true);
    if (child) hold(list as FixedNode, slot, child, false);
    else if (list.scroll !== "none") list.scroll = "none";
  };
  listHooks.instant = (node) => {
    instant?.(node);
    instantNode = node;
    // Forgotten once that focus has landed (a focus that did not move leaves no mark for the next one).
    setTimeout(() => instantNode === node && (instantNode = undefined));
  };
  return adapter;
};
