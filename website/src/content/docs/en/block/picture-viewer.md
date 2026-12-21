---
title: PictureViewer
description: Pictures full screen, one at a time, turned with the remote's Left and Right, a finger's swipe, pinch and pan, or the mouse's drag and double click.
group: Block
order: 56
---

`PictureViewer` shows a gallery's pictures one at a time, each fitted in the stage with its shape kept, with a counter and a hint under it. On a TV, Left and Right turn to the picture before and after. With the adapter's `gestures` extension, a finger swipes from one picture to the next, pinches to zoom about the pinch, double-taps to zoom in at the point tapped and back, and pans a zoomed picture; the mouse drags, double-clicks, and zooms with Ctrl and the wheel (a trackpad's pinch). A close button shows to a finger and to the mouse.

## Import

```tsx
import { PictureViewer, type ViewerPicture } from "@tv-ui/block/picture-viewer";
// The fingers and the mouse: the adapter's gestures extension.
import { gestures } from "@tv-ui/adapter-solidtv/gestures";
```

The block is its own subpath, so an app that does not import it carries none of its code. The gestures are an extension of the adapter (`@tv-ui/adapter-solidtv/gestures` or `@tv-ui/adapter-viestack/gestures`): a TV app that leaves it out gets the keys alone and ships none of the touch code.

```tsx
// @tv-ui/adapter-solidtv
const { render } = createRendererWith([overlay, motion, gestures]);
// @tv-ui/adapter-viestack, or @tv-ui/app's starts
startVieStack(App, { extensions: [overlay, image, motion, gestures] });
```

## Usage

<tv-preview name="block/picture-viewer/usage"></tv-preview>

```tsx
const [index, setIndex] = createSignal(0);

<PictureViewer
  autofocus
  pictures={stills.map((s) => ({
    src: `${IMAGES}/w1280${s.path}`,
    zoomSrc: onTV ? undefined : `${IMAGES}/original${s.path}`,
    width: s.width,
    height: s.height,
  }))}
  index={index()}
  onIndexChange={setIndex}
  counter={(n, total) => `Picture ${n} of ${total}`}
  onClose={close}
/>;
```

Put it in a full-screen `Layer` (from `@tv-ui/base`) with a `trap` and an `onBack`, so Back closes it and the focus goes back to the card that opened it.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pictures` | `readonly ViewerPicture[]` | required | `{ src, width, height, zoomSrc?, label? }` per picture. `width` and `height` are the picture's own (only their ratio counts): its shape is known before it loads. |
| `index` | `number` | | The picture shown (controlled). |
| `defaultIndex` | `number` | `0` | The first picture when `index` is not set. Read once. |
| `onIndexChange` | `(index: number) => void` | | Another picture came to rest: a key, a swipe or a drag. |
| `onZoomChange` | `(scale: number) => void` | | The shown picture's zoom changed (1 is fitted), as it moves. |
| `onClose` | `() => void` | | The close button (shown to a finger and the mouse). Without it there is no button. |
| `closeLabel` | `string` | `"Close"` | What the close button announces. |
| `counter` | `(n, total) => string` | `"1 / 40"` | The counter before the hint. |
| `hints` | `ViewerHints` | | The hint's texts: `keys` (`"previous / next"`, after the arrows' icons), `close` (`"Back close"`), `touch`, `mouse`. A finger's or the mouse's hint, after the counter, wraps at the stage's width less its insets, each line centred, and the picture leaves room for every line: a long text in another language stays on a phone held upright. |
| `defaultInput` | `"keys" \| "touch" \| "mouse"` | `"keys"` while the focus look shows, else `"mouse"` | What the hint and the close button start for; a press or a key changes it. |
| `maxZoom` | `number` | `4` | The most a picture zooms. |
| `wheelZoom` | `boolean` | `false` | A plain wheel zooms about the pointer too, eased, as on a desktop's photo viewer; it never turns to another picture. For a desktop's mouse: leave it off on a TV and a touch screen. |
| `inset` | `number` | the side inset | Room on every side of a picture at rest (`sideInset`: 64 on a 1920 stage, less on a phone). |
| `width` | `number` | the stage's width | `useViewport()`. |
| `height` | `number` | the stage's height | |
| `autofocus` | `boolean` | | Takes the focus when it shows. |

## Gestures

| Input | What it does |
| --- | --- |
| A finger's swipe, the mouse's drag | The picture follows it, the next one beside it. Let go past a third of the width, or flicked, it turns; otherwise it springs back. Before the first and after the last, a rubber band holds it. |
| Two fingers | Zoom from 1× to 4× about the point between them; the picture follows them as they move. Past the limits a rubber band holds it, and it settles back when they lift. |
| A double tap, a double click | 2.5× at the point, or back to 1×. |
| One finger or the mouse on a zoomed picture | Pans it, its edges never inside the stage. A swipe turns only once the pan reaches the picture's edge, and a fling glides on. |
| Ctrl and the wheel (a trackpad's pinch) | Zooms about the pointer, and the page does not zoom. The plain wheel pans a zoomed picture. |
| The wheel, with `wheelZoom` | Up zooms in and down out about the pointer, from 1× to `maxZoom`, eased; what is under the pointer stays under it. It never turns to another picture. |

A finger's touches are read once a frame, a sample behind (core's `resample`, as a list's drag), so the picture moves evenly however a phone's browser spaces them. Turning to another picture resets the zoom.

## Loading

The pictures before and after the shown one are drawn just past the stage's edges (`pictureSpacing`), so the renderer has them when a swipe or a key brings them in: a turn never shows an empty box. A picture shows the skeleton color until it is in, and never again after: a zoom (a pinch, a double tap, Ctrl and the wheel) draws the picture already in larger, as a scale of its box, never at a new size, so the renderer never asks for it again in each frame of the zoom. Once the zoom rests, the renderer may draw it sharper at the size it shows, and swaps that in only once it is whole. A picture zoomed in loads its `zoomSrc` once, over the smaller one, which shows until it is in; leave `zoomSrc` out on a TV to keep its memory free.

## States

| State | Look |
| --- | --- |
| Close button `$focus` | The theme's focus fill (a button-like control: no ring, no scale). |
| Close button hovered, pressed | Its fill tinted; a finger's press tints it a step further. |
| Zoomed | The cursor turns `grab` over the picture. |

## Focus and remote keys

- **Left / Right** turn to the picture before and after, with a slide (at once under reduced motion). A held key goes on from the picture it reached.
- Every other key goes on to what holds the viewer: a `Layer`'s `onBack` closes it.
- The focus is on a box of no size that holds the keys; the close button takes a click or a tap.

## Mouse and pointer

With the adapter's `gestures` extension, the mouse drags between pictures, double-clicks to zoom, pans a zoomed picture and zooms with Ctrl and the wheel, or with the wheel alone where `wheelZoom` is set (a desktop app passes it for a fine pointer); the hint then says so, and the close button shows. Without the extension the pictures take no press, and the keys work as on a TV.

## Accessibility

The viewer announces the counter and the picture's `label`: "Picture 2 of 5, Dune Sea", again at each turn.

## Theme tokens

`colors.secondary` (the skeleton color, the close button's fill), `foreground`, `mutedForeground`; `typography.sm`; `spacing.xs`, `md`, `lg`, the side inset's steps; `radius.md`, `full`; the focus fill.
