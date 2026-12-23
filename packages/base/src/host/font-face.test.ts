import { expect, test } from "vitest";
import { addFontFace, faceFamily, fontFace } from "./font-face";

test("a weight draws in its loaded face, else the nearest lighter one, else regular", () => {
  const family = "FaceTest";
  expect(fontFace(family, 600)).toBe(400);
  expect(fontFace(family, undefined)).toBe(400);
  addFontFace(family, 500);
  addFontFace(family, 600);
  addFontFace(family, 600);
  expect(fontFace(family, 700)).toBe(600);
  expect(fontFace(family, 600)).toBe(600);
  expect(fontFace(family, 500)).toBe(500);
  expect(fontFace(family, 400)).toBe(400);
  // Another family's faces are its own.
  expect(fontFace("Other", 600)).toBe(400);
});

test("a face of another weight is known by the family's name and its weight", () => {
  expect(faceFamily("Geist", 400)).toBe("Geist");
  expect(faceFamily("Geist", 600)).toBe("Geist600");
});
