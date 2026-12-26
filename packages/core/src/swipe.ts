// Which way a press goes: when it is a drag and no longer a tap, and the axis it then keeps. Shared by
// drag scrolling, overscroll and pull to refresh (which must choose alike) and by a block that takes a
// swipe of its own (the hero's slides). Pure.

/** How far, in stage pixels, a press moves before it is a drag (and no longer a click). */
export const DRAG_THRESHOLD = 6;

/**
 * How far, in CSS pixels, a finger moves before its press is a drag (and no longer a tap). A finger
 * jitters more than a mouse, and a phone's stage pixels are small, so it is counted on the screen.
 */
export const TOUCH_SLOP = 10;

/**
 * How many times further sideways than up or down a finger moves for its swipe to be a sideways one
 * (about 34 degrees from level at most). A thumb swipes up in an arc whose first pixels go sideways:
 * at 1, those few pixels chose a row, or a hero's slide, and the page stood still for the whole swipe.
 */
export const VERTICAL_BIAS = 1.5;

/** Whether a press that moved by (`dx`, `dy`) is a drag. */
export function isDrag(dx: number, dy: number, threshold = DRAG_THRESHOLD): boolean {
  return Math.hypot(dx, dy) > threshold;
}

/**
 * The axis a drag that moved by (`dx`, `dy`) scrolls: the one it moved most along, sideways only when it
 * moved over `bias` times as far that way (a finger's: {@link VERTICAL_BIAS}).
 */
export function dragAxis(dx: number, dy: number, bias = 1): "horizontal" | "vertical" {
  return Math.abs(dx) > Math.abs(dy) * bias ? "horizontal" : "vertical";
}

/**
 * The axis a press that moved by (`dx`, `dy`) takes, for good, or `undefined` while it is still to be
 * told: a finger's (`touch`) in CSS pixels, a mouse's in stage pixels. `scrolls(axis)` says whether
 * something under the press scrolls that way. Where nothing does (a swipe that starts sideways on a row's
 * title), the press is not dropped: it waits, and takes the other axis once it moved past the slop along it.
 */
export function dragLock(dx: number, dy: number, touch: boolean, scrolls: (axis: "horizontal" | "vertical") => boolean): "horizontal" | "vertical" | undefined {
  const slop = touch ? TOUCH_SLOP : DRAG_THRESHOLD;
  if (!isDrag(dx, dy, slop)) return undefined;
  const axis = dragAxis(dx, dy, touch ? VERTICAL_BIAS : 1);
  if (scrolls(axis)) return axis;
  const other = axis === "vertical" ? "horizontal" : "vertical";
  return Math.abs(other === "vertical" ? dy : dx) > slop && scrolls(other) ? other : undefined;
}

/** How far past its end a drag may still move content (a carousel's track, a picture's swipe), as a share of what it is dragged (iOS's 0.55). */
export const RUBBER_BAND = 0.55;

/**
 * How far content moves when dragged `over` pixels past its end in a view `size` long: less and less
 * the further it goes, never more than `size` (a rubber band).
 */
export function rubberBand(over: number, size: number): number {
  if (over === 0 || size <= 0) return 0;
  const d = Math.abs(over);
  return Math.sign(over) * size * (1 - 1 / ((d * RUBBER_BAND) / size + 1));
}
