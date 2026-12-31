// The virtual-scroll-margin extension: `scrollMargin` on a VirtualList, as on a List. The list keeps its
// focused item at the margins (or the middle) while it makes only the items near the view. A VirtualList
// without `scrollMargin` is @solidtv/solid's, unchanged.
// Opt-in: `createRendererWith([focusScope, scroll, virtualScrollMargin], options, target)`, from
// `@tv-ui/adapter-solidtv/virtual-scroll-margin`. It applies `scrollMargin` (and so `reveal`). The
// shared part is `virtualScrollMarginAdapter` in @tv-ui/base.
import type { ElementNode } from "@solidtv/solid";
import { virtualScrollMarginAdapter, type HostAdapterExtension } from "@tv-ui/base";
import { firstFocusable } from "./host";
import { scrollMargin } from "./scroll-margin";
import { isList } from "./view";

/**
 * Whether focus given to `node` lands on a control: a list counts only with one in it, since
 * @solidtv/solid gives an empty Row the focus itself, which no key then leaves as a card would.
 */
function takesFocus(node: ElementNode): boolean {
  const target = firstFocusable(node);
  return !!target && (!isList(target) || takesFocus(target));
}

/** Turns on `scrollMargin` on the adapter's virtual lists (and, through `scrollMargin`, on its lists). */
export const virtualScrollMargin: HostAdapterExtension = (adapter) =>
  virtualScrollMarginAdapter(scrollMargin(adapter), {
    takesFocus: (node) => takesFocus(node as ElementNode),
    // @solidtv/solid's arrows ask a list's child alone whether to pass it: an item that takes no focus
    // now (disabled, an empty row) has its box passed, as the item itself is in a List.
    box: (node) => void Object.defineProperty(node, "skipFocus", { configurable: true, get: () => !takesFocus(node as ElementNode) }),
  });
