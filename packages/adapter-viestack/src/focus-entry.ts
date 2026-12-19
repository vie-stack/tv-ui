// The focus-entry extension: after the pointer scrolled a list (the wheel, a bar, a drag, a swipe),
// the next arrow focuses what shows instead of going back to what the pointer scrolled away, as
// adapter-solidtv's `nearestVisible`.
// - A key that enters a list the pointer scrolled lands on its item that shows in full nearest the
//   focus it comes from (the same column, else the closest to the view), without scrolling it.
// - When the pointer scrolled a vertical list (a page, a grid) so the focused row no longer shows in
//   full, any arrow focuses a row that shows in full, the one nearest the focus (the first at the top
//   when the focus is above the view, the last at the bottom when it is below), and in it the item a
//   key entering that row lands on when it shows in full (a grid's column, a tab bar's active tab),
//   else the item that shows in full nearest the focus's column. Nothing scrolls back.
// - When the pointer scrolled the list that holds the focus along its line (a rail run sideways) so
//   the focused item no longer shows in full, an arrow along that line lands on the item that shows
//   in full nearest it, and goes no further. Up and Down out of a rail still leave it.
// - A list with `fixedFocus` takes, in each case, the item (or row) that shows in full nearest the
//   place it keeps its focus at, so it moves only the few pixels that put it there.
// - A list with `scrollMargin` (and the `scrollMargin` extension) counts only what shows in full
//   between its margins, so the focus lands clear of them and the list does not move.
// Where nothing shows in full, the default stays. Opt-in, after `scroll`:
// `render(app, renderer, { extensions: [scroll, nearestVisible] })`, from
// `@tv-ui/adapter-viestack/focus-entry`. Runs on the first key after a pointer scroll only.
import type { Node } from "@js-stack/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { contains, internalOf, isDisabled, kitChildren, metas, type DomKey, type VieStackInternal } from "./kit";
import { fixedSlot, viewOf } from "./reveal";
import { microtask } from "@tv-ui/core";

const sizeOf = (n: Node, o: Orientation) => (o === "vertical" ? n._h : n._w);

/** A focusable's box on the stage, where the lists around it are going. */
interface Place {
  node: Node;
  top: number;
  bottom: number;
  center: number;
}

