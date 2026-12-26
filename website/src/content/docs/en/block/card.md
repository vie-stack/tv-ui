---
title: Card
description: A focusable poster or thumbnail, with progress and a title line.
group: Block
order: 40
---

`Card` is the tile every rail and grid is made of: artwork with a focus ring (no scale unless the theme opts in), an optional progress bar for something already started, and the title and subtitle under it. `poster` cards are 2:3 and show their title only on a placeholder without an image (and announce it); `landscape` cards are 16:9 with the text below; `square` cards are 1:1 (a logo, a channel, an album) and show their text as posters do. `Artwork`, the picture with a placeholder that cards draw, is exported too, for backdrops and other pictures.

## Import

```tsx
import { Card, Artwork } from "@tv-ui/block/card";
```

## Usage

<tv-preview name="block/card/usage"></tv-preview>

```tsx
<List autofocus align="start">
  <Card item={poster} onPress={() => open(poster)} />
  <Card item={poster} showText />
  <Card variant="landscape" item={episode} />
  <Card variant="landscape" item={episode} width={320} />
</List>;
```

An item is a `CardItem`; a type that extends it can carry more fields for your own use:

```ts
interface CardItem {
  id: string | number;
  title: string;
  image?: string; // poster or thumbnail URL
  subtitle?: string; // "2024", "S1 · E3", "12 min left"
  progress?: number; // 0 to 1: draws a progress bar
  href?: string; // the page it opens, for a link's actions
}
```

## Variants

| Variant | Artwork | Default width | Text |
| --- | --- | --- | --- |
| `poster` (default) | 2:3 | 240 (360 high) | On the placeholder when there is no image; under the artwork with `showText` |
| `landscape` | 16:9 | 400 (225 high) | Title and subtitle under the artwork |
| `square` | 1:1 | 160 (160 high) | As `poster`: on the placeholder, or under the artwork with `showText` |

## Props

