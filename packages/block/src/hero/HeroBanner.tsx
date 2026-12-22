import { Show, createMemo, createSignal, untrack, type Element } from "solid-js";
import { isNarrow, sideInset, withAlpha } from "@tv-ui/core";
import { Box, List, Text, useTheme, useViewport, type Color, type HostLayout, type HostNode, type HostPointerEvent, type Motion } from "@tv-ui/component";
import { HeroPicture, type HeroImagePosition } from "./picture";
import { textOf } from "../shared/style";
import { HERO_HEIGHT, actionsHeight, heroContentWidth } from "../shared/layout";

/** How dark the scrim behind the text is: the background at this alpha. */
const TEXT_SCRIM = 0.58;
/** The header's scrim at the banner's top edge, fading out below it. */
const HEADER_SCRIM = 0.55;
/** The share of the banner's height the bottom fade takes by default. */
export const HERO_BOTTOM_FADE = 0.3;

/** What a {@link HeroSlidesFeature} is given: the banner's props, its size, its accent and its row's width. */
export interface HeroSlidesContext {
  props: HeroBannerProps;
  width: () => number;
  height: () => number;
  /** The width of the actions' row: the banner's less its insets. */
  rowWidth: () => number;
  accent: () => Color;
  /** The picture the backdrop shows: `image`, or what the banner's `portrait` feature picks. */
  image: () => string | undefined;
  /** The point of the picture kept in view: `imagePosition`, or what the banner's `portrait` feature picks. */
  position: () => HeroImagePosition | undefined;
  /** The box holding the banner's `header` (the menu bar over its top), once made: its focus is not the banner's. */
  header: () => HostNode | undefined;
  /** How far down the backdrop reaches: the banner's height, or more with `imageFit="width"`. */
  backdropHeight: () => number;
  /** Tells the banner the shown picture's own size, so `imageFit="width"` reaches as far down as it. */
  onBackdropSize: (width: number, height: number) => void;
  /** The pointer over the swipe surface (the banner's text), `null` when it leaves: what the banner's `video` follows. */
  hover?: (event: HostPointerEvent | null) => void;
}

/** What a {@link HeroPortraitFeature} is given: the banner's props and its size. */
export interface HeroPortraitContext {
  props: HeroBannerProps;
  width: () => number;
  height: () => number;
  /** How far down the backdrop reaches: the banner's height, or more with `imageFit="width"`. */
  backdropHeight: () => number;
}

/** What a {@link HeroPortraitFeature} gives the banner. */
export interface HeroPortraitParts {
  /** The picture the backdrop shows. */
  image: () => string | undefined;
  /** The point of the picture kept in view. */
  position: () => HeroImagePosition | undefined;
  /** Whether the banner is tall (a phone held upright): {@link HeroPortraitParts.scrim} then takes the place of the text's scrims. */
  tall: () => boolean;
  /** The scrim of a tall banner, behind its text at its bottom. */
  scrim: () => Element;
}

/** What a {@link HeroVideoFeature} is given: the banner's props and its size. */
export interface HeroVideoContext {
  props: HeroBannerProps;
  width: () => number;
  height: () => number;
  /** How far down the backdrop reaches: the banner's height, or more with `imageFit="width"`. */
  backdropHeight: () => number;
}

/** The banner's text as a {@link HeroVideoParts.text} gets it, each part `undefined` when the banner has none. */
export interface HeroVideoText {
  /** The text column's width. */
  width: number;
  /** The lines above the title: the eyebrow and the rank. */
  top?: Element;
  /** The title, or its logo. */
  title: Element;
  /** The lines under the title: the facts, the chips and the description. */
  bottom?: Element;
}

