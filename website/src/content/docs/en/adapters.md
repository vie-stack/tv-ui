---
title: Adapters
description: How tv-ui draws through any TV UI library, and what an adapter provides.
group: Guide
order: 2
---

tv-ui components never create a TV UI library's elements themselves. They are built from a few **host components** (`Box`, `Text`, `Focusable`, `List`, `VirtualList`) and three services (pointer input, announcements, focus). An **adapter** provides these for one library. Change the adapter and every component draws through another library, with the same props and behavior.

| Adapter | Draws with | Status |
| --- | --- | --- |
| `@tv-ui/adapter-solidtv` | @solidtv/solid and @solidtv/renderer (WebGL or Canvas) | Available |
| [`@tv-ui/adapter-viestack`](/docs/adapter-viestack) | @js-stack/renderer (WebGL1) | Available, with [gaps](/docs/adapter-viestack#gaps) |

## Choose an adapter

An app picks its adapter once, at the root, with `HostProvider`; [Getting started](/docs/getting-started) shows the setup for `@tv-ui/adapter-solidtv`, whose `createRenderer` does it for you. Without an adapter, the first kit component throws `tv-ui: no adapter`.

```tsx
import { HostProvider } from "@tv-ui/component";
import { solidtv } from "@tv-ui/adapter-solidtv";

<HostProvider adapter={solidtv}>
  <App />
</HostProvider>;
```

## The portable vocabulary

Everything the kit's components set goes through one vocabulary, documented on [Host components](/base/host): position and size, `direction`, `gap`, `padding`, `justify`, `align`, `grow`, `color`, `radius`, `border`, `alpha`, `scale`, `clip`, `hidden`, the `$focus`, `$pressed` and `$disabled` states, and transitions with a named or cubic-bezier [easing](/base/theme#easing). Each adapter maps that vocabulary onto its library. Code written with it runs on every adapter.

## Library-only props

An adapter may let the host components take its library's own props too. `@tv-ui/adapter-solidtv` does this with TypeScript declaration merging: with it installed, `Box`, `Button` and the rest also accept @solidtv/solid's node props (shaders, effects, key handlers, flex options the kit does not share), and pass them straight through.

These props are **not portable**: another adapter ignores them, or its types reject them. Keep them in the parts of an app that will only ever run on that library.

A `ref` on a kit component gives the adapter's node: an `ElementNode` with `@tv-ui/adapter-solidtv`.

## How the kit compiles

Kit code contains no intrinsic elements (no `<view>` or `<text>`): only components. Its JSX compiles to three helpers (`createComponent`, `mergeProps`, `memo`) that come from `solid-js` itself, through `@tv-ui/base/jsx-runtime`. So the published packages do not import any renderer, and one build serves every adapter. Only the adapter, and your app, compile JSX for a specific renderer.

## Writing an adapter

An adapter is an object that implements `HostAdapter` from `@tv-ui/base`:

```ts
interface HostAdapter {
  readonly name: string;
  Box: Component<BoxProps>;
  Text: Component<TextProps>;
  Focusable: Component<FocusableProps>;
  List: Component<ListProps>;
  VirtualList: <T>(props: VirtualListProps<T>) => Element;
  usePointer(options: PointerOptions): void;
  announce(message: string, options?: AnnounceOptions): void;
  focus(node: HostNode, options?: { instant?: boolean }): void;
  measureText(text: string, font: TextFont): number;
  openTextInput(session: TextInputSession): TextInputHandle | null;
}
```

- `Focusable` is a `Box` that can take focus: Enter, a click or a tap calls `onPress`; it is skipped while `disabled`; `label` is what a screen reader says; `onFocusChange` reports focus; `reach` is how far its focus look lies outside its box, room a list the keys scroll keeps around it (a styled one under a theme gets its ring's reach and a small margin).
- `List` moves focus between its children with the arrow keys of its `orientation`, skips disabled children, and reports `onSelectedChange`. Focus that arrives without its arrows (a `focus` given deep inside, a key into a list the pointer scrolled) selects the child that holds it, so the next arrow goes on from there, and scrolls it into view where the arrows would have left it. `VirtualList` does the same while only rendering the items near the selection.
- `announce` speaks a message through the platform's screen reader; `focus` moves focus to a node, and with `instant` places the lists around it at once, with no scroll or focus animation (focus given back on Back).
- `Focusable` hands every key to `onKeyDown` first, and every press, in the node's own coordinates, to `onPointerDown`; a press it takes is followed by `onPointerMove` and `onPointerUp`, by mouse and by touch; a `Box` reports its size to `onLayout`.
- `measureText` returns the width of a run of text in the library's font metrics. `openTextInput` opens the platform's text entry for an [Input](/base/input) that starts editing, so the on-screen keyboard, input methods and paste reach it; it returns `null` where there is none, and the field then takes keys alone.

The repository runs one **conformance suite** against every adapter: it renders the kit's components through the adapter and checks pressing, labels, disabled state, layout, focus styles, list navigation, toggles, key and pointer handlers (presses, drags, touch), text measurement, and editing and selecting in an Input. A second shared suite, the **feature suite** (`test/features.tsx`), drives every opt-in extension below with pointer, wheel and key events as a browser sends them. A new adapter must pass both suites in full before it ships; the only specs it may skip are those its renderer cannot draw, each listed as a gap on its page.

### Opt-in adapter features

Some parts of `HostAdapter` are optional, for features an app opts into: `Overlay` and `bounds(node)` (a layer above the app, and a node's place on the stage; `layerOf(node)` says which layer a node is in, so an open one keeps the focus), `FocusScope`, `viewport()`, `activeNode()` and `hasFocusable(node)` (a part of the focus tree that takes leftover keys, the stage's size, the focused node (null once it is taken off the stage), whether a node has something to focus: for dialogs and other overlays), `parentNode(node)` and `childNodes(node)` (the kit's node tree, and `focus(node, { instant: true })`, which shows a focus at once with no scroll or focus transition: for the focus given back on Back by [`@tv-ui/app`](/docs/new-app); and `focus(node, { scroll: false })`, which moves no list, as a click's focus: for the focus a closing layer gives back), `clipboard` (`writeText`, `read`), `links` (opening a URL in place, in a new tab or window, the share sheet, the link under the pointer; see [Link](/base/link)), `Focusable`'s `onContextMenu`, `onHover` and `href`, `onRightClick(listener)` (a right click no focusable took, with what is under it: for the app's [Context Menu](/base/context-menu)), files in `TextInputSession.onPaste(text, data)`, `frames` and `reducedMotion` (the clock of looping animations and the platform's reduce-motion setting), `scroll` (a list's scroll position, the pointer and the wheel for a [Scroll Bar](/base/scroll-bar)), `focusVisible()` (whether the focus look shows: `false` while the pointer is in use, read by the components that draw a focus look from their own focus state), and `view(node, orientation)` with `onScroll(callback)` (what part of a node shows, and a call after each scroll: a long grid makes only the rows near the view with them, and a long rail only the cards; see [Host components](/base/host#where-a-node-shows)). A component that uses one checks for it and does without. A `HostAdapterExtension` is a function `(adapter) => adapter` that adds one; `extendAdapter(adapter, ...extensions)` applies them. `@tv-ui/adapter-solidtv` ships `overlay`, `focusScope`, `rightClick`, `links` (a middle click or Ctrl/Cmd+click opens a link in a new tab, Shift+click in a new window, OK held opens a link's menu; it applies `rightClick`; see [Link](/base/link#the-links-extension)), `hover`, `clipboard`, `pasteFiles`, `motion`, `scroll`, `dragScroll`, `arrows` (an arrow goes to what is drawn on its side, a page stands at its very ends, long text is read in steps; `drawnArrows` tells the components, whose own arrows then rest; see [Focus rules](/docs/focus-rules)), `nearestVisible` (a key into a list the pointer scrolled lands on what shows, and an arrow from a row it scrolled out of view lands on the nearest row that shows), `focusVisible` (the focus look hides while the pointer is in use and shows again at the next key), `reveal` (focus brought into view however it lands, with `view` and `onScroll`, and a held key's scroll kept within two steps of its target; `scroll` applies it), `fixedFocus` (a List's `fixedFocus` and `onFocusPlace`: the focus stays at one place while the list scrolls under it, for a [focus mask](/base/list#fixed-focus); it applies `reveal`), `scrollPastEnd` (a List's `scrollPastEnd`: a list with `fixedFocus` scrolls past its last item, so the focus keeps its place to the end; it applies `fixedFocus`), `scrollMargin` (a List's `scrollMargin`: the focused row keeps room from the view's top and bottom as the remote scrolls; see [Scroll margins](/base/list#scroll-margins); it applies `reveal`), `truncate` (text cut by `maxLines` keeps every character that fits before `…`, not only whole words; see [Cutting text](/base/host#cutting-text)), `touch` (a finger on a phone or a tablet: taps with no hover, swipes that scroll, no page zoom), `springScroll` (the remote's keys scroll lists on a spring, so a held key glides at an even speed on a slow TV; see [Spring scroll](/docs/spring-scroll); it applies `reveal`), `overscroll` (a List's `overscroll`: the pointer pulls a list past its ends as a rubber band and it springs back; see [Overscroll](/docs/overscroll); it applies `scroll`), `liveTexture` (`LiveTexture`: the page's own canvas, bitmap or video in a box, uploaded in place and freed on unmount; see [Live Texture](/base/live-texture)), `backdrop` (`Backdrop`: a box drawn as a blur of what is behind it, blurred again only when that changes, its own color where the GPU cannot; see [Backdrop](/components/backdrop)), `liveViewport` (`setViewport(width, height, scale)`: the stage resized with no reload; see [Live resize](/docs/new-app#live-resize)) `desktop` (`setCursor`, an input method's candidates beside the caret, and `FocusScope`'s `global`, `ignoreWhileEditing` and `onHoverWithin`), `pointerTarget` (`pointerTarget(node, target)`: a box that takes the pointer's presses, moves and cursor where no focusable is, for the [title region of a dialog with drag to close](/components/dialog#the-title-region)) and `gestures` (`gestureTarget(node, target)`: a box that takes every finger of a pinch, the mouse and the wheel where no focusable is, for the [Picture Viewer](/blocks/picture-viewer)) and `pullToRefresh` (`pullTarget(node, target)`: a box that takes a drag down from the top of the page in it, for [Pull to Refresh](/components/pull-to-refresh)) and `pagePlace` (`pagePlace(node, callback)`: where a node shows on the page in CSS pixels, frame by frame, cut by its clipping boxes and `null` under an overlay, for a DOM element laid over the canvas: an [Ad Slot](/components/ad-slot)) as separate modules, so an app that does not import one does not ship it:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

The conformance suite checks each of them too: the overlay draws above the app, takes focus and presses and reports presses outside, stacks by `layer` and lets presses through when `inert`; a focus scope hands on leftover keys, traps the arrows and reports focus within; `bounds` gives stage coordinates, a right click reaches `onContextMenu`, hovering reaches `onHover`, the clipboard copies and reads back, and `frames` steps a looping animation and stops when asked. `scroll`, `dragScroll`, `touch`, `reveal` (with `view` and `onScroll`), `nearestVisible`, `focusVisible`, `fixedFocus`, `scrollPastEnd` and `scrollMargin` read positions a layout gave, which the test adapter does not compute, so the feature suite checks them on `@tv-ui/adapter-solidtv` and `@tv-ui/adapter-viestack`: the wheel and a bar's thumb scroll a list, OK after the wheel brings the focus back into view, a drag and a swipe scroll, a long grid makes only its near rows and a long rail its near cards, a key into a scrolled list lands on what shows, the focus look hides under the pointer, and a list with `fixedFocus` keeps the focus at its place, its mask still while it scrolls, through keys, entry, Back, the wheel and a drag, and with `scrollPastEnd` to its last item; a list with `scrollMargin` keeps the focused row between its margins through keys, Back and the arrow after the wheel, while a click and the wheel move it as before; with `links`, a middle click, Ctrl/Cmd+click and Shift+click open a link through `window.open` and press nothing, a right click, OK held and a finger held open the link's own menu, and the link under the pointer is the chip's; with `truncate`, text cut by `maxLines` fits its width, one more character would not, no space is left before `…`, only the last of many lines is cut, and a Vietnamese accent is never split from its letter. `liveTexture`, `backdrop` and `liveViewport` have a suite of their own on both (`test/live.tsx`), which counts textures, uploads and frees on a stand-in for the GPU, and a backdrop's passes: drawn again when a box behind it moves, not when one over it changes, and its color on a GPU that cannot draw into a texture. [`@tv-ui/adapter-viestack`](/docs/adapter-viestack#extensions) ships the same extensions, one subpath each.

## Limits

- The kit needs Solid 2. Signals and props work on any engine with ES2015 and later. Solid 2's stores and projections need `Proxy` (Chromium 49 and later); the kit itself does not use them.
- Animation, text measurement and layout belong to the adapter's library, so timings and line breaks can differ slightly between adapters.
- Other TV UI libraries can be added the same way, as long as their license allows the adapter to depend on them.
