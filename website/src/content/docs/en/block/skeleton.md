---
title: Page skeletons
description: Placeholders with the exact places of the rails, grids, hero, title page and search, so nothing moves when the content comes.
group: Block
order: 55
---

A screen that waits for its data can show where everything will be: the same cards, keys and buttons in the same places, with the titles the app already knows. Each skeleton takes the layout props of the block it stands for and reads the same layout code, so the content lands exactly on it.

## Import

```tsx
import {
  GridSkeleton,
  HeroSkeleton,
  RailSkeleton,
} from "@tv-ui/block/skeleton";
```

The skeletons are opt-in: no block imports them, and an app that does not use them carries none of their code.

## Usage

<tv-preview name="block/skeleton/rail"></tv-preview>

Show the skeleton while the data is on its way, with the rail's own props:

```tsx
const rail = { x: 64, width: 1856, title: "Popular" };

<Show when={movies()} fallback={<RailSkeleton {...rail} />}>
  <ContentRail {...rail} items={movies()} />
</Show>;
```

They are still boxes in [`skeletonColor(theme)`](/components/skeleton), the color a card shows while its picture loads: no timer and no frame, so they cost a TV nothing while they wait. For a placeholder that pulses, use [`LoadingState`](/blocks/states) or a [Skeleton](/components/skeleton).

## Hero

<tv-preview name="block/skeleton/hero"></tv-preview>

```tsx
<HeroSkeleton height={600} lines={3} actions={[168, 140]} />;
```

The hero's text rests on its buttons, so the buttons, the facts and the description keep their places whatever the title's length.

## The skeletons

| Component | Stands for | Props |
| --- | --- | --- |
| `RailSkeleton` | [`ContentRail`](/blocks/rail) | `x`, `y`, `width`, `title`, `variant`, `cardWidth`, `showText`; `count` (default as many cards as show). |
| `GridSkeleton` | [`CardGrid`](/blocks/grid) | `x`, `y`, `width`, `title`, `variant`, `columns`, `cardWidth`, `showText`, `rowGap`; `rows` (default 2). |
| `HeroSkeleton` | [`HeroBanner`](/blocks/hero) | `width`, `height`, `contentWidth`; `lines` of description (default 3), `actions`: the buttons' widths. |
| `TitleDetailSkeleton` | [`TitleDetail`](/blocks/title-detail) | `width`, `height`, `top`, `poster`, `backdrop` (a narrow page's place for it across the top); what the app knows: `title`, `logo` (the page draws a `logo`: the title's place is its box, `detailLogoSize`, the title resting on its bottom edge), `meta`, `tags`, `description`, `renderPoster(width, height)`; `credits` lines (0 for none), `actions` widths; children: a `RailSkeleton`. A narrow page's skeleton has the narrow layout's places. |
| `SearchSkeleton` | [`SearchPanel`](/blocks/search) | `width`, `height`, `placeholder`, `resultsTitle`, `variant`, `columns`, `cardWidth`, `showText`, `rows`; `layouts`: those given to `searchKeyboard`; `filters`: the labels of its `SearchFilters` chips. |
| `SearchResultsSkeleton` | the panel's results | The same, for the panel's `empty` while a search runs. |
| `ActionsSkeleton` | a row of buttons | `x`, `y`, `widths`: for a hero's or a title page's `actions`. |
| `TextSkeleton` | lines of text | `x`, `y`, `width`, `size`, `lines`. |
| `CardPlace` | one card, and it takes the focus | `x`, `y`, `width`, `height` (`cardSize`), `label`, `onFocus`. |

`railHeight(theme, props)` and `gridHeight(theme, props)` give the height a rail or a grid will have: an empty `Box` that tall keeps the place of a row out of view, so a long page has its full length before its rows are made.

## Focus and remote keys

A skeleton takes no focus. Keep the focus on the screen's navigation while it shows, and give the content `autofocus` when it comes.

On a long page whose rows are made one by one, a held Down can reach a row before its cards. Put a `CardPlace` over the skeleton's first card: the focus goes there, with a card's ring, and the remote goes on. OK does nothing on it. When the row comes, give it the focus with [`useFocus`](/base/host).

```tsx
<RailSkeleton title="Popular" />
<CardPlace
  y={56}
  {...cardSize("poster")}
  label="Popular"
  onFocus={loadNextRows}
/>
```

## Mouse and pointer

Nothing in a skeleton answers the pointer.

## Accessibility

A skeleton announces nothing. Announce the wait with [`useAnnounce`](/base/host), or use `LoadingState`, which does.

## Theme tokens

`colors.secondary` (through `skeletonColor`), `surface`, `border`, `background`, `foreground`, `mutedForeground`; `typography`, `spacing` and `radius` as the blocks they stand for.
