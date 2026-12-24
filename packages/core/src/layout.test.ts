import { describe, expect, test } from "vitest";
import {
  carouselIndexAt,
  carouselLabel,
  carouselOffset,
  carouselPerView,
  carouselSnap,
  carouselStep,
  carouselTrackSize,
  gridAreaLabel,
  gridCellAt,
  gridColWidth,
  gridHeight,
  gridNeighbor,
  gridReadingOrder,
  gridRect,
  gridRowCount,
  type GridArea,
} from "./index";
import { areasCollide, compactAreas, moveArea, nudgeArea, reflowAreas, resizeArea } from "./grid-edit";

const g = { count: 5, itemSize: 300, gap: 20, viewport: 1000 };

describe("carousel", () => {
  test("track size and items per view", () => {
    expect(carouselTrackSize(g)).toBe(5 * 300 + 4 * 20);
    expect(carouselTrackSize({ ...g, count: 0 })).toBe(0);
    expect(carouselPerView(g)).toBe(3);
    expect(carouselPerView({ ...g, viewport: 100 })).toBe(1);
  });

  test("start alignment stops at the end of the track", () => {
    expect(carouselOffset(g, 0)).toBe(-0);
    expect(carouselOffset(g, 1)).toBe(-320);
    // The track is 1580 long: it never moves past 580.
    expect(carouselOffset(g, 3)).toBe(-580);
    expect(carouselOffset(g, 4)).toBe(-580);
    // A track shorter than the viewport does not move at all.
    expect(carouselOffset({ ...g, count: 2 }, 1)).toBe(-0);
  });

  test("center alignment centers the selected item", () => {
    const c = { ...g, align: "center" as const };
    expect(carouselOffset(c, 0)).toBe(500 - 150);
    expect(carouselOffset(c, 2)).toBe(500 - (640 + 150));
    expect(carouselIndexAt(c, carouselOffset(c, 3))).toBe(3);
  });

  test("the index a track position shows", () => {
    expect(carouselIndexAt(g, 0)).toBe(0);
    expect(carouselIndexAt(g, -170)).toBe(1);
    expect(carouselIndexAt(g, -150)).toBe(0);
    expect(carouselIndexAt(g, 400)).toBe(0);
    expect(carouselIndexAt(g, -9999)).toBe(4);
  });

  test("snapping after a drag", () => {
    // A small drag stays, a fifth of an item moves on, either way.
    expect(carouselSnap(g, 1, -320 - 30)).toBe(1);
    expect(carouselSnap(g, 1, -320 - 80)).toBe(2);
    expect(carouselSnap(g, 1, -320 + 80)).toBe(0);
    // A flick moves on however short it is.
    expect(carouselSnap(g, 1, -320 - 10, 0.8)).toBe(2);
    expect(carouselSnap(g, 1, -320 + 10, -0.8)).toBe(0);
    // A flick back toward where the drag began takes it back, past half of an item too.
    expect(carouselSnap(g, 1, -320 - 80, -0.8)).toBe(1);
    expect(carouselSnap(g, 1, -320 - 200, -0.8)).toBe(1);
    expect(carouselSnap(g, 1, -320 + 200, 0.8)).toBe(1);
    // A click that jitters is no flick, however fast.
    expect(carouselSnap(g, 1, -320 - 9, 2)).toBe(1);
    // Large items: 50 CSS pixels are enough, counted on the screen.
    const large = { count: 5, itemSize: 1200, viewport: 1200 };
    expect(carouselSnap(large, 1, -1200 - 50)).toBe(1);
    expect(carouselSnap(large, 1, -1200 - 51)).toBe(2);
    expect(carouselSnap(large, 1, -1200 + 51)).toBe(0);
    expect(carouselSnap(large, 1, -1200 - 120, 0.3, false, 2.5)).toBe(1);
    expect(carouselSnap(large, 1, -1200 - 126, 0, false, 2.5)).toBe(2);
    expect(carouselSnap(large, 1, -1200 - 60, 0.45, false, 2.5)).toBe(2);
    // A long drag goes to the nearest item.
    expect(carouselSnap(g, 0, -660)).toBe(2);
    // Past the ends: clamped, or round with loop.
    expect(carouselSnap(g, 0, 100)).toBe(0);
    expect(carouselSnap(g, 0, 100, 0, true)).toBe(4);
    const c = { ...g, align: "center" as const };
    expect(carouselSnap(c, 4, carouselOffset(c, 4) - 100, 0, true)).toBe(0);
  });

  test("stepping", () => {
    expect(carouselStep(5, 0, 1)).toBe(1);
    expect(carouselStep(5, 4, 1)).toBeNull();
    expect(carouselStep(5, 4, 1, true)).toBe(0);
    expect(carouselStep(5, 0, -1, true)).toBe(4);
    expect(carouselStep(1, 0, 1, true)).toBeNull();
  });

  test("label", () => {
    expect(carouselLabel("Featured", 1, 5, "Dune Sea")).toBe("Featured, Dune Sea, 2 of 5");
    expect(carouselLabel(undefined, 0, 3)).toBe("1 of 3");
    expect(carouselLabel("Empty", 0, 0)).toBe("Empty");
  });
});

