// A held key's eased scroll trails its target by at most SCROLL_LAG steps (`trailAtMost`). The shared
// feature suite runs this adapter on a tree with no renderer, where every scroll lands at once, so the
// ease's start is checked here on a node whose renderer node is still on its way.
import { afterEach, describe, expect, test } from "vitest";
import { Config, type ElementNode } from "@solidtv/solid";
import { SCROLL_LAG } from "@tv-ui/core";
import { trailAtMost } from "../src/reveal";

const was = Config.animationsEnabled;
afterEach(() => void (Config.animationsEnabled = was));

/** A list on its way to `target` whose renderer node draws at `drawn`: its own `x` reads that, as while @solidtv/solid eases it. */
const list = (target: number, drawn: number, lng = { x: drawn }) =>
  ({
    rendered: true,
    _targetPosition: target,
    lng,
    get x() {
      return lng.x;
    },
  }) as unknown as ElementNode & { lng: { x: number }; _targetPosition: number };

describe("trailAtMost", () => {
  test("brings a scroll that trails further than SCROLL_LAG steps to that lag behind its next target", () => {
    Config.animationsEnabled = true;
    const node = list(-600, 0);
    trailAtMost(node, -800);
    expect(node.lng.x).toBe(-800 + SCROLL_LAG * 200);
  });
  test("counts a list one focus change sends on twice as one step, from where it drew before both", () => {
    Config.animationsEnabled = true;
    const node = list(-600, -400);
    trailAtMost(node, -650);
    node._targetPosition = -650;
    expect(node.lng.x).toBe(-650 + SCROLL_LAG * 50);
    // The margins after the reveal: 200 on from where it was going, which -400 trails by two steps.
    trailAtMost(node, -800);
    expect(node.lng.x).toBe(-400);
  });
  test("counts each key its own step, however many come before a frame is drawn", () => {
    Config.animationsEnabled = true;
    const node = list(0, 0);
    for (let to = -200; to >= -1000; to -= 200) {
      trailAtMost(node, to, true);
      node._targetPosition = to;
    }
    expect(node.lng.x).toBe(-1000 + SCROLL_LAG * 200);
  });
  test("leaves a scroll within the lag, one that turns back, and any while transitions are off", () => {
    Config.animationsEnabled = true;
    const near = list(-200, -100);
    trailAtMost(near, -400);
    expect(near.lng.x).toBe(-100);
    const back = list(-600, -300);
    trailAtMost(back, -400);
    expect(back.lng.x).toBe(-300);
    Config.animationsEnabled = false;
    const off = list(-600, 0);
    trailAtMost(off, -800);
    expect(off.lng.x).toBe(0);
  });
});
