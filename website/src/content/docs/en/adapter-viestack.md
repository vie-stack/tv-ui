---
title: "@js-stack/renderer adapter"
description: Run tv-ui on @js-stack/renderer, a WebGL1 retained-tree renderer for TV apps, with @tv-ui/adapter-viestack.
group: Guide
order: 2.5
---

`@tv-ui/adapter-viestack` runs every tv-ui component on [@js-stack/renderer](https://github.com/vie-stack/stack/tree/main/packages/renderer): a retained tree of nodes drawn with WebGL1, on demand, with rows and columns, Canvas2D text and image atlases. The components keep their props and their behavior; only the drawing changes. It passes the same shared suites as `@tv-ui/adapter-solidtv` (the [conformance suite](/docs/adapters#writing-an-adapter) and the feature suite), except the one spec its renderer cannot draw (rotation).

![The example app on @js-stack/renderer: a top nav, a hero with its buttons and a rail of posters](/images/adapter-viestack/1-home.jpg)

## Install

The kit needs `solid-js` only, as with any adapter:

```bash
pnpm add @tv-ui/component solid-js
```

`@js-stack/renderer` is not on npm yet. In this repository it comes from the [vie-stack/stack](https://github.com/vie-stack/stack) repository as a git submodule (`vendor/stack`, pinned to a commit), whose `renderer` and `focus` packages are workspace packages that `pnpm build` builds with the rest. Clone with `git clone --recurse-submodules`, or run `git submodule update --init` in a clone you have. An app outside this repository links a checkout of vie-stack/stack the same way: add its `packages/renderer` and `packages/focus` to the app's pnpm workspace, then

```bash
pnpm add @tv-ui/adapter-viestack @js-stack/renderer@workspace:* @solidjs/universal
```

## Set up

`render` from the adapter makes the adapter for a renderer, mounts the app under `HostProvider`, and sends the document's keys (a remote's Back included, as `"Back"`) to the focused component:

```tsx
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { Button, darkTheme, usePointer } from "@tv-ui/component";

// Canvas2D draws the text: load the theme's font as a web font first.
const font = new FontFace(
  darkTheme.typography.fontFamily,
  "url(/fonts/Geist-Regular.woff)",
);
document.fonts.add(await font.load());

const renderer = createRenderer({ target: document.body });

function App() {
  usePointer();
  return (
    <Button autofocus onPress={() => console.log("Play")}>
      Play
    </Button>
  );
}

const app = render(() => <App />, renderer);
// app.dispose() removes the app and the key listener.
```

Compile the app's JSX for the kit, as with any adapter (Solid's universal mode, `@tv-ui/base/jsx-runtime`). The adapter makes the renderer's nodes itself and fills them through `@js-stack/renderer/solid`; the app writes no `<view>` of its own.

`render` takes options as its third argument:

| Option | Default | What it does |
| --- | --- | --- |
| `extensions` | none | The adapter's opt-in extensions, each from its own subpath (below). An app ships only the ones it lists. |
| `fontFamily`, `fontSize` | `sans-serif`, 30 | The font of a `Text` without one, and of `measureText`. |
| `announcer` | `false` | Speaks `announce` messages and focused labels with the browser's speech synthesis. |
| `animate` | `true` | Animates `transition`s and list scrolls; reduced motion turns it off. |
| `scrollDuration` | 250 | How long a list takes to scroll to its focused child, in milliseconds. |
| `ignoreTarget` | none | Leaves the keys typed in the page's own DOM elements to them: `externalTarget()` from `@tv-ui/base` ([DOM beside the canvas](/docs/new-app#dom-beside-the-canvas)). |

`viestack(renderer, options)` makes the adapter alone, for `<HostProvider adapter={…}>`; its `handleKey(event)` takes the document's keys.

The renderer draws with WebGL. `@js-stack/renderer/dom` is an optional output of the same renderer that writes the nodes as DOM elements instead (`startVieStack({ createRenderer: createDomRenderer })`); the canvas stays the default for every app, a TV included. See [DOM renderer](/docs/dom-renderer).

## Extensions

The optional parts of the contract are extensions, one subpath each, with the same names and behavior as those of `@tv-ui/adapter-solidtv`. Pass the ones the app uses to `render`:

```tsx
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { overlay } from "@tv-ui/adapter-viestack/overlay";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { dragScroll } from "@tv-ui/adapter-viestack/drag-scroll";
import { focusVisible } from "@tv-ui/adapter-viestack/focus-visible";

render(() => <App />, createRenderer({ target: document.body }), {
  extensions: [overlay, focusScope, scroll, dragScroll, focusVisible],
});
```

Order them as on `@tv-ui/adapter-solidtv`: `dragScroll`, `touch` and `nearestVisible` after `scroll`.

