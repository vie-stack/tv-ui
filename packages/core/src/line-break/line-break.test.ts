import { afterEach, describe, expect, it } from "vitest";
import { lineRules, truncateText, wrapText } from "../truncate";
import { breaksIn } from "./index";

/** Every character one wide, a full-width one two. */
const measure = (s: string) => [...s].reduce((w, c) => w + (/[\u2e80-\uffef]/.test(c) ? 2 : 1), 0);

describe("line breaks without spaces", () => {
  afterEach(() => (lineRules.breaks = null));

  it("leaves a text with spaces alone", () => {
    expect(breaksIn("Phim mới tuần này")).toBeNull();
    expect(breaksIn("이번 주 새 영화")).toBeNull();
    expect(breaksIn("Новый фильм")).toBeNull();
  });

  it("breaks Chinese and Japanese between characters, a Latin word kept whole", () => {
    lineRules.breaks = breaksIn;
    expect(wrapText("电影将在五分钟后开始", 8, measure)).toEqual(["电影将在", "五分钟后", "开始"]);
    expect(wrapText("打开Player应用", 9, measure)).toEqual(["打开", "Player应", "用"]);
  });

  it("never starts a line with a closing mark or a small kana, nor ends one with an opening mark", () => {
    lineRules.breaks = breaksIn;
    expect(wrapText("電影開始。請", 8, measure)).toEqual(["電影開", "始。請"]);
    expect(wrapText("テレビ「設定」", 8, measure)).toEqual(["テレビ", "「設定」"]);
    for (const line of wrapText("チャンネルをチェックしてください。", 8, measure)) expect("ャッェ。ー").not.toContain(line[0]);
  });

  it("breaks Thai between words, never inside one", () => {
    lineRules.breaks = breaksIn;
    const text = "หนังจะเริ่มในอีกห้านาที";
    const lines = wrapText(text, 10, measure);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toBe(text);
    const words = new Set([...new Intl.Segmenter("th", { granularity: "word" }).segment(text)].map((s) => s.index));
    let at = 0;
    for (const line of lines.slice(0, -1)) expect(words.has((at += line.length))).toBe(true);
  });

  it("cuts the last line after what fits, the lines before it broken the same way", () => {
    lineRules.breaks = breaksIn;
    expect(truncateText("电影将在五分钟后开始", 9, 2, measure)).toBe("电影将在\n五分钟后…");
  });
});
