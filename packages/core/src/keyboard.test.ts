import { describe, expect, test } from "vitest";
import { arrowUpFromLine, deleteLeft, space } from "./icons";
import {
  actionKey,
  applyMark,
  backspaceRange,
  caret,
  chars,
  defaultKeyboardLayouts,
  findLayout,
  firstKey,
  keyboardEdit,
  keyboardGeometry,
  keyboardMove,
  keyboardNearest,
  keyboardWidth,
  keyCenter,
  keyLabel,
  keySpokenLabel,
  nextShiftState,
  qwertyLayout,
  symbolsLayout,
  symbolsMoreLayout,
  vietnameseToneIndex,
  type KeyboardKey,
  type KeyboardLayout,
  type TextEditState,
} from "./index";
import {
  alphabetLayout,
  alphanumericGridLayout,
  emailLayout,
  germanLayout,
  numericLayout,
  phoneLayout,
  pinLayout,
  searchLayout,
  spanishLayout,
  urlLayout,
  vietnameseLayout,
  compactLayouts,
  compactVietnameseLayouts,
  compactAccentsLayout,
} from "./keyboard-layouts";

const m = { keyWidth: 100, keyHeight: 80, gap: 10 };
const at = (text: string, index = text.length): TextEditState => ({ value: text, selection: caret(index) });
const label = (layout: KeyboardLayout, p: { row: number; index: number } | null) => (p ? keyLabel(layout.rows[p.row]![p.index]!) : null);

// A layout made to test the geometry: rows of different lengths and keys of different widths.
//   row 0: a b c d e f            (6 keys, 650 px)
//   row 1:   g h i j              (4 keys, centered)
//   row 2: [shift 1.5] k [del 2]  (keys of 1.5, 1 and 2 units)
//   row 3: [ space 4 ] x          (a 4-unit space bar and one key)
const uneven: KeyboardLayout = {
  id: "uneven",
  name: "Uneven",
  rows: [
    chars("abcdef"),
    chars("ghij"),
    [actionKey({ type: "shift" }, 1.5), ...chars("k"), actionKey({ type: "backspace" }, 2)],
    [actionKey({ type: "space" }, 4), ...chars("x")],
  ],
};

describe("geometry", () => {
  test("a key n units wide covers n keys and the gaps between them", () => {
    const g = keyboardGeometry(uneven, m);
    expect(g.width).toBe(6 * 100 + 5 * 10);
    expect(g.rows[2]!.map((r) => r.width)).toEqual([155, 100, 210]);
    expect(g.rows[3]![0]!.width).toBe(430);
    expect(g.height).toBe(4 * 80 + 3 * 10);
  });

  test("shorter rows are centered in the widest", () => {
    const g = keyboardGeometry(uneven, m);
    expect(g.rows[0]![0]!.x).toBe(0);
    // 4 keys are 430 px wide: (650 - 430) / 2.
    expect(g.rows[1]![0]!.x).toBe(110);
    expect(g.rows[1]![1]!.y).toBe(90);
  });

  test("a shared width keeps every layout of a keyboard on the same grid", () => {
    const width = keyboardWidth(defaultKeyboardLayouts, m);
    const a = keyboardGeometry(qwertyLayout, m, width);
    const b = keyboardGeometry(symbolsLayout, m, width);
    expect(a.width).toBe(b.width);
    expect(a.rows[4]![0]!.x).toBe(b.rows[4]![0]!.x);
  });
});

