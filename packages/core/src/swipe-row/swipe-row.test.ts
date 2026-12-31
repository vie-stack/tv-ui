import { describe, expect, test } from "vitest";
import { swipeRowOffset, swipeRowOpens } from ".";

describe("swipe row", () => {
  test("a row follows the pointer up to its action, never past its own place, and gives a third past open", () => {
    expect([20, 0, -40, -90, -120].map((at) => swipeRowOffset(at, 90))).toEqual([0, 0, -40, -90, -100]);
  });

  test("it opens past a third of the action's width and closes a third back", () => {
    expect(swipeRowOpens(-29, 90, 0, false)).toBe(false);
    expect(swipeRowOpens(-31, 90, 0, false)).toBe(true);
    expect(swipeRowOpens(-61, 90, 0, true)).toBe(true);
    expect(swipeRowOpens(-59, 90, 0, true)).toBe(false);
  });

  test("a flick decides alone", () => {
    expect(swipeRowOpens(-10, 90, -0.5, false)).toBe(true);
    expect(swipeRowOpens(-85, 90, 0.5, true)).toBe(false);
  });
});
