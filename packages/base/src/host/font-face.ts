// The font faces the app loaded, by family and weight, so a text in a weight whose face is not there
// is drawn in one that is: the nearest lighter face, else the regular one. Both adapters read it
// (adapter-solidtv names a face's family by it, adapter-viestack its canvas weight), and the app's
// start writes it after it loads a face (`weights` of `@tv-ui/app`'s starts). A renderer that has no
// face of a family's name draws nothing (@solidtv/renderer waits for it), so no adapter asks for one
// that was not loaded.
import type { FontWeight } from "@tv-ui/core";

const faces: Record<string, number[]> = {};

/** Tells the adapters that `family` has its `weight` face loaded, so text in that weight draws with it. */
export function addFontFace(family: string, weight: FontWeight): void {
  const loaded = faces[family] || (faces[family] = []);
  if (loaded.indexOf(weight) < 0) loaded.push(weight);
}

/**
 * The weight `family` draws `weight` in: `weight` when its face is loaded, else the heaviest loaded
 * face lighter than it, else 400 (the regular face, which every family has).
 */
export function fontFace(family: string, weight: FontWeight | undefined): FontWeight {
  let best = 400;
  for (const w of (weight && faces[family]) || []) if (w <= weight! && w > best) best = w;
  return best as FontWeight;
}

/**
 * The family name of `family`'s `weight` face where a renderer knows fonts by name alone
 * (@solidtv/renderer): the family itself for 400, else the family and the weight (`"Geist600"`), the
 * name @solidtv/solid gives a weight's face too.
 */
export function faceFamily(family: string, weight: FontWeight): string {
  return weight === 400 ? family : family + weight;
}
