import { For, createEffect, createMemo, createSignal, omit, untrack, type Accessor, type Element } from "solid-js";
import {
  indeterminateSegment,
  progressFraction,
  progressLabel,
  progressMilestone,
  progressSegments,
  pulse,
  spinnerAlpha,
} from "@tv-ui/core";
import { Box, useAnnounce, type BoxProps, type BoxStyle, type HostLayout, type Motion, type OmitProps } from "../host";
import { createLoop, useReducedMotion } from "../motion";
import { DotRing } from "../spinner/DotRing";

export interface ProgressStateProps {
  /** How far the task has gone, between `min` and `max`. Clamped. */
  value?: number;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** The progress is unknown: the indicator loops instead of showing `value`. */
  indeterminate?: boolean;
  /** What the task is, for announcements: `"Downloading"`. */
  label?: string;
  /** Read in place of the percentage, e.g. `(value) => `${value} of 10 files``. */
  valueText?: (value: number, fraction: number) => string;
  /**
   * Announces the progress each time it crosses a multiple of this fraction (`0.25`: at 25, 50, 75
   * and 100 percent), and when it completes. Default: no announcements.
   */
  announceEvery?: number;
}

export interface ProgressState {
  /** From 0 to 1. */
  fraction: Accessor<number>;
  indeterminate: Accessor<boolean>;
  /** What an announcer reads now, e.g. `"Downloading, 45 percent"`. */
  text: Accessor<string>;
}

/**
 * The state every progress indicator shares: the fraction, the text an announcer reads, and the
 * milestone announcements `announceEvery` asks for. Call it during setup; for a progress look of your own.
 */
export function createProgress(props: ProgressStateProps): ProgressState {
  const announce = useAnnounce();
  const fraction = () => progressFraction(props.value, { min: props.min, max: props.max });
  const indeterminate = () => !!props.indeterminate;
  const text = () =>
    progressLabel(props.label, {
      fraction: fraction(),
      indeterminate: indeterminate(),
      valueText: props.valueText?.(Math.max(props.min ?? 0, Math.min(props.max ?? 100, props.value ?? 0)), fraction()),
    });
  // Through a memo, as in Image: a virtual list may give the card it is in another item.
  let previous = untrack(createMemo(fraction));
  createEffect(
    () => (indeterminate() ? null : fraction()),
    (next) => {
      if (next === null) return;
      const step = props.announceEvery;
      const reached = step === undefined ? null : progressMilestone(previous, next, step);
      previous = next;
      if (reached !== null) announce(untrack(text));
    },
  );
  return { fraction, indeterminate, text };
}

/** How the indicator of an unknown progress loops: a sliding segment, or a pulse when motion is reduced. */
function useIndeterminate(props: { period?: number; animated?: boolean }, on: Accessor<boolean>, period: number) {
  const reduced = useReducedMotion();
  const animated = () => props.animated !== false;
  const phase = createLoop(() => ({ period: props.period ?? period, running: on() && animated() }));
  return { phase, still: () => !animated(), reduced };
}

export interface ProgressProps extends ProgressStateProps, OmitProps<BoxProps, "children"> {
  /**
   * A second, lighter value under the indicator, in the same range: what a video player has
   * buffered ahead of the playhead.
   */
  buffer?: number;
  /** Splits the bar into this many equal segments with gaps, filled in turn (stories, the steps of a setup). */
  steps?: number;
  /** Space between segments, with `steps`. Default 8. */
  stepGap?: number;
  /** Look of the track (each segment's, with `steps`). */
  track?: BoxStyle;
  /** Look of the indicator. */
  indicator?: BoxStyle;
  /** Look of the `buffer` indicator. */
  bufferIndicator?: BoxStyle;
  /** How a change of `value` animates the indicator. Default 300 ms, ease-out; none while motion is reduced. */
  motion?: Motion;
  /** One loop of the indeterminate indicator, in milliseconds. Default 1600. */
  period?: number;
  /** `false` stops every animation: the indicator jumps, and an unknown progress shows a still, half-lit track. Default `true`. */
  animated?: boolean;
}

/**
 * An unstyled progress bar: a track and an indicator as wide as `value` is far along, with an
 * optional buffer, steps, and a looping indicator while the progress is unknown. It takes no focus;
 * `label` and `announceEvery` let a screen reader follow it.
 */
