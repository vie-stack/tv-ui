---
title: List
description: Focus navigation across a row or column of items, including virtual lists.
group: Base
order: 13
---

`List` moves focus between its children with the remote: its children sit in one line along `orientation`, and the arrow keys along it move focus, with selection, scrolling and wrapping. For long or endless lists, `VirtualList` renders only the items near the selection. The adapter supplies the navigation: under `@tv-ui/adapter-solidtv` a `List` is @solidtv/solid's `Row` or `Column`, and a `VirtualList` its `VirtualRow` or `VirtualColumn`.

## Import

```tsx
import { List, VirtualList } from "@tv-ui/base";
```

## Usage

<tv-preview name="base/list/usage"></tv-preview>

```tsx
<List gap={24} scroll="auto" autofocus>
  <Button label="Home" width={200} height={64} />
  <Button label="Movies" width={200} height={64} />
  <Button label="Series" width={200} height={64} />
</List>

<List orientation="vertical" selected={1} wrap>
  <Button label="Profile" width={400} height={64} />
  <Button label="Settings" width={400} height={64} />
</List>
```

A virtual list over a large catalogue:

<tv-preview name="base/list/virtual"></tv-preview>

```tsx
<VirtualList
  each={movies()}
  displaySize={6}
  bufferSize={2}
  gap={24}
  onEndReached={loadMore}
>
  {(movie) => <Button label={movie().title} width={240} height={360} />}
</VirtualList>;
```

## Props

