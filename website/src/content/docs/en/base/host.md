---
title: Host components
description: Box, Text and Focusable, the parts every component is built from, drawn by the adapter you choose.
group: Base
order: 9
---

tv-ui does not draw anything itself. Every component is built from a few **host components**, and an **adapter** draws them with a TV UI library: `@tv-ui/adapter-solidtv` draws them with @solidtv/solid and @solidtv/renderer. Use the host components for your own layouts too, and the same screen runs on any adapter. See [Adapters](/docs/adapters) for the contract and for writing one.

## Import

```tsx
import {
  Box,
  Text,
  Focusable,
  HostProvider,
  useHost,
  useAnnounce,
  useFocus,
} from "@tv-ui/base";
```

`@tv-ui/component` re-exports them, so the styled kit alone is enough.

## Usage

```tsx
<Box direction="row" align="center" gap={24} padding={[16, 24]}>
  <Box width={64} height={64} radius={12} color="#3b82f6ff" />
  <Text fontSize={30} color="#fafafaff">
    Now playing
  </Text>
</Box>;
```

An adapter is set once, at the root. `createRenderer` from `@tv-ui/adapter-solidtv` does it for you; to do it by hand, wrap the app in `HostProvider`:

```tsx
import { solidtv } from "@tv-ui/adapter-solidtv";

<HostProvider adapter={solidtv}>
  <App />
</HostProvider>;
```

## Box

A rectangle: layout, fill, border, opacity, scale, state styles and transitions.

