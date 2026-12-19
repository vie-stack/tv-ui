---
title: Progress
description: Unstyled progress bars and rings, with buffer, steps, an indeterminate loop and announcements.
group: Base
order: 16
---

`Progress` is an unstyled progress bar: a track with an indicator as wide as the task is far along. It can also show a buffer under the indicator (what a player has loaded ahead), split the bar into steps (a story, the steps of a setup) and loop while the progress is unknown. `ProgressCircle` shows the same value as a ring of dots, and `createProgress` is the state without any element, for a progress look of your own. None of them takes focus: a screen reader follows them through `label` and `announceEvery`.

## Import

```tsx
import {
  Progress,
  ProgressCircle,
  createProgress,
  type ProgressStateProps,
} from "@tv-ui/base";
```

## Usage

Give the bar a size and a look for its track and indicator. `value` runs from `min` (0) to `max` (100) and is clamped:

<tv-preview name="base/progress/usage"></tv-preview>

```tsx
<Progress
  label="Downloading"
  value={60}
  width={800}
  height={12}
  track={{ color: "#262626ff", radius: 999 }}
  indicator={{ color: "#3b82f6ff", radius: 999 }}
/>;
```

### A value that changes

When `value` changes the indicator grows over 300 ms (set `motion` for another duration or curve). `announceEvery={0.25}` has the screen reader read the progress at 25, 50, 75 and 100 percent, not on every change. Press OK to pause and resume:

<tv-preview name="base/progress/live"></tv-preview>

```tsx
<Progress
  label="Downloading"
  value={download.percent()}
  announceEvery={0.25}
  width={800}
  height={12}
  track={track}
  indicator={indicator}
/>;
```

### Buffer

`buffer` draws a second value under the indicator, in the same range, with its own look: what a video player has buffered ahead of the playhead.

<tv-preview name="base/progress/buffer"></tv-preview>

```tsx
<Progress
  label="Playback"
  value={position()}
  buffer={buffered()}
  width={1200}
  height={8}
  track={track}
  indicator={{ color: "#ef4444ff", radius: 999 }}
  bufferIndicator={{ color: "#a3a3a3ff", radius: 999 }}
/>;
```

### Steps

`steps` splits the bar into equal segments separated by `stepGap` (default 8), filled in turn: the segments of a story, or the screens of a setup.

<tv-preview name="base/progress/steps"></tv-preview>

```tsx
<Progress
  value={story.percent()}
  steps={5}
  stepGap={12}
  width={1200}
  height={8}
  track={track}
  indicator={{ color: "#fafafaff", radius: 999 }}
/>;
```

### Unknown progress

`indeterminate` loops a segment across the track (one loop per `period`, default 1600 ms) and reads "busy". While motion is reduced, the segment fills the track and pulses in place instead of moving. `animated={false}` holds it still and half lit (the second bar):

<tv-preview name="base/progress/indeterminate"></tv-preview>

```tsx
<Progress
  label="Connecting"
  indeterminate
  width={800}
  height={12}
  track={track}
  indicator={indicator}
/>;
```

### Progress ring

`ProgressCircle` draws `dots` (default 12) on a ring of `size` (default 96). They fill clockwise from the top as `value` goes up, the dot at the edge fading in, and chase each other while `indeterminate`. Its children are drawn in the middle:

<tv-preview name="base/progress/circle"></tv-preview>

```tsx
<ProgressCircle
  value={upload.percent()}
  size={160}
  dots={16}
  track={{ color: "#262626ff" }}
  indicator={{ color: "#3b82f6ff" }}
>
  <Text fontSize={36} color="#fafafaff">{`${upload.percent()}%`}</Text>
</ProgressCircle>;
```

### Your own look on `createProgress`

`createProgress(props)` returns the fraction (0 to 1), whether the progress is unknown and the text an announcer reads, and makes the `announceEvery` announcements. `valueText` replaces the percentage in that text:

<tv-preview name="base/progress/custom"></tv-preview>

```tsx
function Episodes(props: ProgressStateProps) {
  const state = createProgress(props);
  return (
    <Box direction="column" gap={16}>
      <Text fontSize={30} color="#fafafaff">
        {state.text()}
      </Text>
      <Box direction="row" gap={12}>
        {Array.from({ length: 8 }, (_, i) => (
          <Box
            width={96}
            height={54}
            radius={8}
            color={state.fraction() * 8 > i ? "#3b82f6ff" : "#262626ff"}
          />
        ))}
      </Box>
    </Box>
  );
}

<Episodes
  label="Season 1"
  value={watched()}
  max={8}
  valueText={(v) => `${v} of 8 episodes`}
/>;
```

