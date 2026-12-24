import { expect, test } from "vitest";
import { DRAG_THRESHOLD, EVENT_AGE, INERTIA_SETTLE, INERTIA_TIME, LATE_EASE, RESAMPLE_AHEAD, RESAMPLE_DELAY, RESAMPLE_LATE, TRACK_SAMPLES, TOUCH_SLOP, VERTICAL_BIAS, createFingers, dragAxis, dragLock, dragOffset, eventTime, glideStart, inertia, keepSample, samplesAlong, PRESS_SAMPLES, TOUCH_INERTIA_TIME, VELOCITY_LEAST, isDrag, releaseVelocity, resample, snapScroll, trackSample, type DragSample } from ".";

const m = (offset: number) => ({ content: 2000, viewport: 1000, offset });

test("a press is a drag once it moves past the threshold, along the axis it moved most", () => {
  expect(DRAG_THRESHOLD).toBe(6);
  expect(isDrag(6, 0)).toBe(false);
  expect(isDrag(4, 4)).toBe(false);
  expect(isDrag(5, 5)).toBe(true);
  expect(isDrag(0, -7)).toBe(true);
  expect(dragAxis(10, 3)).toBe("horizontal");
  expect(dragAxis(-3, -10)).toBe("vertical");
});

test("a finger's swipe is sideways only when clearly so, and waits while nothing scrolls its way", () => {
  const both = () => true;
  const page = (axis: string) => axis === "vertical";
  expect(dragAxis(8, 7.7, VERTICAL_BIAS)).toBe("vertical");
  expect(dragAxis(16, 10, VERTICAL_BIAS)).toBe("horizontal");
  // Within the slop it is still a tap.
  expect(dragLock(TOUCH_SLOP, 0, true, both)).toBeUndefined();
  expect(dragLock(8.6, 7, true, both)).toBe("vertical");
  expect(dragLock(12, 3, true, both)).toBe("horizontal");
  // A mouse goes the way it moved most.
  expect(dragLock(8.6, 7, false, both)).toBe("horizontal");
  // Only the page scrolls: a sideways start waits, and goes its way past the slop along it.
  expect(dragLock(30, 4, true, page)).toBeUndefined();
  expect(dragLock(30, 10, true, page)).toBeUndefined();
  expect(dragLock(30, 11, true, page)).toBe("vertical");
  expect(dragLock(30, 60, true, () => false)).toBeUndefined();
});

test("of several fingers the newest drives, one that rests gives way to one that moves, and two that move never take turns", () => {
  const at = (clientX: number, clientY: number) => ({ clientX, clientY });
  const f = createFingers();
  expect(f.down(1, at(0, 0))).toBeUndefined();
  expect(f.move(1, at(0, 50))).toEqual({ drives: true });
  // A second one lands: it drives, and the first one's press ends where it was.
  expect(f.down(2, at(100, 0))).toEqual(at(0, 50));
  expect(f.move(2, at(100, 5)).drives).toBe(true);
  // The first moves on while the second rests: it takes over from where it was then.
  expect(f.move(1, at(0, 58))).toEqual({ drives: false });
  expect(f.move(1, at(0, 70))).toEqual({ drives: true, from: at(0, 50), ended: at(100, 5) });
  // Both move now: the one that drives goes on.
  expect(f.move(2, at(100, 90)).drives).toBe(false);
  expect(f.move(1, at(0, 80)).drives).toBe(true);
  // It lifts: the other drives once it moves past the slop from there.
  expect(f.up(1)).toBe(true);
  expect(f.move(2, at(100, 95)).drives).toBe(false);
  expect(f.move(2, at(100, 120))).toEqual({ drives: true, from: at(100, 90), ended: undefined });
  expect(f.up(2)).toBe(true);
  expect(f.ids()).toEqual([]);
  // A finger whose lift never came is forgotten, its press ended.
  f.down(3, at(1, 1));
  expect(f.clear()).toEqual(at(1, 1));
  expect(f.move(3, at(9, 90)).drives).toBe(false);
});

test("a drag follows the pointer 1:1 and waits at an end for it to come back", () => {
  expect(dragOffset(m(300), -100)).toBe(400);
  expect(dragOffset(m(300), 100)).toBe(200);
  expect(dragOffset(m(300), 500)).toBe(0);
  expect(dragOffset(m(300), -900)).toBe(1000);
  // A list the remote left past its end is not pulled back.
  expect(dragOffset(m(1100), -50)).toBe(1100);
  expect(dragOffset(m(1100), 50)).toBe(1050);
});

