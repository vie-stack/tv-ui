import { For, createEffect, omit, type Element } from "solid-js";
import { pulse, spinnerAlpha } from "@tv-ui/core";
import { Box, useAnnounce, type BoxProps, type BoxStyle, type OmitProps } from "../host";
import { createLoop, useReducedMotion } from "../motion";
import { DotRing } from "./DotRing";
import { useRound } from "../theme";

export type SpinnerShape = "ring" | "dots";

export interface SpinnerProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  /** `ring`: dots on a circle that chase each other. `dots`: a row of dots that light up in turn. Default `ring`. */
  shape?: SpinnerShape;
  /** The ring's width and height, or the row's height. Default 64. */
  size?: number;
  /** How many dots. Default 8 on a ring, 3 in a row. */
  count?: number;
  /** Width and height of each dot. Default `size / 6` on a ring, `size / 2` in a row. */
  dotSize?: number;
  /** Look of each dot (its color). */
  dot?: BoxStyle;
  /** One cycle, in milliseconds. Default 1000. */
  period?: number;
  /** What is loading, read when the spinner appears with `speak`: `"Loading"`. */
  label?: string;
  /** Speaks `label` when the spinner appears. Default `false`. */
  speak?: boolean;
  /** `false` holds the dots still. Default `true`. While motion is reduced, the dots pulse together instead of chasing. */
  animated?: boolean;
}

/**
 * An unstyled busy indicator for work of unknown length: dots that light up in turn, on a ring or in
 * a row. It takes no focus; `label` with `speak` tells a screen reader what is loading.
 */
export function Spinner(props: SpinnerProps): Element {
  const round = useRound();
  const say = useAnnounce();
  const reduced = useReducedMotion();
  const rest = omit(props, "shape", "size", "count", "dotSize", "dot", "period", "label", "speak", "animated");
  const ring = () => (props.shape ?? "ring") === "ring";
  const size = () => props.size ?? 64;
  const count = () => Math.max(1, Math.floor(props.count ?? (ring() ? 8 : 3)));
  const dot = () => props.dotSize ?? (ring() ? size() / 6 : size() / 2);
  const phase = createLoop(() => ({ period: props.period ?? 1000, running: props.animated !== false }));
  const alpha = (i: number) => {
    if (props.animated === false) return i === 0 ? 1 : 0.4;
    if (reduced()) return pulse(phase(), 0.35, 1);
    return spinnerAlpha(i, count(), phase(), ring() ? 0.15 : 0.3);
  };
  createEffect(
    () => (props.speak ? props.label : undefined),
    (label) => {
      if (label) say(label);
    },
  );
  return (
    <Box {...rest} width={ring() ? size() : count() * dot() + (count() - 1) * (dot() / 2)} height={size()}>
      {ring() ? (
        <DotRing size={size()} count={count()} dot={dot()} fill={props.dot} alpha={alpha} />
      ) : (
        <Box direction="row" align="center" gap={dot() / 2} height={size()}>
          <For each={Array.from({ length: count() }, (_, i) => i)} keyed={false}>
            {(_, i) => <Box style={props.dot} width={dot()} height={dot()} radius={round(dot() / 2)} alpha={alpha(i)} />}
          </For>
        </Box>
      )}
    </Box>
  );
}
