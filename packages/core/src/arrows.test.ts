import { describe, expect, test, vi } from "vitest";
import { arrowAhead, arrowBeside, arrowBeyond, arrowColumn, arrowInRow, arrowRow, arrowWay, createWayBack, readingStep, type ArrowRect } from "./arrows";

const at = (name: string, x: number, y: number, width = 100, height = 50) => ({ name, rect: { x, y, width, height } });
const box = (x: number, y: number, width = 100, height = 50): ArrowRect => ({ x, y, width, height });
const never = () => false;

describe("arrows", () => {
  test("a key's way", () => {
    expect(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"].map(arrowWay)).toEqual(["left", "right", "up", "down", undefined]);
  });

  test("ahead: past the edge, a few pixels of overlap allowed; in one row: half of the lower one's height", () => {
    expect(arrowAhead("right", box(0, 0), box(98, 0))).toBe(true);
    expect(arrowAhead("right", box(0, 0), box(90, 0))).toBe(false);
    expect(arrowInRow(box(0, 0), box(200, 25))).toBe(true);
    expect(arrowInRow(box(0, 0), box(200, 26))).toBe(false);
  });

  test("beside: the nearest of the row, of two as near the one whose middle is nearer", () => {
    expect(arrowBeside("right", box(0, 0), [at("far", 400, 0), at("near", 200, 0), at("under", 120, 200)])?.name).toBe("near");
    expect(arrowBeside("right", box(0, 40), [at("high", 200, 15), at("level", 200, 45)])?.name).toBe("level");
    expect(arrowBeside("left", box(0, 0), [at("right", 200, 0)])).toBeUndefined();
  });

  test("row: the nearest row, the one in the column or nearest it; without a column its first", () => {
    const all = [at("a", 0, 100), at("b", 200, 100), at("c", 200, 300)];
    expect(arrowRow("down", all, 250)?.name).toBe("b");
    expect(arrowRow("down", all, 900)?.name).toBe("b");
    expect(arrowRow("down", all, undefined)?.name).toBe("a");
    expect(arrowRow("up", all, 0)?.name).toBe("c");
  });

  test("row: beside something as tall as several rows, the first of them", () => {
    const all = [at("bar", 500, 100, 20, 600), at("one", 0, 100), at("two", 0, 200), at("three", 0, 300)];
    expect(arrowRow("down", all, 50)?.name).toBe("one");
    expect(arrowRow("up", all, 50)?.name).toBe("three");
  });

  test("column: what is neither under it nor stacked with it gives way to what is", () => {
    const all = [at("aside", 800, 100), at("under", 0, 300)];
    expect(arrowColumn("down", box(0, 0), all, 50, never)?.name).toBe("under");
    expect(arrowColumn("down", box(0, 0), all, 50, () => true)?.name).toBe("aside");
    expect(arrowColumn("down", box(0, 0), [all[0]!], 50, never)).toBeUndefined();
  });

  test("beyond: the nearest further that way, in any row", () => {
    expect(arrowBeyond("right", box(0, 0), [at("far", 900, 0), at("near", 200, 200), at("behind", -300, 0)])?.name).toBe("near");
  });

  test("reading: a step of the view while something would pass unseen, then none", () => {
    // 1000 shown from 0, to go to where 2500 is at the top: a step of the view, never past it.
    expect(readingStep(0, 1000, 2500, true, 0)).toBe(600);
    expect(readingStep(1200, 1000, 2500, true, 0)).toBe(1800);
    expect(readingStep(2400, 1000, 2500, true, 0)).toBeNull();
    expect(readingStep(2500, 1000, 0, false, Infinity)).toBe(1900);
  });

  test("the way back: the opposite arrow returns, any other move forgets, one that is gone is passed by", () => {
    const gone = new Set<string>();
    const step = createWayBack<string>((k) => !gone.has(k));
    const next = vi.fn(() => "other");
    expect(step("down", "a", () => "b")).toBe("b");
    expect(step("down", "b", () => "c")).toBe("c");
    expect(step("up", "c", next)).toBe("b");
    expect(step("up", "b", next)).toBe("a");
    expect(next).not.toHaveBeenCalled();
    step("down", "a", () => "b");
    // The pointer took the focus elsewhere meanwhile.
    expect(step("up", "z", next)).toBe("other");
    step("down", "a", () => "b");
    gone.add("a");
    expect(step("up", "b", next)).toBe("other");
    expect(step("left", "b", () => null)).toBeNull();
  });
});
