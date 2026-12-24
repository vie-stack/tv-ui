// Pull to refresh: a page at its top that a finger (or a mouse's drag) pulls down shows an indicator
// that follows the pull, held back as a rubber band; let go past a threshold, the app refreshes and the
// page stays held at the indicator's height until it is done, then springs back. The arithmetic (how far
// the page goes for how far the pointer pulls, the spring), the state machine (`createPullToRefresh`) and
// the pointer's part every adapter's opt-in `pullToRefresh` extension shares (`pullPointer`). Pure: the
// component gives it its sizes, a frame clock and what to call; the adapter gives it the pointer.
import { overscrollPast, overscrollResist, overscrollSpring } from "../overscroll";
import { glideStart, resample, trackSample, type DragSample } from "../scroll-bar";

/** How far the page goes at most, as a multiple of the threshold: the rubber band's limit. */
export const PULL_MAX = 2.5;

/**
 * How far the page shows pulled when the pointer pulled it `pull` pixels down: 1 for 1 at first, then
 * less and less, never past `max`. Overscroll's rubber band ({@link overscrollResist}) with no give at
 * its start, so the first pixels follow the finger.
 */
export function pullShown(pull: number, max: number): number {
  return pull <= 0 || max <= 0 ? 0 : overscrollResist(pull / 0.55, max, 1);
}

/** The pull that shows the page `shown` pixels down: {@link pullShown} turned around. */
export function pullFor(shown: number, max: number): number {
  return shown <= 0 || max <= 0 ? 0 : overscrollPast(shown, max, 1) * 0.55;
}

/**
 * Where a pull to refresh is:
 * - `idle`: at rest, nothing shows.
 * - `pull`: the pointer pulls, short of the threshold: let go, it springs back.
 * - `armed`: the pointer pulls past the threshold: let go, it refreshes.
 * - `refreshing`: the app refreshes; the page is held at the indicator's height.
 * - `settle`: springing back to rest (a pull let go short of the threshold, or a refresh done).
 */
export type PullPhase = "idle" | "pull" | "armed" | "refreshing" | "settle";

/** What a component gives {@link createPullToRefresh}. Each size is read when it is needed. */
export interface PullToRefreshPlatform {
  /** How far (shown) the page must be pulled for a release to refresh. */
  threshold(): number;
  /** The most the page shows pulled. Default `PULL_MAX` times the threshold. */
  max?(): number;
  /** Where the page is held while it refreshes. Default the threshold. */
  hold?(): number;
  /** Calls back once a frame with its time, until the returned function is called. */
  frames(callback: (time: number) => void): () => void;
  /** Whether springs land at once (reduced motion). */
  reduced?(): boolean;
  /** The page shows `shown` pixels down, in `phase`: called on every change. */
  change(shown: number, phase: PullPhase): void;
  /** A release past the threshold, or `refresh()`: the app refreshes now. */
  start(): void;
  /** Whether the app is still refreshing (its promise not settled, or its `refreshing` prop on). */
  busy(): boolean;
}

/** A pull to refresh's state: fed by the pointer and the app, it moves the page through `change`. */
export interface PullToRefresh {
  /** A pull begins. Returns false while it refreshes (the page scrolls as usual then). */
  begin(): boolean;
  /** The pointer is `pull` pixels below where the pull began (less than 0 above it). */
  move(pull: number): void;
  /** The pointer let go; `canceled` when the platform took it away, which never refreshes. */
  end(canceled?: boolean): void;
  /** Refreshes as a release past the threshold does (a key, the app at start): nothing while it already does. */
  refresh(): void;
  /** The app's `busy()` may have changed: a refresh that is done springs back, one that begins shows. */
  update(): void;
  /** The phase now. */
  phase(): PullPhase;
  /** How far the page shows pulled now. */
  shown(): number;
  /** Stops every spring. */
  dispose(): void;
}

/**
 * The pull to refresh state a component keeps: where the page shows, the phase, and the springs that
 * bring it to its hold or back to rest on the platform's frames. Nothing runs at rest.
 */
