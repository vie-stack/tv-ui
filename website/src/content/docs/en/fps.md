---
title: FPS counter
description: An opt-in FPS counter from @tv-ui/app/fps - the frames per second, the lowest rate and the longest frame, drawn by the renderer in a corner of the stage, on every adapter, turned on and off at runtime.
group: Guide
order: 1.6
---

`FpsMeter` from `@tv-ui/app/fps` shows how smoothly an app runs on the device in front of you: the frames per second over the last second, then the lowest rate and the longest frame over the last two seconds, and optionally a graph of each moment's longest frame. It is drawn by the renderer like the rest of the app (no page element), in a corner of the stage, above the app. It works on every adapter, and an app that does not import it carries none of its code.

<tv-preview name="app/fps/usage"></tv-preview>

## Usage

Put it last in the app's frame, so it draws above the screens. `enabled` turns it on and off at runtime and `position` moves it; both follow their props.

```tsx
import { createSignal } from "solid-js";
import { AppFrame } from "@tv-ui/app/frame";
import { FpsMeter } from "@tv-ui/app/fps";

const [showFps, setShowFps] = createSignal(
  new URLSearchParams(location.search).has("fps"),
);

render(() => (
  <AppFrame>
    <Home />
    <FpsMeter enabled={showFps()} position="top-right" />
  </AppFrame>
));
```

A settings screen can hold the choice the same way: a switch that calls `setShowFps`, saved where the app keeps its settings.

## What it shows

- **`60 fps`**: the frames per second over the last second, green from 55, amber from 30, red below.
- **`min 52 · 33.4 ms`**: the lowest rate of any quarter second, and the longest frame, over the last two seconds. A single long frame (a stutter while a rail scrolls, a picture decoded on the main thread) shows here even when the average stays high.
- **The graph** (`graph`): one bar per quarter second, its height that quarter's longest frame (the top is 50 ms), green within a 60 Hz frame, amber within two, red past. The bars sweep from left to right, with a gap after the newest.

<tv-preview name="app/fps/graph"></tv-preview>

The counter measures the frames the platform calls the app for: the adapter's frame clock when it has one (the `motion` extension's), the browser's animation frames otherwise. A frame that the app keeps busy (layout, a long effect, a picture's upload) makes the next one late, and the counter shows it.

## What it costs

Counting a frame is a few additions into arrays made once: no object is made per frame. The numbers change four times a second (`interval`), so the renderer draws one short text a few times a second, and the graph changes two bars at each report. Off, it draws nothing and runs no frame loop. It takes no focus and lets the pointer through.

In the bundle it adds about 1.1 KB gzipped, with the graph (the size check's `app-fps`, over `app-frame`); an app that does not import `@tv-ui/app/fps` pays nothing, which the size check enforces.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Shows the counter. Off, it draws nothing and runs no frame loop. Follows the prop. |
| `position` | `"top-left" \| "top-right" \| "bottom-left" \| "bottom-right"` | `"top-right"` | The corner it sits in. Follows the prop. |
| `inset` | `number` | `24` | Space between the panel and the stage's edges, in stage pixels. |
| `graph` | `boolean` | `false` | Adds the graph of each interval's longest frame. Read once. |
| `interval` | `number` | `250` | How often the numbers change, in milliseconds. Read once. |
| `window` | `number` | `2000` | How far back the lowest rate and the longest frame look, in milliseconds. Read once. |
| `onReport` | `(stats: FrameStats) => void` | | Called with each report (`fps`, `minFps`, `worstMs`, `lastWorstMs`), the same object updated in place: to log it or send it somewhere. |

The math is `createFrameMeter` in `@tv-ui/core`, a plain function: feed it `frame(time)` once per frame and read `stats` when it returns `true`, to build a counter of your own.

## Mouse and pointer

The counter is inert: a click or a tap over it reaches what is under it, and the mouse never hovers it. It holds no focusable, so the remote's keys never reach it.

## Adapters

| | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-viestack` |
| --- | --- | --- |
| Drawn by the renderer | yes | yes |
| Above the app (the adapter's `overlay`) | yes | yes |
| Without `overlay`: where it is put, last in the frame | yes | yes |
| Frames from the adapter's clock (`motion`), else the browser's | yes | yes |
