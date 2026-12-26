import { describe, expect, test } from "vitest";
import { faceNames, ownFamily } from "./family";

describe("a theme's font family", () => {
  test("one family is the font's name, in every weight", () => {
    expect(ownFamily("Geist")).toBe("Geist");
    expect(ownFamily('"My Font"')).toBe("My Font");
    expect(faceNames("Geist", 400)).toEqual(["Geist"]);
    expect(faceNames("Geist", 600)).toEqual(["Geist600"]);
  });

  test("with a fallback the font loads under the first family, and the whole list still finds it", () => {
    expect(ownFamily("Geist, sans-serif")).toBe("Geist");
    expect(ownFamily('"My Font", serif')).toBe("My Font");
    expect(faceNames("Geist, sans-serif", 400)).toEqual(["Geist, sans-serif", "Geist"]);
    // Canvas2D draws with the first name; the adapter asks for the last.
    expect(faceNames("Geist, sans-serif", 600)).toEqual(["Geist600, sans-serif", "Geist600", "Geist, sans-serif600"]);
    expect(faceNames('"My Font", serif', 600)[0]).toBe('"My Font600", serif');
  });
});
