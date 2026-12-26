import type { Component } from "solid-js";
import { isNarrow } from "@tv-ui/core";
import type { Color, ThemeTokens } from "@tv-ui/component";

/**
 * Draws a menu item's vector icon in the color, size and stroke the menu gives it (the label's ink,
 * {@link navIconSize}, {@link navIconStroke}), e.g.
 * `(p) => <Icon icon={search} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />`. An app
 * imports the icon and `Icon` itself, so a menu without one ships neither.
 */
export type NavIcon = Component<{ color: Color; size: number; strokeWidth?: number }>;

/** A menu item's icon is this many times its label's font size: it reads as large as the word beside it. */
export const NAV_ICON_SCALE = 1.25;

/**
 * An icon alone on a phone's menu bar (a search, a settings or the menu button) is this many times the
 * bar's font size: with no word beside it, the glyph is the control a finger looks for (24 CSS pixels
 * by the phone's 16-pixel menu text). Elsewhere it is {@link NAV_ICON_SCALE} times it, as an item's.
 */
export const NAV_BUTTON_ICON_SCALE = 1.5;

/**
 * The stem of a regular weight's letters, as a share of its font size: an icon's stroke drawn this thick
 * looks as heavy as the text beside it, whatever its size.
 */
export const NAV_TEXT_STEM = 0.085;

/** An even number of pixels, at least 2. */
const even = (n: number) => Math.max(2, 2 * Math.round(n / 2));

/**
 * The size of a menu item's icon beside a label of `fontSize` (the theme's `md` by default):
 * {@link NAV_ICON_SCALE} times it, in even pixels, so it follows the label's font on a TV, a desktop and
 * a phone (whose `narrowTheme` sets larger text) and any font an app gives.
 */
export const navIconSize = (theme: ThemeTokens, scale = NAV_ICON_SCALE): number => even(theme.typography.md.fontSize * scale);

/**
 * The stroke width, in an icon's own units (24 across), that draws an icon `scale` times the label's
 * font size with lines as thick as the label's letters ({@link NAV_TEXT_STEM}), not thicker as it grows.
 */
export const navIconStroke = (scale = NAV_ICON_SCALE): number => Math.round(((24 * NAV_TEXT_STEM) / scale) * 100) / 100;

export interface NavItem {
  id: string;
  label: string;
  /**
   * A short glyph for a collapsed side nav (one or two characters), or a vector icon ({@link NavIcon}),
   * which draws on every device whatever fonts it has (a TV may have none with a symbol such as ⌕): the
   * side nav shows it in the glyph's place, the top nav before the label. Default: the label's first
   * letter (side nav only).
   */
  icon?: string | NavIcon;
  disabled?: boolean;
  /** The address of its page: for an app's right-click menu (ContextMenu) and the `links` extension. A press still calls `onActivate`. */
  href?: string;
}

/** The item's vector icon, when it has one rather than a glyph of text. */
export const navIcon = (item: NavItem): NavIcon | undefined => (typeof item.icon === "function" ? item.icon : undefined);

/**
 * A menu bar's icon button on a phone held upright is this many times the bar's font size square: a
 * compact square around its icon (32 CSS pixels by the phone's 16-pixel menu text, 4 around the
 * 24-pixel icon), shorter than the bar, which keeps its height.
 */
export const NAV_BUTTON_SIDE = 2;

/**
 * The room between a menu bar's icon buttons on a phone held upright, as a share of the bar's font size:
 * 8 CSS pixels by its 16-pixel menu text, so the icons sit apart without larger buttons.
 */
export const NAV_BUTTON_GAP = 0.5;

/** A tab's height: an `md` line and `spacing.xs` above and below it. */
const tabHeightOf = (theme: ThemeTokens): number => theme.typography.md.lineHeight + 2 * theme.spacing.xs;

/**
 * The side of a menu bar's square icon button (`NavIconButton`): as tall as a tab, and on a narrow stage
 * (`isNarrow` of the stage's `width`) {@link NAV_BUTTON_SIDE} times the bar's font size, if that is more.
 */
export const navButtonSide = (theme: ThemeTokens, width: number): number =>
  isNarrow(theme, width) ? Math.max(tabHeightOf(theme), even(theme.typography.md.fontSize * NAV_BUTTON_SIDE)) : tabHeightOf(theme);

/** The room between a menu bar's icon buttons: `spacing.xs`, and on a narrow stage {@link NAV_BUTTON_GAP} times the bar's font size. */
export const navButtonGap = (theme: ThemeTokens, width: number): number => (isNarrow(theme, width) ? even(theme.typography.md.fontSize * NAV_BUTTON_GAP) : theme.spacing.xs);