### See what a finger does

`gestureDebug` writes the live state of the pointer over the page: the fingers down, the layer that took the press, the axis, the glide, the lists that move and the last events. It takes no press itself. Use it to read a swipe that goes wrong on a real phone, from a screenshot. It exists on this adapter only. Give it first, and import it on demand so the app's bundle does not carry it:

```tsx
const debug = new URLSearchParams(location.search).get("debug") === "gesture";
const extensions = [scroll, dragScroll, touch];
if (debug)
  extensions.unshift(
    (await import("@tv-ui/adapter-viestack/gesture-debug")).gestureDebug({
      events: 30,
    }),
  );
```

## Compared with @tv-ui/adapter-solidtv

Both adapters pass the same shared suites: the [conformance suite](/docs/adapters#writing-an-adapter) (`test/conformance.tsx`) and the feature suite (`test/features.tsx`), which drives every extension with pointer, wheel and key events as a browser sends them. A feature missing from either adapter fails the build.

| Feature | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-viestack` |
| --- | --- | --- |
| Setup | `createRenderer()` / `createRendererWith([...])` | `render(app, renderer, { extensions })` |
| Focus engine | @solidtv/solid's focus manager | the adapter's own, over the renderer's nodes |
| Text | MSDF atlas or Canvas | Canvas2D, a web font loaded first |
| A line's capitals | in the middle of the line with `textBaselineMode: "cap"`, which `startSolidTV` sets | in the middle of the line: the renderer draws so |
| `Box`, `Text`, `Focusable`, `List` | built in | built in |
| `VirtualList` | built in: only the items near the selection are made | built in: only the items near the selection are made (the adapter keeps the window) |
| State styles (`$focus`, `$hover`, `$pressed`, `$disabled`) | built in | built in |
| A box's gradient (`colorEnd`, `gradient`) | the renderer's corner colors (`colorTop`/`colorBottom`, `colorLeft`/`colorRight`) on the node's one quad | the renderer's `colorEnd` and `gradient` on the node's one quad |
| Transitions | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`, `rotation` | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`; `rotation` is ignored (see the gaps) |
| `smooth` boxes (what they carry drawn to a fraction of a pixel) | everything is drawn so | a translate layer of the renderer, 63 at most; other text goes on whole pixels |
| `focus(node, { instant, scroll })` | built in | built in |
| `parentNode`, `childNodes` | built in | built in |
| `onLayout` | built in | built in, checked after each frame |
| Pointer: hover, click, tap, `onPointerDown`, the cursor | built in (`usePointer`) | built in (`usePointer`) |
| The wheel steps focus (no scroll bar) | built in | built in |
| `measureText`, `openTextInput` | built in | built in |
| `Image` (`fit`, tint, load events, SVG) | `@tv-ui/adapter-solidtv/image` | `@tv-ui/adapter-viestack/image` |
| `Overlay`, `bounds`, `viewport`, `layerOf` | `@tv-ui/adapter-solidtv/overlay` | `@tv-ui/adapter-viestack/overlay` |
| `FocusScope`, `activeNode`, `hasFocusable` | `@tv-ui/adapter-solidtv/focus-scope` | `@tv-ui/adapter-viestack/focus-scope` |
| `clipboard` | `@tv-ui/adapter-solidtv/clipboard` | `@tv-ui/adapter-viestack/clipboard` |
| Files in a paste | `@tv-ui/adapter-solidtv/paste-files` | `@tv-ui/adapter-viestack/paste-files` |
| `frames`, `reducedMotion` | `@tv-ui/adapter-solidtv/motion` | `@tv-ui/adapter-viestack/motion` |
| `onHover` | `@tv-ui/adapter-solidtv/hover` | `@tv-ui/adapter-viestack/hover` |
| `onContextMenu`, `onRightClick` | `@tv-ui/adapter-solidtv/right-click` | `@tv-ui/adapter-viestack/right-click` |
| `links`, `href` (middle click, Ctrl/Cmd/Shift+click, OK held) | `@tv-ui/adapter-solidtv/links` | `@tv-ui/adapter-viestack/links` |
| Focus brought into view, `view`, `onScroll`, `listState`, `restoreList`, a held key's scroll within `SCROLL_LAG` | `@tv-ui/adapter-solidtv/reveal` | `@tv-ui/adapter-viestack/reveal` |
| Scroll bars and the wheel (`scroll`) | `@tv-ui/adapter-solidtv/scroll` | `@tv-ui/adapter-viestack/scroll` |
| Press and drag scrolling | `@tv-ui/adapter-solidtv/drag-scroll` | `@tv-ui/adapter-viestack/drag-scroll` |
| Touch | `@tv-ui/adapter-solidtv/touch` | `@tv-ui/adapter-viestack/touch` |
| `arrows`, `drawnArrows` (an arrow goes to what is drawn on its side: [Focus rules](/docs/focus-rules)) | `@tv-ui/adapter-solidtv/arrows` | `@tv-ui/adapter-viestack/arrows` |
| `nearestVisible` | `@tv-ui/adapter-solidtv/focus-entry` | `@tv-ui/adapter-viestack/focus-entry` |
| `focusVisible` | `@tv-ui/adapter-solidtv/focus-visible` | `@tv-ui/adapter-viestack/focus-visible` |
| `fixedFocus`, `onFocusPlace`, `slideMask` (a focus mask) | `@tv-ui/adapter-solidtv/fixed-focus` | `@tv-ui/adapter-viestack/fixed-focus` |
| `truncate` (text cut after every character that fits) | `@tv-ui/adapter-solidtv/truncate` | `@tv-ui/adapter-viestack/truncate` |
| `lineBreaks` (Chinese, Japanese and Thai wrap, with no space to wrap at) | `@tv-ui/adapter-solidtv/line-breaks` | `@tv-ui/adapter-viestack/line-breaks` |
| `textSkeleton` (bars in the place of text not drawn yet: [Text skeleton](/docs/text-skeleton)) | `@tv-ui/adapter-solidtv/text-skeleton`: while a font loads | `@tv-ui/adapter-viestack/text-skeleton`: while lines wait to be drawn |
| `scrollPastEnd` (fixed focus to the last item) | `@tv-ui/adapter-solidtv/scroll-past-end` | `@tv-ui/adapter-viestack/scroll-past-end` |
| `scrollMargin` (room around the focused row) | `@tv-ui/adapter-solidtv/scroll-margin` | `@tv-ui/adapter-viestack/scroll-margin` |
| `springScroll` (a held key glides on a spring) | `@tv-ui/adapter-solidtv/spring-scroll` | `@tv-ui/adapter-viestack/spring-scroll` |
| `overscroll` (a list pulled past its ends springs back) | `@tv-ui/adapter-solidtv/overscroll` | `@tv-ui/adapter-viestack/overscroll` |
| `pullToRefresh` (a page pulled down from its top refreshes) | `@tv-ui/adapter-solidtv/pull-to-refresh` | `@tv-ui/adapter-viestack/pull-to-refresh` |
| `LiveTexture` (a live canvas, bitmap or video) | `@tv-ui/adapter-solidtv/live-texture` | `@tv-ui/adapter-viestack/live-texture` |
| `Backdrop` (a box drawn as a blur of what is behind it) | `@tv-ui/adapter-solidtv/backdrop`: the canvas under the box copied where it is drawn, then halved and blurred; the copy and the blur only when the ops and vertices before the box changed | `@tv-ui/adapter-viestack/backdrop`, over `@js-stack/renderer/backdrop`: the quads behind the box drawn again into a small texture, only when one of them, a layer under it or the box changed |
| `setViewport` (the stage resized with no reload), reactive `useViewport()` | `@tv-ui/adapter-solidtv/live-viewport`: the renderer's programs are built once more, for a stage whose size can change | `@tv-ui/adapter-viestack/live-viewport`, over `@js-stack/renderer/resize` |
| `setCursor`, the input method beside the caret, `FocusScope`'s `global`, `ignoreWhileEditing` and `onHoverWithin` | `@tv-ui/adapter-solidtv/desktop` | `@tv-ui/adapter-viestack/desktop` |
| `pointerTarget` (a box that takes the pointer where no focusable is: a dialog's title region) | `@tv-ui/adapter-solidtv/pointer-target` | `@tv-ui/adapter-viestack/pointer-target` |
| `gestures` (a box that takes every finger of a pinch, the mouse and the wheel where no focusable is: the Picture Viewer) | `@tv-ui/adapter-solidtv/gestures` | `@tv-ui/adapter-viestack/gestures` |
| `pagePlace` (where a node shows on the page, frame by frame, for a DOM element laid over the canvas: an [Ad Slot](/components/ad-slot)) | `@tv-ui/adapter-solidtv/page-place`: the renderer's absolute place, cut by each `clipping` box | `@tv-ui/adapter-viestack/page-place`: the node's live rect, cut by each `clip` box |
| `ref` | an `ElementNode` | a `Node` of @js-stack/renderer |
| A stage that draws nothing, for tests ([Focus rules](/docs/focus-rules#the-test)) | none: `testFocus` runs on the other adapter, the arrows are the same code | `@tv-ui/adapter-viestack/headless` |
| Library props on kit boxes | @solidtv/solid's, by declaration merging | none, except the three the blocks use (below) |

The blocks pass a few @solidtv/solid props to plain boxes: `src` and `onEvent` (`loaded`, `failed`) for a card's artwork, and `forwardStates` on a card, whose artwork draws the focus ring. The adapter honors these three, so the blocks draw as they do on `@tv-ui/adapter-solidtv`. As there, a box with a `src` is drawn by its image alone: its `color` is the image's tint, never a fill, so nothing is drawn until the image is in and the artwork's skeleton color shows while it loads, not a white box. The conformance spec "an image box paints nothing until its image is in" checks it on both adapters.

A card also sets `textGroup` on its outer box, a prop of this adapter only (`@tv-ui/adapter-viestack` types it on every box; `@tv-ui/adapter-solidtv` ignores it): the renderer's `textGroup`, read once. The renderer rasters a new text line within a time budget per frame, so a card's title could wait a frame or more while its subtitle, a year many cards share, was already on the atlas and showed alone. In a text group no text is drawn until every text of the box has its lines, and they appear in the same frame.

## Gaps

What `@js-stack/renderer` does not have, and what the adapter does about it:

| Gap in the renderer | In the adapter |
| --- | --- |
| No rotation (translate and uniform scale only) | `rotation` is ignored; its conformance spec is skipped. It is the one feature the adapter cannot match. |
| No SVG (images are decoded as bitmaps) | An SVG, such as an [Icon](/components/icon), is drawn to a bitmap at its box's size times the renderer's pixel ratio (never below 1), as `@tv-ui/adapter-solidtv` draws one, so thin strokes stay sharp on a high-density screen. |
| A node's `color` is a fill under its image, never a tint | An image's `color` tints the picture only: the picture is drawn to a bitmap multiplied by the color (once per color), so a tinted [Icon](/components/icon) draws no square. A cross-origin image served without CORS cannot be read back and stays untinted. |
| No SVG `fit` | A raster picture's `fit`, `onLoad` (with the file's size) and `onError` are the renderer's own, so its file is downloaded once, by the renderer's decoder. An SVG's `contain` and `cover` are laid out from the size the browser's load of it gives: letterboxed, or clipped. |
| Animations of `x`, `y`, `scale` and `alpha` only | `width`, `height` and `color` step on the renderer's ticker in the adapter. |
| A row or column adds a child's own `x` and `y` to where the line puts it, along the line too | Along the line, the line alone places a box; across it, a box keeps its own `x` in a column (and `y` in a row), as the kit's contract says. Lists scroll from where the line put each child plus its own offset. |
| No layout callback | `onLayout` is checked after each frame. |
| Clips are rectangles | A rounded box clips its children to its square corners. |
| Borders are drawn inside the node only | A border with an `offset` (the outer focus ring) is a child node outside the layout, reaching `offset + width` past the box: it follows the box's size and radius and moves nothing. A box that clips its own children clips it too, so the kit draws a ring on the box beside clipped content (a card's artwork, a carousel's slide). |
| No hit-testing, keys or pointer | All in the adapter: the kit's focus model, hit-testing over the nodes' boxes, and the wheel, drags and touch from the canvas's events. |
| `./virtual` places items by a fixed size | `VirtualList` keeps its own window: it makes the items near the selection, and padding stands in for the rest, sized from the items it made. |

The renderer the adapter is pinned to (stack PR #13) now has image `fit` with load and error events, a layout callback and its children's offsets. The adapter already reads the offsets, and a plain box's image (a card's artwork) reports `loaded` and `failed` from the renderer's own events, once the image is drawn, so its placeholder stays until then; the `Image` extension takes a raster picture's `fit` and events from the renderer too (the browser loads a file only for an SVG or a tint, which the renderer cannot draw); its per-frame `onLayout` check gives way to the renderer's in a later change, and its `VirtualList` window once the renderer's virtual list measures its items. SVG, the tint and rotation stay as they are until the renderer has them.

## Try it

`apps/viestack` is a small screen of blocks (a top nav, a hero, three rails, a dialog) on this adapter with every extension, a search screen at `#search` and a long card grid at `#grid`:

```bash
pnpm build
pnpm --filter viestack-example dev
```

It opens at http://localhost:5175 (the search panel at http://localhost:5175/#search, the grid at http://localhost:5175/#grid). The arrows, Enter and Escape drive it; the mouse hovers, clicks, drags and turns the wheel, a scroll bar shows on the page, and a finger taps and swipes.

![A rail scrolled to its focused card](/images/adapter-viestack/3-rail-scrolled.jpg)

![A dialog: focus in it, and back on More info when it closes](/images/adapter-viestack/6-dialog.jpg)

![The search panel: focus on the last result of the first row, which stays in place](/images/adapter-viestack/9-search.jpg)
