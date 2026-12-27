// Walks every screen of the app by the focus rules (the "Focus rules" docs page), with its own router and frame, in one
// window: the app reads its stage from the window as it loads, so each window is a test file of its own. The usual run
// goes through each screen's graph and a short walk; `pnpm walks` (FOCUS_WALKS=<steps>) walks far longer.
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { darkTheme } from "@tv-ui/component";
import { stage } from "@tv-ui/app";
import { focusFaults, page, testFocus } from "@tv-ui/app/focus-test";
import { fixedFocus } from "@tv-ui/adapter-viestack/fixed-focus";
import { image } from "@tv-ui/adapter-viestack/image";
import { Router, nav } from "../src/router";
import { toggleList } from "../src/state";

const LONG = Number(process.env.FOCUS_WALKS ?? 0);

const SCREENS = ["/", "/home", "/movies", "/series", "/search", "/settings", "/title/northern-line", "/title/copper-sky", "/watch/copper-sky", "/message/offline"];

beforeAll(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] }));
afterAll(() => void vi.useRealTimers());

test.each(SCREENS)(
  "%s keeps the focus rules",
  async (path) => {
    const report = await testFocus(
      {
        [path]: page(
          () => {
            history.replaceState(null, "", path);
            return <Router>{(props) => <nav.Frame theme={darkTheme}>{props.children}</nav.Frame>}</Router>;
          },
          { add: [image, fixedFocus], wait: (ms) => vi.advanceTimersByTimeAsync(ms) },
        ),
      },
      {
        settings: [{ width: stage.width, height: stage.height }],
        events: {
          "a title in the list or out of it": () => toggleList("copper-sky"),
          "another screen and back": async (on) => {
            nav.push("/title/quiet-field");
            await on.settle(300);
            nav.back();
          },
        },
        steps: LONG || 30,
        seed: Number(process.env.FOCUS_SEED ?? 1),
        most: LONG ? 120 : 24,
      },
    );
    expect(focusFaults(report)).toBe("");
  },
  LONG ? 600_000 : 60_000,
);
