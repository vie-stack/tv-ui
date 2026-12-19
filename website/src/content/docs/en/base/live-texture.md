---
title: Live Texture
description: A box that draws pixels the page makes itself, a canvas, a bitmap or a video, updated in place.
group: Base
order: 53
---

`LiveTexture` draws pixels your app makes or decodes: a 2D or WebGL canvas, an `ImageBitmap`, a video. The renderer draws them with the rest of the stage, so they clip, round their corners, fade and sit under menus like any other box. They are uploaded again only when you say they changed, into the same texture, and the texture is freed when the box goes. For a picture at an address, use [Image](/base/image).

## Import

```tsx
import { LiveTexture, createLiveSource } from "@tv-ui/base";
// or the subpath alone:
import { LiveTexture } from "@tv-ui/base/live-texture";
```

It needs the adapter's opt-in `liveTexture` extension:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { liveTexture } from "@tv-ui/adapter-solidtv/live-texture";

const { render } = await startSolidTV({ add: [liveTexture] });
```

On `@tv-ui/adapter-viestack` it is the same import from `@tv-ui/adapter-viestack/live-texture`, given to `startVieStack`. The app's own code does not change.

## Usage

<tv-preview name="base/live-texture/usage"></tv-preview>

```tsx
const canvas = document.createElement("canvas");
const preview = createLiveSource(canvas);

function draw(frame: number) {
  paint(canvas.getContext("2d")!, frame);
  preview.update();
}

<LiveTexture source={preview} width={960} height={360} radius={24} />;
```

`createLiveSource(pixels)` makes a source; `update()` says its pixels changed. Several calls before a frame make one upload, and a source nobody updates costs nothing per frame. One source in several boxes is one texture.

### Update on a change

Nothing here runs between two presses of OK: each press draws the canvas and calls `update()`.

<tv-preview name="base/live-texture/update"></tv-preview>

```tsx
const source = createLiveSource(canvas);

<Box direction="column" gap={32}>
  <LiveTexture source={source} width={960} height={240} radius={16} />
  <Button
    autofocus
    label="Step"
    onPress={() => {
      drawNext(canvas);
      source.update();
    }}
  >
    <Text>Step</Text>
  </Button>
</Box>;
```

### Fit

`fit` says how the pixels fill the box. With `"contain"` the box's `color` shows around them.

<tv-preview name="base/live-texture/fit"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <LiveTexture source={source} fit="contain" width={360} height={360} />
  <LiveTexture source={source} fit="cover" width={360} height={360} />
  <LiveTexture source={source} fit="fill" width={360} height={360} />
</Box>;
```

### Bitmaps and videos

Pass another bitmap to `update()` to swap it. The kit never closes a bitmap: close the old one yourself once another took its place.

```tsx
const frames = createLiveSource();

async function show(blob: Blob) {
  const old = frames.source as ImageBitmap | null;
  frames.update(await createImageBitmap(blob));
  old?.close();
}
```

A video needs no `update()`: it is followed while it plays, and a paused one costs nothing.

```tsx
const video = document.createElement("video");
video.src = "/clips/intro.mp4";
video.muted = true;
void video.play();

<LiveTexture source={video} width={1280} height={720} fit="cover" />;
```

### Nothing to show

<tv-preview name="base/live-texture/fallback"></tv-preview>

```tsx
<LiveTexture
  source={null}
  width={640}
  height={240}
  color="#262626ff"
  fallback={<Text>No preview yet</Text>}
/>;
```

## Props

Every [Box](/base/host#box) prop except `children`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `source` | `LiveSource \| LiveTextureSource \| null` | | The pixels: a source made with `createLiveSource`, or a canvas, an `OffscreenCanvas`, an `ImageBitmap`, a video or a loaded image as it is. `null` draws `fallback` and frees the texture. |
| `fit` | `"contain" \| "cover" \| "fill"` | `"contain"` | Show all of it, fill and crop, or stretch. |
| `live` | `boolean` | `true` for a video, else `false` | Uploads by itself, with no `update()`: a video at each frame it presents, anything else at every frame drawn. |
| `alt` | `string` | | What it shows, for your own labels. |
| `fallback` | `Element` | | Drawn with no source, or when the adapter draws no live textures. |

`createLiveSource(source?)` returns a `LiveSource`:

| Member | Description |
| --- | --- |
| `source` | The pixels now, or `null`. |
| `update(source?)` | The pixels changed; with an argument, they are another object's from now on (`null` for none). |
| `subscribe(listener)` | Calls `listener` after each `update()`; returns the function that stops it. Adapters use it. |

Give the box a `width` and a `height`: it does not take the size of its pixels.

## Focus and remote keys

None: a live texture is not focusable. To press it, put it in a [Button](/base/button).

## Mouse and pointer

None of its own: the focusable around it takes hover and clicks.

## Accessibility

It is not announced. Put what it shows in the `label` of the focusable around it.

## Adapters

The host contract's optional `LiveTexture` component draws a `LiveSource` (`HostLiveTextureProps`: `source`, `fit`, `radius` and the box's size); `useHasLiveTexture()` tells whether the adapter has one, and without it the `fallback` shows. `@tv-ui/adapter-solidtv/live-texture` and `@tv-ui/adapter-viestack/live-texture` add it, and behave the same: an update writes into the same GPU texture, a new size makes a new one, and the last box that shows a source frees it.

What the browser asks of the pixels:

- A WebGL canvas needs `preserveDrawingBuffer: true`, or an `update()` in the same task as its draw; its pixels are gone afterwards.
- Pixels from another site (an image or a video without CORS) cannot be uploaded: nothing is drawn.
- A 2D context takes CSS colors. [`tvApp`](/docs/new-app) turns `"#rrggbbaa"` literals into numbers for the renderer, the theme's too: pass a theme color through `numberToColor` from `@tv-ui/core` first (`context.fillStyle = numberToColor(theme.colors.primary)`).
- Draw the source at the size it shows at. A 4K canvas in a small box uploads all of its pixels at each update.

## Theme tokens

None. The styled [Live Texture](/components/live-texture) reads the theme.