describe("Up and Down go to the key under the center, then the nearest center", () => {
  const g = keyboardGeometry(uneven, m);

  test("into a shorter, centered row", () => {
    // a's center is 50; g's is 160, h's 270: g is nearest.
    expect(label(uneven, keyboardMove(g, { row: 0, index: 0 }, "down"))).toBe("g");
    // f's center is 600; j's is 490.
    expect(label(uneven, keyboardMove(g, { row: 0, index: 5 }, "down"))).toBe("j");
    // d's center is 380, i's 380.
    expect(label(uneven, keyboardMove(g, { row: 0, index: 3 }, "down"))).toBe("i");
  });

  test("out of a shorter row into a longer one", () => {
    // g's center is 160: b (160) is right above it.
    expect(label(uneven, keyboardMove(g, { row: 1, index: 0 }, "up"))).toBe("b");
    expect(label(uneven, keyboardMove(g, { row: 1, index: 3 }, "up"))).toBe("e");
  });

  test("keys of different widths line up by their centers", () => {
    // Row 2 starts at (650 - 485) / 2 = 83: shift 83–238 (center 160), k 248–348 (298), del 358–568 (463).
    expect(label(uneven, keyboardMove(g, { row: 1, index: 0 }, "down"))).toBe("Shift");
    expect(label(uneven, keyboardMove(g, { row: 1, index: 1 }, "down"))).toBe("k");
    // i's center is 380, over Delete (358–568), though k's center (298) is nearer: the key under
    // the line wins.
    expect(label(uneven, keyboardMove(g, { row: 1, index: 2 }, "down"))).toBe("Delete");
    expect(label(uneven, keyboardMove(g, { row: 1, index: 3 }, "down"))).toBe("Delete");
    // Delete's center (463) is over j (440–540).
    expect(label(uneven, keyboardMove(g, { row: 2, index: 2 }, "up"))).toBe("j");
  });

  test("a wide key goes to the key nearest its own center, with no column remembered", () => {
    // Row 3 starts at (650 - 540) / 2 = 55: space 55–485 (center 270), x 495–595.
    // Up from space: its center (270) is over k (248–348).
    expect(label(uneven, keyboardMove(g, { row: 3, index: 0 }, "up"))).toBe("k");
    // Coming down from Delete (center 463, over the space bar), then going back up, still lands
    // on k: where focus came from is not remembered.
    const space = keyboardMove(g, { row: 2, index: 2 }, "down");
    expect(label(uneven, space)).toBe("Space");
    expect(label(uneven, keyboardMove(g, space!, "up"))).toBe("k");
    const fromShift = keyboardMove(g, { row: 2, index: 0 }, "down");
    expect(label(uneven, fromShift)).toBe("Space");
    expect(label(uneven, keyboardMove(g, fromShift!, "up"))).toBe("k");
  });

  test("the same move from the same key always gives the same key", () => {
    const a = keyboardMove(g, { row: 3, index: 0 }, "up");
    keyboardMove(g, { row: 2, index: 2 }, "up");
    expect(keyboardMove(g, { row: 3, index: 0 }, "up")).toEqual(a);
  });

  test("past the top or bottom row, focus leaves the keyboard", () => {
    expect(keyboardMove(g, { row: 0, index: 2 }, "up")).toBeNull();
    expect(keyboardMove(g, { row: 3, index: 1 }, "down")).toBeNull();
  });

  test("a center on the line between two keys: the one overlapping more, then the right one", () => {
    // c (55–155, center 105) is on the line between a (0–100) and b (110–210), overlapping each by 45.
    const tie: KeyboardLayout = { id: "t", name: "t", rows: [chars("ab"), chars("c")] };
    expect(label(tie, keyboardMove(keyboardGeometry(tie, m), { row: 1, index: 0 }, "up"))).toBe("b");
    // A 2-wide key (0–210, center 105) over a 1.5 and a 1 (0–155, 165–265): the line between them is
    // at 160, so the key under 105 is the 1.5-wide one.
    const wide: KeyboardLayout = { id: "w", name: "w", rows: [[actionKey({ type: "shift" }, 1.5), ...chars("q")], [actionKey({ type: "space" }, 2)]] };
    expect(label(wide, keyboardMove(keyboardGeometry(wide, m), { row: 1, index: 0 }, "up"))).toBe("Shift");
    // Space (0–210) over a 1 and a 1.5 key (0–100, 110–265), its center on the line between them.
    const lopsided: KeyboardLayout = { id: "l", name: "l", rows: [[...chars("a"), actionKey({ type: "shift" }, 1.5)], [actionKey({ type: "space" }, 2)]] };
    // Space is 0–210 here, over a by 100 and over Shift (110–265) by 100: equal, so the right one.
    expect(label(lopsided, keyboardMove(keyboardGeometry(lopsided, m), { row: 1, index: 0 }, "up"))).toBe("Shift");
  });

  test("with no key under the center (a shorter row), the nearest center; a tie by overlap", () => {
    // x alone is centered under a b c d (0–430): it is 165–265.
    const short: KeyboardLayout = { id: "s", name: "s", rows: [chars("abcd"), chars("x")] };
    const sg = keyboardGeometry(short, m);
    // No key is under a (center 50) or d (center 380): x is the nearest center.
    expect(label(short, keyboardMove(sg, { row: 0, index: 0 }, "down"))).toBe("x");
    expect(label(short, keyboardMove(sg, { row: 0, index: 3 }, "down"))).toBe("x");
  });

  test("a row of spacers only is passed over", () => {
    const gap: KeyboardLayout = { id: "g", name: "g", rows: [chars("ab"), [actionKey({ type: "spacer" }, 2)], chars("cd")] };
    const gg = keyboardGeometry(gap, m);
    expect(keyboardMove(gg, { row: 0, index: 1 }, "down")).toEqual({ row: 2, index: 1 });
  });

  test("on the real QWERTY layout, from the wide space bar and Delete", () => {
    const q = keyboardGeometry(qwertyLayout, m);
    // Bottom row: ?123, <, Space (4), >, Clear, Done. Up from Space goes to a letter over its middle.
    const space = qwertyLayout.rows[4]!.findIndex((k) => k.action.type === "space");
    expect(["c", "v", "b"]).toContain(label(qwertyLayout, keyboardMove(q, { row: 4, index: space }, "up")));
    // Down from Delete (the right of row 3) goes to the key under it, not to the left.
    const del = qwertyLayout.rows[3]!.findIndex((k) => k.action.type === "backspace");
    const below = keyboardMove(q, { row: 3, index: del }, "down")!;
    expect(below.index).toBeGreaterThan(space);
  });
});

