// Where lists rest, where they are going, and what part of a node the stage shows: read by the focus
// reveal (./reveal), the scroll extension (./scroll) and a grid that creates only the rows near the
// view (`view` and `onScroll` on the adapter). Nothing here runs per frame: a list says it moved
// (`scrolled`) when a key, a reveal or the pointer moves it, and the listeners hear it once, after.
import { ElementNode } from "@solidtv/solid";
import type { HostView } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { microtask } from "@tv-ui/core";
import { ownedAlong } from "./list-hooks";

/** What @solidtv/solid's list scrolling (withScrolling) keeps on a Row or a Column. */
export interface ListNode extends ElementNode {
  /** Where the list sat before it first scrolled. */
  _initialPosition?: number;
  /** Where its last scroll sent it. */
  _targetPosition?: number;
  /** The parent's place on the stage less the list's, from the first scroll. */
  _screenOffset?: number;
  /** The position it scrolls back to at its start. */
  offset?: number;
}

export const axisOf = (o: Orientation) => (o === "vertical" ? "y" : "x");
export const sizeOf = (o: Orientation) => (o === "vertical" ? "height" : "width");
export const absOf = (node: ElementNode, o: Orientation) => ((o === "vertical" ? node.lng.absY : node.lng.absX) as number) || 0;
/** A Row or a Column of @solidtv/solid (the kit's List), which moves focus and scrolls along its axis. */
export const isList = (node: ElementNode) => (node as { scrollToIndex?: unknown }).scrollToIndex !== undefined;
/**
 * The slot a list with `fixedFocus` keeps the focus at, or null without it. Here, not in
 * ./fixed-focus, so an extension that only reads it (`nearestVisible`) carries none of that module.
 */
export function fixedSlot(node: ElementNode | undefined): number | null {
  const fixed = node && isList(node) ? (node as { fixedFocus?: boolean | number }).fixedFocus : undefined;
  return fixed === undefined || fixed === false ? null : fixed === true ? 0 : Math.max(0, fixed);
}
export const orientationOf = (list: ElementNode): Orientation => (list.flexDirection === "column" ? "vertical" : "horizontal");
/** A node's place in its parent along `o`, where it is going: a list scrolling along `o` is where its scroll sends it. */
export const goingTo = (n: ElementNode, o: Orientation) => (isList(n) && orientationOf(n) === o ? targetOf(n as ListNode, o) : (n[axisOf(o)] as number) || 0);

/** The stage's length along `o`. */
const stageOf = (node: ElementNode, o: Orientation): number => {
  const root = (node.lng as { stage?: { root?: { w: number; h: number } } }).stage?.root;
  return (o === "vertical" ? root?.h : root?.w) ?? (o === "vertical" ? 1080 : 1920);
};

/** Where the list rests in its parent: before its first scroll, or now when it never scrolled. */
export const restOf = (node: ListNode, o: Orientation) => node._initialPosition ?? (node[axisOf(o)] as number) ?? 0;
/** Where the list is going: where its last scroll sent it, else where it is. */
export const targetOf = (node: ListNode, o: Orientation) => node._targetPosition ?? (node[axisOf(o)] as number) ?? 0;

/**
 * Where a list shows, along its axis, in stage pixels: `at`, where its box starts at rest; `end`,
 * where the part that shows ends (its clipping parent's end, else the stage's); `trail`, the space
 * it keeps after its content once scrolled to its end. That is the end the remote stops at
 * (`holdWhileFits` in ./host sets it): as far in from its view's end as the list rests from its
 * view's start (the stage's, or for a row its clipping parent's; a column in a clipping parent keeps
 * none), so a rail at the safe area ends at the safe area.
 */
export function listView(node: ElementNode, o: Orientation): { at: number; end: number; trail: number } {
  const parent = node.parent;
  // The parent's place on the stage, which the list's scrolling never moves, and the list's rest in it.
  const from = parent ? absOf(parent, o) : 0;
  const at = from + restOf(node as ListNode, o);
  // A list as long as its rows inside one that does not follow the focus (`scroll="none"`: a dialog's
  // fitted body, a scrolling body) along its axis is that list's to scroll: its view is its own box.
  if (contentOf(node, o) <= ((node[sizeOf(o)] as number) || 0) + 0.5 && ownedAlong(node, o === "vertical", contentOf(node, o))) return { at, end: at + ((node[sizeOf(o)] as number) || 0), trail: 0 };
  if (parent?.clipping) return { at, end: from + ((parent[sizeOf(o)] as number) || 0), trail: o === "vertical" ? 0 : Math.max(0, at - from) };
  return { at, end: stageOf(node, o), trail: Math.max(0, at) };
}

