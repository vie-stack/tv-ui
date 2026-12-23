// The kit's app font, Geist 400 (and, opted in, its 500 and 600 faces), as the starts load it: one web font (`.woff`, every Latin letter the
// font has, the Vietnamese letters included) for Canvas2D text, and an MSDF atlas for
// @solidtv/renderer's WebGL text in one of three sizes, so an app downloads only the characters its
// languages draw. Built by scripts/fonts/build-font.py; the files are in ../fonts.

/** The default font's file name, without its extension: `fonts/Geist-Regular.woff` under the app's root. */
export const APP_FONT = "Geist-Regular";

/**
 * The characters an MSDF atlas of the default font holds (@solidtv/renderer's WebGL text draws no
 * other): `"basic"` printable ASCII, the kit's punctuation and the Vietnamese keyboard's tone marks;
 * `"latin"` those and Latin-1 (é ñ ü ß ¿, the Spanish and German keyboards); `"vietnamese"` those and
 * every Vietnamese letter with every tone (ă â đ ê ô ơ ư, U+1EA0 to U+1EF9). Each is larger than the
 * one before: the Vietnamese one about three times the basic one.
 */
export type AppGlyphs = "basic" | "latin" | "vietnamese";

/**
 * The atlas the app's languages need: `"vietnamese"` when one of them is Vietnamese (`vi`, `vi-VN`),
 * `"latin"` when one is another language than English, else `"basic"`. A language the app can switch
 * to counts as well as the one it starts in: the atlas is loaded once, at the start.
 */
export function glyphsFor(languages: string | readonly string[]): AppGlyphs {
  // "en,vi-VN": each code at the start or after a comma.
  const codes = String(languages).toLowerCase();
  if (/(^|,)vi(?![a-z])/.test(codes)) return "vietnamese";
  return /(^|,)(?!en(?![a-z]))[a-z]/.test(codes) ? "latin" : "basic";
}

/**
 * The faces of the default font an app may load besides the regular one, by weight: 500 (Geist
 * Medium) and 600 (Geist SemiBold). The starts load them only when asked (`weights`), and the Vite
 * preset copies only those into the build (`fontWeights`), so an app that draws one weight carries
 * no other.
 */
export type AppWeight = 500 | 600;

/** The default font's file for `weight`, without its extension: `Geist-Regular`, `Geist-Medium`, `Geist-SemiBold`. */
export function fontFile(weight: 400 | AppWeight = 400): string {
  return weight === 400 ? APP_FONT : weight === 500 ? "Geist-Medium" : "Geist-SemiBold";
}

/** The default font's atlas files for `glyphs` in `weight`, without their extension: `Geist-Regular-vi`. */
export function atlasFile(glyphs: AppGlyphs, weight: 400 | AppWeight = 400): string {
  return fontFile(weight) + (glyphs === "basic" ? "" : glyphs === "latin" ? "-latin" : "-vi");
}
