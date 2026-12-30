// The virtual-scroll-margin extension: `scrollMargin` on a VirtualList, as on a List. The list keeps its
// focused item at the margins (or the middle) while it makes only the items near the view. A VirtualList
// without `scrollMargin` is the core's, unchanged.
// Opt-in: `render(app, renderer, { extensions: [focusScope, scroll, virtualScrollMargin] })`, from
// `@tv-ui/adapter-viestack/virtual-scroll-margin`. It applies `scrollMargin` (and so `reveal`). The
// shared part is `virtualScrollMarginAdapter` in @tv-ui/base.
import { virtualScrollMarginAdapter, type HostAdapterExtension } from "@tv-ui/base";
import { scrollMargin } from "./scroll-margin";

/** Turns on `scrollMargin` on the adapter's virtual lists (and, through `scrollMargin`, on its lists). */
export const virtualScrollMargin: HostAdapterExtension = (adapter) => virtualScrollMarginAdapter(scrollMargin(adapter));
