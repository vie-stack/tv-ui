---
title: RankRail
description: A top 10, each poster beside its large rank number.
group: Block
order: 41.5
---

`RankRail` is a [ContentRail](/blocks/rail) for a ranking: "Top 10 this week". Each poster stands beside a large number, its place in `items`, and covers the number's right edge. The numbers are heavy digits that fade towards the poster's bottom edge, which they stand on. The 1 starts right on the row's left edge, in line with the title, and 10 gets the room it needs.

## Import

```tsx
import { RankRail } from "@tv-ui/block/rank-rail";
```

It is a module of its own: an app without a ranking ships none of it.

## Usage

<tv-preview name="block/rank-rail/usage"></tv-preview>

```tsx
<RankRail
  autofocus
  title="Top 10 this week"
  items={trending.slice(0, 10)}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

The first item is number 1. Every card is made at once, so give it a short list: ten titles, not a page that grows.

## Fixed focus

<tv-preview name="block/rank-rail/focusMaskRail"></tv-preview>

It takes a rail's `fixedFocus`, `scrollPastEnd` and `focusMask`. The mask's ring goes around the poster, never the number. It holds still from 2 to 9, whose numbers all have the same room, and slides after 1, which is narrower, and for 10, which is wider.

```tsx
import { focusMask } from "@tv-ui/component/list/focus-mask";

<RankRail
  title="Top 10 this week"
  items={top}
  fixedFocus
  scrollPastEnd
  focusMask={focusMask()}
/>;
```

## Outlined numbers

<tv-preview name="block/rank-rail/outline"></tv-preview>

`numberOutline` draws a line around each number's digits, inside their edges: the numbers keep their size and place, and the ring stays on the poster. Digits in a quiet color with an outline in the text's color read on any page, light or dark.

```tsx
const theme = useTheme();

<RankRail
  title="Top 10 this week"
  items={top}
  numberColor={theme.colors.muted}
  numberOutline={theme.colors.foreground}
/>;
```

## While it loads

<tv-preview name="block/rank-rail/skeleton"></tv-preview>

`RankRailSkeleton` draws the title, the numbers, which are known, and the posters' places, where the rail draws them, so nothing moves when the posters come.

```tsx
const rail = { x: 64, width: 1856, title: "Top 10 this week" };

<Show when={movies()} fallback={<RankRailSkeleton {...rail} />}>
  <RankRail {...rail} items={movies().slice(0, 10)} />
</Show>;
```

## Props

Every [ContentRail](/blocks/rail#props) prop except `variant` (always `poster`), `showText`, `titleMarquee`, `renderItem` and `height`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `numberColor` | `Color` | `colors.mutedForeground` | The numbers' color at the top; they fade to 30% of it at the bottom. |
| `numberOutline` | `Color` | none | An outline around the numbers' digits, drawn inside their edges; it fades to 60% at the bottom. |
| `numberOutlineWidth` | `number` | 1.4% of the numbers' height | The outline's width in stage pixels: 3 on a 240 poster. |

The numbers follow `cardWidth`: their digits are 0.64 of the poster's height.

They are drawn as vector images, so they need the adapter's `image` extension. Without it they are plain text in the theme's font, in the same place, with no outline.

`RankRailSkeleton` takes `x`, `y`, `width`, `title`, `cardWidth`, `numberColor`, `numberOutline`, `numberOutlineWidth`, `from` (the first rank it draws, in its own place, for a rail whose first cards are made; default 1) and `count` (the last rank; default 10).

`rankRailHeight(theme, { title, cardWidth })` is the rail's height, and `useRankLayout(() => cardWidth)` gives the places of its numbers and posters, for a placeholder of your own.

## Focus and remote keys

As [ContentRail](/blocks/rail#focus-and-remote-keys): Left and Right between cards, Enter calls `onSelect`. The number and its poster are one stop. The focus ring hugs the poster alone, and nothing scales.

## Mouse and pointer

As a [ContentRail](/blocks/rail#mouse-and-pointer). A click or a tap on the number opens the title as one on the poster does; the hover look and a finger's press show on the poster.

## Accessibility

Each card announces its rank, then what a [Card](/blocks/card#accessibility) does: "3, Northern Line, 2020".

## Theme tokens

The [ContentRail](/blocks/rail#theme-tokens) and [Card](/blocks/card#theme-tokens) tokens; the numbers use `colors.mutedForeground`. Their digits are Geist's, whatever the theme's font.
