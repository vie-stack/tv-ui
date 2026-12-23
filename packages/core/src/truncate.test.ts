import { describe, expect, test } from "vitest";
import { boundaries } from "./text";
import { ELLIPSIS, truncateText, wrapText } from "./truncate";

// A proportional font: narrow letters, wide capitals, a wide ellipsis, and a count of calls.
let calls = 0;
const measure = (text: string) => {
  calls++;
  let w = 0;
  for (const ch of text) w += ch === ELLIPSIS ? 18 : /[ilj.,' ]/.test(ch) ? 6 : /[A-ZMW]/.test(ch) ? 16 : /\p{M}/u.test(ch) ? 0 : 12;
  return w;
};

/** The next character a cut line left out would overflow it: the cut is as long as it can be. */
function expectTight(text: string, shown: string, width: number) {
  const last = shown.split("\n").pop()!;
  expect(last.endsWith(ELLIPSIS)).toBe(true);
  expect(measure(last)).toBeLessThanOrEqual(width);
  expect(last).not.toMatch(/\s…$/);
  const head = last.slice(0, -1);
  const start = text.indexOf(head) + head.length;
  const rest = text.slice(start);
  const next = rest.slice(0, boundaries(rest)[1]);
  // A space alone would be trimmed: the next character that shows is what must not fit.
  const more = next.trim() === "" ? next + rest.slice(next.length, next.length + boundaries(rest.slice(next.length))[1]) : next;
  expect(measure((head + more).trimEnd() + ELLIPSIS)).toBeGreaterThan(width);
}

describe("truncateText", () => {
  test("text that fits comes back unchanged", () => {
    expect(truncateText("Short", 200, 1, measure)).toBe("Short");
    expect(truncateText("two words here", 130, 2, measure)).toBe("two words here");
  });

  test("a word wider than a line is cut between characters, also when the whole text fits in maxLines", () => {
    // "CoComelon:" is 104 wide, the line 90: the renderer wraps only at spaces, so the break must be in the text.
    const shown = truncateText("CoComelon: The Movie", 90, 3, measure);
    const lines = shown.split("\n");
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.length).toBeLessThanOrEqual(3);
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(90);
    expect(lines.join("").replace(/ /g, "")).toBe("CoComelon:TheMovie");
    // Words that each fit keep the text as it was, for the renderer to wrap.
    expect(truncateText("The Movie of the year", 90, 3, measure)).toBe("The Movie of the year");
  });

  test("one line: every character that fits, not only whole words", () => {
    const text = "A Charlie Brown Christmas";
    const shown = truncateText(text, 230, 1, measure);
    expect(shown).toMatch(/^A Charlie Brown Ch/);
    expectTight(text, shown, 230);
  });

  test("no space is left before the ellipsis", () => {
    // "A Charlie Brown " fits and "C" does not: the space is dropped.
    const width = measure("A Charlie Brown") + 18 + 6;
    const shown = truncateText("A Charlie Brown Christmas", width, 1, measure);
    expect(shown).toBe("A Charlie Brown…");
  });

  test("many lines: whole words on each, the last one cut between characters", () => {
    const text = "Holiday Ever After: A Disney World Wish Come True and more";
    const shown = truncateText(text, 200, 2, measure);
    const lines = shown.split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]!.endsWith(ELLIPSIS)).toBe(false);
    expect(text.startsWith(lines[0]!)).toBe(true);
    expect(measure(lines[0]!)).toBeLessThanOrEqual(200);
    // The first line ends at a word: the next word would not fit on it.
    const next = text.slice(lines[0]!.length + 1).split(" ")[0]!;
    expect(measure(lines[0] + " " + next)).toBeGreaterThan(200);
    expectTight(text, shown, 200);
  });

  test("a paragraph break after the last line allowed ends it with the ellipsis", () => {
    expect(truncateText("First\nSecond", 300, 1, measure)).toBe("First…");
    expect(truncateText("First\n  ", 300, 1, measure)).toBe("First\n  ");
  });

  test("a word wider than the line is cut between characters on the lines before the last", () => {
    const shown = truncateText("Supercalifragilistic expialidocious", 100, 3, measure);
    const lines = shown.split("\n");
    expect(lines.length).toBeLessThanOrEqual(3);
    for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(100);
  });

  test("Vietnamese: an accent stays on its letter, precomposed or combining", () => {
    for (const text of ["Những người khốn khổ ở Hà Nội", "Những người khốn khổ ở Hà Nội".normalize("NFD")]) {
      const shown = truncateText(text, 220, 1, measure);
      expectTight(text, shown, 220);
      const head = shown.slice(0, -1);
      // The cut is a character boundary of the text.
      expect(boundaries(text)).toContain(head.length);
    }
  });

  test("an emoji is never split", () => {
    const text = "Family 👨‍👩‍👧 night 🇻🇳 forever";
    for (let width = 40; width < 300; width += 7) {
      const shown = truncateText(text, width, 1, measure);
      if (shown === text) continue;
      expect(boundaries(text)).toContain(shown.slice(0, -1).length);
    }
  });

  test("nothing fits beside the ellipsis: the ellipsis alone", () => {
    expect(truncateText("Wide", 20, 1, measure)).toBe(ELLIPSIS);
  });

  test("a title costs a handful of measurements", () => {
    calls = 0;
    truncateText("A Charlie Brown Christmas: the special edition of a classic", 230, 1, measure);
    expect(calls).toBeLessThanOrEqual(8);
  });

  test("no width or no line limit: unchanged", () => {
    expect(truncateText("A Charlie Brown Christmas", 0, 1, measure)).toBe("A Charlie Brown Christmas");
    expect(truncateText("A Charlie Brown Christmas", 100, 0, measure)).toBe("A Charlie Brown Christmas");
  });
});

describe("wrapText", () => {
  // One unit per character.
  const measure = (s: string) => [...s].length;
  test("text that fits is one line; longer text wraps at spaces, each line's spaces dropped", () => {
    expect(wrapText("Do you want", 20, measure)).toEqual(["Do you want"]);
    expect(wrapText("Do you want to exit the app?", 12, measure)).toEqual(["Do you want", "to exit the", "app?"]);
  });
  test("a word wider than the line is cut between characters; a new line starts a line", () => {
    expect(wrapText("Supercalifragilistic", 8, measure)).toEqual(["Supercal", "ifragili", "stic"]);
    expect(wrapText("One\nTwo", 20, measure)).toEqual(["One", "Two"]);
  });
});
