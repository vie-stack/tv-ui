// A ranking rail ("Top 10 this week"): a ContentRail whose posters each stand on a large rank number,
// the number's right side behind the poster. Its own module: an app without a ranking ships none of it.
import { For, Show, createMemo, omit, untrack, type Accessor, type Element } from "solid-js";
import { Box, Focusable, HostImage, Text, imageRing, noImageRing, pictureHover, skeletonColor, useHasImages, useTheme, useViewport, type Color, type FocusMaskFeature, type OmitProps } from "@tv-ui/component";
import { svgDataUrl } from "@tv-ui/core";
import { cardLabel, cardRadius, cardSize, type CardItem } from "../card";
import { CardArtwork, type ArtworkLoading } from "../card/Artwork";
import { ContentRail, type ContentRailProps } from "../rail";
import { railTop } from "../shared/layout";
import { PressShade } from "../shared/press-shade";
import { motionOf, textOf } from "../shared/style";
import { DIGITS } from "./digits";

/** The numbers' height, as a share of the poster's. */
const NUMBER = 0.64;
/** The space between a number's digits, and how much of its last digit shows left of the poster, in the digits' units (100 tall). */
const DIGIT_GAP = 3;
const SHOWN = 62;
/** The same for a last 1, which is about half as wide as the others. */
const SHOWN_ONE = 40;
/** An outline's default width, as a share of the numbers' height: 3 stage pixels on a 360 poster. */
const OUTLINE = 0.014;
/**
 * Draws a poster over the number before it. @solidtv/renderer draws a scene's texts together, after its
 * boxes: a box with a `zIndex` has the texts before it drawn first. @js-stack/renderer draws in tree
 * order, and ignores it.
 */
const OVER_TEXT = { zIndex: 1 } as object;

/** Where a {@link RankRail} puts its numbers and posters, in stage pixels. */
export interface RankLayout {
  /** The poster's size: a row of the rail is as tall. */
  width: number;
  height: number;
  /** The numbers' height: they stand on the poster's bottom edge. */
  numberHeight: number;
  /** Rank `rank`'s number's width, from its item's left edge to its right side behind the poster. */
  numberWidth: (rank: number) => number;
  /** The room left of rank `rank`'s poster, which its number shows in: the same from 2 to 9; 1 is narrower, 10 wider. */
  room: (rank: number) => number;
  /** Where rank `rank`'s item starts in the row. */
  left: (rank: number) => number;
}

/** A number's digits, and where each starts, in the digits' units. */
function digitsOf(rank: number): { digit: number; x: number }[] {
  let x = 0;
  return [...String(rank)].map((c) => {
    const at = { digit: Number(c), x };
    x += DIGITS[at.digit]![0] + DIGIT_GAP;
    return at;
  });
}

/**
 * The layout of a {@link RankRail} of posters `cardWidth` wide (default 240): for a skeleton or a
 * focusable place an app draws itself. Call it while a component sets up; the result follows a live theme.
 */
export function useRankLayout(cardWidth: () => number | undefined): Accessor<RankLayout> {
  const theme = useTheme();
  return createMemo(() => {
    const { width, height } = cardSize("poster", cardWidth());
    const numberHeight = Math.round(height * NUMBER);
    const lastOf = (rank: number) => digitsOf(rank).slice(-1)[0]!;
    const scaled = (units: number) => Math.round((units * numberHeight) / 100);
    const room = (rank: number) => {
      const { digit, x } = lastOf(rank);
      return scaled(x + (digit === 1 ? SHOWN_ONE : SHOWN));
    };
    return {
      width,
      height,
      numberHeight,
      numberWidth: (rank) => {
        const { digit, x } = lastOf(rank);
        return scaled(x + DIGITS[digit]![0]);
      },
      room,
      left: (rank) => {
        let x = 0;
        for (let r = 1; r < rank; r++) x += room(r) + width + theme.spacing.md;
        return x;
      },
    };
  });
}

/** The height of a {@link RankRail} with these props, its title included: for the place of one out of view. */
export const rankRailHeight = (theme: ReturnType<typeof useTheme>, props: { title?: string; cardWidth?: number }): number => railTop(theme, props.title) + cardSize("poster", props.cardWidth).height;

export interface RankRailProps<T extends CardItem = CardItem>
  extends OmitProps<ContentRailProps<T>, "variant" | "showText" | "titleMarquee" | "renderItem" | "height"> {
  /** The numbers' color. Default `colors.mutedForeground`. */
  numberColor?: Color;
  /** An outline around the numbers' digits, in this color, drawn inside their edges: no number grows or moves. Default none. */
  numberOutline?: Color;
  /** The outline's width in stage pixels. Default 1.4% of the numbers' height: 3 on a 240 poster. */
  numberOutlineWidth?: number;
}

/** A number's outline: its color, and its width in stage pixels. */
interface Outline {
  color?: Color;
  width?: number;
}

/** The outline a rail's or a skeleton's props ask for, followed live. */
const outlineOf = (props: { numberOutline?: Color; numberOutlineWidth?: number }): Outline => ({
  get color() {
    return props.numberOutline;
  },
  get width() {
    return props.numberOutlineWidth;
  },
});

