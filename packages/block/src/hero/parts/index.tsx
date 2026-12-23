// The parts of the reference billboard a HeroBanner takes in its slots: the rank line, the title's
// logo, the chips and the aside at the end of the actions' row. Opt-in: a banner without them ships
// none of this.
import { Show, createEffect, createMemo, createSignal, untrack, type Element } from "solid-js";
import { borderWidth, isNarrow, roundRadius, withAlpha } from "@tv-ui/core";
import { Box, Focusable, HostImage, Icon, List, Text, useHasImages, useTheme, useViewport, type Color, type IconData, type ImageSize } from "@tv-ui/component";
import { textOf } from "../../shared/style";
import { actionsHeight, heroBadgeText, heroChipHeight, heroChipPadding, heroContentWidth, heroLogoSize } from "../../shared/layout";

export interface HeroRankProps {
  /** A small label in `color` before the text: "TOP 10". */
  badge?: string;
  /** The line: "#1 in Action today". */
  children?: string;
  /** The badge's fill. Default the theme's `colors.ring` (give the banner's `accent`). */
  color?: Color;
}

/** A line above a hero's title: a small badge and a text, as "TOP 10  #1 in Action today". Put it in the banner's `rank`. */
export function HeroRank(props: HeroRankProps) {
  const theme = useTheme();
  const badge = heroBadgeText(theme, isNarrow(theme, useViewport()().width));
  return (
    <Box direction="row" align="center" gap={theme.spacing.sm} height={textOf(theme, "sm").lineHeight}>
      <Show when={props.badge}>
        <Box direction="row" align="center" padding={[0, theme.spacing.xs]} height={badge.lineHeight} radius={theme.radius.sm / 2} color={props.color ?? theme.colors.ring}>
          <Text {...badge} color={theme.colors.focusForeground ?? "#ffffffff"}>
            {props.badge!}
          </Text>
        </Box>
      </Show>
      <Show when={props.children}>
        <Text {...textOf(theme, "sm")}>{props.children!}</Text>
      </Show>
    </Box>
  );
}

export interface HeroLogoProps {
  /** The title's art: a picture with a transparent background (a PNG or an SVG). */
  src?: string;
  /** The title, drawn as the banner draws it while the adapter draws no images and while there is no `src`; in the logo's box while the picture has not come after `HERO_LOGO_WAIT`, when it fails and when it has no size. */
  title: string;
  /** The box the logo is fitted in. Default 640 (less on a narrow stage). Given, the title that stands in for the logo wraps at it too. */
  width?: number;
  /** Default 200. */
  height?: number;
  /**
   * The title stands in the logo's box, on its bottom edge, also with no `src` and where the adapter draws no
   * images, so the box keeps its size whatever comes: a title page (`TitleDetail`'s `logo`) laid out before it
   * knew whether the title has a logo. Default `false`: the title alone, as the banner draws it.
   */
  keepBox?: boolean;
  /** The picture is an SVG whose address says otherwise (an SVG file or a `data:image/svg+xml` address are known as such). */
  svg?: boolean;
}

/** How long a logo may take before its title shows in its place, in ms. */
export const HERO_LOGO_WAIT = 800;

/**
 * A hero's title as its logo: fitted in its box and resting on the box's bottom left corner. The box
 * keeps its size, so nothing around it moves when the picture comes; the picture shows once its size
 * is known. Until then the title stands in the box (from `HERO_LOGO_WAIT` on, so a logo that comes at
 * once shows no title first), and it stays there when the picture fails, never loads or has no size:
 * the banner never shows an empty place where its title goes. Put it in the banner's `logo`.
 */