/** What a {@link HeroVideoFeature} gives the banner. */
export interface HeroVideoParts {
  /** Draws the backdrop (the picture, or the slides' pictures) with what plays in its place. */
  wrap: (backdrop: Element) => Element;
  /** Draws the text above the actions (with `compact`: folded away while the video plays). */
  text?: (text: HeroVideoText) => Element;
  /** The share of the text's scrims drawn now (1, less while a compact banner shows its video) and how it changes. */
  scrim?: () => { share: number; transition?: { alpha?: Motion } };
  /** Takes the actions' list once it is made: the focus moving onto it unfolds a compact banner. */
  actions?: (list: HostNode) => void;
  /** The pointer over the banner's text column (with `slides`, over its swipe surface there), `null` when it leaves. */
  hover?: (event: HostPointerEvent | null) => void;
}

/** A trailer in the backdrop's place: `heroVideo()` from `@tv-ui/block/hero/video`. */
export type HeroVideoFeature = (context: HeroVideoContext) => HeroVideoParts;

/** A portrait backdrop for a phone held upright: `heroPortrait()` from `@tv-ui/block/hero/portrait`. */
export type HeroPortraitFeature = (context: HeroPortraitContext) => HeroPortraitParts;

/** The parts a {@link HeroSlidesFeature} adds to the banner. */
export interface HeroSlidesParts {
  /** Drawn in place of the backdrop: the slide's picture, the one before it kept under it until the new one is in. */
  backdrop: Element;
  /** Draws the actions' row with what goes under it: the dots and the thumbnails. */
  actions: (row: Element) => Element;
  /**
   * Wraps the banner's text and controls: the swipe surface and the box the focus is looked for in.
   * With a `header`, it wraps the header too, so the header's controls lie above the surface and a
   * click or a tap on them reaches them; the header's focus still does not count as the banner's.
   */
  wrap: (content: Element) => Element;
}

/** Slides for a {@link HeroBanner}: `heroSlides()` from `@tv-ui/block/hero/slides`. */
export type HeroSlidesFeature = (context: HeroSlidesContext) => HeroSlidesParts;

