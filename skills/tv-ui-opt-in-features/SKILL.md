---
name: tv-ui-opt-in-features
description: Keep optional features of tv-ui opt-in so an app that does not use them pays no bundle size - separate modules, subpath exports in package.json, sideEffects false, adapter extensions through createRendererWith, and the size check in scripts/size-check.mjs. Use when adding a feature that not every app needs (a menu, search, an icon set, an editing mode, an adapter capability), when adding a package export, or when pnpm size fails.
---

# Opt-in features cost nothing until imported

A TV app ships to low-power devices, so every byte counts. The rule in tv-ui (owner rule 4 in
`AGENTS.md`): **an app that does not import a feature ships none of its code.** An optional feature
is its own module behind its own subpath, every package is `"sideEffects": false`, every entry has a
size app in `scripts/size/` that is its budget, and any growth of a plain app or of a package's core
path is justified byte by byte in the PR. The size check in `scripts/size-check.mjs` enforces this.

An opt-in adapter extension is not done until every adapter has it (owner rule 1): a feature added
as a `HostAdapterExtension` of `@tv-ui/adapter-solidtv` gets its counterpart in
`@tv-ui/adapter-viestack` (the same API, as the same subpath, one module in
`packages/adapter-viestack/src`) in the same PR, with a spec in `test/features.tsx`, which both
adapters run, and a `viestack-<extension>` size app measured against `plain-viestack`.

Packages under `@js-stack/*` follow the same shape for frameworks (owner rule 11): their core imports
no UI framework, and each framework binding (Solid or another) is an optional subpath.

Size is one cost; what a feature makes a TV do per card and per key is the other: `tv-ui-performance`.

## How the build makes it possible

- Every package is ESM with `"sideEffects": false` (`packages/*/package.json`). A module that runs
  code at import time (registers something, patches a global) breaks tree shaking: do not write
  one.
- `packageConfig` in `rolldown.shared.js` builds one output file per source module
  (`preserveModules`). Its entry points are the `exports` of `package.json`: each export
  `./dist/<path>.js` is built from `src/<path>.ts` or `.tsx`. **Adding a subpath = adding one entry
  to `exports`.** Nothing else in the build changes.
- Vitest resolves subpaths from source through the aliases in `vitest.config.js`: a folder with an
  `index` in core, base and component (`@tv-ui/base/select/search` ->
  `packages/base/src/select/search/index`), a file in the adapter
  (`@tv-ui/adapter-solidtv/image` -> `packages/adapter-solidtv/src/image`). `pnpm typecheck`
  resolves them the same way through the `paths` in `tsconfig.source.json`. Follow that shape and
  tests and the type check find the new subpath with no config change.

## Pick the right shape

