---
title: ContinueWatchingRail
description: The row of titles the viewer started, with progress bars.
group: Block
order: 42
---

`ContinueWatchingRail` is a [ContentRail](/blocks/rail) of landscape cards for the titles the viewer has started: each card draws its progress and shows the title and a subtitle such as the episode or the time left. Items with no progress, or finished ones, are left out, and when none is left the rail renders nothing, so a home screen can always include it.

## Import

```tsx
import { ContinueWatchingRail } from "@tv-ui/block/continue-watching";
```

## Usage

<tv-preview name="block/continue-watching/usage"></tv-preview>

```tsx
<ContinueWatchingRail
  autofocus
  items={history}
  onSelect={(item) => resume(item.id)}
/>;
```

## Props

Every [ContentRail](/blocks/rail#props) prop except `variant` (always `landscape`), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `"Continue watching"` | Heading. |
| `keepFinished` | `boolean` | `false` | Keeps items whose `progress` is 1 or more. |

An item is shown when `0 < progress < 1` (or `progress > 0` with `keepFinished`).

## Focus and remote keys

As [ContentRail](/blocks/rail#focus-and-remote-keys): Left and Right between cards, Enter calls `onSelect`. With no item left there is nothing to focus, so put it in a vertical `List` with the other rails: navigation skips it.

## Mouse and pointer

As a [ContentRail](/blocks/rail#mouse-and-pointer): with [`usePointer`](/base/pointer) running, hovering shows a card's hover look, a click or a tap on a card, its picture or its title, calls `onSelect`, the mouse over it turns its title the theme's link color (see [Card](/blocks/card#the-title-opens-the-card)), and a sideways wheel scrolls the row. It takes a rail's `scrollBar` too.

## Accessibility

Each card announces its title, subtitle and progress: "Low Tide, S1 · E8, 30% watched".

## Theme tokens

The [ContentRail](/blocks/rail#theme-tokens) and [Card](/blocks/card#theme-tokens) tokens; the progress bar uses `colors.secondary` and `colors.ring`.
