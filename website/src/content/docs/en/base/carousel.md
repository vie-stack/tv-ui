---
title: Carousel
description: Unstyled parts for a row or column of items seen through a viewport, one selected at a time.
group: Base
order: 46
---

`Carousel` shows items through a viewport and slides them so the selected one is in view: a hero banner, a rail of posters, a photo gallery. The viewport is a single focus stop: Left and Right (Up and Down when vertical) select the next item, OK presses it, and at an end the key passes on so focus can leave. A pointer drags or swipes the track, and taps select. The parts share one selection:

- `Carousel` holds the selection and draws a box around the parts.
- `CarouselContent` is the viewport: it clips the track and takes focus.
- `CarouselItem` is one item of the track.
- `CarouselPrevious`, `CarouselNext` and `CarouselPagination` are controls for the pointer.

## Import

```tsx
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPagination,
  CarouselPrevious,
  useCarousel,
} from "@tv-ui/base";
```

## Usage

<tv-preview name="base/carousel/usage"></tv-preview>

```tsx
const button = {
  width: 64,
  height: 64,
  radius: 32,
  color: "#262626ff",
  direction: "row",
  justify: "center",
  align: "center",
  alpha: 1,
  border: { width: 0, color: "#3b82f6ff" },
  $focus: { border: { width: 4, color: "#3b82f6ff" } },
  $disabled: { alpha: 0.3 },
} as const;

<Carousel
  count={titles.length}
  label="Featured"
  itemLabel={(i) => titles[i].title}
  width={1120}
  height={720}
>
  <CarouselContent width={1120} height={630} autofocus>
    <For each={titles}>
      {(t) => (
        <CarouselItem>
          <Image src={t.wide} width={1120} height={630} />
        </CarouselItem>
      )}
    </For>
  </CarouselContent>
  <CarouselPrevious x={24} y={283} style={button}>
    <Icon icon={chevronLeft} size={36} color="#fafafaff" />
  </CarouselPrevious>
  <CarouselNext x={1032} y={283} style={button}>
    <Icon icon={chevronRight} size={36} color="#fafafaff" />
  </CarouselNext>
  <CarouselPagination
    x={484}
    y={666}
    gap={12}
    markerSize={() => ({ width: 24, height: 24 })}
  >
    {(_, selected) => (
      <Box
        width={24}
        height={24}
        radius={12}
        color={selected() ? "#fafafaff" : "#525252ff"}
      />
    )}
  </CarouselPagination>
</Carousel>;
```

Put `CarouselContent` first: when focus enters the carousel it goes to the first focusable inside, and that should be the viewport. The previous and next buttons are disabled at the ends (without `loop`); the dots select their item on a click.

### Several items in view

<tv-preview name="base/carousel/multiple"></tv-preview>

```tsx
function Poster(props: { index: number; src: string }) {
  const c = useCarousel();
  const ring = () => c.focused() && c.selected() === props.index;
  return (
    <CarouselItem>
      <Image src={props.src} width={288} height={432} />
      {/* A border is drawn outside its box: inset by its width, it lines the poster's edge. */}
      <Box
        x={4}
        y={4}
        width={280}
        height={424}
        border={{ width: ring() ? 4 : 0, color: "#3b82f6ff" }}
      />
    </CarouselItem>
  );
}

<Carousel count={posters.length} label="Popular" width={1600} height={432}>
  <CarouselContent width={1600} height={432} perView={5} gap={40} autofocus>
    <For each={posters}>{(p, i) => <Poster index={i()} src={p.tall} />}</For>
  </CarouselContent>
</Carousel>;
```

