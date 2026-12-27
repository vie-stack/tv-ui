---
title: CardGrid
description: Cards in rows, with two-dimensional navigation.
group: Block
order: 44
---

`CardGrid` lays cards out in rows of `columns` for a category or browse screen, or search results. The arrows move in two dimensions: Up and Down keep the column (or land on the last card of a shorter row), and the grid scrolls to keep the focused row in view.

## Import

```tsx
import { CardGrid } from "@tv-ui/block/grid";
```

## Usage

<tv-preview name="block/grid/usage"></tv-preview>

```tsx
<CardGrid
  autofocus
  title="Dramas"
  items={dramas}
  columns={6}
  cardWidth={200}
  height={840}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

With `fallback`, an empty grid shows something else:

```tsx
<CardGrid items={results} fallback={<EmptyState title="Nothing here yet" />} />;
```

### A grid page that scrolls as one

On a screen that is a top bar and a grid (all the movies, all the series), put the grid's rows straight into the screen's vertical `List` with `flat`. The whole screen then scrolls row by row as one page: the bar and the heading scroll away with the grid, and the page's scroll bar, the wheel and the keys move that one list, with no scroller inside it.

```tsx
<List orientation="vertical" gap={16} scroll="edge">
  <TopNav items={sections} />
  <CardGrid
    flat
    x={64}
    autofocus
    title="All movies"
    items={movies}
    columns={7}
    rowGap={24}
  />
</List>;
```

### Equal margins

Give the grid the width between the screen's insets, and its columns fill it: the cards grow a little, keeping their shape, so the space left of the first column is the space right of the last, at any stage size. `cardWidth` is then the least width, and without `columns` the grid fits as many of those as it can. On a 1920 stage with the 64 inset on each side, `width={1792} cardWidth={220}` gives seven posters about 235 wide, 64 from each edge. With `columns` too, that many cards always fill the width: they shrink below `cardWidth` rather than run past it, so choose fewer columns on a narrow screen.

```tsx
<CardGrid
  flat
  x={64}
  width={stage.width - 128}
  cardWidth={220}
  title="All movies"
  items={movies}
/>;
```

### Fixed focus

By default the ring moves with the focus and the rows scroll to keep the focused row in view. With `fixedFocus` and a focus mask, the ring stays on one row of the screen and the rows move under it. Without a `height`, in a page that scrolls the grid, it does the same: it stays where it is on the screen while the page scrolls the rows, and moves only where the focused card's place on the screen changes (near the page's start and end). The grid's clip box cuts the rows only: the mask is drawn above it, so the ring of a card at the clip's edge shows whole:

<tv-preview name="block/grid/focusMaskGrid"></tv-preview>

```tsx
import { focusMask } from "@tv-ui/component/list/focus-mask";

<CardGrid
  title="Action"
  items={movies}
  columns={6}
  width={1600}
  height={840}
  fixedFocus
  focusMask={focusMask()}