## Props

### Shared by `Progress`, `ProgressCircle` and `createProgress`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | `0` | How far the task has gone, between `min` and `max`. Clamped; not a number counts as `min`. |
| `min` | `number` | `0` | Start of the range. |
| `max` | `number` | `100` | End of the range. An empty range (`max <= min`) shows 0. |
| `indeterminate` | `boolean` | `false` | The progress is unknown: the indicator loops and `value` is ignored. |
| `label` | `string` | | What the task is, read with the value: `"Downloading, 45 percent"`. |
| `valueText` | `(value, fraction) => string` | | Read in place of the percentage, e.g. `"3 of 10 files"`. |
| `announceEvery` | `number` | | Announces the progress each time it crosses a multiple of this fraction, and when it completes. Without it, nothing is announced. |

### `Progress`

Every [`Box`](/base/host#box) prop except `children` is accepted (the bar's place and size; `width` and `height` are required unless the bar grows in a flex line), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `track` | `BoxStyle` | | Look of the track, or of each segment with `steps`. The track clips the indicator. |
| `indicator` | `BoxStyle` | | Look of the indicator. |
| `buffer` | `number` | | A second value under the indicator, in the same range. |
| `bufferIndicator` | `BoxStyle` | | Look of the buffer. |
| `steps` | `number` | `1` | Equal segments, filled in turn. |
| `stepGap` | `number` | `8` | Space between segments. |
| `motion` | `{ duration, easing? }` | 300 ms, `ease-out` | How a change of `value` grows the indicator. None while motion is reduced. |
| `period` | `number` | `1600` | One loop of the indeterminate indicator, in milliseconds. |
| `animated` | `boolean` | `true` | `false` stops every animation: the indicator jumps, and an unknown progress shows a still, half-lit track. |

### `ProgressCircle`

Every `Box` prop except `children`, `width` and `height`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `number` | `96` | Width and height. |
| `dots` | `number` | `12` | How many dots make the ring. |
| `dotSize` | `number` | `size / 8` | Width and height of each dot. |
| `track` | `BoxStyle` | | Look of the dots not reached yet. |
| `indicator` | `BoxStyle` | | Look of the dots reached. |
| `period` | `number` | `1000` | One turn of the indeterminate ring. |
| `animated` | `boolean` | `true` | `false` holds the indeterminate ring still. |
| `children` | `Element` | | Drawn in the middle. |

### `createProgress(props)`

Takes the shared props and returns `{ fraction, indeterminate, text }`, three accessors. Call it during setup.

## States

| State | Look |
| --- | --- |
| determinate | The indicator is `value`'s share of the track wide; the buffer, when set, lies under it. |
| complete | The indicator fills the track. Announced once with `announceEvery`. |
| indeterminate | A segment loops across the track (a ring: the dots chase each other). |
| indeterminate, reduced motion | The indicator fills the track and pulses. |
| `animated={false}` | No animation: the indicator jumps to each value, an unknown progress is still and half lit. |

## Focus and remote keys

None of them takes focus or handles keys. To let the remote reach a progress (a downloads list), put it in a [Button](/base/button) whose `label` is `createProgress`'s `text()`, or announce it with `announceEvery`.

## Mouse and pointer

No pointer handling: hover and clicks pass through to what is under the bar. A bar the user drags to seek is a slider, not a progress.

## Accessibility

- `label` names the task; the announcer reads it with the value: `"Downloading, 45 percent"`, `"Installing, 3 of 10 files"`, or `"Connecting, busy"` while indeterminate.
- `announceEvery` reads milestones instead of every change, so the screen reader is not flooded; reaching 100 percent is always read.
- Motion follows the platform's reduce-motion setting (with `@tv-ui/adapter-solidtv/motion`) and the theme's `motion.reduced`: an unknown progress pulses in place, and value changes jump.

## Adapters

Works on every adapter: boxes, a clip and the adapter's frame clock. The indeterminate loop runs on `frames` when the adapter has it (with its `motion` extension) and on the browser's animation frames otherwise; a page with no loop running costs nothing. See [Host components](/base/host#motion).

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { motion } from "@tv-ui/adapter-solidtv/motion";

createRendererWith([motion]).render(() => <App />);
```

## Theme tokens

None: the look comes from `track`, `indicator` and `bufferIndicator`. A provided theme's `motion.reduced` reduces motion. The [styled Progress](/components/progress) takes its look from the theme.
