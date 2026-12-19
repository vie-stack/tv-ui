// The parts of the reference billboard a HeroBanner takes in its slots: the rank line, the title's
// logo, the chips and the aside at the end of the actions' row. Opt-in: a banner without them ships
// none of this.
import { Show, createEffect, createSignal, untrack, type Element } from "solid-js";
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
  /** The title, drawn as the banner draws it while the adapter draws no images, while there is no `src`, and when it fails. */
  title: string;
  /** The box the logo is fitted in. Default 640 (less on a narrow stage). */
  width?: number;
  /** Default 200. */
  height?: number;
  /** The picture is an SVG whose address says otherwise (an SVG file or a `data:image/svg+xml` address are known as such). */
  svg?: boolean;
}

/**
 * A hero's title as its logo: fitted in its box and resting on the box's bottom left corner. The box
 * keeps its size, so nothing around it moves when the picture comes; the picture shows once its size
 * is known. Put it in the banner's `logo`.
 */
export function HeroLogo(props: HeroLogoProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const images = useHasImages();
  const column = () => heroContentWidth(theme, viewport().width);
  const box = () => heroLogoSize(column(), props.width, props.height);
  const [size, setSize] = createSignal<ImageSize | undefined>();
  const [failed, setFailed] = createSignal<string | undefined>();
  createEffect(
    () => props.src,
    () => setSize(undefined),
    { defer: true },
  );
  const fitted = () => {
    const s = size();
    const b = box();
    if (!s || !s.width || !s.height) return b;
    const k = Math.min(b.width / s.width, b.height / s.height);
    return { width: Math.round(s.width * k), height: Math.round(s.height * k) };
  };
  return (
    <Show
      when={images && props.src && failed() !== props.src}
      fallback={
        <Text {...textOf(theme, "display")} width={column()} maxLines={2}>
          {props.title}
        </Text>
      }
    >
      <Box width={box().width} height={box().height}>
        <HostImage
          src={props.src}
          svg={props.svg ?? /^data:image\/svg|\.svg(\?|#|$)/i.test(props.src!)}
          fit="contain"
          y={box().height - fitted().height}
          width={fitted().width}
          height={fitted().height}
          // A renderer loads only what it could draw: all but transparent until the size is known.
          alpha={size() ? 1 : 0.001}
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
