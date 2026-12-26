// The names a theme's font family loads under. `typography.fontFamily` may be a list, as in CSS: the
// font the start loads, then what draws the letters it lacks ("Geist, sans-serif").
import { faceFamily } from "@tv-ui/base";
import type { FontWeight } from "@tv-ui/core";

/** The first family of `family`, bare: `Geist` of `"Geist, sans-serif"`. The name a web font loads under. */
export function ownFamily(family: string): string {
  return family.split(",")[0]!.trim().replace(/^["']|["']$/g, "");
}

/**
 * The names @solidtv/renderer, which finds a font by its whole name, loads `family`'s `weight` face
 * under: what Canvas2D draws with (the list, its first family with the weight: `Geist600, sans-serif`),
 * the face's own name, and the name the adapter asks for (`faceFamily`). One name for a single family.
 */
export function faceNames(family: string, weight: FontWeight): string[] {
  const drawn = weight === 400 ? family : family.replace(/["']?(?=,|$)/, `${weight}$&`);
  return [drawn, faceFamily(ownFamily(family), weight), faceFamily(family, weight)].filter((name, i, names) => names.indexOf(name) === i);
}
