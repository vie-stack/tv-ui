import { deleteLeft, space, x } from "../icons";
import { actionKey, chars, layoutKey, type KeyboardKey, type KeyboardLayout } from "../keyboard";

// The compact TV keyboard: six square keys to a row, so it fits a narrow column beside a search's
// results. Its keys of action come first (Space, Delete, Clear and the page keys), then the letters
// in alphabetical order. Every page is six units wide, so the keyboard never changes width.

const SPACE: KeyboardKey = { ...actionKey({ type: "space" }, 2), icon: space };
const DELETE: KeyboardKey = { ...actionKey({ type: "backspace" }), icon: deleteLeft };
const CLEAR: KeyboardKey = { ...actionKey({ type: "clear" }), icon: x };

const tone = (mark: string, label: string, name: string): KeyboardKey => actionKey({ type: "mark", mark, tone: true }, 1, label, name);

const LETTERS = [chars("abcdef"), chars("ghijkl"), chars("mnopqr"), chars("stuvwx"), chars("yz1234"), chars("567890")];

/**
 * A compact keyboard for a search box: Space (2 wide), Delete and Clear, and `&?` (2 wide, the
 * `compactSymbolsLayout` page) on top, then a to z and 0 to 9 six to a row. Lower case only, and
 * no Done key: a search updates as it is typed. Its id is `"abc"`.
 */
export const compactLayout: KeyboardLayout = {
  id: "abc",
  name: "Letters",
  rows: [[SPACE, DELETE, CLEAR, layoutKey("sym", "&?", 2, "Symbols")], ...LETTERS],
};

/**
 * The compact keyboard in Vietnamese: as `compactLayout`, with a key `ăá` that opens
 * `compactAccentsLayout`, the page of ă â đ ê ô ơ ư and the five tones, beside `&?`. Its id is
 * `"abc"` and its locale `"vi"`.
 */
export const compactVietnameseLayout: KeyboardLayout = {
  id: "abc",
  name: "Vietnamese",
  locale: "vi",
  rows: [[SPACE, DELETE, CLEAR, layoutKey("accents", "ăá", 1, "Vietnamese letters and tones"), layoutKey("sym", "&?", 1, "Symbols")], ...LETTERS],
};

/**
 * The compact keyboard's page of Vietnamese letters and tones: ă â đ ê ô ơ, then ư and the five
 * tone keys (sắc, huyền, hỏi, ngã, nặng), which go on the vowel the spelling rules pick, as on
 * `vietnameseLayout`. `abc` goes back to the letters. Its id is `"accents"` and its locale `"vi"`.
 */
export const compactAccentsLayout: KeyboardLayout = {
  id: "accents",
  name: "Vietnamese letters and tones",
  locale: "vi",
  rows: [
    [SPACE, DELETE, CLEAR, layoutKey("abc", "abc", 2, "Letters")],
    chars("ăâđêôơ"),
    [...chars("ư"), tone("\u0301", "\u25cc\u0301", "Sắc tone"), tone("\u0300", "\u25cc\u0300", "Huyền tone"), tone("\u0309", "\u25cc\u0309", "Hỏi tone"), tone("\u0303", "\u25cc\u0303", "Ngã tone"), tone("\u0323", "\u25cc\u0323", "Nặng tone")],
  ],
};

/**
 * The compact keyboard's symbols, six to a row, the punctuation a title holds first. `abc` goes
 * back to the letters. Its id is `"sym"`.
 */
export const compactSymbolsLayout: KeyboardLayout = {
  id: "sym",
  name: "Symbols",
  rows: [[SPACE, DELETE, CLEAR, layoutKey("abc", "abc", 2, "Letters")], chars("-'.,:!"), chars("?&@#()"), chars("/+=\"_*"), chars("%$;~[]")],
};

/** The compact keyboard's pages, in English: `searchKeyboard(compactLayouts)`. */
export const compactLayouts: readonly KeyboardLayout[] = [compactLayout, compactSymbolsLayout];

/** The compact keyboard's pages, in Vietnamese: `searchKeyboard(compactVietnameseLayouts)`. */
export const compactVietnameseLayouts: readonly KeyboardLayout[] = [compactVietnameseLayout, compactAccentsLayout, compactSymbolsLayout];
