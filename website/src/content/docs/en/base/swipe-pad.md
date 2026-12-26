---
title: Swipe Pad
description: An unstyled touch pad that turns a finger's swipes into steps up, down, left and right.
group: Base
order: 57
---

`SwipePad` is a `Focusable` that takes the finger on it and calls `onStep` for the way it swipes. The page under it never scrolls meanwhile. It draws only its box. For the themed one, use the styled [Swipe Pad](/components/swipe-pad).

## Import

```tsx
import { SwipePad } from "@tv-ui/base/swipe-pad";
```

It is an opt-in subpath: an app that does not import it carries none of it.

## Usage

Swipe on the pad with a finger, or drag with the mouse. The square on the right moves by the steps.

<tv-preview name="base/swipe-pad/usage"></tv-preview>

```tsx
<SwipePad
  width={900}
  height={560}
  label="Touch pad"
  style={{ color: "#262626ff", radius: 24 }}
  onStep={(direction) => sendKey(direction)}
  onPress={() => sendKey("ok")}
  onPoint={setPoint}
/>;
```

## Steps

- The first step comes after 24 CSS pixels, so a short flick is one step; each further `step` pixels is one more.
- A finger that rests at the swipe's end repeats the step after 450 ms, slowly at first, then up to 11 times a second. It stops at once when the finger lifts.
- A swipe keeps its way while the thumb drifts. A clear turn takes the new way without lifting, and going back takes a `step` from the furthest point.
- If what takes the steps is slower than the finger, keep few of them waiting and drop them once `onPoint` gives `null`.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | The pad's size. Both are required. |
| `onStep` | `(direction, repeat) => void` | | Called for each step, `"up"`, `"down"`, `"left"` or `"right"`, and again (`repeat`) while the finger rests at the swipe's end. Required. |
| `onPress` | `() => void` | | Called on a tap, a click, or OK while the pad has the focus. |
| `onLongPress` | `() => boolean \| void` | | Called when a finger rests for half a second without a swipe; the release then presses nothing. Return `false` to make it a tap. |
| `step` | `number` | `64` | How far, in CSS pixels, the finger moves for each step after the first. A shorter one is more sensitive. |
| `onPoint` | `(point \| null) => void` | | Where the finger is, in the pad's stage pixels; `null` once it lifts. |

Every other [Focusable](/base/host) prop goes to the pad.

## States

| State | What happens |
| --- | --- |
| idle | The box in its `style`. |
| swiped | `onPoint` follows the finger, `onStep` steps. |
| disabled | No step and no press. |

## Focus and remote keys

The arrows pass over the pad as over any control, and OK on it calls `onPress`. A swipe is for a finger, so do not show the pad where there is none (a TV).

## Mouse and pointer

With [usePointer](/base/pointer) running, a mouse that drags over the pad steps as a finger does, and a click presses it.

## Touch

Distances are counted in CSS pixels, so a step is as long on every phone. A cancel (the browser or a second finger takes the press) ends it with no tap. In an Android app, keep the system's back gesture off the pad's edges with `systemGestureExclusionRects`.

## Accessibility

Give a `label`. A swipe must not be the only way: keep arrow buttons the user can switch to, since a screen reader takes swipes for itself.

## Adapters

It works the same on both adapters and needs no extension of its own; add `touch` for fingers.
