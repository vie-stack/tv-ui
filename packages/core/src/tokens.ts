import type { Easing } from "./easing";

/** One motion of the theme: how long it runs, in milliseconds, and on which curve. */
export interface MotionToken {
  duration: number;
  easing: Easing;
}

/** A color as a full hex string with alpha, e.g. `"#3b82f6ff"`. Adapters convert it to what their renderer takes. */
export type Color = `#${string}`;

/**
 * A face of the font, by its CSS weight: 400 regular, 500 medium, 600 semibold, 700 bold. A text
 * drawn in a weight whose face the app did not load is drawn in the nearest lighter face it did,
 * else the regular one (`fontFace` in `@tv-ui/base`), never with no text.
 */
export type FontWeight = 400 | 500 | 600 | 700;

/**
 * The weights text takes by what it is. Each is optional: a role without one is drawn regular (400).
 * `title`: a dialog's, a sheet's, an alert dialog's, an empty state's or a page's title, a hero's
 * title without its logo, a player's title. `heading`: a rail's, a grid's or a search's results title
 * over its cards, an alert's title.
 */
export interface FontWeightTokens {
  title?: FontWeight;
  heading?: FontWeight;
}

export interface TextStyleToken {
  fontSize: number;
  lineHeight: number;
}

/** Semantic design tokens. Components read meanings (`primary`, `surface`), never their own fields. */
export interface ThemeTokens {
  colors: {
    background: Color;
    foreground: Color;
    surface: Color;
    surfaceForeground: Color;
    primary: Color;
    primaryForeground: Color;
    secondary: Color;
    secondaryForeground: Color;
    muted: Color;
    mutedForeground: Color;
    destructive: Color;
    destructiveForeground: Color;
    border: Color;
    /** Focus ring. */
    ring: Color;
    /**
     * Status colors, for alerts, notifications, badges, tags and icons that say something went well,
     * needs care, or is news. Optional: without them (the built-in dark and light themes leave them
     * unset) those components use a green (`#16a34a`), an amber (`#f59e0b`) and a blue (`#2563eb`)
     * that read on both, an Alert picks its accent for a light or a dark background, and a
     * notification uses `destructive` for errors.
     */
    success?: Color;
    successForeground?: Color;
    warning?: Color;
    warningForeground?: Color;
    info?: Color;
    infoForeground?: Color;
    /**
     * The scrim drawn over the app behind a dialog (and a sheet, without `sheetOverlay`). Optional:
     * the styled overlays use black at 80% without it (the desktop themes set 70%).
     */
    overlay?: Color;
    /**
     * The scrim behind a sheet that slides in from a side, lighter than a dialog's: the app beside
     * the panel still reads. Optional: default `overlay`, else black at 60% (the desktop themes set
     * 70%).
     */
    sheetOverlay?: Color;
    /**
     * The fill of a focused button-like control (a button, a tab, a key, a menu or nav item) when it
     * shows focus with a fill (`focus.buttons`, `"fill"` by default), and the text on it. Optional:
     * without them `ring` and white. The built-in themes set a blue that white reads on at 4.5:1 or more.
     */
    focus?: Color;
    focusForeground?: Color;
    /**
     * The ring the opt-in outline hover (`focus.hover: hoverOutline`) draws outside a control
     * (`hoverRing`), and around a picture: subtler than the focus ring, so hover and focus never look
     * alike. Optional: without it `foreground` at 40%.
     */
    hover?: Color;
    /**
     * The text color of a title that opens something (a card's title, a profile's name) while the
     * pointer is over its card: the mouse on a desktop, never a finger and never the remote's focus.
     * Optional: without it `ring`, the theme's accent.
     */
    linkHover?: Color;
    /**
     * The color a finger's press tints a control's fill toward (`pressFill`, by `focus.pressTint`), in
     * place of the default: `foreground`, or `background` for a fill already near the foreground.
     * Optional: set it for a press color of the app's own, such as a dark overlay in a light theme.
     */
    pressed?: Color;
  };
  /**
   * The width of a frame's border, in pixels: a field (Input, Select, Number Input, OTP Input), a
   * menu, a popover, a dialog, a sheet, a tooltip's key chip and every outline variant. Optional:
   * without it borders are 2 pixels and a focused field draws the focus ring (`focus.ringWidth`).
   * With it (the desktop themes set 1) a focused field turns its border `colors.ring` at this same
   * width, and the pointer's hover turns a framed control's border `colors.mutedForeground`, so no
   * state thickens a border or draws a second one beside it.
   */
  borderWidth?: number;
  /**
   * How tall the frame of a one-line field (Input, Number Input, Select) is at least, its text centered top to
   * bottom. Optional: without it, and for a text line that needs more, the frame is the line and
   * `spacing.xs` above and below it. A multi-line Input has the same room above its first line and below its last.
   */
  fieldHeight?: number;
  /**
   * The room between an Input's frame and its text (or its `prefix` and `suffix`) on the left and on the
   * right, whatever the Input's `size`, one-line or multi-line. Optional: without it, `spacing.sm`
   * (`spacing.md` for a `lg` one). A Number Input's buttons stay where they are.
   */
  fieldInset?: number;
  radius: { sm: number; md: number; lg: number; full: number };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    /**
     * The room a screen keeps on its left and right on a narrow stage (a phone held upright), in stage
     * pixels: `sideInset` reads it there. Optional: `narrowTheme` sets it from the stage's scale, so the
     * inset is `NARROW_INSET` (16) CSS pixels on the phone's screen whatever its width; without it,
     * `spacing.md`.
     */
    narrow?: number;
  };
  typography: {
    fontFamily: string;
    sm: TextStyleToken;
    md: TextStyleToken;
    lg: TextStyleToken;
    /** A hero's or a page's title. Optional: without it, `lg` times 1.6. `narrowTheme` sets it on a phone held upright. */
    display?: TextStyleToken;
    /**
     * The weight of a title and a heading. Optional: without it every text is regular. The
     * kit's themes set `title` and `heading` to 600: an app draws them semibold once it loads that
     * face (`weights` of `@tv-ui/app`'s starts), else regular.
     */
    weight?: FontWeightTokens;
  };
  focus: {
    /** Width of the focus ring, in pixels. */
    ringWidth: number;
    /**
     * Where the ring is drawn. `"outer"` (the default) draws it outside the control's edge,
     * against it (or `ringOffset` away), following its corners, like an outline: it covers none of the
     * control's content or artwork and moves nothing around it. `"inner"` draws it inside the edge.
     */
    ring?: "outer" | "inner";
    /** The gap between an outer ring and the control's edge, in pixels. Optional: default 0, the ring lies against the control. */
    ringOffset?: number;
    /**
     * How far a finger's press (a touch or a pen, never the mouse or the remote) tints a control's fill
     * while it is down, as a phone's own controls do (`pressFill`): toward `colors.pressed`, else the
     * foreground (the background for a light fill), a clear fill becoming the foreground at this alpha;
     * a picture (a card's artwork) darkens under black at this alpha (`pressShade`). Nothing scales or moves, no ring.
     * Optional: default 0.24 (`PRESS_FILL_TINT`, twice the hover's); 0 turns the press look off.
     */
    pressTint?: number;
    /**
     * How opaque a control is while a finger presses it, on top of the press tint: the whole control,
     * its ring and content included. Optional: default 1 (no fade).
     */
    pressAlpha?: number;
    /**
     * How button-like controls (buttons, tabs, keyboard keys, menu and nav items, chips, list rows)
     * show focus: `"fill"` (the default) turns their fill to `colors.focus` and their text to
     * `colors.focusForeground`; `"ring"` draws the focus ring as on every other control. Content
     * tiles (cards, posters, thumbnails) and other controls always show the ring.
     */
    buttons?: "fill" | "ring";
    /**
     * The pointer's hover look on a control whose style sheet has no `$hover` of its own: from the
     * control's base look (its `color` and `border`, either may be missing), what its sheet takes: a
     * `$hover` look (a `color`, a `border`) and the base values that look goes back to; or `undefined`
     * for none. Optional: without it the background changes alone (core's `hoverFill`: the fill tinted
     * toward `foreground`, a clear one or none a faint `foreground`, no ring), and a picture fades a step.
     * Give core's `hoverOutline` for an outer ring instead (`hoverRing`, a picture ringed tight in it): an
     * opt-in import, so an app without it carries none of its code. The focus look is unchanged either way.
     */
    hover?: (style: HoverLook, theme: ThemeTokens) => HoverStyle | undefined;
    /** Scale applied to a focused control. The kit's themes use 1 (no scale); set it above 1, such as 1.08, to make focused controls grow. */
    scale: number;
  };
  motion: {
    /** Default transition duration, in milliseconds. */
    duration: number;
    /** A named curve or a cubic Bézier; every adapter maps it to its renderer's easing. */
    easing: Easing;
    /**
     * Less motion for the whole app (an accessibility setting the app reads itself): loading
     * indicators pulse in place instead of moving. Optional: the platform's own setting, where the
     * adapter reports it, applies either way.
     */
    reduced?: boolean;
    /**
     * How a sheet that slides in from a side comes and goes: `enter` decelerates it into place,
     * `exit` speeds it off its edge, and `scrim` fades the scrim, both ways (default: with the
     * panel). Optional: without it the styled Sheet comes in over 300 ms on `[0.05, 0.7, 0.1, 1]`,
     * leaves over 200 ms on `[0.3, 0, 0.8, 0.15]`, its scrim 200 ms `"ease-in-out"`; the desktop
     * themes set 250 ms `"ease-out"` both ways. A sheet docked at the bottom (drag to close) uses
     * `duration` and `easing`, as a dialog does.
     */
    sheet?: { enter: MotionToken; exit: MotionToken; scrim?: MotionToken };
  };
  /**
   * The text caret of every Input. Optional: without it a caret blinks every 500 ms. An Input's own
   * `caretBlink` prop wins over it.
   */
  caret?: {
    /** Milliseconds per blink phase, or `false` for a steady caret (some platforms' accessibility settings ask for one). */
    blink?: number | false;
    /** The caret's width in pixels. Default 3, which reads from across a room; the desktop themes set 1. */
    width?: number;
    /** The caret's color. Default `colors.ring`; the desktop themes use `foreground`, as a desktop's caret is. */
    color?: Color;
  };
  /**
   * Scroll bars (`@tv-ui/component/scroll-bar`). Optional, and so is each field: without them a
   * bar's track and thumb are 5 pixels thick and stay so while the pointer is over the bar or drags
   * it (only the thumb's color changes), in a 16-pixel strip the pointer takes; the thumb is
   * `mutedForeground` (`foreground` under the pointer and while it drags) on a `muted` track, and
   * never shorter than 48.
   */
  scrollBar?: {
    /** Thickness of the drawn track and thumb, in pixels. Default 5. */
    thickness?: number;
    /** Thickness of the drawn track and thumb while the pointer is over the bar or drags it. Default `thickness`: the bar does not grow. */
    hoverThickness?: number;
    /** Width (or height) of the strip along the list's edge that takes the pointer, wider than the drawn bar. Default 16. */
    hitThickness?: number;
    /** The shortest the thumb gets. */
    minThumb?: number;
    track?: Color;
    thumb?: Color;
    /** The thumb while the pointer is over the bar. */
    thumbActive?: Color;
    /** The thumb while the pointer drags it or holds a press on the track. Default `thumbActive`. */
    thumbPressed?: Color;
  };
  /**
   * Frosted panels (`Backdrop`, and the open left rail with `navRail({ backdrop: true })`): what is
   * behind them blurred, with a tint over it. Optional, and so is each field: without them the blur is
   * 28 pixels (the Gaussian's standard deviation, as CSS `blur()` takes) and the tint `surface` at 65%.
   */
  backdrop?: {
    /** The blur, in stage pixels. Default 28. */
    blur?: number;
    /** Mixed over the blur; its alpha is how much. Default `surface` at 65%. */
    tint?: Color;
    /** How much of the scrim (`overlay`) a rail open over the page keeps while it is frosted, 0 to 1. Default 0.5. */
    scrim?: number;
  };
}

/** A control's look under the pointer, or at rest: a fill, a border (with `offset`, a ring outside the box). */
export interface HoverLook {
  color?: Color;
  border?: { width: number; color: Color; offset?: number };
}

/** What the theme's `focus.hover` adds to a control's style sheet: the `$hover` look and the base values it goes back to. */
export interface HoverStyle extends HoverLook {
  $hover: HoverLook;
}
