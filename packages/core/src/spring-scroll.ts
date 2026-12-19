// Spring scroll: an opt-in motion for the scroll a remote's key gives a list. The default is a 250 ms
// ease per key. On a slow TV, whose frames run long while images decode, each key restarts that ease
// and a held key shows a still frame, then a jump, per key. A spring keeps its speed when a new key
// sends it on, so a held key glides; each frame moves it on at most `SPRING_SCROLL_MAX_STEP` ms, so a
// long frame never makes it jump; and it stops on its target instead of passing it. Plain math, read
// by each adapter's `springScroll` extension (the viestack adapter runs it on the renderer's spring).

/** How long a step of the spring scroll takes to come to rest: ms, or a preset. */
export type SpringScrollSettle = number | "soft" | "firm";

/** The presets' settle times in ms: `soft` glides, `firm` stops sooner. */
export const SPRING_SCROLL_PRESETS = { soft: 700, firm: 400 } as const;

/**
 * The most time, in ms, one frame moves a spring scroll on: two frames at 60 Hz. It follows the
 * device: a frame is capped only when it is also longer than twice the recent frames' average, so a
 * TV whose every frame is long keeps real time instead of gliding in slow motion.
 */
export const SPRING_SCROLL_MAX_STEP = 34;

/**
 * How far, in pixels, a held key's scroll may trail its target by default: about one row of a page.
 * See {@link springScrollChase}.
 */
export const SPRING_SCROLL_MAX_LAG = 400;

/** It stops when it is this many pixels from its target and moves slower than this many pixels a second. */
export const SPRING_SCROLL_PRECISION = 0.25;

/** A critically damped spring (no bounce), with unit mass. */
export interface SpringScrollSpring {
  stiffness: number;
  damping: number;
}

/**
 * The spring for a settle time: one step (a key's scroll from rest, a row's height or so) comes to
 * rest in about `settle` ms. Under 50 ms counts as 50.
 */
export function springScrollOf(settle: SpringScrollSettle = "soft"): SpringScrollSpring {
  const ms = typeof settle === "string" ? SPRING_SCROLL_PRESETS[settle] : settle;
  // A critically damped spring rests (to a quarter pixel, from a few hundred pixels) after about 14
  // times 1/w seconds: w = 14000 / ms. 700 ms is w = 20 and 400 ms is w = 35.
  const w = 14000 / Math.max(50, ms);
  return { stiffness: w * w, damping: 2 * w };
}

/** A spring scroll's state: where it is and how fast it goes, in pixels and pixels a second. */
export interface SpringScrollState {
  at: number;
  velocity: number;
  /** The recent frames' average interval in ms (0 until a frame is seen), for the cap. */
  pace?: number;
}

/** How fast a list's target moves while keys come: the last target, when it was set, and its speed in pixels a second. */
export interface SpringScrollPace {
  at: number;
  to: number;
  speed: number;
  /** What the last counted target was measured from, for the same key sending the list on again; none after one not counted. */
  last?: { to: number; speed: number; dt: number };
}

/**
 * Takes a new target `to` set at `now` (ms) into `pace`, and returns it: the speed of the targets keys
 * set one after another (0 after a pause of 400 ms or more). A key's target within 25 ms of the last
 * counted one (two keys in one long frame) is counted with the next: the move to it covers them.
 * `again`: the key counted last sends the list on again (to show a long grid, then to its row), so this
 * target takes the place of its first one, which the list never goes to.
 */
export function paceSpringScroll(pace: SpringScrollPace | undefined, to: number, now: number, again = false): SpringScrollPace {
  if (!pace) return { at: now, to, speed: 0, last: { to, speed: 0, dt: Infinity } };
  if (!again) {
    const dt = now - pace.at;
    pace.last = dt < 25 ? undefined : { to: pace.to, speed: pace.speed, dt };
    if (pace.last) pace.at = now;
  }
  if (!pace.last) return pace;
  const { to: from, speed, dt } = pace.last;
  const step = (Math.abs(to - from) * 1000) / dt;
  pace.speed = dt >= 400 ? 0 : speed ? (speed + step) / 2 : step;
  pace.to = to;
  return pace;
}

/**
 * The spring a held key's scroll runs, so that it never trails its target by more than `maxLag`
 * pixels: a critically damped spring that follows a target moving at `speed` trails it by
 * 2 * speed / w, so it takes w = 2 * speed / maxLag when that is stiffer than `spring` (it stays
 * critically damped: no bounce). A single key (speed 0) keeps `spring`. A stiffer spring also rests
 * sooner once the key is let go.
 */
export function springScrollChase(spring: SpringScrollSpring, speed: number, maxLag = SPRING_SCROLL_MAX_LAG): SpringScrollSpring {
  const w = spring.damping / 2;
  const chase = maxLag > 0 ? (2 * speed) / maxLag : 0;
  return chase > w ? { stiffness: chase * chase, damping: 2 * chase } : spring;
}

/**
 * Moves `state` on toward `to` by `ms` (at most {@link SPRING_SCROLL_MAX_STEP}, or twice the recent frames' average when that is more), as the renderer's
 * spring does: semi-implicit Euler in steps of at most 1/120 s, stopping on `to` rather than passing
 * it. Returns true once it rests on `to`.
 */
export function stepSpringScroll(state: SpringScrollState, to: number, spring: SpringScrollSpring, ms: number): boolean {
  const pace = state.pace ?? 0;
  let dt = Math.min(Math.max(SPRING_SCROLL_MAX_STEP, 2 * pace), Math.max(0, ms)) / 1000;
  // The average follows the frames after this one's cap was read, so a long frame is capped first.
  if (ms > 0 && ms < 1000) state.pace = pace ? pace + (ms - pace) * 0.2 : ms;
  let x = state.at;
  let v = state.velocity;
  while (dt > 0) {
    const h = Math.min(dt, 1 / 120);
    v += (-spring.stiffness * (x - to) - spring.damping * v) * h;
    const next = x + v * h;
    if ((next - to) * (x - to) < 0) {
      state.at = to;
      state.velocity = 0;
      return true;
    }
    x = next;
    dt -= h;
  }
  state.at = x;
  state.velocity = v;
  if (Math.abs(x - to) < SPRING_SCROLL_PRECISION && Math.abs(v) < SPRING_SCROLL_PRECISION) {
    state.at = to;
    state.velocity = 0;
    return true;
  }
  return false;
}
