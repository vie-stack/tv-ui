import { describe, expect, test } from "vitest";
import { boxDistance, nearestWithin, TOUCH_REACH } from "./touch-reach";

describe("touch reach", () => {
  test("a box's distance is 0 inside and on its edge, and grows outside it", () => {
    const box = { x: 100, y: 100, width: 24, height: 24 };
    expect(boxDistance(box, 110, 110)).toBe(0);
    expect(boxDistance(box, 124, 124)).toBe(0);
    expect(boxDistance(box, 130, 112)).toBe(6);
    expect(boxDistance(box, 127, 128)).toBe(5);
  });

  test("the nearest box within reach wins, the last of equals, none beyond reach", () => {
    const boxes = [
      { x: 0, y: 0, width: 24, height: 24 },
      { x: 32, y: 0, width: 24, height: 24 },
    ];
    expect(nearestWithin(boxes, 27, 12, TOUCH_REACH)).toBe(0);
    expect(nearestWithin(boxes, 29, 12, TOUCH_REACH)).toBe(1);
    expect(nearestWithin(boxes, 28, 12, TOUCH_REACH)).toBe(1);
    expect(nearestWithin(boxes, 12, 30, TOUCH_REACH)).toBe(0);
    expect(nearestWithin(boxes, 12, 40, TOUCH_REACH)).toBe(-1);
    expect(nearestWithin([], 0, 0, TOUCH_REACH)).toBe(-1);
  });
});
