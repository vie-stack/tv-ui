// Carousel arithmetic: where the track sits for a selected item, which item a dragged track shows,
// and the step the arrows take. Sizes are along the carousel's axis, in pixels.
import { nextListIndex } from "./list";
import { TOUCH_SLOP, rubberBand } from "./swipe";

/** Where the selected item sits in the viewport. */
export type CarouselAlign = "start" | "center";

export interface CarouselGeometry {
  /** Number of items. */
  count: number;
  /** One item's size along the axis. */
  itemSize: number;
  /** Space between items. Default 0. */
  gap?: number;
  /** The viewport's size along the axis. */
  viewport: number;
  /**
   * `start` (the default) puts the selected item at the leading edge, and never scrolls past the
   * last item: with several items in view, the last ones are selected without the track moving.
   * `center` centers the selected item, so its neighbors peek in on both sides.
   */
  align?: CarouselAlign;
}

const pitch = (g: CarouselGeometry) => g.itemSize + (g.gap ?? 0);

/** The length of the whole track: every item and the gaps between them. */
export function carouselTrackSize(g: CarouselGeometry): number {
  return g.count <= 0 ? 0 : g.count * g.itemSize + (g.count - 1) * (g.gap ?? 0);
}

/** How many whole items fit in the viewport (at least 1). */
export function carouselPerView(g: CarouselGeometry): number {
  return Math.max(1, Math.floor((g.viewport + (g.gap ?? 0)) / pitch(g)));
}

/** The track's position (0 or less) that shows item `index` as `align` asks. */
export function carouselOffset(g: CarouselGeometry, index: number): number {
  if (g.align === "center") return g.viewport / 2 - (index * pitch(g) + g.itemSize / 2);
  const end = Math.max(0, carouselTrackSize(g) - g.viewport);
  return -Math.min(index * pitch(g), end);
}

/** Where a track dragged to `offset` shows: past its first or last item it gives less and less, as a rubber band. */
export function carouselDrag(g: CarouselGeometry, offset: number): number {
  const first = carouselOffset(g, 0);
  const last = carouselOffset(g, Math.max(0, g.count - 1));
  const end = Math.max(last, Math.min(first, offset));
  return end + rubberBand(offset - end, g.viewport);
}

/** The item a track at `offset` shows best: the one whose own position is nearest. */
export function carouselIndexAt(g: CarouselGeometry, offset: number): number {
  const lead = g.align === "center" ? g.viewport / 2 - g.itemSize / 2 : 0;
  const index = Math.round((lead - offset) / pitch(g));
  return Math.max(0, Math.min(g.count - 1, index));
}

/** The drag, in CSS pixels, that moves a carousel to the next item however large its items are ({@link carouselSnap}). */
export const SNAP_DISTANCE = 50;

/**
 * The speed, in CSS pixels per millisecond, from which a release is a flick ({@link carouselSnap}): a brisk swipe of
 * 35 pixels in a fifth of a second is one, a slow drag (about 0.05) is not.
 */
export const SNAP_FLICK = 0.15;

/**
 * The item to settle on when a drag of the track ends at `offset`, having started on `from`.
 * A drag of a fifth of an item, {@link SNAP_DISTANCE} at most, moves at least one item that way, and so does
 * a flick (`velocity` in pixels per millisecond, positive toward the end) past a tap's jitter; otherwise the
 * nearest item wins. A flick back toward where the drag began takes it back. With `loop`, a drag past either
 * end continues at the other one. `scale` is how many of the geometry's pixels one CSS pixel is.
 */
export function carouselSnap(g: CarouselGeometry, from: number, offset: number, velocity = 0, loop = false, scale = 1): number {
  const moved = offset - carouselOffset(g, from);
  const far = Math.abs(moved);
  const fling = far >= TOUCH_SLOP * scale && Math.abs(velocity) > SNAP_FLICK * scale;
  let index: number;
  // The track moves back as the selection moves on, so a flick on has the sign the move has not.
  if (fling && velocity > 0 === moved > 0) index = from - Math.trunc(moved / pitch(g));
  else {
    index = carouselIndexAt(g, offset);
    if (index === from && (fling || far > Math.min(pitch(g) / 5, SNAP_DISTANCE * scale))) index = from + (moved > 0 ? -1 : 1);
  }
  if (index < 0 || index >= g.count) return loop && g.count > 0 ? (index + g.count) % g.count : Math.max(0, Math.min(g.count - 1, index));
  return index;
}

/** The index the next (`step` 1) or previous (`step` -1) item has, or `null` at an end without `loop`. */
export function carouselStep(count: number, index: number, step: -1 | 1, loop = false): number | null {
  return nextListIndex({ count, from: index, step, wrap: loop });
}

/**
 * What a carousel says about its selection: `"Featured, Dune Sea, 2 of 5"`. `label` names the
 * carousel, `itemLabel` the selected item; either may be left out.
 */
export function carouselLabel(label: string | undefined, index: number, count: number, itemLabel?: string): string {
  return [label, itemLabel, count > 0 ? `${index + 1} of ${count}` : undefined].filter(Boolean).join(", ");
}
