import { describe, expect, test, vi } from "vitest";
import { PULL_MAX, createPullToRefresh, pullFor, pullPointer, pullShown, type PullPhase, type PullToRefreshPlatform } from ".";

/** A frame clock the test steps by hand, 16 ms a frame. */
function clock() {
  const callbacks = new Set<(time: number) => void>();
  let time = 0;
  return {
    frames(callback: (time: number) => void) {
      callbacks.add(callback);
      return () => void callbacks.delete(callback);
    },
    step(n = 1) {
      for (let i = 0; i < n; i++) {
        time += 16;
        for (const c of [...callbacks]) c(time);
      }
    },
    get running() {
      return callbacks.size;
    },
    get time() {
      return time;
    },
  };
}

function machine(options: Partial<PullToRefreshPlatform> = {}) {
  const c = clock();
  const changes: [number, PullPhase][] = [];
  let busy = false;
  const start = vi.fn();
  const m = createPullToRefresh({
    threshold: () => 100,
    frames: c.frames,
    change: (shown, phase) => changes.push([shown, phase]),
    start,
    busy: () => busy,
    ...options,
  });
  return { m, c, changes, start, setBusy: (on: boolean) => (busy = on) };
}

describe("pullShown", () => {
  test("follows the pointer 1 for 1 at first, then less and less, never past max", () => {
    expect(pullShown(0, 250)).toBe(0);
    expect(pullShown(-10, 250)).toBe(0);
    expect(pullShown(1, 250)).toBeCloseTo(1, 1);
    let last = 0;
    let step = Infinity;
    for (let pull = 20; pull <= 2000; pull += 20) {
      const shown = pullShown(pull, 250);
      expect(shown).toBeGreaterThan(last);
      expect(shown - last).toBeLessThanOrEqual(step + 1e-9);
      step = shown - last;
      last = shown;
    }
    expect(last).toBeLessThan(250);
  });

  test("pullFor turns it around", () => {
    for (const pull of [1, 50, 100, 300, 900]) expect(pullFor(pullShown(pull, 250), 250)).toBeCloseTo(pull, 6);
    expect(pullFor(0, 250)).toBe(0);
  });

  test("the threshold takes a pull of about 1.7 times it at the default max", () => {
    const pull = pullFor(100, 100 * PULL_MAX);
    expect(pull).toBeGreaterThan(160);
    expect(pull).toBeLessThan(170);
  });
});

describe("createPullToRefresh", () => {
  test("a pull short of the threshold springs back to rest, every frame closer, and refreshes nothing", () => {
    const { m, c, changes, start } = machine();
    expect(m.begin()).toBe(true);
    m.move(60);
    expect(m.phase()).toBe("pull");
    const at = m.shown();
    expect(at).toBeGreaterThan(40);
    m.end();
    expect(m.phase()).toBe("settle");
    changes.length = 0;
    c.step(60);
    const shown = changes.map(([s]) => s);
    for (let i = 1; i < shown.length; i++) expect(shown[i]!).toBeLessThan(shown[i - 1]!);
    expect(m.phase()).toBe("idle");
    expect(m.shown()).toBe(0);
    expect(start).not.toHaveBeenCalled();
    expect(c.running).toBe(0);
  });

  test("past the threshold it is armed; back under it, not; let go armed, it refreshes and holds until the app is done", () => {
    const { m, c, start, setBusy } = machine({ hold: () => 80 });
    m.begin();
    m.move(400);
    expect(m.phase()).toBe("armed");
    expect(m.shown()).toBeGreaterThanOrEqual(100);
    expect(m.shown()).toBeLessThan(100 * PULL_MAX);
    m.move(100);
    expect(m.phase()).toBe("pull");
    m.move(400);
    start.mockImplementation(() => setBusy(true));
    m.end();
    expect(start).toHaveBeenCalledTimes(1);
    expect(m.phase()).toBe("refreshing");
    c.step(80);
    expect(m.shown()).toBe(80);
    expect(c.running).toBe(0);
    // A new pull while it refreshes is no pull.
    expect(m.begin()).toBe(false);
    m.move(300);
    expect(m.shown()).toBe(80);
    setBusy(false);
    m.update();
    expect(m.phase()).toBe("settle");
    c.step(80);
    expect(m.phase()).toBe("idle");
    expect(m.shown()).toBe(0);
  });

  test("a refresh that is done at once (no promise) springs back at once", () => {
    const { m, c, start } = machine();
    m.begin();
    m.move(400);
    m.end();
    expect(start).toHaveBeenCalledTimes(1);
    expect(m.phase()).toBe("settle");
    c.step(80);
    expect(m.phase()).toBe("idle");
  });

  test("a canceled pull never refreshes", () => {
    const { m, start } = machine();
    m.begin();
    m.move(400);
    m.end(true);
    expect(start).not.toHaveBeenCalled();
    expect(m.phase()).toBe("settle");
  });

  test("a press that catches the spring back goes on from where the page shows", () => {
    const { m, c } = machine();
    m.begin();
    m.move(80);
    m.end();
    c.step(3);
    const at = m.shown();
    expect(at).toBeGreaterThan(0);
    m.begin();
    expect(c.running).toBe(0);
    m.move(0);
    expect(m.shown()).toBeCloseTo(at, 6);
    m.move(10);
    expect(m.shown()).toBeGreaterThan(at);
  });

  test("refresh() and the app's busy() show the indicator held without a pull; reduced motion lands at once", () => {
    const { m, c, start, setBusy } = machine({ reduced: () => true });
    start.mockImplementation(() => setBusy(true));
    m.refresh();
    expect(start).toHaveBeenCalledTimes(1);
    expect(m.shown()).toBe(100);
    m.refresh();
    expect(start).toHaveBeenCalledTimes(1);
    setBusy(false);
    m.update();
    expect(m.shown()).toBe(0);
    expect(m.phase()).toBe("idle");
    // The app turns busy by itself (its `refreshing` prop): it shows, and nothing is started.
    setBusy(true);
    m.update();
    expect(m.phase()).toBe("refreshing");
    expect(start).toHaveBeenCalledTimes(1);
    expect(c.running).toBe(0);
  });
});

describe("pullPointer", () => {
  test("a mouse's moves go on as they come; a finger's once a frame, the last place at the end", () => {
    const c = clock();
    const moves: number[] = [];
    const end = vi.fn();
    const p = pullPointer(c.frames);
    p.start({ move: (at) => moves.push(at), end }, false);
    p.move(10, 0, 0);
    p.move(20, 0, 0);
    expect(moves).toEqual([10, 20]);
    p.end();
    expect(end).toHaveBeenCalledWith(false);
    expect(p.active()).toBe(false);

    moves.length = 0;
    p.start({ move: (at) => moves.push(at), end }, true);
    p.move(10, c.time, c.time);
    p.move(30, c.time + 5, c.time + 5);
    expect(moves).toEqual([]);
    c.step(1);
    expect(moves.length).toBe(1);
    p.end(true);
    expect(end).toHaveBeenLastCalledWith(true);
    expect(c.running).toBe(0);
  });
});
