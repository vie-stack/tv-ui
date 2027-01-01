import { For, Repeat, Show, createMemo, createRenderEffect, createSignal, flush, omit, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import { Box, Focusable, List, Text, ringReach, skeletonColor, useActiveNode, useFocus, useTheme, type Color, type FocusMaskFeature, type FocusMaskSlot, type HostNode, type ListProps, type OmitProps, type ScrollBarFeature, useScrollBar } from "@tv-ui/component";
import { SCROLL_LAG, microtask } from "@tv-ui/core";
import { Card, cardHeight, cardRadius, cardSize, type ArtworkLoading, type TitleMarquee, type CardItem, type CardVariant } from "../card";
import { useRecycler, type RecycleSlot } from "../shared/recycle";
import { useRowWindow } from "../shared/row-window";
import { textOf } from "../shared/style";
import { gridCardWidth, gridColumns, gridGap, gridTop } from "../shared/layout";

export interface CardGridProps<T extends CardItem = CardItem> extends OmitProps<ListProps, "children" | "orientation" | "selected" | "onSelectedChange"> {
  /** Heading above the grid. */
  title?: string;
  items: readonly T[];
  /**
   * Cards per row. Default: with a `width`, as many as fit at `cardWidth` with the theme's
   * `spacing.md` between them; without one, 6 for posters and 4 for landscape.
   */
  columns?: number;
  variant?: CardVariant;
  /**
   * Artwork width of each card. With a `width`, only the least that chooses how many columns fit: the
   * cards then take the width the columns leave, keeping their shape, so they fill it exactly, and the
   * space left of the first column equals the space right of the last one at any stage size. With
   * `columns` too, the cards are as wide as those columns allow, narrower than this if need be.
   * Default: the variant's (240 or 400).
   */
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
  /** Space between rows. Default `spacing.lg`. */
  rowGap?: number;
  onSelect?: (item: T, index: number) => void;
  onFocusItem?: (item: T, index: number) => void;
  /** Draws each item instead of the default {@link Card}. */
  renderItem?: (item: T, index: number) => Element;
  /** Shown instead of the grid when `items` is empty. */
  fallback?: Element;
  /**
   * A scroll bar along the grid's right edge, for the pointer: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. Give the grid a `width` and a `height`: the rows scroll inside
   * them. Default: the app's default bar (`ScrollBarProvider`'s `bar`) when the grid has a `height`, else none.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * With a `height`: the space kept under the last row when the grid is scrolled to its end, on top
   * of the room for its focus ring. A grid that reaches the stage's bottom edge (its rows scroll right
   * down to it) gives the screen's inset here, so its last row rests that far above the edge, as a
   * page's last row does. Default 0.
   */
  endPadding?: number;
  /**
   * Draws the focus once for the whole grid instead of on each card: `focusMask()` from
   * `@tv-ui/component/list/focus-mask`. The rows keep the focus at their `fixedFocus` place (the first
   * row, unless `fixedFocus` says another): Left and Right slide the ring between the columns, and Up
   * and Down scroll the rows under it while it holds still, sliding only near the grid's first and last
   * rows, where it cannot scroll further, or as the focus enters the grid. A grid without a `height`
   * does not scroll by itself: the ring slides from row to row while the page scrolls it. The ring
   * hugs each card's artwork with its corners; the cards then draw no ring of their own. Needs the
   * adapter's `fixedFocus` extension. Not with `flat`. Read once.
   */
  focusMask?: FocusMaskFeature;
  /**
   * Draws the title and the rows straight into the parent vertical `List` (a screen's page list)
   * instead of a list of its own, so the whole page scrolls row by row: one scroller, one scroll
   * bar, the header scrolling away with the grid. Each row after the first gets `rowGap` above it,
   * on top of the page list's own gap; `x` places every row, and `autofocus` focuses the first card. `height`, `scrollBar` and the list props
   * are not used.
   * Read once. Default `false`.
   */
  flat?: boolean;
}

/** A row's place in the grid: its index, whether its first card takes `autofocus`, and where the row says all its cards are made. */
interface Place extends RecycleSlot {
  autofocus?: boolean;
  setWhole?: (whole: boolean) => void;
}

/** The time between two cards made out of view, about a frame, and before the first one (ms). */
const FILL = 16;
const FILL_AFTER = 200;
/** While keys keep coming, a card's place is filled only this many times the last card's own time after it, so the keys keep most of the thread. */
const FILL_SHARE = 4;
/** A row of cards that takes longer than this to make (ms, two frames) is slow: made whole in a key's turn, it costs the next key. */
const SLOW_ROW = 33;
/** What a card takes to make here (ms), the last ones counting the most. */
let cardCost = 0;

/** A card's place in a row: its artwork's fill. Arrows skip it. */
function CardFill(props: { variant?: CardVariant; width?: number; color?: Color; hidden: boolean }) {
  const theme = useTheme();
  const size = () => cardSize(props.variant, props.width);
  return <Box width={size().width} height={size().height} radius={cardRadius(theme)} color={props.color ?? skeletonColor(theme)} alpha={props.hidden ? 0 : 1} {...({ skipFocus: true } as object)} />;
}

/** A card made, and how long it took kept in mind. */
function timed(make: () => Element): Element {
  const from = performance.now();
  const card = make();
  const took = performance.now() - from;
  cardCost = cardCost ? cardCost * 0.7 + took * 0.3 : took;
  return card;
}

/**
 * Cards in rows of `columns`. The arrows move in two dimensions: Up and Down keep the column (or
 * the last card of a shorter row), and the grid scrolls to keep the focused row in view. A long grid
 * makes only the rows near the view and the focus; the others keep their height, so the scroller and
 * its bar measure the whole grid, and focus given to a far card makes its row and brings it into view.
 * A row that leaves the view is used again, with its cards, for the next one that comes into it, so a
 * held key makes no card (with `renderItem` each row is made anew). Where making a row is slow (an old
 * TV), a row a key needs before one can be used again comes with the card the focus lands on and the
 * places of the others, filled a card at a time between the keys.
 */
export function CardGrid<T extends CardItem = CardItem>(props: CardGridProps<T>) {
  const theme = useTheme();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`) when it has a height and so
  // scrolls by itself; without one, the page around it scrolls it.
  const fallbackBar = useScrollBar();
  const bar = () => props.scrollBar ?? (props.height !== undefined ? fallbackBar() : undefined);
  const rest = omit(props, "title", "items", "columns", "variant", "cardWidth", "showText", "artworkColor", "artworkLoading", "titleMarquee", "rowGap", "onSelect", "onFocusItem", "renderItem", "fallback", "height", "x", "y", "scrollBar", "ref", "flat", "focusMask", "endPadding");
  // With a focus mask (not flat), it draws the rows' list (with `fixedFocus` unless the grid has its own) and the cards draw no ring.
  const mask = untrack(() => (props.flat ? undefined : props.focusMask));
  const gap = () => gridGap(theme);
  const least = () => props.cardWidth ?? cardSize(props.variant).width;
  // Memos: every card of every row reads these on each step of a held key, through the merged props.
  const columns = createMemo(() => gridColumns(theme, props));
  const cardWidth = createMemo(() => gridCardWidth(theme, props));
  // The column the focus is in, so moving to another row lands in the same column.
  const [column, setColumn] = createSignal(0);
  const rowHeight = createMemo(() => cardHeight(theme, props.variant, cardWidth(), props.showText));
  // The rows, for a scroll bar to follow.
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const ref = (node: HostNode) => {
    setList(node);
    if (typeof props.ref === "function") (props.ref as (node: HostNode) => void)(node);
  };
  const top = () => gridTop(theme, props.title);
  const title = () => (
    <Show when={props.title}>
      <Text {...textOf(theme, "md", undefined, "heading")}>{props.title}</Text>
    </Show>
  );
  const rowGap = () => props.rowGap ?? theme.spacing.lg;
  // Rows and cards are kept by place, not by item: new items (a next page appended, a list
  // refreshed) fill the rows and cards already made, so the focused card keeps its node and the focus.
  const rowCount = () => Math.ceil(props.items.length / columns());
  const rowItems = (r: number) => props.items.slice(r * columns(), (r + 1) * columns());
  // `renderItem` reads its item once, so its rows are made anew; the default cards' rows are reused.
  const custom = untrack(() => !!props.renderItem);
  // Each row's list, and where the focus is, to give the focus back when its card goes while focused
  // (fewer items, or `renderItem` drawing a new item in its place): the row's list at that place (or
  // the last row), which lands on the card in the focus's column, so the next arrow works.
  const rowLists = new Map<HostNode, () => number>();
  const focusNode = useFocus();
  const activeNode = useActiveNode();
  let focusedRow = -1;
  let gone = false;
  onCleanup(() => (gone = true));
  const restore = () =>
    microtask(() => {
      const count = untrack(rowCount);
      if (gone || count === 0) return;
      const r = Math.min(focusedRow, count - 1);
      const list = [...rowLists].find(([, row]) => untrack(row) === r && rowWindow.near(r))?.[0];
      if (list) focusNode(list);
      // A row not made: make it, and it takes the focus.
      else rowWindow.enter(r);
    });
  // Flat, the first row's box holds the title above its cards, and each later one `rowGap` above them.
  const slotHeight = (r: number) => (untrack(() => props.flat) ? (r === 0 ? top() : rowGap()) : 0) + rowHeight();
  // The rows near the view, the focused row and the rows next to it are made; the others are empty
  // boxes of their height, so the grid is as long as all its rows.
  const rowWindow = useRowWindow({ count: rowCount, sizeOf: slotHeight, buffer: () => rowHeight() + rowGap(), reused: !custom });
  // `autofocus` focuses the first row when the grid is made, not when the row is made again later.
  let autofocused = false;
  // Fills the rows made out of view, a card a frame while the focus rests, so no key or frame waits for
  // a whole row; the places of a row that shows (`shown`) are filled while the focus moves too, more slowly.
  // Each `step` adds a card, and returns false once its row needs no more.
  const filling: { step: () => boolean; shown: () => boolean }[] = [];
  let filler: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(filler));
  const fill = (step: () => boolean, shown: () => boolean) => {
    filling.push({ step, shown });
    const next = (wait: number) => {
      filler = setTimeout(() => {
        filler = undefined;
        const rests = untrack(rowWindow.resting);
        for (;;) {
          const i = filling.findIndex((f) => rests || f.shown());
          if (i < 0 || filling[i]!.step()) break;
          filling.splice(i, 1);
        }
        if (filling.length) next(rests ? FILL : Math.max(FILL, FILL_SHARE * cardCost));
      }, wait);
    };
    if (filler === undefined) next(FILL_AFTER);
  };
  // `place` gives the row's place: a reused row changes it, and its cards take the new row's items.
  const rowOf = (place: Accessor<Place>, enters?: boolean) => {
    const at = () => place().index();
    const autofocus = untrack(place).autofocus;
    const take = (autofocus && !autofocused) || enters || rowWindow.takesFocus(untrack(at));
    if (autofocus) autofocused = true;
    const row = createMemo(() => rowItems(at()));
    let rowList: HostNode | undefined;
    const rowRef = (node: HostNode) => rowLists.set((rowList = node), at);
    onCleanup(() => rowList && rowLists.delete(rowList));
    const focusRow = (c: number) => {
      setColumn(c);
      rowWindow.focus((focusedRow = untrack(at)));
    };
    // The cards made: the row's, or more once it was reused for a shorter one (the last row), whose
    // cards past its end stay made, hidden, for the next full row. A row that loses items where it is drops them.
    // A row out of view is filled a card a frame (`fill`), and at once when it comes to show. Where that
    // is slow and a key brought it, it shows every card's place at once instead (`places`), with the card
    // in the focus's column there, and the others follow between the keys.
    const slow = () => cardCost * columns() > SLOW_ROW && rowWindow.moving();
    const gradual = !custom && rowWindow.windowed && !take && untrack(() => !rowWindow.shows(at()) || slow());
    const [filled, setFilled] = createSignal(0);
    const full = () => filled() >= columns();
    const places = createMemo<boolean>((was) => was || (gradual && !full() && rowWindow.shows(at()) && slow()));
    const whole = createMemo<boolean>((was) => was || rowWindow.shows(at()) || full());
    if (gradual) fill(() => untrack(() => !full() && (places() || !whole())) && (setFilled((n) => n + 1), true), () => untrack(places));
    // The place an arrow along the row goes to: its card is made for it.
    const [next, setNext] = createSignal(-1);
    // Until it is whole, focus given to the row goes to its stand-in, which makes it whole and hands it on.
    createRenderEffect(
      () => [place(), whole()] as const,
      ([p, all]) => {
        p.setWhole?.(all);
        if (all && rowList && rowWindow.takesFocus(untrack(at))) microtask(() => !gone && rowList && focusNode(rowList));
      },
    );
    const cells = createMemo<{ r: number; length: number; made: number }>((was) => {
      const [r, all] = [at(), row().length];
      const length = whole() ? all : Math.min(all, filled());
      return { r, length, made: !was || (was.r === r && length < was.length) ? length : Math.min(columns(), Math.max(was.made, length)) };
    });
    const cell = (c: number) => {
      const item = createMemo<T>((was) => row()[c] ?? was!);
      // A memo: a page appended must not set every card's style again.
      const spare = createMemo(() => c >= row().length);
      const index = () => at() * columns() + c;
      let focused = false;
      onCleanup(() => focused && restore());
      const card = () => (
        <Card
          item={item()}
          variant={props.variant}
          width={cardWidth()}
          alpha={spare() ? 0 : 1}
          disabled={spare()}
          ring={!mask}
          showText={props.showText}
          artworkColor={props.artworkColor}
          artworkLoading={props.artworkLoading}
          titleMarquee={props.titleMarquee}
          // None without `onSelect`: a card that opens nothing keeps its title plain under the mouse.
          onPress={props.onSelect ? () => props.onSelect?.(item(), index()) : undefined}
          onKeyDown={
            gradual
              ? ({ key }) => {
                  const to = key === "ArrowLeft" ? c - 1 : key === "ArrowRight" ? c + 1 : -1;
                  if (to >= 0) flush(() => setNext(to));
                  return false;
                }
              : undefined
          }
          onFocusChange={(on) => {
            focused = on;
            if (!on) return;
            focusRow(c);
            props.onFocusItem?.(item(), index());
          }}
        />
      );
      if (!gradual) return timed(card);
      const there = createMemo<boolean>((was) => was || c < filled() || (whole() && !places()) || c === next() || (c === column() && rowWindow.shows(at())));
      return (
        <Show when={there()} fallback={<CardFill variant={props.variant} width={cardWidth()} color={props.artworkColor} hidden={spare()} />}>
          {timed(card)}
        </Show>
      );
    };
    return (
      <List ref={rowRef} orientation="horizontal" autofocus={take} height={rowHeight()} gap={gap()} selected={Math.min(column(), row().length - 1)} enter="place" onSelectedChange={focusRow}>
        {custom ? (
          <For each={row()} keyed={false}>
            {(item, c) => (
              // A new item in this place is drawn anew: `renderItem` reads its item once.
              <Show when={item()} keyed>
                {(it) => {
                  // A card of its own tells nothing of its focus: it held it when the adapter had a
                  // focused node as it went and none once it is gone (an adapter drops it in a
                  // microtask after the node's cleanup: read it after that).
                  onCleanup(
                    () =>
                      activeNode() &&
                      microtask(() =>
                        microtask(() => {
                          if (activeNode()) return;
                          focusedRow = untrack(at);
                          restore();
                        }),
                      ),
                  );
                  return untrack(() => props.renderItem!(it, at() * columns() + c));
                }}
              </Show>
            )}
          </For>
        ) : (
          <Repeat count={cells().made}>{cell}</Repeat>
        )}
      </List>
    );
  };
  // A row that is not made: a stand-in in the row's place that takes focus given to the row (focus
  // given back to a far row lands on it), makes the row, and hands the focus to it. Draws nothing.
  const standIn = (r: number, made?: () => boolean) => <Focusable width={0} height={0} alpha={0} disabled={made?.()} onFocusChange={(focused) => focused && rowWindow.enter(r)} />;
  // A grid of default cards reuses its rows: one that leaves the window stays made until a row coming
  // into it needs one, then takes that row's place and items (a held key moves rows, it makes none).
  // At rest it holds the rows a held key needs at most: those that show, those at the last places the
  // scroll was sent to, with two keys between two of them on a slow TV, and the next one.
  const recycler = rowWindow.windowed && !custom ? useRecycler<Place>(rowWindow, rowOf, () => rowWindow.showing() + 2 * SCROLL_LAG + 1) : undefined;
  // Row `r` in its box: made when near the view or the focus, else its stand-in.
  const rowIn = (r: number, autofocus?: boolean) => {
    if (!rowWindow.windowed) return rowOf(() => ({ index: () => r, autofocus }));
    if (!recycler)
      return (
        <Show when={rowWindow.near(r)} fallback={standIn(r)}>
          {rowOf(() => ({ index: () => r, autofocus }))}
        </Show>
      );
    const [whole, setWhole] = createSignal(false, { ownedWrite: true });
    const made = recycler.slot({ index: () => r, autofocus, setWhole });
    // The stand-in stays, disabled while the row is there.
    return (
      <>
        {standIn(r, () => made.made() && whole())}
        {made.node()}
      </>
    );
  };
  // A clipping grid keeps room outside its width and height for the focus ring (and a focus scale),
  // so a focused card at an edge is never cut. Inside a box of the grid's own place and size (which a
  // flex parent can lay out), the clip box reaches `room` past it on every side and holds the title
  // and the list `room` in; the list keeps `room` free after its last row, so the end it scrolls to
  // leaves the ring room too. The clip box stays the list's parent: the renderer stops a list's
  // scroll at its clipping parent's edge.
  const room = Math.max(theme.focus.ringWidth, ringReach(theme)) + theme.spacing.xs;
  const rowsOf = (at?: { x: number; y: number; end: number }, fixed?: Parameters<FocusMaskSlot["list"]>[0]) => (
    <List scroll="auto" gap={rowGap()} x={at?.x} y={at?.y} padding={at ? [0, 0, at.end, 0] : undefined} {...fixed} {...rest} ref={ref} orientation="vertical">
      <Repeat count={rowCount()}>
        {(r) => {
          if (!rowWindow.windowed) return rowOf(() => ({ index: () => r }));
          const place = rowWindow.place(r);
          return (
            <Box ref={place} height={rowHeight()}>
              {rowIn(r)}
            </Box>
          );
        }}
      </Repeat>
    </List>
  );
  // The mask rings the focused card (its width, the theme's `radius.md` corners: the artwork's) over its
  // artwork's height, without the title under it; a `renderItem` grid's mask takes the focused node's size.
  // In a clip box, the List's parent is a clipping frame as large as it: a List stops its scroll at its
  // clipping parent's edge. Without one, the frame is as large as every row, so the page around the grid
  // measures it whole.
  const maskSlot = (at?: { x: number; y: number; end: number }): FocusMaskSlot => ({
    list: (fixed) => rowsOf(at, fixed),
    x: at?.x,
    y: at?.y,
    frame: {
      get width() {
        return at ? clipWidth() : props.width;
      },
      get height() {
        return at ? clipHeight() : rowCount() * (rowHeight() + rowGap()) - rowGap();
      },
      clip: !!at,
    },
    get height() {
      return props.renderItem ? undefined : cardSize(props.variant, cardWidth() ?? least()).height;
    },
  });
  const rowsList = (at?: { x: number; y: number; end: number }) => (
    <Show
      when={props.items.length > 0}
      fallback={
        at ? (
          <Box x={at.x} y={at.y}>
            {props.fallback}
          </Box>
        ) : (
          props.fallback
        )
      }
    >
      {mask ? mask(maskSlot(at)) : rowsOf(at)}
    </Show>
  );
  const clipWidth = () => (props.width === undefined ? undefined : props.width + 2 * room);
  const clipHeight = () => props.height! - top() + 2 * room;
  // Its place is read where it is drawn: one from the theme (`x={theme.spacing.xl}`) then moves it and makes nothing again.
  const grid = (own: boolean) => (
    <Show
      when={props.height !== undefined}
      fallback={
        <Box direction="column" gap={theme.spacing.sm} x={own ? props.x : 0} y={own ? props.y : 0} width={props.width}>
          {title()}
          {rowsList()}
        </Box>
      }
    >
      <Box x={own ? props.x : 0} y={own ? props.y : 0} width={props.width} height={props.height}>
        {/* The title stays above the clip box, so the rows scrolled up go under it, not over it. */}
        {title()}
        <Box x={-room} y={top() - room} width={clipWidth()} height={clipHeight()} clip>
          {rowsList({ x: room, y: room, end: room + (props.endPadding ?? 0) })}
        </Box>
      </Box>
    </Show>
  );
  // Flat: the rows go into the parent page list, the first one under the title.
  if (untrack(() => props.flat))
    return (
      <Show when={props.items.length > 0} fallback={props.fallback}>
        <Repeat count={rowCount()}>
          {(r) => {
            const first = r === 0;
            const place = rowWindow.place(r);
            return (
              <Box
                ref={place}
                direction="column"
                x={props.x}
                height={rowWindow.windowed ? slotHeight(r) : undefined}
                padding={first ? undefined : [rowGap(), 0, 0, 0]}
              >
                {/* As tall as the title and the space under it: a gap would move a row off its stand-in. */}
                {first ? <Box height={top()}>{title()}</Box> : undefined}
                {rowIn(r, first && props.autofocus)}
              </Box>
            );
          }}
        </Repeat>
      </Show>
    );
  // With a scroll bar, a box holds the grid and the bar, which sits over the grid's right edge.
  return (
    <Show when={bar()} fallback={grid(true)}>
      {(feature) => (
        <Box x={props.x} y={props.y} width={props.width} height={props.height}>
          {grid(false)}
          {feature()({
            target: list,
            orientation: "vertical",
            x: 0,
            get y() {
              return top();
            },
            get width() {
              return props.width;
            },
            get height() {
              return props.height === undefined ? undefined : props.height - top();
            },
          })}
        </Box>
      )}
    </Show>
  );
}
