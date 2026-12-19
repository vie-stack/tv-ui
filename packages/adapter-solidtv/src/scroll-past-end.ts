// Scrolling past the end: a list with `fixedFocus` and `scrollPastEnd` runs on past its last child,
// so the focus keeps its place up to the end and the last children come to that place too. It
// lengthens the list itself: its end padding grows until the list reaches as far as the last child
// at its slot needs, and @solidtv/solid's flex layout fits the list to it. Every reader of the list's
// length (the keys of `fixedFocus`, the reveal, `listState` and the focus memory) then stops at that end
// with no code of its own. The pointer's scrolling (the wheel, a drag, a glide, a bar) leaves that
// padding out (`listHooks.pastEnd`, read by ./scroll's metrics): it stops with the last child against
// the view's end, its inset after it, and never goes past it. Event-driven: it runs when a list lays out.
// Opt-in: `createRendererWith([scrollPastEnd], options, target)`, from
// `@tv-ui/adapter-solidtv/scroll-past-end`. It applies `fixedFocus` too.
import type { ElementNode } from "@solidtv/solid";
import type { HostAdapterExtension } from "@tv-ui/base";
import { fixedFocus, fixedSlot } from "./fixed-focus";
import { listHooks } from "./list-hooks";
import { axisOf, listView, orientationOf, sizeOf } from "./view";

/** A side of a `padding` of one to four values, as @solidtv/solid's flex layout reads it. */
const side = (padding: unknown, index: number): number => {
  if (typeof padding === "number") return padding;
  if (!Array.isArray(padding)) return 0;
  const at = padding.length === 2 ? index % 2 : padding.length === 3 ? (index === 3 ? 1 : index) : index;
  return (padding[at] as number) ?? 0;
};

// The padding each list was given past its own, to reach its end.
const added = new WeakMap<ElementNode, number>();

/**
 * Gives a list with `scrollPastEnd` the end padding it needs for its last child to scroll to its
 * slot, and lays it out again when that changes. Returns whether it did.
 */
function lengthen(list: ElementNode): boolean {
  const slot = fixedSlot(list);
  const kids = list.children as ElementNode[];
  if (slot === null || !(list as { scrollPastEnd?: boolean }).scrollPastEnd || !kids.length) return false;
  const o = orientationOf(list);
  const axis = axisOf(o);
  const vertical = o === "vertical";
  const last = kids[kids.length - 1]!;
  const lastAt = (last[axis] as number) || 0;
  const reach = lastAt - ((kids[Math.min(slot, kids.length - 1)]![axis] as number) || 0);
  const own = side(list.padding, vertical ? 2 : 1);
  // The list's length without this padding, and the space it leaves after its end (`listView`).
  const content = lastAt + ((last[sizeOf(o)] as number) || 0) + own;
  const view = listView(list, o);
  const extra = Math.max(0, reach + Math.max(0, view.end - view.at) - view.trail - content);
  if (Math.abs(extra - (added.get(list) ?? 0)) < 0.5) return false;
  added.set(list, extra);
  if (vertical) list.paddingBottom = own + extra;
  else list.paddingRight = own + extra;
  list.updateLayout();
  return true;
}

let hooked = false;

/**
 * Turns on `scrollPastEnd` on the adapter's lists with `fixedFocus`: the list scrolls past its last
 * child until that child sits at the fixed place. It applies `fixedFocus` (and so `reveal`) too.
 */
export const scrollPastEnd: HostAdapterExtension = (adapter) => {
  adapter = fixedFocus(adapter);
  if (hooked) return adapter;
  hooked = true;
  const { laidOut } = listHooks;
  listHooks.pastEnd = (list) => added.get(list) ?? 0;
  // Before `fixedFocus` holds the focus: it reads the list's new length. A list laid out again here
  // ran the hooks itself.
  listHooks.laidOut = (list) => {
    if (!lengthen(list)) laidOut?.(list);
  };
  return adapter;
};