test("the release velocity reads the last 100 ms", () => {
  expect(releaseVelocity([])).toBe(0);
  expect(releaseVelocity([{ time: 0, at: 0 }])).toBe(0);
  const samples = [
    { time: 0, at: 0 },
    { time: 50, at: 500 },
    { time: 100, at: 520 },
    { time: 150, at: 570 },
  ];
  // From 50 ms (the oldest within 100 ms of 150) to 150 ms: 70 px in 100 ms.
  expect(releaseVelocity(samples)).toBeCloseTo(0.7);
  // A pointer that rested before it let go flings nothing.
  expect(releaseVelocity([...samples, { time: 400, at: 570 }])).toBe(0);
});

test("a flick handed over as one or a few moves has the speed of its samples from the press on", () => {
  // Down, one move 120 px away 40 ms later, lifted 8 ms after it.
  const one = [{ time: 1000, x: 0, y: 0 }, { time: 1040, x: 3, y: -120 }, { time: 1048, x: 3, y: -120 }];
  // The one move counts as RESAMPLE_DELAY (34) ms of moving at most.
  expect(releaseVelocity(samplesAlong(one, "vertical"))).toBeCloseTo(-120 / 48);
  expect(releaseVelocity(samplesAlong(one, "horizontal"))).toBeCloseTo(3 / 48);
  // The same flick in four moves is as fast.
  const four = [0, 1, 2, 3, 4].map((i) => ({ time: 1000 + i * 10, x: 0, y: -30 * i }));
  expect(releaseVelocity(samplesAlong([...four, { time: 1048, x: 0, y: -120 }], "vertical"))).toBeCloseTo(-120 / 48);
  // A finger that rested half a second, then flicked in one move: only the move's own time counts.
  expect(releaseVelocity([{ time: 0, at: 0 }, { time: 500, at: -60 }, { time: 508, at: -60 }])).toBeCloseTo(-60 / 42);
  // A steady finger's speed is exact wherever the window cuts its samples.
  for (const step of [8, 16, 30]) expect(releaseVelocity([...Array(20)].map((_, i) => ({ time: i * step, at: i * step * 2 })))).toBeCloseTo(2);
  // Events that share one moment: a speed, not an endless one.
  expect(releaseVelocity([{ time: 5, at: 0 }, { time: 5, at: 80 }])).toBeCloseTo(80 / VELOCITY_LEAST);
  // Down and up in one place, or a rest before the lift: none.
  expect(releaseVelocity([{ time: 0, at: 0 }, { time: 90, at: 0 }])).toBe(0);
  expect(releaseVelocity([{ time: 0, at: 0 }, { time: 30, at: 90 }, { time: 140, at: 90 }])).toBe(0);
  const kept: number[] = [];
  for (let i = 0; i < 50; i++) keepSample(kept, i);
  expect([kept.length, kept[0]]).toEqual([PRESS_SAMPLES, 50 - PRESS_SAMPLES]);
});

test("a glide starts at the last frame that moved the list, so its first step is one frame at 60 and at 120 Hz", () => {
  expect(glideStart(1016.7, 1000)).toBe(1000);
  expect(glideStart(1008.3, 1000)).toBe(1000);
  // Never no step, nor a jump after a long frame.
  expect(glideStart(1000, 1003)).toBe(996);
  expect(glideStart(1200, 1000)).toBe(1200 - RESAMPLE_DELAY);
});

test("a finger's fling slows as a phone's own scrolling does: 0.998 of its speed each millisecond, the same way at 60 and 120 Hz", () => {
  const g = inertia(3, 0, TOUCH_INERTIA_TIME);
  const speed = (t: number) => g.at(t + 1) - g.at(t);
  for (const t of [0, 200, 900]) expect(speed(t + 1) / speed(t)).toBeCloseTo(0.998, 4);
  // As far as v * 0.998 / (1 - 0.998): about 499 px for each px/ms.
  expect(g.at(g.duration) / 3).toBeGreaterThan(485);
  expect(g.at(g.duration) / 3).toBeLessThan(500);
});

