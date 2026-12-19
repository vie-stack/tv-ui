---
title: Live Texture
description: A canvas, a bitmap or a video of the app's own, drawn in a box with the theme's look.
group: Component
order: 73
---

Shows pixels your app draws or decodes itself: a waveform, an editor's preview, a game, a video. The theme gives the corners and the fill behind them. Built on the base [Live Texture](/base/live-texture), whose page covers sources, bitmaps and videos in detail.

## Import

```tsx
import { LiveTexture, createLiveSource } from "@tv-ui/component";
// or the subpath alone:
import { LiveTexture } from "@tv-ui/component/live-texture";
```

Add the adapter's `liveTexture` extension to the app: `startSolidTV({ add: [liveTexture] })`, with `liveTexture` from `@tv-ui/adapter-solidtv/live-texture` (or `startVieStack` and `@tv-ui/adapter-viestack/live-texture`).

## Usage

<tv-preview name="component/live-texture/usage"></tv-preview>

```tsx
const canvas = document.createElement("canvas");
const preview = createLiveSource(canvas);

function draw(frame: number) {
  paint(canvas.getContext("2d")!, frame);
  preview.update();
}

<LiveTexture source={preview} width={960} height={360} />;
```

Draw whenever you like, then call `update()`. Nothing is uploaded between two updates.

### With controls

The buttons are kit components beside it on the same stage: the remote reaches them as usual.

<tv-preview name="component/live-texture/player"></tv-preview>

```tsx
const [playing, setPlaying] = createSignal(true);

<Box direction="column" gap={32} align="start">
  <LiveTexture source={source} width={1200} height={280} />
  <Box direction="row" gap={24} align="center">
    <Button autofocus onPress={() => setPlaying(!playing())}>
      {playing() ? "Pause" : "Play"}
    </Button>
    <Text fontSize={30}>Podcast, episode 12</Text>
  </Box>
</Box>;
```

### Corners

`radius` rounds the pixels themselves; the default is the theme's. The three boxes share one source, so one texture.

<tv-preview name="component/live-texture/round"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <LiveTexture source={source} width={320} height={320} radius={0} />
  <LiveTexture source={source} width={320} height={320} />
  <LiveTexture source={source} width={320} height={320} radius={160} />
</Box>;
```

## Props

Every [base Live Texture](/base/live-texture) prop, with the theme's defaults for `color` and `radius`:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `source` | `LiveSource \| LiveTextureSource \| null` | | The pixels: a source made with `createLiveSource`, or a canvas, an `OffscreenCanvas`, an `ImageBitmap`, a video or a loaded image as it is. `null` draws `fallback` and frees the texture. |
| `fit` | `"contain" \| "cover" \| "fill"` | `"contain"` | Show all of it, fill and crop, or stretch. |
| `live` | `boolean` | `true` for a video, else `false` | Uploads by itself, with no `update()`: a video at each frame it presents, anything else at every frame drawn. |
| `alt` | `string` | | What it shows, for your own labels. |
| `fallback` | `Element` | | Drawn with no source, or when the adapter draws no live textures. |
| `color` | `Color` | `colors.muted` | Behind the pixels: around them with `"contain"`, and while there are none. |
| `radius` | `number` | `radius.md` | The corners of the box and of the pixels. |

## Focus and remote keys

None: it is not focusable. To press it, put it in a [Button](/components/button) or a [Card](/blocks/card).

## Mouse and pointer

None of its own: the focusable around it takes hover and clicks.

## Accessibility

It is not announced. Put what it shows in the `label` of the focusable around it.

## Adapters

Needs the adapter's opt-in `liveTexture` extension; without it, `fallback` shows. An app that does not import it ships none of it. See [the base page](/base/live-texture#adapters) for what the browser asks of the pixels.

## Theme tokens

`colors.muted`, `radius.md`.
