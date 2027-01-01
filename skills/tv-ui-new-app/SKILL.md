---
name: tv-ui-new-app
description: Create a new app with tv-ui (under apps/<name> or outside the repo) on @tv-ui/app's defaults - the Vite preset, the renderer's start for @tv-ui/adapter-solidtv or @tv-ui/adapter-viestack, the frame, routes and focus memory - and change a default for every app in @tv-ui/app instead of in one app. Use when asked to start an app, scaffold apps/<name>, or move app-level setup (stage, scroll bars, focus memory, router, index.html, vite.config) into the shared defaults.
---

# Create an app on @tv-ui/app

Read `AGENTS.md` first, then the docs page `website/src/content/docs/en/new-app.md` (the defaults and
how to turn each off). `apps/ott` (routes, every default) and `apps/viestack` (one screen on
`@tv-ui/adapter-viestack`) are built this way. For screens, routes and the gallery, follow the
`tv-ui-app` skill after this one, and `tv-ui-performance` for pages that stay fast on a slow TV.

## The rule

What every app needs lives in `packages/app` (`@tv-ui/app`), on by default, never in an app. An app
holds only its screens, data, state and routes. Before you add setup code to an app (a listener on
`window`, a stage size, a scroll bar choice, a focus helper, a meta tag, a Vite option), ask whether
every app wants it:

- **Yes** → add it to `@tv-ui/app` as a default, with a way to turn it off, a test, a line in the
  docs page's table (en and vi), and its cost in the size check. Then use it from the app.
- **Only some apps** → an option of `@tv-ui/app` (off by default) or its own subpath.
- **Only this app** → the app.

Defaults go through the adapter contract (`HostAdapter` in `packages/base/src/host/types.ts`):
`@tv-ui/app` never imports a renderer except in its two starts (`src/solidtv.ts`,
`src/viestack.ts`). A default that needs something only one adapter has adds an optional member to
`HostAdapter`, implements it in every adapter (`adapter-solidtv`, `adapter-viestack`, `adapter-test`)
and gets a spec in `test/conformance.tsx`. Both adapters must pass it; a skip in an adapter's
conformance test is a gap on its docs page.

## Layout

```
apps/<name>/
  index.html        # <title>, <div id="app">, the module script: the preset adds the rest
  package.json      # private; @tv-ui/app, the kit, the adapter (and @solidjs/router, @solidjs/web)
  tsconfig.json     # extends tsconfig.base.json; paths to packages/*/src, @tv-ui/app included
  vite.config.js    # plugins: [tvApp({ name, workspace })]
  src/
    main.tsx        # startSolidTV / startVieStack, then render(...)
    router.tsx      # createNavigation + createRouter (apps with routes)
    screens/<Screen>.tsx
```

Size a screen from `stage.width` less `sideInset(theme, stage.width)` on each side (`@tv-ui/core`), and give the
frame `narrowTheme(theme, stage.width, stage.ratio)`, so a phone held upright keeps 16 CSS pixels at its sides and draws its
text at a phone's own sizes in CSS pixels (`NARROW_TYPE`), with a TV, a desktop and a tablet unchanged (docs `new-app.md#phones-held-upright`).

