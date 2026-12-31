// Where a line may end in a text of a script that writes no spaces between words: Chinese and Japanese
// (after almost any character) and Thai, Lao, Khmer and Burmese (between words, which the engine's own
// dictionary tells). An opt-in module: an adapter's `lineBreaks` extension hands `breaksIn` to the wrapping of
// ../truncate, which breaks at spaces alone without it.

/** Han, kana and their punctuation, the full-width forms, and the high surrogates of the rarer Han. */
const HAN = /[\u2e80-\u312f\u3190-\u9fff\uf900-\ufaff\uff00-\uff9f\ud840-\ud87f]/;
/** Thai, Lao, Burmese, Khmer. */
const SOUTHEAST = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/;
/** What never starts a line: closing marks, small kana, the long-vowel and repeat marks. */
const NO_START = "、。，．・：；？！゛゜ヽヾゝゞ々〻ー）］｝〕〉》」』】〙〗〟’”…‥％‰～ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ,.;:!?)]}%»\u0e2f\u0e46";
/** What never ends one: opening marks. */
const NO_END = "（［｛〔〈《「『【〘〖〝‘“([{«";

type Words = { segment(input: string): Iterable<{ index: number }> };
let words: Words | null | undefined;
function wordStarts(text: string): number[] {
  if (words === undefined) {
    const { Segmenter } = Intl as unknown as { Segmenter?: new (locale: string, options: { granularity: string }) => Words };
    words = Segmenter ? new Segmenter("th", { granularity: "word" }) : null;
  }
  const out: number[] = [];
  if (words) for (const { index } of words.segment(text)) out.push(index);
  return out;
}

/**
 * Where a line of `text` may end, as offsets from 0 up, `0` first: before a space, between Chinese or Japanese
 * characters (never before a closing mark or a small kana, nor after an opening one) and between the words of
 * Thai and its neighbors. `null` for a text with none of those scripts, whose lines end at spaces alone.
 */
export function breaksIn(text: string): number[] | null {
  const southeast = SOUTHEAST.test(text);
  if (!southeast && !HAN.test(text)) return null;
  const starts = southeast ? wordStarts(text) : [];
  const out = [0];
  let next = 0;
  for (let i = 1; i < text.length; i++) {
    const before = text[i - 1]!;
    const after = text[i]!;
    while (starts[next]! < i) next++;
    if (before === " ") continue;
    if (after === " ") out.push(i);
    else if (NO_START.indexOf(after) >= 0 || NO_END.indexOf(before) >= 0 || /[\udc00-\udfff\ufe00-\ufe0f\u200d\u3099\u309a]/.test(after)) continue;
    else if (HAN.test(after) || HAN.test(before) || /[\ud840-\ud87f]/.test(text[i - 2] ?? "")) out.push(i);
    else if (starts[next] === i && SOUTHEAST.test(before) && SOUTHEAST.test(after)) out.push(i);
  }
  return out;
}