describe("Left and Right stay in the row", () => {
  const g = keyboardGeometry(uneven, m);

  test("they move one key and stop at the ends", () => {
    expect(keyboardMove(g, { row: 2, index: 0 }, "right")).toEqual({ row: 2, index: 1 });
    expect(keyboardMove(g, { row: 2, index: 0 }, "left")).toBeNull();
    expect(keyboardMove(g, { row: 2, index: 2 }, "right")).toBeNull();
  });

  test("with wrap, they go on from the other end", () => {
    expect(keyboardMove(g, { row: 2, index: 0 }, "left", { wrap: true })).toEqual({ row: 2, index: 2 });
    expect(keyboardMove(g, { row: 2, index: 2 }, "right", { wrap: true })).toEqual({ row: 2, index: 0 });
  });

  test("spacers are passed over", () => {
    const sp: KeyboardLayout = { id: "s", name: "s", rows: [[...chars("a"), actionKey({ type: "spacer" }), ...chars("b")]] };
    const sg = keyboardGeometry(sp, m);
    expect(keyboardMove(sg, { row: 0, index: 0 }, "right")).toEqual({ row: 0, index: 2 });
    expect(firstKey(keyboardGeometry({ id: "x", name: "x", rows: [[actionKey({ type: "spacer" })], chars("z")] }, m))).toEqual({ row: 1, index: 0 });
  });
});

