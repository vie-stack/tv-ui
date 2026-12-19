---
title: EpisodeList
description: Season tabs above a row of episode cards.
group: Block
order: 48
---

`EpisodeList` shows the seasons and episodes of a series: a row of season tabs above a row of episode cards with their number, title, runtime and progress. Focusing a tab switches the season without Enter, so the viewer can scan seasons with Left and Right.

## Import

```tsx
import { EpisodeList, type Season, type Episode } from "@tv-ui/block/episodes";
```

## Usage

<tv-preview name="block/episodes/usage"></tv-preview>

```tsx
<EpisodeList
  seasons={[
    {
      id: 1,
      label: "Season 1",
      episodes: [
        { id: "s1e1", number: 1, title: "Departure", duration: "44m" },
        { id: "s1e2", number: 2, title: "The Signal", progress: 0.4 },
      ],
    },
  ]}
  onSelect={(episode, season) => play(season.id, episode.id)}
/>;
```

It is usually a section of a [TitleDetail](/blocks/title-detail).

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `seasons` | `readonly Season[]` | required | `{ id, label, episodes }` per season. |
| `season` | `Season["id"]` | | The season shown (controlled). |
| `defaultSeason` | `Season["id"]` | the first | The season shown first (uncontrolled). |
| `onSeasonChange` | `(id) => void` | | A tab took focus and switched the season. |
| `onSelect` | `(episode: Episode, season: Season) => void` | | Enter on an episode. |
| `cardWidth` | `number` | `400` | Thumbnail width. |
| `titleMarquee` | `TitleMarquee` | none | Moves an episode title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`, see [Card](/blocks/card#title-marquee). |
| `width` | `number` | the stage's width less its side insets | `useViewport()` less the screen's side inset (`sideInset`) on each side: 1792 on a TV. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | Pixel scrolling of the episodes for the pointer, from [`@tv-ui/component/scroll-bar`](/components/scroll-bar): `scrollBar()` takes the wheel and draws no bar; `scrollBar({ horizontal: true })` also draws one under the episodes. Without it, the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar); without that, none. |

An `Episode` is `{ id, number, title, image?, duration?, description?, progress? }`.

## States

| State | Look |
| --- | --- |
| Season shown | Its tab has a `colors.secondary` fill and `colors.foreground` text. |
| Other seasons | Transparent, `colors.mutedForeground` text. |
| `$focus` (tab) | `colors.surface` fill and ring. |
| Episode started | A progress bar on its thumbnail. |

## Focus and remote keys

- **Left / Right** on the tabs switch seasons as the focus moves.
- **Down** goes to the episodes, **Up** back to the tabs (which return to the season shown).
- **Left / Right** on the episodes move between them; the row scrolls.
- **Enter** on an episode calls `onSelect`.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a season tab or an episode shows its hover look; a click on a tab focuses it and switches the season, a click or a tap on an episode, its picture or its title, calls `onSelect`, and the mouse over it turns its title the theme's link color (`linkHoverColor`; see [Card](/blocks/card#the-title-opens-the-card)). A sideways wheel scrolls the episodes. With a `scrollBar`, a sideways swipe (or Shift with the wheel) scrolls them by pixels, and, with `horizontal: true`, the bar's thumb drags them.

## Accessibility

A tab announces its label and episode count ("Season 2, 4 episodes"); an episode its number, title, runtime and description ("Episode 1, Return, 47m").

## Theme tokens

`colors.secondary`, `surface`, `foreground`, `mutedForeground`, `ring`; `typography.md`; `spacing.xs`, `md`; `radius.md`; and the [Card](/blocks/card#theme-tokens) tokens.
