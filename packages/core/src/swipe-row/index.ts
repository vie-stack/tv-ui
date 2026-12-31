// The arithmetic of a row swiped to show the action behind its end: where it draws while a pointer
// drags it, and whether it rests open or closed when let go. Pure. Opt-in: `@tv-ui/core/swipe-row`.

/** The share of the action's width a row is dragged past to rest on the other side. */
export const SWIPE_ROW_SHARE = 1 / 3;
/** How fast a row is let go, in CSS pixels per millisecond, to open or close whatever the distance. */
export const SWIPE_ROW_FLICK = 0.3;

/**
 * Where a row dragged to `at` draws, from 0 (closed) to minus the action's `width` (open), in stage
 * pixels: it follows the pointer in between, stays at its place closed, and gives a third past open.
 */
export function swipeRowOffset(at: number, width: number): number {
  if (at >= 0) return 0;
  return at < -width ? -width + (at + width) / 3 : at;
}

/**
 * Whether a row let go at `offset` rests open. `velocity` is in CSS pixels per millisecond along the
 * row (negative toward open): a flick decides alone, else the row moves on past a third of the
 * action's `width` from where it `was`.
 */
export function swipeRowOpens(offset: number, width: number, velocity: number, was: boolean): boolean {
  if (Math.abs(velocity) >= SWIPE_ROW_FLICK) return velocity < 0;
  return -offset > width * (was ? 1 - SWIPE_ROW_SHARE : SWIPE_ROW_SHARE);
}
