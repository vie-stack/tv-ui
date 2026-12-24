// Overscroll: a list pulled past its start or end by the pointer (a finger, a mouse's drag, a
// trackpad), which shows empty room there and springs back on release, as a rubber band does. The
// arithmetic (how far the content goes for how far the pointer pulls, the spring that brings it back)
// and the state each adapter's opt-in `overscroll` extension keeps per list. Pure: the adapter gives
// it a list's metrics, a way to move a list and a frame clock.
import type { Orientation } from "../list";
import { canScroll, dragOffset, glideStart, keepSample, maxScroll, releaseVelocity, resample, trackSample, type DragSample, type ScrollMetrics } from "../scroll-bar";

/** The most a list goes past its end, as a share of its view: the rubber band's limit. */
export const OVERSCROLL_LIMIT = 0.25;

/** How stiff the rubber band is: the share of the pointer's first pixels past the end that move the content. */
export const OVERSCROLL_RESISTANCE = 0.55;

/**
 * How fast the content springs back, per millisecond (a critically damped spring's angular
 * frequency): about 500 ms from a full pull to rest, with no swing past the end.
 */
export const OVERSCROLL_SPRING = 0.014;

/** How long, in milliseconds, after a trackpad's last event past the end the content springs back. */
export const OVERSCROLL_WHEEL_IDLE = 120;

/** The share of the limit a glide that runs into the end bounces out at most. */
export const OVERSCROLL_BOUNCE = 0.5;

/**
 * How far the content shows past the end when the pointer pulled it `past` pixels beyond it (signed:
 * negative before the start): the further it pulls, the less each pixel moves the content, which never
 * goes beyond `viewport * limit`.
 */
export function overscrollResist(past: number, viewport: number, limit = OVERSCROLL_LIMIT): number {
  const size = viewport * limit;
  if (past === 0 || size <= 0) return 0;
  return Math.sign(past) * size * (1 - 1 / ((Math.abs(past) * OVERSCROLL_RESISTANCE) / size + 1));
}

/** The pull that shows the content `shown` pixels past the end: {@link overscrollResist} turned around. */
export function overscrollPast(shown: number, viewport: number, limit = OVERSCROLL_LIMIT): number {
  const size = viewport * limit;
  if (shown === 0 || size <= 0) return 0;
  const s = Math.min(Math.abs(shown), size * 0.999);
  return (Math.sign(shown) * (size / OVERSCROLL_RESISTANCE) * s) / (size - s);
}

/** How many content pixels one more pixel of pull moves at a pull of `past`: 1 at the end, less and less past it. */
export function overscrollSlope(past: number, viewport: number, limit = OVERSCROLL_LIMIT): number {
  const size = viewport * limit;
  if (size <= 0) return 0;
  const k = 1 + (Math.abs(past) * OVERSCROLL_RESISTANCE) / size;
  return 1 / (k * k);
}

/** Where a spring back is over time, and when it is at rest. */
export interface OverscrollSpring {
  /** How far past the end (signed) the content is `elapsed` ms after the spring began. */
  past(elapsed: number): number;
  /** Whether it is at rest `elapsed` ms after it began: within half a pixel of the end, and all but still. */
  done(elapsed: number): boolean;
}

/**
 * The critically damped spring that brings content `from` pixels past the end back to it, starting at
 * `velocity` (pixels per millisecond, signed as `from`: away from the end when it has the same sign).
 * From the end (`from` 0) with a velocity it goes out and comes back: a bounce. It never swings past the end.
 */
export function overscrollSpring(from: number, velocity = 0, omega = OVERSCROLL_SPRING): OverscrollSpring {
  const b = velocity + omega * from;
  const past = (t: number) => (from + b * t) * Math.exp(-omega * t);
  const speed = (t: number) => (velocity - omega * b * t) * Math.exp(-omega * t);
  return { past, done: (t) => Math.abs(past(t)) < 0.5 && Math.abs(speed(t)) < 0.05 };
}