describe("a layout switch keeps focus where it was", () => {
  const width = keyboardWidth(defaultKeyboardLayouts, m);
  const letters = keyboardGeometry(qwertyLayout, m, width);
  const symbols = keyboardGeometry(symbolsLayout, m, width);

  test("?123 becomes ABC, in the same place", () => {
    const from = { row: 4, index: 0 };
    const to = keyboardNearest(symbols, keyCenter(letters, from)!, qwertyLayout.rows[4]![0]!.action)!;
    expect(label(symbolsLayout, to)).toBe("ABC");
    // And back.
    expect(label(qwertyLayout, keyboardNearest(letters, keyCenter(symbols, to)!))).toBe("?123");
  });

  test("a letter becomes the symbol in its place", () => {
    const g = { row: 1, index: 4 }; // t
    expect(label(symbolsLayout, keyboardNearest(symbols, keyCenter(letters, g)!))).toBe("&");
  });

  test("the key under the old key's center wins, even when another center is as near", () => {
    // Space (4 wide) is under the center of the old key; a 1-wide key's center is just as far.
    const from: KeyboardLayout = { id: "f", name: "f", rows: [chars("abcdef")] };
    const to: KeyboardLayout = { id: "t", name: "t", rows: [[...chars("xy"), actionKey({ type: "space" }, 4)]] };
    const fg = keyboardGeometry(from, m);
    const tg = keyboardGeometry(to, m);
    // d is 330–430 (center 380); x 0–100, y 110–210, Space 220–650 (center 435).
    expect(label(to, keyboardNearest(tg, keyCenter(fg, { row: 0, index: 3 })!))).toBe("Space");
    // c (220–320, center 270): Space is under it, though y's center (160) and Space's (435) are not.
    expect(label(to, keyboardNearest(tg, keyCenter(fg, { row: 0, index: 2 })!))).toBe("Space");
  });

  test("into a layout with fewer rows, the nearest key wins", () => {
    const pad = keyboardGeometry(numericLayout, m, width);
    const p = keyboardNearest(pad, keyCenter(letters, { row: 0, index: 9 })!);
    expect(label(numericLayout, p)).toBe("3");
  });

  test("on a tie, the key with the same action stays", () => {
    const one: KeyboardLayout = { id: "1", name: "1", rows: [[...chars("a"), actionKey({ type: "backspace" })]] };
    const other: KeyboardLayout = { id: "2", name: "2", rows: [[actionKey({ type: "backspace" }, 2)]] };
    const a = keyboardGeometry(one, m);
    const b = keyboardGeometry(other, m);
    expect(keyboardNearest(b, keyCenter(a, { row: 0, index: 1 })!, one.rows[0]![1]!.action)).toEqual({ row: 0, index: 0 });
    const twins: KeyboardLayout = { id: "3", name: "3", rows: [[...chars("z"), actionKey({ type: "backspace" })]] };
    // On the line between z and Delete: Delete wins for Delete; with no action to keep, the right one.
    const middle = { x: 105, y: 40 };
    expect(keyboardNearest(keyboardGeometry(twins, m), middle, { type: "backspace" })).toEqual({ row: 0, index: 1 });
    expect(keyboardNearest(keyboardGeometry(twins, m), middle)).toEqual({ row: 0, index: 1 });
    // With the old key's width, the one it overlaps more: a 1.5-wide key at 0–155 (center 77.5).
    expect(keyboardNearest(keyboardGeometry(twins, m), { x: 77.5, y: 40, width: 155 })).toEqual({ row: 0, index: 0 });
  });

  test("findLayout falls back to the first layout", () => {
    expect(findLayout(defaultKeyboardLayouts, "123")).toBe(symbolsLayout);
    expect(findLayout([emailLayout, symbolsLayout], "abc")).toBe(emailLayout);
  });
});

describe("shift and caps lock", () => {
  const off = { shift: false, caps: false };

  test("shift types one capital", () => {
    const on = nextShiftState(off, { type: "shift" });
    expect(on).toEqual({ shift: true, caps: false });
    expect(nextShiftState(on, { type: "char", text: "a" })).toEqual(off);
    expect(nextShiftState(on, { type: "shift" })).toEqual(off);
  });

  test("caps lock stays on until pressed again; shift turns it off", () => {
    const caps = nextShiftState(off, { type: "caps" });
    expect(nextShiftState(caps, { type: "char", text: "a" })).toEqual(caps);
    expect(nextShiftState(caps, { type: "caps" })).toEqual(off);
    expect(nextShiftState(caps, { type: "shift" })).toEqual(off);
  });
});

