import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { keyLabel, type KeyboardLayout } from "@tv-ui/core";
import { compactAccentsLayout, compactVietnameseLayouts, germanLayout, spanishLayout, vietnameseLayout } from "@tv-ui/core/keyboard-layouts";
import { atlasFile, glyphsFor } from "./font";

interface AtlasChar {
  id: number;
  width: number;
  xadvance: number;
  xoffset: number;
  yoffset: number;
}

const atlas = (path: string): AtlasChar[] => JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8")).chars;
const APP = ["../fonts/Geist-Regular.json", "../fonts/Geist-Regular-latin.json", "../fonts/Geist-Regular-vi.json"];
const PREVIEWS = "../../../website/public/fonts/Geist-Regular-vi.json";
const MARKS = [0x300, 0x301, 0x303, 0x309, 0x323];
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const ASCII = range(0x20, 0x7e);
const LATIN1 = range(0xa1, 0xff).filter((c) => c !== 0xad);
const VIETNAMESE = [0x102, 0x103, 0x110, 0x111, 0x128, 0x129, 0x168, 0x169, 0x1a0, 0x1a1, 0x1af, 0x1b0, ...range(0x1ea0, 0x1ef9), 0xc2, 0xe2, 0xca, 0xea, 0xd4, 0xf4];
// What a layout's keys show and type, with Shift too.
const shown = (layouts: readonly KeyboardLayout[]) =>
  layouts.flatMap((layout) => layout.rows.flat().flatMap((k) => [keyLabel(k), keyLabel(k, true)]).flatMap((s) => Array.from(s).map((c) => c.codePointAt(0)!)));
const missing = (chars: AtlasChar[], codes: number[]) => codes.filter((c) => !chars.some((g) => g.id === c)).map((c) => c.toString(16));

test("the app's and the previews' MSDF atlases hold the dotted circle and the five tone marks the tone keys show, each mark placed over the circle", () => {
  const tones = [vietnameseLayout, compactAccentsLayout].flatMap((layout) => layout.rows.flat().filter((k) => k.action.type === "mark" && k.action.tone));
  const labels = new Set(tones.flatMap((k) => Array.from(keyLabel(k)).map((c) => c.codePointAt(0)!)));
  expect([...labels].sort((a, b) => a - b)).toEqual([...MARKS, 0x25cc]);
  for (const path of [...APP, PREVIEWS]) {
    const chars = atlas(path);
    const of = (id: number) => chars.find((c) => c.id === id)!;
    const circle = of(0x25cc);
    for (const id of MARKS) {
      const mark = of(id);
      expect(mark.xadvance).toBe(0);
      // Back over the circle drawn before it, its middle near the circle's (a grave leans left and an
      // acute right, as the font draws them over a letter).
      const middle = circle.xadvance + mark.xoffset + mark.width / 2;
      expect(Math.abs(middle - (circle.xoffset + circle.width / 2))).toBeLessThan(circle.width / 8);
    }
    // The dot goes below the circle, the others above it.
    expect(of(0x323).yoffset).toBeGreaterThan(circle.yoffset);
    for (const id of [0x300, 0x301, 0x303, 0x309]) expect(of(id).yoffset).toBeLessThan(circle.yoffset);
  }
});

test("each atlas holds its characters: ASCII; Latin-1 and the Spanish and German keyboards; every Vietnamese letter and the Vietnamese keyboards", () => {
  const [basic, latin, vi] = APP.map(atlas);
  expect(missing(basic, ASCII)).toEqual([]);
  expect(missing(latin, [...ASCII, ...LATIN1, ...shown([spanishLayout, germanLayout])])).toEqual([]);
  for (const chars of [vi, atlas(PREVIEWS)]) {
    expect(missing(chars, [...ASCII, ...LATIN1, ...VIETNAMESE, ...shown([vietnameseLayout, compactAccentsLayout, ...compactVietnameseLayouts])])).toEqual([]);
  }
  // The basic atlas holds no Vietnamese letter: an app without Vietnamese does not download them.
  expect(missing(basic, VIETNAMESE)).toHaveLength(VIETNAMESE.length);
});

test("the app's languages pick the atlas: Vietnamese among them the Vietnamese pack, another than English Latin-1", () => {
  expect(glyphsFor("")).toBe("basic");
  expect(glyphsFor("en-US")).toBe("basic");
  expect(glyphsFor(["en", "vi"])).toBe("vietnamese");
  expect(glyphsFor("vi-VN")).toBe("vietnamese");
  expect(glyphsFor(["en", "es"])).toBe("latin");
  expect(atlasFile("basic")).toBe("Geist-Regular");
  expect(atlasFile("latin")).toBe("Geist-Regular-latin");
  expect(atlasFile("vietnamese")).toBe("Geist-Regular-vi");
});
