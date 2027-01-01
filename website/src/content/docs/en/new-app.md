---
title: New app
description: Start an app with @tv-ui/app - the stage, input modes, scroll bars, focus given back on Back, routes for a remote, the renderer's start and a Vite preset, on by default - and turn off each default you do not want.
group: Guide
order: 1.5
---

`@tv-ui/app` holds what every app built with tv-ui needs around its screens: the stage that covers the window on a TV, a desktop or a phone, the browser set up for a canvas app, the default scroll bars, the focus given back on Back, routes for a remote, the renderer's start and a Vite preset. An app adopts all of it in a few lines and keeps only its own screens, data and routes. Every part is renderer-agnostic, through the adapter contract, except the two starts, one per adapter. Each part is its own subpath, so an app pays only for what it imports.

## Install

```bash
pnpm add @tv-ui/app @tv-ui/component @tv-ui/block solid-js
```

Then the adapter, as its own step. Under `@tv-ui/adapter-solidtv`:

```bash
pnpm add @tv-ui/adapter-solidtv @solidtv/solid@^2.0.0-1 @solidtv/renderer
```

Under `@tv-ui/adapter-viestack`, see [the adapter's page](/docs/adapter-viestack#install). With routes, add `@solidjs/router` and `@solidjs/web`.

## Start

Four files are all an app needs besides its screens.

`vite.config.js`:

```js
import { defineConfig } from "vite";
import { tvApp } from "@tv-ui/app/vite";

export default defineConfig({ plugins: [tvApp({ name: "my-app" })] });
```

`index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>My app</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./src/main.tsx"></script>
  </body>
</html>
```

`src/router.tsx`, one route per screen:

```tsx
import { createRouter } from "@solidjs/router";
import { createNavigation } from "@tv-ui/app/router";
import { Home } from "./screens/Home";
import { Title } from "./screens/Title";

export const nav = createNavigation({ match: (path) => Router.match(path) });

export const Router = createRouter({
  base: nav.root,
  scrollRestoration: false,
  routes: [
    { path: "/", component: Home },
    { path: "/title/:id", component: Title, info: { parent: () => "" } },
  ],
});
```

`src/main.tsx`:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { darkTheme } from "@tv-ui/component";
import { Router, nav } from "./router";

const { render } = await startSolidTV({ theme: darkTheme });

render(() => (
  <Router>
    {(props) => <nav.Frame theme={darkTheme}>{props.children}</nav.Frame>}
  </Router>
));
```

A screen opens another with `nav.push(url)`; Back (the remote's Back, Escape or Backspace that no block took, the browser's Back, the mouse's back button) closes an open layer first, then goes back; on the first screen a TV's app exits. [Back](/docs/back) has every platform. Screens lay out to `stage.width` and `stage.height` from `@tv-ui/app`, never a fixed 1920x1080.

On `@tv-ui/adapter-viestack` the start is `startVieStack`, and an app without routes puts its screen in `AppFrame`:

```tsx
import { AppFrame } from "@tv-ui/app/frame";
import { startVieStack } from "@tv-ui/app/viestack";
import { darkTheme } from "@tv-ui/component";
import { Home } from "./Home";

const { render } = await startVieStack({ theme: darkTheme });

render(() => (
  <AppFrame theme={darkTheme}>
    <Home />
  </AppFrame>
));
```

`apps/ott` (routes, every default) and `apps/viestack` (one screen on `@tv-ui/adapter-viestack`) in the repository are built this way.

## The defaults

Each default, what it does, and how to turn it off. The adapters columns say where it works.

| Default | What it does | Where | Turn it off | solidtv | viestack |
| --- | --- | --- | --- | --- | --- |
| Stage | 1920x1080 or more on a TV or a desktop (a wide or tall window grows it), sized for the phone on a phone or a tablet (half a CSS pixel per stage pixel, at least 960x540), as tall as the window shows with the browser's bars out (`shownHeight`: the window's height, at most CSS `100svh`), so a bar never covers the page's last row, with a canvas within a pixel budget there (the screen's own pixel ratio up to 3, within 2560x1440 device pixels); on a TV the canvas is at most 1920x1080 device pixels, whatever pixel ratio the TV reports. Read once: a TV does no resize work. | `stage` from `@tv-ui/app` | Pass your own `stage` to the start | yes | yes |
| Reload on resize | A desktop starts again when the window's size, its zoom or the screen's pixel ratio changes (the window moved to another screen), so the canvas is drawn sharp for it; a phone only when it turns or its pixel ratio changes: the browser's bars and the on-screen keyboard never reload it (a shorter window is followed in place with `createViewport({ heightOnly: true })`: [Live resize](#live-resize)). | `setupBrowser` | `browser: { reloadOnResize: false }` (and follow the window with no reload: [Live resize](#live-resize)) | yes | yes |
| Remote keys | The arrows, Space, Enter and Backspace never scroll the page or go back. | `setupBrowser` | `browser: { remoteKeys: false }` | yes | yes |
| Input modes | `<html data-input="key">` after a remote key, `pointer` after the mouse; the cursor hides in key mode. It starts in `pointer` where `startsWithPointer()` (not a TV, with a mouse, a trackpad or a touch screen), else in `key`. | `setupBrowser`, the preset's CSS | `browser: { inputMode: false }` (keeps the mouse cursor visible when using arrows/Enter in desktop apps) | yes | yes |
| Wheel | The wheel and the trackpad scroll the canvas, never the page; `preventZoom: true` also blocks browser zoom on `Ctrl+wheel` for canvas zoom. | `setupBrowser` | `browser: { wheel: false }` | yes | yes |
| DOM coexistence | Leaves the keys, the wheel and the pointer over the page's own elements to them ([DOM beside the canvas](#dom-beside-the-canvas)). | `setupBrowser`, `usePointer`, starts | Off by default; opt in with `ignoreTarget: externalTarget()` | yes | yes |
| Pointer | The mouse, a pointer remote and a finger: hover, click, wheel. | the start | `pointer: false` | yes | yes |
| Font | The theme's font, Geist 400 (the docs site's font, SIL Open Font License), loaded before the app draws; its 500 and 600 faces with `weights` ([Weights](#weights)). The web font (Canvas2D: @js-stack/renderer, the WebGL fallback) holds every Latin letter, Vietnamese with every tone included. The MSDF atlas (WebGL) holds what the app's languages draw ([Fonts](#fonts)): ASCII, the punctuation the kit draws and the Vietnamese keyboard's tone marks by default, Latin-1 for another language than English, the Vietnamese pack for Vietnamese. | the start, the preset | `fonts` (or `fontUrl`) for your own; `tvApp({ font: false })` | yes | yes |
| Centered labels | Each text line's capitals sit in the middle of its line, so a label is centered top to bottom in its button, tag or tab, at every size, on both adapters. | the start (`solidTVRendererOptions`: `textBaselineMode: "cap"`); @js-stack/renderer draws so itself | Start @solidtv/solid's renderer yourself with another `textBaselineMode` | yes | yes |
| Theme and frame | The theme, a box of the stage's size in the theme's background, Back. | `AppFrame`, `nav.Frame` | Pass `theme`; leave `onBack` out | yes | yes |
| Scroll bars | Every list a block or a screen scrolls draws a bar on a desktop (drags with a press) and on a touch screen (shows while it scrolls); none on a TV. | `AppFrame` with `defaultScrollBar()` | `scrollBar={null}`; `showScrollBars={false}` hides them at runtime (`createScrollBarSetting()` keeps the user's choice) | yes | yes |
| Focus and scroll given back | Back to a screen restores the focus and the scroll position and remembered item of every list on the screen (every rail, vertical list, and the page itself), shown at once on the first frame with no scroll or focus animation, including windowed rails and paged rails whose restored offset is past the first page. A card a click or a tap opened is kept too, focused where it showed, its row where it was. | `nav.Frame` (`useFocusMemory`) | Use `AppFrame` with your own `onBack` | yes | yes |
| Focus never lost | When the focused node goes (a row made again by a setting, a card taken off the stage, a dialog that opened before anything had the focus) and nothing takes the focus within 250 ms (`FOCUS_GRACE`), or a key comes while nothing has it, the nearest focusable still shown where it was takes it: the same row, then the parts around it, up to the screen's first. An arrow or OK then does nothing more; every other key (Back, a letter, a shortcut with Ctrl, Cmd or Alt) goes on to the app. | `AppFrame`, `nav.Frame` (`keepFocus`, `@tv-ui/app/focus-keeper`) | `keepFocus={false}` | yes | yes |
| Routes for a remote | One history entry per screen: the remote's Back and the browser's Back are one step; a deep link's Back opens the route's `info.parent`; a static host's 404 page comes back through `?route=`. | `createNavigation` | Do not import `@tv-ui/app/router` | yes | yes |
| Back everywhere | The remote's Back (webOS 461, Tizen 10009), Escape, Backspace, the browser's Back (`popstate`: its button, a phone's gesture), the mouse's back button and Alt+Left or Cmd+[ take one path: the open layer closes first, then the screen goes back; on the first screen a TV's app asks (Cancel / Exit, the focus on Cancel), then webOS's `platformBack` or Tizen's `exit` ([Back](/docs/back)). | `nav.Frame` (`@tv-ui/app/back`, `@tv-ui/app/exit-confirm`) | `createNavigation({ exit: false, backButtons: false })`; `confirmExit: false` exits unasked | yes | yes |
| Links | A [`Link`](/base/link) with a path of the app's own goes there as a screen on the stack (`push`), so Back comes back. | `nav.Frame` (a `LinkProvider`) | Put your own `LinkProvider` inside the frame | yes | yes |
| Focus reveal | Focus that lands far away is scrolled into view, while a click or a tap scrolls nothing (the item it focuses stays where it shows) except in a list whose `selected` the app sets, where the chosen item comes into view; a list not drawn yet lands at once; a long grid makes only the rows near the view, a long rail only the cards; `listState` and `restoreList` let focus memory restore every list's scroll on Back. | `reveal` extension | `off: ["reveal"]` | yes | yes |
| Hover, scroll, drag | Hover looks; the wheel and the bars scroll lists; a press or a swipe drags any list that scrolls, with a bar or without one (a row of chips, a rail). | `hover`, `scroll`, `dragScroll` extensions | `off: ["hover", "scroll", "dragScroll"]` | yes | yes |
| Arrows by place | An arrow goes to what is drawn on its side, the opposite one comes back, a page stands at its very top and end, long text is read in steps ([Focus rules](/docs/focus-rules)). | `arrows` extension | `off: ["arrows"]` | yes | yes |
| Scroll margins | A list's `scrollMargin` keeps room around the focused row: under a fixed menu bar, or a peek of the next row ([Scroll margins](/base/list#scroll-margins)). | `scrollMargin` extension | `off: ["scrollMargin"]` | yes | yes |
| Nearest visible | After the pointer scrolled a list, a key into it, or an arrow along it, lands on what shows instead of scrolling back. | `nearestVisible` extension | `off: ["nearestVisible"]` | yes | yes |
| Focus visible | The focus ring hides while the pointer is in use and comes back at the next key. On a desktop, a phone or a tablet (`startsWithPointer()`) it is hidden from the first frame, so a page opened or reloaded with a mouse or a finger never flashes the ring of the focus it gives at start; a TV shows it from the start. | `focusVisible` extension | `off: ["focusVisible"]` | yes | yes |
| Precise text cut | Text cut by `maxLines` (a card's title) keeps every character that fits before `…`, not only whole words, measured once per change with the renderer's font. | `truncate` extension | `off: ["truncate"]` | yes | yes |
| Overlay | Dialogs, menus, popovers and selects drawn above the app (the exit question among them). | `overlay` extension | `off: ["overlay"]` (the app then exits unasked) | yes | yes |
| Touch | On anything with a touch screen: a tap presses with no hover, a swipe scrolls and glides, the page never pans or zooms. | `touch` extension, the preset's CSS | `off: ["touch"]` | yes | yes |
| Phone uploads | On a phone or a tablet, at most 512 KB of pictures go to the GPU in a frame (`PHONE_UPLOAD_BYTES`), a larger picture in bands one a frame, and in WebKit text lines are drawn in memory, so the first scroll past new pictures keeps its frames. | `startVieStack` (`touchRendererOptions`) | `renderer: { uploadByteBudget, textInMemory }` | no (its renderer has no upload budget) | yes |
| See-through stage | Off by default. With `seeThrough: true` the canvas clears to transparent (a WebGL context with alpha), and `AppFrame`'s `seeThrough` draws no background, so a DOM element behind the canvas (a trailer at `z-index: -1`, under a hero's `heroVideo()`) shows where nothing is drawn; the page's `html` then holds the theme's background. Leave it off where nothing plays behind the app. | `startVieStack({ seeThrough })`, `AppFrame` | on by passing it | yes (its canvas clears to transparent already; the frame's `seeThrough`) | yes |
| Page | No page zoom or scroll, the canvas takes every gesture, the body fixed on a phone, the build's base for `appRoot()`, and WebGL or the Canvas2D fallback for `@solidtv/renderer`. | `tvApp` | `tvApp({ html: false })` | yes | yes |
| Lean router | The router's server-functions client (about 13 KB) swapped for a no-op module: an app on a static host has no server. | `tvApp` | Alias `@solidjs/web/server-functions` yourself | yes | yes |
| Base URL | `APP_BASE`, else `<BASE_PATH>/apps/<name>/preview/` in the docs site's build, else relative, so the build runs from any folder (a TV's local files). | `tvApp` | `base` in your Vite config wins | yes | yes |

Under `@tv-ui/adapter-viestack`, `startVieStack` takes the same extensions from the adapter's subpaths of the same names (`vieStackDefaults(off)`), with the same `off`, `extensions` and `add` options. The adapter's other extensions (`image`, `clipboard`, `motion`, `right-click`, `paste-files`, `live-texture`, `live-viewport`, `desktop`, `pointer-target`) are the app's to add: `startVieStack({ add: [image, motion] })`, as on `@tv-ui/adapter-solidtv`.

`off` leaves an extension out but keeps its code in the bundle. To keep the bytes out too, list the extensions yourself: `startSolidTV({ extensions: [focusScope, reveal] })` imports only those.

An app may keep the screen it just left mounted and `hidden`, to show it again with nothing to make. Give `nav.Frame` the one shown, so the focus memory keeps and restores that screen alone: `<nav.Frame screen={() => current}>`. A screen that drops its far rows while it waits, and makes them again later, keeps their scroll with `keepLists(host, row)` from `@tv-ui/app/focus-memory`: it returns a function that puts the new row's lists back.

The focus never scales: the defaults draw the theme's focus ring only. An app that wants a scale sets `focus.scale` in its theme.

## Fonts

The kit's text is Geist 400, the docs site's font (SIL Open Font License, its `Geist-LICENSE.txt` goes into the build beside it). The Vite preset serves its files under `fonts/` and copies them into the build, and the start loads them before the app draws:

- `Geist-Regular.woff`, the web font @js-stack/renderer draws with (and @solidtv/renderer when it falls back to Canvas2D), 20 KB: every Latin letter the font has (Latin-1, Latin Extended, every Vietnamese letter with every tone), its punctuation and currency signs, and the dotted circle with the five tone marks the Vietnamese keyboard's tone keys show. The Vietnamese letters add about 2 KB to it.
- An MSDF atlas for @solidtv/renderer's WebGL text, which draws no character the atlas leaves out. Each atlas is larger than the one before, so the start loads only the one the app's languages need:

| Atlas | Holds | Texture and data |
| --- | --- | --- |
| `Geist-Regular` | ASCII, the kit's punctuation, the tone keys' circle and marks | 94 KB, 5 KB gzip |
| `Geist-Regular-latin` | and Latin-1 (é ñ ü ß ¿: the Spanish and German keyboards) | 178 KB, 10 KB gzip |
| `Geist-Regular-vi` | and every Vietnamese letter with every tone, the Vietnamese pack | 295 KB, 20 KB gzip |

`startSolidTV` picks it from `languages`, the languages the app shows: the one it starts in and every one it can switch to, since a renderer loads a font's atlas once. Left out, it is the page's `<html lang>`. Vietnamese among them loads the Vietnamese pack, any other language than English the Latin-1 atlas, English alone the first. `glyphs` picks one outright:

```tsx
// An app in English and Vietnamese: the Vietnamese pack, from the start.
const { render } = await startSolidTV({ languages: ["en", "vi"] });
// The same, whatever the languages.
await startSolidTV({ glyphs: "vietnamese" });
```

The preset also preloads the web fonts for `@tv-ui/adapter-viestack` (`<link rel="preload">` in the page's head, the faces of `fontWeights` too), so they load beside the scripts and the first frame, which waits for them, comes sooner. `tvApp({ fontPreload: false })` leaves it out, for an app that loads another font with `fontUrl`.

`startVieStack` needs neither: its web font holds every character. `glyphsFor(languages)` and `atlasFile(glyphs)` from `@tv-ui/app` give the same choice to an app that loads the font itself.

### Weights

The kit also ships Geist's medium (500) and semibold (600) faces, each a web font of about 20 KB and three atlases like the regular one's (`Geist-SemiBold`, `Geist-SemiBold-latin`, `Geist-SemiBold-vi`, a few KB larger each). The kit's themes draw titles and headings at 600 (`typography.weight`, see [Theme](/components/theme#font-weights)), so an app that loads the semibold face gets semibold dialog, sheet and page titles and rail headings. An app loads only the faces it asks for, and its build holds only those:

```tsx
// vite.config.js: the build holds Geist SemiBold beside the regular face.
export default tvApp({ name: "my-app", fontWeights: [600] });

// main.tsx: loaded with the regular face, before the app draws.
const { render } = await startSolidTV({
  languages: ["en", "vi"],
  weights: [600],
});
// or
const { render } = await startVieStack({ weights: [600] });
```

`startSolidTV` loads each face's atlas in the glyphs of `languages` (the Vietnamese pack with Vietnamese), `startVieStack` its web font. Without `weights` the app downloads no other face, and a text in a weight not loaded draws regular. `fontFile(weight)` and `atlasFile(glyphs, weight)` give the files' names; an app with its own font gives a face per weight in `fonts`: `fonts: [{}, { url: "/fonts/My-Font-Bold", weight: 700 }]`.

An app that draws another font gives its own: `fonts: [{ url: "/fonts/My-Font" }]` (`My-Font.json`, `.png` and `.woff`) on `startSolidTV`, `fontUrl` on `startVieStack`, and the family in its theme's `typography.fontFamily`. A file of the same name in the app's `public/fonts` wins over the kit's; `tvApp({ font: false })` copies none of them. `scripts/fonts/build-font.py` builds the kit's files from the font's release.

The family may name what draws the letters the font lacks (Cyrillic, Chinese), as in CSS: `fontFamily: "Geist, sans-serif"`. The font loads under the first name on both starts, in every weight of `weights`. The fallback draws wherever the browser draws the text: under `startVieStack`, and in the Canvas2D build of `@solidtv/renderer`. Without one the browser picks a font itself, on a desktop often a serif one. The WebGL text of `startSolidTV` draws only the characters its atlas holds, with or without a fallback: give it an atlas with those letters in `fonts`.

## Phones held upright

A phone held upright lays out to a stage 960 wide, drawn at the phone's width over 960 CSS pixels per stage pixel (`stage.ratio`: 0.41 on a phone 390 CSS pixels wide), so 24 stage pixels show as 10 CSS pixels there. Two helpers from `@tv-ui/core` keep such a screen readable, both from the theme's own tokens, and change nothing on a TV, a desktop or a tablet:

- `sideInset(theme, width)` is the room a screen keeps on its left and right: the theme's widest spacing step that is at most a thirtieth of the width (`INSET_SHARE`). That is `spacing.xl` (64) on a stage 1920 wide or more, `spacing.lg` on a tablet or a phone on its side, and on a phone held upright (a stage under 1200 wide) `spacing.narrow`, which `narrowTheme` sets to `NARROW_INSET` (16) CSS pixels on the phone's screen (43 stage pixels on a phone 360 wide, 39 at 390, 36 at 430), else `spacing.md`. A focused item's outer ring (`ringReach`, 7) fits whole in it. The blocks read it for their default widths and insets (the hero's text, the menu bar, a page's end padding, the search panel), so give your own rows and grids the same inset, and a row scrolled to its end keeps the same room after its last item. `isNarrow(theme, width)` tells whether the stage is a phone held upright.
- `narrowTheme(theme, width, ratio)` returns, on a narrow stage, the theme with its text at a phone's own sizes in CSS pixels at that `ratio` (`NARROW_TYPE`: `typography.sm` 14 for captions, facts and chips, `md` 16 for the body, card titles, buttons and the menu, `lg` 20 for a row's title, and `display` 26 for a hero's or a page's title), each line keeping the theme's line height, and `spacing.narrow` set to `NARROW_INSET` CSS pixels at that `ratio` (default 0.5); on any other stage, the theme itself. Give it the stage's width and ratio, which are read once at start:

```tsx
import { narrowTheme, sideInset } from "@tv-ui/core";
import { darkTheme } from "@tv-ui/component";
import { stage } from "@tv-ui/app";

export const theme = narrowTheme(darkTheme, stage.width, stage.ratio);
export const inset = sideInset(theme, stage.width);
```

## Live resize

An app on a TV never resizes, so the stage is read once and a desktop's resize reloads the page. An app that must keep its state, an editor for one, can follow the window instead. It adds the adapter's `liveViewport` extension, turns the reload off and calls `createViewport()` inside the app:

```tsx
import { AppFrame } from "@tv-ui/app/frame";
import { startSolidTV } from "@tv-ui/app/solidtv";
import { createViewport } from "@tv-ui/app/viewport";
import { liveViewport } from "@tv-ui/adapter-solidtv/live-viewport";

const { render } = await startSolidTV({
  add: [liveViewport],
  browser: { reloadOnResize: false },
});

render(() => {
  createViewport();
  return (
    <AppFrame>
      <Home />
    </AppFrame>
  );
});
```

The window's size and its pixel ratio (the page's zoom, another screen) then resize the canvas, the renderer and the stage at once. A pinch of the page draws the canvas again, sharp, once the fingers hold still: the stage keeps its size and the canvas holds more device pixels, the pinch times the screen's, up to 3840x2160 of them and 4096 a side (`ZOOM_MAX_PIXELS`, `ZOOM_MAX_SIDE`); let go back to 1, it gives them back. Textures, nodes, scroll positions and the focus stay. Screens that lay out to `useViewport()` follow; one that read `stage.width` at start does not. On `@tv-ui/adapter-viestack` it is the same with `startVieStack` and `@tv-ui/adapter-viestack/live-viewport`.

| Option | Default | What it does |
| --- | --- | --- |
| `desktop` | `false` | One stage pixel per CSS pixel, as `createStage({ desktop: true })`. |
| `debounce` | `0` | Milliseconds to wait after the last change. |
| `heightOnly` | `false` | Follows the window's height alone, keeping the width, scale and pixel ratio of the stage at start: an app that keeps `reloadOnResize` for a phone that turns follows the browser's bars in place, with no reload. |
| `compute` | the stage's own rules | `() => Stage`: your own rule, called at start and after each change of the window. |
| `onResize` | | Called with the new stage after each change. |
| `zoom` | `true` | Draws the canvas sharp for a pinch of the page. |
| `settle` | `150` | Milliseconds a pinch or a new pixel ratio holds still before the canvas follows. |

It returns the stage as an accessor. On a phone the stage is as tall as the window shows with the browser's bars out (`shownHeight`), so the bars coming and going leave it as it is unless the window turns shorter; while text is typed a change of the height alone is ignored: the on-screen keyboard comes and goes.

Text, borders and SVG icons are drawn again at the new ratio on both adapters; a picture is decoded again for its box at it, from the same file.

Under `@tv-ui/adapter-solidtv` the first resize builds the renderer's shader programs once more; after it, a resize only sets numbers. A custom shader that reads the pixel ratio when it is registered keeps the one it had.

## Sharp when zoomed

A canvas holds a fixed number of pixels: when the page is zoomed, the window moves to another screen or a finger pinches the page, the browser stretches them unless they are drawn again. `@tv-ui/app` draws them again where it can:

- A browser zoom, the system's display scaling or another screen: an app that reloads on resize starts again at the new pixel ratio (`setupBrowser`), and one with [live resize](#live-resize) follows it at once.
- A pinch: the app's own pages turn page zoom off (the Vite preset's meta, the `touch` extension), so a pinch never stretches them. A page that lets the browser zoom it, a docs page with a preview or an editor's own panel, follows it with `createViewport()`, drawn again once the pinch settles.
- A canvas of the app's own (a video preview, a chart) uses the same parts from `@tv-ui/app/pixel-ratio`:

```tsx
import {
  afterSettle,
  readPixelRatio,
  watchPixelRatio,
  zoomedPixelRatio,
} from "@tv-ui/app/pixel-ratio";

// Draw at the size shown times the device pixels per CSS pixel, within the pinch's budget.
const draw = () => {
  const { dpr, zoom } = readPixelRatio();
  preview.render(
    zoomedPixelRatio(dpr, innerWidth, innerHeight, dpr, zoom) * shownScale(),
  );
};
// A gesture of the app's own: show the last frame scaled while it moves, sharp once it settles.
const settled = afterSettle(draw, 120);
onZoomGesture(() => settled());
// Another pixel ratio or a pinch of the page: once it holds still.
const stop = watchPixelRatio(draw);
```

| Export | What it does |
| --- | --- |
| `watchPixelRatio(onChange, { zoom, settle })` | Calls `onChange({ dpr, zoom })` once the screen's pixel ratio or the page's pinch changed and held still for `settle` ms (150). Nothing runs while neither changes, so a TV draws nothing again. Returns a stop function. |
| `readPixelRatio(zoom = true)` | `{ dpr, zoom }` now: `devicePixelRatio`, and the top page's `visualViewport.scale` (a preview in an iframe of the same site is pinched with its page). |
| `zoomedPixelRatio(base, width, height, dpr, zoom)` | The pixel ratio for a canvas of `width` x `height` CSS pixels in a page pinched `zoom` times: `dpr * zoom`, within `ZOOM_MAX_PIXELS` (3840x2160) and `ZOOM_MAX_SIDE` (4096), never below `base`. |
| `afterSettle(callback, ms = 150)` | A function that runs `callback` once calls to it stop for `ms`; `.cancel()` drops one that waits. |

A TV never pays for it: its pixel ratio never changes, and nothing listens unless the app imports it.

## Old TVs

A 2018 TV runs Chrome 53. It understands `let`, destructuring, `for...of`, default parameters and spread, but its engine throws away the code it compiles for functions that use them, and compiles them again while a key waits. `oldTv()` writes the built scripts without them:

```bash
pnpm add -D @babel/core @babel/preset-env
```

```ts
// vite.config.ts
import { tvApp } from "@tv-ui/app/vite";
import { oldTv } from "@tv-ui/app/old-tv";

export default defineConfig({
  plugins: [tvApp(), ...(process.env.OLD_TV ? [oldTv()] : [])],
});
```

A function whose source the script turns into a string, to run in a worker or anywhere the script's own names are not (`"(" + main + ")()"`, `String(f)`, `f.toString()`, a template), keeps its text as it is: lowered, it would call helpers only the script has. @js-stack/renderer decodes its pictures in such a worker. That browser runs the text unchanged, only without the speed-up.

It works on the build only, after the minifier, and sets `build.target` to its `target` (default `"chrome53"`). The scripts get larger, about 12% before gzip over a build that already targets that browser, so give this build to the TVs that need it. The kit's own code calls no built-in that browser lacks and writes no CSS it drops (`inset`, `dvh` without a `vh` before it): where it needs one, `@tv-ui/core` has a plain version (`microtask`, `globalScope`, `padStart`, `matchAll`), so no app pays for a polyfill, and tv-ui's CI checks it. The app's other packages do call some (Solid calls `queueMicrotask` and `globalThis`, a fetch client makes an `AbortController`): `oldTv()` puts a small classic script first in the page's `<head>` that defines each of these where it is missing: `globalThis`, `queueMicrotask`, `AbortController` and `AbortSignal` (an abort also rejects a `fetch` given the signal, which that browser's `fetch` ignores), `Array.prototype.at`, `flat` and `flatMap`, `Object.fromEntries`, `values` and `entries`, `Promise.prototype.finally`, `padStart` and `padEnd`, `matchAll`. Its text and list are exported (`OLD_TV_POLYFILLS`, `OLD_TV_BUILT_INS`) for an app's own checks.

The app's own CSS, in files and in the page's `<style>`, is written for that browser too: `oldTv()` sets `build.cssTarget` to its `target`, unless your Vite config sets one. Otherwise the minifier writes short forms Chrome 53 drops: `rgba(255, 255, 255, .7)` becomes `#ffffffb3`, and four zero sides become `inset: 0`. The build also rewrites `place-items`, `margin-inline`, `oklch()`, nesting, `:is()` and ranges in media queries. It cannot rewrite everything: leave out `gap` in a flex box, `:focus-visible`, `min()`, `max()` and `clamp()`, `@layer`, and the `translate`, `rotate` and `scale` properties, or give them a fallback. A `style` attribute in the page and a style set from a script stay as you wrote them.

Chrome 53 has no module scripts either (they came with Chrome 61), and a packaged TV app opens its page from `file:` URLs, where they would not load anyway. Below Chrome 61 (`classic`, on by default there) the build is one classic script: one file with no chunks (a dynamic import is in it; one of an address known only when it runs, as a library may have for another platform, becomes a rejected promise, because that browser refuses a whole script with `import()` in it), loaded with `<script defer>`, no module preload. A top-level `await` in the entry (`const app = await start()`) runs in an async function after its imports; an entry that also exports fails the build. In such a file `import.meta` is `{}`, which Rolldown warns about: an `import.meta.url` of the app's own would break. The TV package is then the build itself, with the platform's own files (an `appinfo.json`, a `config.xml`) beside it.

In LinkFim's movie grid on Chromium 53, slowed down 4 times, a first held Down with a key every 100 ms went from 28 to 30 of 40 keys heard to 39.

## DOM beside the canvas

An app may lay DOM elements of its own over the canvas, a code editor for one. `externalTarget()` tells the app which events are theirs:

```tsx
import { externalTarget } from "@tv-ui/base";

const { render } = await startSolidTV({ ignoreTarget: externalTarget() });
```

With no argument it is every element but the canvas and the page itself, and anything inside `[data-tv-ui-ignore]`. `externalTarget(".editor")` takes a CSS selector, and `externalTarget((target) => …)` your own test.

The adapter's `desktop` extension adds what such an app asks for and a TV never does: a cursor held during a drag (`useCursor`), an input method's candidates beside the caret, and a [`FocusScope`](/base/host#overlays) with `global` shortcuts or `onHoverWithin` (a [Tooltip](/components/tooltip) with `hover`). Add it after the defaults:

```tsx
import { desktop } from "@tv-ui/adapter-solidtv/desktop";

const { render } = await startSolidTV({ add: [desktop] });
```

## What it costs

From the [size check](https://github.com/vie-stack/tv-ui/blob/main/scripts/size-check.mjs), gzipped, kit code only (Solid, the router and the renderer are left out), over an app with one styled Button:

| Import | Adds |
| --- | --- |
| `@tv-ui/app` (`stage`, `setupBrowser`) | about 0.6 KB |
| `@tv-ui/app/frame` (`AppFrame`, the scroll bars) | about 2.8 KB |
| `@tv-ui/app/router` (`createNavigation`, the frame, the focus memory, [Back](/docs/back) on every platform and its exit question) | about 11.3 KB |
| `@tv-ui/app/solidtv` (every default extension) and the frame | about 16.6 KB |
| `@tv-ui/app/viestack` (every default extension) and the frame, over an app with one styled Input on `@tv-ui/adapter-viestack` | about 13.5 KB |
| `@tv-ui/app/viewport` and the adapter's `liveViewport` (the opt-in [live resize](#live-resize)) | about 2.6 KB |
| `@tv-ui/app/pixel-ratio` alone (the opt-in [pixel ratio and pinch tracking](#sharp-when-zoomed)) | about 0.3 KB |
| The adapter's `desktop` extension, with the focus scope | about 1.5 KB on solidtv, 0.9 KB on viestack |
| `@tv-ui/app/fps` (the opt-in [FPS counter](/docs/fps), with its graph), over the frame | about 1.1 KB |

An app that imports none of `@tv-ui/app` pays nothing: the kit's plain apps hold none of its code, which the size check enforces.

## Check it

Open every screen at 1920x1080, at a short window (1280x720), on a phone held both ways and on a tablet: each screen scrolls to its end by every input, or fits. Go back from a far card and see the same card focused on the first frame. Reload on a deep link and press Back until the first screen. Open a dialog and press Back: it closes and the screen stays; do it again with the browser's Back button and the mouse's back button.
