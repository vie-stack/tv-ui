import { expect, test } from "vitest";
import { borderWidth, fieldFocus, fieldFocusWidth, focusFill, focusFills, focusRing, frameBorder, imageRing, imageRingReach, noImageRing, noRing, ringReach } from "./focus-look";
import type { ThemeTokens } from "./tokens";

const theme = (focus: Partial<ThemeTokens["focus"]>, colors: Partial<ThemeTokens["colors"]> = {}) =>
  ({ colors: { ring: "#3b82f6ff", ...colors }, focus: { ringWidth: 4, scale: 1, ...focus } }) as ThemeTokens;

test("the ring is outer by default, against the edge (ringOffset off it when the theme sets one); inner has no offset", () => {
  expect(focusRing(theme({}))).toEqual({ width: 4, color: "#3b82f6ff", offset: -1 });
  expect(focusRing(theme({ ringOffset: 6 }), "#ffffffff")).toEqual({ width: 4, color: "#ffffffff", offset: 6 });
  expect(focusRing(theme({ ring: "inner" }))).toEqual({ width: 4, color: "#3b82f6ff" });
  expect(noRing(theme({}))).toEqual({ width: 0, color: "#3b82f6ff", offset: 0 });
  expect(ringReach(theme({}))).toBe(4);
  expect(ringReach(theme({ ring: "inner" }))).toBe(0);
});

test("a picture's ring hugs it: outside with no gap whatever ringOffset is, inside with inner", () => {
  expect(imageRing(theme({}))).toEqual({ width: 4, color: "#3b82f6ff", offset: -1 });
  expect(imageRing(theme({ ringOffset: 6 }), "#ffffffff", 2)).toEqual({ width: 2, color: "#ffffffff", offset: -1 });
  expect(imageRing(theme({ ring: "inner" }))).toEqual({ width: 4, color: "#3b82f6ff" });
  expect(noImageRing(theme({}))).toEqual({ width: 0, color: "#3b82f6ff", offset: 0 });
  expect(imageRingReach(theme({}))).toBe(4);
  expect(imageRingReach(theme({ ring: "inner" }))).toBe(0);
});

test("button-like controls fill by default; their own focusStyle wins over the theme's", () => {
  expect(focusFills(theme({}))).toBe(true);
  expect(focusFills(theme({ buttons: "ring" }))).toBe(false);
  expect(focusFills(theme({ buttons: "ring" }), "fill")).toBe(true);
  expect(focusFills(theme({}), "ring")).toBe(false);
  expect(focusFill(theme({}))).toEqual({ fill: "#3b82f6ff", ink: "#ffffffff" });
  expect(focusFill(theme({}, { focus: "#2563ebff", focusForeground: "#000000ff" }))).toEqual({ fill: "#2563ebff", ink: "#000000ff" });
});

test("frames are 2 pixels without a borderWidth; a focused field draws the ring, or with one only recolors its border", () => {
  const tv = theme({}, { border: "#404040ff" });
  expect(borderWidth(tv)).toBe(2);
  expect(frameBorder(tv)).toEqual({ width: 2, color: "#404040ff" });
  expect(fieldFocus(tv)).toEqual({ width: 4, color: "#3b82f6ff", offset: -1 });
  expect(fieldFocusWidth(tv)).toBe(4);
  const hairline = { ...theme({ ringWidth: 2 }, { border: "#404040ff" }), borderWidth: 1 };
  expect(borderWidth(hairline)).toBe(1);
  expect(frameBorder(hairline, "#ff0000ff")).toEqual({ width: 1, color: "#ff0000ff" });
  expect(fieldFocus(hairline)).toEqual({ width: 1, color: "#3b82f6ff" });
  expect(fieldFocusWidth(hairline)).toBe(1);
});
