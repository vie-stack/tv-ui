---
title: DOM renderer
description: An optional output of @js-stack/renderer that writes the same nodes into DOM elements instead of WebGL. Canvas stays the default for every app; the DOM output is an opt-in for those who want it.
group: Guide
order: 2.6
---

`@tv-ui/adapter-viestack` draws through [@js-stack/renderer](/docs/adapter-viestack). By default that renderer draws with WebGL into one canvas, on every device, a TV included. `@js-stack/renderer/dom` is a second, optional output of the same renderer: `createDomRenderer` keeps the same node tree, the same layout and the same text measurement, and once a frame writes the nodes that changed into absolutely placed DOM elements instead of quads. The adapter, the components and every extension work on it unchanged.

Nothing switches to it by itself. No app, start or preset picks it: an app that wants it asks for it.

## When to use it

- A page where the browser's own tools help more than speed: inspecting each element in the developer tools, the browser's text rendering and zoom.
- A device or a browser without WebGL, or one whose WebGL is not reliable.
- Tests that read the page as elements (the shared adapter suites run on it, below).

Keep the canvas on a TV. On a Samsung TV (Tizen 5.5) a key held down a page of rails drew 12 to 27 frames a second with the DOM output, against 44 to 52 with the canvas.

## Opt in

`startVieStack` takes the renderer's factory as `createRenderer` (read once). Without it the app draws with WebGL, as before:

```tsx
import { createDomRenderer } from "@js-stack/renderer/dom";
import { startVieStack } from "@tv-ui/app/viestack";
import { darkTheme } from "@tv-ui/component";

const { render } = await startVieStack({
  theme: darkTheme,
  createRenderer: createDomRenderer,
});
```

Without `@tv-ui/app`, make the renderer and hand it to the adapter's `render`:

```tsx
import { createDomRenderer } from "@js-stack/renderer/dom";
import { render } from "@tv-ui/adapter-viestack";

const renderer = createDomRenderer({
  target: document.getElementById("stage")!,
  width: 1920,
  height: 1080,
});
render(() => <App />, renderer);
```

The renderer puts its root element, the stage, in `target` (default the body) and adds its CSS to the page once (also in `@js-stack/renderer/dom.css`). The CSS is fixed and compiled at the package's build, with no cascade layers, so an old TV's browser reads it; no styling library runs in the page.

## What it costs

An app that does not import `@js-stack/renderer/dom` carries none of it: the root of `@js-stack/renderer` and its other subpaths are the same bytes with or without it, and the renderer's size check fails any app but its own that holds it. An app that imports it gets about 7.5 KB gzip of DOM output and none of the WebGL code.

## Limits

| What                 | On the DOM output                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live texture         | Not drawn yet: a `LiveTexture` (a live canvas, a bitmap, a video) shows nothing.                                                                           |
| Backdrop             | A CSS `backdrop-filter` blur, which needs Chrome 76 or later. An older browser draws the box's own solid color and tells `onActive(false, "unsupported")`. |
| Speed on a TV        | Slower than the canvas: each node that changes is an element the browser lays out and paints again.                                                        |
| Elements             | Many more DOM elements than the canvas: about one per node (a box, a text line, a picture), so a large page weighs on the browser's memory.                |
| A clip with a radius | Cuts round, as CSS `overflow: hidden` with `border-radius` does.                                                                                           |
| Preload              | Does nothing: the browser loads a picture when its element is made.                                                                                        |

The window's resize (`@tv-ui/adapter-viestack/live-viewport`) works: the stage element takes the new size.

## Tested on it

The adapter's shared suites, conformance and features, run on the DOM output too (on happy-dom), as a second pass in CI:

```bash
pnpm test:dom
```

`TV_RENDERER=dom` makes the adapter's test stage a DOM renderer and checks after each frame that the page's elements match the node tree.
