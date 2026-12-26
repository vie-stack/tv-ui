---
title: Icon
description: An unstyled vector icon, SVG or image, drawn at a size and tinted.
group: Base
order: 41
---

`Icon` draws a single-color vector icon (or an SVG or image of your own) at `size`, in `color`. The icon is rasterized once in white and tinted, so a color change, for example on focus, costs no new image. It can turn (`rotation`) and spin (`spin`).

## Import

```tsx
import { Icon } from "@tv-ui/base";
import { heart, play } from "@tv-ui/base/icons";
```

`@tv-ui/base/icons` holds the kit's 108 icons, each its own export, so an app ships only the ones it imports; see the styled [Icon](/components/icon#the-icon-set) for the list. Icons draw through the adapter's image module (see [Adapters](#adapters)).

## Usage

<tv-preview name="base/icon/usage"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={play} size={48} />
  <Icon icon={heart} size={48} color="#ef4444ff" fill />
  <Icon icon={star} size={48} color="#facc15ff" strokeWidth={1.5} />
  <Icon icon={loaderCircle} size={48} color="#a3a3a3ff" spin={800} />
</Box>;
```

### Icons of your own

An icon is `IconData`: `{ body, viewBox? }`, the SVG elements of a stroke icon on a 24-unit square (or `viewBox`). `iconSvg(icon, options)` from `@tv-ui/core` turns one into a complete SVG document, and `svgDataUrl(svg)` into an address, for a renderer of your own.

```tsx
const subtitles: IconData = {
  body: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 15h4M15 15h2"/>',
};

<Icon icon={subtitles} size={48} />;
```

`svg` draws an SVG document as it is, with its own colors; `src` draws an image file. Both keep their colors unless `color` is set.

## Props

Every [Box](/base/host#box) prop except `children` and `color`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `IconData` | | A vector icon. |
| `svg` | `string` | | A complete SVG document. |
| `src` | `string` | | An image file's address. |
| `size` | `number` | `24` | Width and height, in pixels. |
| `color` | `Color` | white | The icon's color (a tint). |
| `fill` | `boolean` | `false` | Fills the shapes too (with `icon`). |
| `strokeWidth` | `number` | `2` | Line width in the icon's units (with `icon`). |
| `rotation` | `number` | `0` | Radians, clockwise. |
| `spin` | `boolean \| number` | `false` | Turns for good: one turn per second, or per the given milliseconds. Read once. |
| `label` | `string` | | What it means, for your own labels. |

## Focus and remote keys

None: an icon is not focusable.

## Mouse and pointer

None of its own.

## Accessibility

An icon is not announced. An icon-only button needs a `label` of its own.

## Adapters

`Icon` draws through the host contract's optional `Image` component with `svg` set and the color as the tint, and spins with a `rotation` transition (part of [Box](/base/host#box) since this release). Under `@tv-ui/adapter-solidtv`, add the `image` module; the renderer rasterizes the SVG at the drawn size, so it stays sharp. Without image support, an icon is an empty box of its size.

## Theme tokens

None. The styled [Icon](/components/icon) reads the theme.
