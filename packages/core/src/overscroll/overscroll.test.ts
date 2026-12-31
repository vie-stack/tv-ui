import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  createOverscroll,
  overscrollPointer,
  overscrollPast,
  overscrollResist,
  overscrollSlope,
  overscrollSpring,
  overscrollWheel,
  wheelFingers,
  OVERSCROLL_LIMIT,
  OVERSCROLL_WHEEL_IDLE,
  type OverscrollWheelArea,
} from ".";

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
    expect(o.release(node, "vertical", 0)).toBe(true);
    tick(60);
    expect(list.offset).toBe(2000);
    expect(o.active(node)).toBe(false);
    expect(frames).toHaveLength(0);
    expect(o.release(node, "vertical", 1)).toBe(false);
  });

  test("a list whose rows go while it springs back, or is held past its end, comes to rest at its new end", () => {
    for (const [content, end] of [[1800, 800], [600, 0]] as const) {
      list.offset = 2000;
      const o = createOverscroll(platform);
      o.pull(node, "vertical", 2000, 300);
      o.release(node, "vertical", 0);
      tick(3);
      list.content = content;
      tick(60);
      expect(list.offset).toBe(end);
      list.content = 3000;
      o.pull(node, "vertical", 2000, 300);
      list.content = content;
      o.settle();
      expect(list.offset).toBe(end);
      list.content = 3000;
    }
  });

  test("a pull back to 0 puts the list where the drag puts it; a press holds a spring where it shows", () => {
    const o = createOverscroll(platform);
    o.pull(node, "vertical", 0, -200);
    expect(list.offset).toBeLessThan(0);
    o.release(node, "vertical", 0);
    tick(5);
    o.hold();
    const held = list.offset;
    expect(overscrollResist(o.held(node), 1000)).toBeCloseTo(held);
    tick(5);
    // Held: the spring stopped.
    expect(frames).toHaveLength(0);
    expect(list.offset).toBe(held);
    // A press that took no list: it springs back.
    o.free();
    tick(60);
    expect(list.offset).toBe(0);
    o.pull(node, "vertical", 0, -100);
    o.pull(node, "vertical", 12, 0);
    expect(list.offset).toBe(12);
    expect(o.active(node)).toBe(false);
  });

  test("a list a drag left past an end springs back from there on release", () => {
    const o = createOverscroll(platform);
    list.offset = -60;
    expect(o.release(node, "vertical", 0)).toBe(true);
    tick(60);
    expect(list.offset).toBe(0);
    list.offset = 30;
    expect(o.release(node, "vertical", 0)).toBe(false);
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

  test("a trackpad at the end pulls, and springs back once its events stop", () => {
    const o = createOverscroll(platform);
    list.offset = 1;
    expect(o.wheel(node, "vertical", -40, false)).toBe(false);
    expect(o.wheel(node, "vertical", -40, true)).toBe(true);
    expect(o.wheel(node, "vertical", -40, false)).toBe(true);
    expect(list.offset).toBeLessThan(0);
    vi.advanceTimersByTime(OVERSCROLL_WHEEL_IDLE);
    tick(60);
    expect(list.offset).toBe(0);
    // Back towards the end: it takes the delta, and the list is at the end again.
    o.wheel(node, "vertical", -40, true);
    expect(o.wheel(node, "vertical", 100, false)).toBe(true);
    expect(list.offset).toBe(0);
    // More events in the same frame move nothing: the list may still read as past its end.
    expect(o.active(node)).toBe(true);
    expect(o.wheel(node, "vertical", 10, false)).toBe(true);
    expect(list.offset).toBe(0);
    tick();
    expect(o.active(node)).toBe(false);
  });

  test("a list that does not scroll, or is not at that end, is not pulled; a key settles every list", () => {
    const o = createOverscroll(platform);
    list.offset = 500;
    expect(o.wheel(node, "vertical", 40, true)).toBe(false);
    o.pull(node, "vertical", 2000, 100);
    o.settle();
    expect(list.offset).toBe(2000);
    expect(o.active(node)).toBe(false);
    const small = createOverscroll({ ...platform, metrics: () => ({ content: 500, viewport: 1000, offset: 0 }) });
    expect(small.wheel(node, "vertical", -10, true)).toBe(false);
    small.bounce(node, "vertical", -1);
    expect(small.active(node)).toBe(false);
  });
});

