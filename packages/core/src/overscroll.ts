// Overscroll: a list pulled past its start or end by the pointer (a finger, a mouse's drag, a
// trackpad), which shows empty room there and springs back on release, as a rubber band does. The
// arithmetic (how far the content goes for how far the pointer pulls, the spring that brings it back)
// and the state each adapter's opt-in `overscroll` extension keeps per list. Pure: the adapter gives
// it a list's metrics, a way to move a list and a frame clock.
import type { Orientation } from "./list";
import { canScroll, maxScroll, type ScrollMetrics } from "./scroll-bar";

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
   * A drag pulled the list `past` pixels beyond `edge` (signed, 0 when it is back inside): it shows past
   * the end by the rubber band's share of that. Call it before moving the list inside, which then wins.
   */
  pull(node: N, o: Orientation, edge: number, past: number): void;
  /** The drag let go at `velocity` (pixels per millisecond, the offset's way): whether the list was past an end, and now springs back. */
  release(node: N, velocity: number): boolean;
  /** A glide ran into the list's end at `velocity` (the offset's way): it goes on past it a little and springs back. */
  bounce(node: N, o: Orientation, velocity: number): void;
  /** A drag takes the list over while it is past an end: stops its spring, gives the end and the pull that shows it where it is. */
  grab(node: N): { edge: number; past: number } | undefined;
  /**
   * A wheel's (a trackpad's) `delta` over the list, the offset's way: a list past an end takes it (back
   * towards the end first); `atEnd`, a list at its end that scrolls no further begins to be pulled. A
   * notch (`notch`) never pulls. Returns whether it took the delta.
   */
  wheel(node: N, o: Orientation, delta: number, notch: boolean, atEnd: boolean): boolean;
  /** Whether the list is past an end (pulled or springing back). */
  active(node: N): boolean;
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
  };
  const finish = (node: N, s: State) => {
    halt(s);
    states.delete(node);
    s.shown = 0;
    place(node, s);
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
    let start: number | undefined;
    s.stop = platform.frames((time) => {
      start ??= time - 16;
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
      if (past === 0) return void (s && finish(node, s));
      show(node, begin(node, o, edge, s?.viewport ?? platform.metrics(node, o).viewport), past);
    },
    release(node, velocity) {
      const s = states.get(node);
      if (!s) return false;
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
    grab(node) {
      const s = states.get(node);
      if (!s) return undefined;
      halt(s);
      s.past = overscrollPast(s.shown, s.viewport, limit);
      return { edge: s.edge, past: s.past };
    },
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
    settle() {
      states.forEach((s, node) => {
        finish(node, s);
        platform.now?.(node, s.o, s.edge);
      });
    },
  };
}

/** What a drag that may bounce shares with {@link overscrollDrag}: the list it drags and where it is. */
export interface OverscrollDrag<N> {
  area: { node: N; o: Orientation; onDrag(delta: number, smooth: boolean): boolean };
  /** The list's metrics when the drag began (its `offset` at an end when it took over a list past one). */
  start: ScrollMetrics;
  /** The offset the drag last asked for. */
  sent: number;
  /** The pull, in pointer pixels, the list showed when the drag took it over past an end. */
  shift: number;
}

/** A drag's overscroll: drag-scroll calls it as the pointer moves, lets go, and its glide runs into an end. */
export interface OverscrollBounce {
  /** The pointer puts the list at `next` (within its ends), `past` pixels beyond it (signed; 0 inside). */
  move(next: number, past: number): void;
  /** Let go at `velocity` (the offset's way): whether the list was past an end, and now springs back. */
  release(velocity: number): boolean;
  /** The glide after the release ran into an end at `velocity` (the offset's way). */
  bounce(velocity: number): void;
}

/**
 * The overscroll of drag `d`: a drag that takes over a list still past an end goes on from where it
 * shows (its `start` at the end, its `shift` the pull), past an end the list shows the rubber band's
 * share of the pull, and back inside it goes on from where it shows. `metrics` reads the list now;
 * `call` runs the list's own `onDrag` (outside any reactive owner).
 */
export function overscrollDrag<N>(os: Overscroll<N>, d: OverscrollDrag<N>, metrics: () => ScrollMetrics, call: <T>(fn: () => T) => T): OverscrollBounce {
  const { node, o } = d.area;
  const held = os.grab(node);
  if (held) {
    d.start.offset = d.sent = held.edge;
    d.shift = held.past;
  }
  return {
    move(next, past) {
      if (past !== 0) os.pull(node, o, next, past);
      else if (os.active(node)) {
        os.pull(node, o, next, 0);
        call(() => d.area.onDrag(0, false));
        d.sent = metrics().offset;
      }
    },
    release: (velocity) => os.release(node, velocity),
    bounce: (velocity) => os.bounce(node, o, velocity),
  };
}