test("a glide decays exponentially, then eases to rest on a whole pixel, about velocity times tau away", () => {
  const g = inertia(2, 100.3);
  expect(g.at(0)).toBe(0);
  // Exponential while fast: 2 px/ms falls to the settle speed after tau * ln(2 / 0.06).
  expect(g.at(INERTIA_TIME)).toBeCloseTo(2 * INERTIA_TIME * (1 - Math.exp(-1)));
  const end = g.at(g.duration);
  expect(Math.abs(end - (2 * INERTIA_TIME - (INERTIA_SETTLE * INERTIA_TIME) / 2))).toBeLessThan(0.5);
  expect(Number.isInteger(Math.round((100.3 + end) * 1e6) / 1e6)).toBe(true);
  expect(g.at(g.duration + 1000)).toBe(end);
  // About as long as the exponential's fall to a third of the settle speed.
  expect(g.duration).toBeGreaterThan(INERTIA_TIME * Math.log(2 / INERTIA_SETTLE) + INERTIA_TIME * 0.9);
  expect(g.duration).toBeLessThan(INERTIA_TIME * Math.log(2 / INERTIA_SETTLE) + INERTIA_TIME * 1.1);
  // Backwards, the same way.
  const back = inertia(-1, 50);
  expect(back.at(back.duration)).toBeLessThan(-INERTIA_TIME + 15);
  expect(Number.isInteger(Math.round((50 + back.at(back.duration)) * 1e6) / 1e6)).toBe(true);
});

test("a glide's speed falls smoothly to 0: no step at the switch to the ease nor at rest", () => {
  for (const [v, from] of [[3, 0], [0.5, 12.7], [-1.2, 400.5], [0.03, 1], [0.004, 3.2]] as const) {
    const g = inertia(v, from);
    const frames = Math.ceil(g.duration / 16.67);
    const steps: number[] = [];
    for (let i = 1; i <= frames; i++) steps.push(Math.abs(g.at(Math.min(i * 16.67, g.duration)) - g.at((i - 1) * 16.67)));
    // Each frame moves less than the one before, by about 5% or 0.05 px (no 0 and no jump).
    for (let i = 1; i < steps.length - 1; i++) {
      expect(steps[i]!).toBeLessThanOrEqual(steps[i - 1]! + 1e-9);
      expect(steps[i - 1]! - steps[i]!).toBeLessThan(Math.max(0.06 * steps[i - 1]!, 0.06));
    }
    // The last full frame moves a few hundredths of a pixel: it ends at rest, not mid-move.
    expect(steps[steps.length - 2]!).toBeLessThan(0.1);
  }
});

test("snap settles on the item start nearest to where inertia would carry the list, within the room", () => {
  const starts = [0, 400, 800, 1200, 1600];
  expect(snapScroll(m(380), starts, 0)).toBe(400);
  // 1 px/ms carries it 325 further: 705 is nearest 800.
  expect(snapScroll(m(380), starts, 1)).toBe(800);
  // Past the room, starts are kept to it: 1200 and 1600 become 1000.
  expect(snapScroll(m(900), starts, 2)).toBe(1000);
  expect(snapScroll(m(100), [], -1)).toBe(0);
});

test("a drag reads the pointer once a frame between two samples, so uneven touches move it evenly", () => {
  expect(resample([], 10)).toBeUndefined();
  expect(resample([{ time: 0, at: 5 }], 10)).toBe(5);
  // A finger at 1 px/ms whose touches come 16 ms apart, two in one frame and none in the next.
  const samples = [0, 16, 32, 48, 64].map((time) => ({ time, at: time }));
  // One interval (16 ms) behind the frame, on the line between the samples around it.
  expect(resample(samples, 60)).toBeCloseTo(44);
  expect(resample(samples, 76.7)).toBeCloseTo(60.7);
  // Frames 16.7 ms apart move it by 16.7 each, whenever the touches came.
  const at = [50, 66.7, 83.4].map((t) => resample(samples, t)!);
  expect(at[1]! - at[0]!).toBeCloseTo(16.7);
  expect(at[2]! - at[1]!).toBeCloseTo(16.7);
  // Past the newest sample it goes on at its speed, RESAMPLE_AHEAD ms at most, then waits.
  expect(resample(samples, 100)).toBeCloseTo(64 + RESAMPLE_AHEAD);
  // Before the first sample, it is where the press began.
  expect(resample(samples, 5)).toBe(0);
  // The delay is the samples' interval, at most RESAMPLE_DELAY.
  const slow = [0, 100, 200].map((time) => ({ time, at: time }));
  expect(resample(slow, 200)).toBeCloseTo(200 - RESAMPLE_DELAY);
});