`perView` fits that many items in the viewport (or set `itemSize` yourself). The track never slides past its end, so the last items are selected without it moving. [`useCarousel`](#usecarousel) tells an item whether it is selected and whether the carousel has focus, to draw a ring on the selected item.

### Centered, looping, autoplay

<tv-preview name="base/carousel/loop"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  defaultSelected={1}
  loop
  autoplay={2500}
  label="Trailers"
  width={1600}
  height={450}
>
  <CarouselContent
    width={1600}
    height={450}
    itemSize={800}
    gap={24}
    align="center"
    autofocus
  >
    <For each={titles}>
      {(t) => (
        <CarouselItem>
          <Image src={t.wide} width={800} height={450} />
        </CarouselItem>
      )}
    </For>
  </CarouselContent>
</Carousel>;
```

`align="center"` keeps the selected item in the middle with its neighbors peeking in. `loop` continues from the last item to the first and back. `autoplay` moves on every so many milliseconds, back to the first after the last; it pauses while the carousel has focus (`pauseOnFocus`), while it is dragged, and while `setPlaying(false)` from [`useCarousel`](#usecarousel) holds it.

### Vertical

<tv-preview name="base/carousel/vertical"></tv-preview>

```tsx
<Carousel
  count={titles.length}
  orientation="vertical"
  label="News"
  width={800}
  height={450}
>
  <CarouselContent width={800} height={450} autofocus>
    <For each={titles}>
      {(t) => (
        <CarouselItem>
          <Image src={t.wide} width={800} height={450} />
        </CarouselItem>
      )}
    </For>
  </CarouselContent>
</Carousel>;
```

Up and Down select; Left and Right pass on to the page.

## Props

### Carousel

Every [Box](/base/host#box) prop, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `number` | | Number of items. |
| `selected` | `number` | | The selected item, controlled. |
| `defaultSelected` | `number` | `0` | The item selected first, uncontrolled. Read once. |
| `onSelectedChange` | `(index: number) => void` | | Called with the item the user, or autoplay, selects. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Left/Right, or Up/Down. |
| `loop` | `boolean` | `false` | Continue past the ends. |
| `rubberBand` | `boolean` | `false` | Dragged past the first or the last item (without `loop`), the track gives less and less, as a phone's own pages do. |
| `autoplay` | `number` | | Moves on every this many milliseconds. |
| `pauseOnFocus` | `boolean` | `true` | Pause autoplay while the carousel has focus. |
| `label` | `string` | | Names the carousel: `"Featured"`. |
| `itemLabel` | `(index: number) => string \| undefined` | | Names an item: its title. |
| `onPress` | `(index: number) => void` | | Called on OK, or a tap on the selected item. |
| `autofocus` | `boolean` | `false` | The viewport takes focus when it mounts. |

### CarouselContent

Every [Focusable](/base/host#focusable) prop except `onPress` and `label`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | The viewport's size. |
| `itemSize` | `number` | the viewport's | One item's size along the axis. |
| `perView` | `number` | `1` | With no `itemSize`: how many items are in view. |
| `gap` | `number` | `0` | Space between items. |
| `align` | `"start" \| "center"` | `"start"` | Where the selected item sits. |
| `motion` | `Motion \| false` | 300 ms | How the track slides; `false` jumps. |
| `onDragChange` | `(dragging: boolean) => void` | | Hears `true` when a press starts dragging the track and `false` when it lets go, before the item changes. Never for a tap. |

### CarouselItem

Every [Box](/base/host#box) prop. Its size is the item size along the axis and the viewport's across it, unless you set `width` or `height`.

### CarouselPrevious, CarouselNext

Every [Focusable](/base/host#focusable) prop except `onPress`. They read `"Previous"` and `"Next"` unless `label` is set.

### CarouselPagination

Every [Box](/base/host#box) prop except `children`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `(index: number, selected: () => boolean) => Element` | | Draws the marker of an item. |
| `markerSize` | `(index: number, selected: boolean) => { width; height }` | | A marker's size: the area a click hits. |
| `markerLabel` | `(index: number) => string` | `"Item 3"` | Names a marker. |

### useCarousel

`useCarousel()` returns the nearest carousel's state, for items and controls of your own:

| Member | Type | Description |
| --- | --- | --- |
| `count()` | `number` | Number of items. |
| `selected()` | `number` | The selected item. |
| `select(index)` | `void` | Selects an item, as a key would. |
| `step(1 \| -1)` | `boolean` | Next or previous; `false` at an end without `loop`. |
| `canStep(1 \| -1)` | `boolean` | Whether `step` would move. |
| `focused()` | `boolean` | The viewport has focus. |
| `itemSize()` | `{ width; height }` | One item's size. |
| `playing()` | `boolean` | Autoplay is running. |
| `setPlaying(on)` | `void` | Pauses or resumes autoplay. |
| `focusViewport()` | `void` | Gives focus to the viewport. |
| `orientation()`, `loop()` | | As set on the carousel. |

## States

| Part | State | When |
| --- | --- | --- |
| `CarouselContent` | `$focus` | The carousel has focus. |
| `CarouselPrevious`, `CarouselNext` | `$disabled` | At the first or last item, without `loop`. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| Left, Right (Up, Down when vertical) | Select the previous or next item. At an end without `loop` the key passes on, so focus moves out. |
| Home, End | Select the first or last item. |
| OK (Enter) | Calls `onPress` with the selected item. |
| Arrows on a control or a dot | Give focus back to the viewport. |

## Mouse and pointer

- **Drag or swipe** the viewport to slide the track. On release it settles on the nearest item; a flick, or a drag past a fifth of an item (50 CSS pixels at most, however large the item), moves at least one item; a shorter drag springs back, and a flick back toward the start takes the drag back. Past the first or the last item (without `loop`) the track follows and springs back; with `rubberBand` it gives less and less on the way. A finger that moves up to 10 CSS pixels still taps. A pointer held still before it lets go flicks nothing.
- **Tap** an item to select it; tap the selected item to press it.
- A move mostly across the carousel is left to the page, so a touch can still scroll it.
- **Previous, Next and the dots** are pressed with a click.
- The **wheel** steps through the items, as the arrows do.

## Accessibility

The viewport is read with its label, the selected item and its position: `"Featured, Dune Sea, 2 of 5"`. A change from a key, a drag or a control is announced (`"Night City, 3 of 5"`); autoplay is not, so it does not talk over everything. Autoplay stops while the carousel has focus, and `setPlaying(false)` gives the viewer a way to stop it for good.

## Adapters

Built from `Focusable` and boxes, with JavaScript timers for autoplay: it works under every adapter.

## Theme tokens

None. The styled [Carousel](/components/carousel) reads the theme.
