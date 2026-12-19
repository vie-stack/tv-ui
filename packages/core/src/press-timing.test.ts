import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createPressTiming, PRESS_DELAY, PRESS_TAP, showsPress } from "./press-timing";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const timing = () => {
  const log: string[] = [];
  const t = createPressTiming<string>(
    (n) => void log.push(`show ${n}`),
    (n) => void log.push(`hide ${n}`),
  );
  return { log, t };
};

test("a finger's press shows after PRESS_DELAY and goes at the release", () => {
  const { log, t } = timing();
  t.down("a", true);
  vi.advanceTimersByTime(PRESS_DELAY - 1);
  expect(log).toEqual([]);
  vi.advanceTimersByTime(1);
  expect(log).toEqual(["show a"]);
  t.up();
  expect(log).toEqual(["show a", "hide a"]);
  // A second release (a later layer) changes nothing.
  t.up();
  expect(log).toEqual(["show a", "hide a"]);
});

test("a quick tap shows for PRESS_TAP, then goes", () => {
  const { log, t } = timing();
  t.down("a", true);
  vi.advanceTimersByTime(20);
  t.up();
  expect(log).toEqual(["show a"]);
  t.up();
  vi.advanceTimersByTime(PRESS_TAP);
  expect(log).toEqual(["show a", "hide a"]);
});

test("a cancel before the delay shows nothing; after it, the look goes", () => {
  const { log, t } = timing();
  t.down("a", true);
  t.cancel();
  vi.advanceTimersByTime(PRESS_DELAY * 2);
  expect(log).toEqual([]);
  t.down("b", true);
  vi.advanceTimersByTime(PRESS_DELAY);
  t.cancel();
  expect(log).toEqual(["show b", "hide b"]);
});

test("the mouse, and a press on nothing, never show it; a new press ends the last one's look", () => {
  const { log, t } = timing();
  t.down("a", false);
  t.down(undefined, true);
  vi.advanceTimersByTime(PRESS_DELAY * 2);
  t.up();
  expect(log).toEqual([]);
  t.down("a", true);
  t.up();
  t.down("b", true);
  expect(log).toEqual(["show a", "hide a"]);
  expect(showsPress("touch")).toBe(true);
  expect(showsPress("pen")).toBe(true);
  expect(showsPress("mouse")).toBe(false);
  expect(showsPress(undefined)).toBe(false);
});
