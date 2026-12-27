import type { Color, HoverLook, HoverStyle, ThemeTokens } from "./tokens";
import { hoverTint, mixColor, withAlpha } from "./color";

/** The gap between an outer focus ring and the control's edge when the theme sets none: the ring lies against the control. */
export const DEFAULT_RING_OFFSET = 0;

/**
 * How far a ring that lies against its control (or its picture) goes over the edge, in stage pixels. Both
 * edges are smoothed over a pixel: side by side, each lets some of the page through there, a dark hairline in
 * the corners of a light control, and all along it while a page glides between pixels. One pixel over, the
 * ring is solid where the control's edge fades.
 */
export const IMAGE_RING_OVERLAP = 1;

/** Where a ring starts from the control's edge: the theme's `focus.ringOffset` away, or with none over the edge's smoothed pixel. */
const ringAt = (theme: ThemeTokens, width: number): number => theme.focus.ringOffset || DEFAULT_RING_OFFSET || (width ? -IMAGE_RING_OVERLAP : 0);

/**
 * A ring as a host `border`: `width` and `color`, and `offset` when it is drawn outside the box
 * (the gap between the box's edge and the ring). Without `offset` it is drawn inside the edge.
 */
export interface RingBorder {
  width: number;
  color: Color;
  offset?: number;
}

/**
 * The theme's focus ring as a host `border`: `focus.ringWidth` wide in `color` (default
 * `colors.ring`), outside the box unless `focus.ring` is `"inner"`: against its edge, with no gap at any
 * pixel ({@link IMAGE_RING_OVERLAP}), or `focus.ringOffset` away when the theme sets one.
 */
export function focusRing(theme: ThemeTokens, color: Color = theme.colors.ring, width: number = theme.focus.ringWidth): RingBorder {
  return theme.focus.ring === "inner" ? { width, color } : { width, color, offset: ringAt(theme, width) };
}

/**
 * The focus ring of a picture (a card's artwork, a poster, a thumbnail, a profile's avatar, a focus
 * mask over a row of them): the theme's ring around the picture, as wide as any other, its inner edge
 * {@link IMAGE_RING_OVERLAP} over the picture's so that nothing of the page shows between them. It hugs the
 * image and its corners (concentric). Inside the edge when the theme's `focus.ring` is `"inner"`.
 * It never takes the theme's `ringOffset`, a gap for every other control.
 */
export function imageRing(theme: ThemeTokens, color: Color = theme.colors.ring, width: number = theme.focus.ringWidth): RingBorder {
  return theme.focus.ring === "inner" ? { width, color } : { width, color, offset: width ? -IMAGE_RING_OVERLAP : 0 };
}

/** No ring, placed as {@link imageRing} places it: the base value a picture's ring goes back to. */
export const noImageRing = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder => imageRing(theme, color, 0);

/** The room to leave around a picture for its ring ({@link imageRing}), which reaches a little less far: `ringWidth` outside, 0 inside. */
export const imageRingReach = (theme: ThemeTokens): number => (theme.focus.ring === "inner" ? 0 : theme.focus.ringWidth);

/** No ring, placed as {@link focusRing} places it: the base value a state's ring goes back to. */
export const noRing = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder => focusRing(theme, color, 0);

/** Whether a button-like control shows focus with a fill: its own `focusStyle`, else the theme's `focus.buttons`. */
export const focusFills = (theme: ThemeTokens, own?: "fill" | "ring"): boolean => (own ?? theme.focus.buttons ?? "fill") === "fill";

/** The fill of a focused button-like control and the text on it. */
export const focusFill = (theme: ThemeTokens): { fill: Color; ink: Color } => ({
  fill: theme.colors.focus ?? theme.colors.ring,
  ink: theme.colors.focusForeground ?? "#ffffffff",
});

/** How far the theme's focus ring reaches past a control's edge: `ringOffset + ringWidth` outside, 0 inside. Room a clipping list leaves around its items. */
export const ringReach = (theme: ThemeTokens): number => (theme.focus.ring === "inner" ? 0 : (theme.focus.ringOffset ?? DEFAULT_RING_OFFSET) + theme.focus.ringWidth);

/** The room a list's reveal keeps past a focused node's ring, so the ring never touches the view's edge. */
export const REVEAL_MARGIN = 4;

