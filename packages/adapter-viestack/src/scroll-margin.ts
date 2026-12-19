// Scroll margins, as under adapter-solidtv: a list with `scrollMargin` keeps the room it asks for
// between its focused child and the ends of the part of it that shows, as the focus moves. Moving down
// a page, the focused row stops `end` pixels before the view's end (a peek of the next row); moving up,
// `start` pixels after its start (clear of a header over the page). The core first rests the list as
// its `scroll` says (a key that moved the selection; other focus only when the child is hidden), then
// this moves it on so the child sits between the margins, for every focus that lands without the
// pointer: a key, Back, `useFocus`, the arrow after the pointer scrolled (which `nearestVisible` lands
// between the margins). The wheel, a drag and a bar scroll as they always do; a click is left to the
// reveal (a list moves only when it cuts the clicked child). Event-driven: it runs once per focus change
// and per layout of a list that holds the focus, never per frame.
// Opt-in: `render(app, renderer, { extensions: [scrollMargin] })`, from
// `@tv-ui/adapter-viestack/scroll-margin`. It applies `reveal`. Without it, `scrollMargin` is ignored.
import type { Node } from "@js-stack/renderer";
import { centerInMargin, keepInMargin, scrollMarginOf, type ScrollMargin } from "@tv-ui/core";
import type { HostAdapterExtension } from "@tv-ui/base";
import { contains, heldBy, internalOf, metas, startOf, type Meta, type VieStackInternal } from "./kit";
import { fixedSlot, reveal } from "./reveal";

/** A list's margins, or `null` when it has none (or keeps its focus at a fixed place instead). */
const marginOf = (m: Meta | undefined) => {
  const margin = m?.content && !m.virtual ? (m.props.scrollMargin as number | ScrollMargin | undefined) : undefined;
  return margin === undefined || fixedSlot(m) !== null ? null : scrollMarginOf(margin);
};

const applied = new WeakSet<VieStackInternal>();

/**
 * Turns on `scrollMargin` on the adapter's lists: the focused child keeps the room the list asks for
 * from the ends of its view as the focus moves. It applies `reveal` too.
 */