describe("overscroll pointer", () => {
  let frames: ((t: number) => void)[] = [];
  let now = 0;
  const list = { content: 3000, viewport: 1000, offset: 0 };
  const frameClock = (fn: (t: number) => void) => {
    frames.push(fn);
    return () => void (frames = frames.filter((f) => f !== fn));
  };
  const platform = {
    metrics: () => ({ ...list }),
    scrollTo: (_n: object, _o: string, offset: number) => void (list.offset = offset),
    frames: frameClock,
  };
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) {
      now += 16;
      for (const f of [...frames]) f(now);
    }
  };
  const node = {};
  beforeEach(() => {
    frames = [];
    list.offset = 0;
    now = 0;
  });

  test("a mouse's drag past the start pulls, back inside lets the drag move the list, and the release springs back", () => {
    const os = createOverscroll(platform);
    let stopped = 0;
    const p = overscrollPointer(os, { metrics: platform.metrics, frames: frameClock, stopGlide: () => stopped++ });
    p.press();
    p.start(node, "vertical", false);
    p.move(100, 10, 10);
    expect(list.offset).toBeLessThan(0);
    expect(list.offset).toBeGreaterThan(-100);
    p.move(-20, 20, 20);
    expect(list.offset).toBe(20);
    expect(os.active(node)).toBe(false);
    p.move(200, 30, 30);
    p.end(1000);
    expect(stopped).toBe(1);
    tick(60);
    expect(list.offset).toBe(0);
    expect(frames).toHaveLength(0);
  });

  test("a finger's list follows once a frame; a glide that runs into the end bounces", () => {
    const os = createOverscroll(platform);
    const p = overscrollPointer(os, { metrics: platform.metrics, frames: frameClock, stopGlide: () => {} });
    p.start(node, "vertical", true);
    p.move(150, 0, 0);
    expect(list.offset).toBe(0);
    tick();
    expect(list.offset).toBeLessThan(0);
    p.end(16);
    tick(60);
    expect(list.offset).toBe(0);
    // A fling that a glide (moved here by hand) takes into the end.
    list.offset = 1900;
    p.start(node, "vertical", false);
    p.move(-10, 100, 100);
    p.move(-60, 110, 110);
    p.end(112);
    for (const at of [1950, 1990, 2000, 2000]) {
      list.offset = at;
      tick();
    }
    let most = 0;
    for (let i = 0; i < 60; i++) {
      tick();
      most = Math.max(most, list.offset - 2000);
    }
    expect(most).toBeGreaterThan(5);
    expect(list.offset).toBe(2000);
  });
});

