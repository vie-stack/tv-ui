// Overscroll, as under adapter-solidtv: a list the pointer pulls past its start or end (a finger's or a
// mouse's drag, a trackpad) goes on beyond it, held back as a rubber band, showing empty room there, and
// springs back when let go; a fling that runs into an end bounces past it a little and settles. The
// remote's keys never take a list past an end, and a key puts back at once a list that is. The
// arithmetic and the per-list state are core's `createOverscroll`; drag-scroll and the wheel (./scroll)
// call it through `k.overscroll`, so an app without this extension carries none of it.
// Opt-in: `render(app, renderer, { extensions: [scroll, dragScroll, overscroll()] })`, from
// `@tv-ui/adapter-viestack/overscroll`. It applies `scroll` when missing.
import type { Node } from "@js-stack/renderer";
import { createOverscroll, overscrollDrag } from "@tv-ui/core";
import type { HostAdapterExtension } from "@tv-ui/base";
import { call, internalOf, metas } from "./kit";
import { scroll, scrollMetrics } from "./scroll";

/** How the `overscroll` extension bounces lists. */
export interface OverscrollOptions {
  /** Every list bounces unless it says `overscroll={false}`. With false, only lists that say `overscroll`. Default true. */
  all?: boolean;
  /**
   * The pointers that pull a list past its ends: `"any"` (a finger, a pen, a mouse's drag, a trackpad)
   * or `"touch"` (a finger or a pen only, as a phone's own lists do; a mouse and the wheel stop at the
   * ends). Default `"any"`.
   */
  input?: "any" | "touch";
  /** The most a list goes past its end, as a share of its view. Default `OVERSCROLL_LIMIT` (0.25). */
  limit?: number;
}

/**
 * Turns on overscroll: `overscroll()` for every list, `overscroll({ input: "touch" })` for a finger only,
 * `overscroll({ all: false })` for only the lists that ask (`<List overscroll>`). A list's own
 * `overscroll={false}` keeps it from bouncing. It needs `dragScroll` for drags; the wheel needs `scroll`.
 */
export function overscroll(options: OverscrollOptions = {}): HostAdapterExtension {
  const { all = true, input = "any", limit } = options;
  return (base) => {
    const adapter = base.scroll ? base : scroll(base);
    const k = internalOf(adapter);
    if (k.overscroll || !adapter.scroll) return adapter;
    const scrollTo = adapter.scroll.scrollTo;
    const os = createOverscroll<Node>({
      metrics: (node) => scrollMetrics(k, node),
      scrollTo: (node, o, offset) => scrollTo(node, o, offset, false),
      now: (node, _o, offset) => k.setOffset(node, offset),
      frames: (callback) => k.frames(callback),
      limit,
    });
    const on = (list: Node, touch: boolean) => {
      const own = metas.get(list)?.props.overscroll as boolean | undefined;
      return own !== false && (own === true || all) && (input === "any" || touch) && !k.reduced();
    };
    k.overscroll = {
      drag: (d, touch) => (on(d.area.node, touch) ? overscrollDrag(os, d, () => scrollMetrics(k, d.area.node), call) : undefined),
      wheel: (list, o, delta, notch, atEnd) => on(list, false) && os.wheel(list, o, delta, notch, atEnd),
    };
    // A key puts every list back at its end at once: the keys never move a list past one.
    k.addKeyLayer(() => void os.settle());
    return adapter;
  };
}