export interface HeroBannerProps {
  /** The title, drawn big (up to two lines) unless `logo` is set. */
  title: string;
  /**
   * Backdrop image URL. It covers the banner with its own shape kept (never stretched), cut where it
   * overflows, the part at `imagePosition` kept in view.
   */
  image?: string;
  /**
   * With `portrait`, the backdrop on a narrow banner (a phone held upright, `isNarrow` of the banner's
   * width): a portrait picture, a poster, in place of the landscape `image`, which still shows when
   * this is not set.
   */
  portraitImage?: string;
  /**
   * A phone held upright: `heroPortrait()` from `@tv-ui/block/hero/portrait`. A narrow banner then
   * draws `portraitImage`, and given a portrait height (`heroPortraitHeight`) rests its text at its
   * bottom over a scrim rising from the background, the picture's top clear. Read once.
   */
  portrait?: HeroPortraitFeature;
  /** The point of the backdrop kept in view when the banner cuts it: `{ x, y }`, 0 to 1 from its left and top edges. Default `{ x: 1, y: 0 }`, its top right. */
  imagePosition?: HeroImagePosition;
  /**
   * How the `image` fills the banner. `"cover"` (the default) cuts it at the banner's edges.
   * `"width"` draws it whole: as wide as the banner, as tall as its own shape makes it (a 16:9 still
   * on a 1920 wide banner is 1080 tall), so it reaches below the banner, behind what the page draws
   * after it (the first rail shows over it), its bottom never cut. A picture shorter than the banner
   * still covers it. The scrims and the bottom fade go down with it, so it melts into the page at its
   * own bottom edge. The banner's own box, where the page lays out the next row, stays `height` tall.
   */
  imageFit?: "cover" | "width";
  /**
   * Drawn over the banner's top, its backdrop reaching up under it with a scrim from the top edge:
   * the screen's menu bar (`NavLayout`'s `first`), so the picture fills the screen's top. Up from the
   * banner's content goes to it, Down comes back.
   */
  header?: Element;
  /** Drawn in place of `image`, under the scrims: a muted trailer (a `LiveTexture` of a video). */
  backdrop?: Element;
  /**
   * A trailer in the backdrop's place: `heroVideo()` from `@tv-ui/block/hero/video`. The backdrop
   * fades out while the video shows and back when it stops; the scrims, the text and the buttons stay
   * over it. Read once.
   */
  video?: HeroVideoFeature;
  /** A short line above the title: "New season", "Featured". */
  eyebrow?: string;
  /** A line above the title: a `HeroRank` from `@tv-ui/block/hero/parts` (a "TOP 10" badge and "#1 in Action today"). */
  rank?: Element;
  /** Drawn in place of the title: a `HeroLogo` from `@tv-ui/block/hero/parts` (the title's art, the title again while it cannot show). */
  logo?: Element;
  /** Facts shown in one line under the title, joined by " · ": year, country, runtime, age rating. */
  meta?: readonly string[];
  /** A row under the facts: `HeroChips` of `HeroChip`s from `@tv-ui/block/hero/parts` (a rating, the picture's quality, the sound). */
  chips?: Element;
  description?: string;
  /** The most lines the description takes before it ends with "…". Default 3. */
  descriptionLines?: number;
  /** The buttons (kit `Button`s, or `HeroButton`s from `@tv-ui/block/hero/button`). They sit in a horizontal `List`: Left and Right move between them. */
  actions?: Element;
  /**
   * At the right end of the actions' row, which then spans the banner: a `HeroAside` from
   * `@tv-ui/block/hero/parts` (a mute button and the age rating). On a phone held upright (a narrow
   * stage, `isNarrow`) it follows the buttons instead, `spacing.lg` after them. Right from the last
   * action goes to what it holds that takes focus.
   */
  aside?: Element;
  /** The badge, the current dot, the current thumbnail's frame. Default the theme's `colors.ring`. */
  accent?: Color;
  /**
   * Slides: dots, thumbnails, swipes and turning on by itself, from `heroSlides()` in
   * `@tv-ui/block/hero/slides`. Without it the next five props do nothing. Read once.
   */
  slides?: HeroSlidesFeature;
  /** The slide shown (controlled). The app draws the banner's other props for it. */
  index?: number;
  /** The slide shown first when `index` is not set. Default 0. */
  defaultIndex?: number;
  /** Called with the slide the user (OK on a thumbnail, a swipe) or the timer turns to. */
  onIndexChange?: (index: number) => void;
  /** How many slides. Default the number of `thumbnails`. */
  count?: number;
  /** One picture per slide (16:9), drawn as a row of focusable thumbnails: OK or a click turns to its slide. */
  thumbnails?: readonly string[];
  /** Turns to the next slide every this many milliseconds, while the focus is not in the banner. Default off. */
  interval?: number;
  /**
   * The backdrop fades into the theme's `colors.background` at the banner's bottom, over this share
   * of its height, so its edge never shows above the row under it: the background at alpha 0 at the
   * fade's top, the background itself at the bottom edge. One gradient quad. `0` turns it off. Default 0.3.
   * With `imageFit="width"` it is a share of the picture's height, at the picture's bottom edge.
   */
  bottomFade?: number;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default 640. */
  height?: number;
  /** Text column width. Default 960, or the banner's width less its insets when that is narrower (a phone's stage). */
  contentWidth?: number;
  /** The actions take focus when the banner mounts. */
  autofocus?: boolean;
}

/**
 * The featured title at the top of a screen: a full-bleed backdrop under a scrim, an eyebrow, a
 * rank, a big title (or its logo), a facts line, chips, a short description and a row of actions
 * with an aside at its end; with `slides`, dots and thumbnails to turn between featured titles.
 */
