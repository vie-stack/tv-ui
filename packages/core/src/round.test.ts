import { expect, test } from "vitest";
import { roundRadius } from "./round";
import type { ThemeTokens } from "./tokens";

const theme = (full: number) => ({ radius: { sm: 0, md: 0, lg: 0, full } }) as ThemeTokens;

test("a round shape is never rounder than the theme's radius.full", () => {
  expect(roundRadius(theme(999), 4)).toBe(4);
  expect(roundRadius(theme(0), 4)).toBe(0);
  expect(roundRadius(theme(2), 4)).toBe(2);
  expect(roundRadius(null, 4)).toBe(4);
  expect(roundRadius(undefined, 4)).toBe(4);
});
