// A scrolling panel's gap under its header: `headerFade={headerFade()}` on a Dialog, an AlertDialog or a Sheet,
// from `@tv-ui/component/dialog/header-fade`. Opt-in: a panel without it ships none of it. `Fade` is the same
// fade for a page of your own that scrolls under a bar.
import { withAlpha, type Color, type ThemeTokens } from "@tv-ui/core";
import { Box } from "@tv-ui/base";
import { Repeat } from "solid-js";
import type { HeaderFade } from "../../overlay";
import { useTheme } from "../../theme";

/** How many gradients follow one another: enough that no bend between two shows. */
const PARTS = 8;
/** How far its full color reaches past the edge: a cut that falls between two pixels of the screen else shows a line of the content there. */
const OVER = 2;
/** How much of what is under it a fade covers at `t`, 0 at its edge to 1 at its end: flat at both, so neither shows as a line. */
export const fadeCover = (t: number): number => 1 - t * t * t * (t * (6 * t - 15) + 10);

/** How long a fade is by default: 28 CSS pixels on a phone. */
export const fadeLength = (theme: ThemeTokens): number => theme.spacing.lg + theme.spacing.sm;

export interface FadeProps {
  width: number;
  /** How long it is. Default {@link fadeLength}. */
  height?: number;
  /** What the content fades into: the color of what is beside the edge. */
  color: Color;
  /** The edge the content goes out at. Default `"top"`. */
  edge?: "top" | "bottom";
  /**
   * How much has scrolled past that edge, in pixels: the fade comes in with it and is whole after `whole` pixels, so
   * content at rest is never washed out. Default: whole.
   */
  past?: number;
  /** Default the theme's `spacing.sm`. */
  whole?: number;
}

/** A smooth fade of scrolling content into the color beside it, laid over the content's edge. */
export function Fade(props: FadeProps) {
  const theme = useTheme();
  const height = () => props.height ?? fadeLength(theme);
  // On whole pixels, so two parts neither overlap nor leave a line between them.
  const at = (i: number) => Math.round((height() * i) / PARTS) + (props.edge === "bottom" ? (i === PARTS ? OVER : 0) : i ? 0 : -OVER);
  const cover = (i: number) => withAlpha(props.color, fadeCover(props.edge === "bottom" ? 1 - i / PARTS : i / PARTS));
  return (
    <Box width={props.width} height={height()} alpha={props.past === undefined ? 1 : Math.max(0, Math.min(1, props.past / (props.whole ?? theme.spacing.sm)))}>
      <Repeat count={PARTS}>{(i) => <Box y={at(i)} width={props.width} height={at(i + 1) - at(i)} color={cover(i)} colorEnd={cover(i + 1)} />}</Repeat>
    </Box>
  );
}

export interface HeaderFadeOptions {
  /** How long the fade is, in pixels. Default the theme's `spacing.lg + spacing.sm`. */
  height?: number;
  /** How much of the gap under the header it takes; the rest stays empty. Default the theme's `spacing.sm`; never more than the gap. */
  gap?: number;
  /** The panel's color, which the content fades into. Default the theme's `colors.surface`. */
  color?: Color;
}

/**
 * Keeps the content of a panel that scrolls away from its title: it fades out a little below the header instead of
 * passing under the title's edge. The fade comes in with the first pixels of the scroll, and at its top the content
 * stands where it stands without it, so nothing is washed out and there is no second gap. A panel whose content fits
 * draws nothing more.
 */
export function headerFade(options: HeaderFadeOptions = {}): HeaderFade {
  const gap = (theme: ThemeTokens) => options.gap ?? theme.spacing.sm;
  const length = (theme: ThemeTokens) => options.height ?? fadeLength(theme);
  return {
    height: gap,
    length,
    draw: (size) => {
      const theme = useTheme();
      return <Fade width={size.width()} height={length(theme)} color={options.color ?? theme.colors.surface} past={size.past()} whole={size.height()} />;
    },
  };
}
