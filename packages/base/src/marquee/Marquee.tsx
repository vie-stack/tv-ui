import { Show, createMemo, createSignal, type Accessor, type Element } from "solid-js";
import { MARQUEE_DEFAULTS, marqueeOffset, marqueeStarted, marqueeTravel, type MarqueeTiming } from "@tv-ui/core";
import { Box, Text, useFocusVisible, useMeasureText, type FocusableProps, type HostPointerEvent, type TextProps } from "../host";
import { createElapsed, useReducedMotion } from "../motion";

/** How a marquee moves: see {@link MarqueeTiming}. Every field is optional. */
export type MarqueeOptions = Omit<MarqueeTiming, "textWidth" | "width">;

export interface MarqueeProps extends Pick<TextProps, "fontFamily" | "fontSize" | "fontWeight" | "lineHeight" | "color">, MarqueeOptions {
  /** The text: one line. */
  children: string;
  /** The box the text shows in, in stage pixels. Text wider than this is cut with an ellipsis, and moves while `active`. */
  width: number;
  x?: number;
  y?: number;
  alpha?: number;
  /**
   * Whether the text moves: set it while the item it names is focused or hovered (see
   * {@link createMarqueeTrigger}). While `false` it shows from its start, cut with an ellipsis.
   * Default `true`.
   */
  active?: boolean;
}

/**
 * Unstyled one-line text that scrolls sideways while `active` when it is too wide for its `width`,
 * so a cut title can be read in full on a TV. Text that fits never moves. While active and too wide,
 * it rests for `delay`, then moves at `speed` pixels per second (one box moved inside a clipping box,
 * drawn at fractions of a pixel: no text is laid out or drawn again per frame), rests for `pause`, and
 * starts over (`loop`: a copy follows `gap` pixels behind, or the start shows again). When it stops
 * being active it is back at its start, cut with an ellipsis. Under reduced motion it never moves. It
 * takes no focus; the screen reader reads the label of the focusable around it.
 */
export function Marquee(props: MarqueeProps): Element {
  const measure = useMeasureText();
  const reduced = useReducedMotion();
  // Measured only while it may move: a row of cards given new titles measures none of them.
  const textWidth = createMemo(() => (props.active === false ? 0 : measure(props.children, { fontFamily: props.fontFamily, fontSize: props.fontSize, fontWeight: props.fontWeight })));
  const timing = (): MarqueeTiming => ({
    textWidth: textWidth(),
    width: props.width,
    speed: props.speed,
    delay: props.delay,
    pause: props.pause,
    loop: props.loop,
    gap: props.gap,
  });
  // Measured only while it may move: a row of cards given new titles measures none of them.
  const travel = createMemo(() => (props.active === false ? 0 : marqueeTravel(timing())));
  // The clock runs only while the text is wider than its box and may move.
  const elapsed = createElapsed(() => props.active !== false && !reduced() && travel() > 0);
  const started = createMemo(() => travel() > 0 && marqueeStarted(elapsed(), timing()));
  const offset = createMemo(() => (started() ? marqueeOffset(elapsed(), timing()) : 0));
  const font = () => ({
    fontFamily: props.fontFamily,
    fontSize: props.fontSize,
    fontWeight: props.fontWeight,
    lineHeight: props.lineHeight,
    color: props.color,
  });
  const height = () => props.lineHeight ?? Math.round((props.fontSize ?? 30) * 1.3);
  return (
    // Clips only while it moves: a still line is cut by its own width.
    <Box x={props.x} y={props.y} alpha={props.alpha} width={props.width} height={height()} clip={started()}>
      <Show
        when={started()}
        fallback={
          <Text {...font()} width={props.width} maxLines={1}>
            {props.children}
          </Text>
        }
      >
        {/* One box moves and carries the line and its copy. It is as wide as they are: a renderer
            skips a box that left the clip with all it holds. */}
        <Box smooth x={-offset()} width={travel() + textWidth()} height={height()}>
          <Text {...font()}>{props.children}</Text>
          <Show when={(props.loop ?? MARQUEE_DEFAULTS.loop) === "gap"}>
            <Text {...font()} x={travel()}>
              {props.children}
            </Text>
          </Show>
        </Box>
      </Show>
    </Box>
  );
}

/** What {@link createMarqueeTrigger} returns: whether the marquee moves, and the handlers to put on its focusable. */
export interface MarqueeTrigger {
  /** `true` while the focusable is focused with its focus look showing, or hovered by the pointer. */
  active: Accessor<boolean>;
  /** Spread on the focusable whose text moves. They call `props.onFocusChange` and `props.onHover` too. */
  focusable: Pick<FocusableProps, "onFocusChange" | "onHover">;
}

/**
 * Tracks when a focusable's marquee should move: while it holds the focus and the focus look shows
 * (not while the pointer is in use, `useFocusVisible`), or while the pointer hovers it (with the
 * adapter's `hover` extension). Chains to `props`' own `onFocusChange` and `onHover`. Call it during setup.
 *
 * ```tsx
 * const trigger = createMarqueeTrigger(props);
 * <Focusable {...props} {...trigger.focusable}>
 *   <Marquee width={300} active={trigger.active()}>{props.title}</Marquee>
 * </Focusable>
 * ```
 */
export function createMarqueeTrigger(props: Pick<FocusableProps, "onFocusChange" | "onHover"> = {}): MarqueeTrigger {
  const visible = useFocusVisible();
  const [focused, setFocused] = createSignal(false);
  const [hovered, setHovered] = createSignal(false);
  return {
    active: () => (focused() && visible()) || hovered(),
    focusable: {
      onFocusChange: (on: boolean) => {
        setFocused(on);
        props.onFocusChange?.(on);
      },
      onHover: (event: HostPointerEvent | null) => {
        setHovered(!!event);
        props.onHover?.(event);
      },
    },
  };
}
