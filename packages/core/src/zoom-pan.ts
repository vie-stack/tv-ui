// The arithmetic of a picture that zooms and pans in a view, and of the pictures beside it that a
// swipe brings in (the Picture Viewer block): plain functions, no state. A picture is fitted in its
// room at scale 1; zoomed, its centre may move as far as keeps its edges outside the view.

/** The least scale: the picture fitted in its room. */
export const ZOOM_MIN = 1;
/** The most a pinch, the wheel or the keys zoom a picture. */
export const ZOOM_MAX = 4;
/** The scale a double tap or a double click zooms to, at the point tapped. */
export const ZOOM_DOUBLE_TAP = 2.5;
/** How far past its end a drag may still move a picture's swipe, as a share of what it is dragged (iOS's 0.55). */
export const RUBBER_BAND = 0.55;
/** The share of the view's width a drag must pass to turn to the next picture when let go slowly. */
export const SWIPE_COMMIT = 1 / 3;
/** The speed, in pixels per millisecond, of a flick that turns to the next picture however short. */
export const SWIPE_FLICK = 0.4;
/** The most milliseconds between two taps of a double tap. */
export const DOUBLE_TAP_TIME = 300;

/** Where a picture shows in its view: its scale (1 fitted) and its centre, in the view's pixels. */
export interface ZoomPan {
  scale: number;
  x: number;
  y: number;
}

/** A width and a height. */
export interface Size {
  width: number;
  height: number;
}

/** `width` by `height` fitted in `room`, its shape kept, in whole pixels. A size with no area fills the room. */
export function fitSize(width: number, height: number, room: Size): Size {
  if (!(width > 0 && height > 0)) return { width: Math.round(room.width), height: Math.round(room.height) };
  const k = Math.min(room.width / width, room.height / height);
  return { width: Math.round(width * k), height: Math.round(height * k) };
}

/**
 * Where a picture's centre may be along one axis, for a scaled length `length` in a view `view` long,
 * resting (scale 1) at `rest`: an edge never comes inside the view while the picture is longer than
 * it, and the rest is always allowed (a picture shorter than the view stays there).
 */
export function panRange(length: number, view: number, rest: number): [min: number, max: number] {
  const half = length / 2;
  return [Math.min(view - half, rest), Math.max(half, rest)];
}

/** `z` with its centre moved into its range on both axes: `fitted` is the picture's size at scale 1, `rest` its centre there. */
export function clampPan(z: ZoomPan, fitted: Size, view: Size, rest: { x: number; y: number }): ZoomPan {
  const [x0, x1] = panRange(fitted.width * z.scale, view.width, rest.x);
  const [y0, y1] = panRange(fitted.height * z.scale, view.height, rest.y);
  return { scale: z.scale, x: Math.min(x1, Math.max(x0, z.x)), y: Math.min(y1, Math.max(y0, z.y)) };
}

/** `z` scaled to `scale` about the view point (`px`, `py`): what lies under that point stays under it. */
export function zoomAbout(z: ZoomPan, scale: number, px: number, py: number): ZoomPan {
  const k = scale / z.scale;
  return { scale, x: px - (px - z.x) * k, y: py - (py - z.y) * k };
}

/**
 * How far content moves when dragged `over` pixels past its end in a view `size` long: less and less
 * the further it goes, never more than `size` (a rubber band).
 */
export function rubberBand(over: number, size: number): number {
  if (over === 0 || size <= 0) return 0;
  const d = Math.abs(over);
  return Math.sign(over) * size * (1 - 1 / ((d * RUBBER_BAND) / size + 1));
}

/** A scale past `min`…`max` held back as a rubber band: a pinch beyond the limits moves less and less. */
export function rubberScale(scale: number, min = ZOOM_MIN, max = ZOOM_MAX): number {
  if (scale > max) return max * Math.pow(scale / max, 0.3);
  if (scale < min) return min * Math.pow(scale / min, 0.3);
  return scale;
}

/**
 * Where a swipe goes when let go: `1` to the next picture (dragged left), `-1` to the one before, `0`
 * back. `dx` is how far it was dragged (left negative), `velocity` its speed then in pixels per
 * millisecond, `width` the view's. A drag past {@link SWIPE_COMMIT} of the width turns, and so does a
 * flick faster than {@link SWIPE_FLICK} the way it was dragged.
 */
export function swipeTurn(dx: number, velocity: number, width: number): -1 | 0 | 1 {
  const flick = Math.abs(velocity) >= SWIPE_FLICK && Math.sign(velocity) === Math.sign(dx);
  if (dx !== 0 && (Math.abs(dx) >= width * SWIPE_COMMIT || flick)) return dx < 0 ? 1 : -1;
  return 0;
}

/**
 * How far apart the centres of two pictures side by side are, `a` and `b` wide at scale 1 in a view
 * `view` wide, with `gap` between them: far enough that each, centred, hides the other, and no
 * further, so a swipe from either one ends where the other rests.
 */
export function pictureSpacing(a: number, b: number, view: number, gap: number): number {
  return view / 2 + Math.max(a, b) / 2 + gap;
}

/** The distance between two points. */
export function pointDistance(ax: number, ay: number, bx: number, by: number): number {
  return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
}

/**
 * A picture under a pinch: it was at `start` when two fingers were `distance0` apart around
 * (`cx0`, `cy0`); they are now `distance` apart around (`cx`, `cy`). The point under the fingers'
 * first middle follows their middle, and the scale follows their distance (`limit` holds it back
 * past `min`…`max` as a rubber band).
 */
export function pinchZoom(
  start: ZoomPan,
  distance0: number,
  cx0: number,
  cy0: number,
  distance: number,
  cx: number,
  cy: number,
  min = ZOOM_MIN,
  max = ZOOM_MAX,
): ZoomPan {
  const scale = rubberScale(start.scale * (distance0 > 0 ? distance / distance0 : 1), min, max);
  const z = zoomAbout(start, scale, cx0, cy0);
  return { scale, x: z.x + cx - cx0, y: z.y + cy - cy0 };
}

/** The scale a step of the wheel's zoom (a trackpad's pinch comes as the wheel with Ctrl) gives: `deltaY` pixels up zoom in. */
export function wheelZoom(scale: number, deltaY: number, min = ZOOM_MIN, max = ZOOM_MAX): number {
  return Math.min(max, Math.max(min, scale * Math.exp(-deltaY / 100)));
}
