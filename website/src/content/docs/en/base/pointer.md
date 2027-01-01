---
title: Pointer
description: Turn on mouse, Magic Remote and touch input for every component.
group: Base
order: 14
---

`usePointer` turns on pointer input for the whole app: an LG Magic Remote, a desktop mouse, a trackpad or touch. The adapter supplies it: `@tv-ui/adapter-solidtv` hit-tests the node tree, and every tv-ui component is built to work with it. The remote keeps working exactly as before. The key focus and the pointer stay apart: hovering only marks what is under the pointer, and the focus moves only by a key, a click or a tap. An app that wants the focus to follow the pointer turns that on: see [Focus on hover](#focus-on-hover).

## Import

```tsx
import { usePointer } from "@tv-ui/base";
// or, with the styled kit:
import { usePointer } from "@tv-ui/component";
```

## Usage

Call it once, near the root of the app. With `@tv-ui/adapter-solidtv`, call it after @solidtv/solid's `useFocusManager`:

```tsx
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { useFocusManager } from "@solidtv/solid/primitives";
import { usePointer } from "@tv-ui/component";

const { render } = createRenderer();

render(() => {
  useFocusManager();
  usePointer();
  return <Home />;
});
```

Turn it on and off at runtime, for example from a setting:

```tsx
const [pointerOn, setPointerOn] = createSignal(true);

usePointer({ enabled: pointerOn });
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean \| () => boolean` | `true` | `false` turns the pointer off for the whole app. An accessor turns it on and off as it changes; while it is off no pointer listener is attached. |
| `root` | `HostNode` | the app's root node | The node whose subtree the pointer hit-tests, from a `ref` (an `ElementNode` under adapter-solidtv). |
| `throttle` | `number` | `100` | While the pointer moves, the hover look moves at most once per this many milliseconds. |
| `respectClipping` | `boolean` | `false` | Hit-test children drawn outside their parent's bounds. Only a box with `clip` cuts its subtree off. |

## What the pointer does

- **Hover** gives the focusable component under the pointer the `$hover` state, and nothing else: the focus stays where it was, and so does a [List](/base/list)'s `selected` item. The next arrow key moves on from the focus, wherever the pointer is. A real key also takes the hover look away (the cursor usually hides then); the next move of the mouse brings it back. The focused component shows its focus look alone while that look shows: hovered or not, it looks the same. While the adapter's [`focusVisible`](/docs/adapters) hides that look under the mouse, the focused component looks like any other, so it takes the hover look too (a button the screen gave the focus, a card a click focused); the next key shows its focus look alone again.
- **Click** focuses the component under the pointer and presses it, through the same path as Enter, as a click does in a desktop app: a [Button](/base/button) calls `onPress`, a [Toggle](/base/toggle), [Switch](/components/switch) or [Checkbox](/components/checkbox) flips. Each list around it selects it, so the next arrow key moves on from there. As on a web page, the button must go down and come up on the same component: a press that slips onto another one (a pointer remote that moves while its button is held) presses neither and leaves the focus where it was. A tap on a touch screen is a click. With the adapter's `touch` extension, a tap shows no hover look on the way (see [Touch](/components/scroll-bar#touch-phones-and-tablets)).
- **Press and drag** go to a component that takes them, such as an [Input](/base/input#touch-and-selection): a drag selects text, a tap edits, a long press selects a word. Anywhere else a swipe scrolls the page as usual; with the adapter's [`dragScroll`](/components/scroll-bar#drag-to-scroll), over a list whose items reach past where it shows (with a Scroll Bar or without one), it scrolls that list.
- **Press** gives the component a finger (or a pen) presses the `$active` state, as a phone's own controls show a press: 80 ms after the finger comes down on it (focused or not), so a scroll that starts at once never flashes it, and for 100 ms after a tap shorter than that. It goes, easing out over 150 ms, when the finger lifts, when the browser cancels the touch, and when the press turns into a drag or a swipe (past the tap's slop: 10 CSS pixels), which then presses nothing; a press that only stops a gliding list or lands on a scroll bar shows nothing. The mouse and the remote never give it, so a laptop with a touch screen shows it for a finger's tap and not for a click. A disabled component never shows it.
- **Wheel** sends arrow keys to whatever has focus, so it scrolls a list exactly as the remote does (the hover look stays). Wheel down and up are Down and Up; a sideways wheel or trackpad swipe is Right and Left. Wheel events within 250 ms come to one step. A list with a [Scroll Bar](/base/scroll-bar) (and the adapter's `scroll`) takes the wheel over it first and scrolls by pixels instead.
- **Cursor** takes its shape as on a web page: `pointer` over a component a click presses and over a [Scroll Bar](/base/scroll-bar), the page's own cursor anywhere else. With the adapter's `dragScroll`, it is `grab` over the rest of a list that drags and `grabbing` while it drags (see [Drag to scroll](/components/scroll-bar#drag-to-scroll)). A real key, or the mouse leaving the page, gives the page's own cursor back, so an app that hides the cursor in key mode with CSS keeps it hidden.
- **Disabled** components are not hit by the pointer: hovering one shows nothing and keeps the page's own cursor (not `pointer`), and clicking one does nothing.
- A node with `alpha` 0 is not hit either.

## Focus on hover

By default hovering moves no focus. On a TV with a pointer remote, an app may want the item under the pointer to be the focused one, with the same focus look the arrows give. That is the adapter's opt-in `hoverFocus` extension, off by default and the same on both adapters. It runs with the pointer (`usePointer`):

```tsx
import { render } from "@tv-ui/adapter-viestack";
import { hoverFocus } from "@tv-ui/adapter-viestack/hover-focus";

render(() => <App />, renderer, { extensions: [hoverFocus] });
```

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { hoverFocus } from "@tv-ui/adapter-solidtv/hover-focus";

const { render } = createRendererWith([hoverFocus]);
```

With `@tv-ui/app`, add it to the start. Leave out [`focusVisible`](/base/host#the-focus-look-under-the-pointer), which the starts turn on and which hides the focus look while the pointer is in use:

```tsx
import { startVieStack } from "@tv-ui/app/viestack";
import { hoverFocus } from "@tv-ui/adapter-viestack/hover-focus";

const { render } = await startVieStack({
  add: [hoverFocus],
  off: ["focusVisible"],
});
```

- **What it focuses:** the enabled component under the pointer. The lists around it select it, so the next arrow moves on from there, and it is announced as when the remote moves there. Over nothing that takes the focus, the focus stays where it was: it is never lost.
- **No scrolling:** the item takes the focus where it shows. A card cut by the edge of the screen stays cut, and no row or page moves. The next arrow scrolls as it always does.
- **Only a real move:** the pointer takes the focus when it moves to another place. A resting pointer never takes it back after an arrow, also when the page scrolls under it. The first event after the start only tells where the pointer is.
- **Left alone:** a drag (a button is held), a finger, what lies behind an open menu, and every component while text is being typed, since leaving the field would close the on-screen keyboard.
- **Never focused:** a component kept out of the remote's way, from which no arrow would lead on (the wordmark of a [Top Nav](/blocks/top-nav), a Back button), text that only scrolls, and a surface that only takes swipes. They still show their hover look, and a click works as before.
- **How often:** at most once per `throttle`.
- **With `focusVisible` on:** the focus still follows the pointer, but the item shows its hover look; the next key shows the focus look from there.
- **What follows the focus** follows the pointer too: a Top Nav with `activateOnFocus` opens the tab the pointer passes over.

An app that does not import it ships none of its code.

## Turning it off

- **App-wide:** do not call `usePointer`, or pass `enabled: false` (or an accessor that returns `false`).
- **Per component:** there is no per-component switch. Hover marks any focusable component under the pointer; a component leaves the pointer's reach only when it is disabled. To change or hide its hover look, give its style sheet a `$hover` of its own (`$hover: {}` shows nothing).

## Adapters

`usePointer` calls the adapter's `usePointer`. Under `@tv-ui/adapter-solidtv` it sets the `$hover` state on the node under the mouse and the canvas's CSS `cursor` (in the same throttled hover step, and only when the cursor changes), focuses and presses on a click, turns the wheel into the arrow keys, and follows mouse and touch presses for a `Focusable` with `onPointerDown`; it needs `useFocusManager` running. Its opt-in `touch` extension (`@tv-ui/adapter-solidtv/touch`) drops the mouse events a browser makes up after a tap, so a touch never hovers or sets a cursor, and gives the canvas every gesture (no page pan or zoom). Under `@tv-ui/adapter-viestack` it listens to the canvas's pointer events; in a browser without them (Chrome before 55, such as LG webOS 4's Chrome 53) it listens to the mouse events instead, never to both, so hover, clicks, drags and the cursor work there too. The test adapter records the options and does nothing else.

## Accessibility

Hovering announces nothing: only focus is announced, and hovering does not move it (with [`hoverFocus`](#focus-on-hover) it does, and the item is announced). A click focuses the component, so it is announced as when the remote moves there.

## Theme tokens

Under a [theme](/components/theme), every `Focusable` whose style sheet has no `$hover` of its own gets the theme's hover look: its background changes, and nothing else. Its fill (`color`) is tinted 12% toward `colors.foreground` (toward `colors.background` for a fill already near the foreground), and a clear fill, or none, becomes a faint foreground; no ring or border is drawn, so nothing moves or resizes, and a control's own border (a field's frame) stays as it is. The tint is lighter than the focus fill, so a hovered item never looks focused, in the dark and the light theme. Buttons, chips, tabs, nav items, list rows, icon buttons and fields all take it. Rows inside a panel (a Menu's items, an Input's edit menu, Tree View and Accordion rows) give their own faint fill the same way. Pictures (a card's artwork, the hero's thumbnails) dim a step (a card's image tinted 12% darker, a thumbnail at 88%), with no ring. An app that wants an outline instead sets the theme's `focus.hover` to `hoverOutline` (from `@tv-ui/core`, or `@tv-ui/component`; an opt-in import, so an app without it carries none of its code): the hover ring then shows outside every control, an outer ring like the focus ring, `focus.ringOffset` away with its corners following the box's radius, thinner (half its width, at least 1 pixel) and lighter (`colors.hover`, else `colors.foreground` at 40%); a control with its own border inside its edge turns that border `colors.mutedForeground` at the same width instead, and pictures take the ring tight to the image. `focus.hover` may also be a function of your own: from a control's base `color` and `border`, its `$hover` look and the base values it goes back to. Without a theme, or before `usePointer` runs, there is no default hover look: an app without a pointer carries none of its code.

The press look comes with the adapter's `touch` extension (which `@tv-ui/app` turns on on any touch screen), for a finger or a pen only; without it nothing shows and the app carries none of its code. It looks as a phone's own controls show it: every `Focusable` whose style sheet has no `$active` of its own has its fill tinted, while a finger presses it, 24% toward `colors.foreground` (toward `colors.background` for a light fill; `colors.pressed` when the theme sets it), a step stronger than the hover's 12%, and a clear fill becomes a faint foreground. Cards, avatars and the hero's thumbnails darken their picture under black at that amount (24%), in a dark and a light theme alike, with no frame. The look shows 80 ms after the finger comes down (`PRESS_DELAY`), so a scroll that starts at once never flashes it; a drag, a swipe, a second finger or a cancel takes it off, and it eases out over 150 ms (`PRESS_FADE`) once the finger lifts. A tap shorter than the delay still shows it for 100 ms (`PRESS_TAP`). The mouse (a desktop, a laptop's touchpad, a TV's pointer remote) and the remote's OK never show it: each press is judged by what pressed, so a laptop with a touch screen shows it for a finger's tap and not for a click. Nothing scales or moves, and no ring is drawn; a focused control keeps its focus fill. Give a style sheet its own `$active` to change it (`$active: {}` shows nothing); a theme's `focus.pressTint: 0` turns it off everywhere, and `focus.pressAlpha` also fades the whole control.
