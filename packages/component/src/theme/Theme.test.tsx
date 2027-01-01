import { expect, test } from "vitest";
import { createRoot } from "solid-js";
import { isEasing } from "@tv-ui/core";
import { ThemeProvider, darkTheme, lightTheme, useTheme } from "./Theme";
import { desktopDarkTheme, desktopLightTheme } from "./desktop";
import { toneColors } from "./tone";

test("useTheme defaults to darkTheme and reads a provided theme", () => {
  createRoot(() => expect(useTheme()).toBe(darkTheme));
  let seen;
  const Reader = () => {
    seen = useTheme();
    return null;
  };
  const out = createRoot(() => <ThemeProvider theme={lightTheme}><Reader /></ThemeProvider>) as unknown as () => unknown;
  out();
  expect(seen).toBe(lightTheme);
});

test("both themes define every color as 8-digit hex", () => {
  for (const theme of [darkTheme, lightTheme]) {
    for (const color of Object.values(theme.colors)) expect(color).toMatch(/^#[0-9a-f]{8}$/);
  }
});

test("both themes use a named easing every adapter supports", () => {
  for (const theme of [darkTheme, lightTheme]) expect(isEasing(theme.motion.easing)).toBe(true);
});

// WCAG contrast ratio of two #rrggbbaa colors (alpha ignored).
const luminance = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test("the fills are separate steps: background, surface, muted and secondary never share a color", () => {
  for (const theme of [darkTheme, lightTheme]) {
    const c = theme.colors;
    const fills = [c.background, c.surface, c.muted, c.secondary];
    expect(new Set(fills).size).toBe(fills.length);
    // In order: each a step further from the background than the one before.
    const distance = fills.map((f) => Math.abs(luminance(f) - luminance(c.background)));
    expect([...distance].sort((a, b) => a - b)).toEqual(distance);
  }
});

test("text reads at 4.5:1 or more on every fill it is drawn on, in both themes", () => {
  for (const theme of [darkTheme, lightTheme]) {
    const c = theme.colors;
    for (const fill of [c.background, c.surface, c.muted, c.secondary]) {
      expect(contrast(c.mutedForeground, fill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.foreground, fill)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(c.surfaceForeground, c.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.primaryForeground, c.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.secondaryForeground, c.secondary)).toBeGreaterThanOrEqual(4.5);
    for (const tone of ["success", "warning", "info"] as const) {
      const { fill, foreground } = toneColors(theme, tone);
      expect(contrast(foreground, fill), tone).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("the focus fill reads: its text at 4.5:1 or more, and it is none of the fills it replaces", () => {
  for (const theme of [darkTheme, lightTheme]) {
    const c = theme.colors;
    expect(contrast(c.focusForeground!, c.focus!)).toBeGreaterThanOrEqual(4.5);
    expect([c.background, c.surface, c.muted, c.secondary, c.primary]).not.toContain(c.focus);
  }
});

test("both themes draw the focus ring outside, against the edge, fill button-like controls, and never scale", () => {
  for (const theme of [darkTheme, lightTheme]) expect(theme.focus).toEqual({ ringWidth: 4, ring: "outer", ringOffset: 0, buttons: "fill", scale: 1 });
});

test("desktop themes provide compact 1:1 typography and spacing with no focus scale and WCAG-checked colors", () => {
  for (const theme of [desktopDarkTheme, desktopLightTheme]) {
    expect(theme.typography.md.fontSize).toBeLessThan(darkTheme.typography.md.fontSize);
    expect(theme.spacing.md).toBeLessThan(darkTheme.spacing.md);
    expect(theme.focus.scale).toBe(1);
    expect(theme.focus.ring).toBe("outer");
    expect(theme.focus.buttons).toBe("fill");
    expect(contrast(theme.colors.foreground, theme.colors.surface)).toBeGreaterThanOrEqual(4.5);
  }
});
