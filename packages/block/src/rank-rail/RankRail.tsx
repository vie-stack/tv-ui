// A ranking rail ("Top 10 this week"): a ContentRail whose posters each stand on a large rank number,
// the number's right side behind the poster. Its own module: an app without a ranking ships none of it.
import { For, Show, createMemo, omit, untrack, type Accessor, type Element } from "solid-js";
import { Box, Focusable, Text, imageRing, noImageRing, pictureHover, skeletonColor, useMeasureText, useTheme, useViewport, type Color, type FocusMaskFeature, type OmitProps } from "@tv-ui/component";
import { cardLabel, cardRadius, cardSize, type CardItem } from "../card";
import { CardArtwork, type ArtworkLoading } from "../card/Artwork";
import { ContentRail, type ContentRailProps } from "../rail";
import { railTop } from "../shared/layout";
import { PressShade } from "../shared/press-shade";
import { motionOf, textOf } from "../shared/style";

/** The number's font size, as a share of the poster's height: its digits are about 0.6 of it tall. */
const NUMBER_SIZE = 0.86;
/** A digit's height as a share of the font size (a sans-serif's capitals). */
const DIGIT = 0.71;
/** How much of a single digit's width is behind the poster. */
const OVERLAP = 0.2;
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
  /** The number's font size and line height. */
  fontSize: number;
  /** Where the number's line starts, so its digits stand on the poster's bottom edge. */
  numberTop: number;
  /** The room left of rank `rank`'s poster, which its number shows in: the same for every single digit. */
  room: (rank: number) => number;
  /** Where rank `rank`'s number starts in its item, so it ends just behind the poster's left edge. */
  numberLeft: (rank: number) => number;
  /** Where rank `rank`'s item starts in the row. */
  left: (rank: number) => number;
}

/**
 * The layout of a {@link RankRail} of posters `cardWidth` wide (default 240), measured with the
 * theme's font: for a skeleton or a focusable place an app draws itself. Call it while a component
 * sets up; the result follows a live theme.
 */
export function useRankLayout(cardWidth: () => number | undefined): Accessor<RankLayout> {
  const theme = useTheme();
  const measure = useMeasureText();
  return createMemo(() => {
    const { width, height } = cardSize("poster", cardWidth());
    const fontSize = Math.round(height * NUMBER_SIZE);
    const font = { fontFamily: theme.typography.fontFamily, fontSize };
    const widths = new Map<number, number>();
    const widthOf = (rank: number) => {
      let w = widths.get(rank);
      if (w === undefined) widths.set(rank, (w = Math.ceil(measure(String(rank), font))));
      return w;
    };
    const digit = Math.max(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(widthOf));
    const overlap = Math.round(digit * OVERLAP);
    const room = (rank: number) => Math.max(digit, widthOf(rank)) - overlap;
    return {
      width,
      height,
      fontSize,
      // A line has its capitals in its middle: the digits' feet go to the poster's bottom edge.
      numberTop: Math.round(height - (fontSize * (1 + DIGIT)) / 2),
      room,
      numberLeft: (rank) => room(rank) + overlap - widthOf(rank),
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
}

/** A number, standing on the row's bottom edge. */
function RankNumber(props: { rank: number; at: RankLayout; x?: number; color?: Color }): Element {
  const theme = useTheme();
  return (
    <Text
      x={(props.x ?? 0) + props.at.numberLeft(props.rank)}
      y={props.at.numberTop}
      fontFamily={theme.typography.fontFamily}
      fontSize={props.at.fontSize}
      lineHeight={props.at.fontSize}
      color={props.color ?? theme.colors.mutedForeground}
    >
      {String(props.rank)}
    </Text>
  );
}

interface RankCardProps {
  item: CardItem;
  rank: number;
  at: RankLayout;
  ring: boolean;
  numberColor?: Color;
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
        onPress={props.onPress}
        onFocusChange={(focused) => focused && props.onFocus()}
      >
        <RankNumber rank={props.rank} at={props.at} color={props.numberColor} />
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
 * the poster's bottom edge with its right side just behind the poster. It is a {@link ContentRail}: the
 * same keys, scroll, `fixedFocus`, `scrollPastEnd`, `focusMask` and scroll bar. The number and the
 * poster are one card: Enter, a click or a tap on either calls `onSelect`; the focus ring (the card's,
 * or a focus mask's) hugs the poster alone. Every item is made: give it a short list, a top 10.
 */
export function RankRail<T extends CardItem = CardItem>(props: RankRailProps<T>): Element {
  const theme = useTheme();
  const at = useRankLayout(() => props.cardWidth);
  const rest = omit(props, "numberColor", "artworkColor", "artworkLoading", "focusMask", "onSelect", "onFocusItem");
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
  const ranks = untrack(() => {
    const width = props.width ?? viewport().width;
    const out: number[] = [];
    for (let rank = props.from ?? 1; rank <= (props.count ?? 10) && at().left(rank) < width; rank++) out.push(rank);
    return out;
  });
  return (
    <Box x={props.x} y={props.y} width={props.width} height={rankRailHeight(theme, props)}>
      <Show when={props.title}>
        <Text {...textOf(theme, "md")}>{props.title}</Text>
      </Show>
      <Box y={railTop(theme, props.title)}>
        <For each={ranks}>
          {(rank) => (
            <>
              <RankNumber rank={rank} at={at()} x={at().left(rank)} color={props.numberColor} />
              <Box x={at().left(rank) + at().room(rank)} width={at().width} height={at().height} radius={cardRadius(theme)} color={skeletonColor(theme)} {...OVER_TEXT} />
            </>
          )}
        </For>
      </Box>
    </Box>
  );
}