export function createPullToRefresh(p: PullToRefreshPlatform): PullToRefresh {
  let phase: PullPhase = "idle";
  let shown = 0;
  // The pull the pointer started from (a press that caught a spring goes on from where it shows).
  let base = 0;
  let stop: (() => void) | undefined;
  const threshold = () => Math.max(1, p.threshold());
  const max = () => Math.max(threshold(), p.max?.() ?? threshold() * PULL_MAX);
  const hold = () => Math.min(max(), p.hold?.() ?? threshold());
  const set = (to: number, next: PullPhase) => {
    if (to === shown && next === phase) return;
    shown = to;
    phase = next;
    p.change(shown, phase);
  };
  const halt = () => {
    stop?.();
    stop = undefined;
  };
  /** Springs from where it shows to `to` (critically damped, no swing past it), then `done`. */
  const spring = (to: number, during: PullPhase, done: PullPhase) => {
    halt();
    if (p.reduced?.() || Math.abs(shown - to) < 0.5) return set(to, done);
    const path = overscrollSpring(shown - to);
    const from = shown - to;
    const since = performance.now();
    let start: number | undefined;
    set(shown, during);
    stop = p.frames((time) => {
      start ??= glideStart(time, since);
      const t = time - start;
      const x = path.past(t);
      if (path.done(t) || Math.sign(x) !== Math.sign(from)) {
        halt();
        return set(to, done);
      }
      set(to + x, during);
    });
  };
  const settle = () => spring(0, "settle", "idle");
  const refreshing = () => {
    spring(hold(), "refreshing", "refreshing");
    p.start();
    if (!p.busy()) settle();
  };
  return {
    begin() {
      if (phase === "refreshing") return false;
      halt();
      base = pullFor(shown, max());
      return true;
    },
    move(pull) {
      if (phase === "refreshing") return;
      halt();
      const to = pullShown(base + pull, max());
      set(to, to <= 0 ? "idle" : to >= threshold() ? "armed" : "pull");
    },
    end(canceled) {
      if (phase === "refreshing") return;
      if (phase === "armed" && !canceled) refreshing();
      else settle();
    },
    refresh() {
      if (phase !== "refreshing") refreshing();
    },
    update() {
      const busy = p.busy();
      if (busy && phase !== "refreshing") spring(hold(), "refreshing", "refreshing");
      else if (!busy && phase === "refreshing") settle();
    },
    phase: () => phase,
    shown: () => shown,
    dispose: halt,
  };
}

/** What a pull target gets from {@link pullPointer}: a pull's start, its moves (a finger's once a frame) and its end. */
export interface PullPointerTarget {
  /** The pointer is `pull` pixels below where the pull began. */
  move(pull: number): void;
  /** The pull ended; `canceled` when the platform took it away. */
  end(canceled: boolean): void;
}

/** The pointer's part of a pull, which each adapter feeds from its own listeners. */
export interface PullPointer {
  /** A pull of `target` begins (a finger's or a pen's: `touch`). */
  start(target: PullPointerTarget, touch: boolean): void;
  /** Whether a pull is under way. */
  active(): boolean;
  /** The pointer is `at` pixels below where the press began, at `time` (the event's; `now` the frames' clock now). */
  move(at: number, time: number, now: number): void;
  /** The press ended, or was taken away (`canceled`). */
  end(canceled?: boolean): void;
}

/**
 * The pointer side of a pull: a mouse's moves go to the target as they come; a finger's once a frame, to
 * where the finger was a moment ago (core's `resample`, as a drag's), since a phone sends its touches
 * on no frame's beat and a page moved on each one moves unevenly.
 */
export function pullPointer(frames: (callback: (time: number) => void) => () => void): PullPointer {
  let d: { target: PullPointerTarget; touch: boolean; track: DragSample[]; follow?: () => void } | undefined;
  const stopFollow = () => {
    d?.follow?.();
    if (d) d.follow = undefined;
  };
  return {
    start(target, touch) {
      d = { target, touch, track: [] };
    },
    active: () => d !== undefined,
    move(at, time, now) {
      const drag = d;
      if (!drag) return;
      if (!drag.touch) return drag.target.move(at);
      trackSample(drag.track, time, at, now);
      drag.follow ??= frames((t) => {
        const to = resample(drag.track, t)!;
        drag.target.move(to);
        if (to === drag.track[drag.track.length - 1]!.at) stopFollow();
      });
    },
    end(canceled = false) {
      const drag = d;
      if (!drag) return;
      stopFollow();
      d = undefined;
      // The finger's last place, which the frames may not have reached yet.
      const last = drag.track[drag.track.length - 1];
      if (last && !canceled) drag.target.move(last.at);
      drag.target.end(canceled);
    },
  };
}