describe("overscroll wheel", () => {
  type Area = OverscrollWheelArea<string>;
  let frames: ((t: number) => void)[] = [];
  let now = 0;
  const lists: Record<string, { content: number; viewport: number; offset: number }> = {};
  const page: Area = { node: "page", o: "vertical" };
  const rail: Area = { node: "rail", o: "horizontal" };
  let under: Area[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    frames = [];
    now = 1000;
    lists.page = { content: 3000, viewport: 1000, offset: 2000 };
    lists.rail = { content: 3000, viewport: 1000, offset: 0 };
    under = [rail, page];
  });
  afterEach(() => vi.useRealTimers());

  /** A page and a rail in it, the wheel's own scrolling played by hand, an event a frame. */
  const setup = () => {
    const os = createOverscroll<string>({
      metrics: (n) => ({ ...lists[n]! }),
      scrollTo: (n, _o, offset) => void (lists[n]!.offset = offset),
      frames: (fn) => {
        frames.push(fn);
        return () => void (frames = frames.filter((f) => f !== fn));
      },
    });
    const turn = overscrollWheel<string, Area>(os, { metrics: (n) => ({ ...lists[n]! }), on: () => true, has: () => true });
    const frame = (n = 1) => {
      for (let i = 0; i < n; i++) {
        now += 16;
        vi.advanceTimersByTime(16);
        for (const f of [...frames]) f(now);
      }
    };
    const wheel = (dx: number, dy: number, fingers: boolean | "either" = true) => {
      const took = turn(
        () => under,
        (a) => (Math.abs(dx) > Math.abs(dy) ? (a.o === "horizontal" ? dx : 0) : a.o === "vertical" ? dy : 0),
        fingers === "either" ? undefined : fingers,
        now,
      );
      if (!took && Math.abs(dy) >= Math.abs(dx)) lists.page!.offset = Math.min(2000, Math.max(0, lists.page!.offset + dy));
      frame();
      return took;
    };
    return { os, wheel, frame };
  };
  /** A momentum's deltas: from `speed` a frame down to 1, in whole pixels, as a system sends them. */
  const momentum = (speed: number) => {
    const out: number[] = [];
    for (let d = speed; d >= 1; d *= 0.95) out.push(Math.round(d));
    return out;
  };

  test("a momentum that runs into the end bounces there and is back long before its events stop", () => {
    const t = setup();
    lists.page!.offset = 1500;
    const seen = momentum(60).map((d) => (t.wheel(0, d), lists.page!.offset));
    const most = Math.max(...seen);
    expect(most).toBeGreaterThan(2005);
    expect(most).toBeLessThanOrEqual(2000 + 1000 * OVERSCROLL_LIMIT * 0.5 + 1);
    // One bounce: once back, the rest of the momentum moves nothing.
    const back = seen.indexOf(2000, seen.indexOf(most));
    expect(back - seen.indexOf(most)).toBeLessThan(40);
    expect(back).toBeLessThan(seen.length - 10);
    expect(seen.slice(back).every((o) => o === 2000)).toBe(true);
    expect(t.os.active("page")).toBe(false);
  });

  test("the fingers hold it past the end; let go, the momentum lets it spring back; a new push pulls again and a turn back scrolls", () => {
    const t = setup();
    for (let i = 0; i < 20; i++) t.wheel(0, 20 + (i % 3));
    const held = lists.page!.offset;
    expect(held).toBeGreaterThan(2060);
    for (const d of momentum(20).slice(0, 40)) t.wheel(0, d);
    expect(lists.page!.offset).toBe(2000);
    // An event that is two in one is still the momentum; two larger ones in a row are the fingers.
    t.wheel(0, 9);
    t.wheel(0, 2);
    expect(lists.page!.offset).toBe(2000);
    t.wheel(0, 20);
    t.wheel(0, 30);
    t.wheel(0, 40);
    expect(lists.page!.offset).toBeGreaterThan(2010);
    for (let i = 0; i < 6; i++) t.wheel(0, -40);
    expect(lists.page!.offset).toBeLessThan(2000);
    expect(t.os.active("page")).toBe(false);
  });

  test("a swipe down with a sideways wobble never moves the rail under it, and one along the rail never the page", () => {
    const t = setup();
    lists.page!.offset = 500;
    for (let i = 0; i < 20; i++) t.wheel(i % 4 === 3 ? -9 : -2, i % 4 === 3 ? 3 : 30);
    expect(lists.rail!.offset).toBe(0);
    expect(lists.page!.offset).toBeGreaterThan(500);
    t.frame(20);
    lists.page!.offset = 2000;
    for (let i = 0; i < 10; i++) t.wheel(i % 4 === 3 ? -3 : -30, i % 4 === 3 ? 9 : 2);
    expect(lists.rail!.offset).toBeLessThan(-20);
    expect(lists.page!.offset).toBe(2000);
    t.frame(60);
    expect(lists.rail!.offset).toBe(0);
  });

  test("a mouse's wheel, or one not told apart, stops at the end; over a list springing back it never pulls it on, and one back takes it home, then scrolls", () => {
    const t = setup();
    for (const fingers of [false, "either"] as const) for (let i = 0; i < 20; i++) expect(t.wheel(0, 40 + i, fingers)).toBe(false);
    // One event of a mouse's that looks like a trackpad's is not two in a row.
    for (let i = 0; i < 20; i++) expect(t.wheel(0, 40, i % 2 === 0)).toBe(false);
    expect(lists.page!.offset).toBe(2000);
    t.frame(12);
    for (let i = 0; i < 6; i++) t.wheel(0, 40 + (i % 2));
    t.frame(12);
    const out = lists.page!.offset;
    expect(out).toBeGreaterThan(2000);
    expect(t.wheel(0, 120, false)).toBe(true);
    expect(lists.page!.offset).toBeGreaterThan(2000);
    expect(lists.page!.offset).toBeLessThanOrEqual(out);
    // One back takes it home first, quicker than its spring; the next scrolls it.
    expect(t.wheel(0, -120, false)).toBe(true);
    t.frame(8);
    expect(lists.page!.offset).toBe(2000);
    expect(t.os.active("page")).toBe(false);
    expect(t.wheel(0, -120, false)).toBe(false);
    expect(lists.page!.offset).toBe(1880);
  });

  test("a trackpad's delta that a mouse may send too pulls as the others; a list that fits lets the one around it bounce", () => {
    const t = setup();
    for (let i = 0; i < 6; i++) t.wheel(0, 40, i === 3 ? "either" : true);
    const at = lists.page!.offset;
    expect(at).toBeGreaterThan(2040);
    t.frame(60);
    lists.inner = { content: 500, viewport: 500, offset: 0 };
    under = [{ node: "inner", o: "vertical" }, page];
    t.wheel(0, 40);
    t.wheel(0, 40);
    expect(lists.page!.offset).toBeGreaterThan(2005);
    expect(lists.inner.offset).toBe(0);
  });
});

