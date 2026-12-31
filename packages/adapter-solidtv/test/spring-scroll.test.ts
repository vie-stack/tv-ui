// The spring scroll on a node whose renderer node is still on its way. The shared feature suite runs
// this adapter on a tree with no renderer, where every scroll lands at once, so the glide's frames are
// checked here: a list's eased scroll is written as @solidtv/solid's scrolling writes it (`trailAtMost`
// before the target), and the frames run on a clock the test gives.
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { Config, type ElementNode } from "@solidtv/solid";
import type { HostAdapter } from "@tv-ui/base";
import { trailAtMost } from "../src/reveal";
import { springScroll } from "../src/spring-scroll";

const was = Config.animationsEnabled;
const win = new EventTarget();
let frames: ((t: number) => void)[] = [];
let now = 0;

beforeAll(() => {
  Config.animationsEnabled = true;
  // The page's clock is the test's (what a key's time is read from).
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("window", win);
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => frames.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  springScroll({ settle: 700 })({} as HostAdapter);
});
afterAll(() => {
  Config.animationsEnabled = was;
  vi.unstubAllGlobals();
});

/** Runs the next frame, `ms` after the last. */
const frame = (ms = 16) => {
  now += ms;
  const run = frames;
  frames = [];
  run.forEach((cb) => cb(now));
};

type Node = ElementNode & { y: number; lng: { y: number; animateProp: (name: string, value: number) => void } };
/** A list at rest at 0, its renderer node with @solidtv/solid's `animateProp`. */
const list = (springScroll?: boolean | number) => {
  const lng = { y: 0, animateProp: (_: string, value: number) => void (lng.y = value) };
  return { rendered: true, y: 0, lng, flexDirection: "column", springScroll } as unknown as Node;
};

/** A key (real, or the wheel's untrusted arrow) that scrolls `node` to `to`, as @solidtv/solid's scrolling does. */
const press = async (node: Node, to: number, trusted = true) => {
  const e = new Event("keydown");
  if (trusted) Object.defineProperty(e, "isTrusted", { value: true });
  win.dispatchEvent(e);
  trailAtMost(node, to);
  node.y = to;
  // Its transition, here one that lands at once: the glide holds the node back where it drew.
  node.lng.animateProp("y", to);
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 1));
};

const run = (node: Node, ms: number) => {
  const out: number[] = [];
  for (let t = 0; t < ms; t += 16) {
    frame();
    out.push(node.lng.y);
  }
  return out;
};

describe("springScroll (adapter-solidtv)", () => {
  test("on a slow TV (100 ms frames, two keys a frame) the list stays within maxLag of its target, moves every frame with no throw, and rests within 500 ms of the last key", async () => {
    const node = list();
    let to = 0;
    const lags: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < 8; i++) {
      const before = node.lng.y;
      await press(node, (to -= 300));
      await press(node, (to -= 300));
      expect(node.lng.y).toBeCloseTo(before, 5);
      frame(100);
      ys.push(node.lng.y);
      lags.push(node.lng.y - to);
    }
    expect(Math.max(...lags)).toBeLessThanOrEqual(400 + 2 * 300);
    // A glide's first frame counts as 16 ms (it has no frame before it), so the pace of the keys holds
    // the list within the bound from the fourth frame of keys on (the renderer's spring: the third).
    for (const lag of lags.slice(3)) expect(lag).toBeLessThanOrEqual(400);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!).toBeLessThan(ys[i - 1]! - 0.5);
    let n = 0;
    while (node.lng.y !== to && n < 40) {
      frame(100);
      n++;
    }
    expect(n).toBeLessThanOrEqual(5);
    expect(node.lng.y).toBe(to);
  });

  test("a key's step glides to its target and rests on it without passing it", async () => {
    const node = list();
    await press(node, -300);
    const ys = run(node, 1500);
    expect(ys.at(-1)).toBe(-300);
    for (let i = 1; i < ys.length; i++) expect(ys[i]!).toBeLessThanOrEqual(ys[i - 1]!);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-300);
    // About 700 ms to rest; at 300 ms it is still on its way.
    expect(ys[18]!).toBeGreaterThan(-299);
    expect(ys.findIndex((y) => y === -300) * 16).toBeLessThan(1000);
  });

  test("a held key keeps it moving every frame, with no throw, and it rests on the last target", async () => {
    const node = list();
    const ys: number[] = [];
    for (let i = 1; i <= 8; i++) {
      await press(node, -300 * i);
      ys.push(...run(node, 100));
    }
    ys.push(...run(node, 2000));
    for (let i = 1; i < 8 * 7; i++) {
      expect(ys[i - 1]! - ys[i]!).toBeGreaterThan(0.5);
      expect(ys[i - 1]! - ys[i]!).toBeLessThan(150);
    }
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-2400);
    expect(ys.at(-1)).toBe(-2400);
  });

  test("a long frame moves it no further than two frames would", async () => {
    const node = list();
    await press(node, -300);
    run(node, 64);
    const a = node.lng.y;
    frame();
    const step = a - node.lng.y;
    const b = node.lng.y;
    frame(250);
    expect(b - node.lng.y).toBeLessThan(step * 2.5);
    run(node, 1500);
    expect(node.lng.y).toBe(-300);
  });

  test("the wheel's arrows, a list with springScroll={false} and a write of someone else keep the transition", async () => {
    const wheel = list();
    await press(wheel, -300, false);
    run(wheel, 100);
    expect(wheel.lng.y).toBe(-300);
    const off = list(false);
    await press(off, -300);
    run(off, 100);
    expect(off.lng.y).toBe(-300);
    const own = list(100);
    await press(own, -300);
    const fast = run(own, 300);
    expect(fast.at(-1)).toBe(-300);
    const dragged = list();
    await press(dragged, -300);
    run(dragged, 48);
    dragged.lng.y = -50;
    run(dragged, 200);
    expect(dragged.lng.y).toBe(-50);
  });
});
