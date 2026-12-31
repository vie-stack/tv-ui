---
title: Carousel
description: A hero banner, a rail of posters or a gallery that slides one item at a time.
group: Component
order: 66
---

`Carousel` shows items through a viewport and slides them so the selected one is in view: the banner at the top of a home screen, a rail of posters, a gallery. On the remote it is one focus stop: Left and Right select, OK opens the selected item, and focus leaves at the ends. With a pointer, the round buttons, the dots, a drag or a swipe move it. It is built on the base [Carousel](/base/carousel).

## Import

```tsx
import { Carousel, CarouselItem } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/carousel/usage"></tv-preview>

```tsx
const [picked, setPicked] = createSignal("Press OK to play");

<Box direction="column" gap={24} width={1120}>
  <Carousel
    count={titles.length}
    width={1120}
    height={630}
    label="Featured"
    itemLabel={(i) => titles[i].title}
    onPress={(i) => setPicked(`Playing ${titles[i].title}`)}
    autofocus
  >
    <For each={titles}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={t.wide} alt={t.title} width={1120} height={630} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
  <Caption>{picked()}</Caption>
</Box>;
```

`width` and `height` are the viewport's; the dots go under it. Each `CarouselItem` takes its `index`, so it can show the focus ring while it is the selected item of a focused carousel.

### Several items in view

<tv-preview name="component/carousel/multiple"></tv-preview>

```tsx
<Carousel
  count={posters.length}
  width={1600}
  height={480}
  perView={5}
  label="Continue watching"
  autofocus
>
  <For each={posters}>
    {(p, i) => (
      <CarouselItem index={i()}>
        <Image src={p.tall} width={(1600 - 4 * 24) / 5} height={480} />
      </CarouselItem>
    )}
  </For>
</Carousel>;
```

`perView` fits that many items, with `gap` (default `spacing.md`) between them; or give `itemSize`. The track stops at its end, so the ring walks over the last items without the track moving.

### Centered, with neighbors

<tv-preview name="component/carousel/centered"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  width={1600}
  height={450}
  itemSize={800}
  align="center"
  loop
  defaultSelected={1}
  label="Trailers"
  autofocus
>
  <For each={titles}>
    {(t, i) => (
      <CarouselItem index={i()}>
        <Image src={t.wide} width={800} height={450} />
      </CarouselItem>
    )}
  </For>
</Carousel>;
```

`align="center"` keeps the selected item in the middle, its neighbors peeking in on both sides. `loop` goes on from the last item to the first, by key, button or swipe.

### Autoplay

<tv-preview name="component/carousel/autoplay"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Carousel
    count={titles.length}
    width={960}
    height={540}
    autoplay={3000}
    loop
    label="Highlights"
    itemLabel={(i) => titles[i].title}
  >
    <For each={titles}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={t.wide} width={960} height={540} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
  <Box direction="column" gap={24} width={480}>
    <Button autofocus>Focus me, then Left</Button>
    <Caption>It moves on every 3 s, and stops while it has focus.</Caption>
  </Box>
</Box>;
```

`autoplay` moves on every so many milliseconds, back to the first item after the last. It stops while the carousel has focus (unless `pauseOnFocus={false}`) and while it is dragged. A play/pause button before the dots stops it for good.

### Vertical

<tv-preview name="component/carousel/vertical"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  width={960}
  height={540}
  orientation="vertical"
  label="News"
  itemLabel={(i) => titles[i].title}
  autofocus
>
  <For each={titles}>
    {(t, i) => (
      <CarouselItem index={i()}>
        <Image src={t.wide} width={960} height={540} />
      </CarouselItem>
    )}
  </For>
</Carousel>;
```

Up and Down select; the buttons point up and down, and the dots stand beside the viewport.

### Without controls

<tv-preview name="component/carousel/minimal"></tv-preview>

```tsx
<List orientation="vertical" gap={40} autofocus>
  <Carousel
    count={titles.length}
    width={1120}
    height={315}
    perView={2}
    controls={false}
    pagination={false}
    label="Spotlight"
  >
    <For each={titles}>
      {(t, i) => (
        <CarouselItem index={i()}>
          <Image src={t.wide} width={548} height={315} />
        </CarouselItem>
      )}
    </For>
  </Carousel>
  <Button>Below the carousel</Button>
</List>;
```

`controls={false}` and `pagination={false}` leave the viewport alone: the remote, a drag and a swipe still move it. In a vertical [List](/components/list), Down from the carousel goes on to the next row.

## Props

### Carousel

Every base [Carousel](/base/carousel#carousel) prop (`count`, `selected`, `defaultSelected`, `onSelectedChange`, `orientation`, `loop`, `rubberBand`, `autoplay`, `pauseOnFocus`, `label`, `itemLabel`, `onPress`, `autofocus`), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | The viewport's size. |
| `itemSize` | `number` | the viewport's / `perView` | One item's size along the axis. |
| `perView` | `number` | `1` | With no `itemSize`: how many items are in view. |
| `gap` | `number` | `spacing.md` | Space between items. |
| `align` | `"start" \| "center"` | `"start"` | Where the selected item sits. |
| `controls` | `boolean` | `true` | Previous and next buttons over the viewport's ends. |
| `pagination` | `boolean` | `true` | A dot per item, and the play/pause button with `autoplay`. |
| `motion` | `Motion \| false` | twice `motion.duration` | How the track slides; `false` jumps. |

### CarouselItem

Every [Box](/base/host#box) prop, plus `index` (`number`, required): the item's place, for its focus ring.

`useCarousel` is exported here too, for items of your own (see [useCarousel](/base/carousel#usecarousel)).

## States

| State | Look |
| --- | --- |
| Focused | The selected item gets the `colors.ring` ring. |
| Selected | Its dot is a wide `colors.primary` pill. |
| At an end | The previous or next button fades out (without `loop`). |
| Button focused | The ring; no scale unless the theme's `focus.scale` is above 1. |
| Button under the pointer | The theme's hover look: its fill tinted toward `foreground`, never a ring. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| Left, Right (Up, Down when vertical) | Select the previous or next item; at an end without `loop`, focus moves out. |
| Home, End | Select the first or last item. |
| OK (Enter) | Calls `onPress` with the selected item. |

The buttons and dots are for the pointer: the remote never stops on them, and an arrow on one hands focus back to the viewport.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the selected item's ring is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

Hover a button or a dot to mark it and click it. Drag or swipe the viewport: on release it settles on the nearest item, and a flick, or a drag past a fifth of an item (50 CSS pixels at most), moves at least one. Past the first or the last item (without `loop`) it springs back; with `rubberBand` it gives less and less on the way. Tap an item to select it, the selected one to press it. The wheel steps through the items.

## Accessibility

The carousel is read with its label, the selected item and its place: `"Featured, Dune Sea, 2 of 5"`; a change the user makes is announced, autoplay's are not. The buttons read `"Previous"` and `"Next"`, the dots `"Go to item 3"`, the autoplay button `"Pause"` or `"Play"`. Autoplay stops while the carousel has focus, and the play/pause button stops it for good.

## Adapters

The chevrons and the play/pause icon are [Icons](/components/icon): they need the adapter's image extension, and draw empty boxes without it. Everything else works under every adapter.

## Theme tokens

`colors.muted` (behind an item), `ring`, `primary`, `mutedForeground`, `surface`, `surfaceForeground`; `radius.lg`, `full`; `spacing.sm`, `md`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