`List` accepts every [Box](/base/host#box) prop except `direction`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | `horizontal`: Left and Right move focus; `vertical`: Up and Down. Read once when the list is created. |
| `selected` | `number` | `0` | Index of the child that is selected first. |
| `scroll` | `"auto" \| "edge" \| "always" \| "none"` | `"auto"` | When the list shifts its items to keep the selection on screen. |
| `wrap` | `boolean` | | Moving past the last item returns to the first. |
| `scrollMargin` | `number \| { start?: number; end?: number; align?: "margin" \| "center" }` | | The room the list keeps between the focused item and the ends of the part of it that shows, as the remote moves the focus: a number for both ends, or `start` (top, or left) and `end` (bottom, or right) apart; `align: "center"` puts the focused row at the middle of the view instead. See [Scroll margins](#scroll-margins). Ignored with `fixedFocus`. |
| `springScroll` | `boolean \| number \| "soft" \| "firm"` | | How the remote's keys scroll the list when the app adds the `springScroll` extension: on a spring that keeps its speed, so a held key glides on a slow TV. `true` with the app's settle time, a number of ms or `"soft"`/`"firm"` for this list's own, `false` for the default ease. See [Spring scroll](/docs/spring-scroll). Ignored without the extension. |
| `overscroll` | `boolean` | | Whether the pointer (a finger's or a mouse's drag, a trackpad) may pull the list past its ends as a rubber band, showing empty room, and it springs back when let go, when the app adds the `overscroll` extension: `false` keeps it at its ends, `true` lets it bounce when the extension's `all` is off. The remote's keys never take it past an end. See [Overscroll](/docs/overscroll). Ignored without the extension. |
| `fixedFocus` | `boolean \| number` | | Keeps the focus at one place while the list scrolls under it: `true` at the first place, a number at the place of that item when the list rests at its start. See [Fixed focus](#fixed-focus). Over `scroll`. Read once. |
| `scrollPastEnd` | `boolean` | | With `fixedFocus`: the list scrolls past its last item, so the focus keeps its place up to the end and the last items come to the place too. Only the keys go past the list's own end: the wheel, a drag and the bar stop there. See [To the very end](#to-the-very-end). Read once. |
| `onFocusPlace` | `(place: FocusPlace \| null) => void` | | With `fixedFocus`: where the focused node shows once the scroll ends, in the list's own box (`x`, `y`, `width`, `height`, and `instant` when it lands at once), and `null` when the focus leaves the list. It is the focused node's own box wherever it sits in the list's item: a card in a grid's row, the thumbnail of a row with its text beside it. It runs outside any reactive owner, so it can set signals. A [focus mask](#fixed-focus) follows it. |
| `autofocus` | `boolean` | | Takes focus (for its selected child) when it mounts. |
| `onSelectedChange` | `(index: number) => void` | | Called with the index of the child that gets focus. It runs outside any reactive owner, so it can set signals. |
| `gap` | `number` | the adapter's | Space between items. @solidtv/solid's default is 30. |

`VirtualList` takes the same props except `fixedFocus`, `scrollPastEnd` and `onFocusPlace` (its `scrollIndex` keeps the selection at a slot), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `each` | `readonly T[]` | required | The items. |
| `displaySize` | `number` | required | How many items are on screen at once. |
| `bufferSize` | `number` | | Extra items kept mounted on each side. With `scrollMargin`, also how many rows the first frame makes (see below). |
| `reuse` | `boolean` | see below | With `scrollMargin`: whether an item that left the window is given the next one instead of being made anew: see [On a VirtualList](#on-a-virtuallist). Read once. |
| `scrollIndex` | `number` | | With `scroll="auto"`, the slot the selection stays in while the list scrolls. |
| `scrollMargin` | `number \| { start, end, align? }` | | Room kept around the focused item, as a `List`'s, with an extension of its own: see [On a VirtualList](#on-a-virtuallist). |
| `onEndReached` | `() => void` | | Called when the selection comes near the end, to load more. |
| `onEndReachedThreshold` | `number` | | How near, in items. |
| `children` | `(item: () => T, index: () => number) => Element` | required | Renders one item. |

With `@tv-ui/adapter-solidtv`, the rest of @solidtv/solid's `Row` and `Column` props pass through (not portable): `scroll="center"`, `plinko`, `onSelectedChanged`, `onLeft` and the other key handlers.

## Focus and remote keys

- **Horizontal:** Left and Right move focus to the previous and next child. **Vertical:** Up and Down.
- Disabled children (for example a disabled [Button](/base/button)) are passed over.
- A key the list cannot use (Left on the first item without `wrap`, or Up in a horizontal list) bubbles to the parent, so nested lists navigate naturally.
- A held arrow stops at the list's end: when a key's repeats reach the first or last item, and the way on would leave this part of the screen (into a list across this one's axis, such as a menu beside the page, or past a focus scope (`FocusScope`), such as a bar fixed above the page), the focus stays. Releasing the key and pressing it again leaves the list as a single press does. A list along the same axis with nothing across on the way goes on: a held Down through a grid's last row reaches the page's next row. A key counts as held when its `repeat` is set, or, on a TV that sets none, when the same key comes again within 250 ms with no keyup, or within 60 ms of its keyup (`keyHeld` in `@tv-ui/base`). Both adapters do it.
- Under `@tv-ui/adapter-solidtv`, `onLeft`, `onRight`, `onUp` and `onDown` you pass run before the list's own navigation; return `true` from one to stop the list from moving.

### Where scrolling stops

Scrolled to its end, a list leaves after its last item the space it leaves before its first item at its start, so both ends line up with the screen's safe area:

- **Against the screen** (no clipping parent), the space after the last item is how far in from the screen's start the list rests. A rail placed 64 pixels in from the left stops with its last card 64 pixels before the right edge, on a 1920x1080 TV and on any larger stage. A list at the screen's edge stops at the other edge: give it end `padding` for room after its last item.
- **In a clipping parent** (`clip`), the parent is the viewport: a column stops at the parent's end, with its own end `padding` after its last item. A row stops as far in from the parent's end as it rests from the parent's start: a row of tabs 16 pixels in from a page that clips, running to the page's right edge, stops with its last tab 16 pixels before that edge.
- The list's own `padding` counts at both ends: the space after the last item is the inset plus the end padding.

The remote, the wheel, a trackpad, a drag, a swipe and the glide after it, and a [Scroll Bar](/base/scroll-bar) all stop at this end, never further. Under `@tv-ui/adapter-solidtv` the end is set when the list is laid out and on each selection (the Row's or Column's `endOffset`), with no work per frame.

A row scrolled to its end by the pointer (the wheel, a trackpad, a drag, a swipe and their glide, the bar) also keeps after its last item at least the gap it shows before its first: the row's padding counts on both sides. A row whose page gives it its gutter, 64 pixels in from the screen's start or from the clipping box its page scrolls in, or as its own start `padding` on a row as wide as the screen, stops with its last item 64 pixels before the end, never flush against it. A row that fits does not scroll. The remote stops a row at the same end, and so does a click or a tap on a tab the row cuts, in a row whose `selected` the app sets: with `scroll="edge"` the chosen tab rests as far in from the edge as the row starts, at either end, never flush against it.

### Focus that arrives from elsewhere

The arrows scroll a list as they move its focus. Focus can also arrive without them: a key that enters a list the mouse scrolled sideways lands on the item that list remembered, an arrow from a focused item the mouse scrolled out of view goes on to its neighbour, focus given back to a far row of a page (going back to a screen, a `useFocus`), a row a long grid makes as focus comes to it. The focused item never stays hidden: after each focus change, every list around it that leaves it fully or partly out of view scrolls to where the arrows would have left it, and selects it, so the next arrow goes on from there. A list whose `scroll` keeps the focused item at its start (`auto`, `always`) brings it to its start, `center` centers it, and `edge` scrolls as little as it takes. A click or a tap is different: it scrolls no list. The item it focuses stays where it shows, even one a list cuts at its edge (see [Mouse and pointer](#mouse-and-pointer)); the next arrow goes on from it as the remote always does. The one exception is a list whose `selected` the app sets, such as a row of genre or filter chips: there the press chooses, so the chosen item comes into view. A list that has not been drawn yet takes its place at once: a row made with its chosen item focused (a page loaded or reloaded on it) shows that item on its first frame, with no scroll animation.

Under `@tv-ui/adapter-solidtv` this is the `reveal` extension, which runs once per focus change, never per frame: `createRendererWith([reveal])`, from `@tv-ui/adapter-solidtv/reveal`. The `scroll` extension applies it too, so an app with a mouse has it already; an app for a TV alone adds it when it gives focus back to far items or shows a long [Card Grid](/blocks/grid). Without it, focus that arrives without the arrows can stay out of view. After the pointer scrolled a list, an app can choose instead to have a key that enters it land on what shows: see [Where the remote goes on after the pointer](/components/scroll-bar#where-the-remote-goes-on-after-the-pointer).

### Scroll margins

By default a page scrolls only as far as it takes to show the focused row, so the row stops right at the screen's edge and nothing below it shows. `scrollMargin` keeps room around the focused item instead, so the eye sees what comes next:

- **Moving down** (or right), the list scrolls as little as it takes for the focused item to end `end` pixels before the view's end: a peek of the next row stays in view.
- **Moving up** (or left), it scrolls as little as it takes for the focused item to start `start` pixels after the view's start: room for a row's heading, or a header drawn over the page.
- **On top of `scroll`**: with `edge` the list moves only as the margins ask; with `auto` or `always` the focused item rests `start` after the view's start. Near the list's ends the ends win: the first item stays where the list starts, the last where it ends.
- **Focus that arrives from elsewhere** (a `useFocus`, focus given back on Back, a row a grid makes) keeps the room too, at once on Back. After the pointer scrolled the page, the next arrow lands on the row that shows in full between the margins, so the page does not move (with the `nearestVisible` extension).
- **The wheel, a drag and a Scroll Bar** scroll by pixels as always, and a click or a tap moves no list, as without margins.
- **One key, one eased step**: the margin is part of the key's scroll, so the list eases the whole way from where it was, and a held key never throws it ahead of the focus. A row that changes size on the way moves the list on from where it draws.
- **An item longer than the room between the margins** (a section with several rows of cards) is held by its focused node: the card that has the focus keeps the room.

The view is the part of the list that shows: from where the list rests to the end of its clipping parent, else of the stage. A number sets both ends; `{ start, end }` sets them apart. A list with `fixedFocus` keeps its place instead and ignores the margins.

#### The focused row in the middle

With `align: "center"` (`scrollMargin={{ start: 96, end: 160, align: "center" }}`) each key puts the focused row at the middle of the view instead of moving the list as little as it takes:

- **The row is the innermost one along the list's axis**: a rail, or a grid's row when the focus is in a grid. Rows of different heights each have their own middle at the view's middle, so a step is half of each row plus the gap between them.
- **Left and Right in a row** do not move the page, and turning back (Down, Up, Down) moves it one row each way.
- **A first row that fits in the view** (a billboard at the page's top, with its buttons and thumbnails) is centred whole: the rows inside it never scroll the page, which stays at its start while the focus moves in it.
- **At the start** the list does not scroll before its first row. **At the end** it scrolls no further than the margins rest its last row, so the last row keeps the room `end` asks for (or the list's own end, when that comes first), as without `align`.
- **A grid in the list whose rows all fit its own box** (a few rows of a `CardGrid`) does not scroll itself: the list centres its rows. When the grid lays out after the key (its rows made or grown), the row goes back to the middle.
- **A list that scrolls in a clip box** (4 of its 10 rows shown) scrolls itself: the page puts the place its focused row shows at in the middle and stays still while the list scrolls under the focus. Where the list is at its end and the focus moves along the box, the page moves on by a row. Without `align`, the page brings the whole box between the margins once.
- **With [Spring scroll](/docs/spring-scroll)** the list glides to each middle on the spring, and a held key keeps up with the focus as it does without `align`.

<tv-preview name="base/list/scrollMargin"></tv-preview>

```tsx
import { scrollMargin } from "@tv-ui/adapter-solidtv/scroll-margin";

const { render } = createRendererWith([scrollMargin]);

<List
  orientation="vertical"
  scroll="edge"
  scrollMargin={{ start: 136, end: 136 }}
>
  {rows}
</List>;
```

It is its own opt-in extension, `scrollMargin`, from `@tv-ui/adapter-solidtv/scroll-margin` and `@tv-ui/adapter-viestack/scroll-margin` (it applies `reveal` too). An app that does not import it carries none of it. Without it, `scrollMargin` is ignored and the list scrolls as its `scroll` says. A page built with a block takes it as a prop: [NavLayout](/blocks/nav-layout) and [TitleDetail](/blocks/title-detail) pass `scrollMargin` to their page, and a [CardGrid](/blocks/grid) with a `height` to its rows.

#### On a VirtualList

A `VirtualList` takes `scrollMargin` too, as an option: a number, `{ start, end }`, or with `align: "center"`. Every item rests where the same `List` would rest it, the first and the last ones too, and only the items near the view are made. Lists can be nested: a vertical list of rows, each row a horizontal list of cards.

<tv-preview name="base/list/virtualScrollMargin"></tv-preview>

```tsx
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { virtualScrollMargin } from "@tv-ui/adapter-viestack/virtual-scroll-margin";

render(app, renderer, {
  extensions: [focusScope, scroll, virtualScrollMargin],
});

<Box width={1760} height={900} clip>
  <VirtualList
    orientation="vertical"
    each={shelves()}
    displaySize={3}
    gap={32}
    scrollMargin={{ start: 64, end: 900 - 64 - 260 }}
  >
    {(shelf) => (
      <Box direction="column" gap={12} height={260} width={1760}>
        <Text>{shelf().title}</Text>
        <VirtualList
          each={shelf().cards}
          displaySize={7}
          gap={24}
          height={212}
          scrollMargin={{ start: 0, end: 1760 - 240 }}
        >
          {(card) => <Item label={card()} width={240} height={212} />}
        </VirtualList>
      </Box>
    )}
  </VirtualList>
</Box>;
```

- **One place for the focus**: with `start` at P and `end` at the view's length less P and the item's length, as above, each focused row and card rests at P, in both directions. At the list's own ends the ends win, as on a `List`: the first item rests where the list starts, so a `padding` of P puts it at P too, and the last items move toward the end.
- **`scroll` works as on a `List`**: with the default, `auto`, each key rests the focused item `start` after the view's start. For a list that moves only when the focus comes near an end (`start` kept on the way up, `end` on the way down), set `scroll="edge"`.
- **Every item counts**: the list keeps one empty box per item, as long as the item, so its scroll range, `listState` and `restoreList` cover the whole list, as a `List`'s do. Items may have different lengths, and rows different numbers of cards. An item that was never made counts as long as the first one made, until it is. Once two lengths differ, the list measures the others while the remote rests (not where items are made anew, below), so the wheel ends where a `List`'s does.
- **What is made**: the items that show, `bufferSize` more on each side (2 by default), and the focused one with its neighbours. The first frame makes the items that show and, in a page of rows, those after them up to 12 rows (or `displaySize` plus `bufferSize`, when that is more), so a key held at once finds them there. After it the page makes the others, a few cards at a time between the frames, so that no frame and no key waits long, and keeps up to 48 rows made: a held key on a page that short then only scrolls, as in a `List`. Once the remote rests, each row it keeps gets up to 32 of its cards, so a key held along a row only scrolls too. A key goes first, along a row as well as down the page: while they come, nothing is made but what the next key needs, and the rest follows once the remote rests. What shows is always whole: only what is off the screen is made little by little. `displaySize` is only a guess for the first frame.
- **A held key waits for its row**: a held Up or Down goes on to a row once the cards that row will show are there. Until then its repeats are not heard, and the row is made between the frames, so the page keeps drawing instead of stopping while several rows are made in one go. On a slow TV a held key therefore goes down a page more slowly while the page still makes its rows, and may stop a few rows before where a `List` would. A key pressed and let go is always heard (from the fifth press within 150 ms of the one before, it counts as held: some remotes let the key go before each repeat). No other extension is needed for it.
- **The start or the first keys**: a key held from the very start of a long page soon comes to rows the first frame did not make, and then waits for each one; a `List` has none of that, since it made every row before it showed. A page's `bufferSize` chooses: a larger one makes more rows in the first frame, so the page opens later and the first keys find more rows made. Keys pressed one at a time, or once the page has rested, do not need it.
- **A short list is made whole**: a page of at most 12 rows (or `displaySize` plus `bufferSize`, when that is more), and a row of at most three times its `displaySize` cards (on a page of at most 48 rows), makes every item at once, as a `List` does, and starts about as fast. It goes on making only what is near the view once it grows longer, and keeps its items and the focus.
- **Items are used again**: making a row of cards takes a slow TV longer than a held key leaves. So on a page of more rows, one that left the window is given the row that comes into it, and its cards that row's cards: `item()` and `index()` change, and nothing is made. Read them where they are drawn (`<Text>{shelf().title}</Text>`, `label={card()}`), never into a `const` first, and reset any state of an item's own when `item()` changes.
- **Items read once are made anew**: when `children` reads `item()` or `index()` as it is made (`const s = shelf()`), nothing could change with the next item, so the list makes every item anew, by itself. It works the same but is slower: a held key then makes each row whole as it comes, which a slow TV shows as dropped frames. `reuse={false}` asks for this, for items with state you cannot reset; `reuse` says that such a read may stay. Leave `reuse` out where you can: the kit's own components (`Image`, `Avatar`, `Card`, …) read what you give them where it is drawn, so cards made of them are used again without it, and with it a value read once shows the item before.
- **Focus given to an item that is not made** (Back to a card in a far row) makes it and lands on it. A row that left the view keeps its place and its remembered card, and gets them back when it is made again. An empty or a disabled row is passed over.
- **`scrollIndex` is not used** with it, and a `VirtualList` has no `fixedFocus`.
- **Long lists**: an empty box costs little, but not nothing. For thousands of items, load them in pages with `onEndReached`.

It is its own opt-in extension, `virtualScrollMargin`, from `@tv-ui/adapter-solidtv/virtual-scroll-margin` and `@tv-ui/adapter-viestack/virtual-scroll-margin`. It applies `scrollMargin` too, so an app lists one of them. Focus given to an item that is not made also needs `focusScope`. An app that does not import it carries none of it, and a `VirtualList` without `scrollMargin` works as before, with the extension or without it. Whether the prop is set is read once, when the list is made; its value may change.

### Fixed focus

With `fixedFocus`, the focus stays at one place on the screen and the list scrolls under it. Use it for rows of content where the eye should not follow the focus around:

- **Past its place**, each arrow moves the row by one item, and the focus stays where it is.
- **Near the start and the end**, where the list cannot scroll further, the focus moves along the row instead: from the first item to its place, and on to the last item.
- **Focus that enters the list** (a key from the row above, a `useFocus`) and **focus given back on Back** are brought to the place the same way. An item a click or a tap focuses is not: it stays where it shows, the row does not move, and the mask goes to it; the next arrow brings the focus back to the place.
- **A page appended** after the focus (the row was at its end, the focus past its place) leaves the row and the focus where they show; the next arrow brings the next item to the place.
- **The wheel, a drag and a Scroll Bar** still scroll the list by pixels under the focus; the next arrow goes on from the focused item and brings it back to its place.
- **Vertical lists and grids** work the same way. In a vertical list, Up and Down move the rows under the focus. In a grid (a vertical list of rows with `fixedFocus`), Left and Right move the focus, and its place, along the row, and Up and Down scroll the rows under it.

`fixedFocus={true}` keeps the focus at the list's first place (the place of its first item); `fixedFocus={1}` at its second, so the item before the focus stays in view. The list reports where the focus shows through `onFocusPlace`; a `FocusMask` follows it and draws the focus once for the whole list. A `FocusMask` in a page that scrolls the list hands its moves to the adapter's `slideMask` (part of `fixedFocus`), so it stays still on the screen while the page moves. For example:

```tsx
import { FocusMask } from "@tv-ui/base/list/focus-mask";

const [place, setPlace] = createSignal<FocusPlace | null>(null);

<Box height={180}>
  <List fixedFocus={1} onFocusPlace={setPlace}>
    {tiles}
  </List>
  <FocusMask
    place={place()}
    border={{ width: 4, color: "#ffffffff", offset: -1 }}
    radius={12}
  />
</Box>;
```

The mask holds still while the place does not change, so only the items move under it, and slides to a new place (near the ends, or as the focus enters the list) over `motion` (200 ms by default, none under reduced motion). Focus given at once (Back) puts it there with no slide. It hides while the focus is out of the list and while the pointer is in use (`useFocusVisible`). Put it after the List in a box without a `direction`, with the List at the mask's `x` and `y` (0 by default); the items then draw no focus look of their own. `width` and `height` draw it another size than the focused item. An outer `border` with `offset: 0` hugs the item, and its corners are the mask's `radius` plus the border's width; give the items' radius so the curves stay concentric. The styled mask, with the theme's ring, is on the [component List page](/components/list#fixed-focus-and-the-focus-mask).

Under `@tv-ui/adapter-solidtv` and `@tv-ui/adapter-viestack` it is the opt-in `fixedFocus` extension, from `@tv-ui/adapter-solidtv/fixed-focus` and `@tv-ui/adapter-viestack/fixed-focus` (it applies `reveal` too). Without it, `fixedFocus` is ignored: the list scrolls as its `scroll` says and reports no place.

#### To the very end

By default a list with `fixedFocus` stops at its end, so near the end the focus moves on along the row. Add `scrollPastEnd` and the list scrolls past its last item instead: each arrow moves the row by one item up to the last one, which comes to the place too, with empty space after it. The focus, and a mask over it, then moves only at the row's start, before it reaches its place; with `fixedFocus={true}` the focused item is always at the list's start.

```tsx
import { scrollPastEnd } from "@tv-ui/adapter-solidtv/scroll-past-end";

const { render } = createRendererWith([scrollPastEnd]);

<List fixedFocus scrollPastEnd onFocusPlace={setPlace}>
  {tiles}
</List>;
```

- **Focus that enters the list** and **focus given back on Back** land at the place the same way, the last item included.
- **The wheel, a trackpad, a drag, a swipe's glide and a Scroll Bar** stop at the list's own end, with the last item as far before it as the first item starts after its start, as without `scrollPastEnd`: only the keys run past it. Once the keys took the list past that end, the pointer scrolls it back toward the start but no further on.
- **A list that fits on the screen** scrolls too, so its focused item is always at the place.
- **Vertical lists and grids** take it the same way: the rows scroll on until the last row sits at the place.

It is its own opt-in extension, `scrollPastEnd`, from `@tv-ui/adapter-solidtv/scroll-past-end` and `@tv-ui/adapter-viestack/scroll-past-end`: it applies `fixedFocus` (and `reveal`), so list it instead of `fixedFocus`. An app with fixed focus alone carries none of it. Without it, `scrollPastEnd` is ignored and the list stops at its end.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** over an item gives it `$hover` and nothing else: the focus and the list's `selected` item stay, so the next arrow moves on from the focus.
- **Click** on an item focuses it and makes it the list's `selected` item, so `onSelectedChange` and scrolling follow it as they follow the remote.
- **Click** presses the item under the pointer (a [Button](/base/button) calls `onPress`).
- **A click or a tap scrolls no list.** The item it focuses stays where it shows, also when the list cuts it at its edge (the stage's, or a clipping parent's): the row does not move, and opening it and coming back on Back finds the row as it was. The next arrow goes on from it and scrolls as the remote always does. With `fixedFocus` the row stays too, and the mask goes to the item; the next arrow brings the focus back to the place. With `scrollMargin` a click works the same: the margins are for the remote.
- **A click or a tap on an item a list cuts, in a list whose `selected` the app sets** (a row of genres, filters or tabs, where the press chooses) brings that item into view, eased as the remote's scroll, and moves no other list. A list with `fixedFocus` stays as above.
- **Press and drag** on a list whose items reach past where it shows scrolls it, with the mouse, a finger or a pen, with or without a [Scroll Bar](/base/scroll-bar): past 6 pixels (a finger: 10 CSS pixels) the press is a drag, the content follows the pointer, glides on after the release and stops where the keys stop, and nothing is pressed or focused. A press that moves less still clicks. This is the adapter's `dragScroll` extension, after `scroll`; `@tv-ui/app` turns both on.
- **Wheel** steps the focused list as the arrow keys do: wheel down and up are Down and Up, a sideways wheel or trackpad swipe is Right and Left. A vertical wheel over a horizontal list moves the list around it, as Up and Down would. `VirtualList` steps and loads items the same way. A list with a [Scroll Bar](/base/scroll-bar) scrolls by pixels under the wheel instead.
- **Disabled** items ignore hover and click, and the wheel passes over them as the keys do.
- **Turning it off:** the pointer is off until the app calls [`usePointer`](/base/pointer); `usePointer({ enabled: false })` or an `enabled` accessor turns it off app-wide. There is no per-component switch: only a disabled component is out of the pointer's reach.

## Accessibility

The list announces nothing itself; each child announces its own label when it takes focus.

## Adapters

Works on every adapter. The adapter owns navigation and scrolling: under `@tv-ui/adapter-solidtv` they are @solidtv/solid's `Row`, `Column`, `VirtualRow` and `VirtualColumn`. The test adapter mounts every item of a `VirtualList` (it has no screen to fill).

## Theme tokens

None. The styled [List](/components/list) sets the gap from the theme.
