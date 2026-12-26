---
title: Swipe Pad
description: "A touch pad on a phone: a swipe moves the focus of another screen, a tap is OK."
group: Component
order: 78
---

`SwipePad` is a surface for a phone app that controls another screen: a swipe on it steps that screen's focus, a longer one by more, and a tap is OK. A faint arrow at each edge lights for the way a step went and a soft dot follows the finger. It is built on the base [Swipe Pad](/base/swipe-pad).

## Import

```tsx
import { SwipePad } from "@tv-ui/component/swipe-pad";
```

It is an opt-in subpath: an app that does not import it carries none of it.

## Usage

Swipe on the pad with a finger, or drag with the mouse. The square on the right moves by the steps.

<tv-preview name="component/swipe-pad/usage"></tv-preview>

```tsx
<SwipePad
  width={900}
  height={560}
  label="Touch pad"
  onStep={(direction) => sendKey(direction)}
  onPress={() => sendKey("ok")}
>
  <Text>Swipe to move, tap to choose</Text>
</SwipePad>;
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
| `children` | `Element` | | Drawn over the pad's middle: a line that says how to use it. |

Every other [Focusable](/base/host) prop goes to the pad.

## States

| State | What happens |
| --- | --- |
| idle | A `secondary` surface, the arrows faint. |
| swiped | The dot follows the finger and the arrow of the last step is lit. |
| disabled | No step and no press. Drawn at 40%. |

## Focus and remote keys

The arrows pass over the pad as over any control, and OK on it calls `onPress`. A swipe is for a finger, so do not show the pad where there is none (a TV).

## Mouse and pointer

With [usePointer](/base/pointer) running, a mouse that drags over the pad steps as a finger does, and a click presses it.

## Touch

Distances are counted in CSS pixels, so a step is as long on every phone. A cancel (the browser or a second finger takes the press) ends it with no tap. In an Android app, keep the system's back gesture off the pad's edges with `systemGestureExclusionRects`.

## Accessibility

Give a `label`. A swipe must not be the only way: keep arrow buttons the user can switch to, since a screen reader takes swipes for itself.

## Adapters

It works the same on both adapters and needs no extension of its own; add `touch` for fingers, and `image` for the arrows.

## Theme tokens

`colors.secondary`, `secondaryForeground`, `ring`; `radius.lg`; `spacing.sm`, `md`, `xl`; `typography.lg`; `motion.duration`, `motion.easing`.
