// A narrow stage: a phone held upright. Its screens keep 16 CSS pixels at their sides and draw their
// text at a phone's own sizes in CSS pixels, whatever the stage's scale, so a TV, a desktop and a
// tablet look as they did.
import type { TextStyleToken, ThemeTokens } from "./tokens";

/**
 * How many side insets fit across a stage: a 1920 TV stage keeps `spacing.xl` (64), a thirtieth of
 * its width, on each side.
 */
export const INSET_SHARE = 30;

/**
 * The room a screen keeps on its left and right on a phone held upright, in CSS pixels on the phone's
 * screen: a phone's own margin. {@link narrowTheme} turns it into stage pixels with the stage's scale.
 */
export const NARROW_INSET = 16;

/**
 * The room a screen keeps on its left and right on a stage `width` wide: the theme's widest spacing
 * step that is at most a thirtieth of the width. `spacing.xl` on a TV or a desktop (a stage 1920 wide
 * or more), `spacing.lg` on a tablet or a phone on its side, and on a phone held upright (a stage under
 * 1200 wide: under 600 CSS pixels at a phone's scale) `spacing.narrow`, which {@link narrowTheme} sets
 * to {@link NARROW_INSET} CSS pixels, else `spacing.md`. Rows, a hero's text, a menu bar and a page's
 * own end padding all read it, so a row scrolled to its end keeps the same room after its last item.
 */
export function sideInset(theme: Pick<ThemeTokens, "spacing">, width: number): number {
  const { md, lg, xl, narrow } = theme.spacing;
  return width >= INSET_SHARE * xl ? xl : width >= INSET_SHARE * lg ? lg : (narrow ?? md);
}

/**
 * How tall a control the finger presses (a button, a dialog's answer, a radio's row) is at least on a
 * phone held upright, in CSS pixels on its screen: a finger's size, taller than the text's line with
 * `spacing.xs` above and below it (28 at a phone's type).
 */
export const NARROW_CONTROL_HEIGHT = 36;

/**
 * A control's `height` (stage pixels) on `theme`: on a phone held upright (a theme from {@link narrowTheme},
 * with `spacing.narrow` set) at least {@link NARROW_CONTROL_HEIGHT} CSS pixels, in even stage pixels from
 * `spacing.narrow` ({@link NARROW_INSET} CSS pixels); on any other stage `height` itself, so a TV, a desktop
 * and a tablet keep their sizes.
 */
export const controlHeight = (theme: Pick<ThemeTokens, "spacing">, height: number): number => {
  const narrow = theme.spacing.narrow;
  return narrow ? Math.max(height, 2 * Math.round((narrow * NARROW_CONTROL_HEIGHT) / NARROW_INSET / 2)) : height;
};

/** Whether a stage `width` wide is narrow (a phone held upright): its {@link sideInset} is `spacing.narrow` (else `spacing.md`). */
export const isNarrow = (theme: Pick<ThemeTokens, "spacing">, width: number): boolean => width < INSET_SHARE * theme.spacing.lg;

/**
 * The text sizes of a phone held upright, in CSS pixels on its screen: a phone's own type scale.
 * `sm` captions, years, facts and chips; `md` the body, a card's title, buttons and the menu; `lg` a
 * row's title; `display` a hero's or a page's title. {@link narrowTheme} turns them into stage pixels
 * with the stage's scale, so they show at these sizes on a phone 360 to 430 CSS pixels wide.
 */
export const NARROW_TYPE = { sm: 14, md: 16, lg: 20, display: 26 } as const;

/** A text style `css` CSS pixels tall at `ratio`, in even stage pixels, its line as much taller as `t`'s. */
const sized = (t: TextStyleToken, css: number, ratio: number): TextStyleToken => {
  const fontSize = 2 * Math.round(css / ratio / 2);
  return { fontSize, lineHeight: 2 * Math.round((fontSize * t.lineHeight) / t.fontSize / 2) };
};

/**
 * The theme for a stage `width` wide drawn at `ratio` CSS pixels per stage pixel. On a narrow one (a
 * phone held upright, {@link isNarrow}, whose 960 stage is drawn at its width over 960: 0.41 on a phone
 * 390 CSS pixels wide) its text shows at {@link NARROW_TYPE} CSS pixels (`typography.sm`, `md`, `lg`,
 * and `display` from `lg`'s line), each line keeping the theme's own line height, and its side inset
 * (`spacing.narrow`, read by {@link sideInset}) is {@link NARROW_INSET} CSS pixels: 39 stage pixels at
 * 390. On any other stage, the theme itself. Give it the stage's width and ratio, read once at start
 * (`stage.width` and `stage.ratio` from `@tv-ui/app`); `ratio` defaults to a phone's touch scale, 0.5.
 */
export function narrowTheme(theme: ThemeTokens, width: number, ratio = 0.5): ThemeTokens {
  if (!isNarrow(theme, width)) return theme;
  const { typography: t } = theme;
  return {
    ...theme,
    spacing: { ...theme.spacing, narrow: Math.round(NARROW_INSET / ratio) },
    typography: { ...t, sm: sized(t.sm, NARROW_TYPE.sm, ratio), md: sized(t.md, NARROW_TYPE.md, ratio), lg: sized(t.lg, NARROW_TYPE.lg, ratio), display: sized(t.lg, NARROW_TYPE.display, ratio) },
  };
}
