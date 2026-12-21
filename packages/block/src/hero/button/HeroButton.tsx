import { Show, omit } from "solid-js";
import { withAlpha } from "@tv-ui/core";
import { Focusable, Icon, Text, useTheme, type FocusableProps, type IconData, type OmitProps } from "@tv-ui/component";
import { rowStyle, textOf, useRowFocus } from "../../shared/style";
import { actionsGap, actionsHeight } from "../../shared/layout";

export interface HeroButtonProps extends OmitProps<FocusableProps, "children"> {
  /** The button's text, also announced unless `label` is set. Without it the button is a round icon. */
  children?: string;
  /** A vector icon before the text, or alone in a round button: `play`, `info`, `heart` from `@tv-ui/core/icons`. */
  icon?: IconData;
  /** Fills the icon's shapes: a solid heart once the title is in the list. */
  iconFill?: boolean;
  /**
   * `"primary"` (default): the theme's `colors.primary` with its `primaryForeground` text (white with
   * dark text in the dark theme). `"secondary"`: a dark see-through fill with light text.
   */
  variant?: "primary" | "secondary";
}

/**
 * A hero's button: a text with an icon before it ("Watch now" with a play icon), or a round icon
 * alone (add to my list). As tall as the hero's row of actions. Focus turns it to the theme's focus
 * fill, as every button; it never grows. Give a round one a `label`: it has no text to announce.
 */
export function HeroButton(props: HeroButtonProps) {
  const theme = useTheme();
  const height = actionsHeight(theme);
  const look = useRowFocus(theme);
  const primary = () => (props.variant ?? "primary") === "primary";
  const ink = () => look.ink(primary() ? theme.colors.primaryForeground : theme.colors.foreground);
  const text = textOf(theme, "md");
  const round = () => !props.children;
  const rest = omit(props, "children", "icon", "iconFill", "variant", "label", "onFocusChange");
  return (
    <Focusable
      style={rowStyle(
        theme,
        {
          direction: "row",
          align: "center",
          // Without a width the button fits its content (the padding centers it); a round one centers its icon.
          justify: round() ? "center" : "start",
          gap: actionsGap(theme),
          height,
          ...(round() ? { width: height } : {}),
          padding: round() ? 0 : [0, theme.spacing.md],
          radius: round() ? height / 2 : theme.radius.md,
        },
        primary() ? theme.colors.primary : withAlpha(theme.colors.secondary, 0.72),
      )}
      label={props.label ?? props.children}
      onFocusChange={(on) => {
        look.focus(on);
        props.onFocusChange?.(on);
      }}
      {...rest}
    >
      <Show when={props.icon}>
        <Icon icon={props.icon} fill={props.iconFill} size={Math.round(text.fontSize! * 1.1)} color={ink()} />
      </Show>
      <Show when={props.children}>
        <Text {...text} color={ink()}>
          {props.children!}
        </Text>
      </Show>
    </Focusable>
  );
}