export const scrollMargin: HostAdapterExtension = (adapter) => {
  adapter = reveal(adapter);
  const k = internalOf(adapter);
  if (applied.has(k)) return adapter;
  applied.add(k);
  // The focus as this extension last saw it, whether it was given at once, and the offset each list
  // was last moved to here: a list the pointer moved since stays where it is when it lays out again.
  let last: Node | null = null;
  let lastInstant = false;
  // The focus last given was a click's: a layout after it moves no list either.
  let lastClick = false;
  const placed = new WeakMap<Node, number>();

  /**
   * Moves `list` on from where the core rested it so its `child` (or, when the child is longer than
   * the room between the margins, the focused node in it) sits between the margins.
   */
  const keep = (list: Node, m: Meta, child: Node, focused: Node, instant: boolean) => {
    const margin = marginOf(m);
    if (!margin || (m.props.scroll ?? "auto") === "none") return;
    const g = k.geometry(list);
    const v = m.vertical;
    // The length that shows: up to the end that cuts the list, else the list's own box.
    const view = g.cut ? g.end - g.origin : g.view;
    let at = startOf(child, v);
    let length = v ? child._h : child._w;
    const o = v ? "vertical" : "horizontal";
    if (margin.center) {
      // The row to centre: the innermost child of a list along this one's axis around the focus (a
      // grid's row, else the child itself), so Left and Right in it keep the same place.
      // The first child, when it fits in the view (a billboard at the page's top), is centred whole:
      // the rows inside it never scroll the page past its start.
      const kids = m.content!.children;
      let row = child;
      for (let n = focused, p = k.kitParent(n); p && n !== child && !(child === kids[0] && length <= view); n = p, p = k.kitParent(p)) {
        const pm = metas.get(p);
        if (pm?.content?.children.includes(n) && !pm.virtual && pm.vertical === v) {
          row = n;
          break;
        }
      }
      const lastChild = kids[kids.length - 1]!;
      const next = centerInMargin(
        k.placeOf(row, o) - k.placeOf(m.content!, o),
        v ? row._h : row._w,
        view,
        g.max,
        margin.start,
        margin.end,
        startOf(lastChild, v) + (v ? lastChild._h : lastChild._w),
      );
      placed.set(list, next);
      if (Math.abs(next - m.offset) >= 0.5) k.setOffset(list, next, !instant);
      return;
    }
    if (length > view - margin.start - margin.end && focused !== child) {
      at = k.placeOf(focused, o) - k.placeOf(m.content!, o);
      length = v ? focused._h : focused._w;
    }
    const next = keepInMargin(m.offset, at, length, view, g.max, margin.start, margin.end);
    placed.set(list, next);
    if (Math.abs(next - m.offset) >= 0.5) k.setOffset(list, next, !instant);
  };

  /** Each list with margins around `node` keeps it between them. */
  const keepAround = (node: Node, instant: boolean) => {
    let child = node;
    for (let list = k.kitParent(node); list; child = list, list = k.kitParent(list)) {
      const m = metas.get(list);
      if (m?.content?.children.includes(child)) keep(list, m, child, node, instant);
    }
  };

  const { focused: prevFocused, laidOut: prevLaidOut } = k.hooks;
  k.hooks.focused = (node, byPointer, instant) => {
    prevFocused?.(node, byPointer, instant);
    last = node;
    lastInstant = !!instant;
    lastClick = byPointer;
    if (node && !byPointer) keepAround(node, !!instant);
  };
  // Its children took their sizes: the focused child moved with them goes back between the margins,
  // unless the pointer scrolled the list since.
  // Every list with margins around the focus is put back, not only the one that laid out: the reveal
  // may move the page when a grid in it lays out (to show the whole grid).
  k.hooks.laidOut = (list) => {
    const focus = last && k.focused() === last && contains(list, last) ? last : null;
    // The lists around the focus still where this extension placed them, before the other hooks run.
    const kept: Node[] = [];
    for (let p = focus && k.kitParent(focus); p; p = k.kitParent(p)) {
      const m = metas.get(p);
      const at = placed.get(p);
      if (marginOf(m) && (at === undefined || Math.abs(m!.offset - at) < 0.5)) kept.push(p);
    }
    prevLaidOut?.(list);
    if (!focus || k.focused() !== focus || lastClick) return;
    for (const p of kept) {
      const m = metas.get(p)!;
      const child = m.content?.children.find((c) => contains(c, focus));
      if (child) keep(p, m, child, focus, lastInstant);
    }
  };
  // A list inside a centred one along the same axis whose own box holds all its rows (a grid in a
  // page, as tall as its rows) does not scroll itself, even where the stage cuts it: the page centres
  // its rows. One in a clip box shorter than its rows scrolls itself there.
  const prevGeometry = k.hooks.geometry;
  k.hooks.geometry = (list, measured) => {
    const g = prevGeometry ? prevGeometry(list, measured) : measured;
    const m = metas.get(list);
    if (g.max <= 0 || !m || m.virtual) return g;
    for (let p = k.kitParent(list); p; p = k.kitParent(p)) {
      const outer = metas.get(p);
      if (outer?.content && outer.vertical === m.vertical && marginOf(outer)?.center) return !heldBy(list, p, m.vertical, g.length) ? g : { ...g, view: m.vertical ? list._h : list._w, max: 0, cut: false };
    }
    return g;
  };
  // The nearest-visible focus counts only what shows between the margins.
  const zone = k.zone;
  k.zone = (list, view) => {
    const z = zone ? zone(list, view) : view;
    const margin = marginOf(metas.get(list));
    return margin ? { at: z.at + margin.start, end: z.end - margin.end } : z;
  };
  return adapter;
};
