---
title: Spinner
description: An unstyled busy indicator, and createLoop for animations of your own.
group: Base
order: 17
---

`Spinner` is an unstyled busy indicator for work of unknown length: dots that light up in turn, on a ring or in a row. It draws only boxes and changes only their opacity, so it stays cheap on a TV's GPU. `createLoop` is the clock behind it (and behind Progress, Skeleton and Shimmer), for looping animations of your own.

## Import

```tsx
import { Spinner, createLoop, useReducedMotion } from "@tv-ui/base";
```

## Usage

From left to right: a ring that announces "Loading" when it appears, a row of three dots, a slower ring of twelve dots, and a still one (`animated={false}`):

<tv-preview name="base/spinner/usage"></tv-preview>

```tsx
<Spinner size={96} dot={{ color: "#fafafaff" }} label="Loading" speak />
<Spinner shape="dots" size={24} dot={{ color: "#fafafaff" }} />
<Spinner size={96} count={12} period={1400} dot={{ color: "#3b82f6ff" }} />
<Spinner size={96} animated={false} dot={{ color: "#a3a3a3ff" }} />
```

### Beside a text

<tv-preview name="base/spinner/inline"></tv-preview>

```tsx
<Box direction="row" gap={24} align="center">
  <Spinner size={40} dot={{ color: "#a3a3a3ff" }} />
  <Text fontSize={30} color="#a3a3a3ff">
    Loading channels…
  </Text>
</Box>;
```

### A loop of your own on `createLoop`

`createLoop(() => ({ period, running?, once? }))` returns the phase of a loop, from 0 to 1. Loops of the same period run in step, on one shared clock, which stops when no loop runs. Here a bar bounces from side to side:

<tv-preview name="base/spinner/loop"></tv-preview>

```tsx
function Bounce() {
  const phase = createLoop(() => ({ period: 1200 }));
  const x = () => (phase() < 0.5 ? phase() * 2 : 2 - phase() * 2) * 320;
  return (
    <Box width={400} height={16} radius={8} color="#262626ff" clip>
      <Box x={x()} y={0} width={80} height={16} radius={8} color="#3b82f6ff" />
    </Box>
  );
}
```

Check `useReducedMotion()` in a loop that moves things: it is true when the platform or the theme asks for less motion.

## Props

Every [`Box`](/base/host#box) prop except `children`, `width` and `height` (the spinner's place, opacity), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `shape` | `"ring" \| "dots"` | `"ring"` | Dots on a circle that chase each other, or a row of dots that light up in turn. |
| `size` | `number` | `64` | The ring's width and height, or the row's height. |
| `count` | `number` | 8 on a ring, 3 in a row | How many dots. |
| `dotSize` | `number` | `size / 6` on a ring, `size / 2` in a row | Width and height of each dot. |
| `dot` | `BoxStyle` | | Look of each dot (its color). |
| `period` | `number` | `1000` | One cycle, in milliseconds. |
| `label` | `string` | | What is loading. |
| `speak` | `boolean` | `false` | Speaks `label` when the spinner appears. |
| `animated` | `boolean` | `true` | `false` holds the dots still. |

### `createLoop(options)`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `period` | `number` | | One cycle, in milliseconds. |
| `running` | `boolean` | `true` | A stopped loop stays at phase 0 and leaves the clock. |
| `once` | `boolean` | `false` | One cycle from when it starts running, then phase 1. |

`options` is a function, read reactively. `useReducedMotion()` returns an accessor: the platform's setting (through the adapter) or the provided theme's `motion.reduced`.

## States

| State | Look |
| --- | --- |
| running | The lead dot is fully lit, the dots behind it fade; the lead moves one dot per `period / count`. |
| reduced motion | Every dot pulses together, so nothing travels around the ring. |
| `animated={false}` | Still: the first dot lit, the others at 40%. |

## Focus and remote keys

A spinner takes no focus and handles no keys. While it shows, keep focus on something the user can act on (a Cancel button), or on the screen's last focused control.

## Mouse and pointer

No pointer handling: hover and clicks pass through.

## Accessibility

- A spinner is silent unless `speak` is set: then `label` is spoken when it appears. Speak only for waits the user started or must know about, such as a screen that loads.
- When the work ends, say so (`useAnnounce()`), or move focus to the content that arrived.
- While motion is reduced the dots pulse in place instead of circling.

## Adapters

Works on every adapter. The loop runs on the adapter's `frames` (with its `motion` extension) or on the browser's animation frames; see [Host components](/base/host#motion).

## Theme tokens

None: the look comes from `dot`. The [styled Spinner](/components/spinner) uses the theme.