/** How far a focused control's look reaches out of its box, plus {@link REVEAL_MARGIN}: its `reach`. */
export const revealReach = (theme: ThemeTokens): number => ringReach(theme) + REVEAL_MARGIN;

/** The theme's frame border width: `borderWidth`, else 2. */
export const borderWidth = (theme: ThemeTokens): number => theme.borderWidth ?? 2;

/** The room above and below a one-line field's text, `lineHeight` tall: `spacing.xs`, or more to fill the theme's `fieldHeight`. */
export const fieldPadding = (theme: ThemeTokens, lineHeight: number): number => Math.max(theme.spacing.xs, ((theme.fieldHeight ?? 0) - lineHeight) / 2);

/** A frame's border in the theme: {@link borderWidth} wide in `color` (default `colors.border`). */
export const frameBorder = (theme: ThemeTokens, color: Color = theme.colors.border): RingBorder => ({ width: borderWidth(theme), color });

/**
 * The border of a focused field (Input, Select, Number Input) in `color` (default `colors.ring`):
 * the focus ring when the theme sets no `borderWidth`, else its own border at that width, so focus
 * changes only the border's color.
 */
export const fieldFocus = (theme: ThemeTokens, color: Color = theme.colors.ring): RingBorder =>
  theme.borderWidth === undefined ? focusRing(theme, color) : { width: theme.borderWidth, color };

/** The width of a focused field's own border: the theme's `borderWidth` when it sets one, else `focus.ringWidth`. */
export const fieldFocusWidth = (theme: ThemeTokens): number => theme.borderWidth ?? theme.focus.ringWidth;

/** How opaque the hover ring's default color is: `colors.foreground` at this alpha, when the theme sets no `colors.hover`. */
export const HOVER_ALPHA = 0.4;

/** The hover ring's color: `colors.hover`, else `colors.foreground` at {@link HOVER_ALPHA}. */
export const hoverColor = (theme: ThemeTokens): Color => theme.colors.hover ?? withAlpha(theme.colors.foreground, HOVER_ALPHA);

/**
 * The color a card's title (or a profile's name) turns while the pointer hovers its card, which a
 * click opens: `colors.linkHover`, else `colors.ring`, the theme's accent.
 */
export const linkHoverColor = (theme: ThemeTokens): Color => theme.colors.linkHover ?? theme.colors.ring;

/** The hover ring's width: half the focus ring's, at least 1, so hover reads lighter than focus. */
export const hoverWidth = (theme: ThemeTokens): number => Math.max(1, Math.round(theme.focus.ringWidth / 2));

/**
 * The pointer's hover look on a control as a host `border`: an outer ring like the focus ring (outside
 * the box, `focus.ringOffset` away, corners following its radius, taking no room and moving nothing),
 * thinner ({@link hoverWidth}) and in {@link hoverColor}. Always outside, whatever `focus.ring` says.
 */
export const hoverRing = (theme: ThemeTokens, width: number = hoverWidth(theme)): RingBorder => ({
  width,
  color: hoverColor(theme),
  offset: ringAt(theme, width),
});

/** How far a finger's press moves a control's fill when the theme sets no `focus.pressTint`: twice the hover's ({@link HOVER_FILL_TINT}), so a press reads stronger than hover. */
export const PRESS_FILL_TINT = 0.24;

/** How far a finger's press moves a control's fill (and dims a picture): `focus.pressTint`, else {@link PRESS_FILL_TINT}; 0 turns the press look off. */
export const pressTint = (theme: ThemeTokens): number => theme.focus.pressTint ?? PRESS_FILL_TINT;

/** How opaque a control is while a finger presses it: `focus.pressAlpha`, else 1 (no fade: the fill alone changes). */
export const pressAlpha = (theme: ThemeTokens): number => theme.focus.pressAlpha ?? 1;

/**
 * The fill a control shows while a finger presses it: `color` (clear when it has none) moved
 * {@link pressTint} toward `colors.pressed` when the theme sets one, else toward `colors.foreground`
 * (toward `colors.background` for a fill already near the foreground), as the hover's tint
 * (`hoverTint`) but stronger.
 */