`Card` takes every [Focusable](/base/host#focusable) prop except `children`, `width` and `height` (`onPress`, `disabled`, `autofocus`, `onFocusChange`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `item` | `CardItem` | required | What the card shows. |
| `variant` | `"poster" \| "landscape" \| "square"` | `"poster"` | Shape, see above. |
| `width` | `number` | `240` or `400` | Artwork width; the height follows the aspect ratio. |
| `showText` | `boolean` | landscape only | Shows the title and subtitle under the artwork, each on one line. A line too long for the card ends with `…`; with the adapter's `truncate` extension (on in `@tv-ui/app`), after every character that fits, so no gap is left before it (see "Cutting text" in [Host components](/base/host)). |
| `label` | `string` | from the item | What the announcer reads. |
| `artworkColor` | `Color` | `skeletonColor(theme)` | The artwork's fill while its image loads, when it fails and when there is none. |
| `artworkLoading` | `ArtworkLoading` | none | Drawn over the artwork while its image loads: `artworkShimmer()`, see [Loading](#loading). |
| `titleMarquee` | `TitleMarquee` | none | Moves a title too long for the card sideways while the card is focused or hovered: `titleMarquee()`, see [Title marquee](#title-marquee). Read once. |
| `children` | `Element \| (hovered) => Element` | none | More of the card, drawn inside its box at the places the children give: a title and an overview beside a thumbnail. A click or a tap on them opens the card, see [The title opens the card](#the-title-opens-the-card). A function gets whether the mouse hovers the card. Read once. |
| `area` | `{ width?, height? }` | the artwork, with the text under it when it shows | The size of the box the card takes clicks, taps and the mouse's hover in, from the artwork's top left corner; give it to hold `children`. The focus ring stays around the artwork. |

`Artwork` props: `src`, `width`, `height` (required), `radius` (default `radius.md`; read once, and `0` draws square corners with no rounding shader, the cheapest a full-screen backdrop can be), `title` (shown on the placeholder when there is no `src`), `color` (placeholder fill, default the skeleton color) and `loading` (as `artworkLoading` on `Card`). Once its image shows, `Artwork` turns its fill transparent, so the renderer draws the image alone.

A card draws its ring and its hover look on the artwork itself, the placeholder while the image loads and then the image, and lets the placeholder go once the image shows: a card with its image is one picture for the renderer to draw, which keeps a grid's scroll smooth on a TV.

## Loading

While a card's image loads, its artwork shows the skeleton color: `skeletonColor(theme)`, the theme's `colors.secondary`, the color a [Skeleton](/components/skeleton) and the [loading state](/blocks/states) draw, in the dark and the light theme alike. It never shows white: the image draws nothing until it is in, on every adapter, and then takes the placeholder's place in one frame. An image that fails keeps the skeleton color. Pass `artworkColor` to a card (or to a [ContentRail](/blocks/rail) or [CardGrid](/blocks/grid), which hand it to their cards) for another color.

A shimmer over the loading artwork is opt-in, from its own subpath, so an app without it ships none of its code and runs no animation:

```tsx
import { artworkShimmer } from "@tv-ui/block/card/shimmer";

<ContentRail
  title="Trending"
  items={movies}
  artworkLoading={artworkShimmer()}
/>;
```

The shimmer is a [Skeleton](/base/skeleton) in the placeholder's color and corners. It runs only while the image loads and stops when it shows or fails. `artworkShimmer({ animation: "pulse" })` breathes instead, `period` sets one cycle in milliseconds, and `highlight` sets the band's color. Under reduced motion a shimmer pulses. Each loading card runs a frame loop, so keep it for screens that are not scrolled fast on a slow TV.

## Title marquee

A title too long for its card is cut with an ellipsis. To let it be read in full, pass `titleMarquee()` from its own subpath: while the card is focused (with its focus look showing) or hovered by the mouse, the title rests for a second, scrolls sideways at a steady speed, rests at the end and goes round again; a title that fits never moves, and when the card loses the focus and the pointer its title is back at its start, cut. A [ContentRail](/blocks/rail) or a [CardGrid](/blocks/grid) hands it to every card. Move along the row with the remote, or hover a card:

<tv-preview name="block/card/marquee"></tv-preview>

```tsx
import { titleMarquee } from "@tv-ui/block/card/marquee";

<ContentRail
  title="Continue watching"
  variant="landscape"
  items={episodes}
  titleMarquee={titleMarquee()}
/>;
```

`titleMarquee({ speed, delay, pause, loop, gap })` takes the timing of the [Marquee](/components/marquee): 60 pixels per second, 1 s before each pass and 1.5 s after it by default, and a copy that follows the title round (`loop: "gap"`), or `loop: "reset"` to show the start again at the end. The title moves as one text node inside a clipping box, so nothing is laid out again while it moves; only the focused or hovered card runs it, and under reduced motion no title moves. An app without it ships none of its code. Hover needs the adapter's `hover` extension (on in `@tv-ui/app`'s starts).

## The title opens the card

A card's title and subtitle are part of the card: a click or a tap on them opens it, as one on the artwork does (`onPress`, then its `href` with the `links` extension), and the mouse shows the pointer cursor over them. A press that turns into a drag of the row, or a finger's swipe, opens nothing, as on the artwork: the same 6-pixel threshold for the mouse and `TOUCH_SLOP` for a finger.

While the mouse is over a card that opens something (it has an `onPress` or an `href`), its title turns `linkHoverColor(theme)`: the theme's `colors.linkHover`, else `colors.ring`, its accent; it turns back when the mouse leaves. The artwork's hover look (its picture dims a step) shows as before. A finger never sets it (no color left behind after a tap), the remote's focus never changes it (focus stays the ring around the artwork, with no scale), and a card with no `onPress` and no `href` keeps its title plain. It needs the adapter's `hover` extension, on in `@tv-ui/app`'s starts; without it the title still opens the card.

The card's focusable holds the artwork and the text under it, so a list that brings the focused card into view shows its title too; its ring and a [focus mask](/components/list) stay around the artwork. A card with its text beside the artwork passes that text as `children` and a large enough `area`:

```tsx
<Card
  item={movie}
  variant="landscape"
  width={240}
  showText={false}
  area={{ width: 760, height: 135 }}
  onPress={() => open(movie)}
>
  {(hovered) => (
    <Text
      x={264}
      color={hovered() ? linkHoverColor(theme) : theme.colors.foreground}
    >
      {movie.title}
    </Text>
  )}
</Card>;
```

## A card that is a link

Give a card the address it opens as `href` (a [Focusable](/base/host#focusable) prop) and, with the adapter's `links` extension, a middle click or Ctrl/Cmd+click opens it in a new tab, Shift+click in a new window, and the [link chip](/components/link) shows it under the pointer. OK and a plain click still call your `onPress`, which goes there inside the app:

```tsx
<Card
  item={poster}
  href={`/title/${poster.id}`}
  onPress={() => nav.push(`/title/${poster.id}`)}
/>;
```

In a rail or a grid, give the address on the item (`item.href`); an `href` prop on the card wins. The app's [Context Menu](/components/context-menu) reads it too, for "Open in new tab" and "Copy link" on a card. Without either the `href` costs nothing and does nothing. See [Link](/base/link).

## Helpers

Helpers: `cardSize(variant, width)` returns the artwork size, `cardHeight(theme, variant, width, showText)` the full height with text (rails and grids use it), and `cardLabel(item)` the announcement.

## States

| State | Look |
| --- | --- |
| `$focus` | The artwork draws a `focus.ringWidth` ring in `colors.ring`, around it with no gap (`imageRing`): it hugs the picture and its corners. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| `$disabled` | 40% opacity; skipped by navigation. |
| Started (`progress` between 0 and 1) | A bar along the artwork's bottom edge: `colors.secondary` track, `colors.ring` fill. |

## Focus and remote keys

- **Enter** calls `onPress`.
- With an `href` and the `links` extension, nothing changes for the remote: OK still calls `onPress`.
- Put cards in a [List](/components/list) (or use a [ContentRail](/blocks/rail) or [CardGrid](/blocks/grid)) to move between them with the arrows.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a card shows the theme's hover look (its picture dims a step, with no ring, unlike the focus ring) and turns the title of a card that opens something `linkHoverColor(theme)`, and leaves the focus where it is; a click or a tap on the artwork, the title or the subtitle focuses and presses it, as with every Focusable. A drag or a swipe that starts on the card scrolls its row and presses nothing.

## Accessibility

The announcer reads the title, the subtitle and how much was watched: "Harbor Lights, S1 · E2, 65% watched". Pass `label` to say something else.

## Theme tokens

`colors.secondary` (the placeholder, through `skeletonColor`, and the progress track), `mutedForeground`, `foreground`, `ring`, `linkHover` (optional: the title under the mouse, else `ring`); `typography.sm`, `fontFamily`; `spacing.xs`, `sm`; `radius.md`; `focus.scale`, `focus.ringWidth`; `motion.duration`, `motion.easing`.