/** A number as an SVG: its digits in white, fading down to the poster's foot. White, so a tint colors it and every theme shares it. */
function numberSvg(rank: number): string {
  return digitsSvg(rank, `<g fill="url(#g)">${pathsOf(rank)}</g>`, 0.3);
}

/**
 * A number's outline as an SVG, `units` wide (of the digits' 100), in white: the digits' edges stroked
 * twice as wide and cut to their ink, so the line lies inside them and the number keeps its size. It
 * fades less than the digits, so their foot keeps an edge on the page.
 */
function outlineSvg(rank: number, units: number): string {
  const paths = pathsOf(rank);
  const stroke = Math.round(units * 200) / 100;
  return digitsSvg(rank, `<clipPath id="c">${paths}</clipPath><g fill="none" stroke="url(#g)" stroke-width="${stroke}" stroke-linejoin="round" clip-path="url(#c)">${paths}</g>`, 0.6);
}

const pathsOf = (rank: number): string => digitsOf(rank).map(({ digit, x }) => `<path transform="translate(${x})" d="${DIGITS[digit]![1]}"/>`).join("");

/** An SVG as wide as the number's digits and 100 tall, holding `body`, with a white gradient `g` fading to `foot` at the bottom. */
function digitsSvg(rank: number, body: string, foot: number): string {
  const digits = digitsOf(rank);
  const last = digits[digits.length - 1]!;
  const width = last.x + DIGITS[last.digit]![0];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="100" viewBox="0 0 ${width} 100" preserveAspectRatio="none">` +
    `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${foot}"/></linearGradient>` +
    `${body}</svg>`
  );
}

/** A number, standing on the row's bottom edge, its first digit right on the item's left edge. */
function RankNumber(props: { rank: number; at: RankLayout; x?: number; color?: Color; outline?: Outline }): Element {
  const theme = useTheme();
  const color = () => props.color ?? theme.colors.mutedForeground;
  const x = () => props.x ?? 0;
  const rank = untrack(() => props.rank);
  if (useHasImages()) {
    // A second picture over the digits, white and tinted as they are: a theme switch recolors both in place.
    const outlineWidth = () => props.outline?.width ?? Math.max(1, Math.round(props.at.numberHeight * OUTLINE));
    const outlineSrc = createMemo(() => (props.outline?.color ? svgDataUrl(outlineSvg(rank, (outlineWidth() * 100) / props.at.numberHeight)) : undefined));
    return (
      <>
        <HostImage src={svgDataUrl(numberSvg(rank))} svg fit="fill" x={x()} y={props.at.height - props.at.numberHeight} width={props.at.numberWidth(rank)} height={props.at.numberHeight} color={color()} />
        <Show when={outlineSrc()}>
          {(src) => (
            <HostImage src={src()} svg fit="fill" x={x()} y={props.at.height - props.at.numberHeight} width={props.at.numberWidth(rank)} height={props.at.numberHeight} color={props.outline?.color} />
          )}
        </Show>
      </>
    );
  }
  // No images: the theme's font, as tall (a capital is about 0.71 of its size) and as near the edge (a digit has some 0.04 of empty side).
  const fontSize = () => Math.round(props.at.numberHeight / 0.71);
  return (
    <Text
      x={x() - Math.round(fontSize() * 0.04)}
      y={Math.round(props.at.height - (fontSize() * 1.71) / 2)}
      fontFamily={theme.typography.fontFamily}
      fontSize={fontSize()}
      lineHeight={fontSize()}
      color={color()}
    >
      {String(rank)}
    </Text>
  );
}

interface RankCardProps {
  item: CardItem;
  rank: number;
  at: RankLayout;
  ring: boolean;
  numberColor?: Color;
  outline?: Outline;
  artworkColor?: Color;
  artworkLoading?: ArtworkLoading;
  onPress?: () => void;
  onFocus: () => void;
}

/** A number and its poster, one focusable: a press on either opens it; the ring and the hover look are the poster's. */
function RankCard(props: RankCardProps): Element {
  const theme = useTheme();
  const ring = untrack(() => props.ring);
  const frame = createMemo(() => ({
    border: noImageRing(theme),
    alpha: 1,
    $focus: { border: ring ? imageRing(theme) : noImageRing(theme) },
    $hover: pictureHover(theme),
  }));
  // The focusable draws nothing itself, as a Card's: its states go to the poster.
  const tile = { scale: 1, alpha: 1, $focus: { scale: theme.focus.scale }, $hover: {}, $active: {}, $disabled: { alpha: 0.4 } };
  const room = () => props.at.room(props.rank);
  return (
    <Box width={room() + props.at.width} height={props.at.height}>
      <Focusable
        style={tile}
        {...({ forwardStates: true } as object)}
        transition={{ scale: motionOf(theme) }}
        width={room() + props.at.width}
        height={props.at.height}
        label={`${props.rank}, ${cardLabel(props.item)}`}
        href={props.item.href}
        onPress={props.onPress}
        onFocusChange={(focused) => focused && props.onFocus()}
      >
        <RankNumber rank={props.rank} at={props.at} color={props.numberColor} outline={props.outline} />
        <Box x={room()} width={props.at.width} height={props.at.height} {...OVER_TEXT} {...({ forwardStates: true } as object)}>
          {/* The hover look fades the poster: the page's color is behind it, never the number (a pixel in, so no edge of it shows). */}
          <Box x={1} y={1} width={props.at.width - 2} height={props.at.height - 2} radius={cardRadius(theme)} color={theme.colors.background} />
          <CardArtwork
            src={props.item.image}
            title={props.item.title}
            width={props.at.width}
            height={props.at.height}
            radius={cardRadius(theme)}
            color={props.artworkColor}
            loading={props.artworkLoading}
            frame={frame()}
          />
          <PressShade width={props.at.width} height={props.at.height} radius={cardRadius(theme)} />
        </Box>
      </Focusable>
    </Box>
  );
}

