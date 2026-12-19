import type { Color } from "./tokens";
import { padStart } from "./compat";

/** True for an 8-digit `#rrggbbaa` string, the one form a {@link Color} takes. */
export function isColor(value: unknown): value is Color {
  return typeof value === "string" && /^#[0-9a-fA-F]{8}$/.test(value);
}

/** `"#rrggbbaa"` as the number `0xrrggbbaa`, the form WebGL renderers take. */
export function colorToNumber(color: Color): number {
  if (!isColor(color)) throw new Error(`colorToNumber: "${color}" is not an 8-digit #rrggbbaa color`);
  return parseInt(color.slice(1), 16);
}

/** `0xrrggbbaa` (or a `#rrggbbaa` string, returned as is) as a lowercase {@link Color}. */
export function numberToColor(value: number | Color): Color {
  if (typeof value === "string") return value.toLowerCase() as Color;
  return `#${padStart((value >>> 0).toString(16), 8, "0")}`;
}

/** The color's channels as `[r, g, b, a]`, each from 0 to 1, the form a GPU shader takes. */
export function colorToRgba(color: Color): [number, number, number, number] {
  const n = colorToNumber(color);
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map((c) => c / 255) as [number, number, number, number];
}

/**
 * `color` with its alpha set to `alpha` (0 to 1), e.g. a selection highlight from the ring color.
 * Takes the number form too (a build may have turned color literals into `0xrrggbbaa`) and returns
 * the form it was given.
 */
export function withAlpha<C extends Color | number>(color: C, alpha: number): C {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
  if (typeof color === "number") return ((((color >>> 8) << 8) | a) >>> 0) as C;
  return `${(color as string).slice(0, 7)}${padStart(a.toString(16), 2, "0")}` as C;
}

const channels = (v: Color | number) => (typeof v === "number" ? v >>> 0 : parseInt(v.slice(1), 16));

/**
 * Whether a fill is sheer: clear or translucent (`#rrggbbaa` with `aa` below `ff`, or the number form a
 * build may write): a control with no solid fill of its own (a nav item, a glass button over a picture).
 */
export const isSheer = (color: Color | number | undefined): boolean => color !== undefined && (channels(color) & 255) < 255;

/**
 * `color` moved `amount` (0 to 1) of the way to `toward`, channel by channel, alpha included; a
 * fully transparent `color` becomes `toward` at `amount` alpha (a tint over what is behind). Takes
 * the number form too and returns the form `color` was given.
 */
export function mixColor<C extends Color | number>(color: C, toward: Color | number, amount: number): C {
  let a = channels(color);
  const b = channels(toward);
  if (!(a & 255)) a = (b >>> 8) << 8;
  let out = 0;
  for (let s = 24; s >= 0; s -= 8) {
    const x = (a >>> s) & 255;
    out = out * 256 + Math.round(x + (((b >>> s) & 255) - x) * amount);
  }
  return (typeof color === "number" ? out : numberToColor(out)) as C;
}

/**
 * The pointer's hover tint of a fill: `color` moved `amount` (0 to 1) toward whichever of `light`
 * and `dark` is farther from it in brightness (a dark fill lightens, a light one darkens), so the
 * change shows on any fill; a transparent fill becomes `light` at `amount` alpha. Pass the theme's
 * `foreground` and `background`. Takes the number form too and returns the form `color` was given.
 */
export function hoverTint<C extends Color | number>(color: C, light: Color | number, dark: Color | number, amount: number): C {
  const c = channels(color);
  const l = channels(light);
  const d = channels(dark);
  const sum = (v: number) => (v >>> 24) + ((v >>> 16) & 255) + ((v >>> 8) & 255);
  const to = c & 255 && Math.abs(sum(c) - sum(l)) < Math.abs(sum(c) - sum(d)) ? d : l;
  const from = c & 255 ? c : to - (to & 255);
  let out = 0;
  for (let s = 24; s >= 0; s -= 8) out = out * 256 + Math.round(((from >>> s) & 255) * (1 - amount) + ((to >>> s) & 255) * amount);
  return (typeof color === "number" ? out : `#${(out + 4294967296).toString(16).slice(1)}`) as C;
}
