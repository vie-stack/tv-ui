---
title: List
description: A styled list with theme spacing.
group: Component
order: 24
---

The styled `List` is the base [List](/base/list) with the theme's `spacing.md` between items, so rows and columns of styled components line up with the rest of the UI. Everything else, including focus navigation and scrolling, is the base List. `VirtualList` is the base [VirtualList](/base/list) with the same themed gap.

## Import

```tsx
import { List, VirtualList } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/list/usage"></tv-preview>

```tsx
<List autofocus>
  <Button>Play</Button>
  <Button variant="secondary">Add to list</Button>
  <Button variant="ghost">Trailer</Button>
</List>;
```

A settings column with a custom gap:

<tv-preview name="component/list/settings"></tv-preview>

```tsx
<List orientation="vertical" gap={8} wrap>
  <Switch label="Autoplay" />
  <Switch label="Subtitles" />
</List>;
```

## Fixed focus and the focus mask

With `fixedFocus`, the focus stays at one place and the row scrolls under it, and a `FocusMask` draws the focus ring once for the whole row instead of on each item. In the live example, the top row is a plain List: its ring moves with the tiles. The bottom row has `fixedFocus={1}` and a `FocusMask`: past the second place the ring holds still and only the tiles move; near the row's ends, where it cannot scroll further, the ring slides.

<tv-preview name="component/list/fixedFocus"></tv-preview>

```tsx
import { FocusMask } from "@tv-ui/component/list/focus-mask";

const [place, setPlace] = createSignal<FocusPlace | null>(null);

<Box height={180}>
  <List fixedFocus={1} onFocusPlace={setPlace}>
    {tiles}
  </List>
  <FocusMask place={place()} />
