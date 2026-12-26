// Text cut to its lines: the words that fit on every line but the last, and on the last line every
// character that fits before the ellipsis. Widths come from a measure function the caller supplies
// (an adapter's text measurement, which caches its widths), so this stays free of any renderer.
import { boundaries } from "./text";

/**
 * How a text longer than its `maxLines` is cut, on the last line it shows: `"char"` keeps every
 * character that fits before the ellipsis (`A Charlie Brown Chri…`), `"word"` ends the line after
 * its last whole word (`A Charlie Brown…`), as the renderer cuts it.
 */
export type TextTruncate = "char" | "word";

/** What ends a cut line. */
export const ELLIPSIS = "…";

const TRAILING = /\s+$/;

/**
 * Where a line may end besides at a space: `breaksIn` of `@tv-ui/core/line-break` once an adapter's opt-in
 * `lineBreaks` extension set it, for the scripts that write none (Chinese, Japanese, Thai). Offsets from 0 up,
 * or `null` for a text that breaks at spaces alone.
 */
export const lineRules: { breaks: ((text: string) => number[] | null) | null } = { breaks: null };

/**
 * Where the first line of `s` (one paragraph, no `\n`) ends at `width`: after the last whole word
 * that fits, or, when its first word alone is wider, after the characters of it that fit (one at
 * least). Never inside a character: an accent stays on its letter and an emoji whole.
 */
function lineEnd(s: string, width: number, measure: (text: string) => number): number {
  const breaks = lineRules.breaks?.(s);
  let end = breaks ? breaks[fit(s, breaks, (head) => measure(head.replace(TRAILING, "")) <= width)]! : 0;
  if (!breaks) for (let at = s.indexOf(" "); at > 0 && measure(s.slice(0, at)) <= width; at = s.indexOf(" ", at + 1)) end = at;
  if (end > 0) return end;
  const stops = boundaries(s);
  return stops[
    Math.max(
      1,
      fit(s, stops, (head) => measure(head) <= width),
    )
  ]!;
}

/** The most characters of `s` (an index into `stops`) whose run passes `ok`, by binary search. */
function fit(s: string, stops: readonly number[], ok: (head: string) => boolean): number {
  let lo = 0;
  let hi = stops.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ok(s.slice(0, stops[mid]))) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * The longest start of `s` (one line, no `\n`) that fits `width` with `suffix` after it, its
 * trailing spaces dropped: cut after a character, never inside one. Empty when nothing fits beside
 * the suffix. Binary search: about log2 of its length measurements.
 */
export function headBefore(s: string, width: number, measure: (text: string) => number, suffix = ELLIPSIS): string {
  const stops = boundaries(s);
  return s.slice(0, stops[fit(s, stops, (h) => measure(h.replace(TRAILING, "") + suffix) <= width)]).replace(TRAILING, "");
}

/**
 * The lines `text` wraps to at `width`, as a renderer wraps them: at spaces, a word wider than the
 * line cut between characters, each line's leading spaces dropped; a `\n` starts a new line. For text
 * whose every line is placed on its own (centered lines of a dialog's description).
 */
export function wrapText(text: string, width: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let s = paragraph;
    if (!(width > 0) || measure(s) <= width) {
      lines.push(s);
      continue;
    }
    while (s) {
      if (measure(s) <= width) {
        lines.push(s);
        break;
      }
      const end = lineEnd(s, width, measure);
      lines.push(s.slice(0, end).replace(TRAILING, ""));
      s = s.slice(end).replace(/^ +/, "");
    }
  }
  return lines;
}

/**
 * `text` as it shows in `maxLines` lines of `width`: unchanged when it fits; otherwise its lines,
 * joined by `\n`, each wrapped at spaces (a word wider than the line is cut between characters), the
 * last one holding every character that fits with `suffix` after it, its trailing spaces dropped
 * before the suffix. Characters are what a reader counts (`boundaries`): a letter with its
 * accents, an emoji with its modifiers. Measures a line at a time and finds the cut by binary
 * search, so a title costs about a dozen measurements; call it again only when the text, the
 * font, the width or `maxLines` changes.
 */
export function truncateText(text: string, width: number, maxLines: number, measure: (text: string) => number, suffix = ELLIPSIS): string {
  if (!(width > 0) || !(maxLines >= 1)) return text;
  const lines: string[] = [];
  // A line that ends inside a word (one wider than the line, cut between characters): the renderer wraps
  // only at spaces, so the text it is handed must hold that break, even when it fits in `maxLines`.
  let split = false;
  const paragraphs = text.split("\n");
  for (let p = 0; p < paragraphs.length; p++) {
    let s = paragraphs[p]!;
    for (;;) {
      if (lines.length === maxLines - 1) {
        // The last line allowed: all of what is left fits, or it is cut before the suffix.
        const more =
          paragraphs
            .slice(p + 1)
            .join("")
            .trim() !== "";
        if (!more && measure(s) <= width) return split ? lines.concat(s).join("\n") : text;
        lines.push(headBefore(s, width, measure, suffix) + suffix);
        return lines.join("\n");
      }
      if (measure(s) <= width) {
        lines.push(s);
        break;
      }
      const end = lineEnd(s, width, measure);
      if (s.charAt(end) !== " ") split = true;
      lines.push(s.slice(0, end).replace(TRAILING, ""));
      s = s.slice(end).replace(/^ +/, "");
      if (!s) break;
    }
  }
  return split ? lines.join("\n") : text;
}
