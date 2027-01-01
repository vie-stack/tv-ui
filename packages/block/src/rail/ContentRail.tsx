import { For, Show, createSignal, omit, untrack, type Accessor, type Element } from "solid-js";
import { Box, Focusable, List, Text, useTheme, type Color, type FocusMaskFeature, type FocusMaskSlot, type HostNode, type ListProps, type OmitProps, type ScrollBarFeature, useScrollBar } from "@tv-ui/component";
import { Card, cardRadius, cardSize, type ArtworkLoading, type TitleMarquee, type CardItem, type CardVariant } from "../card";
import { useRowWindow } from "../shared/row-window";
import { useRecycler } from "../shared/recycle";
import { textOf } from "../shared/style";
import { railRowHeight, railTop } from "../shared/layout";

export interface ContentRailProps<T extends CardItem = CardItem> extends OmitProps<ListProps, "children" | "orientation" | "height"> {
  /** Heading above the row. */
  title?: string;
  items: readonly T[];
  /** Card shape. Default `poster`. */
  variant?: CardVariant;
  /** Artwork width of each card. Default: the variant's (240 or 400). */
  cardWidth?: number;
  /** Shows titles under the cards. Default: the variant's (landscape only). */
  showText?: boolean;
  /**
   * The cards' artwork fill while an image loads, when it fails and when there is none. Default the
   * skeleton color (`skeletonColor`).
   */
  artworkColor?: Color;
  /** Drawn over each card's artwork while its image loads: `artworkShimmer()` from `@tv-ui/block/card/shimmer`. Default none. */
  artworkLoading?: ArtworkLoading;
  /** Moves a card title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`. Default none (cut with an ellipsis). */
  titleMarquee?: TitleMarquee;
  /** Enter on a card. */
  onSelect?: (item: T, index: number) => void;
  /** A card received focus: update a hero or a preview with it. */
  onFocusItem?: (item: T, index: number) => void;
  /**
   * Draws each item instead of the default {@link Card}. Give it a fixed height (`height`). Called
   * once per `id`: an item that comes back with the same `id` keeps what it drew. Every item is made:
   * a rail of default cards makes only those near the view, and so does one that draws its items through
   * `useItemWindow` (`@tv-ui/block/item-window`). Read once.
   */
  renderItem?: (item: T, index: Accessor<number>) => Element;
  /** Height of the row of cards, with `renderItem`. Default: the card's full height. */
  height?: number;
  /**
   * A scroll bar under the cards, for the pointer: `scrollBar()` from `@tv-ui/component/scroll-bar`.
   * Give the rail a `width`: the bar spans it. Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * Draws the focus once for the whole row, at a fixed place, instead of on each card: `focusMask()`
   * from `@tv-ui/component/list/focus-mask`. The row keeps the focus at its `fixedFocus` place (the
   * first, unless `fixedFocus` says another) and scrolls under it: the ring holds still while the cards
   * move, and slides only near the row's ends, where it cannot scroll further, or as the focus enters
   * the row. The cards then draw no ring of their own. Needs the adapter's `fixedFocus` extension. Read once.
   */
  focusMask?: FocusMaskFeature;
}

/**
 * A titled horizontal row of cards. Left and Right move between cards, and the row scrolls to keep
 * the focused one in view; stack rails in a vertical `List` and Up and Down move between them. A long
 * rail makes only the cards near the view and the focus; the others keep their width, so the row and
 * its bar measure the whole rail, and focus given to a far card makes it and brings it into view. It
 * reuses its cards: one that leaves the view takes the item of one coming into it, so a held key
 * moves cards and makes none.
 */