/** What an adapter gives the {@link createOverscroll} state. */
export interface OverscrollPlatform<N> {
  /** The list's metrics now: `offset` where it shows, past an end included. */
  metrics(node: N, o: Orientation): ScrollMetrics;
  /** Moves the list to `offset` (past an end too) at the next frame. */
  scrollTo(node: N, o: Orientation, offset: number): void;
  /** Puts the list at `offset` at once, for {@link Overscroll.settle} (a key, which may drop what `scrollTo` queued). */
  now?(node: N, o: Orientation, offset: number): void;
  /** Calls back once a frame with its time, until the returned function is called. */
  frames(callback: (time: number) => void): () => void;
  /** The most a list goes past its end, as a share of its view. Default {@link OVERSCROLL_LIMIT}. */
  limit?: number;
}

/** The overscroll of every list the pointer pulled past an end. */
export interface Overscroll<N> {
  /**
   * A drag pulled the list `past` pixels beyond `edge` (signed, negative before the start): it shows past
   * the end by the rubber band's share of that. With `past` 0 the list is back inside: it goes to `edge`
   * (the place the drag puts it) and is no longer past an end.
   */
  pull(node: N, o: Orientation, edge: number, past: number): void;
  /**
   * The pointer let go at `velocity` (pixels per millisecond, the offset's way): a list past an end
   * springs back to it, whether this state put it there or the drag left it there. Returns whether it does.
   */
  release(node: N, o: Orientation, velocity: number): boolean;
  /** A glide ran into the list's end at `velocity` (the offset's way): it goes on past it a little and springs back. */
  bounce(node: N, o: Orientation, velocity: number): void;
  /** A press: every list springing back holds still where it shows, until a drag or a release takes it on. */
  hold(): void;
  /** The pull (signed, as `past`) that shows the list where it is past an end; 0 when it is not. */
  held(node: N): number;
  /**
   * A wheel's (a trackpad's) `delta` over the list, the offset's way: a list past an end takes it (back
   * towards the end first); `atEnd`, a list at its end that scrolls no further begins to be pulled. A
   * notch (`notch`) never pulls. Returns whether it took the delta.
   */
  wheel(node: N, o: Orientation, delta: number, notch: boolean, atEnd: boolean): boolean;
  /** Whether the list is past an end (pulled, held or springing back). */
  active(node: N): boolean;
  /** Every list past an end that is not pulled or springing back (held by a press that took none of them) springs back. */
  free(): void;
  /** Puts every list past an end back at it at once (a key). */
  settle(): void;
}

interface State {
  o: Orientation;
  edge: number;
  viewport: number;
  shown: number;
  past: number;
  stop?: () => void;
  idle?: ReturnType<typeof setTimeout>;
  pulled?: boolean;
}

/**
 * The overscroll state an adapter keeps: which lists are past an end, by how much, and the springs
 * that bring them back on the adapter's frames. Nothing runs while no list is past an end.
 */
