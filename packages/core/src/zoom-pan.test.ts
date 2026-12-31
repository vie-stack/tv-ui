import { describe, expect, test } from "vitest";
import { clampPan, fitSize, panRange, pictureSpacing, pinchZoom, rubberScale, swipeTurn, wheelZoom, zoomAbout, ZOOM_MAX } from "./zoom-pan";
import { rubberBand } from "./swipe";

describe("zoom-pan", () => {
  test("fitSize keeps the shape inside the room", () => {
    expect(fitSize(1280, 720, { width: 900, height: 900 })).toEqual({ width: 900, height: 506 });
    expect(fitSize(500, 750, { width: 1800, height: 900 })).toEqual({ width: 600, height: 900 });
    expect(fitSize(0, 0, { width: 10, height: 20 })).toEqual({ width: 10, height: 20 });
  });

  test("panRange keeps the edges outside the view, and the rest always", () => {
    // Shorter than the view: only the rest.
    expect(panRange(400, 1000, 480)).toEqual([480, 480]);
    // Longer: the centre between the two places that put an edge on the view's.
    expect(panRange(2000, 1000, 500)).toEqual([0, 1000]);
    // A rest off the middle stays allowed.
    expect(panRange(1100, 1000, 400)).toEqual([400, 550]);
  });

  test("clampPan moves the centre into its range", () => {
    const fitted = { width: 1000, height: 500 };
    const view = { width: 1000, height: 1000 };
    const rest = { x: 500, y: 500 };
    expect(clampPan({ scale: 2, x: 2000, y: -100 }, fitted, view, rest)).toEqual({ scale: 2, x: 1000, y: 500 });
    expect(clampPan({ scale: 3, x: 500, y: 2000 }, fitted, view, rest)).toEqual({ scale: 3, x: 500, y: 750 });
  });

  test("zoomAbout keeps the point under it", () => {
    const z = zoomAbout({ scale: 1, x: 500, y: 500 }, 2, 600, 500);
    // The picture's point at 600 (100 right of the centre) is now 200 right of the centre, still at 600.
    expect(z).toEqual({ scale: 2, x: 400, y: 500 });
  });

  test("rubberBand moves less the further it goes, never past the size", () => {
    expect(rubberBand(0, 1000)).toBe(0);
    const a = rubberBand(100, 1000);
    const b = rubberBand(200, 1000);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(100);
    expect(b - a).toBeLessThan(a);
    expect(rubberBand(1e9, 1000)).toBeLessThan(1000);
    expect(rubberBand(-100, 1000)).toBeCloseTo(-a);
  });

  test("rubberScale holds a scale past its limits back", () => {
    expect(rubberScale(2)).toBe(2);
    expect(rubberScale(8)).toBeLessThan(8);
    expect(rubberScale(8)).toBeGreaterThan(ZOOM_MAX);
    expect(rubberScale(0.5)).toBeGreaterThan(0.5);
  });

  test("swipeTurn turns past a third of the width or on a flick", () => {
    expect(swipeTurn(-400, 0, 1000)).toBe(1);
    expect(swipeTurn(400, 0, 1000)).toBe(-1);
    expect(swipeTurn(-200, 0, 1000)).toBe(0);
    expect(swipeTurn(-50, -1, 1000)).toBe(1);
    // A flick back the other way does not turn.
    expect(swipeTurn(-200, 1, 1000)).toBe(0);
  });

  test("pictureSpacing hides each picture when the other is centred", () => {
    const d = pictureSpacing(600, 400, 1920, 32);
    // The next one, centred on the view's middle + d, starts past the view's right edge.
    expect(960 + d - 400 / 2).toBeGreaterThanOrEqual(1920);
    expect(960 + d - 600 / 2).toBeGreaterThanOrEqual(1920);
  });

  test("pinchZoom scales with the fingers' distance about their middle", () => {
    const z = pinchZoom({ scale: 1, x: 500, y: 500 }, 100, 600, 500, 200, 600, 500);
    expect(z).toEqual({ scale: 2, x: 400, y: 500 });
    // The middle moved: the picture follows it.
    expect(pinchZoom({ scale: 1, x: 500, y: 500 }, 100, 600, 500, 100, 650, 520)).toEqual({ scale: 1, x: 550, y: 520 });
  });

  test("wheelZoom zooms in on an upward pinch, within the limits", () => {
    expect(wheelZoom(1, -50)).toBeGreaterThan(1);
    expect(wheelZoom(1, 50)).toBe(1);
    expect(wheelZoom(3.9, -500)).toBe(ZOOM_MAX);
  });
});
