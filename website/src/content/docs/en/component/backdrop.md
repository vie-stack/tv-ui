---
title: Backdrop
description: A frosted panel, what is drawn behind a box, blurred, with the theme's tint over it.
group: Component
order: 74
---

Draws a box as a blurred copy of what is drawn behind it, with a tint mixed over it: a menu or a sheet over a moving page that still reads. The theme gives the blur, the tint and the solid fill it draws where it cannot blur.

## Import

```tsx
import { Backdrop } from "@tv-ui/component";
// or the subpath alone:
import { Backdrop } from "@tv-ui/component/backdrop";
```

Add the adapter's `backdrop` extension to the app: `startSolidTV({ add: [backdrop] })`, with `backdrop` from `@tv-ui/adapter-solidtv/backdrop` (or `startVieStack` and `@tv-ui/adapter-viestack/backdrop`). Without it, `Backdrop` draws its solid fill.

## Usage

<tv-preview name="component/backdrop/usage"></tv-preview>

```tsx
<Box width={1200} height={480}>
  <PosterRow />
  {/* Behind the panel's content: a sibling drawn before it. */}
  <Backdrop width={420} height={480} radius={theme.radius.lg} />
  <Box width={420} height={480} direction="column" padding={32} gap={16}>
    <Button autofocus>Home</Button>
    <Button>Search</Button>
  </Box>
</Box>;
```

Put the content over it as a sibling drawn after it: what is drawn over the backdrop is sharp, and costs nothing to the blur.

## Props

Every [Box](/base/host#box) prop but `children`, and:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `blur` | `number` | the theme's `backdrop.blur`, else 28 | The blur in stage pixels: the Gaussian's standard deviation, as CSS `blur()` takes. |
| `tint` | `Color` | the theme's `backdrop.tint`, else `surface` at 65% | Mixed over the blur; its alpha is how much. |
| `color` | `Color` | `surface` | What the box draws where the blur is not: turned off, a GPU that cannot, an adapter without the extension. |
| `enabled` | `boolean` | `true` | Draws the blur, or `color`. Turn it off where it costs too much: a TV. |
| `onActive` | `(active, fallback) => void` | | Whether the blur is drawn, once known and each time it changes; `fallback` says why not for good: `"unsupported"` (no texture to draw into, or no extension), `"slow"` (the first blurs took more than 8 ms). |

## Theme

The theme's optional `backdrop` token: `{ blur?, tint?, scrim? }`. `scrim` is how much of `colors.overlay` a rail open over the page keeps while it is frosted (0.5 by default; see [Nav Layout](/blocks/nav-layout#rail-over-the-page)). Give each theme its own tint: a dark one darker, a light one lighter, about 60 to 70% of its `surface`.

## Cost

- The blur is drawn again only when what is drawn behind the box changes (something under it moves or changes, a list scrolls under it), or the box moves or changes size; while nothing behind it changes, it costs one textured box. What is drawn over it never makes it blur again.
- The textures are small: the blur works at a quarter of its step or less (a 360-wide panel with the default blur is 90 texels wide on a 1920 stage).
- An app that does not import `Backdrop` and the extension carries none of either.

## Where it falls back

The box draws `color` instead, for good, where the GPU cannot draw into a texture, where the first three blurs each take longer than 8 ms, or with `@js-stack/renderer`'s `subpixel`. On a TV, pass `enabled={false}`: a TV's GPU presents a changing canvas slowly enough that the blur is not worth it there.

On `@tv-ui/adapter-viestack` the quads behind the box are drawn again into a small texture before the frame; on `@tv-ui/adapter-solidtv` the canvas under the box is copied at the point where the box is drawn, then halved until it is small. Both give the same picture.
