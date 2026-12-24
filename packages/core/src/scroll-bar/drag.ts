// The arithmetic of drag scrolling (when a press becomes a drag, and which way: ../swipe): where the content goes while it
// follows the pointer, how fast it was going on release, how far its glide carries it, and the item a
// snapping list settles on. Pure; part of `@tv-ui/core/scroll-bar`.
import type { Orientation } from "../list";
import { maxScroll, type ScrollMetrics } from "./index";

export * from "../swipe";
export * from "./fingers";

/**
 * The offset while a drag follows the pointer 1:1: the offset at the press (`start.offset`) moved
 * back by how far the pointer moved along the axis (`moved`), kept within the scroll room (or where
 * the list already was past an end). The content stays under the pointer: past an end it waits there
 * until the pointer comes back.
 */
export function dragOffset(start: ScrollMetrics, moved: number): number {
  const low = Math.min(0, start.offset);
  const high = Math.max(maxScroll(start), start.offset);
  return Math.min(high, Math.max(low, start.offset - moved));
}

/** A pointer position along the drag's axis, at a time in milliseconds. */
export interface DragSample {
  time: number;
  at: number;
  /**
   * How long after `time` the page got it, in milliseconds (the event's own time, `eventTime`, to the
   * moment its handler ran): touches held back by a long frame reach the page late, together, and a
   * browser that hands its moves over just before a frame hands each over a little late. In a drag's
   * track ({@link trackSample}) the most any of its samples so far was, less {@link LATE_EASE} of the time since.
   */
  late?: number;
}

/** How many of a drag's latest samples its track keeps for {@link resample}. */
export const TRACK_SAMPLES = 8;

/**
 * How fast, in milliseconds a millisecond, the delay a drag's track was read at comes down again after
 * samples that came late (a long frame's): a tenth, so each frame reads a little more than a frame
 * later than the one before, never an earlier time, and a drag a hitch slowed is back to its own delay
 * within about a second.
 */
export const LATE_EASE = 0.1;

/**
 * Adds a sample to a drag's track, the samples {@link resample} reads each frame: the pointer at `at`,
 * made at `time` (its event's, {@link eventTime}) and handled at `now`. The track keeps the latest
 * {@link TRACK_SAMPLES}, and each sample the most any sample of the drag was late, less
 * {@link LATE_EASE} of the time since: the delay `resample` reads at rises at once and comes down
 * slowly. A delay that went down at once and up again would read backwards in time for a frame, and
 * the list would stand still, then catch up.
 */
export function trackSample(track: DragSample[], time: number, at: number, now: number): void {
  const prev = track[track.length - 1];
  const before = prev ? (prev.late || 0) - Math.max(0, time - prev.time) * LATE_EASE : 0;
  track.push({ time, at, late: Math.max(now - time, before, 0) });
  if (track.length > TRACK_SAMPLES) track.shift();
}

/** How old, in milliseconds, an event's own `timeStamp` may be for {@link eventTime} to take it. */
export const EVENT_AGE = 1000;

/**
 * When a pointer or touch event was made, on `performance.now`'s clock (the frames'): its own
 * `timeStamp`, which the browser sets when the finger or the mouse moved, not when the page's script
 * got to it. A phone keeps a finger's touches while a frame's work runs (a picture's upload) and hands
 * them over together after it: timed when they are handled, they all fall at one moment, and a drag
 * that follows them steps unevenly (one frame short, the next twice as far, even backwards).
 * `now` where the event has no time of its own on that clock (none, 0, an old engine's epoch time, or
 * one past `now`).
 */
export function eventTime(timeStamp: number | undefined, now: number): number {
  return timeStamp !== undefined && timeStamp > 0 && timeStamp > now - EVENT_AGE && timeStamp <= now ? timeStamp : now;
}

/**
 * The most, in milliseconds, a drag reads the pointer behind the frame for the interval between its
 * samples, so the frame's place lies between two samples.
 */
export const RESAMPLE_DELAY = 34;

/**
 * The most, in milliseconds, a drag reads the pointer further back for samples that reach the page
 * late (`late`), on top of {@link RESAMPLE_DELAY}: four frames. A browser that hands its touches or its
 * mouse's moves over a frame or more after they were made (one that hands them over just before a
 * frame, then later than the frame's own work) still has a frame's place between two of them; read
 * at most {@link RESAMPLE_DELAY} back in all, the place fell past the newest one in every other
 * frame, and the list moved, stood still and moved again (and a renderer that puts a still layer on
 * whole pixels drew it back and forth).
 */