export function Progress(props: ProgressProps): Element {
  const state = createProgress(props);
  const rest = omit(
    props,
    "value",
    "min",
    "max",
    "indeterminate",
    "label",
    "valueText",
    "announceEvery",
    "buffer",
    "steps",
    "stepGap",
    "track",
    "indicator",
    "bufferIndicator",
    "motion",
    "period",
    "animated",
    "onLayout",
  );
  const [laid, setLaid] = createSignal<HostLayout | null>(null);
  const width = () => props.width ?? props.style?.width ?? laid()?.width ?? 0;
  const height = () => props.height ?? props.style?.height ?? laid()?.height ?? 0;
  const loop = useIndeterminate(props, state.indeterminate, 1600);
  const reduced = loop.reduced;
  const move = (): BoxProps["transition"] =>
    props.animated === false || reduced() ? undefined : { width: props.motion ?? { duration: 300, easing: "ease-out" } };
  const bufferFraction = () => progressFraction(props.buffer, { min: props.min, max: props.max });
  const steps = () => Math.max(1, Math.floor(props.steps ?? 1));
  const gap = () => (steps() > 1 ? (props.stepGap ?? 8) : 0);
  const segmentWidth = () => (width() - gap() * (steps() - 1)) / steps();

  /** The indicator of one segment, from its fill (0 to 1): a bar, or the loop while the progress is unknown. */
  const indicator = (fill: () => number, w: () => number) => {
    const indeterminate = () => state.indeterminate();
    const slide = () => (indeterminate() && !loop.still() && !reduced() ? indeterminateSegment(loop.phase(), w()) : null);
    return (
      <Box
        style={props.indicator}
        x={slide()?.x ?? 0}
        y={0}
        width={slide()?.width ?? (indeterminate() ? w() : fill() * w())}
        height={height()}
        alpha={indeterminate() ? (loop.still() ? 0.5 : reduced() ? pulse(loop.phase(), 0.35, 1) : 1) : 1}
        transition={indeterminate() ? undefined : move()}
      />
    );
  };

  const segment = (fill: () => number, buffered: () => number, w: () => number) => (
    <Box style={props.track} width={w()} height={height()} clip>
      {props.buffer !== undefined ? (
        <Box
          style={props.bufferIndicator}
          x={0}
          y={0}
          width={state.indeterminate() ? 0 : buffered() * w()}
          height={height()}
          transition={move()}
        />
      ) : null}
      {indicator(fill, w)}
    </Box>
  );

  return (
    <Box {...rest} direction="row" gap={gap()} onLayout={(l) => (setLaid(l), props.onLayout?.(l))}>
      {steps() > 1 ? (
        <For each={progressSegments(state.fraction(), steps())} keyed={false}>
          {(fill, i) =>
            segment(
              fill,
              () => progressSegments(bufferFraction(), steps())[i] ?? 0,
              segmentWidth,
            )
          }
        </For>
      ) : (
        segment(state.fraction, bufferFraction, width)
      )}
    </Box>
  );
}

export interface ProgressCircleProps extends ProgressStateProps, OmitProps<BoxProps, "children" | "width" | "height"> {
  /** Width and height. Default 96. */
  size?: number;
  /** How many dots make the ring. Default 12. */
  dots?: number;
  /** Width and height of each dot. Default `size / 8`. */
  dotSize?: number;
  /** Look of the dots that are not reached yet. */
  track?: BoxStyle;
  /** Look of the dots that are. */
  indicator?: BoxStyle;
  /** One turn of the indeterminate ring, in milliseconds. Default 1000. */
  period?: number;
  /** `false` stops the indeterminate ring's animation. Default `true`. */
  animated?: boolean;
  /** Drawn in the middle: a percentage, an icon. */
  children?: Element;
}

/**
 * An unstyled progress ring: dots around a circle that fill clockwise from the top as `value` goes
 * up (the dot at the edge fades in), and that chase each other while the progress is unknown.
 */
export function ProgressCircle(props: ProgressCircleProps): Element {
  const state = createProgress(props);
  const rest = omit(
    props,
    "value",
    "min",
    "max",
    "indeterminate",
    "label",
    "valueText",
    "announceEvery",
    "size",
    "dots",
    "dotSize",
    "track",
    "indicator",
    "period",
    "animated",
    "children",
  );
  const size = () => props.size ?? 96;
  const count = () => Math.max(1, Math.floor(props.dots ?? 12));
  const loop = useIndeterminate(props, state.indeterminate, 1000);
  const alpha = (i: number) => {
    if (!state.indeterminate()) return Math.max(0, Math.min(1, state.fraction() * count() - i));
    if (loop.still()) return 0.5;
    return loop.reduced() ? pulse(loop.phase(), 0.35, 1) : spinnerAlpha(i, count(), loop.phase(), 0);
  };
  return (
    <Box {...rest} width={size()} height={size()}>
      <DotRing size={size()} count={count()} dot={props.dotSize ?? size() / 8} track={props.track} fill={props.indicator} alpha={alpha}>
        {props.children}
      </DotRing>
    </Box>
  );
}
