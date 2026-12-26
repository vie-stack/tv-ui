---
title: Overscroll
description: An opt-in rubber band at a list's ends - a finger, a mouse's drag or a trackpad pulls a list past its start or end, empty room shows there, and it springs back when let go; a fling into an end bounces and settles.
group: Guide
order: 1.75
---

By default a list stops dead at its start and its end: a drag, a fling, a trackpad or a mouse wheel that reaches an end goes no further. The opt-in `overscroll` extension lets the pointer pull a list past its ends instead. The further it pulls, the less the list moves, up to a quarter of the list's view, and the room past the end shows empty. When the pointer lets go, the list springs back to its end, smoothly and without swinging past it. A fling that runs into an end bounces out a little and settles there.

<tv-preview name="app/overscroll/usage"></tv-preview>

## Usage

Add the extension once, beside the other extensions of the app's start. It rides on drag scrolling and the wheel, which `@tv-ui/app`'s starts turn on:

```tsx
import { overscroll } from "@tv-ui/adapter-viestack/overscroll";

const { render } = await startVieStack({
  add: [overscroll()],
});
```

Under `@tv-ui/adapter-solidtv`, import it from `@tv-ui/adapter-solidtv/overscroll` and add it to `startSolidTV`'s `add` the same way. Both adapters bounce the same way and pass the same shared specs.

To bounce lists only where a finger scrolls them, as a phone's own lists do, give `input: "touch"`; to add it only on a device with a touch screen, add it only there:

```tsx
import { hasTouch } from "@tv-ui/app";
import { overscroll } from "@tv-ui/adapter-viestack/overscroll";

const { render } = await startVieStack({
  add: hasTouch() ? [overscroll({ input: "touch" })] : [],
});
```

On a desktop a trackpad and a mouse's drag bounce; a mouse's wheel stops at the ends. To bounce everywhere but on a TV, whose remote never pulls a list anyway, and load nothing there:

```tsx
import { isTV } from "@tv-ui/app";

const { render } = await startVieStack({
  add: isTV()
    ? []
    : [(await import("@tv-ui/adapter-viestack/overscroll")).overscroll()],
});
```

## Options

| Option  | Type                 | Default | What it does |
| ------- | -------------------- | ------- | ------------ |
| `all`   | `boolean`            | `true`  | Every list bounces unless it says `overscroll={false}`. With `false`, only the lists that say `overscroll` bounce. |
| `input` | `"any" \| "touch"` | `"any"` | The pointers that pull a list past its ends: `"any"` is a finger, a pen, a mouse's drag and a trackpad; `"touch"` is a finger or a pen only, and a mouse and the wheel stop at the ends. |
| `limit` | `number`             | `0.25`  | The most a list goes past its end, as a share of its view. |

## Per list

A list's own `overscroll` prop overrides the app's:

```tsx
<List orientation="vertical" overscroll={false}>
  …
</List>;
```

`overscroll={false}` keeps a list at its ends; `overscroll` lets it bounce when the app's `all` is `false`. Without the extension, the prop does nothing.

<tv-preview name="app/overscroll/perList"></tv-preview>

## What it changes

- **Only the pointer.** A finger's or a mouse's drag (with drag scrolling on), its fling, and a trackpad pull a list past its ends. The remote's keys never do: on a TV a list scrolled by the focus stops at its ends as before, and a key puts a list that is past an end back at it at once. A mouse's wheel stops at the ends too.
- **A rubber band.** Past an end each pixel of the pull moves the list less: about half at first, then less and less, never past `limit` of the view. Let go, the list springs back on a critically damped spring in about half a second, on the adapter's frames, closer to its end every frame and never past it.
- **A fling.** A glide that runs into an end goes on past it at the speed it had, held to half the limit, and springs back.
- **A trackpad.** Scrolled past an end, the list follows the trackpad as a rubber band while the fingers move it. A page hears no release, only the momentum the system sends after it, events that get smaller and smaller: the list springs back as soon as they do, or once events stop, and the rest of that momentum moves nothing, so the list is never held stretched by it. A swipe whose momentum runs into an end bounces there once, as a fling does. A new push, a turn back or a pause starts a new gesture.
- **A mouse's wheel.** It stops at the ends, with no stretch and no bounce. A page is not told what made a wheel event, so the extension compares its pixels with its legacy delta (`wheelDelta`), which say the same only for a trackpad: a wheel comes in lines, or in notches of 120 beside pixels of the system's own. Two events in a row must be surely a trackpad's before a gesture pulls a list, and one that cannot be told apart stops at the ends as a wheel does. A mouse that scrolls by touch (Apple's Magic Mouse), or one whose own driver turns its wheel into a smooth scroll, sends what a trackpad sends and bounces as one.
- **Nested lists.** Only the list the pointer drags bounces. A drag goes to the innermost list along its axis, so a sideways pull at a rail's end bounces the rail and leaves the page where it is, and an upward drag over the rail bounces the page. A trackpad gesture stays with the list it began on, and so with one axis: the little it drifts across moves no other list; a new gesture over a list at its end goes on to the list around it, as without overscroll, and bounces the innermost one only when every list there is at its end.
- **Its end stays where it is.** Swipes that follow one another at an end, each pressed while the list springs back from the last, pull it from where it shows and let it spring back to the same end: they never take it further out, with `scrollPastEnd` on too (whose lists the keys run past their end).
- **One finger at a time.** The newest finger down drives, and a finger that rests gives way to one that moves, so a thumb resting on the glass, or landing before the other lifts, never holds the page still. When another finger takes over, the drag before it lets go there (a list past an end springs back) and nothing is pressed, so a list never follows two fingers or jumps from one to the other. A picture viewer's pinch still takes both.
- **The rest stays.** A list's scroll position as the focus memory, a scroll bar and the keys read it is at its end again as soon as it springs back; a drag that catches a list on its way back takes it over from where it shows. A dialog's or a sheet's drag to close, the navigation drawer's pull, a hero's swipe and a picture viewer's gestures are their own presses and do not bounce a list. Reduced motion turns it off.

## Size

It is its own module. An app that does not import it ships none of it, not a byte: drag scrolling and the wheel do not know it exists. It follows the same drags and wheels itself and moves a list only past an end, where drag scrolling holds it still. With it, an app grows by about 2.7 to 3 kB gzip, depending on the adapter.
