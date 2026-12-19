import type { ThemeTokens } from "./tokens";

/**
 * The corner radius of a shape the kit draws round (a pill, a knob, a track, a thumb, a dot): the
 * radius it asks for, but never more than the theme's `radius.full`, so a theme with square corners
 * (`radius.full` 0) gets square shapes everywhere and a theme with round ones keeps them. With no
 * theme the shape keeps the radius it asks for.
 */
export function roundRadius(theme: ThemeTokens | null | undefined, radius: number): number {
  return theme ? Math.max(0, Math.min(radius, theme.radius.full)) : radius;
}
