import { expect, test } from "vitest";
import { tvApp, type TvAppOptions } from "./vite";

/** The tags the preset adds to the page, for a build served from `/app/`. */
function tags(options: TvAppOptions) {
  const plugins = tvApp(options);
  const of = (name: string) => plugins.find((p) => p.name === name) as unknown as Record<string, (arg: unknown) => unknown>;
  of("tv-ui:app").configResolved!({ base: "/app/", publicDir: "" });
  return of("tv-ui:page").transformIndexHtml!("<html></html>") as { tag: string; attrs?: Record<string, string>; injectTo: string }[];
}
const preloads = (options: TvAppOptions) =>
  tags(options)
    .filter((t) => t.attrs?.rel === "preload")
    .map((t) => t.attrs!.href);

test("adapter viestack: the page preloads the web fonts the start loads, as a font's request asks for them", () => {
  expect(preloads({ adapter: "viestack" })).toEqual(["/app/fonts/Geist-Regular.woff"]);
  expect(preloads({ adapter: "viestack", fontWeights: [600] })).toEqual(["/app/fonts/Geist-Regular.woff", "/app/fonts/Geist-SemiBold.woff"]);
  expect(tags({ adapter: "viestack" }).find((t) => t.tag === "link")).toMatchObject({ attrs: { as: "font", type: "font/woff", crossorigin: "" }, injectTo: "head-prepend" });
});

test("no preload for the atlases of adapter solidtv, nor for an app with a font of its own", () => {
  expect(preloads({})).toEqual([]);
  expect(preloads({ adapter: "viestack", fontPreload: false })).toEqual([]);
  expect(preloads({ adapter: "viestack", font: false })).toEqual([]);
});
