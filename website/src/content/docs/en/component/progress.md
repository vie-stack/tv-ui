---
title: Progress
description: Styled progress bars and rings for downloads, installs, playback and setup steps.
group: Component
order: 26
---

`Progress` is a styled progress bar: a rounded track in the theme's secondary color with an indicator in the primary color, and a label and the value above it. `ProgressCircle` shows the same value as a ring of dots. Both are built on the base [Progress](/base/progress), which documents the state they share.

## Import

```tsx
import { Progress, ProgressCircle } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/progress/usage"></tv-preview>

```tsx
<Progress label="Downloading update" value={45} showValue />;
```

### A download

The indicator grows with the theme's motion when `value` changes. `announceEvery={0.25}` reads the progress at each quarter and at the end. Press OK to pause and resume:

<tv-preview name="component/progress/download"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Progress
    label="Downloading update"
    value={download.percent()}
    showValue
    announceEvery={0.25}
  />
  <Button variant="secondary" onPress={download.toggle}>
    {download.running() ? "Pause" : "Resume"}
  </Button>
</List>;
```

### Sizes

`size` sets the bar's thickness: `sm` 6, `md` 10 (default), `lg` 16 pixels. `width` defaults to 640.

<tv-preview name="component/progress/sizes"></tv-preview>

```tsx
<Progress size="sm" value={30} />
<Progress size="md" value={55} />
<Progress size="lg" value={80} />
```

### Colors

`color` replaces the indicator's color, for a state the bar stands for (storage almost full, a good signal):

<tv-preview name="component/progress/colors"></tv-preview>

```tsx
<Progress label="Storage" value={92} showValue color="#dc2626ff" />
<Progress label="Signal" value={70} showValue color="#22c55eff" />
```

### Counting items

With `max` and `valueText` the value reads as a count, on screen and for the screen reader:

<tv-preview name="component/progress/valueText"></tv-preview>

```tsx
<Progress
  label="Installing apps"
  value={installed()}
  max={10}
  showValue
  valueText={(v) => `${v} of 10`}
/>;
```

### Playback with a buffer

<tv-preview name="component/progress/buffer"></tv-preview>

```tsx
<Progress
  value={position()}
  buffer={buffered()}
  size="sm"
  width={1400}
  color="#ef4444ff"
/>;
```

### Steps

<tv-preview name="component/progress/steps"></tv-preview>

```tsx
<Progress value={story.percent()} steps={5} size="sm" width={1200} />;
```

### Unknown progress

<tv-preview name="component/progress/indeterminate"></tv-preview>

```tsx
<Progress label="Connecting to the network" indeterminate />;
```

### Progress ring

`ProgressCircle` sizes are `sm` 48, `md` 80 (default) and `lg` 120 pixels, or a number. `showValue` draws the percentage in the middle; children replace it.

<tv-preview name="component/progress/circle"></tv-preview>

```tsx
<ProgressCircle size="sm" value={uploaded()} />
<ProgressCircle size="md" value={uploaded()} />
<ProgressCircle size="lg" value={uploaded()} showValue />
<ProgressCircle size="md" indeterminate />
```

A small ring beside a status line:

<tv-preview name="component/progress/circleInline"></tv-preview>

```tsx
<Box direction="row" gap={24} align="center">
  <ProgressCircle size={40} dots={10} value={synced()} label="Syncing" />
  <Text fontSize={30} color="#a3a3a3ff">
    {`Syncing watch history, ${synced()}%`}
  </Text>
</Box>;
```

## Props

### `Progress`

Every [base Progress](/base/progress#props) prop except `track`, `indicator`, `bufferIndicator`, `height`, `color` and `style`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | | Text above the bar, also announced with the value. |
| `showValue` | `boolean` | `false` | The percentage (or `valueText`) at the end of the row above the bar. Hidden while indeterminate. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Thickness: 6, 10 or 16 pixels. |
| `color` | `Color` | `colors.primary` | Indicator color. |
| `width` | `number` | `640` | Width of the bar and its label row. |
| `value`, `min`, `max` | `number` | `0`, `0`, `100` | The value and its range. |
| `indeterminate` | `boolean` | `false` | Loops while the progress is unknown. |
| `buffer` | `number` | | A second value under the indicator. |
| `steps` | `number` | `1` | Equal segments filled in turn. |
| `valueText` | `(value, fraction) => string` | | Shown and read in place of the percentage. |
| `announceEvery` | `number` | | Announces each time the progress crosses a multiple of this fraction. |
| `animated` | `boolean` | `true` | `false` stops every animation. |

### `ProgressCircle`

Every [base ProgressCircle](/base/progress#progresscircle) prop except `track`, `indicator`, `size`, `color` and `style`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg" \| number` | `"md"` | 48, 80 or 120 pixels, or a size. |
| `showValue` | `boolean` | `false` | The percentage (or `valueText`) in the middle. |
| `color` | `Color` | `colors.primary` | Color of the dots reached. |
| `dots` | `number` | `12` | How many dots. |
| `children` | `Element` | | Drawn in the middle, in place of the value. |

## States

| State | Look |
| --- | --- |
| determinate | Track `colors.secondary`, indicator `colors.primary` (or `color`), fully rounded. A change of value animates over `motion.duration`. |
| buffer | `colors.mutedForeground` at 50% under the indicator. |
| indeterminate | A segment slides across the track; the value text is hidden. |
| reduced motion | The indeterminate indicator pulses in place; value changes jump. |

## Focus and remote keys

Progress takes no focus. Keep the remote on the controls around it (Pause, Cancel). To let the user land on a download in a list, make the row a [Button](/components/button) and give it a label with the progress.

## Mouse and pointer

No pointer handling: hover and clicks pass through.

## Accessibility

- The label and the value are read together: `"Downloading update, 45 percent"`, or `"Connecting to the network, busy"`.
- Use `announceEvery` for long tasks the user waits on: the screen reader hears milestones, not every step.
- The value is text on screen too (`showValue`), not color alone.

## Adapters

Works on every adapter. The indeterminate loop runs on the adapter's frame clock when it has one (`motion` from `@tv-ui/adapter-solidtv/motion`), otherwise on the browser's animation frames. Under `@tv-ui/adapter-solidtv`, the rounded corners draw through @solidtv/solid's default shaders (`registerDefaultShaders`).

## Theme tokens

`colors.secondary`, `primary`, `mutedForeground`, `foreground`; `radius.full`; `typography.fontFamily`, `sm` (the label row; `md` in a large ring); `spacing.xs`; `motion.duration`, `motion.easing`, `motion.reduced`.
