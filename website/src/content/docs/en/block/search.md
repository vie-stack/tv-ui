---
title: SearchPanel
description: "A search screen: query, on-screen keyboard and a grid of results."
group: Block
order: 51
---

`SearchPanel` is a whole search screen: the query in a field above an [OnScreenKeyboard](/blocks/keyboard), and the results in a [CardGrid](/blocks/grid) beside it. The app owns the query and the results, so it can search locally or call a service, and debounce as it likes.

## Import

```tsx
import { SearchPanel } from "@tv-ui/block/search";
```

## Usage

<tv-preview name="block/search/usage"></tv-preview>

```tsx
const [query, setQuery] = createSignal("");
const results = createMemo(() =>
  catalog.filter((t) => t.title.toLowerCase().includes(query())),
);

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

Without a query, show something useful in `results` (popular titles): the heading then reads "Popular".

## Keyboard layouts

By default the keyboard is a to z and 0 to 9, six to a row, with Space, Delete and Clear. To type with the [Keyboard](/components/keyboard)'s layouts instead, give `keyboard` a `searchKeyboard(layouts)` from `@tv-ui/block/search/keyboard`: the first layout shows, and its layout keys (`?123`, `ABC`) switch between them. An app in Vietnamese passes `vietnameseLayout`: type a word, then its tone (`v`, `i`, `ê`, `t`, then the nặng key gives `việt`).

```tsx
import { symbolsLayout, symbolsMoreLayout } from "@tv-ui/component";
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
import { SearchPanel } from "@tv-ui/block/search";
import { searchKeyboard } from "@tv-ui/block/search/keyboard";

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  keyboard={searchKeyboard([
    vietnameseLayout,
    symbolsLayout,
    symbolsMoreLayout,
  ])}
/>;
```

Both are opt-in: an app that keeps the default keyboard ships neither the Keyboard nor any layout. The keyboard is as wide as the layouts' widest row, with the default's key size, and the results take the rest of the width. Back calls `onBack` and a hardware keyboard types, as on the default keyboard.

### Compact TV keyboard

`searchKeyboard(compactLayouts)` (or `compactVietnameseLayouts`) is the compact TV keyboard: a column of square keys six to a row, Space, Delete, Clear and the page keys on top, then a to z and the digits, as narrow as the default keyboard, so 5 results still fit a row on a 1920 stage. Make the layouts with `withKeyIcons` for the icons of Space, Delete and Clear (see the [Keyboard](/components/keyboard#compact-tv-keyboard)). With `searchKeyboard`, **Left** from the results' first column (or the first chip) lands on the key at the same height, the last of its row, where the adapter has `bounds` (the `overlay` extension); without it, on the key the keyboard had.

```tsx
import { compactLayouts } from "@tv-ui/component/keyboard/layouts";
import { withKeyIcons } from "@tv-ui/component/keyboard/icons";

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  keyboard={searchKeyboard(compactLayouts.map(withKeyIcons))}
/>;
```

## Filter chips

To filter the results (All, Movies, TV shows), give `filters` a `<SearchFilters>` from `@tv-ui/block/search/filters`: a row of chips under the heading, a styled [Tabs](/components/tabs) bar of `variant="chip"` and `size="sm"`. It takes the Tabs' props but `variant` and `size`; the app owns the value and asks for the results again in `onValueChange`.

<tv-preview name="block/search/filters"></tv-preview>

```tsx
import { SearchPanel } from "@tv-ui/block/search";
import { SearchFilters } from "@tv-ui/block/search/filters";

const [kind, setKind] = createSignal("all");

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  filters={
    <SearchFilters
      items={[
        { value: "all", label: "All" },
        { value: "movie", label: "Movies" },
        { value: "tv", label: "TV shows" },
      ]}
      value={kind()}
      onValueChange={setKind}
      activation="automatic"
      activationDelay={300}
    />
  }