test("touches the page got late, together, are read further back: a frame still lies between two of them", () => {
  // A finger at 1 px/ms, a touch made every 16 ms; the last two reached the page together after a long
  // frame, at 68 ms: 20 and 4 ms after they were made.
  const track: DragSample[] = [];
  for (const time of [0, 16, 32, 48, 64]) trackSample(track, time, time, time >= 48 ? 68 : time);
  // Read 16 ms and the 20 ms (eased to 18.4 by the newest) back: between two samples, not past the newest.
  expect(resample(track, 96)).toBeCloseTo(96 - 16 - 18.4);
  expect(96 - 16 - 18.4).toBeLessThan(64);
  // None late: one interval back, past the newest sample (it goes on RESAMPLE_AHEAD ms, then waits).
  expect(resample(track.map((s) => ({ time: s.time, at: s.at })), 96)).toBeCloseTo(64 + RESAMPLE_AHEAD);
});

test("a drag's track keeps its latest samples and how late they came, risen at once and eased down, so each frame reads a later time", () => {
  const track: DragSample[] = [];
  trackSample(track, 0, 0, 2);
  trackSample(track, 16, 16, 40);
  for (let time = 32; time < 32 + 16 * TRACK_SAMPLES; time += 16) trackSample(track, time, time, time + 1);
  expect(track.length).toBe(TRACK_SAMPLES);
  // 24 ms late at 16 ms, then LATE_EASE of each 16 ms less: 1.6 a sample, never below how late each came.
  // The track holds the samples at 32 ms on (the third on): the k-th is 16 * (k - 1) ms after the 24.
  track.forEach((s, i) => expect(s.late).toBeCloseTo(Math.max(1, 24 - 16 * LATE_EASE * (i + 1))));
  // Each frame reads a later time than the one before: the list never stands still or steps back.
  let before = -Infinity;
  for (let frame = 100; frame < 200; frame += 16.7) {
    const t = track.filter((s) => s.time <= frame - 16);
    const at = resample(t, frame)!;
    expect(at).toBeGreaterThanOrEqual(before);
    before = at;
  }
});

test("moves a browser hands over a frame or more late keep a frame's place between two of them: even steps", () => {
  // A pointer at 1 px/ms whose moves are made 33 ms apart and each reach the page 40 ms after it was
  // made (a browser that hands them over before a frame, later than the frame's own work).
  const made = (j: number) => j * 33;
  const steps: number[] = [];
  let before: number | undefined;
  for (let frame = 200; frame < 400; frame += 16.7) {
    const track: DragSample[] = [];
    for (let j = 0; made(j) + 40 <= frame; j++) trackSample(track, made(j), made(j), made(j) + 40);
    const at = resample(track, frame)!;
    if (before !== undefined) steps.push(at - before);
    before = at;
  }
  // Read 40 + 33 ms back, between two moves: the pointer's 16.7 px each frame, none still, none twice.
  for (const step of steps) expect(step).toBeCloseTo(16.7, 0);
  // Never more than RESAMPLE_LATE + RESAMPLE_DELAY behind.
  const far: DragSample[] = [];
  for (let j = 0; j < 8; j++) trackSample(far, j * 16, j * 16, j * 16 + 500);
  expect(resample(far, 1000)).toBeCloseTo(far[far.length - 1]!.at + RESAMPLE_AHEAD);
  expect(RESAMPLE_LATE + RESAMPLE_DELAY).toBeLessThan(120);
});

test("an event's own time is taken when it is on the page's clock, else now", () => {
  // Made 30 ms ago: its own time.
  expect(eventTime(970, 1000)).toBe(970);
  // None, 0, older than EVENT_AGE (an epoch time), or after now: now.
  expect(eventTime(undefined, 1000)).toBe(1000);
  expect(eventTime(0, 1000)).toBe(1000);
  expect(eventTime(1000 - EVENT_AGE - 1, 1000)).toBe(1000);
  expect(eventTime(1_700_000_000_000, 1000)).toBe(1000);
  expect(eventTime(1001, 1000)).toBe(1000);
});

test("a glide makes up how far the content is behind the finger, its speed still only falling", () => {
  const path = inertia(1, 100, 500, 16);
  const plain = inertia(1, 100, 500);
  // It rests where it would from where the finger let go, on a whole pixel.
  expect(path.at(path.duration) - 16).toBeCloseTo(plain.at(plain.duration));
  let before = Infinity;
  for (let t = 16; t <= path.duration; t += 16) {
    const step = path.at(t) - path.at(t - 16);
    expect(step).toBeLessThanOrEqual(before + 1e-9);
    before = step;
  }
});
