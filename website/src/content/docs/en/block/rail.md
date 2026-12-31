---
title: ContentRail
description: A titled horizontal row of cards that scrolls with the focus.
group: Block
order: 41
---

`ContentRail` is the row of posters or thumbnails under a heading that makes up most OTT home screens: "Trending now", "New episodes", "Because you watched…". Left and Right move between cards and the row scrolls to keep the focused card in view; rails stacked in a vertical `List` move with Up and Down.

## Import

```tsx
import { ContentRail } from "@tv-ui/block/rail";
```

## Usage

<tv-preview name="block/rail/usage"></tv-preview>

```tsx
<List orientation="vertical" autofocus gap={40}>
  <ContentRail
    title="Trending now"
    items={trending}
    onSelect={(item) => navigate(`/title/${item.id}`)}
  />
  <ContentRail
    title="New episodes"
    variant="landscape"
    cardWidth={320}
    items={episodes}
  />
</List>;
```

Use `onFocusItem` to follow the focus, for example to show the focused title in a [HeroBanner](/blocks/hero) above the rails:

```tsx
<ContentRail items={items} onFocusItem={(item) => setFeatured(item)} />;
```

## Props

`ContentRail` takes the [List](/components/list) props except `children`, `orientation` and `height` (`autofocus`, `selected`, `wrap`, `scroll`, `gap`, `onSelectedChange`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly T[]` (`T extends CardItem`) | required | The cards. |
| `title` | `string` | | Heading above the row. In the theme's heading weight (`typography.weight.heading`). |
| `variant` | `"poster" \| "landscape" \| "square"` | `"poster"` | Card shape. |
| `cardWidth` | `number` | the variant's | Artwork width of each card. |
| `showText` | `boolean` | the variant's | Titles under the cards. |
| `artworkColor` | `Color` | `skeletonColor(theme)` | Each card's artwork fill while its image loads (see [Card](/blocks/card#loading)). |
| `artworkLoading` | `ArtworkLoading` | none | Drawn over each card's artwork while its image loads: `artworkShimmer()` from `@tv-ui/block/card/shimmer`. |
| `titleMarquee` | `TitleMarquee` | none | Moves a card title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`, see [Card](/blocks/card#title-marquee). |
| `onSelect` | `(item: T, index: number) => void` | | Enter on a card. |
| `onFocusItem` | `(item: T, index: number) => void` | | A card received focus. |
| `renderItem` | `(item: T, index: Accessor<number>) => Element` | | Draws each item instead of a `Card`; set `height` with it. Called once per `id`: an item that comes back with the same `id` keeps what it drew. With it, every item is made, unless it draws them through [`useItemWindow`](/blocks/item-window) (see [Long rails](#long-rails)). Read once. |
| `height` | `number` | the card's height | Height of the row of cards. |
| `width` | `number` | | Width of the block. The row itself has no width: it scrolls against the screen's edge, or a clipping parent's. |
| `focusMask` | `FocusMaskFeature` | | Draws the focus once for the whole row at a fixed place: `focusMask()` from [`@tv-ui/component/list/focus-mask`](/components/list). The row keeps the focus at its `fixedFocus` place (the first unless `fixedFocus` says another) and the cards draw no ring of their own. See [Fixed focus](#fixed-focus). Read once. |
| `scrollPastEnd` | `boolean` | | With `fixedFocus`: the row scrolls past its last card, so every card, the last ones too, comes to the focus's place, and the ring never moves along the row. See [Every card at the start](#every-card-at-the-start). Read once. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | Pixel scrolling for the pointer, from [`@tv-ui/component/scroll-bar`](/components/scroll-bar): `scrollBar()` takes the wheel and draws no bar; `scrollBar({ horizontal: true })` also draws one under the cards, as wide as `width`. Without it, the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar); without that, none. |

## Variants

`variant="poster"` (2:3 artwork, title on the placeholder), `variant="landscape"` (16:9 artwork, title and subtitle below) and `variant="square"` (1:1 artwork, text as a poster's: a row of logos or channels); see [Card](/blocks/card).

## Focus and remote keys

- **Left / Right** move between cards; disabled cards are skipped. With `wrap`, the ends wrap around.
- **Up / Down** leave the rail for the next one when the rails sit in a vertical `List`. Each rail remembers its own selected card.
- **Enter** calls `onSelect` with the focused card.
- **New items keep the focus.** The rail keeps one card per item `id`: when `items` changes (a next page appended, the list fetched again as new objects, items put in front), the cards whose `id` is still there stay, so the focused card keeps the focus.
- The row scrolls (`scroll="auto"`) to keep the focused card in view. At its end, the last card keeps as much space before the screen's right edge as the rail keeps at its left: a rail at `x={64}` ends 64 pixels before the edge, by keys, the wheel, a drag or the bar alike (see [List](/base/list)).

## Fixed focus

By default the ring moves along the row with the focus, and the row scrolls to keep the focused card at its start. With `fixedFocus` and a focus mask, the ring stays at one place and the cards move under it:

<tv-preview name="block/rail/focusMaskRail"></tv-preview>

```tsx
import { focusMask } from "@tv-ui/component/list/focus-mask";

<ContentRail
  title="Trending now"
  items={trending}
  fixedFocus={1}
  focusMask={focusMask()}
/>;
```

- **Past its place** (the second card here), Right and Left move the cards by one, and the ring holds still: no slide, no flicker.
- **Near the ends**, where the row cannot scroll further, and **as the focus enters the rail**, the ring slides to the card over the theme's `motion`.
- **Back** shows the rail with the card at its place and the ring on it at once.
- The wheel and a drag scroll the cards under the focus; the next key brings the focused card back to its place.
- The ring hugs the artwork: drawn around it with no gap, its corners concentric with the card's. It hides while the pointer is in use. Nothing scales.
- **Holding Left or Right** never shows an empty place at either edge, and the row keeps up with the ring: its scroll trails a held key by two cards at most, however slow the TV's frames, so when the key is let go the ring is back on a card within one scroll.
- **A next page appended** while the focus sits at the row's end leaves the row, the card and the ring where they are; the next key brings the next card to the place.

`fixedFocus` alone keeps the focus at its place with each card's own ring. Both need the adapter's `fixedFocus` extension (`@tv-ui/adapter-solidtv/fixed-focus`, `@tv-ui/adapter-viestack/fixed-focus`); without it the rail scrolls as before.

### Every card at the start

Near its end a row with `fixedFocus` cannot scroll further, so the focus and its ring slide on to the last cards. Add `scrollPastEnd` and the row scrolls past its last card instead: the focused card is always at the place, the last ones too, with empty space after the last card. In the live example, go to the end of each row: the top row stops at its end and the ring slides; the bottom row keeps its ring at the start.

<tv-preview name="block/rail/scrollPastEndRail"></tv-preview>

```tsx
import { scrollPastEnd } from "@tv-ui/adapter-solidtv/scroll-past-end";
import { focusMask } from "@tv-ui/component/list/focus-mask";

const { render } = createRendererWith([scrollPastEnd]);

<ContentRail
  title="Trending now"
  items={trending}
  fixedFocus
  scrollPastEnd
  focusMask={focusMask()}
/>;
```

- **Every arrow** moves the cards by one, to the last card; the ring holds still from the first card to the last.
- **Entering the rail** and **Back** land the focused card at the start, the last card included.
- **The wheel, a trackpad, a drag, a swipe's glide and the scroll bar** stop at the row's own end, the last card as far before it as the first card starts after the row's start (its inset or padding on both sides): only the keys take the row past it.
- **Holding Left or Right** to the end and back never shows an empty place where a card should be.
- Without a focus mask, each card's own ring stays at the start the same way.

It needs the adapter's `scrollPastEnd` extension (`@tv-ui/adapter-solidtv/scroll-past-end`, `@tv-ui/adapter-viestack/scroll-past-end`), which applies `fixedFocus` too; an app with fixed focus alone carries none of its code. Without it, the rail stops at its end as before.

## Long rails

A long rail (a row that grows to a hundred cards as pages load) makes only the cards near the view: those that show, two cards' width before and after them, and the cards next to the focused one, so Left and Right always land on a card that exists. Every other card is an empty box of the card's width, so the row is as long as all its cards: the scroll bar's thumb is sized for every card, and the keys, the wheel, a drag and a swipe stop with the same space after the last one.

The rail reuses its cards. A card that leaves the view stays made where it was until a card coming into view needs one; then the card farthest from the view takes the new card's item and moves to its place. A held key moves and rebinds a card or two, it never makes or drops one, so a slow TV keeps its frames for the scroll. The rail holds no more cards than its view ever needed at once (about a screen's width and a few more).

- **On a TV**, the remote's scroll brings the cards that show at once, and the ones out of view once its scroll has ended, so the frames of the scroll stay free. Nothing runs per frame.
- **A held key** sends the scroll on before it gets where it was going. The row never trails it by more than two cards (each new scroll starts no further back, `SCROLL_LAG` in `@tv-ui/core`), so it shows somewhere between the last three places it was sent to: the cards that show at them are there, and no empty place shows at either edge. When the key is let go, the row is where the focus is within one scroll.
- **Where the cards show** is read again only when the row itself moved or was laid out: a page scrolling up and down past a dozen rails costs each of them two `view` reads, and the row that moved a few (the cards follow one another, so a binary search finds the ones in view).
- **A next page appended** while a card holds the focus adds empty boxes after the last card: the focused card, the row's place and the focus stay as they were, and the new cards are made as they come near.
- **Focus given to a card that is not made** (going back to a screen that remembered a far card) lands on the card's stand-in, which makes the card and hands the focus to it, already in view.

There is no prop to set. It needs the adapter's `view` and `onScroll` ([Host components](/base/host)), which the `reveal` extension adds under both adapters (`scroll` applies it too, and `@tv-ui/app`'s starts turn it on); the same extension keeps a held key's scroll within two cards. Under an adapter without them, or with `renderItem` (whose width the rail does not know), the rail makes every card. A long rail of your own items draws them through [`useItemWindow`](/blocks/item-window).

A card a rail reuses gets its new item through its props: a picture that changes shows the skeleton color until the new one is in, never the old picture or white. Give each item a picture near the size the card draws (a 240-wide poster drawn 1:1 needs a picture about 185 to 342 wide, not 500 or more): a TV decodes and uploads every picture it shows, and a smaller one costs it less.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a card shows its hover look and a click or a tap focuses it where it shows and calls `onSelect`: the row does not move, even for a card cut at its edge, so going Back from the screen it opened finds the row and the card as they were. The arrows go on from the focused card. With `fixedFocus` the ring goes to the clicked card, and the next arrow brings the focus back to its place. The vertical wheel steps between rails as Up and Down would; the horizontal wheel (a trackpad swipe) scrolls the row as Left and Right. The rail adds no pointer code of its own. A click or a tap on a card's title or subtitle opens it as one on its picture does, and the mouse over a card turns its title the theme's link color (`linkHoverColor`; see [Card](/blocks/card#the-title-opens-the-card)); a drag or a swipe that starts on it opens nothing.

With a `scrollBar`, a sideways swipe (or Shift with the wheel) scrolls the row by pixels instead of card by card. A row draws no bar by default; with `scrollBar({ horizontal: true })`, a bar under the cards shows while the pointer is in use: drag its thumb or click its track to scroll the row. An arrow after that moves on from the focused card even when the row scrolled it away, and the card it lands on scrolls into view; **OK** on a card out of view brings it back into view first.

```tsx
import { scrollBar } from "@tv-ui/component/scroll-bar";

<ContentRail
  title="Trending now"
  width={1856}
  items={items}
  scrollBar={scrollBar({ horizontal: true })}
/>;
```

For a ranking (a top 10), use [RankRail](/blocks/rank-rail): the same rail with a large number beside each poster.

## Accessibility

The heading is drawn text; each card announces its own label ([Card](/blocks/card#accessibility)).

## Theme tokens

`typography.md` (heading), `spacing.xs` (heading gap), `spacing.md` (gap between cards, from the styled List), and the [Card](/blocks/card#theme-tokens) tokens.
