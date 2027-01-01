// Walks the previews by the focus rules (the "Focus rules" docs page), each on the stage an app gets from
// `startVieStack` with the site's other extensions: `walkPreviews(/^base\//)` in a test file adds a test per
// preview. The usual run goes through every graph and a short walk; `pnpm walks` (FOCUS_WALKS=<steps>) walks
// far longer, in both themes.
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { Show, createComponent, createSignal, runWithOwner } from "solid-js";
import { OPENED, focusFaults, page, testFocus, type FocusException } from "@tv-ui/app/focus-test";
import { image } from "@tv-ui/adapter-viestack/image";
import { motion } from "@tv-ui/adapter-viestack/motion";
import { fixedFocus } from "@tv-ui/adapter-viestack/fixed-focus";
import { scrollPastEnd } from "@tv-ui/adapter-viestack/scroll-past-end";
import { scrollMargin } from "@tv-ui/adapter-viestack/scroll-margin";
import { darkTheme, lightTheme, type ThemeTokens } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { AppFrame } from "@tv-ui/app/frame";
import { Frame } from "./frame";
import { previews } from "./index";

/** What a rule leaves alone, each with why. One that nothing needs any more fails its preview. */
const EXCEPTIONS: (FocusException & { page: string })[] = [
  { page: "base/keyboard/focus", rule: 3, reason: "the preview shows `wrap`: Left on a row's first key goes to its last" },
  { page: "base/list/usage", rule: 3, reason: "the preview shows `wrap`: Up on the first item goes to the last" },
  { page: "component/list/settings", rule: 3, reason: "the preview shows `wrap`: Up on the first item goes to the last" },
  // Met only by some of the long walks.
  { page: "component/grid-layout/editing", rule: 9, sometimes: true, reason: "a tile made taller than the stage, in a preview that does not scroll" },
  { page: "component/grid-layout/editing", rule: 6, sometimes: true, reason: "a tile moved past the stage's end, in a preview that does not scroll" },
  { page: "component/grid-layout/locked", rule: 6, sometimes: true, reason: "a tile made taller than the stage, in a preview that does not scroll" },
];

/** Previews that only show something: nothing on them takes the focus. One that comes to have a control fails until it leaves this list. */
const STILL: Record<string, string> = {
  "base/avatar": "group usage",
  "base/highlight": "options usage",
  "base/icon": "usage",
  "base/image": "fit states usage",
  "base/label": "usage",
  "base/live-texture": "fallback fit usage",
  "base/marquee": "options",
  "base/progress": "buffer circle custom indeterminate steps usage",
  "base/rating": "readOnly",
  "base/shimmer": "options usage",
  "base/skeleton": "animations usage",
  "base/spinner": "inline loop usage",
  "base/stepper": "usage vertical",
  "base/theme": "usage",
  "block/rank-rail": "skeleton",
  "block/skeleton": "hero rail",
  "block/states": "loading",
  "component/alert": "icons sizes title usage variants",
  "component/avatar": "group initials placeholder shape sizes usage",
  "component/badge": "kinds max onAvatar onPoster sizes tones usage",
  "component/empty": "appearances media sizes",
  "component/highlight": "brackets inline sizes usage",
  "component/icon": "colors custom rating rotation set sizes usage",
  "component/image": "aspectRatio fallback fit look status usage",
  "component/label": "align prefix secondary sizes status usage wrap",
  "component/live-texture": "round usage",
  "component/marquee": "sizes timing",
  "component/pagination": "disabled",
  "component/progress": "buffer circle circleInline colors indeterminate sizes steps usage valueText",
  "component/rating": "readOnly",
  "component/shimmer": "options sizes usage",
  "component/skeleton": "card loaded shapes shimmer text usage",
  "component/spinner": "placement screen shapes sizes usage",
  "component/stepper": "descriptions labelsBelow sizes usage",
  "component/tag": "icons metadata sizes usage variants",
  "component/theme": "weights",
};
const still = (name: string) => (STILL[name.slice(0, name.lastIndexOf("/"))] ?? "").split(" ").includes(name.slice(name.lastIndexOf("/") + 1));

/** Previews that cannot run here, each with why. */
const LEFT_OUT: Record<string, string> = {
  "app/fps/graph": "it loops on the page's clock until some ms have passed, which a stopped clock never does",
};

/** Steps of the long walk; 0 in the usual run. */
const LONG = Number(process.env.FOCUS_WALKS ?? 0);

/** A preview in its frame, with what may happen to it: another theme, the whole page made again. */
function open(name: string) {
  const [theme, setTheme] = createSignal<ThemeTokens>(darkTheme);
  const [made, setMade] = createSignal(true);
  const free = (run: () => void) => runWithOwner(null, run);
  const live = liveTheme(theme);
  const mount = page(
    (setting) => {
      free(() => (setTheme(setting.theme === "light" ? lightTheme : darkTheme), setMade(true)));
      return createComponent(AppFrame, {
        theme: live,
        get children() {
          return createComponent(Show, {
            get when() {
              return made();
            },
            get children() {
              // A preview of a whole screen brings its own insets.
              return createComponent(Frame, { tokens: live, Preview: previews[name]!, ...(name.startsWith("block/nav-layout") && { padding: 0 }) });
            },
          });
        },
      });
    },
    { add: [image, motion, fixedFocus, scrollPastEnd, scrollMargin], wait: (ms) => vi.advanceTimersByTimeAsync(ms) },
  );
  const events = {
    "another theme": () => free(() => setTheme((t) => (t === darkTheme ? lightTheme : darkTheme))),
    "the page made again": async () => {
      free(() => setMade(false));
      await vi.advanceTimersByTimeAsync(30);
      free(() => setMade(true));
      // Its first control asks for the focus (`autofocus`), as when it first opened.
      return OPENED;
    },
  };
  return { mount, events };
}

/** Adds a test for each preview whose name matches. */
export function walkPreviews(which: RegExp): void {
  beforeAll(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"] }));
  afterAll(() => void vi.useRealTimers());
  test.each(Object.keys(previews).filter((name) => which.test(name) && !(name in LEFT_OUT)))(
    "%s keeps the focus rules",
    async (name) => {
      const { mount, events } = open(name);
      const themes = LONG ? ["dark", "light"] : ["dark"];
      const report = await testFocus(
        { [name]: mount },
        {
          settings: themes.map((theme) => ({ width: 1920, height: 1080, theme })),
          exceptions: still(name) ? [{ rule: 5, reason: "nothing on it takes the focus" }] : EXCEPTIONS.filter((e) => e.page === name),
          events,
          steps: LONG || 30,
          seed: Number(process.env.FOCUS_SEED ?? 1),
          most: LONG ? 120 : 24,
        },
      );
      expect(focusFaults(report)).toBe("");
    },
    LONG ? 600_000 : 60_000,
  );
}