export function HeroBanner(props: HeroBannerProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width;
  const height = () => props.height ?? HERO_HEIGHT;
  // The screen's side inset: less on a phone held upright (`sideInset`), as the rows under the banner keep.
  const inset = () => sideInset(theme, viewport().width);
  const contentWidth = () => heroContentWidth(theme, width(), props.contentWidth, inset());
  const rowWidth = () => width() - 2 * inset();

  // How far down the backdrop reaches: the banner, or with `imageFit="width"` the picture's whole
  // height at the banner's width (taken as 16:9 until its size is known, so a film's still is right on
  // the first frame).
  const [shape, setShape] = createSignal<[number, number]>([16, 9], { ownedWrite: true });
  const onBackdropSize = (w: number, h: number) => {
    if (w > 0 && h > 0 && w * shape()[1] !== h * shape()[0]) setShape([w, h]);
  };
  let slides: HeroSlidesParts | undefined;
  // A phone held upright (`portrait`, opt-in): its picture, and on a tall banner its scrim.
  const portrait = untrack(() => props.portrait?.({ props, width, height, backdropHeight: () => reach() }));
  const image = () => (portrait ? portrait.image() : props.image);
  const position = () => (portrait ? portrait.position() : props.imagePosition);
  const reach = () => (props.imageFit === "width" && (slides || !props.backdrop) ? Math.max(height(), Math.ceil((width() * shape()[1]) / shape()[0])) : height());
  const fade = () => Math.round(reach() * Math.max(0, Math.min(1, props.bottomFade ?? HERO_BOTTOM_FADE)));
  let header: HostNode | undefined;
  const scrimShare = () => video?.scrim?.().share ?? 1;
  const scrimMotion = () => video?.scrim?.().transition;
  const video = untrack(() => props.video?.({ props, width, height, backdropHeight: reach }));
  // The pointer over the text's column (the swipe surface spans the banner: over the video alone it is not the text).
  const textHover = (e: HostPointerEvent | null) => video!.hover!(e && e.x <= inset() + contentWidth() ? e : null);
  slides = untrack(() => props.slides?.({ props, width, height, rowWidth, accent: () => props.accent ?? theme.colors.ring, image, position, header: () => header, backdropHeight: reach, onBackdropSize, hover: video?.hover && textHover }));
  // The actions' row spans the banner when something sits at its end or under it.
  const wide = () => !!(slides || props.aside);
  const actions = () => (
    <Show when={props.actions}>
      <List ref={(n: HostNode) => video?.actions?.(n)} autofocus={props.autofocus} height={actionsHeight(theme)} align="center">
        {props.actions}
      </List>
    </Show>
  );
  const row = () => (
    <Show when={props.aside} fallback={actions()}>
      {/* On a phone held upright the row is about as wide as its buttons: the aside follows them there, not alone at the far edge. */}
      <List width={rowWidth()} height={actionsHeight(theme)} justify={isNarrow(theme, viewport().width) ? "start" : "space-between"} gap={theme.spacing.lg} align="center">
        {actions()}
        {props.aside}
      </List>
    </Show>
  );
  // The text above the actions, in three parts a `video` with `compact` folds apart.
  // Made again only when a part comes or goes, never when its text changes (a slide, a language).
  const hasUpper = createMemo(() => !!(props.eyebrow || props.rank));
  const hasLower = createMemo(() => !!(props.meta?.length || props.chips || props.description));
  const upper = () =>
    hasUpper() ? (
      <>
        <Show when={props.eyebrow}>
          <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{props.eyebrow!.toUpperCase()}</Text>
        </Show>
        {props.rank}
      </>
    ) : undefined;
  const title = () => (
    <Show
      when={props.logo}
      fallback={
        <Text {...textOf(theme, "display")} width={contentWidth()} maxLines={2}>
          {props.title}
        </Text>
      }
    >
      {props.logo}
    </Show>
  );
  const lower = () =>
    hasLower() ? (
      <>
        <Show when={props.meta?.length}>
          <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{props.meta!.join(" · ")}</Text>
        </Show>
        {props.chips}
        <Show when={props.description}>
          <Text {...textOf(theme, "md")} width={contentWidth()} maxLines={props.descriptionLines ?? 3}>
            {props.description}
          </Text>
        </Show>
      </>
    ) : undefined;
  const content = (
    <Box x={inset()} y={inset()} width={wide() ? rowWidth() : contentWidth()} height={height() - 2 * inset()} direction="column" justify="end" gap={theme.spacing.sm}>
      {video?.text ? video.text({ width: contentWidth(), top: upper(), title: title(), bottom: lower() }) : [upper(), title(), lower()]}
      {slides ? slides.actions(row()) : row()}
    </Box>
  );
  // The header's box is as tall as the header (a pointer only looks inside a box that holds its point),
  // and the content's box starts under it, its content drawn up by as much: it stays where it rests
  // without a header, and nothing of it lies over the header.
  const [top, setTop] = createSignal(0, { ownedWrite: true });
  const withHeader = (inner: Element) => (
    <List orientation="vertical" gap={0} width={width()} height={height()} scroll="none" selected={1}>
      <Box ref={(n: HostNode) => (header = n)} width={width()} direction="column" onLayout={(l: HostLayout) => setTop(Math.min(l.height, height()))}>
        {props.header}
      </Box>
      <Box width={width()} height={height() - top()}>
        <Box y={-top()} width={width()} height={height()}>
          {inner}
        </Box>
      </Box>
    </List>
  );
  const backdrop = () => (
    <Show
      when={slides?.backdrop ?? props.backdrop}
      fallback={
        <Box width={width()} height={reach()} color={theme.colors.surface}>
          <HeroPicture src={image()} width={width()} height={reach()} position={position()} onSize={onBackdropSize} />
        </Box>
      }
    >
      {slides?.backdrop ?? props.backdrop}
    </Show>
  );
  return (
    <Box width={width()} height={height()}>
      {video ? video.wrap(backdrop()) : backdrop()}
      {/*
        Scrims keep the text readable on any backdrop, each one gradient quad drawn by the renderer (no
        bands): the background behind the text, fading out to the right, and the backdrop fading into
        the background at the bottom edge, so the row below it meets no edge. They reach as far down as
        the backdrop does.
      */}
      <Show
        when={portrait?.tall()}
        fallback={
          <>
            <Box width={contentWidth() + 2 * inset()} height={reach()} color={withAlpha(theme.colors.background, TEXT_SCRIM)} alpha={scrimShare()} transition={scrimMotion()} />
            <Box
              x={contentWidth() + 2 * inset()}
              width={11 * theme.spacing.xl}
              height={reach()}
              gradient="horizontal"
              alpha={scrimShare()}
              transition={scrimMotion()}
              color={withAlpha(theme.colors.background, TEXT_SCRIM)}
              colorEnd={withAlpha(theme.colors.background, 0)}
            />
          </>
        }
      >
        {portrait!.scrim()}
      </Show>
      <Show when={fade() > 0}>
        <Box y={reach() - fade()} width={width()} height={fade()} color={withAlpha(theme.colors.background, 0)} colorEnd={theme.colors.background} />
      </Show>
      <Show when={props.header} fallback={slides ? slides.wrap(content) : content}>
        {/* The header's own scrim, from the top edge; the header takes no room, so the content stays where it rests. */}
        <Box width={width()} height={6 * theme.spacing.lg} color={withAlpha(theme.colors.background, HEADER_SCRIM)} colorEnd={withAlpha(theme.colors.background, 0)} />
        {/* The content is selected: focus coming from a row below lands on the actions, never the bar. */}
        {/*
          With slides, the swipe surface wraps the header as well: a pointer lands on the deepest control
          under it, and a surface drawn over the header from a later sibling took every click on the bar.
        */}
        {slides ? slides.wrap(withHeader(content)) : withHeader(content)}
      </Show>
    </Box>
  );
}

/** Facts as one line: `metaLine(["2024", "PG", "1h 52m"])` is "2024 · PG · 1h 52m". */
export const metaLine = (meta: readonly (string | number | undefined | false)[]): string => meta.filter((m) => m !== undefined && m !== false && m !== "").join(" · ");
