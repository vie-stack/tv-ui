// The styled swipe pad: the base one as a surface with a faint arrow at each edge, which lights for the way a step
// went, and a soft dot under the finger. Opt-in: `@tv-ui/component/swipe-pad`.
import { createSignal, omit, onCleanup, type Element } from "solid-js";
import { focusRing, noRing, roundRadius, withAlpha } from "@tv-ui/core";
import { chevronDown, chevronLeft, chevronRight, chevronUp } from "@tv-ui/core/icons";
import { Box, type BoxStyleSheet } from "@tv-ui/base";
import { SwipePad as BaseSwipePad, type SwipeDirection, type SwipePadProps as BaseSwipePadProps } from "@tv-ui/base/swipe-pad";
import { Icon } from "../icon";
import { useTheme } from "../theme";

export type { SwipeDirection };

export interface SwipePadProps extends BaseSwipePadProps {
  /** Drawn over the pad's middle, under the finger's dot: a line that says how to use it. */
  children?: Element;
}

const ARROWS = [
  ["up", chevronUp],
  ["down", chevronDown],
  ["left", chevronLeft],
  ["right", chevronRight],
] as const;
/** How long an arrow stays lit after its step, in ms: longer than the slowest repeat, so it does not blink. */
const LIT = 320;

/**
 * A styled touch pad: swipe on it to move the focus of the screen it controls, tap it for OK. An arrow at each edge
 * lights for the way a step went and a soft dot follows the finger.
 */
export function SwipePad(props: SwipePadProps): Element {
  const theme = useTheme();
  const [point, setPoint] = createSignal<{ x: number; y: number } | null>(null, { ownedWrite: true });
  /** The dot goes out where the finger was. */
  const [last, setLast] = createSignal({ x: 0, y: 0 }, { ownedWrite: true });
  const [lit, setLit] = createSignal<SwipeDirection | null>(null, { ownedWrite: true });
  let out: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(out));
  const dot = () => theme.spacing.xl + theme.spacing.sm;
  const arrow = () => theme.typography.lg.lineHeight;
  const fade = () => ({ alpha: { duration: theme.motion.duration, easing: theme.motion.easing } });
  const place = (way: SwipeDirection) => {
    const [w, h, a, edge] = [props.width, props.height, arrow(), theme.spacing.md];
    return {
      x: way === "left" ? edge : way === "right" ? w - edge - a : (w - a) / 2,
      y: way === "up" ? edge : way === "down" ? h - edge - a : (h - a) / 2,
    };
  };
  const style = (): BoxStyleSheet => ({
    color: theme.colors.secondary,
    radius: theme.radius.lg,
    border: noRing(theme),
    alpha: 1,
    // The dot is the finger's look: the whole pad neither lights under the mouse nor darkens under a finger.
    $hover: {},
    $active: {},
    $focus: { border: focusRing(theme) },
    $disabled: { alpha: 0.4 },
    ...props.style,
  });
  const rest = omit(props, "children", "style", "onStep", "onPoint");
  return (
    <BaseSwipePad
      {...rest}
      style={style()}
      onStep={(way, repeat) => {
        clearTimeout(out);
        setLit(way);
        out = setTimeout(() => setLit(null), LIT);
        props.onStep(way, repeat);
      }}
      onPoint={(at) => {
        if (at) setLast(at);
        setPoint(at);
        props.onPoint?.(at);
      }}
    >
      {ARROWS.map(([way, icon]) => (
        <Box x={place(way).x} y={place(way).y} width={arrow()} height={arrow()} alpha={lit() === way ? 1 : 0.35} transition={fade()}>
          <Icon icon={icon} size={arrow()} color={theme.colors.secondaryForeground} />
        </Box>
      ))}
      <Box width={props.width} height={props.height} direction="column" align="center" justify="center">
        {props.children}
      </Box>
      <Box
        x={last().x - dot() / 2}
        y={last().y - dot() / 2}
        width={dot()}
        height={dot()}
        radius={roundRadius(theme, dot() / 2)}
        color={withAlpha(theme.colors.secondaryForeground, 0.25)}
        alpha={point() ? 1 : 0}
        transition={fade()}
      />
    </BaseSwipePad>
  );
}
