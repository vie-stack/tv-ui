import { controlHeight, focusFill, focusFills, focusRing, noRing } from "@tv-ui/core";
import { Show, createSignal, omit, type Element } from "solid-js";
import { Button as BaseButton, Text, useFocusVisible, type ButtonProps as BaseButtonProps, type OmitProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends OmitProps<BaseButtonProps, "children"> {
  /** Text shown on the button. Also announced, unless `label` is set. */
  children: string;
  /** Draws an icon or a small picture before the text, `size` high and at most as wide (the text's line). Not announced. */
  icon?: (size: number) => Element;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * How focus shows: `"fill"` turns the button to the theme's focus fill (`colors.focus`, its text
   * `colors.focusForeground`), `"ring"` draws the focus ring outside it. Default: the theme's
   * `focus.buttons`, `"fill"` in the built-in themes.
   */
  focusStyle?: "fill" | "ring";
}

/**
 * A styled button: theme colors per variant, size from the type scale. Focus turns it to the
 * theme's focus fill, or draws the ring outside it with `focusStyle="ring"` (and the theme's
 * `focus.scale`, 1 by default).
 */
export function Button(props: ButtonProps) {
  const theme = useTheme();
  const rest = omit(props, "children", "icon", "variant", "size", "label", "focusStyle", "onFocusChange");
  const shown = useFocusVisible();
  const [focused, setFocused] = createSignal(false);
  const fills = () => focusFills(theme, props.focusStyle);
  const colors = () => {
    const c = theme.colors;
    switch (props.variant ?? "primary") {
      case "secondary":
        return [c.secondary, c.secondaryForeground] as const;
      case "ghost":
        return ["#00000000", c.foreground] as const;
      case "danger":
        return [c.destructive, c.destructiveForeground] as const;
      default:
        return [c.primary, c.primaryForeground] as const;
    }
  };
  const size = () => props.size ?? "md";
  const text = () => theme.typography[size()];
  const paddingX = () => theme.spacing[size() === "sm" ? "sm" : size() === "md" ? "md" : "lg"];
  return (
    <BaseButton
      style={{
        direction: "row",
        // Without a width the button fits its text (the padding centers it); with one, the text is centered.
        justify: props.width === undefined ? "start" : "center",
        align: "center",
        // Between the icon and the text: with the text's size, so a phone's larger text keeps its room.
        gap: Math.round(text().lineHeight / 3),
        // A phone held upright makes a medium or large button a finger's size (`controlHeight`); a small
        // one stays compact (a chip, a tag).
        height: size() === "sm" ? text().lineHeight + 2 * theme.spacing.xs : controlHeight(theme, text().lineHeight + 2 * theme.spacing.xs),
        padding: [0, paddingX()],
        color: colors()[0],
        // Base values for every key a state sets: leaving a state restores them from here.
        scale: 1,
        border: noRing(theme),
        alpha: 1,
        radius: theme.radius.md,
        $focus: fills() ? { scale: theme.focus.scale, color: focusFill(theme).fill } : { scale: theme.focus.scale, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
      label={props.label ?? props.children}
      onFocusChange={(on) => {
        setFocused(on);
        props.onFocusChange?.(on);
      }}
      {...rest}
    >
      <Show when={props.icon}>{(icon) => icon()(text().lineHeight)}</Show>
      <Text
        fontFamily={theme.typography.fontFamily}
        fontSize={text().fontSize}
        lineHeight={text().lineHeight}
        color={fills() && focused() && shown() ? focusFill(theme).ink : colors()[1]}
      >
        {props.children}
      </Text>
    </BaseButton>
  );
}