/>;
```

- **Left and Right** slide the ring from column to column over the theme's `motion`; the rows stay.
- **Up and Down**, past the ring's row, scroll the rows by one, and the ring holds still: no slide, no flicker. Near the first and last rows, where the grid cannot scroll further, and **as the focus enters the grid**, the ring slides to the card.
- **Back** shows the grid with its rows where they were and the ring on the card at once.
- The wheel, a drag and the scroll bar scroll the rows under the focus, and the ring stays on its card; the next key brings the card back to the ring's row.
- The ring hugs the artwork, not the title under it: drawn around it with no gap, its corners concentric with the card's. It hides while the pointer is in use. Nothing scales.
- **Holding any arrow** never shows an empty place: every row the scroll passed stays made until the focus settles.

With `scrollPastEnd`, the rows scroll past the last row instead of stopping at it, so the ring holds its row down to the last one; it needs the adapter's `scrollPastEnd` extension (see [Every card at the start](/blocks/rail#every-card-at-the-start)).

A grid without a `height` does not scroll by itself: the page around it does, and the ring slides from row to row. `fixedFocus` alone keeps the focus at its row with each card's own ring. Not with `flat`. Both need the adapter's `fixedFocus` extension (`@tv-ui/adapter-solidtv/fixed-focus`, `@tv-ui/adapter-viestack/fixed-focus`); without it the grid scrolls as before.

### Rows made near the view

A long grid makes only the rows near the view: those that show, a row's height above and below them, and the rows next to the focused one, so an arrow always lands on a row that exists. Every other row is an empty box of the row's height, so the page is as long as the whole grid: the scroll bar's thumb is sized for every row, and the keys, the wheel, a drag and a swipe stop with the same space after the last row. 

The grid reuses its rows. A row that leaves the view stays made where it was, with its cards, until a row coming into view needs one; then the row farthest from the view takes the new row's items and moves to its place. A held key moves rows and gives their cards new items; it makes no card, so a slow TV keeps up with the keys. Once the focus rests, the grid makes the few more rows a held key needs (seven or eight rows in all where three show), one card a frame, so no key waits for a whole row. A short last row hides the cards it does not use. A reused card shows its new title at once and the skeleton color until its new picture is in, never the old one. With `renderItem`, which reads its item once, rows are made anew.

On a slow TV, a key can need a row before there is one to reuse, and making a row of cards at once would cost the next key. Where a row takes longer than two frames to make, the grid shows the place of every card in the skeleton color and makes only the card the focus lands on; the others follow one by one between the keys, and Left or Right makes the card it goes to first. A faster machine makes the row whole.

- **On a TV**, the remote's scroll makes the rows that show at once, and the rows out of view (the buffer, the focused row's neighbours) once its scroll has ended, so the frames of the scroll stay free. Nothing runs per frame.
- **A held key** sends the scroll on before it gets where it was going; the row never trails it by more than two rows (`SCROLL_LAG`), so the rows shown at the last three places it was sent to stay made and no empty row shows. Where the rows show is read again only when the grid or the page around it moved or was laid out, with a few `view` reads (a binary search over the rows).
- **With a mouse, a drag or a swipe**, the buffer is made at once as the list moves, so a fast glide never shows an empty row. An arrow from a focused card the pointer scrolled far away goes to the row next to it, which is kept made, and scrolls it into view.
- **Focus given to a row that is not made** (going back to a screen that remembered a far card) lands on the row's stand-in, which makes the row and hands the focus to it; the page then scrolls the row into view.

There is no prop to set, and a short grid that fits makes all its rows. It needs the adapter's `view` and `onScroll` ([Host components](/base/host)): under `@tv-ui/adapter-solidtv`, add the `reveal` extension (`createRendererWith([reveal])`, from `@tv-ui/adapter-solidtv/reveal`), which also brings focus given back to a far card into view; `scroll` applies it too. Under an adapter without them, the grid makes every row.

## Props

`CardGrid` takes the [List](/components/list) props except `children`, `orientation`, `selected` and `onSelectedChange` (`autofocus`, `scroll`, `width`, `height`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly T[]` (`T extends CardItem`) | required | The cards, row by row. |
| `title` | `string` | | Heading above the grid. In the theme's heading weight (`typography.weight.heading`). |
| `columns` | `number` | as many as fit in `width`; else `6` (poster), `4` (landscape) | Cards per row. With a `width`, as many cards of `cardWidth` as fit with the theme's `spacing.md` between them. |
| `variant` | `"poster" \| "landscape" \| "square"` | `"poster"` | Card shape. |
| `cardWidth` | `number` | the variant's | Artwork width. With a `width`, the least that chooses how many columns fit; the cards then fill the width exactly, keeping their shape, narrower than this when `columns` asks for more than fit (see [Equal margins](#equal-margins)). |
| `showText` | `boolean` | the variant's | Titles under the cards. |
| `artworkColor` | `Color` | `skeletonColor(theme)` | Each card's artwork fill while its image loads (see [Card](/blocks/card#loading)). |
| `artworkLoading` | `ArtworkLoading` | none | Drawn over each card's artwork while its image loads: `artworkShimmer()` from `@tv-ui/block/card/shimmer`. |
| `titleMarquee` | `TitleMarquee` | none | Moves a card title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`, see [Card](/blocks/card#title-marquee). |
| `rowGap` | `number` | `spacing.lg` | Space between rows. |
| `onSelect` | `(item: T, index: number) => void` | | Enter on a card. |
| `onFocusItem` | `(item: T, index: number) => void` | | A card received focus. |
| `renderItem` | `(item: T, index: number) => Element` | | Draws each item instead of a `Card`. Called once per place and item: a new item in a place is drawn anew. |
| `fallback` | `Element` | | Shown instead of the grid when `items` is empty. |
| `height` | `number` | | Height of the grid, heading included; rows scroll inside it. The grid clips them with room to spare outside its `width` and `height` (the theme's `focus.ringWidth` plus `spacing.xs` on every side), so a focused card at an edge keeps its whole ring. |
| `endPadding` | `number` | `0` | With a `height`: the space kept under the last row scrolled to the end, on top of the ring's room. A grid that reaches the stage's bottom edge gives the screen's inset, so its last row rests that far above the edge, as a page's last row does. |
| `flat` | `boolean` | `false` | Puts the heading and the rows straight into the parent vertical `List`, so the screen scrolls as one page (see above). `x` places every row, `rowGap` adds space above each row after the first, on top of the parent's gap, and `autofocus` focuses the first card. `height`, `scrollBar` and the list props are not used. Read once. |
| `focusMask` | `FocusMaskFeature` | | Draws the focus once for the whole grid at a fixed row: `focusMask()` from [`@tv-ui/component/list/focus-mask`](/components/list). The rows keep the focus at their `fixedFocus` place (the first row unless `fixedFocus` says another), and the cards draw no ring of their own. See [Fixed focus](#fixed-focus). Not with `flat`. Read once. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar, with a `height` | A scroll bar over the grid's right edge, under the heading; give the grid a `width` and a `height`, for the pointer: `scrollBar()` from [`@tv-ui/component/scroll-bar`](/components/scroll-bar). Without it, a grid with a `height` (which scrolls by itself) draws the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar); a grid without one scrolls with the page around it. |

## Focus and remote keys

- **Left / Right** move within a row.
- **Up / Down** move between rows and keep the column; a shorter last row takes its last card.
- **Enter** calls `onSelect`.
- The rows scroll to keep the focused one in view. With `flat`, the screen's list scrolls instead.
- Focus given to a far card (focus memory, `useFocus`) brings its row into view, made if it was not; Up and Down go on from it.
- **New items keep the focus.** Rows and cards are kept by place, not by item: when `items` changes (a next page appended for infinite scroll, a list fetched again, items put in front), the cards already made show the items now in their places, so the focused card keeps its node and the focus, and the next arrow goes on into the new cards. If the focused card goes (fewer items), the focus moves to the card in the same column of its row, or of the last row. With `renderItem`, a place whose item changes is drawn anew; if it held the focus, the focus goes back to its row. This needs the adapter's `activeNode()` ([Adapters](/docs/adapters)): under `@tv-ui/adapter-solidtv`, the `focusScope` extension (`@tv-ui/adapter-solidtv/focus-scope`).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a card shows its hover look and a click focuses it (and moves the remembered column with it) and calls `onSelect`. The vertical wheel moves a row up or down, which scrolls the grid. With a `scrollBar` (or the app's default bar), the wheel and the trackpad scroll the rows by pixels instead, the bar's thumb drags them, and a drag or a swipe moves them with the adapter's `dragScroll` and `touch`. A `flat` grid scrolls with its page. A click or a tap on a card's title or subtitle opens it as one on its picture does, and the mouse over a card turns its title the theme's link color (`linkHoverColor`; see [Card](/blocks/card#the-title-opens-the-card)); a drag or a swipe that starts on it opens nothing.

## Accessibility

Each card announces its own label ([Card](/blocks/card#accessibility)).

## Theme tokens

`typography.md` (heading), `spacing.sm`, `spacing.lg` (row gap), `spacing.md` (card gap), and the [Card](/blocks/card#theme-tokens) tokens.
