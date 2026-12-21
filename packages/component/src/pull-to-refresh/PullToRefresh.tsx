// The styled pull to refresh: the base one with the theme's look, a ring of dots in the foreground
// color that fills as the pull nears the threshold and turns while the app refreshes, with what it says
// beside it in the muted color. Opt-in: `@tv-ui/component/pull-to-refresh`.
import { omit, type Element } from "solid-js";
import { Box, Text, type Color, type OmitProps } from "@tv-ui/base";
import {
  PullToRefresh as BasePullToRefresh,
  PullToRefreshDots,
  type PullToRefreshProps as BasePullToRefreshProps,
  type PullToRefreshState,
} from "@tv-ui/base/pull-to-refresh";
import { useTheme } from "../theme";

export { PULL_TO_REFRESH_LABELS, PullToRefreshDots, type PullPhase, type PullToRefreshControl, type PullToRefreshLabels, type PullToRefreshState } from "@tv-ui/base/pull-to-refresh";

export interface PullToRefreshProps extends OmitProps<BasePullToRefreshProps, "dot" | "dotRingSize"> {
  /** The dots' color. Default `colors.foreground`. */
  color?: Color;
  /** Shows what the indicator says beside its dots. Default `true`. */
  showLabel?: boolean;
}

/** The ring's size for a theme: twice its small text, so it reads at the text's scale (a phone's too). */
const ringOf = (fontSize: number) => 2 * fontSize;

/**
 * A styled pull to refresh around a page: a finger (or a mouse's drag, with the adapter's
 * `pullToRefresh` extension) that pulls the page down from its top brings in a ring of dots that fills
 * as it goes, "Release to refresh" past the threshold, and a turning ring while `onRefresh` runs. On a
 * TV it is inert; `control`'s `refresh()` refreshes from a key.
 */
export function PullToRefresh(props: PullToRefreshProps): Element {
  const theme = useTheme();
  const rest = omit(props, "color", "showLabel", "indicatorHeight", "indicator");
  const ring = () => ringOf(theme.typography.sm.fontSize);
  const hold = () => props.indicatorHeight ?? Math.round(ring() * 2.25);
  const dot = { get color() { return props.color ?? theme.colors.foreground; } };
  const indicator = (state: PullToRefreshState) =>
    props.indicator ? (
      props.indicator(state)
    ) : (
      <Box width={state.width()} height={state.height()} direction="row" justify="center" align="center" gap={theme.spacing.sm}>
        <PullToRefreshDots state={state} size={ring()} dot={dot} />
        {props.showLabel !== false ? (
          <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
            {state.label()}
          </Text>
        ) : null}
      </Box>
    );
  return <BasePullToRefresh {...rest} indicatorHeight={hold()} indicator={indicator} />;
}
