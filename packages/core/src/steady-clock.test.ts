import { describe, expect, test } from "vitest";
import { createSteadyClock } from "./steady-clock";

const TICK = 1000 / 60;

/** The clock's time for each frame, given the gaps before them. */
function run(count: number, gap: (i: number) => number) {
  const clock = createSteadyClock();
  let told = 0;
  return Array.from({ length: count }, (_, i) => {
    told += gap(i);
    return { told, time: clock(told) };
  });
}
const steps = (frames: { time: number }[]) => frames.slice(1).map((f, i) => f.time - frames[i]!.time);
const at50 = (i: number) => (i % 5 === 4 ? 2 * TICK : TICK);

describe("createSteadyClock", () => {
  for (const [name, gap] of [
    ["60 Hz", () => TICK],
    ["50 Hz", () => 20],
    ["30 Hz", () => 2 * TICK],
    ["every third frame twice as long", (i: number) => (i % 3 === 2 ? 2 * TICK : TICK)],
    ["single frames dropped", (i: number) => (i % 17 === 5 || i % 23 === 11 ? 2 * TICK : TICK)],
    ["a stall", (i: number) => (i === 60 ? 400 : TICK)],
  ] as const)
    test(`keeps to the frames' own times: ${name}`, () => {
      for (const f of run(200, gap)) expect(f.time).toBe(f.told);
    });

  test("50 pictures a second told at 60: 20 ms a picture after three rounds, with no drift in ten minutes", () => {
    const frames = run(30000, at50);
    for (const step of steps(frames.slice(20))) expect(step).toBeCloseTo(20, 5);
    for (const f of frames) expect(Math.abs(f.told - f.time)).toBeLessThan(8);
  });

  /** A 50 Hz screen as a TV tells it: each picture's time is the last tick of 60 Hz before it, plus `late(i)`; `lost(i)` pictures are missed before it. */
  function tv(count: number, late: (i: number) => number = () => 0, lost: (i: number) => number = () => 0, rate = 50) {
    let picture = 0;
    const told = Array.from({ length: count }, (_, i) => Math.floor(((picture += 1 + lost(i)) * 1000) / rate / TICK + 1e-6) * TICK + late(i));
    return run(count, (i) => told[i]! - (told[i - 1] ?? 0));
  }
  /** A repeatable number from -1 to 1 for each `i`. */
  const noise = (i: number) => (Math.sin(i * 127.1 + 1) * 43758.5453) % 1;

  for (const [name, frames] of [
    ["one frame told 15 ms late, the next 2 ms after it", () => tv(400, (i) => (i === 203 ? 15 : 0))],
    ["two late frames in a row", () => tv(400, (i) => (i === 203 ? 16 : i === 204 ? 12 : 0))],
    ["a late frame every 2 s, and every time up to 1.5 ms off", () => tv(3000, (i) => noise(i) * 1.5 + (i % 100 === 63 ? 12 : 0))],
    ["one picture lost", () => tv(400, undefined, (i) => (i === 203 ? 1 : 0))],
    ["a picture lost every 5 s", () => tv(3000, undefined, (i) => (i % 250 === 203 ? 1 : 0))],
    ["a screen a little under 50", () => tv(3000, undefined, undefined, 49.95)],
    ["a screen a little over 50", () => tv(3000, undefined, undefined, 50.05)],
  ] as const)
    test(`goes on evenly, steps within 4%: ${name}`, () => {
      const all = frames();
      for (const step of steps(all.slice(40))) expect(Math.abs(step - 20)).toBeLessThanOrEqual(0.81);
      // And it makes up what it lost: near the frames' times again at the end.
      const end = all.slice(-5);
      expect(Math.abs(end.reduce((sum, f) => sum + f.told - f.time, 0) / 5)).toBeLessThan(9);
    });

  test("a screen known for 50 is taken up again at the first long frame of the next pass", () => {
    // A pass, a rest (60 a second: nothing is drawn), a pass.
    const frames = run(700, (i) => (i < 300 || i >= 450 ? at50(i) : TICK));
    const pass = steps(frames.slice(450));
    expect(pass.slice(0, 4).every((step) => step < 21)).toBe(true);
    for (const step of pass.slice(4)) expect(Math.abs(step - 20)).toBeLessThanOrEqual(0.81);
  });

  test("a stall while it is even goes on by the time it took, and it stays even", () => {
    const frames = run(400, (i) => (i === 200 ? 400 : at50(i)));
    const all = steps(frames.slice(20));
    expect(all.filter((step) => Math.abs(step - 20) > 0.81)).toHaveLength(1);
    expect(Math.abs(frames[399]!.told - frames[399]!.time)).toBeLessThan(12);
  });

  test("back at 60 a second it glides to the frames' own times and never goes back", () => {
    const frames = run(300, (i) => (i < 100 ? at50(i) : TICK));
    for (const step of steps(frames)) expect(step).toBeGreaterThanOrEqual(TICK - 2.01);
    for (const f of frames.slice(130)) expect(f.time).toBe(f.told);
  });

  test("asked twice for one frame, it gives the same time", () => {
    const clock = createSteadyClock();
    for (let i = 0, told = 0; i < 100; i++) expect(clock((told += at50(i)))).toBe(clock(told));
  });
});