function entryFor(k: VieStackInternal) {
  const centerOf = (node: Node, o: Orientation) => k.placeOf(node, o) + sizeOf(node, o) / 2;
  /** Where a list shows along its axis, on the stage. */
  const area = (list: Node) => {
    const g = k.geometry(list);
    const view = { at: g.origin, end: g.cut ? g.end : g.origin + g.view };
    // With scroll margins, only what shows between them.
    return k.zone ? k.zone(list, view) : view;
  };
  const inFull = (node: Node, o: Orientation) => {
    const v = viewOf(k, node, o);
    return v.start <= 0.5 && v.end >= sizeOf(node, o) - 0.5;
  };

  /**
   * The center, on the stage along the list's line, of the place a list with `fixedFocus` keeps its
   * focus at (where its slot's child shows with the list at its start), as the list now sits; `null`
   * without fixed focus.
   */
  const slotCenter = (list: Node, o: Orientation): number | null => {
    const m = metas.get(list);
    const slot = fixedSlot(m);
    const kids = m?.content?.children ?? [];
    const kid = slot === null ? undefined : kids[Math.min(slot, kids.length - 1)];
    return kid ? centerOf(kid, o) + m!.offset : null;
  };

  /** The child of `list` that shows in full nearest `center` (a stage position along the list), or -1. */
  function nearestShown(list: Node, o: Orientation, center: number): number {
    const view = area(list);
    let best = -1;
    let distance = Infinity;
    kitChildren(list).forEach((child, i) => {
      if (!k.canTakeFocus(child)) return;
      const start = k.placeOf(child, o);
      const end = start + sizeOf(child, o);
      if (start < view.at - 0.5 || end > view.end + 0.5) return;
      const d = Math.abs((start + end) / 2 - center);
      if (d < distance) [best, distance] = [i, d];
    });
    return best;
  }

  /** Each list the pointer scrolled that does not hold the focus enters on what shows nearest the focus. */
  function enterNearest(moved: Set<Node>, focused: Node): void {
    for (const list of moved) {
      const m = metas.get(list);
      if (!m?.content || m.content.children.some((c) => contains(c, focused))) continue;
      const o: Orientation = m.vertical ? "vertical" : "horizontal";
      // With fixed focus, the item at the focus's place: the list then barely moves to hold it there.
      const index = nearestShown(list, o, slotCenter(list, o) ?? centerOf(focused, o));
      if (index >= 0) m.selected = index;
    }
  }

  /** The focusables under `node` that show in full in `[top, bottom]`. */
  function shownFocusables(node: Node, top: number, bottom: number, out: Place[]): Place[] {
    for (const child of kitChildren(node)) {
      if (child._hidden || child._alpha === 0) continue;
      const m = metas.get(child);
      if (m?.kind !== "focusable") {
        shownFocusables(child, top, bottom, out);
        continue;
      }
      // A row a long grid has not made holds a 0x0 stand-in: it shows nothing.
      if (isDisabled(m) || !child._w || !child._h) continue;
      const at = k.placeOf(child, "vertical");
      if (at < top - 0.5 || at + child._h > bottom + 0.5 || !inFull(child, "vertical") || !inFull(child, "horizontal")) continue;
      out.push({ node: child, top: at, bottom: at + child._h, center: centerOf(child, "horizontal") });
    }
    return out;
  }

  /** The item the list around `node` (inside `page`) remembers, when it is in `row`. */
  function remembered(node: Node, page: Node, row: Place[]): Node | undefined {
    let list = k.kitParent(node);
    while (list && list !== page && !metas.get(list)?.content) list = k.kitParent(list);
    if (!list || list === page) return undefined;
    const m = metas.get(list)!;
    const kept = m.content!.children[m.selected];
    if (!kept) return undefined;
    for (const p of row) if (contains(kept, p.node)) return p.node;
    return undefined;
  }

  /** The focusable an arrow lands on when the pointer scrolled the focused row out of view, else undefined. */
  function nearestRow(moved: Set<Node>, focused: Node): Node | undefined {
    let page: Node | undefined;
    for (let list = k.kitParent(focused); list; list = k.kitParent(list)) {
      const m = metas.get(list);
      if (moved.has(list) && m?.content && m.vertical) page = list;
    }
    if (!page) return undefined;
    const view = area(page);
    const top = k.placeOf(focused, "vertical");
    const height = focused._h;
    if (top >= view.at - 0.5 && top + height <= view.end + 0.5 && inFull(focused, "vertical")) return undefined;
    const shown = shownFocusables(page, view.at, view.end, []);
    if (!shown.length) return undefined;
    // The row nearest the focus's place with fixed focus (the page then barely moves to hold it
    // there), else the first row when the focus is above the middle of the view and the last below it.
    const aim = slotCenter(page, "vertical") ?? (top + height / 2 < (view.at + view.end) / 2 ? view.at : view.end);
    const off = (p: Place) => Math.abs((p.top + p.bottom) / 2 - aim);
    const edge = shown.reduce((a, b) => (off(b) < off(a) ? b : a));
    const row = shown.filter((p) => p.top < edge.bottom && p.bottom > edge.top);
    const column = centerOf(focused, "horizontal");
    const nearest = row.reduce((a, b) => (Math.abs(b.center - column) < Math.abs(a.center - column) ? b : a)).node;
    return remembered(nearest, page, row) ?? nearest;
  }

  /**
   * The child an arrow along a list lands on when the pointer scrolled that list so its focused child
   * no longer shows in full: the child that shows in full nearest the focus's place (the slot with
   * `fixedFocus`, else where the focused child sits). Only the innermost list along the key's line
   * counts: a key that leaves the list goes on as always. Undefined otherwise.
   */
  function nearestAlong(moved: Set<Node>, focused: Node, key: string): Node | undefined {
    const o: Orientation = key === "ArrowLeft" || key === "ArrowRight" ? "horizontal" : "vertical";
    for (let list = k.kitParent(focused); list; list = k.kitParent(list)) {
      const m = metas.get(list);
      if (!m?.content || m.vertical !== (o === "vertical")) continue;
      const child = m.content.children.find((c) => contains(c, focused));
      if (!child || !moved.has(list) || inFull(child, o)) return undefined;
      const index = nearestShown(list, o, slotCenter(list, o) ?? centerOf(child, o));
      if (index < 0) return undefined;
      m.selected = index;
      return kitChildren(list)[index];
    }
    return undefined;
  }

  return (moved: Set<Node>, e: DomKey): boolean => {
    const focused = k.focused();
    if (!focused) return false;
    enterNearest(moved, focused);
    const target = e.key.startsWith("Arrow") ? (nearestRow(moved, focused) ?? nearestAlong(moved, focused, e.key)) : undefined;
    if (!target) return false;
    e.preventDefault?.();
    microtask(() => k.focusNode(target, "show"));
    return true;
  };
}

/**
 * Adds the nearest-visible focus to the `scroll` extension (put it after `scroll`): after the pointer
 * scrolled a list, a key that enters it focuses what shows there instead of scrolling back to the
 * item the list remembered, an arrow from a row the pointer scrolled out of view focuses the
 * nearest row that shows in full, and an arrow along a list the pointer ran the focused item out of
 * lands on the item that shows in full nearest it, all without scrolling back.
 */
export const nearestVisible: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  k.keyEntry = entryFor(k);
  return adapter;
};