The font is the kit's, Geist 400: an app that shows Vietnamese (or can switch to it) passes its
languages to `startSolidTV({ languages: ["en", "vi"] })` (or `glyphs: "vietnamese"`), which loads the
Vietnamese pack atlas; English alone loads the small one, any other language the Latin-1 one; the
default is the page's `<html lang>`. `startVieStack`'s woff holds every character (docs `new-app.md#fonts`).
The kit's themes draw titles and headings semibold (`typography.weight`): an app that wants them so
loads Geist SemiBold with `weights: [600]` on its start and `fontWeights: [600]` on `tvApp` (Geist
Medium is `500`); without them they draw regular (docs `new-app.md#weights`).
Under viestack `tvApp` preloads those web fonts from the page's head; an app that loads another font (`fontUrl`)
sets `fontPreload: false`. An app that shows letters the font lacks (Cyrillic, Chinese) names what draws
them in its theme, `fontFamily: "Geist, sans-serif"`: both starts load the font under the first name, and the
fallback draws under viestack (solidtv's WebGL text needs an atlas with those letters). Bars in the place of text not drawn yet are opt-in: `add: [textSkeleton(theme)]`
(`@tv-ui/adapter-<name>/text-skeleton`, docs `text-skeleton.md`), with the live theme the frame gets.

No `public/fonts` (the preset serves and copies `packages/app/fonts`), no `desktop.ts`,
`scrollbars.ts`, `focus-memory.ts`, `no-server-functions.ts` or `App.tsx` of its own.

## Steps

1. `vite.config.js` in this repository (runs the packages from source):

   ```js
   import { fileURLToPath } from "node:url";
   import { defineConfig } from "vite";
   import { tvApp } from "../../packages/app/src/vite.ts";

   export default defineConfig({
     plugins: [tvApp({ name: "<name>", workspace: fileURLToPath(new URL("../..", import.meta.url)) })],
   });
   ```

   `adapter: "viestack"` for `@tv-ui/adapter-viestack`. Outside the repository: `import { tvApp } from
   "@tv-ui/app/vite"` and no `workspace`.
2. `src/main.tsx`: `const { render } = await startSolidTV({ theme })` (or `startVieStack`), then
   `render(() => <Router>{(p) => <nav.Frame theme={theme}>{p.children}</nav.Frame>}</Router>)`, or
   `<AppFrame>` without routes. `startSolidTV` gives the renderer `solidTVRendererOptions(stage)`,
   whose `textBaselineMode: "cap"` centers a label's capitals in its button as @js-stack/renderer
   does. `startVieStack` gives a phone or a tablet `touchRendererOptions()` (512 KB of pictures a
   frame, text in memory in WebKit); `renderer: { uploadByteBudget, textInMemory }` overrides them.
   `createRenderer` picks the renderer's factory (read once): the default is WebGL's `createRenderer`
   for every app, a TV included; `createDomRenderer` of `@js-stack/renderer/dom` is an opt-in that
   draws the same nodes as DOM elements (slower on a TV, no live texture; docs `dom-renderer.md`).
   Never change an app's default renderer.
3. `src/router.tsx`: `export const nav = createNavigation({ match: (path) => Router.match(path) })`,
   `createRouter({ base: nav.root, scrollRestoration: false, routes })`, each route that a deep link
   can open with `info.parent`. Screens call `nav.push`, `nav.replace`, `nav.reset`, `nav.back`.
   A `Link` (`@tv-ui/component`) with a path of the app's own goes there through `nav.push`:
   `nav.Frame` puts a `LinkProvider` around the app, so no screen wires links by hand.
4. Screens lay out to `stage.width` and `stage.height` from `@tv-ui/app`. Never a fixed 1920x1080,
   never a focus scale (`focus.scale` stays the theme's 1).
5. Add the app to the workspace's `tsconfig` paths (`@tv-ui/app`, `@tv-ui/app/*`) and its
   `package.json` (`"@tv-ui/app": "workspace:*"`).

## Opt-in parts

Not every app wants these, so they are subpaths an app imports, never defaults:

- **Languages and a dark/light switch** (`@tv-ui/app/i18n`, `@tv-ui/component/theme/live`): owner
  rule 14, both switch in place and never draw the app again (no `<Show when={lang()} keyed>`, no
  remount). `createI18n({ fallback, messages, languages, lang })` once in a module, `await
  i18n.ready()` before `render`, `t()` read where text draws; `AppFrame theme={liveTheme(() =>
  themes[name()])}`. A picture the app draws itself (a canvas, a texture of text) redraws in an
  effect that reads `t()` and the theme. Docs `website/src/content/docs/en/languages.md`.
- **FPS counter** (`@tv-ui/app/fps`): `<FpsMeter enabled={fpsFromUrl() || showFps()} />`, last in the
  frame. It draws with the host's Box and Text (above the app through the adapter's `Overlay`), takes
  its frames from the adapter's `frames` or the browser's, and changes its text a few times a second;
  the math is `createFrameMeter` in core (`packages/core/src/fps.ts`). An app keeps the on/off choice
  in its own settings (a switch, saved locally) and `?fps=1` for developers. Docs page
  `website/src/content/docs/{en,vi}/fps.md`; size app `app-fps`, the only one allowed to hold it (`FPS`
  in `scripts/size-check.mjs`).
- **Back button** (`@tv-ui/app/back-button`): `<BackButton nav={nav} label={t("back")} />` after the
  page of a screen with no menu bar (a title's page), in a box that does not scroll. It shows only
  where the app starts with a pointer, never on a TV, and the remote never stops on it; a press goes
  `backOrHome` (back a screen, or the first screen on a page opened directly). It slides up out of
  the stage while the page beside it scrolls down and comes back on a scroll up or at the top
  (`hideOnScroll`, default on; 12 CSS pixels each way, 180 ms). Docs `back.md`; size
  app `app-back-button`, the only one allowed to hold it (`APP_BACK_BUTTON`).
- **Live resize** (`@tv-ui/app/viewport`): `createViewport()`, called inside the app, makes the stage
  follow the window and its pixel ratio with no reload. The start gets `add: [liveViewport]` (from
  `@tv-ui/adapter-solidtv/live-viewport` or `@tv-ui/adapter-viestack/live-viewport`) and
  `browser: { reloadOnResize: false }`; screens lay out to `useViewport()`, not `stage`. On a phone
  it follows a window that turns shorter than its small viewport (`shownHeight`), never while text is
  typed. `heightOnly: true` follows the height alone and keeps `reloadOnResize` for a phone that
  turns (the width an app worked out once stays right). A pinch of
  the page draws the canvas again, sharp, once it settles (`zoom`, `settle`: 150 ms; the stage keeps
  its size). Size app `app-viewport`, the only one allowed to hold it (`APP_VIEWPORT` in
  `scripts/size-check.mjs`).
- **Sharp when zoomed** (`@tv-ui/app/pixel-ratio`): `watchPixelRatio(onChange, { zoom, settle })`
  tells the screen's pixel ratio and the page's pinch (`visualViewport.scale` of the top page, so a
  preview in an iframe follows its page) once they settle, and nothing while they hold;
  `zoomedPixelRatio` caps the canvas (`ZOOM_MAX_PIXELS`, `ZOOM_MAX_SIDE`); `afterSettle(fn, ms)` draws
  again sharp after a gesture of the app's own (show the last frame scaled while it moves).
  `createViewport` uses it; an app's own canvas (a video preview) can too. The docs previews follow
  both (`website/src/previews/stages/solidtv.tsx`). Size app `app-pixel-ratio`; only it and
  `app-viewport` may hold it (`PIXEL_RATIO`).
- **A desktop app** (an editor): `createStage({ desktop: true })` with `createViewport({ desktop: true })`,
  `browser: { inputMode: false, preventZoom: true }`, the adapter's `desktop` extension (a held cursor,
  global shortcuts, the input method beside the caret, tooltips on hover), `desktopDarkTheme` /
  `desktopLightTheme`, and `ignoreTarget: externalTarget()` on the start when DOM elements lie over the
  canvas.
- **Live pixels** (a canvas, a bitmap, a video in a box): `LiveTexture` with the adapter's `liveTexture`
  extension in `add`; see the Live Texture docs page.
- **A frosted panel** (a menu over a moving page, phones and desktops): `Backdrop` with the adapter's
  `backdrop` extension in `add` (not on a TV), and the theme's `backdrop` tokens; a left rail takes it
  as `navRail({ backdrop: Backdrop })`, the fixed top bar as NavLayout's `backdrop={Backdrop}` and the phone's
  drawer as `navDrawer({ backdrop: Backdrop })`. See the Backdrop docs page.
- **A build for old TVs** (`@tv-ui/app/old-tv`): `plugins: [tvApp(), oldTv()]` in the Vite config of the
  build such a TV gets (Chrome 53, a 2018 TV), never of the build other devices get: it lowers the syntax
  that browser compiles over and over, after the minifier, and makes the scripts larger. A function the
  script turns into a string (a worker's code: `"(" + main + ")()"`, `String(f)`, `f.toString()`, a
  template) keeps its text, since Babel's helpers are not where it runs; `pnpm old-tv` checks that the
  renderer's image worker still decodes a picture. Needs
  `@babel/core` and `@babel/preset-env` as dev dependencies. The kit itself calls no API that browser lacks
  (`pnpm legacy`). It also gives the page what that browser misses, so the TV package is the build alone: `OLD_TV_POLYFILLS` first in `<head>` (the built-ins an app's libraries call, `AbortController` among them: `OLD_TV_BUILT_INS`), and below Chrome 61 one classic script (one IIFE, no chunks, `<script defer>`, the entry's top-level await in an async function after its imports; an `import()` that cannot be inlined becomes a rejected promise, since that browser cannot parse it; an entry that also exports fails the build). Rolldown warns that `import.meta` is `{}` there: an app's own `import.meta.url` would break. The app's CSS (files and the page's `<style>`) is written for that browser as well: the plugin sets `build.cssTarget` to its `target`, unless the app sets one, or the minifier would write `rgba(255, 255, 255, .7)` as `#ffffffb3` and four zero sides as `inset: 0`, which Chrome 53 drops. What no target rewrites (flex `gap`, `:focus-visible`, `min()`/`max()`/`clamp()`, `@layer`, `translate`/`rotate`/`scale`), an app leaves out or gives a fallback. The app's own code keeps to Chrome 53 but for those built-ins. Measure a held arrow on the TV itself (or Chromium 53 slowed down), the first
  one after a rest too: a later one runs on code already compiled.

## Turning a default off

Every default has an option (the docs page's table): `off: ["touch"]` on the start (`"truncate"` for
the precise text cut, `"overlay"` for dialogs above the app, which the exit question needs),
`createNavigation({ confirmExit: false })` for Back on the first screen without the question, `browser: {
reloadOnResize: false }`, `scrollBar={null}` on the frame, `tvApp({ html: false })`. `off` keeps the
code; `extensions: [...]` lists exactly what is bundled.

## Check it

- The focus rules (docs `focus-rules.md`) hold with nothing to set up. Give the app a test that walks its pages:
  `testFocus` from `@tv-ui/app/focus-test`, one file per window size, short in the usual run and long
  before a release (`apps/ott/test` is an example). Write no arrow handling between the parts of a screen, no
  focus guard for dialogs and no ring offset of your own.

```bash
pnpm --filter @tv-ui/app typecheck
pnpm vitest run packages/app
pnpm --filter <name> typecheck
pnpm --filter <name> build
pnpm build && pnpm size
```

Then open the app as the `tv-ui-app` skill says (every screen, a short window, a phone, Back from a
far card: the first frame shows it focused, nothing animates). A change to `@tv-ui/app` is a change to
every app: build both `apps/ott` and `apps/viestack`, compare screenshots before and after, and give
the app-* sizes from `pnpm size` in the PR.
