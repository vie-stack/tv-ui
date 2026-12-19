import { omit, untrack, type Element } from "solid-js";
import { roundRadius, noRing, type Color } from "@tv-ui/core";
import { Box, SplitPane as BaseSplitPane, type SplitPaneProps as BaseSplitPaneProps, type OmitProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { SplitPaneHandleState } from "@tv-ui/base";

export interface SplitPaneProps extends OmitProps<BaseSplitPaneProps, "handleStyle" | "handle"> {
  /** Divider color at rest. Default `theme.colors.border`. */
  handleColor?: Color;
}

/**
 * A styled resizable split container: draws a subtle themed divider with a centered grip bar that
 * highlights on hover, focus, and drag, showing a `col-resize` or `row-resize` cursor.
 */
export function SplitPane(props: SplitPaneProps): Element {
  const theme = useTheme();
  const c = theme.colors;
  const vertical = untrack(() => props.orientation === "vertical");
  const rest = omit(props, "handleColor", "handleSize");
  const thickness = () => props.handleSize ?? Math.max(6, theme.spacing.xs);

  return (
    <BaseSplitPane
      {...rest}
      handleSize={thickness()}
      handleStyle={{
        color: props.handleColor ?? c.border,
        scale: 1,
        border: noRing(theme),
        $hover: { color: c.mutedForeground },
        $focus: { color: c.focus, scale: theme.focus.scale },
        $pressed: { color: c.ring },
        $disabled: { alpha: 0.4 },
      }}
      handle={(state) => (
        <Box
          width={vertical ? 32 : 2}
          height={vertical ? 2 : 32}
          radius={roundRadius(theme, 1)}
          color={state.dragging || state.focused ? c.focusForeground : c.mutedForeground}
        />
      )}
    />
  );
}
