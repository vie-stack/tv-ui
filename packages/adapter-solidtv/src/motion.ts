// The motion extension: looping animations (spinners, pulses, shimmers) step on the renderer's own
// frames, and the platform's "reduce motion" setting reaches the kit. Opt-in:
// `createRendererWith([motion], options, target)`, from `@tv-ui/adapter-solidtv/motion`.
// Without it, the kit steps its loops on animation frames of its own and assumes motion is on.
import { createSignal, flush, runWithOwner } from "solid-js";
import { renderer as current } from "@solidtv/solid";
import { animationFrames, type HostAdapterExtension } from "@tv-ui/base";

export { animationFrames };

let watched: (() => boolean) | undefined;

/** The `prefers-reduced-motion` media query, as an accessor that follows it. False where there is no `matchMedia`. */
export function prefersReducedMotion(): boolean {
  if (!watched) {
    const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
    // Made outside any component: the first read may come from one, and the setting outlives it.
    const [reduced, setReduced] = runWithOwner(null, () => createSignal(!!query?.matches))!;
    query?.addEventListener?.("change", (e) => setReduced(e.matches));
    watched = reduced;
  }
  return watched();
}

// What of @solidtv/renderer a frame with nothing to draw takes: its own members, not typed for others.
interface Frames {
  on(event: "frameTick", listener: (target: unknown, frame: { time: number }) => void): void;
  off(event: "frameTick", listener: (target: unknown, frame: { time: number }) => void): void;
  uploadRequested: boolean;
  onFrameRequest(): void;
}

/**
 * Calls `callback` in every frame of the renderer, before it draws, so what it changes is in that
 * frame. On an animation frame of its own ({@link animationFrames}) it would be in the next: the
 * renderer's comes first. The renderer sleeps once nothing changes: each animation frame asks it for
 * the next one, which draws only when the callback changed something.
 */
function frames(callback: (time: number) => void): () => void {
  const renderer = current as unknown as Frames | undefined;
  // Started without one (a test with no screen).
  if (!renderer) return animationFrames(callback);
  const tick = (_: unknown, { time }: { time: number }) => {
    callback(time);
    flush();
  };
  const ask = () => {
    renderer.uploadRequested = true;
    renderer.onFrameRequest();
  };
  renderer.on("frameTick", tick);
  ask();
  const stop = animationFrames(ask);
  return () => {
    stop();
    renderer.off("frameTick", tick);
  };
}

/** Adds `frames` (the renderer's frames) and `reducedMotion` (the `prefers-reduced-motion` setting). */
export const motion: HostAdapterExtension = (adapter) => ({ ...adapter, frames, reducedMotion: prefersReducedMotion });
