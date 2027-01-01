import { focusFill, focusFills, focusRing, borderWidth } from "@tv-ui/core";
import { createMemo, omit, type Element } from "solid-js";
import type { ThemeTokens } from "@tv-ui/core";
import { Box, Keyboard as BaseKeyboard, type KeyboardLook, type KeyboardProps as BaseKeyboardProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export {
  actionKey,
  bottomRow,
  chars,
  createKeyboardTarget,
  defaultKeyboardLayouts,
  layoutKey,
  qwertyLayout,
  symbolsLayout,
  symbolsMoreLayout,
  type KeyboardAction,
  type KeyboardControl,
  type KeyboardField,
  type KeyboardKey,
  type KeyboardKeyState,
  type KeyboardLayout,
  type KeyboardLook,
  type KeyboardTarget,
  type KeyPosition,
} from "@tv-ui/base";

/** `sm`, `md` (the default) or `lg`: the key size and type size from the theme's scale. */
export type KeyboardSize = "sm" | "md" | "lg";

/**
 * `"filled"` (the default): keys on `muted` and `secondary` fills, the focused key in the theme's
 * focus fill (or ringed, with `focusStyle="ring"`). `"outline"`: keys with no fill, a `border` outline and `radius.md` corners, the
 * focused one filled in `foreground` with its text in `background`, and action keys' text as large
 * as the characters.
 */
export type KeyboardVariant = "filled" | "outline";

export interface KeyboardProps extends BaseKeyboardProps {
  /** Key size and type size from the theme's scale. Default `"md"`. */
  size?: KeyboardSize;
  /** The keys' look: `"filled"` (default) or `"outline"`. */
  variant?: KeyboardVariant;
  /** Draws the keys on a `colors.surface` panel. Default `true`. */
  panel?: boolean;
  /**
   * How the focused key of the `"filled"` variant shows focus: `"fill"` takes the theme's focus fill
   * (`colors.focus`, its text `colors.focusForeground`), `"ring"` draws the focus ring outside it.
   * Default: the theme's `focus.buttons`.
   */
  focusStyle?: "fill" | "ring";
}

/**
 * The keys' look in `theme` at `size`: square keys as tall as a line of `typography[size]` plus
 * `spacing.sm` above and below, `muted` character keys, `secondary` action keys whose text is a step smaller on the type
 * scale, the tone keys' marks as large as a letter, `primary` for Done
 * and Shift or Caps lock while on, and the focused key in the focus fill or ringed (`focusStyle`,
 * default the theme's `focus.buttons`). With `variant` `"outline"`, see `KeyboardVariant`.
 */
export function keyboardLook(theme: ThemeTokens, size: KeyboardSize = "md", variant: KeyboardVariant = "filled", focusStyle?: "fill" | "ring"): KeyboardLook {
  const c = theme.colors;
  const type = theme.typography[size];
  const height = type.lineHeight + 2 * theme.spacing.sm;
  const action = theme.typography[size === "lg" ? "md" : "sm"].fontSize;
  const filled: KeyboardLook = {
    keyWidth: height,
    keyHeight: height,
    gap: theme.spacing.xs,
    radius: theme.radius.sm,
    fontFamily: theme.typography.fontFamily,
    fontSize: type.fontSize,
    actionFontSize: action,
    textColor: c.foreground,
    keyColor: c.muted,
    actionKeyColor: c.secondary,
    activeKeyColor: c.primary,
    activeTextColor: c.primaryForeground,
    ...(focusFills(theme, focusStyle)
      ? { focus: { scale: theme.focus.scale, color: focusFill(theme).fill }, focusTextColor: focusFill(theme).ink }
      : { focus: { scale: theme.focus.scale, border: focusRing(theme) } }),
    transition: {
      scale: { duration: theme.motion.duration, easing: theme.motion.easing },
      color: { duration: theme.motion.duration, easing: theme.motion.easing },
    },
  };
  if (variant === "filled") return filled;
  const outline = { width: borderWidth(theme), color: c.border };
  return {
    ...filled,
    actionFontSize: type.fontSize,
    iconSize: type.fontSize,
    radius: theme.radius.md,
    keyColor: "#00000000",
    actionKeyColor: "#00000000",
    border: outline,
    focusTextColor: c.background,
    focus: { scale: theme.focus.scale, color: c.foreground, border: { width: outline.width, color: c.foreground } },
  };
}

/**
 * An on-screen keyboard with the theme's look, built on the base
 * Keyboard: keys sized from the type scale on a `surface` panel, the focused key in the theme's
 * focus fill (or ringed). The arrows move by where keys are on screen, a layout switch keeps focus in place,
 * and OK types into the bound Input or the keyboard's own value.
 */
export function Keyboard(props: KeyboardProps): Element {
  const theme = useTheme();
  const rest = omit(props, "size", "variant", "panel", "look", "x", "y", "focusStyle");
  const panel = () => props.panel !== false;
  // Made once per theme: every key reads it, many times for each move.
  const look = createMemo(() => ({ ...keyboardLook(theme, props.size, props.variant, props.focusStyle), ...props.look }));
  return (
    <Box
      x={props.x}
      y={props.y}
      padding={panel() ? theme.spacing.sm : 0}
      radius={theme.radius.md}
      color={panel() ? theme.colors.surface : "#00000000"}
      direction="row"
    >
      <BaseKeyboard {...rest} look={look()} />
    </Box>
  );
}