const m = { cols: 12, width: 1190, rowHeight: 100, gap: 10 };

describe("grid", () => {
  test("pixel geometry", () => {
    expect(gridColWidth(m)).toBe(90);
    expect(gridRect(m, { id: "a", col: 0, row: 0 })).toEqual({ x: 0, y: 0, width: 90, height: 100 });
    expect(gridRect(m, { id: "a", col: 2, row: 1, colSpan: 3, rowSpan: 2 })).toEqual({ x: 200, y: 110, width: 290, height: 210 });
    expect(gridHeight(m, 3)).toBe(320);
    expect(gridHeight(m, 0)).toBe(0);
  });

  test("the cell a point falls in", () => {
    expect(gridCellAt(m, 0, 0)).toEqual({ col: 0, row: 0 });
    expect(gridCellAt(m, 205, 115)).toEqual({ col: 2, row: 1 });
    expect(gridCellAt(m, -50, -5)).toEqual({ col: 0, row: 0 });
    expect(gridCellAt(m, 5000, 0)).toEqual({ col: 11, row: 0 });
  });

  const dash: GridArea[] = [
    { id: "hero", col: 0, row: 0, colSpan: 8, rowSpan: 2 },
    { id: "clock", col: 8, row: 0, colSpan: 4 },
    { id: "weather", col: 8, row: 1, colSpan: 4 },
    { id: "a", col: 0, row: 2, colSpan: 4 },
    { id: "b", col: 4, row: 2, colSpan: 4 },
    { id: "c", col: 8, row: 2, colSpan: 4 },
  ];

  test("rows and reading order", () => {
    expect(gridRowCount(dash)).toBe(3);
    expect(gridRowCount([])).toBe(0);
    expect(gridReadingOrder([...dash].reverse()).map((a) => a.id)).toEqual(["hero", "clock", "weather", "a", "b", "c"]);
  });

  test("arrow keys move to the area on that side", () => {
    expect(gridNeighbor(dash, "hero", "right")).toBe("clock");
    expect(gridNeighbor(dash, "weather", "left")).toBe("hero");
    expect(gridNeighbor(dash, "hero", "down")).toBe("a");
    expect(gridNeighbor(dash, "clock", "down")).toBe("weather");
    expect(gridNeighbor(dash, "weather", "down")).toBe("c");
    expect(gridNeighbor(dash, "b", "up")).toBe("hero");
    expect(gridNeighbor(dash, "c", "up")).toBe("weather");
    expect(gridNeighbor(dash, "a", "right")).toBe("b");
    // Nothing that way: focus may leave the grid.
    expect(gridNeighbor(dash, "hero", "up")).toBeNull();
    expect(gridNeighbor(dash, "c", "right")).toBeNull();
    expect(gridNeighbor(dash, "nope", "right")).toBeNull();
  });

  test("an area that does not line up is a last resort", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 0 },
      { id: "far", col: 5, row: 0 },
      { id: "diag", col: 1, row: 1 },
    ];
    expect(gridNeighbor(areas, "a", "right")).toBe("far");
    expect(gridNeighbor(areas, "far", "down")).toBe("diag");
  });

  test("label", () => {
    expect(gridAreaLabel("Weather", { id: "w", col: 2, row: 0, colSpan: 2 })).toBe("Weather, column 3, row 1, 2 by 1");
  });
});

const at = (areas: readonly GridArea[]) =>
  Object.fromEntries(areas.map((a) => [a.id, [a.col, a.row, a.colSpan ?? 1, a.rowSpan ?? 1]]));
const opts = { cols: 4 };