| Prop | Type | Description |
| --- | --- | --- |
| `x`, `y` | `number` | Position in the parent, in stage pixels (1920x1080). Ignored on the main axis inside a `direction` parent. |
| `width`, `height` | `number` | Size in pixels. |
| `direction` | `"row" \| "column"` | Lays the children out in one line along this axis. Without it, children sit at their own `x` and `y`. Read once. |
| `gap` | `number` | Space between children in the line. |
| `padding` | `number \| [vertical, horizontal] \| [top, right, bottom, left]` | Space inside the box. |
| `justify` | `"start" \| "center" \| "end" \| "space-between"` | Placement of the children along the line. |
| `align` | `"start" \| "center" \| "end"` | Placement of the children across the line. |
| `grow` | `number` | Share of the parent line's free space; 0 keeps the box's own size. |
| `color` | `Color` | Fill, an 8-digit `#rrggbbaa` string. |
| `colorEnd`, `gradient` | `Color`, `"vertical" \| "horizontal"` | With `colorEnd`, the box is a gradient from `color` (top, or left when `gradient` is `"horizontal"`) to `colorEnd` (bottom or right), drawn by the renderer on the box's one quad: one node, no bands. A fade into a background starts from the background at alpha 0 (`withAlpha(background, 0)`), not `"#00000000"`. Props of the box, not of its style sheet; `gradient` is read once. |
| `radius` | `number` | Corner radius in pixels. |
| `border` | `{ width, color, offset? }` | Border inside the box. With `offset`, an outer ring: drawn outside the box, `offset` pixels from its edge, its corners following `radius`; it takes no space and moves nothing (a clipping parent still cuts it). The focus ring is one (`focusRing(theme)`). |
| `alpha` | `number` | Opacity, 0 to 1. |
| `scale` | `number` | Uniform scale about the center. |
| `rotation` | `number` | Rotation about the center, in radians, clockwise. |
| `clip` | `boolean` | Cuts the children off at the box's bounds. |
| `hidden` | `boolean` | Hides the box and its children. |
| `style` | `BoxStyle` plus `$focus`, `$pressed`, `$disabled` | The base look and one override per state. |
| `states` | `{ $pressed?, $disabled? }` | States set from outside. `$focus` belongs to the focus engine. |
| `transition` | `{ x?, y?, width?, height?, scale?, rotation?, alpha?, color?: { duration, easing? } }` | Animates a property when it changes. `easing` is a [named curve or a cubic](/base/theme#easing). |
| `smooth` | `boolean` | For a box you move a little on every frame (a line of text that runs): what it carries is drawn to a fraction of a pixel, so a slow move takes even steps, and text in it is sharp again once it holds still. Set it only while the box moves: under `@tv-ui/adapter-viestack` it takes one of 63 layers. Read once. |
| `onLayout` | `(layout: { x, y, width, height }) => void` | Called with the box's position in its parent and its size after each layout that changes them. |
| `ref` | variable or `(node) => void` | Receives the adapter's node (an `ElementNode` under adapter-solidtv). |

A value resolves in this order, the last one that is set winning: the base `style`, then props set directly, then the override of each state the box is in (`$focus`, `$pressed`, `$disabled`). Give every key a state sets a base value in `style`: leaving the state restores the key from there.

The layout is the subset every TV renderer shares: one line per box (no wrapping), no percentages, translate, uniform scale and rotation only, rectangular clips.

## Text

One run of text.

| Prop | Type | Description |
| --- | --- | --- |
| `x`, `y` | `number` | Position in the parent. |
| `width` | `number` | Wraps the text at this width. |
| `maxLines` | `number` | With `width`, at most this many lines; the last one is cut short with `…`. |
| `truncate` | `"char" \| "word"` | How the last line is cut, with the adapter's `truncate` extension: `"char"` (its default) keeps every character that fits before `…`, `"word"` ends it after its last whole word. See [Cutting text](#cutting-text). |
| `fontFamily`, `fontSize`, `lineHeight` | `string`, `number`, `number` | Load the font as your adapter requires. |
| `fontWeight` | `400 \| 500 \| 600 \| 700` | The face the text draws in: 400 (the default) regular, 500 medium, 600 semibold, 700 bold. See [Font weights](#font-weights). |
| `color` | `Color` | Text color. |
| `alpha` | `number` | Opacity. |
| `children` | `string` | The text. |

### Font weights

A `Text` with a `fontWeight` draws in that face of its family once the app has loaded it, and tells the adapters so with `addFontFace(family, weight)` (`@tv-ui/app`'s starts do it for the faces of `weights`, see [Fonts](/docs/new-app#fonts)). A weight whose face is not loaded draws in the nearest lighter face that is, else the regular one (`fontFace(family, weight)`): the text always shows, in the same face on both adapters, never in a bold the browser makes up from the regular face. `useMeasureText()` takes the same `fontWeight`, and the `truncate` extension cuts a text in the face it draws in, so a semibold title wraps and ends where it shows.

Under `@tv-ui/adapter-solidtv`, @solidtv/renderer knows a font by its family name alone, so a face of another weight is loaded as its own family, the family's name and the weight (`faceFamily("Geist", 600)`: `"Geist600"`, as @solidtv/solid names it), and the adapter gives a text that name. Under `@tv-ui/adapter-viestack`, every face is a web font of the family with its `weight`, and the adapter gives the renderer's Canvas2D text the weight (its text caches are kept by the font, weight included).

```tsx
<Text fontWeight={600} fontSize={40}>
  Sonic the Hedgehog 4
</Text>;
```

### Cutting text

A text longer than its `maxLines` ends its last line with `…`. Without help, the renderer ends that line after its last whole word, which can leave a wide gap before the edge: `A Charlie Brown…` on a card that has room for `A Charlie Brown Chri…`. The adapter's opt-in `truncate` extension cuts there instead: every line but the last breaks between words, and the last keeps every character that fits before `…`, with no space left before it. The cut is measured with the renderer's own font (`measureText`), by binary search: about a dozen measurements for a title, made when the text, the font, the width or `maxLines` changes, never per frame. It never splits a character: a Vietnamese letter keeps its accents, precomposed or combining, and an emoji stays whole.

`@tv-ui/app`'s starts turn it on (`off: ["truncate"]` leaves it out). Without `@tv-ui/app`, add it like any extension:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { truncate } from "@tv-ui/adapter-solidtv/truncate";

createRendererWith([truncate]).render(() => <App />);
```

On `@tv-ui/adapter-viestack`, import it from `@tv-ui/adapter-viestack/truncate` and pass it in `extensions`. A Text with `truncate="word"` keeps the renderer's cut after a whole word. A title that scrolls while it is focused (a marquee) shows its whole text; the cut applies to the text at rest.

## Image

An optional component: a `Box` that also draws a picture. [Image](/base/image) and [Icon](/base/icon) draw through it; `useHasImages()` tells whether the adapter has one. Under `@tv-ui/adapter-solidtv` it comes with the opt-in `image` module: `createRendererWith([image])`, or `extendAdapter(solidtv, image)`.

| Prop | Type | Description |
| --- | --- | --- |
| `src` | `string` | The picture's address: a URL, a path or a `data:` URL. |
| `fit` | `"fill" \| "contain" \| "cover"` | How it fills the box: stretched, whole, or cropped. |
| `svg` | `boolean` | The source is SVG, drawn sharp at the box's size. |
| `color` | `Color` | Multiplies the picture's colors; white draws it as it is. |
| `onLoad` | `(size: { width, height }) => void` | Loaded, with the picture's own size. |
| `onError` | `(error: Error) => void` | Cannot load. |

## Focusable

A `Box` that takes focus: Enter, or a pointer click, calls `onPress`. [Button](/base/button) is a `Focusable`; its page documents the props (`onPress`, `disabled`, `label`, `autofocus`, `onFocusChange`). More props let a control take keys, presses and drags itself, as [Input](/base/input) does:

| Prop | Type | Description |
| --- | --- | --- |
| `onKeyDown` | `(e: HostKeyEvent) => boolean \| void` | Every key while focused, before the adapter acts on it. `e.key` is the key's name (`"a"`, `"ArrowLeft"`, `"Enter"`; a remote's Back key is `"Back"`), with `shift`, `ctrl`, `alt`, `meta` and `repeat`. Return `true` to consume the key: no press, no focus move. |
| `onPointerDown` | `(e: HostPointerEvent) => boolean \| void` | A press (a mouse button goes down, a finger touches), with `x` and `y` in the node's own coordinates, `clicks` (1, 2 or 3 for a double or triple click or tap), `shift`, optional `ctrl`, `alt`, `meta`, `button`, `buttons`, and `pointerType` (`"mouse"`, `"touch"` or `"pen"`). Return `true` to take the press: `onPress` is not called, and the moves and the release follow. |
| `onPointerMove` | `(e: HostPointerEvent) => boolean \| void` | The press it took moves, even outside the node. Return `true` to keep the move: a touch then does not scroll the page, and hover does not mark other nodes. |
| `onPointerUp` | `(e: HostPointerUpEvent) => void` | The press it took ends; `canceled` is `true` when the platform took it away (a pinch, a scroll, the window losing focus). |
| `skipFocus` | `boolean` | For a control of the pointer alone (a label that opens its field, a logo that leads home): the arrows pass it, a click still presses it. |
| `cursor` | `string` | Optional CSS cursor shown on the canvas while a pointer hovers this node (e.g. `"pointer"`, `"text"`, `"col-resize"`, `"row-resize"`, `"ew-resize"`, `"grab"`). |
| `href` | `string` | The address it leads to, which makes it a link. The app's [Context Menu](/base/context-menu) reads it on a right click, and the adapter's `links` extension does the rest: a middle click or Ctrl/Cmd+click opens it in a new tab, Shift+click in a new window, and the [link chip](/base/link#the-link-chip) shows it under the pointer. OK and a plain click still call `onPress`. [`Link`](/base/link) sets it; a card that is a link may too. |
| `onContextMenu` | `(e: HostPointerEvent) => boolean \| void` | A right click on it, at the point pressed. Return `true` to take it: the platform's own menu is not shown. A touch's long press is not one. Only with an adapter that reports right clicks (`rightClick` in `@tv-ui/adapter-solidtv`). |
| `onHover` | `(e: HostPointerEvent \| null) => void` | A pointer hovers it without pressing, at a point in its own coordinates; `null` when the pointer leaves. Only with an adapter that reports hovering (`hover` in `@tv-ui/adapter-solidtv`). |

## Services

| Function | Description |
| --- | --- |
| `useAnnounce()` | Returns `(message, { interrupt? }) => void`, which speaks through the platform's screen reader when one is on. Call it during setup and keep the function. |
| `useFocus()` | Returns `(node) => void`, which moves focus to a node from a `ref`. |
| `usePointer(options?)` | Turns on pointer input; see [Pointer](/base/pointer). `ignoreTarget: externalTarget()` leaves the pointer, the wheel and the keys over the page's own DOM elements to them ([DOM beside the canvas](/docs/new-app#dom-beside-the-canvas)). |
| `useMeasureText()` | Returns `(text, { fontFamily?, fontWeight?, fontSize? }) => number`, the width of a run of text as the adapter draws it. |
| `useTextInput()` | Returns `(session) => handle \| null`, which opens the platform's text entry (the on-screen keyboard, input methods, paste) for a field that starts editing. A session's `rect()` gives the caret's place in the focused component's own pixels: with the adapter's `desktop` extension, an input method's candidates open beside it. See [Input](/base/input#adapters). |
| `useCursor()` | Returns `(cursor?: string) => void`, holding a CSS cursor on the canvas over hover's cursor (for example `"ew-resize"` while dragging) or releasing it when called with `undefined`. Does nothing without the adapter's `desktop` extension. |
| `useHost().pointerTarget?.(node, target)` | Makes a box take the pointer where no focusable is under it: `target.onPointerDown(e)` (return `true` to take the press), then `onPointerMove` and `onPointerUp` for that press, and `target.cursor` (read as the mouse moves) over it. A press on a focusable inside it, or on anything with its own press, is that one's. Returns a function that undoes it. Only with the adapter's `pointerTarget` extension; the [dialog's title region](/components/dialog#the-title-region) uses it.
| `useHost().pagePlace?.(node, callback)` | Follows where a node shows on the page, in CSS pixels: `callback({ box, clip })` at once and in every frame it changes (a scroll, an ease, a resize), `box` its whole box and `clip` the part its clipping boxes and the stage leave, and `callback(null)` while it shows nothing (hidden, scrolled off, under an overlay above it). Returns a function that stops it. Only with the adapter's `pagePlace` extension; the [Ad Slot](/components/ad-slot) lays its ad over the canvas with it. |
| `useHost().gestureTarget?.(node, target)` | Makes a box take every pointer where no focusable is under it, each finger of a pinch on its own: `target.onDown(p)` (return `true` to take it; `p.id` tells the fingers apart), then `onMove(p)` and `onUp(p, canceled)` even outside the box, `onWheel(e)` for the wheel over it (a trackpad's pinch comes with `ctrl`; return `true` and the page does not zoom), and `cursor`. A second finger goes to the target that holds the first. The adapter's `gestures` extension adds it; the [Picture Viewer](/blocks/picture-viewer) uses it. |
| `useIsEditingText()` | Returns `() => boolean`: whether a platform text input (or DOM text field) is actively being edited, so shortcuts do not hijack typing. |
| `useHost()` | The active `HostAdapter`. Throws when no adapter is set. |
| `useHasLiveTexture()` | Whether the adapter draws [live textures](/base/live-texture) (a canvas, a bitmap, a video), through its `liveTexture` extension. |
| `useHasBackdrop()` | Whether the adapter draws [backdrops](/components/backdrop) (a box drawn as a blur of what is behind it), through its `backdrop` extension. `HostBackdrop` draws one (`blur`, `tint`, `enabled`, `onActive`). |
| `useBounds()` | Returns `(node) => { x, y, width, height } \| null`: a node's place on the stage, or `null` when the adapter cannot tell. |
| `useClipboard()` | The adapter's clipboard (`writeText(text)` and `read()`, both async), or `null` when it has none. |
| `extendAdapter(adapter, ...extensions)` | The adapter with opt-in extensions added, for `HostProvider`: `extendAdapter(solidtv, overlay, clipboard)`. |

`Overlay` and `FocusScope` are described under [Overlays](#overlays).

## Overlays

Two optional host components draw what goes above the app: dialogs, sheets, popovers, tooltips, toasts and the Input's [edit menus](/base/input#right-click-menu).

`Overlay` draws its children above the whole app at stage coordinates (`x`, `y`, `width`, `height`), and calls `onPressOutside` for a press anywhere else; `anchor` (a node) says which app it belongs to. `layer` stacks overlays (a higher one is above; at the same layer, the later one), `inert` lets the pointer pass through it (a tooltip), `holdScroll` keeps the wheel, drags and swipes from scrolling any list under it while it is open, also outside its box (a menu), and `onMount` is called once it is on the stage and can take focus. It draws nothing when the adapter has no overlay.

`FocusScope` is a [Box](#box) that is also a part of the focus tree: keys that nothing inside it consumed reach its `onKeyDown(e)` (return `true` to consume one, such as Back to close a dialog), `trap` keeps the arrows inside it, `onFocusWithin(focused)` reports the focus entering and leaving it, and `onHoverWithin(hovered, target?)` reports the mouse entering and leaving it (a tooltip that shows on hover uses it). With `global`, `onKeyDown` also receives unhandled keys when nothing is focused (`activeNode() === null`), and `ignoreWhileEditing` (default `true` when `global` is set) skips those keys while `useIsEditingText()` is true so shortcuts never hijack typing. `onHoverWithin`, `global` and `ignoreWhileEditing` need the adapter's `desktop` extension (`@tv-ui/adapter-solidtv/desktop` or `@tv-ui/adapter-viestack/desktop`, after `focusScope`). Without an adapter's `FocusScope` it is a plain Box.

| Function | Description |
| --- | --- |
| `useViewport()` | Returns `() => { width, height }`, the stage's size (1920 × 1080 when the adapter cannot tell). Overlays are placed in it, and full-screen blocks default to it. Stages stay fixed by default; with the opt-in `liveViewport` extension (`@tv-ui/adapter-solidtv/live-viewport` or `@tv-ui/adapter-viestack/live-viewport`), it follows the window: see [Live resize](/docs/new-app#live-resize). |
| `useActiveNode()` | Returns `() => node \| null`, the node that has the focus, to give it back later. |
| `useHasFocusable()` | Returns `(node) => boolean`: whether giving the node focus lands on something focusable (it, or one inside), without moving focus. `true` when the adapter cannot tell. |

In `@tv-ui/adapter-solidtv` they come from the opt-in `overlay` and `focusScope` modules; see [Dialog](/base/dialog#adapters).

## Motion

Looping animations (a [Spinner](/base/spinner), a [Skeleton](/base/skeleton)'s pulse, a [Shimmer](/base/shimmer), an indeterminate [Progress](/base/progress)) run on one clock per adapter, shared by every loop on screen and stopped when none runs. Two optional adapter services feed it:

| Service | Description |
| --- | --- |
| `frames(callback)` | Calls `callback(time)` before every frame the platform draws, until the returned function is called; what it changes is in that frame. Without it, the kit steps loops on the browser's animation frames itself (`animationFrames` from `@tv-ui/base`). |
| `reducedMotion()` | Whether the platform asks for less motion. Read in a reactive scope, it follows the setting where the adapter can watch it. Without it, motion is on. |

`@tv-ui/adapter-solidtv/motion` adds both: the renderer's own frames and the `prefers-reduced-motion` media query. `useReducedMotion()` returns an accessor that is true when the adapter or the provided theme's `motion.reduced` asks for less motion; `createLoop(() => ({ period, running?, once? }))` returns a loop's phase, from 0 to 1 (see [Spinner](/base/spinner#a-loop-of-your-own-on-createloop)).

## Scrolling

`scroll` is an optional adapter service for [Scroll Bar](/base/scroll-bar): scrolling a List by its position rather than by focus. Lists still scroll by focus on their own.

| Member | Description |
| --- | --- |
| `watch(node, orientation, onChange)` | Calls `onChange({ content, viewport, offset })` now and whenever the list's metrics change (each frame it moves); returns the function that stops. `viewport` is the length from where the list rests to its clipping parent's end, else to the stage's; `content` adds, once it overflows, the space the list keeps after its last item ([where scrolling stops](/base/list#where-scrolling-stops)), so the end it scrolls to is the remote's; `offset` is how far it has scrolled from where it rests. |
| `scrollTo(node, orientation, offset, smooth?)` | Moves the list on the next frame (the last offset asked for in a frame wins), eased with `smooth` unless the platform asks for less motion. |
| `wheel(node, orientation, onWheel, options?)` | Hands the wheel and the trackpad over the list's viewport to `onWheel(delta, smooth, event?)`: a delta in stage pixels along the list, whether it is a wheel's notch, and the optional `HostWheelEvent` (`x`, `y` in stage pixels plus `ctrl`, `alt`, `meta`, `shift`). Return `true` to take it. Pass `{ ctrl: true }` in `options` to also receive `Ctrl+wheel` zoom gestures (ignored by default so lists do not scroll during canvas zoom). The innermost list under the pointer hears a gesture first and keeps it. A remote key after the pointer scrolled first brings the focused item back into view. |
| `bar(node, orientation, input)` | Makes a node a bar for the pointer: `input.hover(over)`, `input.down(at)` (return `true` to take the press), `input.move(at)` and `input.up()`, at a point along the bar. Neither hover nor a press reaches what is under it. |
| `pointerActive()` | `true` once a mouse moves or a wheel turns, `false` again after a remote key. Reactive. |
| `drag?(node, orientation, onDrag, options?)` | Optional. Lets the mouse, a finger or a pen drag the list: a press over its viewport that moves more than 6 pixels is a drag, which presses nothing and moves no focus. Each move, the glide after the release, and with `options.snap` the ease to the nearest item, reach `onDrag(delta, smooth)` as the wheel's deltas reach `onWheel`. |

`@tv-ui/adapter-solidtv/scroll` adds it: `createRendererWith([scroll])`. `@tv-ui/adapter-solidtv/drag-scroll` adds `drag`, after it: `createRendererWith([scroll, dragScroll])`; it also drags every list that scrolls and has no bar, through `scrollTo`. `@tv-ui/adapter-solidtv/focus-entry` adds `nearestVisible`, after it: a key into a list the pointer scrolled lands on what shows, an arrow from a row it scrolled out of view lands on the nearest row that shows, and an arrow along a list it ran the focus out of lands on the nearest item that shows (see [Scroll Bar](/components/scroll-bar#where-the-remote-goes-on-after-the-pointer)).

### Where a node shows

Two more optional services let a component make only what is near the view, as a long [Card Grid](/blocks/grid#rows-made-near-the-view) does with its rows and a long [ContentRail](/blocks/rail#long-rails) with its cards:

| Member | Description |
| --- | --- |
| `view(node, orientation)` | The part of `node` the stage shows along `orientation`, once the lists scrolling it get where they are going (a remote key's scroll counts at its end): `{ start, end }`, in the node's own pixels from its start, cut by its clipping parents and the stage. Neither is cut to the node's size: `end` at or below 0, or `start` at or past its length, means none of it shows. |
| `onScroll(callback)` | Calls `callback(lists?)` after a list moves to a new place or is laid out: once for a remote key's scroll, and each frame the pointer scrolls one, passing the lists that moved when known. Returns the function that stops it. Nothing runs per frame otherwise. |
| `listState(node)` | Reads a list's target scroll offset, maximum scrollable offset and remembered child index (`{ offset, max, selected }`), or `null` when `node` is not a list. |
| `restoreList(node, state)` | Places a list at `state` (`offset` and `selected`) at once with no scroll animation, clamping `offset` to the current scrollable range and notifying `onScroll` when its offset changed. Returns `true` when the list was long enough to reach `offset` and `selected`, or `false` while awaiting layout or more pages. A list whose `selected` prop the app sets keeps the app's index: only its offset is placed. |

`@tv-ui/adapter-solidtv` and `@tv-ui/adapter-viestack` add all four with their `reveal` extension (`@tv-ui/adapter-solidtv/reveal` and `@tv-ui/adapter-viestack/reveal`; `scroll` applies it too), so an app that does not import it ships none of them. The same extension keeps a held key's eased scroll close to where the keys sent it: each new scroll starts no more than `SCROLL_LAG` steps (two items, `catchUp` in `@tv-ui/core`) behind its target, so on a slow TV the row never falls behind the focus and catches up within one scroll when the key is let go. An adapter without them still runs every component: a grid then makes all its rows, and focus memory restores only the focused item and its ancestor lists.

## Adapter-only props

An adapter may accept props of its own library through TypeScript declaration merging: with `@tv-ui/adapter-solidtv` imported, a `Box` also takes every @solidtv/solid node prop (shaders, effects, `flexBoundary`, key handlers and so on) and passes it straight through. Such props are **not portable**: another adapter ignores them, or its types reject them. Keep them out of components you want to run everywhere.

## Focus and remote keys

`Box` and `Text` take no focus. `Focusable` takes focus; see [Button](/base/button).

### The focus look under the pointer

On a TV the focus look (the ring, and anything a style sheet's `$focus` changes) always shows: it is where the remote is. On a desktop or a phone, an app can hide it while the mouse, a finger or a pointer remote is in use, the way a browser shows `:focus-visible` to keys alone. The focus does not move: the focused item keeps it, each list keeps its selection, and only its look goes. The next key shows it again on the item the key goes to (an arrow moves on as usual, in the same press; **OK** presses the focused item, unless the pointer scrolled it out of view, which brings it back first). Shift, Control, Alt and Meta alone keep it hidden. Hover keeps its own look, on the focused item too, and a click focuses what it hits without the focus look.

Under `@tv-ui/adapter-solidtv` it is the `focusVisible` extension, which runs with the pointer (`usePointer`):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusVisible } from "@tv-ui/adapter-solidtv/focus-visible";

const { render } = createRendererWith([focusVisible]);
```

Without `usePointer`, nothing of it runs, and an app that does not import it does not ship it. A look a component draws from its own focus state rather than from a `$focus` style (a slider's label, a number input's border, a menu's focused item) hides too: the adapter's optional `focusVisible()` says whether the focus look shows, and such a component reads it with `useFocusVisible()`, which is always `true` under an adapter without it. A component of your own does the same:

```tsx
import { useFocusVisible } from "@tv-ui/base";

const shown = useFocusVisible();
const borderColor = () =>
  shown() && focused() ? theme.colors.ring : theme.colors.border;
```

## Accessibility

`Focusable` announces its `label` when it receives focus. `useAnnounce` speaks anything else, such as a screen title when the screen opens.

## Theme tokens

None. The host components read no theme.
