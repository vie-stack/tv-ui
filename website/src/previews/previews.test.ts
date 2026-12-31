import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { createComponent } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { extendAdapter } from "@tv-ui/base";
import { solidtv } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";
import { links } from "@tv-ui/adapter-solidtv/links";
import { hover } from "@tv-ui/adapter-solidtv/hover";
import { clipboard } from "@tv-ui/adapter-solidtv/clipboard";
import { pasteFiles } from "@tv-ui/adapter-solidtv/paste-files";
import { image } from "@tv-ui/adapter-solidtv/image";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { scrollPastEnd } from "@tv-ui/adapter-solidtv/scroll-past-end";
import { virtualScrollMargin } from "@tv-ui/adapter-solidtv/virtual-scroll-margin";
import { liveTexture } from "@tv-ui/adapter-solidtv/live-texture";
import { backdrop } from "@tv-ui/adapter-solidtv/backdrop";
import { desktop } from "@tv-ui/adapter-solidtv/desktop";
import { hostRoot } from "../../../packages/adapter-solidtv/test/harness";
import { previews } from "./index";

const docs = fileURLToPath(new URL("../content/docs/", import.meta.url));
const used = readdirSync(docs, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".md"))
  .flatMap((f) => [...readFileSync(docs + f, "utf8").matchAll(/<tv-preview name="([^"]+)">/g)].map((m) => m[1]));

test("every <tv-preview> in the docs names a preview, and every preview is shown", () => {
  expect(used.filter((name) => !previews[name])).toEqual([]);
  expect(Object.keys(previews).filter((name) => !used.includes(name))).toEqual([]);
});

// Each preview renders with the test adapter (kit level) and with the solidtv adapter the site uses.
test.each(Object.keys(previews))("%s renders with the test adapter", async (name) => {
  const { roots, dispose } = await mount(() => createComponent(previews[name]!, {}));
  expect(roots.length).toBeGreaterThan(0);
  dispose();
});

// The extensions the site's stage installs (./stages/solidtv.tsx), so menus and dialogs draw as they do there.
const site = extendAdapter(solidtv, overlay, focusScope, rightClick, links, hover, clipboard, pasteFiles, image, scroll, fixedFocus, scrollPastEnd, virtualScrollMargin, liveTexture, backdrop, desktop);

test.each(Object.keys(previews))("%s renders with the solidtv adapter", (name) => {
  const { node, dispose } = hostRoot(() => createComponent(previews[name]!, {}), site);
  expect(node).toBeTruthy();
  dispose();
});
