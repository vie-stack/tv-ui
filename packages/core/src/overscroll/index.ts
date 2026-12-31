// Overscroll: a list pulled past its start or end by the pointer (a finger, a mouse's drag, a
// trackpad), which shows empty room there and springs back on release, as a rubber band does. The
// arithmetic (how far the content goes for how far the pointer pulls, the spring that brings it back)
// and the state each adapter's opt-in `overscroll` extension keeps per list. Pure: the adapter gives
// it a list's metrics, a way to move a list and a frame clock.
import type { Orientation } from "../list";
import { canScroll, dragOffset, glideStart, keepSample, maxScroll, releaseVelocity, resample, trackSample, type DragSample, type ScrollMetrics, type WheelInput } from "../scroll-bar";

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

/** Wheel events closer together than this, in milliseconds, are one gesture (a trackpad's swipe and its momentum). */
export const OVERSCROLL_GESTURE = 150;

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
   * A trackpad's `delta` over the list, the offset's way: a list past an end takes it (back towards the
   * end first); `atEnd`, a list at its end that scrolls no further begins to be pulled. Returns whether
   * it took the delta.
   */
  wheel(node: N, o: Orientation, delta: number, atEnd: boolean): boolean;
  /**
   * A trackpad's fingers let go, or its momentum ran into the end, at `velocity` (the offset's way): the
   * list goes on a little from where it shows and springs back.
   */
  fling(node: N, o: Orientation, velocity: number): void;
  /**
   * A mouse wheel's `delta` (the offset's way), which never takes a list past an end: a list already past
   * one goes on springing back, home quicker when the wheel turns that way. Returns whether it is past one
   * (it took the event).
   */
  notch(node: N, delta: number): boolean;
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
  /** Back at its end since this frame ({@link createOverscroll}'s `home`). */
  back?: boolean;
}

/**
 * The overscroll state an adapter keeps: which lists are past an end, by how much, and the springs
 * that bring them back on the adapter's frames. Nothing runs while no list is past an end.
 */