</Box>;
```

- **The ring holds still** while the place of the focus does not change, so it does not slide or flicker as the row moves. It slides to a new place over the theme's `motion` only when the place changes: near the start or the end of the row, or as the focus enters it.
- **Back** puts it in place at once, with the row, with no slide.
- **It hugs the item**: the theme's focus ring (`focus.ringWidth` in `colors.ring`) is drawn around the item with no gap, its inner edge 1 pixel over the item's, and its corners follow the item's `radius` (default `radius.md`), so the curves stay concentric. A block passes its items' radius itself (a `ContentRail`'s cards); give `radius` when your items have other corners. Under a theme whose `focus.ring` is `"inner"`, the ring is drawn inside the item.
- It hides while the focus is outside the row and while the pointer is in use, and nothing scales.
- Draw the items with no focus ring of their own (keep their hover look). Put the mask after the List, in a box without a `direction`.
- **Use it wherever the focus is fixed.** A rail, a grid or a list with `fixedFocus` takes a mask in every app: the OTT app's rails do (`focusMask={focusMask()}`, with the adapter's `fixedFocus` extension added to its start). It stays an import of its own, so an app without fixed focus carries none of it.
- It needs the adapter's `fixedFocus` extension (`@tv-ui/adapter-solidtv/fixed-focus`, `@tv-ui/adapter-viestack/fixed-focus`). See [Fixed focus](/base/list#fixed-focus) for how the row moves.
- With `scrollPastEnd`, the row scrolls past its last item, so the mask holds still up to the end: see [To the very end](/base/list#to-the-very-end). It needs the adapter's `scrollPastEnd` extension (`@tv-ui/adapter-solidtv/scroll-past-end`, `@tv-ui/adapter-viestack/scroll-past-end`).

A block that draws its own List takes the mask as a feature: `<ContentRail fixedFocus={1} focusMask={focusMask()} />` (see [ContentRail](/blocks/rail#fixed-focus)) or `<CardGrid fixedFocus focusMask={focusMask()} />` (see [CardGrid](/blocks/grid#fixed-focus)). `focusMask(options)` takes the `FocusMask` props below except `place`, `x`, `y`, `width` and `height`.

| `FocusMask` prop | Type | Default | Description |
| --- | --- | --- | --- |
| `place` | `FocusPlace \| null` | required | What the List's `onFocusPlace` reported. `null` hides the mask. |
| `x`, `y` | `number` | `0` | Where the List rests in the box the mask shares with it. |
| `width`, `height` | `number` | the focused node's | Draws the ring this size instead of the focused node's (a card's artwork, without its title). |
| `radius` | `number` | the block's items', else `radius.md` | The items' corner radius: the ring's outer corners are this plus the ring's width. |
| `motion` | `Motion` | the theme's `motion` | How the ring slides. |


### Vertical lists and grids

A vertical list keeps the focus at its place the same way: Up and Down move the rows under the ring. The mask rings the focused node itself, not the whole row, so in a row with a thumbnail and its text beside it, only the thumbnail takes the ring. In the live example, three rows show; past the first, the ring holds still and the rows move; near the last rows, the ring slides down.

<tv-preview name="component/list/fixedFocusVertical"></tv-preview>

```tsx
focusMask()({
  list: (fixed) => (
    <List orientation="vertical" x={8} y={8} gap={24} {...fixed}>
      {movies.map((movie) => (
        <Box direction="row" gap={32}>
          <Thumbnail movie={movie} />
          <Text>{movie.title}</Text>
        </Box>
      ))}
    </List>
  ),
  x: 8,
  y: 8,
  frame: { width: 1216, height: 550, clip: true },
});
```

A grid is a vertical list of rows: give the vertical list `fixedFocus`. Left and Right slide the ring between the columns; Up and Down scroll the rows under it while it holds its row, and it slides only near the first and last rows, or as the focus enters the grid. The same holds when the page scrolls the grid (a grid as tall as its rows): the ring takes the page's own motion, so it stays where it is on the screen while the rows move under it, and moves only as far as its place on the screen changes (the first rows, the page's end, the other margin after a turn), in step with the page. The wheel, touch and a drag take it along with its card. A [CardGrid](/blocks/grid#fixed-focus) takes the mask as a feature: `<CardGrid height={840} fixedFocus focusMask={focusMask()} />`.

When the List clips its items in a box of its own, let `focusMask()` draw both, as above: the slot's `frame` is that box, and `x` and `y` are where the List sits in it. The clip box is the List's parent, where its scroll stops, and it cuts the List only: the mask is drawn above it, in a box `focus.ringWidth` larger on every side. So the ring of an item at the clip's edge (the last row, scrolled to the end) shows whole, and the ring never reaches further out than its width, over a heading above the box or a row below it. Give the List no length along its axis (no `height` here): it scrolls against that box.

## Props

The same props as the [base List](/base/list) (`orientation`, `selected`, `scroll`, `fixedFocus`, `scrollPastEnd`, `onFocusPlace`, `scrollMargin`, `wrap`, `onSelectedChange` and every Box prop); `VirtualList` takes the base VirtualList's (`each`, `displaySize` and so on), with `scrollMargin` as [an option with an extension of its own](/base/list#on-a-virtuallist). The only difference:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `gap` | `number` | `spacing.md` (24) | Space between items. An explicit `gap` wins. |

## Focus and remote keys

- **Horizontal** (default): Left and Right move focus. **Vertical:** Up and Down.
- Disabled items are skipped.
- Keys the list cannot use bubble to the parent, so a vertical List of horizontal Lists gives grid-like navigation.
- Scrolled to its end, the list leaves after its last item the space it leaves before its first: see [Where scrolling stops](/base/list#where-scrolling-stops).
- `scrollMargin` keeps room above and below the focused item as the remote scrolls (a peek of the next row): see [Scroll margins](/base/list#scroll-margins).

## Mouse and pointer

As the [base List](/base/list#mouse-and-pointer), with [`usePointer`](/base/pointer) running:

- **Hover** marks the item under the pointer; the focus and the selected item stay. A click focuses and selects it, and the arrows go on from there.
- **Click** or a **tap** presses it and focuses it where it shows: no list scrolls, also for an item the list cuts at its edge, except a list whose `selected` the app sets (genre or filter chips), which brings the item the press chose into view. With `fixedFocus` the row stays and the mask goes to the item; the next arrow brings the focus back to the place.
- **Press and drag** scrolls a list whose items reach past where it shows (a row of chips or tabs, a rail), with or without a [Scroll Bar](/components/scroll-bar); a drag presses nothing. See [Drag to scroll](/components/scroll-bar#drag-to-scroll).
- **Wheel** steps the focused list as the arrow keys do: down and up are Down and Up; a sideways wheel or trackpad swipe is Right and Left. A list with a [Scroll Bar](/components/scroll-bar) scrolls by pixels under the wheel instead.
- **Disabled** items ignore hover and click, and the wheel passes over them.
- **Turning it off:** the pointer is off until the app calls [`usePointer`](/base/pointer); `usePointer({ enabled: false })` or an `enabled` accessor turns it off app-wide. There is no per-component switch: only a disabled component is out of the pointer's reach.

## Accessibility

The list announces nothing; each item announces itself on focus.

## Adapters

Works on every adapter; navigation and scrolling are the adapter's, as for the [base List](/base/list#adapters).

## Theme tokens

`spacing.md`; the focus mask: `focus.ringWidth`, `focus.ring`, `colors.ring`, `radius.md`, `motion.duration`, `motion.easing` (it draws no `focus.ringOffset`: it hugs the item).
