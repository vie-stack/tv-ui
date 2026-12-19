// The motion extension: looping animations (spinners, pulses, shimmers) step on the renderer's own
// frames, and the platform's "reduce motion" setting reaches the kit, as under adapter-solidtv.
// Opt-in: `render(app, renderer, { extensions: [motion] })`, from `@tv-ui/adapter-viestack/motion`.
// Without it, the kit steps its loops on animation frames of its own and assumes motion is on.
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf } from "./kit";

/** Adds `frames` (the renderer's frames) and `reducedMotion` (the `prefers-reduced-motion` setting). */
export const motion: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  return { ...adapter, frames: k.frames, reducedMotion: () => k.reduced() };
};
