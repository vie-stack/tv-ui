// The styled swipe row: the base one with the theme's look, a surface with the theme's corners over an
// action in the destructive color, as wide as its text. Opt-in: `@tv-ui/component/swipe-row`.
import { omit, type Element } from "solid-js";
import { focusFill, noRing } from "@tv-ui/core";
import { Text, useFocusVisible, useMeasureText, type BoxStyleSheet, type OmitProps } from "@tv-ui/base";
import { SwipeRow as BaseSwipeRow, type SwipeRowProps as BaseSwipeRowProps } from "@tv-ui/base/swipe-row";
import { useTheme } from "../theme";
import { toneColors, type Tone } from "../theme/tone";

export interface SwipeRowProps extends OmitProps<BaseSwipeRowProps, "actionWidth" | "actionStyle"> {
  /** The action's color. Default `"danger"`: it deletes. */
  tone?: Tone;
  /** The action's width. Default: its label's, with `spacing.lg` on both sides. */
  actionWidth?: number;
}

/**
 * A styled row with an action behind its end: drag it aside with a finger or a mouse and "Delete" shows,
 * in the theme's destructive color; past a third of it the row stays open. On a remote or a keyboard Right
 * shows it with the focus on it, and the Delete key does it. One row is open at a time.
 */
export function SwipeRow(props: SwipeRowProps): Element {
  const theme = useTheme();
  const measure = useMeasureText();
  const visible = useFocusVisible();
  const type = () => theme.typography.md;
  const tone = () => toneColors(theme, props.tone ?? "danger");
  const width = () =>
    props.actionWidth ?? Math.ceil(measure(props.actionLabel, { fontFamily: theme.typography.fontFamily, fontSize: type().fontSize })) + 2 * theme.spacing.lg;
  const rowStyle = (): BoxStyleSheet => ({
    color: theme.colors.surface,
    radius: theme.radius.md,
    border: noRing(theme),
    alpha: 1,
    $focus: { color: focusFill(theme).fill },
    $disabled: { alpha: 0.4 },
    ...props.style,
  });
  const rest = omit(props, "tone", "actionWidth", "action", "style");
  return (
    <BaseSwipeRow
      {...rest}
      style={rowStyle()}
      actionWidth={width()}
      actionStyle={{ color: tone().fill, radius: theme.radius.md, border: noRing(theme), $focus: { color: focusFill(theme).fill } }}
      action={
        props.action ??
        ((focused) => (
          <Text fontFamily={theme.typography.fontFamily} fontSize={type().fontSize} lineHeight={type().lineHeight} color={focused() && visible() ? focusFill(theme).ink : tone().foreground}>
            {props.actionLabel}
          </Text>
        ))
      }
    />
  );
}