describe("what a key does to the text", () => {
  test("characters, shifted characters and runs of text go in at the caret", () => {
    expect(keyboardEdit(at("ac", 1), { type: "char", text: "b" })).toEqual(at("abc", 2));
    expect(keyboardEdit(at(""), { type: "char", text: "a" }, true)).toEqual(at("A"));
    expect(keyboardEdit(at(""), { type: "char", text: "1", shifted: "!" }, true)).toEqual(at("!"));
    expect(keyboardEdit(at(""), { type: "char", text: "i" }, true, { locale: "tr" })).toEqual(at("İ"));
    expect(keyboardEdit(at(""), { type: "char", text: "ß" }, true, { locale: "de" })).toEqual(at("ß"));
    expect(keyboardEdit(at("ada"), { type: "text", text: "@gmail.com" })).toEqual(at("ada@gmail.com"));
    expect(keyboardEdit(at("a"), { type: "space" })).toEqual(at("a "));
  });

  test("backspace, clear, and the caret keys", () => {
    expect(keyboardEdit(at("abc", 2), { type: "backspace" })).toEqual(at("ac", 1));
    expect(keyboardEdit(at("abc", 0), { type: "backspace" })).toEqual(at("abc", 0));
    expect(keyboardEdit(at("abc", 1), { type: "clear" })).toEqual(at(""));
    expect(keyboardEdit(at("abc", 1), { type: "left" })).toEqual(at("abc", 0));
    expect(keyboardEdit(at("abc", 3), { type: "right" })).toEqual(at("abc", 3));
    expect(keyboardEdit(at("a😀", 3), { type: "backspace" })).toEqual(at("a", 1));
    expect(backspaceRange(at("a😀"))).toEqual([1, 3]);
    expect(backspaceRange({ value: "abc", selection: { anchor: 0, focus: 2 } })).toEqual([0, 2]);
  });

  test("keys that do not edit return null", () => {
    for (const type of ["enter", "shift", "caps", "spacer"] as const) expect(keyboardEdit(at("a"), { type })).toBeNull();
    expect(keyboardEdit(at("a"), { type: "layout", layout: "123" })).toBeNull();
  });
});

describe("accents", () => {
  test("a plain mark goes on the letter before the caret, and comes off again", () => {
    expect(applyMark(at("n"), "\u0303")).toEqual(at("ñ"));
    expect(applyMark(at("cafe"), "\u0301")).toEqual(at("café"));
    expect(applyMark(at("café"), "\u0301")).toEqual(at("cafe"));
    expect(applyMark(at("pinguino", 5), "\u0308")).toEqual(at("pingüino", 5));
    expect(applyMark(at("a "), "\u0301")).toEqual(at("a "));
    expect(applyMark(at(""), "\u0301")).toEqual(at(""));
  });

  const tone = (word: string, mark: string) => applyMark(at(word), mark, true).value;
  const SAC = "\u0301";
  const HUYEN = "\u0300";
  const HOI = "\u0309";
  const NGA = "\u0303";
  const NANG = "\u0323";

  test("a Vietnamese tone goes on the vowel the spelling picks", () => {
    expect(tone("ma", SAC)).toBe("má");
    expect(tone("hoa", SAC)).toBe("hóa");
    expect(tone("mua", HUYEN)).toBe("mùa");
    expect(tone("toan", SAC)).toBe("toán");
    expect(tone("muôn", SAC)).toBe("muốn");
    expect(tone("tiên", SAC)).toBe("tiến");
    expect(tone("ngươi", HUYEN)).toBe("người");
    expect(tone("khuyu", HOI)).toBe("khuỷu");
    expect(tone("qua", SAC)).toBe("quá");
    expect(tone("gia", HUYEN)).toBe("già");
    expect(tone("gi", SAC)).toBe("gí");
    expect(tone("viêt", NANG)).toBe("việt");
    expect(tone("Ngư", NGA)).toBe("Ngữ");
    expect(tone("trăng", NGA)).toBe("trẵng");
  });

  test("it replaces the word's tone, and the same tone takes it off", () => {
    expect(tone("hóa", HUYEN)).toBe("hòa");
    expect(tone("hóa", SAC)).toBe("hoa");
    expect(tone("việt", NANG)).toBe("viêt");
  });

  test("only the word before the caret changes; a word with no vowel stays", () => {
    expect(applyMark(at("xin chao", 3), "\u0300", true)).toEqual(at("xìn chao", 3));
    expect(applyMark(at("xin chao"), "\u0300", true)).toEqual(at("xin chào"));
    expect(tone("đ", SAC)).toBe("đ");
    expect(vietnameseToneIndex([..."str"])).toBe(-1);
  });

  test("a masked field takes no marks", () => {
    expect(keyboardEdit(at("a"), { type: "mark", mark: SAC }, false, { masked: true })).toEqual(at("a"));
  });
});

