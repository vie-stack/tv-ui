import { expect, test } from "vitest";
import { createEffect, createRoot, flush } from "solid-js";
import { createI18n } from "./i18n";

const en = { hello: "Hello", count: "{{n}} items", only: "English only" } as const;
type Key = keyof typeof en;

test("t() reads the shown language, fills values and falls back to the fallback's string", async () => {
  const i18n = createI18n<"en" | "vi", Key>({ fallback: "en", messages: en, languages: { vi: { hello: "Xin chào", count: "{{n}} mục" } } });
  await i18n.ready();
  expect(i18n.t("hello")).toBe("Hello");
  expect(i18n.t("count", { n: 3 })).toBe("3 items");
  await i18n.setLang("vi");
  flush();
  expect(i18n.lang()).toBe("vi");
  expect(i18n.t("count", { n: 3 })).toBe("3 mục");
  expect(i18n.t("only")).toBe("English only");
});

test("a loaded language comes in before the switch shows, once, and a reader follows the switch", async () => {
  let loads = 0;
  const i18n = createI18n<"en" | "vi", Key>({
    fallback: "en",
    messages: en,
    languages: { vi: async () => (loads++, { default: { hello: "Xin chào" } }) },
  });
  const seen: string[] = [];
  const dispose = createRoot((dispose) => {
    createEffect(
      () => i18n.t("hello"),
      (text) => void seen.push(text),
    );
    return dispose;
  });
  flush();
  const switching = i18n.setLang("vi");
  flush();
  // Not shown until its strings are in: no text flips to the fallback first.
  expect(i18n.lang()).toBe("en");
  await switching;
  await i18n.setLang("en");
  await i18n.setLang("vi");
  flush();
  expect(loads).toBe(1);
  expect(seen.at(-1)).toBe("Xin chào");
  expect(seen[0]).toBe("Hello");
  dispose();
});

test("a stored language that loads is ready before the first frame", async () => {
  const i18n = createI18n<"en" | "vi", Key>({ fallback: "en", messages: en, lang: "vi", languages: { vi: async () => ({ hello: "Xin chào" }) } });
  await i18n.ready();
  flush();
  expect(i18n.t("hello")).toBe("Xin chào");
});
