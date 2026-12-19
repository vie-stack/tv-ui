---
title: Spring scroll
description: An opt-in spring for the scroll the remote's keys give a list - a held key glides at an even speed instead of stopping and jumping per key on a slow TV, with a settle time an app sets once and a list can override.
group: Guide
order: 1.7
---

By default, each remote key that moves the focus scrolls its list with a 250 ms ease. On a fast device that looks smooth. On a slow TV a held key sends a new key before the last ease has finished: each ease starts again from rest, so the page stops, then jumps on, key after key.

The opt-in `springScroll` extension runs those scrolls on a spring instead. A new key sends the spring on to the new target with the speed it already has, so a held key glides at an even speed. Once the key is let go, the list comes to rest on the focused row without passing it.

## Usage

Add the extension once, beside the other extensions of the app's start. `settle` is how long one key's step takes to come to rest, in milliseconds:

```tsx
import { scrollMargin } from "@tv-ui/adapter-viestack/scroll-margin";
import { springScroll } from "@tv-ui/adapter-viestack/spring-scroll";

const { render } = await startVieStack({
  add: [scrollMargin, springScroll({ settle: 700 })],
});
```

Under `@tv-ui/adapter-solidtv`, import it from `@tv-ui/adapter-solidtv/spring-scroll` and add it to `startSolidTV`'s `add` the same way. Both adapters glide the same way and pass the same shared specs.

## Options

| Option   | Type                            | Default  | What it does |
| -------- | ------------------------------- | -------- | ------------ |
| `settle` | `number \| "soft" \| "firm"` | `"soft"` | How long one key's step takes to come to rest, in ms. `"soft"` is 700 (a slow, smooth glide), `"firm"` is 400 (a quicker stop). Longer is smoother on a slow TV; shorter follows the focus more closely. |
| `all`    | `boolean`                       | `true`   | Every list glides unless it says `springScroll={false}`. With `false`, only the lists that say `springScroll` glide. |
| `maxLag` | `number`                        | `400`    | How far, in pixels, a held key's scroll may trail the focus: the spring stiffens as the keys come faster, so the list keeps up and rests soon after the key is let go. About one row of a page; `Infinity` for no bound. |

## Per list

A list's own `springScroll` prop overrides the app's:

```tsx
<List orientation="vertical" springScroll={450}>
  …
</List>{" "}
// this page settles in 450 ms
<List springScroll="firm">…</List> // this rail settles in 400 ms
<List springScroll={false}>…</List> // this list keeps the 250 ms ease
<List springScroll>…</List> // glides with the app's settle, even with all:
false
```

Without the extension, the prop does nothing.

## What it changes

- **Only the remote's keys.** The spring runs only for scrolls a real key's focus change sends: pages, rails and grids. The wheel, a trackpad, a drag, a touch swipe, a scroll bar, a click, Back and `useFocus` scroll as before. Under reduced motion, or for a list with motion off, nothing changes either.
- **One key, one step.** Each key still moves the focus by one item. The spring has no catch-up jump: it bounds its own lag, so a held key never throws the page forward.
- **No overshoot.** A step comes to rest on its target and never passes it, so the focused row stays at its margin.
- **Long frames.** A frame much longer than the ones before it (a slow TV loading images) moves the spring on by at most 34 ms, or twice the recent frames' average, so the list does not jump: it moves no further than two frames would. On a TV whose every frame is long, the spring keeps to the clock instead of gliding in slow motion.
- **Held keys keep up.** While a key is held, the list trails the focus by at most `maxLag` (from the third frame of keys on), so on a slow TV it comes to rest about half a second after the key is let go, not seconds later.
- **Margins.** [Scroll margins](/base/list#scroll-margins) work as without the spring. In a page whose grid shows all its rows at once (a few rows of a `CardGrid`), the page keeps the focused row, not only the focused card, between its margins, moving as little as it takes, as it does for rails: a key to a row below or above them moves the page by one row and its gap, so the move into the grid, through it and out of it is one glide too; a key to a row already in full view (Up after Down, Down after Up) moves nothing and never moves the page the other way; Left and Right in a row never move it. A list that scrolls in a clip box shorter than its rows scrolls itself: the page brings the whole box in once and stays still.
- **The focused row in the middle.** With `scrollMargin`'s `align: "center"` the page glides to put each focused row, a rail or a grid's row, at the middle of the view ([Scroll margins](/base/list#scroll-margins)); a held key keeps up as without it.
- **The focus ring.** A focus mask (`focusMask()`) in a gliding page runs on the page's spring: the ring stays where it is on the screen while the rows glide under it, and moves only as far as the focused card's place changes ([Focus mask](/components/list)).
- **Lists that lay out.** When a row grows or a grid makes its rows while the list glides, the same spring sends it on to the new target.

## Size

It is its own module. An app that does not import it ships none of it: the adapter's core only calls one more hook when it scrolls. With it, an app on `@tv-ui/adapter-viestack` grows by about 1 kB gzip.
