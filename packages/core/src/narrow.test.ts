import { expect, test } from "vitest";
import { INSET_SHARE, NARROW_CONTROL_HEIGHT, NARROW_INSET, controlHeight, NARROW_TYPE, isNarrow, narrowTheme, sideInset } from "./narrow";
import type { ThemeTokens } from "./tokens";

const spacing = { xs: 8, sm: 16, md: 24, lg: 40, xl: 64 };

test("a screen's side inset is the widest spacing step at most a thirtieth of the stage", () => {
  expect(INSET_SHARE).toBe(30);
  // A TV or a desktop.
  expect(sideInset({ spacing }, 1920)).toBe(64);
  expect(sideInset({ spacing }, 2560)).toBe(64);
  // A tablet, a phone on its side.
  expect(sideInset({ spacing }, 1536)).toBe(40);
  expect(sideInset({ spacing }, 1200)).toBe(40);
  // A phone held upright.
  expect(sideInset({ spacing }, 1199)).toBe(24);
  expect(sideInset({ spacing }, 960)).toBe(24);
  expect(isNarrow({ spacing }, 960)).toBe(true);
  expect(isNarrow({ spacing }, 1536)).toBe(false);
  // A compact desktop theme on a 1:1 stage scales with its own steps.
  expect(sideInset({ spacing: { xs: 4, sm: 8, md: 12, lg: 20, xl: 32 } }, 1280)).toBe(32);
});

test("a phone held upright draws its text at NARROW_TYPE CSS pixels whatever its scale; any other stage keeps the theme", () => {
  const theme = {
    spacing,
    typography: { fontFamily: "Geist", sm: { fontSize: 24, lineHeight: 32 }, md: { fontSize: 30, lineHeight: 40 }, lg: { fontSize: 40, lineHeight: 52 } },
  } as unknown as ThemeTokens;
  expect(narrowTheme(theme, 1920, 1)).toBe(theme);
  expect(narrowTheme(theme, 1536, 0.5)).toBe(theme);
  expect(NARROW_TYPE).toEqual({ sm: 14, md: 16, lg: 20, display: 26 });
  // 390 CSS pixels wide: a 960 stage at 0.40625.
  const phone = narrowTheme(theme, 960, 390 / 960);
  expect(phone.typography).toEqual({
    fontFamily: "Geist",
    sm: { fontSize: 34, lineHeight: 46 },
    md: { fontSize: 40, lineHeight: 54 },
    lg: { fontSize: 50, lineHeight: 66 },
    display: { fontSize: 64, lineHeight: 84 },
  });
  for (const css of [360, 390, 430]) {
    const ratio = css / 960;
    const { typography: t } = narrowTheme(theme, 960, ratio);
    for (const size of ["sm", "md", "lg", "display"] as const) expect(Math.abs(t[size]!.fontSize * ratio - NARROW_TYPE[size])).toBeLessThanOrEqual(ratio);
  }
});

test("a phone held upright keeps NARROW_INSET CSS pixels at its sides, whatever its scale", () => {
  const theme = { spacing, typography: { fontFamily: "Geist", sm: { fontSize: 24, lineHeight: 32 }, md: { fontSize: 30, lineHeight: 40 }, lg: { fontSize: 40, lineHeight: 52 } } } as unknown as ThemeTokens;
  expect(NARROW_INSET).toBe(16);
  // An upright phone W CSS pixels wide lays out to a 960 stage drawn at W / 960.
  for (const [css, inset] of [[360, 43], [390, 39], [430, 36]] as const) {
    const ratio = css / 960;
    const phone = narrowTheme(theme, 960, ratio);
    expect(sideInset(phone, 960)).toBe(inset);
    expect(Math.abs(sideInset(phone, 960) * ratio - NARROW_INSET)).toBeLessThan(0.5);
  }
  // A tablet, a TV and a desktop keep their steps.
  expect(sideInset(narrowTheme(theme, 1536, 0.5), 1536)).toBe(40);
  expect(sideInset(narrowTheme(theme, 1920, 1), 1920)).toBe(64);
  // A theme not made narrow keeps spacing.md.
  expect(sideInset(theme, 960)).toBe(24);
});

test("a control is at least NARROW_CONTROL_HEIGHT CSS pixels tall on a phone held upright, and keeps its height elsewhere", () => {
  const theme = { spacing, typography: { fontFamily: "Geist", sm: { fontSize: 24, lineHeight: 32 }, md: { fontSize: 30, lineHeight: 40 }, lg: { fontSize: 40, lineHeight: 52 } } } as unknown as ThemeTokens;
  expect(NARROW_CONTROL_HEIGHT).toBe(36);
  for (const css of [360, 390, 430]) {
    const ratio = css / 960;
    const phone = narrowTheme(theme, 960, ratio);
    const h = controlHeight(phone, 40);
    expect(h % 2).toBe(0);
    expect(Math.abs(h * ratio - NARROW_CONTROL_HEIGHT)).toBeLessThan(1);
    // Taller already: kept.
    expect(controlHeight(phone, 200)).toBe(200);
  }
  // A tablet, a TV, a desktop and a theme not made narrow keep the height they are given.
  expect(controlHeight(narrowTheme(theme, 1536, 0.5), 40)).toBe(40);
  expect(controlHeight(narrowTheme(theme, 1920, 1), 40)).toBe(40);
  expect(controlHeight(theme, 40)).toBe(40);
});