export const RESAMPLE_LATE = 67;

/** The most, in milliseconds, a drag's place runs on past its newest sample, at that sample's speed. */
export const RESAMPLE_AHEAD = 8;

/**
 * Where the pointer was along the drag's axis at `time`, read once a frame from its samples (oldest
 * first), so the content moves as evenly as the finger did: a phone's browser sends its touches on no
 * frame's beat, two in one frame and none in the next, and a list moved to the newest one moves 0, 2
 * and 1 steps a frame while the finger moves 1. It reads the pointer one sample interval back (the
 * mean of the last few, at most {@link RESAMPLE_DELAY}), between the two samples around that time,
 * or past the newest at its speed for at most {@link RESAMPLE_AHEAD} ms. Samples the page got late
 * (`late`: touches a phone hands over together after a long frame, moves a browser hands over a frame
 * late; the newest sample's) make it read that much further back, at most {@link RESAMPLE_LATE} more,
 * so a frame still lies between two of them. The times are any clock's, the same for the
 * samples and `time`. `undefined` without a sample.
 */
export function resample(samples: readonly DragSample[], time: number): number | undefined {
  const n = samples.length;
  const last = samples[n - 1];
  if (!last) return undefined;
  if (n === 1) return last.at;
  // The samples' mean interval over the last few: one that comes early or late barely changes it.
  const first = samples[Math.max(0, n - 8)]!;
  // How late the page got them (`late`, the most so far in a drag's track): touches handed over after a long frame.
  const t = time - Math.min(RESAMPLE_LATE, last.late || 0) - Math.min(RESAMPLE_DELAY, (last.time - first.time) / (n - 1 - Math.max(0, n - 8)));
  if (t <= samples[0]!.time) return samples[0]!.at;
  let i = n - 1;
  while (i > 0 && samples[i]!.time > t) i--;
  const a = samples[i === n - 1 ? n - 2 : i]!;
  const b = samples[i === n - 1 ? n - 1 : i + 1]!;
  const dt = b.time - a.time;
  // Two samples closer than a few ms tell no speed to go on at.
  if (dt <= 0 || (i === n - 1 && dt < 4)) return b.at;
  // Past the newest sample it goes on at its speed, a little way only.
  const at = Math.min(t, b.time + (i === n - 1 ? RESAMPLE_AHEAD : 0));
  return a.at + ((b.at - a.at) * (at - a.time)) / dt;
}

/** How far back, in milliseconds, the release velocity looks. */
export const VELOCITY_WINDOW = 100;

/** The least time, in milliseconds, a release's speed is read over: a flick whose events share one moment is not endless. */
export const VELOCITY_LEAST = 16;

/**
 * The pointer's velocity at release, in pixels per millisecond along the axis: how far it went in the
 * last `window` ms before the newest sample. A pointer that sent nothing for a while stood still: the
 * sample that comes after counts as at most {@link RESAMPLE_DELAY} ms of moving, so a flick a phone hands
 * over as one move keeps its speed. 0 with one sample, or when the pointer rested before it let go.
 */
export function releaseVelocity(samples: readonly DragSample[], window = VELOCITY_WINDOW): number {
  const last = samples[samples.length - 1];
  if (!last) return 0;
  const since = last.time - window;
  let i = samples.length - 1;
  while (i > 0 && samples[i - 1]!.time >= since) i--;
  let { time, at } = samples[i]!;
  const before = samples[i - 1];
  if (before && time > since) {
    // The move into the window: the part of it made there.
    const began = Math.max(before.time, time - RESAMPLE_DELAY);
    const from = Math.max(began, since);
    at -= ((at - before.at) * (time - from)) / (time - began);
    time = from;
  }
  return (last.at - at) / Math.max(VELOCITY_LEAST, last.time - time);
}

/** Where a press's pointer was at `time`, along both axes, from where it came down: a drag's samples before its axis is told. */
export interface PressSample {
  time: number;
  x: number;
  y: number;
}

/** How many of a press's samples a drag keeps for {@link releaseVelocity}. */
export const PRESS_SAMPLES = 32;

