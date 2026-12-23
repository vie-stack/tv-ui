// What both browser adapters' opt-in `pagePlace` extension shares: where a node shows on the page,
// followed frame by frame, for a DOM element laid over the canvas at its place (an ad, a web embed).
// Plain DOM and the host contract: no renderer.
import { untrack } from "solid-js";
import { animationFrames } from "./dom";
import type { HostAdapter, HostLayout, HostNode, HostPagePlace, HostPagePlaceOptions } from "./types";

/** What {@link pagePlaceAdapter} needs of an adapter's renderer. */
export interface PagePlacePlatform {
  /** The node's box on the stage, in stage pixels, where it is drawn now (an eased scroll's step included). */
  rect(node: HostNode): HostLayout;
  /**
   * The part of the stage the node may show in, in stage pixels: the stage cut by each clipping box
   * around it, as drawn now. `null` when the node or a box around it is hidden (or fully transparent).
   */
  area(node: HostNode): HostLayout | null;
  /** Whether an overlay layer drawn above the node's own (a dialog, a menu) overlaps `rect`, in stage pixels. */
  covered(node: HostNode, rect: HostLayout): boolean;
  /** The stage's rectangle, in stage pixels. */
  stage(): HostLayout;
  /** A stage rectangle in the page's (CSS) pixels, from the window's top left corner. */
  toPage(rect: HostLayout): HostLayout;
  /** Calls `callback` once a frame until the returned function is called. Default: the page's animation frames. */
  frames?(callback: () => void): () => void;
}

/** The overlap of two rectangles, or `null` when they do not overlap. */
export function intersectRect(a: HostLayout, b: HostLayout): HostLayout | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
}

/** `area` with the bands `inset` takes off `stage`'s edges cut away, or `null` when nothing is left. */
function insetRect(area: HostLayout, stage: HostLayout, inset: NonNullable<HostPagePlaceOptions["inset"]>): HostLayout | null {
  const left = stage.x + (inset.left ?? 0);
  const top = stage.y + (inset.top ?? 0);
  const right = stage.x + stage.width - (inset.right ?? 0);
  const bottom = stage.y + stage.height - (inset.bottom ?? 0);
  return intersectRect(area, { x: left, y: top, width: right - left, height: bottom - top });
}

const same = (a: HostLayout, b: HostLayout) =>
  Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01 && Math.abs(a.width - b.width) < 0.01 && Math.abs(a.height - b.height) < 0.01;

/** Whether two places are the same (both `null`, or the same box and clip). */
export function samePlace(a: HostPagePlace | null | undefined, b: HostPagePlace | null): boolean {
  if (!a || !b) return a === b;
  return same(a.box, b.box) && same(a.clip, b.clip);
}

/** Where `node` shows on the page now, or `null` when it shows nothing. */
export function pagePlaceOf(platform: PagePlacePlatform, node: HostNode, options?: HostPagePlaceOptions): HostPagePlace | null {
  let area = platform.area(node);
  const inset = options?.inset;
  if (area && inset) area = insetRect(area, platform.stage(), inset);
  if (!area) return null;
  const rect = platform.rect(node);
  const shown = intersectRect(rect, area);
  if (!shown || platform.covered(node, shown)) return null;
  return { box: platform.toPage(rect), clip: platform.toPage(shown) };
}

interface Watch {
  node: HostNode;
  callback: (place: HostPagePlace | null) => void;
  options: HostPagePlaceOptions | undefined;
  last: HostPagePlace | null | undefined;
}

/**
 * Adds `pagePlace` to `adapter`: each followed node's place is read once a frame, from one loop that
 * runs only while some node is followed, and its callback is called only when the place changed.
 */
export function pagePlaceAdapter(adapter: HostAdapter, platform: PagePlacePlatform): HostAdapter {
  const watches = new Set<Watch>();
  let stopFrames: (() => void) | undefined;
  const check = (w: Watch) => {
    const place = pagePlaceOf(platform, w.node, w.options);
    if (w.last !== undefined && samePlace(w.last, place)) return;
    w.last = place;
    untrack(() => w.callback(place));
  };
  const step = () => {
    for (const w of [...watches]) if (watches.has(w)) check(w);
  };
  return {
    ...adapter,
    pagePlace(node, callback, options) {
      const w: Watch = { node, callback, options, last: undefined };
      watches.add(w);
      check(w);
      stopFrames ??= (platform.frames ?? animationFrames)(step);
      return () => {
        watches.delete(w);
        if (!watches.size) {
          stopFrames?.();
          stopFrames = undefined;
        }
      };
    },
  };
}