export function ContentRail<T extends CardItem = CardItem>(props: ContentRailProps<T>) {
  const theme = useTheme();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`), else none.
  const bar = useScrollBar(() => props.scrollBar);
  const rest = omit(props, "title", "items", "variant", "cardWidth", "showText", "artworkColor", "artworkLoading", "titleMarquee", "onSelect", "onFocusItem", "renderItem", "height", "width", "x", "y", "scrollBar", "focusMask", "ref");
  const rowHeight = () => props.height ?? railRowHeight(theme, props);
  const titleHeight = () => railTop(theme, props.title);
  const cardWidth = () => cardSize(props.variant, props.cardWidth).width;
  // The cards near the view, the focused one and those next to it are made; the others are empty boxes
  // of a card's width, so the row is as long as all its cards. Under an adapter without `view` and
  // `onScroll`, or with `renderItem` (whose width the rail does not know), every card is made.
  const custom = untrack(() => props.renderItem);
  const cards = useRowWindow({ orientation: "horizontal", count: () => props.items.length, sizeOf: cardWidth, buffer: () => 2 * cardWidth(), reused: !custom });
  const windowed = cards.windowed && !custom;
  // The row, for a scroll bar to follow.
  const [row, setRow] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const ref = (node: HostNode) => {
    setRow(node);
    if (typeof props.ref === "function") (props.ref as (node: HostNode) => void)(node);
  };
  // With a focus mask, it draws the row (with `fixedFocus` unless the rail has its own) and the cards draw no ring.
  const mask = untrack(() => props.focusMask);
  const card = (item: Accessor<T>, index: Accessor<number>, autofocus?: boolean) => (
    <Card
      item={item()}
      variant={props.variant}
      width={props.cardWidth}
      showText={props.showText}
      artworkColor={props.artworkColor}
      artworkLoading={props.artworkLoading}
      titleMarquee={props.titleMarquee}
      ring={!mask}
      autofocus={autofocus}
      // None without `onSelect`: a card that opens nothing keeps its title plain under the mouse.
      onPress={props.onSelect ? () => props.onSelect?.(item(), index()) : undefined}
      onFocusChange={(focused) => {
        if (!focused) return;
        cards.focus(index());
        props.onFocusItem?.(item(), index());
      }}
    />
  );
  // A windowed rail reuses its cards: one that leaves the window stays made until a card coming into
  // it needs one, then takes that card's item and place (a held key moves cards, it does not make them).
  const recycler = windowed ? useRecycler<{ item: Accessor<T>; index: Accessor<number> }>(cards, (slot, autofocus) => card(() => slot().item(), () => slot().index(), autofocus)) : undefined;
  const list = (fixed?: Parameters<FocusMaskSlot["list"]>[0]) => (
    <List
      height={rowHeight()}
      scroll="auto"
      {...fixed}
      {...rest}
      ref={ref}
      orientation="horizontal"
    >
      {/* A card per id, not per object: a list fetched again (new objects, a page appended or put
          in front) keeps the cards already made, so the focused one keeps the focus. */}
      <For each={props.items} keyed={(item) => item.id}>
        {(item, index) => {
          if (custom) return untrack(() => custom(item(), index));
          if (!recycler) return card(item, index);
          // A card not made: a stand-in in its box that takes focus given to it (focus given back to
          // a far card lands on it), makes the card, and hands the focus to it. Draws nothing. It
          // stays in its box, disabled while the card is there: made and dropped as the window
          // moves, it cost a held key's frame on a slow TV.
          const place = cards.place(index);
          const made = recycler.slot({ item, index });
          return (
            <Box ref={place} width={cardWidth()} height={rowHeight()}>
              <Focusable width={0} height={0} alpha={0} disabled={made.made()} onFocusChange={(focused) => focused && cards.enter(index())} />
              {made.node()}
            </Box>
          );
        }}
      </For>
    </List>
  );
  // Its place is read where it is drawn: read as the rail is made, one from the theme (`x={theme.spacing.xl}`) made every
  // card again on a theme switch.
  const rail = (own: boolean) => (
    <Box direction="column" gap={theme.spacing.xs} x={own ? props.x : 0} y={own ? props.y : 0} width={props.width} height={titleHeight() + rowHeight()}>
      <Show when={props.title}>
        <Text {...textOf(theme, "md", undefined, "heading")}>{props.title}</Text>
      </Show>
      {/* No width on the list: it scrolls by its own length against the screen (or a clipping parent). */}
      {mask
        ? mask({
            list,
            // The cards' corners, which the mask follows; a `renderItem` rail's are its own (the theme's default).
            get radius() {
              return props.renderItem ? undefined : cardRadius(theme);
            },
            get width() {
              return props.renderItem ? undefined : cardWidth();
            },
            get height() {
              return props.renderItem ? undefined : cardSize(props.variant, props.cardWidth).height;
            },
          })
        : list()}
    </Box>
  );
  // With a scroll bar, a box holds the rail and the bar, which sits under the cards.
  return (
    <Show when={bar()} fallback={rail(true)}>
      {(feature) => (
        <Box x={props.x} y={props.y} width={props.width} height={titleHeight() + rowHeight()}>
          {rail(false)}
          {feature()({
            target: row,
            orientation: "horizontal",
            x: 0,
            get y() {
              return titleHeight();
            },
            get width() {
              return props.width;
            },
            get height() {
              return rowHeight();
            },
          })}
        </Box>
      )}
    </Show>
  );
}