export const pressFill = (color: Color | undefined, theme: ThemeTokens): Color => {
  const c = theme.colors;
  const from = color ?? "#00000000";
  const amount = pressTint(theme);
  return c.pressed ? mixColor(from, c.pressed, amount) : hoverTint(from, c.foreground, c.background, amount);
};

/** What a press look changes on a control's style sheet. */
export interface PressLook {
  color?: Color;
  alpha?: number;
  $active?: object;
}

/**
 * A control's style sheet with the finger's press look (`$active`) added, when it has none of its own:
 * its fill through {@link pressFill} (a clear base given to one with no `color`, to come back to), and
 * with a theme's `focus.pressAlpha` the whole control faded from its alpha (`alpha`, else 1). The
 * adapters' `touch` extension hands it to the kit as `HostAdapter.pressLook`, so an app without a touch
 * screen carries none of it.
 */
export function pressStyle<S extends PressLook>(style: S, theme: ThemeTokens, alpha?: number): S {
  const tint = pressTint(theme);
  const fade = pressAlpha(theme);
  if (style.$active || (!tint && fade === 1)) return style;
  const out: S = { ...style };
  const active: PressLook = {};
  if (tint) active.color = pressFill((out.color = style.color ?? "#00000000"), theme);
  if (fade !== 1) active.alpha = (out.alpha = style.alpha ?? alpha ?? 1) * fade;
  out.$active = active;
  return out;
}

/**
 * The style sheet of the shade a picture (a card's artwork, a profile's avatar, a hero's thumbnail)
 * takes over itself while a finger presses it: clear at rest, black at {@link pressTint} pressed, so the
 * picture darkens in a dark and a light theme alike. No frame, no ring.
 */
export const pressShade = (theme: ThemeTokens): { color: Color; $active: { color: Color } } => ({ color: "#00000000", $active: { color: withAlpha("#000000ff", pressTint(theme)) } });

/** How far the default hover ({@link hoverFill}) moves a fill toward the theme's `foreground` or `background`, and how far a hovered picture dims ({@link pictureHover}). */
export const HOVER_FILL_TINT = 0.12;

/**
 * The default hover look (when the theme sets no `focus.hover`): the background changes alone. A
 * hovered control's fill is tinted {@link HOVER_FILL_TINT} toward `colors.foreground`, or toward
 * `colors.background` for a fill already near the foreground (`hoverTint`); a clear fill, or none (which
 * gets a clear base to come back to), becomes a faint foreground. No ring is drawn, and the control's own
 * border stays as it is.
 */
export const hoverFill = (style: HoverLook, theme: ThemeTokens): HoverStyle => {
  const color = style.color ?? "#00000000";
  return { color, $hover: { color: hoverTint(color, theme.colors.foreground, theme.colors.background, HOVER_FILL_TINT) } };
};

/**
 * The outline hover, opt-in as the theme's `focus.hover`: the hover ring ({@link hoverRing}) outside a
 * control, its fill unchanged, with a base of no width to come back to (an outer ring of the control's own,
 * its focus ring's base, is kept). A control with its own border drawn inside its edge (a Select's frame)
 * turns that border `colors.mutedForeground` at its own width instead: one border, never two. Pictures take
 * the ring tight to the image ({@link pictureHover}).
 */
export const hoverOutline = (style: HoverLook, theme: ThemeTokens): HoverStyle => {
  const own = style.border;
  if (own && own.width > 0 && own.offset === undefined) return { $hover: { border: { width: own.width, color: theme.colors.mutedForeground } } };
  const ring = hoverRing(theme);
  return { border: own ?? { ...ring, width: 0 }, $hover: { border: ring } };
};

/**
 * A picture's hover look (a card's artwork, a hero's thumbnail) as a style sheet's `$hover`: with the
 * default hover, the picture fades a step (`alpha` 1 less {@link HOVER_FILL_TINT}; give its sheet a base
 * `alpha` of 1); with a theme hover that draws a ring (`hoverOutline`), that ring tight to the picture
 * ({@link imageRing}) and no fade.
 */
export const pictureHover = (theme: ThemeTokens): { border?: RingBorder; alpha?: number } => {
  const ring = theme.focus.hover?.({}, theme)?.$hover.border;
  return ring ? { border: imageRing(theme, ring.color, ring.width) } : { alpha: 1 - HOVER_FILL_TINT };
};
