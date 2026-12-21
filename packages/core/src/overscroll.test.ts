import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  createOverscroll,
  overscrollPast,
  overscrollResist,
  overscrollSlope,
  overscrollSpring,
  OVERSCROLL_LIMIT,
  OVERSCROLL_WHEEL_IDLE,
} from "./overscroll";

describe("overscroll arithmetic", () => {
  test("the rubber band moves less the further it is pulled, and never past the limit", () => {
    const view = 1000;
    let last = 0;
    let step = Infinity;
    for (let past = 50; past <= 5000; past += 50) {
      const shown = overscrollResist(past, view);
      expect(shown).toBeGreaterThan(last);
      expect(shown - last).toBeLessThan(step);
      expect(shown).toBeLessThan(view * OVERSCROLL_LIMIT);
      step = shown - last;
      last = shown;
    }
    expect(overscrollResist(-200, view)).toBeCloseTo(-overscrollResist(200, view));
    expect(overscrollResist(0, view)).toBe(0);
    expect(overscrollResist(100, 0)).toBe(0);
    // The first pixels move the content about as far as half the pull.
    expect(overscrollResist(10, view)).toBeGreaterThan(5);
    expect(overscrollResist(10, view)).toBeLessThan(6);
  });

  test("a limit of its own; the pull for a place is the rubber band turned around", () => {
    expect(overscrollResist(100000, 1000, 0.1)).toBeLessThan(100);
    for (const past of [-900, -40, 3, 120, 700]) expect(overscrollPast(overscrollResist(past, 800), 800)).toBeCloseTo(past, 6);
    expect(overscrollSlope(0, 800)).toBe(1);
    expect(overscrollSlope(400, 800)).toBeLessThan(overscrollSlope(100, 800));
  });

  test("a spring back comes to rest at the end within about half a second, never passing it", () => {
    const s = overscrollSpring(120);
    let t = 0;
    let last = 120;
    while (!s.done(t)) {
      const x = s.past(t);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(last + 1e-9);
      last = x;
      t += 16;
    }
    expect(t).toBeGreaterThan(300);
    expect(t).toBeLessThan(700);
  });

  test("a bounce from the end goes out, then back, and its frames step evenly (no jump)", () => {
    const s = overscrollSpring(0, 2);
    let peak = 0;
    let t = 16;
    let prev = 0;
    let step = 0;
    while (!s.done(t)) {
      const x = s.past(t);
      peak = Math.max(peak, x);
      expect(x).toBeGreaterThan(0);
      // Each frame's step differs from the one before by less than the spring's pull at the start (no jump): smooth, no frame that jumps.
      const d = x - prev;
      if (t > 16) expect(Math.abs(d - step)).toBeLessThan(2 * 0.014 * 2 * 16 * 16);
      step = d;
      prev = x;
      t += 16;
    }
    expect(peak).toBeCloseTo(2 / (0.014 * Math.E), 0);
  });
});

describe("overscroll state", () => {
  let frames: ((t: number) => void)[] = [];
  let now = 0;
  const offsets: number[] = [];
  const list = { content: 3000, viewport: 1000, offset: 0 };
  const platform = {
    metrics: () => ({ ...list }),
    scrollTo: (_n: object, _o: string, offset: number) => {
      list.offset = offset;
      offsets.push(offset);
    },
    frames: (fn: (t: number) => void) => {
      frames.push(fn);
      return () => void (frames = frames.filter((f) => f !== fn));
    },
  };
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) {
      now += 16;
      for (const f of [...frames]) f(now);
    }
  };
  const node = {};
  beforeEach(() => {
    vi.useFakeTimers();
    frames = [];
    offsets.length = 0;
    list.offset = 0;
  });
  afterEach(() => vi.useRealTimers());

  test("a drag pulls past the end and springs back on release; nothing runs at rest", () => {
    const o = createOverscroll(platform);
    o.pull(node, "vertical", 2000, 300);
    expect(list.offset).toBeGreaterThan(2000);
    expect(list.offset).toBeLessThan(2000 + 300);
    expect(o.active(node)).toBe(true);
    expect(o.release(node, 0)).toBe(true);
    tick(60);
    expect(list.offset).toBe(2000);
    expect(o.active(node)).toBe(false);
    expect(frames).toHaveLength(0);
    expect(o.release(node, 1)).toBe(false);
  });

  test("a pull back to 0 puts the list at the end; a grab gives the pull that shows it where it is", () => {
    const o = createOverscroll(platform);
    o.pull(node, "vertical", 0, -200);
    const shown = list.offset;
    expect(shown).toBeLessThan(0);
    o.release(node, 0);
    tick(5);
    const g = o.grab(node)!;
    expect(g.edge).toBe(0);
    expect(overscrollResist(g.past, 1000)).toBeCloseTo(list.offset);
    tick(5);
    // Held: the spring stopped.
    expect(frames).toHaveLength(0);
    o.pull(node, "vertical", 0, 0);
    expect(list.offset).toBe(0);
    expect(o.active(node)).toBe(false);
  });

  test("a glide into the end bounces out a little, held to a share of the limit, and settles there", () => {
    const o = createOverscroll(platform);
    list.offset = 2000;
    o.bounce(node, "vertical", 50);
    let most = 0;
    for (let i = 0; i < 80; i++) {
      tick();
      most = Math.max(most, list.offset - 2000);
    }
    expect(most).toBeGreaterThan(20);
    expect(most).toBeLessThanOrEqual(1000 * OVERSCROLL_LIMIT * 0.5 + 0.5);
    expect(list.offset).toBe(2000);
  });

  test("a trackpad at the end pulls, springs back once its events stop, and a notch never pulls", () => {
    const o = createOverscroll(platform);
    list.offset = 1;
    expect(o.wheel(node, "vertical", -40, true, true)).toBe(false);
    expect(o.wheel(node, "vertical", -40, false, false)).toBe(false);
    expect(o.wheel(node, "vertical", -40, false, true)).toBe(true);
    expect(o.wheel(node, "vertical", -40, false, false)).toBe(true);
    expect(list.offset).toBeLessThan(0);
    vi.advanceTimersByTime(OVERSCROLL_WHEEL_IDLE);
    tick(60);
    expect(list.offset).toBe(0);
    // Back towards the end: it takes the delta, and the list is at the end again.
    o.wheel(node, "vertical", -40, false, true);
    expect(o.wheel(node, "vertical", 100, false, false)).toBe(true);
    expect(list.offset).toBe(0);
    expect(o.active(node)).toBe(false);
  });

  test("a list that does not scroll, or is not at that end, is not pulled; a key settles every list", () => {
    const o = createOverscroll(platform);
    list.offset = 500;
    expect(o.wheel(node, "vertical", 40, false, true)).toBe(false);
    o.pull(node, "vertical", 2000, 100);
    o.settle();
    expect(list.offset).toBe(2000);
    expect(o.active(node)).toBe(false);
    const small = createOverscroll({ ...platform, metrics: () => ({ content: 500, viewport: 1000, offset: 0 }) });
    expect(small.wheel(node, "vertical", -10, false, true)).toBe(false);
    small.bounce(node, "vertical", -1);
    expect(small.active(node)).toBe(false);
  });
});
