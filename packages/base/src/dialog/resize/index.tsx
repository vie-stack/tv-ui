// A dialog's height eased while it is open: `resize={dialogResize()}`. Opt-in: a dialog without it
// ships none of this module.
import { createEffect, createSignal, untrack, type Element } from "solid-js";
import { easingToFunction } from "@tv-ui/core";
import { Box, type HostLayout, type Motion, type Padding } from "../../host";
import { createElapsed } from "../../motion";
import type { DialogResize, DialogResizeControl, DialogSize } from "../Dialog";

export interface DialogResizeOptions {
  /** How it eases to each new height. Default: the dialog's own `motion` (the styled one: the theme's). */
  motion?: Motion;
}

/** The vertical space of a padding: top plus bottom. */
const paddingHeight = (p: Padding | undefined): number => (p === undefined ? 0 : typeof p === "number" ? 2 * p : p.length === 2 ? 2 * p[0] : p[0] + p[2]);

/**
 * Eases a dialog to each new height its content takes while it is open (a switch that shows more, a
 * tab with other fields, a message that comes or goes) instead of a jump: a centered dialog grows and
 * shrinks from its middle, one docked at the bottom (drag to close) from the stage's bottom, and the
 * panel clips its content meanwhile. The content lays out in a box of its own, which the dialog
 * measures; the panel's height and place step each frame on the adapter's clock, from where they stand
 * to the new height, and nothing else lays out again. At rest it runs nothing. The first height, a
 * change before it shows or as it leaves, and every change under reduced motion or with no motion
 * take effect at once.
 */
export function dialogResize(options: DialogResizeOptions = {}): DialogResize {
  return {
    setup: (c: DialogResizeControl): DialogSize => {
      const motion = untrack(() => options.motion ?? c.props.motion);
      const [content, setContent] = createSignal(0);
      const [tween, setTween] = createSignal<{ from: number; to: number; at: number } | null>(null);
      const elapsed = createElapsed(() => tween() !== null);
      const ease = easingToFunction(motion?.easing ?? "ease-out");
      const pad = () => paddingHeight(c.props.padding);
      /** Where it stands now: its content's height, or on the way to it. */
      const now = (): number => {
        const t = tween();
        if (!t || !motion) return content() + pad();
        return t.from + (t.to - t.from) * ease(Math.min(1, (elapsed() - t.at) / Math.max(1, motion.duration)));
      };
      createEffect(content, (h, previous) => {
        if (!motion || !previous || !h || !untrack(c.shown) || !untrack(c.open) || untrack(c.reduced)) {
          setTween(null);
          return;
        }
        const from = untrack(() => (tween() ? now() : previous + pad()));
        setTween({ from, to: h + pad(), at: untrack(elapsed) });
      });
      createEffect(
        () => {
          const t = tween();
          return !!t && !!motion && elapsed() - t.at >= motion.duration;
        },
        (done) => {
          if (done) setTween(null);
        },
      );
      return {
        eased: true,
        of: () => now(),
        moving: () => tween() !== null,
        wrap: (body: Element): Element => (
          <Box direction="column" gap={c.props.gap} onLayout={(l: HostLayout) => setContent(l.height)}>
            {body}
          </Box>
        ),
      };
    },
  };
}