export function createOverscroll<N>(platform: OverscrollPlatform<N>): Overscroll<N> {
  const states = new Map<N, State>();
  const limit = platform.limit ?? OVERSCROLL_LIMIT;
  const place = (node: N, s: State) => platform.scrollTo(node, s.o, s.edge + s.shown);
  const halt = (s: State) => {
    s.stop?.();
    s.stop = undefined;
    clearTimeout(s.idle);
    s.idle = undefined;
    s.pulled = false;
  };
  const finish = (node: N, s: State, at = s.edge) => {
    halt(s);
    states.delete(node);
    platform.scrollTo(node, s.o, at);
  };
  const show = (node: N, s: State, past: number) => {
    s.past = past;
    s.shown = overscrollResist(past, s.viewport, limit);
    place(node, s);
  };
  const spring = (node: N, s: State, velocity: number) => {
    halt(s);
    const from = s.shown;
    const path = overscrollSpring(from, velocity);
    const way = Math.sign(from || velocity);
    const since = performance.now();
    let start: number | undefined;
    s.stop = platform.frames((time) => {
      start ??= glideStart(time, since);
      const t = time - start;
      const x = path.past(t);
      if (path.done(t) || Math.sign(x) !== way) return finish(node, s);
      s.shown = x;
      s.past = overscrollPast(x, s.viewport, limit);
      place(node, s);
    });
  };
  const begin = (node: N, o: Orientation, edge: number, viewport: number): State => {
    let s = states.get(node);
    if (!s) states.set(node, (s = { o, edge, viewport, shown: 0, past: 0 }));
    halt(s);
    s.edge = edge;
    return s;
  };

  return {
    pull(node, o, edge, past) {
      const s = states.get(node);
      if (past === 0) return void (s && finish(node, s, edge));
      show(node, begin(node, o, edge, s?.viewport ?? platform.metrics(node, o).viewport), past);
      states.get(node)!.pulled = true;
    },
    release(node, o, velocity) {
      let s = states.get(node);
      if (!s) {
        // The drag left the list past an end (one it took over there): it springs back from where it shows.
        const m = platform.metrics(node, o);
        const edge = Math.min(maxScroll(m), Math.max(0, m.offset));
        if (Math.abs(m.offset - edge) < 0.5) return false;
        s = begin(node, o, edge, m.viewport);
        s.shown = m.offset - edge;
        s.past = overscrollPast(s.shown, s.viewport, limit);
      }
      // Past the end each pixel of pull moves the content less: so does the release's speed.
      spring(node, s, velocity * overscrollSlope(s.past, s.viewport, limit));
      return true;
    },
    bounce(node, o, velocity) {
      if (!velocity || states.has(node)) return;
      const m = platform.metrics(node, o);
      if (!canScroll(m)) return;
      const s = begin(node, o, velocity > 0 ? maxScroll(m) : 0, m.viewport);
      // The farthest it goes out is `velocity / (omega * e)`: held to a share of the limit.
      const most = m.viewport * limit * OVERSCROLL_BOUNCE * OVERSCROLL_SPRING * Math.E;
      spring(node, s, Math.sign(velocity) * Math.min(Math.abs(velocity), most));
    },
    hold() {
      states.forEach((s) => {
        halt(s);
        s.past = overscrollPast(s.shown, s.viewport, limit);
      });
    },
    held: (node) => states.get(node)?.past ?? 0,
    wheel(node, o, delta, notch, atEnd) {
      let s = states.get(node);
      if (notch || delta === 0) {
        if (s && notch) finish(node, s);
        return false;
      }
      if (!s) {
        if (!atEnd) return false;
        const m = platform.metrics(node, o);
        const edge = delta > 0 ? maxScroll(m) : 0;
        if (!canScroll(m) || Math.abs(m.offset - edge) > 1) return false;
        s = begin(node, o, edge, m.viewport);
      } else halt(s);
      const way = Math.sign(s.past || delta);
      const past = s.past + delta;
      // Back past the end: the list is at it again, and the next delta scrolls it.
      if (Math.sign(past) !== way) {
        finish(node, s);
        return true;
      }
      show(node, s, past);
      const held = s;
      s.idle = setTimeout(() => spring(node, held, 0), OVERSCROLL_WHEEL_IDLE);
      return true;
    },
    active: (node) => states.has(node),
    free() {
      states.forEach((s, node) => {
        if (!s.stop && !s.idle && !s.pulled) spring(node, s, 0);
      });
    },
    settle() {
      states.forEach((s, node) => {
        finish(node, s);
        platform.now?.(node, s.o, s.edge);
      });
    },
  };
}

/** What {@link overscrollPointer} needs of the adapter beside the state. */
export interface OverscrollPointerPlatform<N> {
  /** The list's metrics now: `offset` where it shows. */
  metrics(node: N, o: Orientation): ScrollMetrics;
  /** Calls back once a frame with its time, until the returned function is called. */
  frames(callback: (time: number) => void): () => void;
  /** Keeps the drag's own glide from running after this release (the list springs back instead). */
  stopGlide(): void;
}

/**
 * A pointer's part in overscroll, fed by the adapter's own pointer listeners, which follow the same
 * press as its drag scrolling and run before it: `press` as a press begins, `start` once it is a drag of
 * a list that bounces, `move` with each sample, `end` at the release. The drag scrolling moves the list
 * within its ends; past one, where it holds the list still, this pulls it on as a rubber band, so the two
 * never move a list at once. After a release a glide that runs into an end bounces there.
 */