describe("labels", () => {
  test("what a key shows and says", () => {
    const q = qwertyLayout.rows[1]![0]!;
    expect(keyLabel(q)).toBe("q");
    expect(keyLabel(q, true)).toBe("Q");
    expect(keySpokenLabel(q, { shift: true, caps: false })).toBe("Q");
    expect(keySpokenLabel(actionKey({ type: "space" }, 4))).toBe("Space");
    expect(keySpokenLabel(actionKey({ type: "backspace" }))).toBe("Delete");
    expect(keySpokenLabel(actionKey({ type: "shift" }), { shift: true, caps: false })).toBe("Shift, on");
    expect(keySpokenLabel(actionKey({ type: "caps" }))).toBe("Caps lock, off");
    expect(keySpokenLabel(qwertyLayout.rows[4]![0]!)).toBe("Numbers and symbols");
    expect(keyLabel(actionKey({ type: "left" }))).toBe("<");
    expect(keySpokenLabel(actionKey({ type: "left" }))).toBe("Move left");
  });
});

describe("every layout", () => {
  const all = [
    ...defaultKeyboardLayouts,
    alphabetLayout,
    numericLayout,
    pinLayout,
    phoneLayout,
    emailLayout,
    urlLayout,
    searchLayout,
    vietnameseLayout,
    spanishLayout,
    germanLayout,
  ];

  test.each(all.map((l) => [l.name, l] as const))("%s has keys and a way to finish", (_, layout) => {
    expect(layout.rows.length).toBeGreaterThan(0);
    const keys = layout.rows.flat();
    for (const row of layout.rows) expect(row.length).toBeGreaterThan(0);
    for (const key of keys) {
      expect(key.width ?? 1).toBeGreaterThan(0);
      expect(keySpokenLabel(key)).not.toBe("");
    }
    expect(keys.some((k) => k.action.type === "backspace")).toBe(true);
    expect(keys.some((k) => k.action.type === "enter")).toBe(true);
  });

  test("the letter layouts switch to the default number page and back", () => {
    for (const layout of [qwertyLayout, alphabetLayout, emailLayout, urlLayout, vietnameseLayout, spanishLayout, germanLayout]) {
      expect(layout.rows.flat().some((k) => k.action.type === "layout" && k.action.layout === "123")).toBe(true);
    }
    expect(symbolsLayout.rows.flat().some((k) => k.action.type === "layout" && k.action.layout === "abc")).toBe(true);
  });

  test("the Vietnamese layout has its letters and five tones", () => {
    const typed = vietnameseLayout.rows.flat().flatMap((k) => (k.action.type === "char" ? [k.action.text] : []));
    for (const ch of "ăâđêôơư") expect(typed).toContain(ch);
    expect(vietnameseLayout.rows.flat().filter((k) => k.action.type === "mark" && k.action.tone)).toHaveLength(5);
  });

  test("the tone keys of both Vietnamese layouts show the tone's mark on a dotted circle and say the tone's name", () => {
    for (const layout of [vietnameseLayout, compactAccentsLayout]) {
      const tones = layout.rows.flat().filter((k) => k.action.type === "mark" && k.action.tone);
      expect(tones.map((k) => (k.action.type === "mark" ? k.action.mark : ""))).toEqual(["\u0301", "\u0300", "\u0309", "\u0303", "\u0323"]);
      expect(tones.map((k) => keyLabel(k))).toEqual(["\u25cc\u0301", "\u25cc\u0300", "\u25cc\u0309", "\u25cc\u0303", "\u25cc\u0323"]);
      expect(tones.map((k) => keySpokenLabel(k, undefined, layout.locale))).toEqual(["Sắc tone", "Huyền tone", "Hỏi tone", "Ngã tone", "Nặng tone"]);
    }
  });
});