/>;
```

Every chip is filled with `colors.secondary`, the selected one with `colors.primary`; the focused one takes the theme's focus fill, with no scale. It is opt-in: a panel without chips ships none of the Tabs. Give the panel's skeleton the same labels (`filters={["All", "Movies", "TV shows"]}` on `SearchSkeleton` and `SearchResultsSkeleton`) and it draws the chips where they come.

## Down to the screen's edge

A panel that reaches the stage's bottom edge (its `height` the stage's less where it starts) lets its results scroll right down to the edge. Give it the screen's inset as `endPadding`: scrolled to their end, the last row then rests that far above the edge, as a page's last row does.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `query` | `string` | required | The text typed so far. |
| `onQueryChange` | `(query: string) => void` | required | The keyboard changed the query. |
| `results` | `readonly T[]` (`T extends CardItem`) | required | |
| `onSelect` | `(item: T, index: number) => void` | | Enter on a result. |
| `placeholder` | `string` | `"Search titles"` | Shown while the query is empty. |
| `resultsTitle` | `string` | `Results for "…"` or `"Popular"` | Heading over the results. |
| `empty` | `Element` | a "No results" line | Shown when there are no results. |
| `keyboard` | `SearchKeyboard` | a to z, 0 to 9 | Another keyboard: `searchKeyboard(layouts)` from `@tv-ui/block/search/keyboard`, which types with the [Keyboard](/components/keyboard)'s layouts. Read once. |
| `onBack` | `() => void` | | Back or Escape on the keyboard. |
| `variant` | `"poster" \| "landscape"` | `"poster"` | Result card shape. |
| `columns` | `number` | as many as fit, at most `5` | Results per row. By default as many as fit the results' width at `cardWidth`, at most 5: five posters beside the default keyboard on a 1920 stage, fewer on a phone's narrower one, none cut by the edge. |
| `cardWidth` | `number` | `200` or `320` | |
| `showText` | `boolean` | `true` | Titles under the result cards. |
| `titleMarquee` | `TitleMarquee` | none | Moves a result's title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`, see [Card](/blocks/card#title-marquee). |
| `autofocus` | `boolean` | `true` | The keyboard takes focus on mount. |
| `width` | `number` | the stage's width less its side insets | `useViewport()` less the screen's side inset (`sideInset`) on each side: 1792 on a TV. |
| `height` | `number` | `952` | |
| `endPadding` | `number` | `0` | The space kept under the last row of results scrolled to their end, on top of the focus ring's room: the screen's inset when the panel reaches the stage's bottom edge. |
| `filters` | `Element` | none | Chips under the heading that filter the results: `<SearchFilters>` from `@tv-ui/block/search/filters`. Read once. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | A scroll bar along the results' right edge, for the pointer and the finger: `scrollBar()` from [`@tv-ui/component/scroll-bar`](/components/scroll-bar). Without it, the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar); without that, none. |

## States

- **Empty query**: the placeholder in `colors.mutedForeground`.
- **Typing**: the query with a caret.
- **No results**: `empty`, or "No results for "…"".

## Focus and remote keys

- The keyboard starts with the focus ([keys](/blocks/keyboard#focus-and-remote-keys)).
- **Right** from the keyboard's last column goes to the results (to the chips first, with `filters`); **Left** from their first column, or from the first chip, comes back (with `searchKeyboard`, to the key at the same height).
- With `filters`: **Left** and **Right** move between the chips, **OK** selects one (the focus does, after `activationDelay`, with `activation="automatic"`); **Down** goes to the results and **Up** from their first row back to the chips.
- In the results, the [grid's keys](/blocks/grid#focus-and-remote-keys) apply; **Enter** calls `onSelect`.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, the keys, the chips and the result cards take the pointer: hover marks one (a chip's fill turns a little lighter), a click focuses it and types, selects the chip or calls `onSelect`. With a scroll bar (its own or the app's default), the results scroll by the wheel, the bar, a drag and a swipe without moving the focus. The results fill their width: the space after the last column is the gap the grid keeps before it. A click or a tap on a card's title or subtitle opens it as one on its picture does, and the mouse over a card turns its title the theme's link color (`linkHoverColor`; see [Card](/blocks/card#the-title-opens-the-card)); a drag or a swipe that starts on it opens nothing.

## Accessibility

Keys and results announce themselves. Announce the result count after a search with [`useAnnounce`](/base/host) when it helps.

## Theme tokens

`colors.surface` and `border` (field), `foreground`, `mutedForeground`; with `filters`, `secondary` and `secondaryForeground` (chips), `primary` and `primaryForeground` (the selected chip), `focus` and `focusForeground`, `radius.full`, `typography.sm`; `typography.lg` (query), `md`; `spacing.sm`, `md`, `xl`; `radius.md`; and the [keyboard](/blocks/keyboard#theme-tokens) and [grid](/blocks/grid#theme-tokens) tokens.
