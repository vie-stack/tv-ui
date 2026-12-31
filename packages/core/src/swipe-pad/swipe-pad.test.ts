import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSwipePad, SWIPE_LONG, SWIPE_REPEAT } from "./index";

describe("createSwipePad", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function pad(step = 60, long?: () => boolean | void) {
    const log: string[] = [];
    const press = createSwipePad({
      step: () => step,
      onStep: (d, repeat) => log.push(repeat ? `${d}+` : d),
      onTap: () => log.push("tap"),
      ...(long ? { onLongPress: () => (log.push("long"), long()) } : {}),
    });
    /** A finger that goes from point to point in small moves. */
    const swipe = (...points: [number, number][]) => {
      let [x, y] = points[0]!;
      press.down(x, y);
      for (const [tx, ty] of points.slice(1)) {
        const [sx, sy] = [x, y];
        for (let i = 1; i <= 20; i++) press.move((x = sx + ((tx - sx) * i) / 20), (y = sy + ((ty - sy) * i) / 20));
      }
    };
    return { log, press, swipe };
  }

  it("a short swipe is one step each way, and a longer one more by its distance", () => {
    for (const [to, direction] of [[[130, 100], "right"], [[70, 100], "left"], [[100, 130], "down"], [[100, 70], "up"]] as const) {
      const p = pad();
      p.swipe([100, 100], [to[0], to[1]]);
      p.press.up();
      expect(p.log).toEqual([direction]);
    }
    const p = pad();
    p.swipe([0, 0], [220, 0]);
    p.press.up();
    expect(p.log).toEqual(["right", "right", "right", "right"]);
  });

  it("one move that jumps far gives its steps all the same", () => {
    const p = pad();
    p.press.down(0, 0);
    p.press.move(30, 0);
    p.press.move(160, 0);
    expect(p.log).toEqual(["right", "right", "right"]);
  });

  it("a tap that jitters is a tap, and a swipe is none", () => {
    const p = pad();
    p.press.down(0, 0);
    p.press.move(6, 5);
    p.press.up();
    expect(p.log).toEqual(["tap"]);
    p.press.down(0, 0);
    p.press.move(15, 0);
    p.press.up();
    expect(p.log).toEqual(["tap"]);
  });

  it("keeps its axis while the finger drifts, and takes the other on a clear turn", () => {
    const p = pad();
    p.swipe([0, 0], [300, 90]);
    expect(new Set(p.log)).toEqual(new Set(["right"]));
    p.press.up();
    const q = pad();
    q.swipe([0, 0], [100, 0], [100, 130]);
    q.press.up();
    expect(q.log).toEqual(["right", "right", "down", "down"]);
  });

  it("going back takes a step's length from the furthest point", () => {
    const p = pad();
    p.swipe([0, 0], [50, 0], [0, 0]);
    expect(p.log).toEqual(["right"]);
    p.press.move(-15, 0);
    expect(p.log).toEqual(["right", "left"]);
  });

  it("a finger that rests repeats the step, slowly then faster, and stops at once as it lifts", () => {
    const p = pad();
    p.swipe([0, 0], [30, 0]);
    vi.advanceTimersByTime(SWIPE_REPEAT.delay - 1);
    expect(p.log).toEqual(["right"]);
    vi.advanceTimersByTime(1);
    expect(p.log).toEqual(["right", "right+"]);
    vi.advanceTimersByTime(1000);
    const first = p.log.length;
    vi.advanceTimersByTime(3000);
    const later = (p.log.length - first) / 3;
    expect(first).toBeLessThan(7);
    expect(later).toBeGreaterThan(8);
    expect(later).toBeLessThan(1000 / SWIPE_REPEAT.fast + 1);
    p.press.up();
    const all = p.log.length;
    vi.advanceTimersByTime(3000);
    expect(p.log.length).toBe(all);
  });

  it("a jitter ends no repeat, moving on does, and a cancel ends everything", () => {
    const p = pad();
    p.swipe([0, 0], [30, 0]);
    vi.advanceTimersByTime(SWIPE_REPEAT.delay);
    p.press.move(33, 3);
    vi.advanceTimersByTime(SWIPE_REPEAT.slow);
    expect(p.log).toEqual(["right", "right+", "right+"]);
    p.press.move(50, 0);
    vi.advanceTimersByTime(SWIPE_REPEAT.delay - 1);
    expect(p.log.length).toBe(3);
    p.press.cancel();
    vi.advanceTimersByTime(3000);
    p.press.up();
    expect(p.log.length).toBe(3);
  });

  it("a long press is the whole press; where nothing takes it the release is a tap", () => {
    const p = pad(60, () => true);
    p.press.down(0, 0);
    vi.advanceTimersByTime(SWIPE_LONG);
    p.press.move(80, 0);
    p.press.up();
    expect(p.log).toEqual(["long"]);
    const q = pad(60, () => false);
    q.press.down(0, 0);
    vi.advanceTimersByTime(SWIPE_LONG);
    q.press.up();
    expect(q.log).toEqual(["long", "tap"]);
    const none = pad();
    none.press.down(0, 0);
    vi.advanceTimersByTime(2000);
    none.press.up();
    expect(none.log).toEqual(["tap"]);
  });
});
