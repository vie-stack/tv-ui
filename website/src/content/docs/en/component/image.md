---
title: Image
description: A styled image with a placeholder, a fallback, fitting and rounded corners.
group: Component
order: 60
---

`Image` draws a picture (a poster, a thumbnail, a banner, a logo) in a box of the size you give it. While the picture loads, the box shows the skeleton color (`skeletonColor(theme)`, the `colors.secondary` a [Skeleton](/components/skeleton) draws), never white; when it arrives it fades in with the theme's motion; when it cannot load, an image icon and the `alt` text take its place, so the layout never jumps. It is built on the base [Image](/base/image).

An image is not a focus stop. To make one pressable, put it in a focusable (see [Focusable posters](#focusable-posters)).

## Import

```tsx
import { Image } from "@tv-ui/component";
```

Images are drawn by the adapter's opt-in image module, added where the app is created (see [Adapters](#adapters)):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { image } from "@tv-ui/adapter-solidtv/image";

const { render } = createRendererWith([image]);
```

## Usage

<tv-preview name="component/image/usage"></tv-preview>

```tsx
<Image
  src="/images/aurora-wide.jpg"
  alt="Aurora: green lights over a mountain range"
  width={640}
  height={360}
/>;
```

### Fit

`fit` sets how the picture fills the box. `cover` (the default) fills it and crops the edges: thumbnails and posters. `contain` shows the whole picture inside the box: logos and diagrams. `fill` stretches it to the box:

<tv-preview name="component/image/fit"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <Image src="/images/panorama.jpg" fit="cover" width={360} height={360} />
  <Image src="/images/panorama.jpg" fit="contain" width={360} height={360} />
  <Image src="/images/panorama.jpg" fit="fill" width={360} height={360} />
</Box>;
```

### Aspect ratio

With a `width` and an `aspectRatio` (width over height), the box takes its height before the picture arrives, so the content around it keeps its place:

<tv-preview name="component/image/aspectRatio"></tv-preview>

```tsx
<Box direction="row" gap={40} align="start">
  <Image src="/images/ocean-wide.jpg" width={640} aspectRatio={16 / 9} />
  <Image src="/images/ocean-tall.jpg" width={240} aspectRatio={2 / 3} />
</Box>;
```

With a `width` and neither `height` nor `aspectRatio`, the height follows the picture's own proportions once it loads (see [Load events](#load-events)).

### Fallback

A picture that cannot load (a wrong address, the network) shows an image icon and, in a box at least 200 pixels wide, its `alt` text. Pass `fallback` to draw your own, such as the title; `showFallback={false}` leaves the skeleton-colored box:

<tv-preview name="component/image/fallback"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <Image
    src="/images/does-not-exist.jpg"
    alt="The poster could not load"
    width={480}
    height={270}
  />
  <Image
    src="/images/does-not-exist.jpg"
    width={480}
    height={270}
    fallback={
      <Box
        width={480}
        height={270}
        direction="row"
        justify="center"
        align="center"
      >
        <Text fontSize={40} color={theme.colors.mutedForeground}>
          Night City
        </Text>
      </Box>
    }
  />
</Box>;
```

`placeholder` draws something over the box while the picture loads, such as a title or a spinner.

### Corners, background and tint

`radius` rounds the corners of the picture itself (default `radius.md`; `0` for square). `color` is the box behind it, shown while it loads and around a `contain` picture (default the skeleton color): pass another color for one image, or `"#00000000"` for none. `tint` multiplies the picture's colors: white (the default) keeps them, gray mutes a logo:

<tv-preview name="component/image/look"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Image
    src="/images/forest-tall.jpg"
    width={240}
    height={360}
    radius={theme.radius.lg}
  />
  <Image src="/images/forest-tall.jpg" width={240} height={360} radius={0} />
  <Image
    src="/images/logo.png"
    fit="contain"
    width={240}
    height={120}
    color="#00000000"
  />
  <Image
    src="/images/logo.png"
    fit="contain"
    width={240}
    height={120}
    color="#00000000"
    tint="#737373ff"
  />
</Box>;
```

### Focusable posters

A row of posters is the most common screen of a TV app. Each poster is a [Focusable](/base/host#focusable) (or a base [Button](/base/button)) with the picture inside: the focusable takes focus and draws the ring; the picture fills it. Give the focusable the title as its `label`, since the picture says nothing to the announcer:

<tv-preview name="component/image/posters"></tv-preview>

```tsx
function Poster(props: { id: string; title: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Focusable
      label={props.title}
      onPress={props.onPress}
      width={240}
      height={360}
      style={{
        radius: theme.radius.md,
        border: { width: 0, color: theme.colors.ring },
        $focus: {
          border: { width: theme.focus.ringWidth, color: theme.colors.ring },
        },
      }}
    >
      <Image
        src={`/images/${props.id}-tall.jpg`}
        alt={props.title}
        width={240}
        height={360}
      />
    </Focusable>
  );
}

<List autofocus gap={32}>
  <For each={titles}>
    {(t) => <Poster id={t.id} title={t.title} onPress={() => play(t)} />}
  </For>
</List>;
```

### Gallery with selection

Thumbnails that change the main picture are controls: each is a focusable whose label names what it shows and says which one is selected:

<tv-preview name="component/image/gallery"></tv-preview>

```tsx
const [selected, setSelected] = createSignal(0);

<Box direction="column" gap={32}>
  <Image
    src={`/images/${titles[selected()].id}-wide.jpg`}
    alt={titles[selected()].title}
    width={800}
    height={450}
  />
  <List autofocus gap={24} selected={selected()}>
    <For each={titles}>
      {(t, i) => (
        <Focusable
          label={`Show ${t.title}${i() === selected() ? ", selected" : ""}`}
          onPress={() => setSelected(i())}
          width={144}
          height={81}
          style={{
            radius: theme.radius.sm,
            border: {
              width: i() === selected() ? 3 : 0,
              color: theme.colors.primary,
            },
            $focus: {
              border: {
                width: theme.focus.ringWidth,
                color: theme.colors.ring,
              },
            },
          }}
        >
          <Image
            src={`/images/${t.id}-wide.jpg`}
            width={144}
            height={81}
            radius={theme.radius.sm}
          />
        </Focusable>
      )}
    </For>
  </List>
</Box>;
```

### Load events

`onLoad` receives the picture's own size, `onError` the failure, and `onStatusChange` each status (`"empty"`, `"loading"`, `"loaded"`, `"error"`). Here the height follows the picture's proportions:

<tv-preview name="component/image/status"></tv-preview>

```tsx
const [size, setSize] = createSignal("Loading…");

<Box direction="row" gap={40} align="center">
  <Image
    src="/images/city-wide.jpg"
    width={480}
    onLoad={(s) => setSize(`Loaded: ${s.width} × ${s.height} px`)}
  />
  <Text>{size()}</Text>
</Box>;
```

A renderer may wait until a picture is on screen to load it, so a picture far off screen stays `"loading"` until it scrolls in.

## Props

Every [base Image](/base/image) prop, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `src` | `string` | | The picture's address: a URL, a path or a `data:` URL. |
| `width`, `height` | `number` | | The box's size. A picture does not size its box. |
| `alt` | `string` | | What the picture shows: drawn in the fallback, and kept for your own labels. |
| `fit` | `"cover" \| "contain" \| "fill"` | `"cover"` | How the picture fills the box. |
| `aspectRatio` | `number` | | Width over height: the height from `width` before the picture arrives. |
| `radius` | `number` | `radius.md` | Rounds the picture's corners. |
| `color` | `Color` | `skeletonColor(theme)` | The box behind the picture, shown while it loads. |
| `tint` | `Color` | white | Multiplies the picture's colors. |
| `svg` | `boolean` | `false` | The source is an SVG whose address does not end in `.svg` (a `data:` URL). |
| `placeholder` | `Element` | | Drawn over the box while the picture loads. |
| `fallback` | `Element` | an image icon and `alt` | Drawn when there is no picture. |
| `showFallback` | `boolean` | `true` | `false` drops the default fallback. |
| `fadeIn` | `Motion` | the theme's motion | How the picture fades in. |
| `onLoad` | `(size: { width: number; height: number }) => void` | | The picture loaded, with its own size. |
| `onError` | `(error: Error) => void` | | The picture cannot load. |
| `onStatusChange` | `(status: ImageStatus) => void` | | Each new status. |

## States

| State | Look |
| --- | --- |
| loading | The box in the skeleton color, with `placeholder` if given. The picture draws nothing until it is in, on every adapter: no white box. |
| loaded | The picture fades in over the box. |
| error, or no `src` | An image icon in `colors.mutedForeground`, and `alt` below it, or `fallback`. |

## Focus and remote keys

An image takes no focus and handles no keys. Put it in a focusable to press it with OK, as in [Focusable posters](#focusable-posters).

## Mouse and pointer

An image does not take hover or clicks itself; the focusable around it does, with [`usePointer`](/base/pointer) running: hover marks it, a click or a tap focuses and presses it.

## Accessibility

An image is not announced. Name what a pressable picture does in its focusable's `label` (`"Highlands"`, `"Show Night City, selected"`), not with a file name. A decorative picture needs nothing. The fallback keeps the box's size, so nothing around it moves when a picture fails.

## Adapters

`Image` draws with the adapter's optional `Image` host component. Under `@tv-ui/adapter-solidtv` that is the opt-in `image` module (`@tv-ui/adapter-solidtv/image`): a `<view src>` whose `fit` becomes the renderer's `resizeMode`, whose `tint` is the node's color, and whose load and failure come from the renderer's `loaded` and `failed` events. The renderer loads a picture once it is first on screen. Under `@tv-ui/adapter-viestack` the same `image` extension draws it; on both, nothing is drawn for the picture until it has loaded, so the box's color shows while it loads. Without the module, every Image shows its fallback, so an app that shows no pictures does not ship the module.

## Theme tokens

`colors.secondary` (the box, through `skeletonColor`), `mutedForeground` (fallback icon and text); `radius.md`; `motion.duration`, `motion.easing` (fade-in); `typography.fontFamily`, `sm` (fallback text); `spacing.xs`, `sm`.