export function HeroLogo(props: HeroLogoProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const images = useHasImages();
  const column = () => heroContentWidth(theme, viewport().width);
  const box = () => heroLogoSize(column(), props.width, props.height);
  // The width the title wraps at in the logo's place: the box's when the app gives one.
  const across = () => props.width ?? column();
  const [size, setSize] = createSignal<ImageSize | undefined>();
  const [failed, setFailed] = createSignal<string | undefined>();
  const [waited, setWaited] = createSignal(false);
  // The address alone: an effect runs again whenever what it reads runs again, even to the same value, and
  // the picture's node, its address unchanged, sends no new `onLoad`. The same logo handed again (its data
  // asked for again: a refresh, a language switch) keeps its size and shows on; only a new address waits.
  const src = createMemo(() => props.src);
  createEffect(
    src,
    () => setSize(undefined),
    { defer: true },
  );
  // A new picture gets `HERO_LOGO_WAIT` to come before the title shows in its place, unless the title already shows
  // (there was no picture to wait for: its data came after the banner): then the title stays in the box until the
  // picture is in, never an empty place between the two.
  let titleUp = false;
  createEffect(
    src,
    (s) => {
      const up = titleUp;
      titleUp = !s;
      setWaited(up);
      if (up) return;
      const timer = setTimeout(() => setWaited(true), HERO_LOGO_WAIT);
      return () => clearTimeout(timer);
    },
  );
  // The picture is in, with a size to fit (an SVG with none counts as not in).
  const ready = () => {
    const s = size();
    return !!s && s.width > 0 && s.height > 0;
  };
  const fitted = () => {
    const s = size();
    const b = box();
    if (!s || !s.width || !s.height) return b;
    const k = Math.min(b.width / s.width, b.height / s.height);
    return { width: Math.round(s.width * k), height: Math.round(s.height * k) };
  };
  const display = textOf(theme, "display", undefined, "title");
  // The title in the logo's box: as many lines as the box holds, resting on its bottom edge.
  const lines = () => Math.max(1, Math.floor(box().height / (display.lineHeight ?? box().height)));
  const standIn = () => (
    <Box width={across()} height={box().height} direction="column" justify="end">
      <Text {...display} width={across()} maxLines={lines()}>
        {props.title}
      </Text>
    </Box>
  );
  return (
    <Show
      when={images && props.src && failed() !== props.src}
      fallback={
        props.keepBox ? (
          standIn()
        ) : (
          <Text {...display} width={across()} maxLines={2}>
            {props.title}
          </Text>
        )
      }
    >
      <Box width={box().width} height={box().height}>
        <Show when={waited() && !ready()}>{standIn()}</Show>
        <HostImage
          src={props.src}
          svg={props.svg ?? /^data:image\/svg|\.svg(\?|#|$)/i.test(props.src!)}
          fit="contain"
          y={box().height - fitted().height}
          width={fitted().width}
          height={fitted().height}
          // A renderer loads only what it could draw: all but transparent until the size is known.
          alpha={ready() ? 1 : 0.001}
          onLoad={setSize}
          onError={() => setFailed(props.src)}
        />
      </Box>
    </Show>
  );
}

export interface HeroChipProps {
  /** The chip's text: "4.9", "4K", "Multi-language". */
  children?: string;
  /** A vector icon before the text (a `star` before a rating, `users` before "Dubbed"), or alone. */
  icon?: IconData;
  /** The icon's color. Default the chip's text color. */
  iconColor?: Color;
  /** Fills the icon's shapes: a solid star. */
  iconFill?: boolean;
  /** A picture of the chip's own (a sound or a picture format's mark), drawn `imageWidth` wide at the icon's height. */
  image?: string;
  /** Default twice the icon's height. */
  imageWidth?: number;
  /** Highlights the chip: a thin frame and its text in this color (a "4K" chip in the banner's accent). */
  color?: Color;
}

/** How opaque a hero chip's fill is: the theme's `colors.secondary` at this alpha over the backdrop. */
export const HERO_CHIP_FILL = 0.6;

/**
 * A small fact in a hero's chip row: a soft pill filled with the theme's `colors.secondary`, a little
 * see-through over the backdrop, with no frame, around a text, an icon or a picture (square corners
 * when the theme's `radius.full` is 0). Not focusable. Put a row of them, in {@link HeroChips}, in the banner's `chips`.
 */
export function HeroChip(props: HeroChipProps) {
  const theme = useTheme();
  const text = textOf(theme, "sm");
  const ink = () => props.color ?? theme.colors.foreground;
  const glyph = Math.round(text.fontSize! * 0.9);
  return (
    <Box
      direction="row"
      align="center"
      gap={theme.spacing.xs / 2}
      height={heroChipHeight(theme)}
      padding={[0, heroChipPadding(theme)]}
      radius={roundRadius(theme, heroChipHeight(theme) / 2)}
      color={withAlpha(theme.colors.secondary, HERO_CHIP_FILL)}
      border={props.color ? { width: Math.max(1, borderWidth(theme) / 2), color: props.color } : undefined}
    >
      <Show when={props.icon}>
        <Icon icon={props.icon} fill={props.iconFill} size={glyph} color={props.iconColor ?? ink()} />
      </Show>
      <Show when={props.image}>
        <HostImage src={props.image} fit="contain" width={props.imageWidth ?? 2 * glyph} height={glyph} />
      </Show>
      <Show when={props.children}>
        <Text {...text} color={ink()}>
          {props.children!}
        </Text>
      </Show>
    </Box>
  );
}

/** A row of {@link HeroChip}s, spaced by the theme: put it in a hero's `chips`. */
export function HeroChips(props: { children?: Element }) {
  const theme = useTheme();
  return (
    <Box direction="row" align="center" gap={theme.spacing.xs} height={heroChipHeight(theme)}>
      {props.children}
    </Box>
  );
}

export interface HeroAsideProps {
  /** Focusable controls (a mute button: a round `HeroButton`), in a horizontal list. Right from the banner's last action comes to them. Read once: whether there are any. */
  children?: Element;
  /** An age rating ("18+") after the controls, past a thin divider. */
  ageRating?: string;
}

/**
 * The end of a hero's actions' row: controls, then the age rating past a divider. Put it in the
 * banner's `aside`. Without controls it is a disabled focusable, which the arrows and the pointer pass
 * over on every adapter: Right stays on the last action.
 */
export function HeroAside(props: HeroAsideProps) {
  const theme = useTheme();
  const height = actionsHeight(theme);
  const line = textOf(theme, "md");
  const rating = () => (
    <Show when={props.ageRating}>
      <Box width={Math.max(2, Math.round(theme.spacing.xs / 4))} height={line.lineHeight} color={withAlpha(theme.colors.foreground, 0.6)} />
      <Text {...line}>{props.ageRating!}</Text>
    </Show>
  );
  // Read once: whether it holds anything to focus.
  return untrack(() => !!props.children) ? (
    <Box direction="row" align="center" height={height} gap={theme.spacing.md}>
      <List height={height} align="center" gap={theme.spacing.sm}>
        {props.children}
      </List>
      {rating()}
    </Box>
  ) : (
    <Focusable disabled direction="row" align="center" height={height} gap={theme.spacing.md}>
      {rating()}
    </Focusable>
  );
}