export function createOverscroll<N>(platform: OverscrollPlatform<N>): Overscroll<N> {
  const states = new Map<N, State>();
  const limit = platform.limit ?? OVERSCROLL_LIMIT;
  /**
   * `at` inside the ends the list has now: one whose rows went (or whose view grew) while it springs back has its end
   * nearer than where the pull began, and going to the old one would leave it scrolled past its content for good.
   */
  const inside = (node: N, s: State, at: number) => Math.min(maxScroll(platform.metrics(node, s.o)), Math.max(0, at));
  const place = (node: N, s: State) => platform.scrollTo(node, s.o, (s.edge = inside(node, s, s.edge)) + s.shown);
  const halt = (s: State) => {
    s.stop?.();
    s.stop = undefined;
    clearTimeout(s.idle);
    s.idle = undefined;
    s.pulled = s.back = false;
  };
  const finish = (node: N, s: State, at = s.edge) => {
    halt(s);
    states.delete(node);
    platform.scrollTo(node, s.o, inside(node, s, at));
  };
  /** Which way out the end it is at lies: 1 its end, -1 its start. */
  const sideOf = (s: State) => (s.edge > 0 ? 1 : -1);
  const show = (node: N, s: State, past: number) => {
    s.past = past;
    s.shown = overscrollResist(past, s.viewport, limit);
    place(node, s);
  };
  /**
   * Puts a list back at its end. The state goes with the next frame, which shows it there: what scrolls the
   * list reads its place once a frame, so a wheel's event before that would scroll it from where it
   * showed, past the end, and could leave it there.
   */
  const home = (node: N, s: State) => {
    halt(s);
    s.past = s.shown = 0;
    s.back = true;
    place(node, s);
    s.stop = platform.frames(() => finish(node, s));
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
      if (path.done(t) || Math.sign(x) !== way) return home(node, s);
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
  /** The state of a list that is at the end `way` leads to, begun there; none when it scrolls on, or not at all. */
  const atEndOf = (node: N, o: Orientation, way: number): State | undefined => {
    const m = platform.metrics(node, o);
    const edge = way > 0 ? maxScroll(m) : 0;
    return canScroll(m) && Math.abs(m.offset - edge) <= 1 ? begin(node, o, edge, m.viewport) : undefined;
  };
  const fling = (node: N, o: Orientation, velocity: number) => {
    let s = states.get(node);
    if (!s) {
      const m = platform.metrics(node, o);
      if (!velocity || !canScroll(m)) return;
      s = begin(node, o, velocity > 0 ? maxScroll(m) : 0, m.viewport);
    }
    // The farthest it goes out is `velocity / (omega * e)`: held to a share of the limit.
    const most = s.viewport * limit * OVERSCROLL_BOUNCE * OVERSCROLL_SPRING * Math.E;
    spring(node, s, Math.sign(velocity) * Math.min(Math.abs(velocity) * overscrollSlope(s.past, s.viewport, limit), most));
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
      if (!states.has(node)) fling(node, o, velocity);
    },
    fling,
    notch(node, delta) {
      const s = states.get(node);
      // Back towards the end: it goes there first, in a time of `shown / (2 * omega * delta)`; the next one scrolls it.
      if (s && !s.back && sideOf(s) * delta < 0) spring(node, s, s.shown && (2 * delta - s.shown) * OVERSCROLL_SPRING);
      return !!s;
    },
    hold() {
      states.forEach((s) => {
        halt(s);
        s.past = overscrollPast(s.shown, s.viewport, limit);
      });
    },
    held: (node) => states.get(node)?.past ?? 0,
    wheel(node, o, delta, atEnd) {
      let s = states.get(node);
      if (delta === 0) return false;
      if (s?.back) return true;
      if (s) halt(s);
      else if (!atEnd || !(s = atEndOf(node, o, delta))) return false;
      const past = s.past + delta;
      // Back past the end: the list is at it again, and the next frame's delta scrolls it.
      if (Math.sign(past) !== sideOf(s)) {
        home(node, s);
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
        platform.now?.(node, s.o, inside(node, s, s.edge));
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

/** A list the wheel scrolls, and its axis. */
export interface OverscrollWheelArea<N> {
  node: N;
  o: Orientation;
}

/** What {@link overscrollWheel} needs of the adapter beside the state. */
export interface OverscrollWheelPlatform<N, A extends OverscrollWheelArea<N>> {
  /** The list's metrics now: `offset` where it shows. */
  metrics(node: N, o: Orientation): ScrollMetrics;
  /** Whether the wheel pulls this list past its ends. */
  on(node: N): boolean;
  /** Whether the area still takes the wheel. */
  has(area: A): boolean;
}

/** Steps of a Mac's mouse wheel in a pixel: its lines, 40 pixels each, come in 65536ths. */
const MAC_LINE_STEPS = 65536 / 40;
/** Whether a number is whole, as near as the engine's 32-bit one tells. */
const whole = (n: number) => Math.abs(n - Math.round(n)) <= n * 1e-7;

/**
 * Whether fingers on a trackpad made a wheel event: `true`, `false` (a mouse's wheel) or `undefined` (it may
 * be either). No engine says so; what tells is how the pixels compare with the legacy delta. For a
 * trackpad both are the same number: three times the pixels (Chrome, Safari and Firefox on a Mac, Firefox on
 * Windows) or the pixels themselves (Chrome on Windows). A mouse's wheel comes in lines or pages, or with a legacy delta that
 * counts its notches, 120 each, beside pixels of the system's own (100 a notch on Windows, 4 to hundreds, accelerated,
 * in Chrome on a Mac). Safari's mouse alone keeps the three times, but its pixels are lines in 65536ths
 * (3.9996, 95.9998), which no trackpad sends. Without a legacy delta nothing tells.
 */
export function wheelFingers(e: WheelInput): boolean | undefined {
  if (e.deltaMode !== 0) return false;
  const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const delta = Math.abs(sideways ? e.deltaX : e.deltaY);
  const legacy = Math.abs((sideways ? e.wheelDeltaX : e.wheelDeltaY) ?? 0);
  if (delta === 0 || legacy === 0) return undefined;
  // The legacy delta is cut to a whole number: too small a one compares with anything.
  const sure = legacy % 120 !== 0 && legacy >= 8;
  const near = (pixels: number) => Math.abs(pixels - legacy) < 1.01;
  if (near(delta * 3)) {
    // Eighths of a pixel are a zoomed page's trackpad, not a mouse's lines.
    if (whole(delta * MAC_LINE_STEPS) && !whole(delta * 8)) return false;
    return sure || (legacy % 120 !== 0 && whole(delta)) || undefined;
  }
  return near(delta) ? sure || undefined : false;
}

/** Events in a row, each no larger than the last, that make a trackpad's momentum. */
const MOMENTUM_EVENTS = 4;
/** The share of its first event's size a momentum has come down to by then. */
const MOMENTUM_DROP = 0.9;

/**
 * The wheel's side of {@link createOverscroll}, fed each wheel event before the adapter's own wheel
 * scrolling; it returns whether it took the event. A gesture (events less than {@link OVERSCROLL_GESTURE}
 * apart) stays with the list, and so the axis, that took its first event. A trackpad pulls a list at its
 * end as a rubber band while the fingers move it. A page hears no release, only the momentum the system
 * sends after it, events that get smaller and smaller: once they do, the list springs back (a momentum
 * that runs into the end bounces there), and the rest of that momentum does nothing, so the list is never
 * held past its end by it. A new push, a turn back or a pause begins anew.
 *
 * A mouse's wheel stops at the ends: a gesture pulls a list only once two of its events in a row are surely a
 * trackpad's (`fingers`, {@link wheelFingers}), and one that is not told apart stops there too.
 */
export function overscrollWheel<N, A extends OverscrollWheelArea<N>>(
  os: Overscroll<N>,
  platform: OverscrollWheelPlatform<N, A>,
): (areas: () => readonly A[], delta: (area: A) => number, fingers: boolean | undefined, time: number) => boolean {
  let gesture: A | undefined;
  let last = -Infinity;
  // How many events in a row were surely a trackpad's; at 2 the whole gesture is one.
  let sure = 0;
  // The momentum: the events since the last that grew, and whether the list has sprung back from it.
  let run: { time: number; size: number }[] = [];
  let way = 0;
  let spent = false;
  let low = 0;
  let rises = 0;
  const reset = () => {
    run = [];
    spent = false;
    rises = 0;
  };
  const follow = (delta: number, time: number) => {
    const size = Math.abs(delta);
    if (Math.sign(delta) !== way) reset();
    way = Math.sign(delta);
    if (spent) {
      // One larger event may be two of the momentum's in one: two in a row are the fingers again.
      if (size > low * 1.5 + 2) {
        if (++rises > 1) reset();
      } else {
        rises = 0;
        low = Math.min(low, size);
      }
    }
    if (run.length > 0 && size > run[run.length - 1]!.size) run = [];
    run.push({ time, size });
    // The first and the last few say it all.
    if (run.length > MOMENTUM_EVENTS * 2) run.splice(1, 1);
  };
  /** The momentum's speed, in pixels per millisecond the delta's way; 0 while the fingers may be moving. */
  const momentum = () => {
    const n = run.length - 1;
    if (n < MOMENTUM_EVENTS || run[n]!.size > run[0]!.size * MOMENTUM_DROP) return 0;
    const recent = run.slice(-MOMENTUM_EVENTS);
    const sum = recent.reduce((all, e) => all + e.size, 0);
    return (way * sum) / Math.max(MOMENTUM_EVENTS * 4, recent[recent.length - 1]!.time - run[n - MOMENTUM_EVENTS]!.time);
  };
  return (areas, delta, fingers, time) => {
    if (time - last > OVERSCROLL_GESTURE) {
      gesture = undefined;
      sure = 0;
      reset();
    }
    last = time;
    if (fingers) sure++;
    else if (fingers === false && sure < 2) sure = 0;
    // The list that scrolls that way, or is past an end; else the innermost of those at their end.
    let at: A | undefined;
    let d = 0;
    let inward = false;
    let scrolls = false;
    for (const a of gesture && platform.has(gesture) ? [gesture] : areas()) {
      const by = delta(a);
      if (by === 0) continue;
      const held = os.active(a.node);
      const m = platform.metrics(a.node, a.o);
      if (!held && !canScroll(m)) continue;
      scrolls = !held && (by > 0 ? m.offset < maxScroll(m) - 0.5 : m.offset > 0.5);
      if (held || scrolls || !at) {
        at = a;
        d = by;
        // Away from the end it is at (or past): the start in the first half of the way, the end in the other.
        inward = by > 0 !== m.offset > maxScroll(m) / 2;
      }
      if (held || scrolls) break;
    }
    // An event off the gesture's axis leaves it to its list.
    if (!at) return false;
    gesture = at;
    follow(d, time);
    if (scrolls || !platform.on(at.node)) return false;
    if (sure < 2) return os.notch(at.node, d);
    if (spent) return true;
    // A list pulled back towards its end by the fingers follows them, slowing down or not.
    const speed = inward ? 0 : momentum();
    if (speed === 0) return os.wheel(at.node, at.o, d, !os.active(at.node));
    spent = true;
    low = Math.abs(d);
    os.fling(at.node, at.o, speed);
    return true;
  };
}