describe("grid editing", () => {
  test("collision", () => {
    expect(areasCollide({ id: "a", col: 0, row: 0, colSpan: 2 }, { id: "b", col: 1, row: 0 })).toBe(true);
    expect(areasCollide({ id: "a", col: 0, row: 0, colSpan: 2 }, { id: "b", col: 2, row: 0 })).toBe(false);
    expect(areasCollide({ id: "a", col: 0, row: 0 }, { id: "a", col: 0, row: 0 })).toBe(false);
  });

  test("compaction floats areas up or left, but not locked ones", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 3 },
      { id: "b", col: 1, row: 2 },
      { id: "l", col: 2, row: 2, locked: true },
    ];
    expect(at(compactAreas(areas, 4))).toEqual({ a: [0, 0, 1, 1], b: [1, 0, 1, 1], l: [2, 2, 1, 1] });
    expect(at(compactAreas(areas, 4, "horizontal"))).toEqual({ a: [0, 3, 1, 1], b: [0, 2, 1, 1], l: [2, 2, 1, 1] });
    expect(compactAreas(areas, 4, "none")).toEqual(areas);
  });

  test("moving onto an area swaps them when it fits", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 0 },
      { id: "b", col: 1, row: 0 },
      { id: "c", col: 0, row: 1 },
    ];
    expect(at(moveArea(areas, "a", { col: 1, row: 0 }, opts))).toEqual({ a: [1, 0, 1, 1], b: [0, 0, 1, 1], c: [0, 1, 1, 1] });
    expect(at(moveArea(areas, "a", { col: 0, row: 1 }, opts))).toEqual({ a: [0, 1, 1, 1], b: [1, 0, 1, 1], c: [0, 0, 1, 1] });
  });

  test("moving pushes areas in the way down, then compacts", () => {
    const areas: GridArea[] = [
      { id: "wide", col: 0, row: 0, colSpan: 2 },
      { id: "b", col: 2, row: 0, colSpan: 2 },
      { id: "c", col: 2, row: 1, colSpan: 2 },
    ];
    expect(at(moveArea(areas, "wide", { col: 1, row: 0 }, opts))).toEqual({
      wide: [1, 0, 2, 1],
      b: [2, 1, 2, 1],
      c: [2, 2, 2, 1],
    });
    // Clamped into the columns.
    expect(at(moveArea(areas, "wide", { col: 9, row: 0 }, { ...opts, compact: "none" })).wide).toEqual([2, 0, 2, 1]);
  });

  test("refused moves leave the layout as it was", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 0 },
      { id: "b", col: 1, row: 0, locked: true },
    ];
    expect(moveArea(areas, "a", { col: 1, row: 0 }, opts)).toEqual(areas);
    expect(moveArea(areas, "b", { col: 3, row: 0 }, opts)).toEqual(areas);
    expect(moveArea([{ id: "a", col: 0, row: 0 }, { id: "c", col: 1, row: 0 }], "a", { col: 1, row: 0 }, { ...opts, preventCollision: true })).toEqual([
      { id: "a", col: 0, row: 0 },
      { id: "c", col: 1, row: 0 },
    ]);
    expect(moveArea(areas, "a", { col: 0, row: 5 }, { ...opts, compact: "none", maxRows: 3 })).toEqual(areas);
  });

  test("resizing keeps the spans in bounds and pushes areas down", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 0, maxColSpan: 3 },
      { id: "b", col: 1, row: 0 },
    ];
    expect(at(resizeArea(areas, "a", { colSpan: 2, rowSpan: 1 }, opts))).toEqual({ a: [0, 0, 2, 1], b: [1, 1, 1, 1] });
    expect(at(resizeArea(areas, "a", { colSpan: 9, rowSpan: 0 }, opts)).a).toEqual([0, 0, 3, 1]);
    expect(at(resizeArea([{ id: "a", col: 2, row: 0 }], "a", { colSpan: 4, rowSpan: 2 }, opts)).a).toEqual([2, 0, 2, 2]);
  });

  test("nudging with the arrow keys", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 0 },
      { id: "tall", col: 0, row: 1, rowSpan: 2 },
    ];
    expect(at(nudgeArea(areas, "a", "right", "move", opts)).a).toEqual([1, 0, 1, 1]);
    // Down onto a taller area: it jumps below it, and the tall area floats up.
    expect(at(nudgeArea(areas, "a", "down", "move", opts))).toEqual({ a: [0, 2, 1, 1], tall: [0, 0, 1, 2] });
    expect(at(nudgeArea(areas, "a", "left", "move", opts)).a).toEqual([0, 0, 1, 1]);
    expect(at(nudgeArea(areas, "a", "right", "resize", opts)).a).toEqual([0, 0, 2, 1]);
    expect(at(nudgeArea(areas, "tall", "up", "resize", opts)).tall).toEqual([0, 1, 1, 1]);
  });

  test("reflow onto fewer columns", () => {
    const areas: GridArea[] = [
      { id: "a", col: 0, row: 0, colSpan: 6 },
      { id: "b", col: 6, row: 0, colSpan: 3 },
      { id: "c", col: 9, row: 0, colSpan: 3 },
    ];
    expect(at(reflowAreas(areas, 4))).toEqual({ a: [0, 0, 4, 1], b: [0, 1, 3, 1], c: [0, 2, 3, 1] });
    expect(at(reflowAreas(areas, 12))).toEqual(at(areas));
  });
});