/**
 * Set by the `scrollMargin` extension (./scroll-margin): the part of a list's view its focused child
 * keeps to, its margins taken off. Empty without it, so the nearest-visible focus carries none of it.
 */
export const zones: { of?: (list: ElementNode, o: Orientation, view: { at: number; end: number; trail: number }) => { at: number; end: number; trail: number } } = {};

/** Where a list shows (see {@link listView}), less its scroll margins when the `scrollMargin` extension is on. */
export const zoneOf = (list: ElementNode, o: Orientation) => {
  const v = listView(list, o);
  return zones.of ? zones.of(list, o, v) : v;
};

/** The list's content length: how far its children reach, or its own laid-out size (with its padding) when longer. */
export function contentOf(node: ElementNode, o: Orientation): number {
  let end = 0;
  for (const child of node.children) {
    if (!(child instanceof ElementNode)) continue;
    end = Math.max(end, ((child[axisOf(o)] as number) || 0) + ((child[sizeOf(o)] as number) || 0));
  }
  return Math.max(end, (node[sizeOf(o)] as number) || 0);
}

/**
 * A list's content and viewport (as `scrollMetrics` in ./scroll gives them) and how far it has
 * scrolled once it gets where it is going: a key's scroll counts at its end. `trail`: the space the
 * content keeps after its last child once cut (`listView`'s), 0 when it fits.
 */
export function restingMetrics(node: ElementNode, o: Orientation): { content: number; viewport: number; offset: number; trail: number } {
  const list = node as ListNode;
  const view = listView(list, o);
  const viewport = Math.max(0, view.end - view.at);
  let content = contentOf(list, o);
  const trail = content > viewport ? view.trail : 0;
  return { content: content + trail, viewport, offset: restOf(list, o) - targetOf(list, o), trail };
}

/** Where `node` starts on the stage along `o` once the lists around it get where they are going. */
export function placeOf(node: ElementNode, o: Orientation): number {
  let at = 0;
  for (let n: ElementNode | undefined = node; n; n = n.parent) at += goingTo(n, o);
  return at;
}

/**
 * The part of `node` the stage shows along `orientation` once the lists around it get where they
 * are going, in the node's own pixels from its start: cut by the stage and by each clipping parent.
 */
export function view(node: unknown, o: Orientation): HostView {
  const n = node as ElementNode;
  const at = placeOf(n, o);
  let start = 0;
  let end = stageOf(n, o);
  for (let p = n.parent; p; p = p.parent) {
    if (!p.clipping) continue;
    const from = placeOf(p, o);
    start = Math.max(start, from);
    end = Math.min(end, from + ((p[sizeOf(o)] as number) || 0));
  }
  return { start: start - at, end: end - at };
}

/**
 * Whether `list` leaves its scrolling to `outer`, the list around it: its own box holds all its rows (a
 * grid in a page, as tall as its rows), and no clip box between the two is shorter than them. A list in
 * such a clip box shows only some of its rows there: it scrolls itself, and `outer` goes where its
 * focused row shows.
 */
export function heldBy(list: ElementNode, outer: ElementNode, o: Orientation): boolean {
  const size = sizeOf(o);
  const rows = list.children.filter((c): c is ElementNode => c instanceof ElementNode);
  const last = rows[rows.length - 1];
  const end = last ? ((last[axisOf(o)] as number) || 0) + ((last[size] as number) || 0) : 0;
  const own = (list[size] as number) || 0;
  if (!own || end > own + 0.5) return false;
  for (let p = list.parent; p && p !== outer; p = p.parent) if (p.clipping && end > ((p[size] as number) || 0) + 0.5) return false;
  return true;
}

const listeners = new Set<(lists?: readonly ElementNode[]) => void>();
const dirty = new Set<ElementNode>();
let queued = false;

/** Tells the `onScroll` listeners, once after the current task, that a list moved or was laid out. */
export function scrolled(list?: ElementNode): void {
  if (list) dirty.add(list);
  if (queued || listeners.size === 0) return;
  queued = true;
  microtask(() => {
    queued = false;
    const batch = dirty.size ? [...dirty] : undefined;
    dirty.clear();
    listeners.forEach((fn) => fn(batch));
  });
}

/** Calls `callback` after a list moves (a key's scroll, a reveal, the pointer) or is laid out. Returns the stop. */
export function onScroll(callback: (lists?: readonly ElementNode[]) => void): () => void {
  listeners.add(callback);
  return () => void listeners.delete(callback);
}