export interface OverscrollPointer<N> {
  /** A press began: a glide being watched is no longer, and every list springing back holds where it shows. */
  press(): void;
  /** The press became a drag of `node` along `o` (a finger's or a pen's: `touch`), its samples along it so far (`samplesAlong`). */
  start(node: N, o: Orientation, touch: boolean, samples?: DragSample[]): void;
  /** The pointer is `at` pixels along the list from where the drag began, at `time` (the event's; `now` the frames' clock now). */
  move(at: number, time: number, now: number): void;
  /** The press ended at `time` (the frames' clock), or was dropped (`time` undefined: no fling). */
  end(time?: number): void;
}

/**
 * The pointer side of {@link createOverscroll}: the rubber band while a drag pulls a list past an end (a
 * finger's list moved once a frame, as the drag moves it), the spring back when it lets go, and the bounce
 * of the glide after it, read from where the list shows each frame.
 */
export function overscrollPointer<N>(os: Overscroll<N>, platform: OverscrollPointerPlatform<N>): OverscrollPointer<N> {
  let d: { node: N; o: Orientation; start: ScrollMetrics; base: number; touch: boolean; samples: DragSample[]; track: DragSample[]; follow?: () => void } | undefined;
  let watching: (() => void) | undefined;
  const unwatch = () => {
    watching?.();
    watching = undefined;
  };
  const place = (at: number) => {
    if (!d) return;
    const { node, o, start, base } = d;
    // Where the drag puts the list (as it reckons), and how far beyond that the pointer went.
    const next = dragOffset(start, at);
    const past = start.offset - at - next;
    if (past !== 0) os.pull(node, o, past < 0 ? 0 : maxScroll(start), base + past);
    else if (os.active(node)) os.pull(node, o, next, 0);
  };
  /** Watches the glide after a release: one that runs into an end at speed bounces past it. */
  const watch = (node: N, o: Orientation) => {
    let prev: number | undefined;
    let last = 0;
    let speed = 0;
    let still = 0;
    watching = platform.frames((time) => {
      const m = platform.metrics(node, o);
      if (prev !== undefined) {
        const step = m.offset - prev;
        if (step !== 0) {
          // The step that reaches the end is cut there: the glide's speed is the one before it.
          const now = step / Math.max(1, time - last);
          if (Math.sign(now) !== Math.sign(speed) || (m.offset > 0.5 && m.offset < maxScroll(m) - 0.5) || Math.abs(now) > Math.abs(speed)) speed = now;
          still = 0;
        } else {
          const max = maxScroll(m);
          if ((speed < 0 && m.offset <= 0.5) || (speed > 0 && m.offset >= max - 0.5)) {
            unwatch();
            return os.bounce(node, o, speed);
          }
          if (++still > 2) return unwatch();
        }
      }
      prev = m.offset;
      last = time;
    });
  };
  return {
    press() {
      unwatch();
      os.hold();
    },
    start(node, o, touch, samples = []) {
      const start = platform.metrics(node, o);
      d = { node, o, start, base: os.held(node), touch, samples, track: [] };
    },
    move(at, time, now) {
      const drag = d;
      if (!drag) return;
      keepSample(drag.samples, { time, at });
      trackSample(drag.track, time, at, now);
      if (!drag.touch) return place(at);
      // A finger's list moves once a frame, to where the finger was a moment ago, as the drag moves it,
      // until it is where the newest sample says.
      drag.follow ??= platform.frames((t) => {
        const to = resample(drag.track, t)!;
        place(to);
        if (to === drag.track[drag.track.length - 1]!.at) {
          drag.follow?.();
          drag.follow = undefined;
        }
      });
    },
    end(time) {
      const drag = d;
      d = undefined;
      if (drag) {
        drag.follow?.();
        const lastAt = drag.samples[drag.samples.length - 1]?.at ?? 0;
        if (time !== undefined) drag.samples.push({ time, at: lastAt });
        const velocity = time === undefined ? 0 : -releaseVelocity(drag.samples);
        if (drag.touch) {
          d = drag;
          place(lastAt);
          d = undefined;
        }
        if (os.release(drag.node, drag.o, velocity)) platform.stopGlide();
        else if (velocity !== 0) watch(drag.node, drag.o);
      }
      // A press that took no list held still springs back.
      os.free();
    },
  };
}