/** Adds a sample to `samples`, keeping the last {@link PRESS_SAMPLES}. */
export function keepSample<S>(samples: S[], sample: S): void {
  samples.push(sample);
  if (samples.length > PRESS_SAMPLES) samples.shift();
}

/** A press's samples along the axis its drag took: from the finger coming down, so a flick of one move has a speed. */
export const samplesAlong = (press: readonly PressSample[], o: Orientation): DragSample[] =>
  press.map((s) => ({ time: s.time, at: o === "vertical" ? s.y : s.x }));

/**
 * When a glide or a spring whose first frame is `time` began: at `since`, the last frame that moved the
 * list (else the release), so its first step is as long as the screen's own frame at any refresh rate
 * (60 or 120 Hz), and never none nor a jump after a long frame.
 */
export const glideStart = (time: number, since: number): number => Math.min(time - 4, Math.max(time - RESAMPLE_DELAY, since));

/** The time constant of inertia, in milliseconds: the speed falls to 37% after it. */
export const INERTIA_TIME = 325;

/**
 * The time constant of a finger's fling, in milliseconds: a phone's own scrolling slows by about 0.2%
 * a millisecond (0.998 per ms), so a flick glides on further than a mouse's drag does.
 */
export const TOUCH_INERTIA_TIME = 500;

/**
 * The speed (pixels per millisecond: about one stage pixel a frame) under which a glide stops
 * slowing down exponentially and eases to rest: its speed then falls evenly to 0.
 */
export const INERTIA_SETTLE = 0.06;

/** Where a glide is along its axis, and when it ends. */
export interface Inertia {
  /** How far (pixels, signed as the velocity) the glide has carried the content `elapsed` ms after the release. */
  at(elapsed: number): number;
  /** When it comes to rest, in milliseconds after the release. */
  duration: number;
}

/**
 * The glide after a release at `velocity` (pixels per millisecond, not 0) from offset `from`. Its
 * speed decays exponentially (falling to 37% each `tau` ms) down to {@link INERTIA_SETTLE}, then falls
 * evenly to 0 at the same deceleration, so it never stops while still moving: it travels about
 * `velocity * tau` in all. Its end is moved by under half a pixel so that it rests on a whole pixel
 * (`from` plus the distance), where a renderer that draws a still list on whole pixels has nothing
 * left to snap. `behind` is how far the content still is from `from` at the release (a finger's list
 * follows it a sample behind, `resample`): the glide makes that up too, a quarter of `tau` its time
 * constant, so the content's speed still only falls and it rests where it would from `from`.
 */
export function inertia(velocity: number, from = 0, tau = INERTIA_TIME, behind = 0): Inertia {
  const sign = Math.sign(velocity);
  const v = Math.abs(velocity);
  // Exponential while faster than the settle speed (none if the release was slower), for `t1` ms.
  const settle = Math.min(v, INERTIA_SETTLE);
  const t1 = tau * Math.log(v / settle);
  const d1 = (v - settle) * tau;
  // Then the speed falls evenly to 0 over about `settle * tau / 2` pixels, ending on a whole pixel.
  const tail = (settle * tau) / 2;
  const d2 = tail > 1 ? sign * (Math.round(from + sign * (d1 + tail)) - from) - d1 : tail;
  const t2 = (2 * d2) / settle;
  const duration = t1 + t2;
  return {
    duration,
    at: (elapsed) =>
      sign *
        (elapsed < t1
          ? v * tau * (1 - Math.exp(-elapsed / tau))
          : elapsed < duration
            ? d1 + settle * (elapsed - t1) * (1 - (elapsed - t1) / (2 * t2))
            : d1 + d2) +
      (behind && (elapsed < duration ? behind * (1 - Math.exp((-4 * elapsed) / tau)) : behind)),
  };
}

/**
 * The offset a snapping list settles on: of the items' starts (`starts`, in content coordinates,
 * each kept within the scroll room), the one nearest to where inertia would carry the content.
 */
export function snapScroll(metrics: ScrollMetrics, starts: readonly number[], velocity: number, tau = INERTIA_TIME): number {
  const max = maxScroll(metrics);
  const aim = metrics.offset + velocity * tau;
  let best = Math.min(max, Math.max(0, aim));
  let distance = Infinity;
  for (const s of starts) {
    const at = Math.min(max, Math.max(0, s));
    if (Math.abs(at - aim) < distance) [best, distance] = [at, Math.abs(at - aim)];
  }
  return best;
}
