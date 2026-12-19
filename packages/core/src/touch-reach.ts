// Where a finger's tap lands when it misses: a finger covers more than a pixel, so a tap just beside a
// small control (a 24 or 32 pixel icon) presses it, as a phone's own controls do. Pure geometry; the
// adapters' `touch` extensions read the nodes and call it.

/**
 * How far, in CSS pixels, a tap reaches past the edge of a control when it lands on none: a 24-pixel
 * control takes taps over 48 pixels, more than the 44 a finger needs.
 */
export const TOUCH_REACH = 12;

/** A box on the stage. */
export interface ReachBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How far (x, y) is from `box`: 0 inside it or on its edge. */
export function boxDistance(box: ReachBox, x: number, y: number): number {
  const dx = Math.max(box.x - x, 0, x - (box.x + box.width));
  const dy = Math.max(box.y - y, 0, y - (box.y + box.height));
  return Math.hypot(dx, dy);
}

/**
 * The index of the box nearest (x, y) and at most `reach` from it, or -1 when none is. Of boxes as
 * near, the last wins: boxes come in drawing order, so it is the one on top.
 */
export function nearestWithin(boxes: readonly ReachBox[], x: number, y: number, reach: number): number {
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < boxes.length; i++) {
    const d = boxDistance(boxes[i]!, x, y);
    if (d <= reach && d <= bestDistance) {
      best = i;
      bestDistance = d;
    }
  }
  return best;
}
