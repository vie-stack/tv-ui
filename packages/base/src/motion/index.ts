// The clock of looping animations: one per adapter, shared by every spinner, pulse and shimmer on
// screen, so they run in step and the platform draws them in one frame. Running only while some loop
// needs it; the adapter's `frames` drives it, or the browser's animation frames when the adapter has none.
import { createEffect, createSignal, type Accessor } from "solid-js";
import { createSteadyClock, loopPhase } from "@tv-ui/core";
import { animationFrames, useHost, type HostAdapter } from "../host";
import { useProvidedTheme } from "../theme";

type Tick = (time: number) => void;

interface Clock {
  ticks: Set<Tick>;
  stop?: () => void;
}

const clocks = new WeakMap<HostAdapter, Clock>();
/** Subscribes `tick` to the adapter's shared clock; returns the unsubscribe. */
function subscribe(host: HostAdapter, tick: Tick): () => void {
  let clock = clocks.get(host);
  if (!clock) clocks.set(host, (clock = { ticks: new Set() }));
  const c = clock;
  c.ticks.add(tick);
  if (!c.stop) {
    const frames = host.frames ? host.frames.bind(host) : animationFrames;
    c.stop = frames((time) => {
      for (const t of [...c.ticks]) t(time);
    });
  }
  return () => {
    c.ticks.delete(tick);
    if (c.ticks.size === 0) {
      c.stop?.();
      c.stop = undefined;
    }
  };
}

/**
 * Whether motion should be reduced: the platform's setting, through the adapter (see
 * {@link HostAdapter.reducedMotion}), or the provided theme's `motion.reduced`. False when neither
 * says so. Call it during setup and read the accessor anywhere.
 */
export function useReducedMotion(): Accessor<boolean> {
  const host = useHost();
  const theme = useProvidedTheme();
  return () => !!theme?.motion.reduced || !!host.reducedMotion?.();
}

export interface LoopOptions {
  /** One cycle, in milliseconds. */
  period: number;
  /** Whether the loop runs. A stopped loop stays at phase 0 and costs nothing. Default `true`. */
  running?: boolean;
  /** Play one cycle from when it starts running, then stay at phase 1. */
  once?: boolean;
}

/**
 * The phase (0 to 1) of a looping animation, on the adapter's shared clock: loops of the same period
 * run in step with each other. Read `options` reactively; while `running` is false the phase is 0
 * and the loop leaves the clock. Call it during setup.
 */
export function createLoop(options: () => LoopOptions): Accessor<number> {
  const host = useHost();
  const [phase, setPhase] = createSignal(0);
  createEffect(
    () => {
      const o = options();
      return { period: o.period, running: o.running !== false, once: !!o.once };
    },
    (o) => {
      setPhase(0);
      if (!o.running) return;
      let start: number | undefined;
      const stop = subscribe(host, (time) => {
        if (o.once) start ??= time;
        const p = loopPhase(time, { period: o.period, start, once: o.once });
        setPhase(p);
        if (o.once && p === 1) stop();
      });
      return stop;
    },
  );
  return phase;
}

// One for every marquee of an adapter: what it learned of the screen in one pass is there for the next.
const steady = new WeakMap<HostAdapter, (time: number) => number>();

/**
 * The time, in milliseconds, since `running` last turned true, on the adapter's shared clock: 0 while
 * it is false, and then counting up every frame the platform draws (a marquee's clock). It counts
 * evenly on a screen of 50 pictures a second whose browser counts 60 (`createSteadyClock`). A stopped
 * clock leaves the frame loop and costs nothing. Call it during setup.
 */
export function createElapsed(running: () => boolean): Accessor<number> {
  const host = useHost();
  const [elapsed, setElapsed] = createSignal(0);
  createEffect(running, (on) => {
    setElapsed(0);
    if (!on) return;
    const clock = steady.get(host) ?? createSteadyClock();
    steady.set(host, clock);
    let start: number | undefined;
    return subscribe(host, (frame) => {
      const time = clock(frame);
      start ??= time;
      setElapsed(time - start);
    });
  });
  return elapsed;
}