| What is optional                                  | Shape                                                                                                                                 | Example                                                                                                         |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| A whole component                                 | Its own folder, exported from the package index. Tree shaking drops it when unused; list it in the size check.                        | `packages/component/src/tag/`                                                                                   |
| A feature of a component (a menu, a search field, number scrubbing) | A subpath module that exports a factory; the component takes the factory's result as a prop. | `@tv-ui/component/select/search`: `<Select search={selectSearch()} />`; `@tv-ui/component/number-input/scrub`: `<NumberInput scrub={numberScrub()} />` (`NUMBER_SCRUB` in `scripts/size-check.mjs`) |
| A feature of the Input                            | A `TextFieldExtension` factory, passed in `extensions`.                                                                               | `@tv-ui/component/input/context-menu`: `<Input extensions={[contextMenu()]} />`                              |
| Large data (icons)                                | A subpath with one named export per item, re-exported by base and component.                                                          | `packages/core/src/icons/index.ts`, `packages/base/src/icons/index.ts`, `packages/component/src/icons/index.ts` |
| Data a component takes as a prop (keyboard layouts) | A core subpath folder with one module per item, re-exported by base and component subpaths; the component's default data stays in its core module. | `@tv-ui/core/keyboard-layouts`, `@tv-ui/base/keyboard/layouts`, `@tv-ui/component/keyboard/layouts` |
| Drawing a component needs only for some data (key icons) | A subpath plug-in passed as a prop, or carried by the data itself (a base-level wrapper of the core data adds it); the core data stays plain. | `@tv-ui/base/keyboard/icons`: `keyIcon`, `withKeyIcons(layout)`; `alphanumericGridLayout` of `@tv-ui/base/keyboard/layouts` |
| Core logic only an opt-in feature uses            | A core subpath folder.                                                                                                                | `@tv-ui/core/edit-commands`, `@tv-ui/core/text-tokens`, `@tv-ui/core/grid-edit`                        |
| A feature many components take (a scroll bar)    | Core, base and component subpaths; the components take a factory's result through a type-only prop (`ScrollBarFeature` in `packages/base/src/list/List.tsx`) and render the plain structure without it. It needs an adapter extension too. | `@tv-ui/component/scroll-bar`: `<CardGrid scrollBar={scrollBar()} />` (a row draws a bar only with `horizontal: true`), `<ScrollBarProvider enabled bar={scrollBar()}>` as the runtime switch and the default bar every block's list draws (read with `useScrollBar`, from its own module `packages/base/src/list/default-scroll-bar.ts`, so an app with no block pays nothing), with `createRendererWith([scroll])`; press-and-drag with `scrollBar({ drag: true })` and `createRendererWith([scroll, dragScroll])`; a finger on a phone with `createRendererWith([scroll, dragScroll, touch])` |
| An adapter capability (overlays, images, hover)   | An optional member of `HostAdapter` (`packages/base/src/host/types.ts`), added by a `HostAdapterExtension` in its own adapter module. | `packages/adapter-solidtv/src/image.tsx`, installed with `createRendererWith([image])`                          |
| A look that follows the input in use (the focus ring hidden under the pointer) | A pointer extension (`pointerExtension` in `packages/adapter-solidtv/src/pointer-extension.ts`) in its own module: it runs only with `usePointer`. | `@tv-ui/adapter-solidtv/focus-visible` (`focusVisible`); the size check allows `focus-visible.js` only in `scripts/size/focus-visible.tsx` |
| Work the host's own components would run for every app (focus brought into view, what part of a node shows) | A `HostAdapterExtension` in its own module that fills `listHooks` (`packages/adapter-solidtv/src/list-hooks.ts`); the host calls each hook only if it is set. An extension that needs it applies it itself. | `@tv-ui/adapter-solidtv/reveal` (`reveal`, with `view` and `onScroll`), which `scroll` applies; the size check keeps `reveal.js` and `view.js` out of the plain apps (`scripts/size/reveal.tsx` measures it) |
| A pointer capability only some screens use (every finger of a pinch on one box) | An adapter extension that adds an optional `HostAdapter` member (`gestureTarget`), in its own module of each adapter; the block that uses it does without it (keys only). | `@tv-ui/adapter-solidtv/gestures` and `@tv-ui/adapter-viestack/gestures` for `@tv-ui/block/picture-viewer`; size apps `gestures`, `viestack-gestures` (`GESTURES`) and `block-picture-viewer` (`PICTURE_VIEWER`, with core's `zoom-pan.js`) |
| An extension of `@tv-ui/adapter-viestack` | The same extension, with the same name and behavior, in its own module of `packages/adapter-viestack/src` (a subpath of the same name in its `package.json`). It reaches the core through `internalOf(adapter)` (`src/kit.ts`): pointer layers (`addLayer`, by `order`), key layers (`addKeyLayer`), and the `hooks` it chains. An app passes it to `render(app, renderer, { extensions })`. | `@tv-ui/adapter-viestack/scroll`; `scripts/size/viestack-scroll.tsx` measures it against `plain-viestack`, which must hold none of them |
| A list behavior and the look that follows it (fixed focus and its focus mask) | A host prop the adapter's own extension implements (`fixedFocus`, `scrollPastEnd`, `onFocusPlace` in `ListProps`; the extension chains `listHooks` under adapter-solidtv and `hooks` under adapter-viestack, and applies `reveal`), and a component in a base and a component subpath; a block takes it through a type-only feature prop (`FocusMaskFeature`) whose `list` slot draws the block's List. | `@tv-ui/component/list/focus-mask`: `<ContentRail fixedFocus={1} focusMask={focusMask()} />` or `<CardGrid height={840} fixedFocus focusMask={focusMask()} />` with `createRendererWith([fixedFocus])`; the size check allows `fixed-focus.js` and `list/focus-mask/` only in apps named `*fixed-focus`, `*focus-mask` or `*scroll-past-end` (`FIXED_FOCUS`) |
| A theme that changes while the app runs (dark and light from a setting) | A function in its own module that wraps what the core path already takes (a `ThemeTokens` Proxy for `ThemeProvider`); the components only read tokens where they draw them, which costs a plain app nothing | `@tv-ui/component/theme/live`: `<ThemeProvider theme={liveTheme(() => themes[name()])}>`; the size check allows `theme/live/` only in `theme-live` (`LIVE_THEME`) |
| The app's language, switched while it runs | A signal and plain strings in its own module of `@tv-ui/app`; the kit reads text props where it draws, which costs a plain app nothing | `@tv-ui/app/i18n`: `createI18n({ fallback, messages, languages })`, `t()` in props; the size check allows it only in `app-i18n` (`APP_I18N`) |
| A look over a part of a styled panel (a dialog's content fading out under its title) | A type-only prop on the styled components (`HeaderFade` on `headerFade`, `packages/component/src/overlay`) that the `Panel` hands to the base body as a `veil` it draws and sizes nothing of itself; the feature's module holds the drawing | `headerFade={headerFade()}` from `@tv-ui/component/dialog/header-fade`; size app `dialog-header-fade`, the only one that may hold it (`HEADER_FADE`) |
| A component's look that moves between its parts (the Tabs' sliding selected look) | A type-only feature prop on the base component (`TabsIndicatorFeature` on `indicator`) whose slot hands the feature the component's list (with hooks that wrap each part, so the feature can draw inside the scrolled content), its state and the bar's place; the parts report `onLayout` only when the feature is given. The styled component passes its look through the slot (`look`) and draws none of it itself. | `@tv-ui/component/tabs/indicator`: `<Tabs indicator={tabsIndicator()} />`; the size check allows `tabs/indicator/` only in `tabs-indicator` (`TABS_INDICATOR`) |
| A block's part an app may draw another way (the nav layout's left menu as a rail over the page) | A type-only feature prop on the block (`NavRailFeature` on NavLayout's `rail`) whose slot hands the feature the block's props and its page; the feature in a subpath of the block (`@tv-ui/block/nav-layout/rail`, listed in `BLOCK_OPT_IN`) | `<NavLayout position="left" rail={navRail()} />`; size app `block-nav-layout-rail`, the only block app that may hold it (with the icons its toggle draws and the reduced-motion check) |
| The same for the bar at the top on a phone (its items in a drawer from the left) | A type-only `NavDrawerFeature` on NavLayout's `drawer`; the feature in `@tv-ui/block/nav-layout/drawer` (in `BLOCK_OPT_IN`) | `<NavLayout drawer={navDrawer()} />`; size app `block-nav-layout-drawer`, the only block app that may hold it (with the styled Sheet's code and the `menu` icon) |
| A mode on top of another extension that every app of that extension must not pay for (scrolling past the end on top of fixed focus) | Its own extension that applies the one it builds on and reaches the list only through what that one already reads (the list's end padding under adapter-solidtv, a wrapped `k.geometry` under adapter-viestack), so the shared modules gain no hook | `createRendererWith([scrollPastEnd])` with `<ContentRail fixedFocus scrollPastEnd focusMask={focusMask()} />`; size apps `scroll-past-end` and `viestack-scroll-past-end` whose `// vs:` names the fixed-focus app, so the report shows only the mode's cost; only they may hold `scroll-past-end.js` (`SCROLL_PAST_END`) |
| A list behaviour on top of the reveal (room kept around the focused row as the remote scrolls) | Its own extension that applies `reveal`, chains `listHooks` (adapter-solidtv) or `hooks` (adapter-viestack), and fills a hook another extension reads only when set (`zones.of` in adapter-solidtv's `view.ts`, `k.zone` in adapter-viestack's kit, read by `nearestVisible`); its math in core (`packages/core/src/scroll-margin.ts`) | `createRendererWith([scrollMargin])` with `<List scrollMargin={{ start: 96, end: 160 }} />` or `<NavLayout scrollMargin={…} />`; size apps `scroll-margin` (vs `reveal`) and `viestack-scroll-margin` (vs `viestack-reveal`); only they may hold `scroll-margin.js` and core's `scroll-margin.js` (`SCROLL_MARGIN`) |
| A prop on a host component that needs another way to draw it (`scrollMargin` on a VirtualList) | Its own extension that wraps the adapter's component: without the prop it calls the adapter's own, unchanged; the shared part in base (`packages/base/src/host/virtual-scroll-margin.tsx`), what only one adapter needs given as a small platform object | `createRendererWith([focusScope, scroll, virtualScrollMargin])` with `<VirtualList scrollMargin={{ start: 64, end: 660 }} />`; size apps `virtual-scroll-margin` (vs `scroll-margin`) and `viestack-virtual-scroll-margin`; only they may hold `virtual-scroll-margin.js` (`VIRTUAL_SCROLL_MARGIN`) |
| A different motion for a scroll the core already runs (a spring for the remote's scrolls) | Its own extension that applies `reveal` and takes the scroll over through one hook the core calls only when set (`hooks.scroll` in adapter-viestack's `setOffset`, `listHooks.scrolling` in adapter-solidtv's `trailAtMost`); its math in core (`packages/core/src/spring-scroll.ts`). It reads no other extension's module; it uses core's margin math (`scrollMarginOf`, `keepInMargin`) for a grid's row, which the size check lets the spring-scroll apps hold (`SCROLL_MARGIN_MATH`), never the adapter's `scroll-margin.js`. | `createRendererWith([scrollMargin, springScroll({ settle: 700 })])`, `<List springScroll={450} />`; size apps `spring-scroll` (vs `reveal`) and `viestack-spring-scroll` (vs `viestack-reveal`); only they may hold `spring-scroll.js` and core's `spring-scroll.js` (`SPRING_SCROLL`) |
| A pointer behaviour at a list's ends (the rubber band past them) | Its own extension that applies `scroll` and adds no hook to the drag or the wheel: it follows the same presses and wheels itself (window listeners registered before theirs, or pointer layers just before theirs), wraps `scroll.drag`/`scroll.wheel` to know the bars' lists, and moves a list only past an end; its state and math in core (`createOverscroll`, `overscrollPointer`, `overscrollWheel`, `packages/core/src/overscroll/index.ts`). An app without it, drag scrolling included, is byte for byte the same. | `createRendererWith([scroll, dragScroll, overscroll({ input: "touch" })])`, `<List overscroll={false} />`; size apps `overscroll` (vs `drag-scroll`) and `viestack-overscroll` (vs `viestack-drag-scroll`); only they may hold `overscroll.js` and core's `overscroll.js` (`OVERSCROLL`) |
| A pointer gesture at a list's top that another extension also follows (pull to refresh beside overscroll) | Its own extension (`pull-to-refresh`) whose listeners or layers come before the others', plus one hook the other asks only when set (`pullHooks.take` in adapter-solidtv's `src/pull-hooks.ts`, read by `overscroll`); a component in its own subpath of base and component, in no package index; its state machine in a core subpath (`@tv-ui/core/pull-to-refresh`), reusing `@tv-ui/core/overscroll`'s math | `createRendererWith([dragScroll, touch, pullToRefresh()])` with `<PullToRefresh onRefresh>`; size apps `pull-to-refresh` and `viestack-pull-to-refresh`, the only ones that may hold it (`PULL_TO_REFRESH`) |
| A surface that turns a finger's swipes into steps (a touch pad) | A component in its own subpath of base and component, in no package index, that takes its press through `onPointerDown`/`Move`/`Up` as a carousel's track does, so no adapter gains a hook; its math in a core subpath (`@tv-ui/core/swipe-pad`, `createSwipePad`) | `<SwipePad width height label onStep onPress>` from `@tv-ui/component/swipe-pad`; size app `swipe-pad`, the only one that may hold it (`SWIPE_PAD`) |
| A row that answers a gesture of its own (swiped aside to an action) | A component in its own subpath of base and component, in no package index, that takes its press through `onPointerDown`/`Move`/`Up` as a carousel's track does, so no adapter gains a hook; its math in a core subpath (`@tv-ui/core/swipe-row`) | `<SwipeRow width height actionLabel onAction>` from `@tv-ui/component/swipe-row`; size app `swipe-row`, the only one that may hold it (`SWIPE_ROW`) |
| Work a host component would run for every app (text cut after every character that fits, not after a word) | A `HostAdapterExtension` in its own module that fills a hook the host component checks once: `textHooks.cut` (`packages/adapter-solidtv/src/text-hooks.ts`) under adapter-solidtv, `k.cut` under adapter-viestack; the logic is in core (`truncateText`, `packages/core/src/truncate.ts`) and the extension measures with the adapter's `measureText`. `@tv-ui/app`'s starts turn it on by default, so only the app-* sizes carry it. | `@tv-ui/adapter-solidtv/truncate` (`truncate`); size apps `truncate` and `viestack-truncate`; only they and the app-* apps may hold `truncate.js` (`TRUNCATE`) |
| Text of a script with no spaces (Chinese, Japanese, Thai) wrapped at its width | A rule table in its own core subpath, set by the extension that needs it | `lineRules.breaks` in `packages/core/src/truncate.ts`, `@tv-ui/core/line-break`, `lineBreaks` from `@tv-ui/adapter-<name>/line-breaks` |
| A stand-in for what a renderer has not drawn yet (bars in the place of text) | A `HostAdapterExtension` made from the app's theme (`textSkeleton(theme)`, a live theme recolors it in place) in its own module: under adapter-viestack it hands the renderer's own opt-in part (`@js-stack/renderer/text-skeleton`) the theme's colors, under adapter-solidtv it wraps the adapter's `Text`; the look's tokens are core's (`textSkeletonSheen`, `textSkeletonRadius`), so both look alike. | `startVieStack({ add: [textSkeleton(theme)] })`; size apps `text-skeleton` and `viestack-text-skeleton`, the only ones that may hold it (`TEXT_SKELETON`) |
| A behaviour of another extension (where the remote goes after a pointer scroll) | A `HostAdapterExtension` in its own module that sets a hook of the extension it follows; put it after that one. | `@tv-ui/adapter-solidtv/focus-entry`: `createRendererWith([scroll, nearestVisible])` sets the key entry of `scroll` (`setKeyEntry`, which may take the key and return `true`); the size check allows `focus-entry.js` only in `scripts/size/focus-entry.tsx` |
| Following the pixel ratio and the page's pinch (`watchPixelRatio`, `afterSettle`) | A plain module of `@tv-ui/app` with its own subpath; `createViewport` imports it, `setupBrowser` holds only its own one-query reload check. | `@tv-ui/app/pixel-ratio`; size app `app-pixel-ratio`; only it and `app-viewport` may hold `pixel-ratio.js` (`PIXEL_RATIO`) |
| Resizing the stage with no reload (`setViewport`) | A `HostAdapterExtension` in its own module that resizes the renderer itself and makes the adapter's `viewport()` reactive; the core only reads a hook (`viewportHook`, `k.viewport`). | `@tv-ui/adapter-solidtv/live-viewport` and `@tv-ui/adapter-viestack/live-viewport` (`liveViewport`); size apps `live-viewport` and `viestack-live-viewport`; only they and `app-viewport` may hold `live-viewport.js` (`LIVE_VIEWPORT`) |
| A new kind of drawing (live pixels) | An optional host component (`HostAdapter.LiveTexture`) the extension adds, and a base and a component folder that draw a fallback without it (`useHasLiveTexture()`); what the app drives it with is a plain object (`createLiveSource`), so no app imports a renderer. | `@tv-ui/adapter-solidtv/live-texture` and `@tv-ui/adapter-viestack/live-texture`; size apps `live-texture` and `viestack-live-texture` (`LIVE_TEXTURE`) |
| A new kind of drawing over what is behind (a frosted panel) | The same: an optional host component (`HostAdapter.Backdrop`), a base and a component folder that draw the box's color without it (`useHasBackdrop()`), and a block option that takes the component from the app (`navRail({ backdrop })`), so the block's own size app holds none of it. | `@tv-ui/adapter-solidtv/backdrop` and `@tv-ui/adapter-viestack/backdrop`; size apps `backdrop` and `viestack-backdrop` (`BACKDROP`, `BACKDROP_EXTENSION`) |
| Several small host services only one kind of app wants (a held cursor, global shortcuts, the input method beside the caret) | One extension for that kind of app that wraps the adapter's members (`openTextInput`, `FocusScope`), its logic shared in base (`desktopAdapter`, `packages/base/src/host/desktop.ts`) and each adapter giving it a small platform object. | `@tv-ui/adapter-solidtv/desktop` and `@tv-ui/adapter-viestack/desktop`; size apps `desktop` and `viestack-desktop` (`DESKTOP`) |
| A DOM element laid over the canvas at a node's place (a web ad) | An optional host member (`HostAdapter.pagePlace(node, callback)`) that the adapter's own extension adds, its frame loop shared in base (`pagePlaceAdapter`, `packages/base/src/host/page-place.ts`) with each adapter giving a small platform object (`rect`, `area`, `covered`, `toPage`); the component in its own subpath of base and component, in no package index, which falls back without the member. | `@tv-ui/component/ad-slot` (`<AdSlot provider={insProvider(...)} />`) with `@tv-ui/adapter-solidtv/page-place` and `@tv-ui/adapter-viestack/page-place`; size apps `page-place`, `viestack-page-place` (`PAGE_PLACE`) and `ad-slot` (`AD_SLOT`) |
| Something the whole app hears from the pointer (a right click anywhere) | An optional host member that takes a listener (`HostAdapter.onRightClick`), added by the adapter extension that already handles that event, asked only after the focusable under the pointer; the component in its own subpath, drawing nothing without the member. | `@tv-ui/component/context-menu` (`<ContextMenu items={...} />`) with `@tv-ui/adapter-<name>/right-click`; size app `page-context-menu` (`PAGE_CONTEXT_MENU`) |
| An option whose rules only some apps need (which DOM elements are not the app's) | The core takes a plain function; a helper the app imports builds it. | `ignoreTarget: externalTarget(".editor")` |

Rules for each shape:

- The component's own module must not import the feature. It only knows the type of the prop
  (`SelectSearch`, `TextFieldExtension`). The plain path never reaches the feature module.
- Base and component each have their own subpath when both have a version: the base one holds
  behavior, the component one wraps it with the theme (`packages/base/src/select/search/index.tsx`
  and `packages/component/src/select/search/index.tsx`). Inside base or component, import a
  sibling subpath through the package name (`import { menuKeys } from "@tv-ui/base/select/search"`)
  so it stays external and is not bundled twice.
- An optional host capability is optional in `HostAdapter` (`Overlay?`, `Image?`, `FocusScope?`,
  `clipboard?`). Kit code checks it (`useHasImages()`) and falls back (Avatar shows initials,
  Icon an empty box of its size, Highlight a rounded outline or horizontal bar for `"circle"` and
  `"crossed-off"`). An adapter extension is a function
  `(adapter: HostAdapter) => HostAdapter`, in its own file and its own `package.json` export.
  Document it in its header comment: `// Opt-in: createRendererWith([image], options, target)`.
- Comment the subpath's `index` with how to use it, as the existing ones do:
  `// The icon set: import { play, search } from "@tv-ui/base/icons". Each icon is its own export, ...`.

## Add the subpath to package.json

```json
"./select/search": {
  "types": "./dist/select/search/index.d.ts",
  "import": "./dist/select/search/index.js"
}
```

Folders in core, base and component use `<path>/index`. Adapter files use `./dist/<name>.js`.

## Prove it with the size check

`scripts/size-check.mjs` bundles every app in `scripts/size/` the way an app would (rolldown,
minified, the built `dist`, Solid and the renderer external) and gzips it.

- **Plain apps** (`plain-base.tsx`, `plain-component.tsx`, `plain-button.tsx`) must contain no
  module whose path matches `FEATURE` or `UNUSED`, and must not grow more than 1% (`NOISE`) over
  `scripts/size-baseline.json`.
- **`block-search`** (the search block with its default keyboard) is held to
  `scripts/size-baseline.json` the same way (`BUDGETED`), so another keyboard stays opt-in.
- **The `app-*` apps** (`app-setup`, `app-frame`, `app-router`, `app-solidtv`, `app-viestack`, `app-fps`) measure `@tv-ui/app`
  and are held to the baseline too. `app-fps` (the frame with the opt-in FPS counter, `// vs: app-frame`)
  is the only app that may hold `@tv-ui/app/fps` and its meter in core (`FPS`); the defaults must not. `@tv-ui/app`'s modules count as features (`FEATURE`): no other app
  may hold them. `app-solidtv` and `app-viestack` hold every default extension on purpose (`DEFAULTS`).
- **Every other app** shows what one feature or component costs on top of its plain app
  (`plain-component` by default, or the one named in a first-line `// vs: plain-button` comment).

When you add an optional feature:

1. Add `scripts/size/<feature>.tsx`: the plain styled `Input` plus the feature, with the adapter
   extensions it needs. Copy `scripts/size/select-search.tsx` (a component feature),
   `scripts/size/context-menu.tsx` (an Input extension), `scripts/size/tooltip.tsx` (an overlay) or
   `scripts/size/dialog-drag.tsx` (a feature of an overlay, `drag={dragToClose()}`; a rule in
   `scripts/size-check.mjs`, `DIALOG_DRAG`, keeps it out of every other app, the plain Dialog's
   included; `scripts/size/dialog-resize.tsx`, `resize={dialogResize()}`, is the same with
   `DIALOG_RESIZE`).
2. Add the feature's module paths to `FEATURE` (or to `UNUSED` for a component a plain app does not
   render) in `scripts/size-check.mjs`, so a leak into a plain app fails the check.
3. Run:

   ```bash
   pnpm build
   pnpm size
   ```

   It must end with `Size check passed: the plain apps hold no opt-in feature code, and each block app only its own blocks.` and list your
   app's `+N over plain-component`. Put that number in the PR body, and explain any growth of a
   plain app or a core path byte by byte.

   The Keyboard's opt-in layouts have a rule of their own: a `keyboard/layouts` or
   `keyboard-layouts` module may appear only in an app named `keyboard-<something>.tsx`
   (`KEYBOARD_LAYOUTS`), so `keyboard.tsx`, with the default layouts, proves they stay out.
   Icon code (`base/dist/icon`, `core/dist/icons`, `keyboard/icons`) may appear only in a keyboard
   app named for icons (`keyboard-grid`, `keyboard-all-layouts`: `ICON_CODE`), so `keyboard.tsx` and
   `keyboard-vietnamese.tsx` prove a keyboard with no icon layout ships no icon code.
   Scroll Bar code (`scroll-bar` modules and the adapter's `scroll.js`) is in `FEATURE`; in a block
   app it may appear only in one named `block-<name>-scroll-bar.tsx` (`SCROLL_BAR_CODE`), so
   `block-rail.tsx` proves a rail without a bar ships none of it. The adapter's `drag-scroll.js` is
   in `FEATURE` too, and may appear only in an app named `drag-scroll*` (`DRAG_SCROLL`), so
   `scroll-bar.tsx` proves a bar without `drag` ships none of it. The adapter's `touch.js` is in
   `FEATURE` and may appear only in an app whose name ends in `-touch` (`TOUCH`):
   `drag-scroll-touch.tsx` measures what it adds over `drag-scroll.tsx`.
   The adapter's `links.js` may appear only in `links`, `viestack-links`, `link-menu` and
   `link-status` (`LINKS`); a Link's menu (`link/menu`) only in `link-menu` and the link chip
   (`link/status`) only in `link-status` (`LINK_MENU`, `LINK_STATUS`). `link.tsx` measures a Link
   with neither.

4. If a plain app grows on purpose (the extension point itself got a new prop), record the new
   baseline with `node scripts/size-check.mjs --write`, commit `scripts/size-baseline.json`, and say
   why in the PR.

## Blocks

`@tv-ui/block` has one subpath per block (`@tv-ui/block/rail`), each listed in `exports`, and
optional block behavior is a subpath of its block (`@tv-ui/block/player-controls/pointer-seek`,
passed in through a prop such as `timelineExtensions`; `@tv-ui/block/search/keyboard`, whose
`searchKeyboard(layouts)` goes in `SearchPanel`'s `keyboard`; `@tv-ui/block/search/filters`, whose
`<SearchFilters>` chips (a styled Tabs bar) go in `SearchPanel`'s `filters`; `@tv-ui/block/card/shimmer`, whose
`artworkShimmer()` goes in a `Card`'s, `ContentRail`'s or `CardGrid`'s `artworkLoading` and an
`Artwork`'s `loading`; `@tv-ui/block/card/marquee`, whose `titleMarquee()` goes in their
`titleMarquee`; `@tv-ui/block/hero/slides`, whose `heroSlides()` goes in a `HeroBanner`'s `slides`;
`@tv-ui/block/hero/portrait`, whose `heroPortrait()` goes in its `portrait` (a phone's poster backdrop);
`@tv-ui/block/hero/video`, whose `heroVideo()` goes in its `video` (a trailer in the picture's place, its `compact` folding the text meanwhile through the feature's `text()`, so the plain hero holds none of it: `block-hero` is held to the size baseline, at most 16 bytes of minified growth) with `HeroMuteButton`;
`@tv-ui/block/hero/parts` and `@tv-ui/block/hero/button`, components an app puts in the banner's slots
`rank`, `logo`, `chips`, `aside` and `actions`). A block's richer parts are slots that take elements
(or a feature function), never string props drawn by the block itself: a banner without them carries
none of their code. A block of its own can be opt-in too (`@tv-ui/block/skeleton`, `@tv-ui/block/item-window`: in
no other block's `BLOCK_DEPS`, and left out of the package root). The size check bundles one app per block,
`scripts/size/block-<name>.tsx`:

- A block app may contain only that block's modules, those of the blocks it is built from
  (`BLOCK_DEPS` in `scripts/size-check.mjs`) and `shared`, and no opt-in Input module.
- A block's opt-in module (matched by `BLOCK_OPT_IN`) may appear only in the app named after it
  (`block-player-controls-pointer-seek.tsx`, `block-search-keyboard.tsx`, `block-card-shimmer.tsx`,
  which may also hold the base Skeleton and its frame loop: `SHIMMER_CODE`; `block-card-marquee.tsx`,
  which may also hold the Marquee and its clock: `MARQUEE_CODE`; `block-hero-slides.tsx`;
  `block-hero-parts.tsx` and `block-hero-button.tsx`, which may also hold the icon code: `ICON_CODE_ANY`).

A new block adds its app and its `BLOCK_DEPS` entry; a new opt-in block module adds its app and
its path to `BLOCK_OPT_IN`.

## When the check fails

- `contains opt-in feature or unused component modules`: a plain path imports the feature. Find
  the import (often a re-export in an `index.ts`, or a helper moved into a shared file) and move
  the code behind the subpath.
- `grew from A to B bytes gzipped`: the plain path got bigger. Move the new code into the feature's
  module, or justify and rewrite the baseline.