describe("the alphanumeric grid", () => {
  const grid = alphanumericGridLayout;
  const width = keyboardWidth([grid, symbolsLayout, symbolsMoreLayout], m);
  const g = keyboardGeometry(grid, m, width);
  const symbols = keyboardGeometry(symbolsLayout, m, width);
  const move = (from: { row: number; index: number }, dir: "up" | "down" | "left" | "right") => label(grid, keyboardMove(g, from, dir));

  test("12 equal columns in four rows, the last row of keys 2, 1, 1, 1, 3, 2 and 2 wide", () => {
    expect(grid.rows.map((r) => r.length)).toEqual([12, 12, 12, 7]);
    expect(grid.rows.slice(0, 3).map((r) => r.map((k) => keyLabel(k)).join(""))).toEqual(["abcdefghijkl", "mnopqrstuvwx", "yz0123456789"]);
    expect(grid.rows[3]!.map((k) => k.width ?? 1)).toEqual([2, 1, 1, 1, 3, 2, 2]);
    // Every row spans the grid: no row is centered in from the edges.
    for (const row of g.rows) {
      expect(row[0]!.x).toBe(0);
      expect(row.at(-1)!.x + row.at(-1)!.width).toBe(1310);
    }
    expect(g.width).toBe(width);
  });

  test("Shift, Space and Delete show icons; their names stay", () => {
    const keys = grid.rows[3]!;
    expect(keys.map((k) => k.icon)).toEqual([undefined, arrowUpFromLine, undefined, undefined, space, undefined, deleteLeft]);
    expect(keys.map((k) => keySpokenLabel(k))).toEqual(["Symbols", "Shift, off", "@", ".", "Space", "Clear", "Delete"]);
    expect(keyLabel(keys[0]!)).toBe("#$%");
  });

  // Keys are 100 wide with 10 between, so column c spans 110c to 110c + 100 (center 110c + 50).
  // Row 3: y z 0 1 2 3 4 5 6 7 8 9 in columns 0 to 11.
  // Bottom row: #$% 0–210, Shift 220–320, @ 330–430, . 440–540, Space 550–870, Clear 880–1090,
  // Delete 1100–1310; the lines between them are in the middle of each gap.

  test("Down from 0, 1, 2 and 3: the bottom key under each center", () => {
    expect(move({ row: 2, index: 2 }, "down")).toBe("Shift"); // 0: center 270, Shift 220–320
    expect(move({ row: 2, index: 3 }, "down")).toBe("@"); // 1: center 380, @ 330–430
    expect(move({ row: 2, index: 4 }, "down")).toBe("."); // 2: center 490, . 440–540
    // 3: center 600, Space 550–870. "." (center 490) and Space (center 710) are both 110 away, but
    // Space is the key under it.
    expect(move({ row: 2, index: 5 }, "down")).toBe("Space");
  });

  test("Down from every key of row 3", () => {
    const below = grid.rows[2]!.map((_, i) => move({ row: 2, index: i }, "down"));
    // y z | 0 | 1 | 2 | 3 4 5 | 6 7 | 8 9
    expect(below).toEqual(["#$%", "#$%", "Shift", "@", ".", "Space", "Space", "Space", "Clear", "Clear", "Delete", "Delete"]);
    expect(move({ row: 3, index: 4 }, "down")).toBeNull();
  });

  test("Up from every bottom key: the key over its center", () => {
    const above = grid.rows[3]!.map((_, i) => move({ row: 3, index: i }, "up"));
    // #$% (center 105), Clear (985) and Delete (1205) are centered on the line between two keys,
    // each overlapped as much: the right one. Space (710) is over 4.
    expect(above).toEqual(["z", "0", "1", "2", "4", "7", "9"]);
  });

  test("Left and Right step one key, wide or not", () => {
    expect(move({ row: 3, index: 3 }, "right")).toBe("Space");
    expect(move({ row: 3, index: 4 }, "right")).toBe("Clear");
    expect(move({ row: 3, index: 6 }, "right")).toBeNull();
  });

  test("#$% switches to the symbols and ABC comes back to the same place", () => {
    const hash = grid.rows[3]![0]!;
    expect(hash.action).toEqual({ type: "layout", layout: "123" });
    const to = keyboardNearest(symbols, keyCenter(g, { row: 3, index: 0 })!, hash.action)!;
    expect(label(symbolsLayout, to)).toBe("#+=");
    const abc = { row: 4, index: 0 };
    expect(label(symbolsLayout, abc)).toBe("ABC");
    expect(label(grid, keyboardNearest(g, keyCenter(symbols, abc)!, symbolsLayout.rows[4]![0]!.action))).toBe("#$%");
    // Space and Delete stay on Space and Delete.
    expect(label(symbolsLayout, keyboardNearest(symbols, keyCenter(g, { row: 3, index: 6 })!, { type: "backspace" }))).toBe("Delete");
    expect(findLayout([grid, symbolsLayout, symbolsMoreLayout], "abc")).toBe(grid);
  });
});

