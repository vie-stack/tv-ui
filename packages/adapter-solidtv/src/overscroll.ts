// Overscroll: a list the pointer pulls past its start or end (a finger's or a mouse's drag, a
// trackpad) goes on beyond it, held back as a rubber band, showing empty room there, and springs back
// when let go; a fling that runs into an end bounces past it a little and settles. The remote's keys
// never take a list past an end, and a key puts back at once a list that is. The arithmetic and the
// per-list state are core's `createOverscroll`; drag-scroll and the wheel (./scroll) call it through
// `overscrollHooks`, so an app without this extension carries none of it.
// Opt-in: `createRendererWith([scroll, dragScroll, overscroll()], options, target)`, from
// `@tv-ui/adapter-solidtv/overscroll`. It applies `scroll` when missing.
import { getOwner, onCleanup, runWithOwner } from "solid-js";
import type { ElementNode } from "@solidtv/solid";
import { createOverscroll, overscrollDrag } from "@tv-ui/core";
import type { HostAdapterExtension, PointerOptions } from "@tv-ui/base";
import { animationFrames, prefersReducedMotion } from "./motion";
import { overscrollHooks } from "./overscroll-hooks";
import { scroll, scrollListTo, scrollMetrics } from "./scroll";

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
    const scrollTo = adapter.scroll!.scrollTo;
    const os = createOverscroll<ElementNode>({
      metrics: scrollMetrics,
      scrollTo: (node, o, offset) => scrollTo(node, o, offset, false),
      now: scrollListTo,
      frames: animationFrames,
      limit,
    });
    const call = <T>(fn: () => T) => runWithOwner(null, fn) as T;
    const on = (list: ElementNode, touch: boolean) => {
      const own = (list as { overscroll?: boolean }).overscroll;
      return own !== false && (own === true || all) && (input === "any" || touch) && !prefersReducedMotion();
    };
    return {
      ...adapter,
      usePointer(options: PointerOptions) {
        adapter.usePointer(options);
        // While the pointer is on, drag-scroll and the wheel bounce lists through these.
        overscrollHooks.drag = (d, touch) => (on(d.area.node, touch) ? overscrollDrag(os, d, () => scrollMetrics(d.area.node, d.area.o), call) : undefined);
        overscrollHooks.wheel = (list, o, delta, notch, atEnd) => on(list, false) && os.wheel(list, o, delta, notch, atEnd);
        // A key puts every list back at its end at once: the keys never move a list past one.
        const settle = () => os.settle();
        const listens = typeof window !== "undefined" && typeof window.addEventListener === "function";
        if (listens) window.addEventListener("keydown", settle, true);
        if (getOwner())
          onCleanup(() => {
            // The app is going: its lists are not moved again.
            overscrollHooks.drag = overscrollHooks.wheel = undefined;
            if (listens) window.removeEventListener("keydown", settle, true);
          });
      },
    };
  };
}
