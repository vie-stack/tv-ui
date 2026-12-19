import { actionKey, bottomRow, chars, layoutKey, type KeyboardKey, type KeyboardLayout } from "../keyboard";

const tone = (mark: string, label: string, name: string): KeyboardKey => actionKey({ type: "mark", mark, tone: true }, 1, label, name);

/**
 * Vietnamese: QWERTY with the letters ă â đ ê ô ơ ư, and the five tone keys (sắc, huyền, hỏi, ngã,
 * nặng). Type a word, then a tone: it goes on the vowel the spelling rules pick (`hoa` + sắc →
 * `hóa`, `muon` + ô and sắc → `muốn`), replaces the word's other tone, and comes off when pressed
 * again, as Telex does. Its id is `"abc"` and its locale `"vi"`.
 */
export const vietnameseLayout: KeyboardLayout = {
  id: "abc",
  name: "Vietnamese",
  locale: "vi",
  rows: [
    chars("ăâđêôơư"),
    [tone("\u0301", "\u25cc\u0301", "Sắc tone"), tone("\u0300", "\u25cc\u0300", "Huyền tone"), tone("\u0309", "\u25cc\u0309", "Hỏi tone"), tone("\u0303", "\u25cc\u0303", "Ngã tone"), tone("\u0323", "\u25cc\u0323", "Nặng tone")],
    chars("qwertyuiop"),
    [actionKey({ type: "caps" }, 1), ...chars("asdfghjkl")],
    [actionKey({ type: "shift" }, 1.5), ...chars("zxcvbnm"), actionKey({ type: "backspace" }, 1.5)],
    bottomRow(layoutKey("123", "?123", 1.5, "Numbers and symbols")),
  ],
};