describe("the compact keyboard", () => {
  const units = (row: readonly KeyboardKey[]) => row.reduce((w, k) => w + (k.width ?? 1), 0);

  test("every page is six square keys wide, its keys of action on top, and switches only to its own pages", () => {
    for (const pages of [compactLayouts, compactVietnameseLayouts]) {
      const ids = pages.map((l) => l.id);
      for (const page of pages) {
        for (const row of page.rows) expect(units(row)).toBe(6);
        expect(page.rows[0]!.map((k) => k.action.type).slice(0, 3)).toEqual(["space", "backspace", "clear"]);
        for (const k of page.rows.flat()) if (k.action.type === "layout") expect(ids).toContain(k.action.layout);
        expect(keyboardWidth([page], m)).toBe(keyboardWidth(pages, m));
      }
    }
  });

  test("the letters are in alphabetical order, then the digits", () => {
    const typed = compactLayouts[0]!.rows.slice(1).flat().map((k) => (k.action.type === "char" ? k.action.text : ""));
    expect(typed.join("")).toBe("abcdefghijklmnopqrstuvwxyz1234567890");
  });

  test("the Vietnamese page has ă â đ ê ô ơ ư and the five tones", () => {
    const typed = compactAccentsLayout.rows.flat().flatMap((k) => (k.action.type === "char" ? [k.action.text] : []));
    for (const ch of "ăâđêôơư") expect(typed).toContain(ch);
    expect(compactAccentsLayout.rows.flat().filter((k) => k.action.type === "mark" && k.action.tone)).toHaveLength(5);
    expect(compactVietnameseLayouts[0]!.locale).toBe("vi");
  });
});