describe("wheel fingers", () => {
  const of = (deltaY: number, wheelDeltaY?: number, deltaMode = 0) => wheelFingers({ deltaX: 0, deltaY, deltaMode, wheelDeltaY });

  test("a mouse's wheel is never a trackpad", () => {
    // Firefox: lines, and pixels when the page read those first; a page a notch.
    expect(of(3, -360, 1)).toBe(false);
    expect(of(54, -120)).toBe(false);
    expect(of(1, -120, 2)).toBe(false);
    // Chrome on Windows: a notch, at 125% too, and a fine wheel's parts of one, at three lines a notch and at one.
    expect(of(100, -120)).toBe(false);
    expect(of(80, -96)).toBe(false);
    for (let w = 1; w < 120; w++) for (const notch of [100, 100 / 3]) expect(of((w * notch) / 120, -w)).not.toBe(true);
    // Chrome on a Mac: whole notches beside accelerated pixels, and at 110%.
    for (const [d, w] of [[4.000244140625, 120], [11.995849609375, 120], [228, 240], [3.6365855823, 109]] as const) expect(of(d, -w)).toBe(false);
    // Safari on a Mac, as it sends them; a whole line may be either.
    for (const [d, w] of [[3.9996337890625, 11], [4.000244140625, 12], [11.995849609375, 35], [95.999755859375, 287], [227.9998779296875, 683]] as const) expect(of(d, -w)).toBe(false);
    expect(of(40, -120)).toBeUndefined();
  });

  test("a trackpad is told by a legacy delta that says the same as the pixels", () => {
    // A Mac, and Firefox on Windows: three times, sideways too.
    for (const d of [1, 2, 3, 7, 12, 20, 33, 200.5]) expect(of(d, Math.trunc(-3 * d))).toBe(true);
    expect(wheelFingers({ deltaX: -12, deltaY: 1, deltaMode: 0, wheelDeltaX: 36, wheelDeltaY: -3 })).toBe(true);
    // Chrome at another zoom: the same, but for the few that may be either.
    for (const zoom of [0.5, 0.75, 0.8, 0.9, 1.1, 1.25, 1.5, 2]) for (let n = 8; n < 40; n++) expect(of(n / zoom, Math.trunc((-3 * n) / zoom))).toBe(Math.trunc((3 * n) / zoom) % 120 ? true : undefined);
    // Chrome on Windows: the pixels themselves.
    expect(of(17.4, -17)).toBe(true);
  });

  test("nothing tells without a legacy delta, or by one too small", () => {
    expect(of(37)).toBeUndefined();
    expect(of(120)).toBeUndefined();
    expect(of(0.4, 0)).toBeUndefined();
    expect(of(2.4, -2)).toBeUndefined();
    expect(of(0, 0)).toBeUndefined();
  });
});
