// Scrolling past the end, as under adapter-solidtv: a list with `fixedFocus` and `scrollPastEnd` runs
// on past its last child, so the focus keeps its place up to the end and the last children come to
// that place too. It lengthens the list's geometry, which the keys of `fixedFocus`, the reveal,
// `listState` and the focus memory read, so each stops at that end. The pointer's scrolling (the wheel,
// a drag, a glide, a bar) stops where the list ends without it, the last child against the view's end
// (`k.ownGeometry`, read by ./scroll), and never goes past it.
// Opt-in: `render(app, renderer, { extensions: [scrollPastEnd] })`, from
// `@tv-ui/adapter-viestack/scroll-past-end`. It applies `fixedFocus` too.
import type { HostAdapterExtension } from "@tv-ui/base";
import { fixedFocus, fixedSlot } from "./fixed-focus";
import { internalOf, metas, startOf, type VieStackInternal } from "./kit";

const applied = new WeakSet<VieStackInternal>();

/**
 * Turns on `scrollPastEnd` on the adapter's lists with `fixedFocus`: the list scrolls past its last
 * child until that child sits at the fixed place. It applies `fixedFocus` (and so `reveal`) too.
 */
export const scrollPastEnd: HostAdapterExtension = (adapter) => {
  adapter = fixedFocus(adapter);
  const k = internalOf(adapter);
  if (applied.has(k)) return adapter;
  applied.add(k);
  const geometry = k.geometry;
  k.ownGeometry = geometry;
  k.geometry = (list) => {
    const g = geometry(list);
    const m = metas.get(list);
    const slot = fixedSlot(m);
    const kids = m?.content?.children;
    if (slot === null || !m!.props.scrollPastEnd || !kids?.length) return g;
    const reach = startOf(kids[kids.length - 1]!, m!.vertical) - startOf(kids[Math.min(slot, kids.length - 1)]!, m!.vertical);
    return reach > g.max ? { ...g, max: reach, length: reach + g.view } : g;
  };
  return adapter;
};