/**
 * A titled row of posters in order of rank, each beside its large number (1, 2, 3, …), which stands on
 * the poster's bottom edge with its right side just behind the poster; the 1 starts right on the row's
 * left edge, where a rail's first card does. It is a {@link ContentRail}: the
 * same keys, scroll, `fixedFocus`, `scrollPastEnd`, `focusMask` and scroll bar. The number and the
 * poster are one card: Enter, a click or a tap on either calls `onSelect`; the focus ring (the card's,
 * or a focus mask's) hugs the poster alone. Every item is made: give it a short list, a top 10.
 */
export function RankRail<T extends CardItem = CardItem>(props: RankRailProps<T>): Element {
  const theme = useTheme();
  const at = useRankLayout(() => props.cardWidth);
  const outline = outlineOf(props);
  const rest = omit(props, "numberColor", "numberOutline", "numberOutlineWidth", "artworkColor", "artworkLoading", "focusMask", "onSelect", "onFocusItem");
  const feature = untrack(() => props.focusMask);
  // The list reports the whole item's place: the mask gets the poster's, at the item's right end.
  const mask: FocusMaskFeature | undefined =
    feature &&
    ((slot) =>
      feature({
        list: (fixed) =>
          slot.list({
            ...fixed,
            onFocusPlace: (place) => fixed.onFocusPlace(place && { ...place, x: place.x + place.width - at().width, width: at().width }),
          }),
        radius: cardRadius(theme),
        get height() {
          return at().height;
        },
      }));
  return (
    <ContentRail
      {...(rest as ContentRailProps<T>)}
      height={at().height}
      focusMask={mask}
      renderItem={(item: T, index: Accessor<number>) => (
        <RankCard
          // By place, not the object given once per id: the same title in another language, or another poster, shows.
          item={props.items[index()] ?? item}
          rank={index() + 1}
          at={at()}
          ring={!mask}
          numberColor={props.numberColor}
          outline={outline}
          artworkColor={props.artworkColor}
          artworkLoading={props.artworkLoading}
          onPress={props.onSelect ? () => props.onSelect?.(props.items[index()] ?? item, index()) : undefined}
          onFocus={() => props.onFocusItem?.(props.items[index()] ?? item, index())}
        />
      )}
    />
  );
}

export interface RankRailSkeletonProps {
  x?: number;
  y?: number;
  /** The rail's width: how far its cards run. Default the stage's. */
  width?: number;
  /** The rail's title, drawn as the rail draws it. */
  title?: string;
  cardWidth?: number;
  numberColor?: Color;
  numberOutline?: Color;
  numberOutlineWidth?: number;
  /** The rank it starts at, in that rank's place: the rest of a rail whose first cards are made. Default 1. */
  from?: number;
  /** The last rank. Default 10. */
  count?: number;
}

/**
 * A {@link RankRail} on its way: its title, its numbers, which are known, and its posters' places, as
 * many as show in `width`. As tall as the rail; nothing moves when the posters come.
 */
export function RankRailSkeleton(props: RankRailSkeletonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  const at = useRankLayout(() => props.cardWidth);
  const outline = outlineOf(props);
  const ranks = untrack(() => {
    const width = props.width ?? viewport().width;
    const out: number[] = [];
    for (let rank = props.from ?? 1; rank <= (props.count ?? 10) && at().left(rank) < width; rank++) out.push(rank);
    return out;
  });
  return (
    <Box x={props.x} y={props.y} width={props.width} height={rankRailHeight(theme, props)}>
      <Show when={props.title}>
        <Text {...textOf(theme, "md", undefined, "heading")}>{props.title}</Text>
      </Show>
      <Box y={railTop(theme, props.title)}>
        <For each={ranks}>
          {(rank) => (
            <>
              <RankNumber rank={rank} at={at()} x={at().left(rank)} color={props.numberColor} outline={outline} />
              <Box x={at().left(rank) + at().room(rank)} width={at().width} height={at().height} radius={cardRadius(theme)} color={skeletonColor(theme)} {...OVER_TEXT} />
            </>
          )}
        </For>
      </Box>
    </Box>
  );
}
