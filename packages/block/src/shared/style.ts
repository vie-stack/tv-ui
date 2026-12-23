// Looks every block shares, from theme tokens only. Internal: not a subpath of the package.
import { createSignal } from "solid-js";
import { focusFill, focusFills, focusRing, imageRing, noImageRing, noRing, pictureHover, useFocusVisible } from "@tv-ui/component";
import type { BoxProps, BoxStyleSheet, Color, Motion, TextProps, ThemeTokens } from "@tv-ui/component";
import type { FontWeightTokens } from "@tv-ui/core";

/** The theme's default transition. */
export const motionOf = (theme: ThemeTokens): Motion => ({ duration: theme.motion.duration, easing: theme.motion.easing });

/**
 * A focusable picture tile (a profile's avatar): the picture's ring on focus, around it with no
 * gap ({@link imageRing}; no scale unless the theme's `focus.scale` is above 1), 40% when disabled.
 * Every key a state sets has a base value, so leaving the state restores it.
 */
export function tileStyle(theme: ThemeTokens, base: BoxStyleSheet = {}): BoxStyleSheet {
  return {
    scale: 1,
    border: noImageRing(theme),
    alpha: 1,
    ...base,
    $focus: { scale: theme.focus.scale, border: imageRing(theme) },
    $disabled: { alpha: 0.4 },
  };
}

/**
 * A focusable row or chip that does not grow, button-like: on focus the theme's focus fill (with
 * `focus.buttons` `"ring"`, a surface fill and the ring outside it). `idle` is the fill when not
 * focused (transparent by default). Its text takes {@link useRowFocus}'s color.
 */
export function rowStyle(theme: ThemeTokens, base: BoxStyleSheet = {}, idle: Color = "#00000000"): BoxStyleSheet {
  return {
    color: idle,
    border: noRing(theme),
    alpha: 1,
    radius: theme.radius.md,
    ...base,
    $focus: focusFills(theme) ? { color: focusFill(theme).fill } : { color: theme.colors.surface, border: focusRing(theme) },
    $disabled: { alpha: 0.4 },
  };
}

/**
 * The text color of a {@link rowStyle} row: `ink(idle)` is the focus fill's text while the row
 * shows the focus fill, else `idle`. Pass `focus` to the row's `onFocusChange`. Call it once per row.
 */
export function useRowFocus(theme: ThemeTokens): { focus: (on: boolean) => void; ink: (idle: Color) => Color } {
  const shown = useFocusVisible();
  const [focused, setFocused] = createSignal(false);
  return {
    focus: setFocused,
    ink: (idle) => (focused() && shown() && focusFills(theme) ? focusFill(theme).ink : idle),
  };
}

export type TextSize = "sm" | "md" | "lg" | "display";

/** What a text is, for its weight (`typography.weight`): a page's title, a rail's heading. */
export type TextRole = keyof FontWeightTokens;

/**
 * Text props for one of the theme's sizes. `display` (a hero or page title) is `typography.display`,
 * else `typography.lg` scaled by 1.6, so it follows the theme's type scale. With `role` the text takes
 * that role's weight (`typography.weight`, regular without it).
 */
export function textOf(
  theme: ThemeTokens,
  size: TextSize,
  color?: Color | (() => Color),
  role?: TextRole,
): Pick<TextProps, "fontFamily" | "fontWeight" | "fontSize" | "lineHeight" | "color"> {
  const t = () => (size === "display" ? (theme.typography.display ?? theme.typography.lg) : theme.typography[size]);
  const k = () => (size === "display" && !theme.typography.display ? 1.6 : 1);
  // Getters: a block keeps the look it made at setup, and a theme that changes (`liveTheme`) still reaches its text.
  return {
    get fontFamily() {
      return theme.typography.fontFamily;
    },
    get fontSize() {
      return Math.round(t().fontSize * k());
    },
    get lineHeight() {
      return Math.round(t().lineHeight * k());
    },
    get color() {
      return typeof color === "function" ? color() : (color ?? theme.colors.foreground);
    },
    get fontWeight() {
      return role && theme.typography.weight?.[role];
    },
  };
}

/** The line height of a {@link textOf} size. */
export const lineOf = (theme: ThemeTokens, size: TextSize): number => textOf(theme, size).lineHeight!;

/**
 * Box props that show an image where the adapter draws one: `src` passes through to the renderer
 * (both browser adapters draw it; an adapter without images ignores it). The box's `color` is then the
 * image's tint (white keeps its colors): the box draws nothing until the image is in, so what is under
 * it (a skeleton) shows while it loads, never white. The host contract has
 * no image yet, so this stays the one place that relies on it. The image covers the box: a backdrop
 * on a wider or taller stage is cropped, never stretched. `onLoaded` hears which `src` shows (through
 * the renderer's `loaded`, `failed` and `freed` events), so a placeholder under it can stop drawing.
 */
export function imageProps(src: () => string | undefined, onLoaded?: (src: string | undefined, failed?: boolean) => void): BoxProps {
  return {
    get src() {
      return src();
    },
    textureOptions: { resizeMode: { type: "cover" } },
    // Which image shows: the `src` that loaded, `undefined` once it failed (`failed` true) or the renderer freed it.
    ...(onLoaded && {
      onEvent: {
        loaded: () => onLoaded(src()),
        failed: () => onLoaded(undefined, true),
        freed: () => onLoaded(undefined),
      },
    }),
  } as unknown as BoxProps;
}

/** True for a remote's Back key or a keyboard's Escape. */
export const isBack = (key: string): boolean => key === "Back" || key === "Escape";

/** No look of its own under the pointer or a finger: a drag surface (a drawer's panel or scrim) stays as it is. */
export const CLEAR_PRESS = { color: "#00000000", $hover: { color: "#00000000" }, $active: { color: "#00000000" } } as const;

/**
 * A wordmark that presses (a nav bar's `onStartPress`, the drawer's header): no fill of its own, and under
 * the mouse the picture's hover look (`pictureHover`: it fades a step, or with an outline hover theme the
 * ring tight around it), so the mouse shows it leads somewhere as over every other control. A finger's press
 * shows nothing, as before. Read where it draws (a getter), so a live theme reaches it.
 */
export function startStyle(theme: ThemeTokens): BoxStyleSheet {
  const look = pictureHover(theme);
  return { color: "#00000000", alpha: 1, ...(look.border ? { border: noImageRing(theme) } : {}), $hover: { color: "#00000000", ...look }, $active: { color: "#00000000" } };
}
