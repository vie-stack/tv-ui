# AGENTS.md

This file gives shared guidance to coding agents working in this repository.
Keep project rules here; `CLAUDE.md` imports this file.

## Project overview

tv-ui is a UI kit for TV apps: components driven by a remote control (arrow keys, OK, Back),
drawn on a 1920x1080 stage, with an optional pointer and touch. The kit is written for
Solid 2 (`solid-js` ^2.0.5). It does not depend on any one TV renderer: it draws through an
**adapter**. Two adapters run it: `@tv-ui/adapter-solidtv` on `@solidtv/solid` and
`@solidtv/renderer`, and `@tv-ui/adapter-viestack` on `@js-stack/renderer` (WebGL1, from the
`vendor/stack` submodule). The kit packages (core, base, component, block) list only `solid-js` as a
peer and never import a renderer; only the adapters depend on one. `@tv-ui/app` holds the setup
every app shares (see below): renderer-agnostic too, except its two starts, `@tv-ui/app/solidtv` and
`@tv-ui/app/viestack`, which take their adapter and renderer as optional peers.

The packages are published under the `@tv-ui` scope. Each layer depends only on the layers
below it:

| Package                     | Folder                     | What it holds                                                                                                                                                                                                                                                                     |
| --------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@tv-ui/core`               | `packages/core`            | Pure logic with no dependencies: theme token types (`src/tokens.ts`), easing, color, toggle, list, range, select, number, OTP, on-screen keyboard (`src/keyboard.ts`: layouts as data, key geometry, focus by position, accents; opt-in layouts in `src/keyboard-layouts`), focus-group and overlay state, accessibility labels (`src/a11y.ts`), a narrow stage's side inset and larger text (`src/narrow.ts`: `sideInset`, `isNarrow`, `narrowTheme`, `NARROW_INSET` and `NARROW_TYPE`: a phone's 16 CSS pixels at its sides and its text sizes in CSS pixels, as `spacing.narrow` and the typography; `controlHeight` and `NARROW_CONTROL_HEIGHT`: a control a finger presses at least 36 CSS pixels tall there), text annotation geometry and SVGs (`src/highlight-mark.ts`), a picture's zoom and pan and the swipe between pictures, `rubberBand` in `src/swipe.ts` (`src/zoom-pan.ts`: `clampPan`, `zoomAbout`, `pinchZoom`, `swipeTurn`, `pictureSpacing`), the icon set (`src/icons`), desktop editor helpers (`src/split-pane.ts`, `src/collapsible.ts`, `src/color-picker.ts`, `src/tree.ts`, opt-in `src/number-scrub`, opt-in `src/pull-to-refresh`: the pull's state machine on `src/overscroll`'s math, opt-in `src/swipe-row`: how far a swiped row goes and whether it stays open, opt-in `src/swipe-pad`: a finger's swipes on a touch pad as steps). Plain functions. |
| `@tv-ui/base`               | `packages/base`            | Unstyled behavior: focus, keys, state, accessibility and the host contract (`src/host`), with the DOM helpers every browser adapter shares (`src/host/dom.ts`: `toHostKey`, `openTextInput`, `isEditingText`, `externalTarget`; `src/host/desktop.ts`: what both adapters' `desktop` extension shares). Its components draw only through host components (`Box`, `Text`, `Focusable`, `HostList`, …). Includes desktop-ready controls (`SplitPane`, `Collapsible`, `Accordion`, `ColorPicker`, `TreeView`, `LiveTexture` with `createLiveSource` (`src/live-texture`: a live canvas, bitmap or video in a box), opt-in `@tv-ui/base/number-input/scrub`, hover-triggered `Tooltip`, opt-in `@tv-ui/base/pull-to-refresh`, opt-in `@tv-ui/base/swipe-pad`, opt-in `@tv-ui/base/swipe-row`, opt-in `@tv-ui/base/ad-slot` (`AdSlot`: a web display ad laid over the canvas at its box's place; see Ad slot below)). Their look comes from the props you pass.                                                  |
| `@tv-ui/component`          | `packages/component`       | The styled kit: each base component with the theme's look (`darkTheme`, `lightTheme`, `useTheme` in `src/theme/Theme.tsx`, plus opt-in compact `desktopDarkTheme` / `desktopLightTheme` in `src/theme/desktop.ts`).                                                                                                                                                       |
| `@tv-ui/block`              | `packages/block`           | OTT screen blocks built from the styled components: `Card` (its `variant`: 2:3 `poster`, 16:9 `landscape`, 1:1 `square` for a logo, a channel or an album, whose text shows as a poster's; `ContentRail`, `CardGrid` and the skeletons take the same), `ContentRail`, `RankRail` (`@tv-ui/block/rank-rail`: a top 10, see Rank rail below), `HeroBanner`, `CardGrid`, `TopNav`, `SideNav`, `NavLayout` (a screen's frame with its menu at the top or on the left, from one `position` prop; at the top the bar stays fixed over the page as it scrolls (`fixed`, default `true`: Up from the first row and Down from the bar through two `FocusScope`s, the page starting with a `skipFocus` box `topNavHeight(theme)` tall, the bar's height added to `scrollMargin`'s start, a `colors.background` fill or `backdrop` once the page left its top), `scrollBarFull` draws the page's scroll bar after the fixed bar, so its track runs from the stage's top edge over the bar (a desktop's, as a web page's bar beside its fixed header; default `false`, the bar drawn over the scroll bar's top; spec "nav layout: with scrollBarFull…" in `test/features.tsx`), `endAt="edge"` puts `end` at the bar's right edge; `onStartPress` makes `start` (a logo) and the drawer's `header` a click or a tap that leads home, outside every list so the remote never stops on it; a menu item's `icon` is a text glyph or a `NavIcon`, a vector icon the app draws in the color, size and stroke the menu gives, which shows whatever fonts a TV has: `navIconSize(theme)`, 1.25 times the label's font size (`NAV_ICON_SCALE`), with `navIconStroke()`, a stroke as thick as the label's letters (`NAV_TEXT_STEM`), sized from the font, never a fixed number; `NavIconButton` (`@tv-ui/block/top-nav`) is the bar's square icon button for `end`, as tall as a tab (on a narrow stage a compact square around its icon, `navButtonSide`: 2 times the bar's font, `NAV_BUTTON_SIDE`, 32 CSS pixels on a phone, 4 around its 24-pixel icon, shorter than the bar, which keeps its height, with `navButtonGap` between them, half the font, `NAV_BUTTON_GAP`, 8 CSS pixels), and the drawer's default menu button, its icon 1.25 times the bar's font and 1.5 times it on a narrow stage (`NAV_BUTTON_ICON_SCALE`, 24 CSS pixels by a phone's 16-pixel menu text)), `TitleDetail` (`descriptionLines`: the lines its description shows, `0` whole, so a "More" action expands a long biography in place; `detailDescriptionWidth` and `detailDescriptionLines` tell an app whether its text is cut; `logo`, the title's art in the title's place: a `HeroLogo` with `keepBox` in the box `detailLogoSize` gives, two title lines tall, so the title stands there while the picture is on its way or when there is none, and `TitleDetailSkeleton`'s `logo` lays out the same box; `detailRowGap(theme, width)`, the gap between the page's rows, `spacing.xl` and `lg` on a narrow page, for an app that draws a row closer to the one above it), `EpisodeList`, `PlayerControls`, `SearchPanel`, `ProfilePicker`, `SettingsList`, states. One subpath per block (`@tv-ui/block/rail`); opt-in parts are subpaths of their block (`@tv-ui/block/player-controls/pointer-seek`, `@tv-ui/block/search/keyboard`, `@tv-ui/block/search/filters` (a search's filter chips: a styled Tabs bar of `variant="chip"`; a page's sections that should look like the app's menu take the styled Tabs' `variant="nav"`, `TopNav`'s item look: the selected tab in `colors.secondary`, the others clear, `radius.md`), `@tv-ui/block/card/shimmer`, `@tv-ui/block/card/marquee`, `@tv-ui/block/nav-layout/drawer` (`navDrawer()`, NavLayout's `drawer`: on a narrow stage, `isNarrow`, the bar shows `start`, then `end` and a menu button at its right edge, and the items go into the styled Sheet from the left, which spans the stage (the drawer, then a clear place over the scrim); a tap on an item or OK chooses it and closes it, a tap on the scrim and Back close it; a mostly horizontal drag to the left on the drawer or the scrim pulls it through the base Sheet's `pull` (`SheetPull`: the panel follows, the scrim fades) and closes it past a third of its width or flung, else it eases back; `menuButton` and `backdrop` options; a TV and a wide stage keep the tabs; the choice is a memo of `isNarrow` alone and the bar's `start` is made once, so a live theme or language switch makes no part of the bar again), `@tv-ui/block/nav-layout/rail` (`navRail()`, NavLayout's `rail`: the left menu as a rail collapsed to its icons with the logo mark and the items centered top to bottom and a toggle at the bottom, which opens over the page under a scrim with its labels, never moving the page; Left from the page, the toggle, a click or a tap open it, Right, Back, the scrim close it; `NavRailButton` for `end`; on a stage shorter than its parts the logo stays at the top, `end` and the toggle at the bottom, and only the items scroll between them in a clip box (keys, the wheel, a drag, the app's scroll bar in the rail's side padding; spec "nav rail: on a stage shorter than its parts…"); `navRail({ backdrop: Backdrop })` draws it frosted, a blur of the page behind it under a lighter scrim, solid where the GPU cannot; `navRail({ backToMenu: true })` makes Back that the page leaves open it on the current item, and Back from a rail so opened the app's (spec "nav rail: with backToMenu…"); see the focus skill), and the hero's `@tv-ui/block/hero/slides`, `@tv-ui/block/hero/parts`, `@tv-ui/block/hero/button`, `@tv-ui/block/hero/portrait` and `@tv-ui/block/hero/video`: see Hero below), and the pages' placeholders are `@tv-ui/block/skeleton`; `@tv-ui/block/picture-viewer` is `PictureViewer`, pictures full screen one at a time: see Picture Viewer below. |
| `@tv-ui/app`                | `packages/app`             | The setup every app shares, on by default, one subpath each: the stage and the browser setup (`src/stage.ts`, `src/browser.ts`: the stage covering the window on a TV, a desktop or a phone, plus `createStage({ desktop: true })` for 1:1 CSS pixels, input modes (`inputMode: false`), the remote's keys, the wheel (`preventZoom`), DOM coexistence (`ignoreTarget: externalTarget()`), the reload on resize), `scroll-bars` (the device's default bar, the "Show scroll bars" setting), `focus-memory` (focus and every list's scroll position and remembered item given back on Back, at once, through the host contract), `frame` (`AppFrame`: theme, default scroll bars, Back; `seeThrough` draws no background, so with `startVieStack`'s `seeThrough` (a canvas that clears to transparent, a WebGL context with alpha) a DOM element behind the canvas, a trailer under `heroVideo()`, shows where nothing is drawn, the page's `html` holding the theme's background), `router` (`createNavigation` on `@solidjs/router`: screen stack, deep links, the 404 restore, `nav.Frame`, which gives every `Link` below it the router's `push` through a `LinkProvider`, and Back on every platform from `back` (`src/back.ts`): the browser's Back (`popstate`, through the router's `useBeforeLeave`), the mouse's back button and Alt+Left / Cmd+[ go down the focus path as an Escape key (`sendBack`), so an open layer closes before the screen goes back, and Back on the first screen asks first (`exit-confirm`: `ExitConfirm`, the styled AlertDialog, Cancel and Exit side by side, the focus on Cancel; `confirmExit` gives its texts or `false`), then calls `exit` (default `exitApp`: webOS `platformBack`, Tizen `exit`); docs `website/src/content/docs/en/back.md`), the renderer starts `solidtv` (`startSolidTV`, the adapter's default extensions, `overlay` among them) and `viestack` (`startVieStack`), `no-server-functions`, `vite` (`tvApp`, the Vite preset: base, JSX, colors, the page's meta and CSS, the default font in `fonts/`, and under viestack a `<link rel="preload">` of its web fonts, `fontPreload`), `font` (in the main entry: the default font, Geist 400, `APP_FONT`; `glyphsFor(languages)` picks the MSDF atlas `startSolidTV` loads from its `languages` (default the page's `<html lang>`) or `glyphs`: `"basic"` (ASCII, 94 KB), `"latin"` (and Latin-1) for another language than English, `"vietnamese"` (the Vietnamese pack, about three times the basic one) when Vietnamese is among them, so an app without Vietnamese downloads none of it; `startVieStack`'s woff holds every character (the Vietnamese letters add about 2 KB); a theme's `typography.fontFamily` may name a fallback for the letters the font lacks (`"Geist, sans-serif"`), and both starts load the font under its first name (`src/family.ts`: `ownFamily`, `faceNames`; the fallback draws where the browser draws the text, never in an MSDF atlas; the kit's themes name none); the opt-in faces Geist Medium (500) and SemiBold (600) (`AppWeight`, `fontFile(weight)`, `atlasFile(glyphs, weight)`), loaded only with the starts' `weights` (`startSolidTV` as their own family, `faceFamily`: `"Geist600"`; `startVieStack` as web fonts of the family with their `weight`), each then registered with `addFontFace`, and copied into a build only with `tvApp({ fontWeights })`; docs `website/src/content/docs/en/new-app.md#fonts` and `#weights`). Opt-in, not a default: `back-button` (`BackButton`, a round Back button with the arrow icon in the stage's top left corner at the side inset, over a screen with no menu bar, slid out of the way while the page scrolls down and back on a scroll up or at its top (`hideOnScroll`), shown only where the app starts with a pointer (`startsWithPointer()`; never on a TV), in no list so the remote never stops on it, at least 44 CSS pixels, black at 45% with a white arrow; `backOrHome(nav, home)`: `nav.back()` while the app added entries, else the first screen in place; docs `website/src/content/docs/en/back.md#a-back-button-on-a-screen-with-no-menu-bar`; specs `back button:` in `test/features.tsx`; size app `app-back-button`, the only one that may hold it, `APP_BACK_BUTTON`), `pixel-ratio` (`watchPixelRatio`, `readPixelRatio`, `zoomedPixelRatio`, `afterSettle`: the screen's pixel ratio and the page's pinch followed once they settle, so a canvas is drawn again sharp after a browser zoom, another screen or a pinch, within `ZOOM_MAX_PIXELS`/`ZOOM_MAX_SIDE`; used by `viewport` and the docs previews; docs `website/src/content/docs/en/new-app.md#sharp-when-zoomed`), `fps` (`FpsMeter`, an FPS counter drawn with the host's Box and Text in a corner of the stage, above the app through the adapter's `Overlay`; `fpsFromUrl()` reads `?fps=1`; its math is `createFrameMeter` in `packages/core/src/fps.ts`; docs `website/src/content/docs/en/fps.md`), `i18n` (`createI18n`: the app's languages, `lang()` a signal, `t()` reading it, other languages as strings or loaders that load before the switch shows, `ready()` before the first frame; the language switched in place, owner rule 14; docs `website/src/content/docs/en/languages.md`), `viewport` (`createViewport()`, called inside the app: the stage follows the window, its pixel ratio and a pinch of the page (once it settles, the stage's size kept) with no reload, through the adapter's `setViewport`; with `add: [liveViewport]` and `reloadOnResize: false`), `old-tv` (`oldTv()`, a Vite plugin beside `tvApp` that writes the built scripts for an old TV's browser, Chrome 53: `let`, destructuring, `for...of`, default parameters and spread lowered after the minifier, since V8 5.3 throws its compiled code for them away again and again; a function whose source the script makes a string, such as @js-stack/renderer's image worker, keeps its text, since Babel's helpers are not where it runs; Babel is its optional peer; `pnpm old-tv` checks it in headless Chrome; it also puts `OLD_TV_POLYFILLS` first in the page's `<head>`, a classic ES5 script that defines where missing the built-ins an app's libraries call (`OLD_TV_BUILT_INS`: `globalThis`, `queueMicrotask`, `AbortController` and `AbortSignal`, whose aborts also reject a `fetch` given the signal, `.at`, `flat`/`flatMap`, `Object.fromEntries`/`values`/`entries`, `finally`, `padStart`/`padEnd`, `matchAll`), and below Chrome 61 (`classic`) makes the build one classic script: one IIFE with no chunks, `<script defer>`, no module preload, an entry's top-level await run in an async function after its imports (`wrapTopLevelAwait`), so an app's TV package is its build alone). Docs: `website/src/content/docs/en/new-app.md`. |
| `@tv-ui/adapter-solidtv`    | `packages/adapter-solidtv` | The adapter for `@solidtv/solid`: host components, focus, pointer, announcer, and opt-in extensions (`overlay`, `image`, `focus-scope`, `hover`, `clipboard`, `right-click`, `links`, `paste-files`, `motion`, `scroll`, `reveal`, `drag-scroll`, `focus-entry`, `focus-visible`, `touch`, `fixed-focus`, `scroll-past-end`, `scroll-margin`, `virtual-scroll-margin`, `spring-scroll`, `truncate`, `line-breaks`, `text-skeleton`, `live-texture`, `backdrop`, `live-viewport`, `desktop`, `pointer-target`, `gestures`, `overscroll`, `pull-to-refresh`, `page-place`), one module each. `reveal` (`src/reveal.ts`, with `view`/`onScroll` from `src/view.ts`) reaches the host's lists only through the hooks in `src/list-hooks.ts`, so a plain app ships none of it.                                         |
| `@tv-ui/adapter-viestack`    | `packages/adapter-viestack` | The adapter for `@js-stack/renderer`: `viestack(renderer, options)` and `render(app, renderer, { extensions })` (`src/adapter.ts`), with the internals its extensions share (`src/kit.ts`, reached through `internalOf(adapter)`). It offers every feature and extension of `@tv-ui/adapter-solidtv` with the same names and behavior, as the same opt-in subpaths (`overlay`, `focus-scope`, `image`, `clipboard`, `paste-files`, `motion`, `hover`, `right-click`, `links`, `reveal`, `scroll`, `drag-scroll`, `touch`, `focus-entry`, `focus-visible`, `fixed-focus`, `scroll-past-end`, `scroll-margin`, `virtual-scroll-margin`, `spring-scroll`, `truncate`, `line-breaks`, `text-skeleton`, `live-texture`, `backdrop`, `live-viewport`, `desktop`, `pointer-target`, `gestures`, `overscroll`, `pull-to-refresh`, `page-place`), one module each, so a plain app ships none of them; `gesture-debug` is its own (a debug overlay, no feature). The renderer has no focus, keys or pointer, so the core keeps the kit's focus model itself (lists, `VirtualList`'s window, scopes, overlays, `focus(node, { instant })`, `parentNode`/`childNodes`) over the renderer's nodes, hit-tests the pointer, and fills what the renderer lacks (`width`/`height`/`color` transitions, `onLayout`, a box's own `x` in a column); the `image` extension leaves a raster picture's `fit`, `onLoad` and `onError` to the renderer (its file downloaded once, by the renderer's decoder; never probed by the browser) and adds SVG (drawn at its box's size times the renderer's `ratio`, never below 1, as @solidtv/renderer draws one, on a canvas cleared first, since some Android web views hand out a new canvas with an earlier picture in it), tint and an SVG's `contain`/`cover`. Extensions add pointer layers (`addLayer`, ordered) and key layers (`addKeyLayer`, real keys before the focus engine) and chain the `hooks` (`scrolled`, `laidOut`, `focused`, `pointer`, `easing`, `scroll`, `geometry`). It honors the three @solidtv/solid props the blocks put on plain boxes (`src`, `onEvent`, `forwardStates`), and `textGroup`, its own (typed on every box in `src/augment.ts`, read once): Card sets it so its title and subtitle show together, the renderer's `textGroup` (stack PR #40); as under @solidtv/solid, a box with a `src` is drawn by its image alone, its `color` the image's tint and never a fill (`boxImage`, `Meta.picture`), so nothing (no white) shows until the image is in, and its `onEvent.loaded` / `failed` come from the renderer's own `onLoad` / `onError`, once the image is drawn (never from a browser probe, which would let the placeholder go before the upload). A row or column of the renderer puts a child at `_lx`/`_ly` (`Node.place`, since stack PR #13) and adds the child's own `x`/`y`; the adapter reads a node's place as both (`startOf` in `src/kit.ts`) and `KitNode` keeps the kit's own offset across the line only (its `place` override). Its one gap (rotation) and what the renderer's PR #13 lets it simplify are on its docs page (`website/src/content/docs/en/adapter-viestack.md`), with the comparison table of both adapters. |
| `@tv-ui/adapter-test`       | `packages/adapter-test`    | A private, headless adapter for unit tests. Host nodes become plain records and a small focus engine drives Enter and the arrows. Not published.                                                                                                                                  |

Other folders:

- `vendor/stack`: a git submodule of [vie-stack/stack](https://github.com/vie-stack/stack), pinned to a commit. `@js-stack/renderer` is not on npm: its `packages/renderer` and `packages/focus` are members of this workspace (`pnpm-workspace.yaml`), built by `pnpm build` with their own build script, and linked with `workspace:*`. Clone with `--recurse-submodules` (or run `git submodule update --init`); both workflows check out submodules. The `live-texture` and `live-viewport` extensions need its `@js-stack/renderer/resize` entry and dynamic textures (dd96bc3 or later). Text that matches its glyphs at a pixel ratio above 1 (a Tooltip's text centered in its bubble, an Input's caret after the last character, with a system font whose spacing changes with its size) needs stack PR #34 (62f843a on its main) or later, which measures a line at the size it is drawn at (stack PR #34). A held key in a grid that brings new pictures each step (LinkFim's Genres) needs stack PR #44 (39c6df4 on its main) or later: at most 6 picture loads at once, the newest first, and a text line that fits measured once. Transparent pictures and icons without a thin line or box of an earlier picture at their edges (an icon centered in a button, a title logo) need stack PR #49 (c823e45 on its main) or later, which clears an atlas entry's padding where a freed picture was. The `backdrop` extension needs `@js-stack/renderer/backdrop` (stack PR #51, 9765c00 on its main) or later. A touch fling past rows of new pictures on a phone that uploads no more than about 2 MB of them in a frame needs stack PR #50 or later: a byte budget for a frame's uploads (`uploadByteBudget`), since a WebGL upload returns before the GPU copies it and the time budget does not see its cost. The first scroll past new pictures on a phone keeping its frames needs stack 2643684 (stack PR #50) or later: a picture past `uploadByteBudget` cut into bands in the decoder's worker and uploaded one band a frame, none decoded larger than its file, and `textInMemory` (text lines drawn on a canvas in memory, which a phone's WebKit uploads ten times faster); `startVieStack` sets both on a phone or a tablet (`touchRendererOptions` in `packages/app/src/viestack.ts`: `PHONE_UPLOAD_BYTES`, 512 KB, and `textInMemory` in WebKit only, since Chrome draws in memory more slowly). A row's `grow` child that gives the room back when a sibling gets larger or the row narrower (`TopNav`'s spacer with `endAt="edge"`: the end's buttons inside the bar's right edge at every stage width, after a resize, after longer labels) needs stack PR #53 (0a2f711 on its main) or later, which grows a child from its own size on every pass, as @solidtv/solid's flex does; spec "nav layout: endAt edge keeps the end inside the bar's right edge at every stage width…" in `test/features.tsx`. A picture zoomed past its file's own size (a Picture Viewer pinched on a phone: a 780-pixel photo at 2.5 times) that stays one picture covering its box, with no smaller copy in its middle and no grey skeleton fill around it, needs stack PR #54 (6ea1e9d on its main) or later: the copy at the drawn size, which the decoder never makes larger than the file, is drawn texel on pixel only when it came at that size, else stretched over the box. The `text-skeleton` extension needs `@js-stack/renderer/text-skeleton` (stack PR #61) or later, which also gives the text lines on the screen a time of their own in each frame (`uploadBudget` again from the end of the layout, three times it while nothing animates, one line at least), so pictures no longer leave them blank. A running line of text (a `smooth` box) keeps its height on a whole pixel, as at rest, with stack PR #35 or later. Text or a picture that waited in a list or a sheet that slid in (the lower rows of a phone's Settings sheet, blank until something moved) needs stack PR #62 (2ebf698 on its main) or later: the renderer looks once more in the first frame after a layer's move, also while something else animates. The hot updates of the desktop and phone apps' web bundle (`@js-stack/hot-update/tauri`, its Tauri plugin, `tvs release` and the `hotUpdate` section of tvs.config.ts), which an app such as LinkFim takes from this copy (`vendor/tv-ui/vendor/stack/packages/hot-update` and `packages/cli`), need the stack PR that adds them (branch `toiladoong/add-mobile-desktop-hot`) or later; tv-ui itself imports nothing of them. An app's `open` native plugin (`@vie-stack/native/open`, `plugins: ["open"]` in tvs.config.ts: a web address in the system's browser) needs stack PR #58 (0bee3ee on its main) or later. `@js-stack/renderer/dom` (`createDomRenderer`: the same nodes written as DOM elements, an optional output, never a default) needs stack PR #59 or later; `startVieStack({ createRenderer: createDomRenderer })` takes it (`createRenderer`, read once, default the WebGL `createRenderer` for every app, a TV included: on a Samsung TV, Tizen 5.5, a held key drew 12 to 27 fps on it against 44 to 52 on the canvas), docs `website/src/content/docs/en/dom-renderer.md` (no live texture yet, a backdrop only with Chrome 76+, else its fill, many more DOM nodes); no app here changes its renderer. To move to a newer renderer, check out the commit in `vendor/stack` and commit the submodule. The local notifications of those apps (`@vie-stack/native/notifications` and the `notifications` plugin of tvs.config.ts: scheduled by the system on phones, shown at once on desktops), which LinkFim takes from this copy for its reminders, need stack PR #57 or later; tv-ui imports nothing of them either.
- `apps/viestack/`: a small screen of blocks (top nav with an icon, hero with slides, three rails with a page scroll bar and a fourth of landscape cards whose long titles move while focused or hovered (`titleMarquee()`), a dialog with `drag={dragToClose()}`, the FPS counter with its graph at `?fps=1`; the search panel at `#search`; a 300-card `CardGrid` at `#grid`; live canvases at `#live`, the one screen that resizes with no reload) on `@tv-ui/adapter-viestack`, started with `@tv-ui/app`'s defaults (`startVieStack`, `AppFrame`, `tvApp({ adapter: "viestack" })`, which maps the adapter's subpaths to their `src`) plus the adapter's other extensions (`overlay`, `image`, `clipboard`, `motion`, `right-click`), to check that adapter by eye (`pnpm --filter viestack-example dev`, port 5175). Not in the apps gallery.

- `website/`: the docs site (Astro). Pages are in `website/src/content/docs/{en,vi}/{base,component,block}/*.md`, plus guide pages in `en/` and `vi/`. Live previews are in `website/src/previews/{base,component,block}/<page>.tsx`. The site also has the apps gallery (`/apps`, from `website/src/apps.ts`) and each app's intro page (`website/src/pages/apps/<slug>.astro` and its `vi/` twin); the built app itself is copied in at `/apps/<slug>/preview/`.
- `apps/ott/`: the OTT app (Vite), built from the blocks on `@tv-ui/app`'s defaults: it holds only its screens, data, state and routes. `src/main.tsx` starts it (`startSolidTV`) and renders the router in `nav.Frame`; `src/router.tsx` has one route per screen over `createNavigation` (`push`/`showSection`/`back`, focus given back on Back by `@tv-ui/app/focus-memory`, at once: the first frame after Back shows the card focused in place); `vite.config.js` is `tvApp({ name: "ott", baseEnv: "OTT_BASE", workspace })`, which builds it for `<BASE_PATH>/apps/ott/preview/` when `BASE_PATH` is set (or `OTT_BASE`), relative otherwise, and swaps the router's server-functions client for a no-op. In a browser the stage covers the window and the document never scrolls (`@tv-ui/app`: `stage`, `setupBrowser`, the preset's CSS): every scroll happens inside the canvas. The stage is 1920x1080 or larger on a TV or a desktop (a wide or tall window grows it); on a phone or a tablet (`isTouch`, a coarse pointer) it is drawn at 0.5 CSS pixels per stage pixel and is at least 960x540 (`stageFor`), so a phone held upright lays out to a stage about 960 wide, and the canvas draws at most 3 device pixels per CSS pixel and 2560x1440 device pixels (`pixelRatioFor`); on a TV (`isTV`) it draws at most 1920x1080 device pixels (`TV_MAX_PIXELS`), whatever device pixel ratio the TV reports. Screens lay out to `stage.width` and `stage.height`, never a fixed 1920x1080 or a TV-only width; it is read once at start (a resize, a zoom or another pixel ratio reloads the page on a desktop, a new width or pixel ratio does on a phone), and on a phone its height is what the window shows with the browser's bars out (`shownHeight` in `packages/app/src/stage.ts`: `innerHeight`, at most CSS `100svh`), so a bar that comes back after the stage was read (a first visit, while the address bar settles) never covers the page's last row; the height never reloads the page (no state lost): a window that still turns out shorter than the stage is followed in place by `createViewport({ heightOnly: true })` (with the adapter's `liveViewport`; LinkFim does it), never while text is typed (the on-screen keyboard) (specs in `packages/app/src/viewport.test.ts`), so a TV does no resize work. On a phone the preset's CSS fixes the body (no pan, bounce or pull to refresh), its meta turns off page zoom and keeps `viewport-fit` at `auto`, so the browser keeps the page out of the notch.
- `.github/workflows/ci.yml` runs lint, build, typecheck, tests and the size check on every pull request. `.github/workflows/pages.yml` deploys the site, built with `BASE_PATH=/tv-ui`, to this repository's own Pages on every push to `main`: https://vie-stack.github.io/tv-ui/. The org's homepage (https://vie-stack.github.io/) and its apps gallery (`/apps`) live in the `vie-stack/vie-stack.github.io` repository, which this repository does not write to. See the `tv-ui-deploy` skill.
- `scripts/ring-check.mjs` (`pnpm rings`) and `scripts/ring/`: the pixel check of a picture's focus ring, on both renderers in headless Chrome, with no browser driver (the page posts its result). CI runs it after the build.
- `scripts/old-tv-check.mjs` (`pnpm old-tv`) and `scripts/old-tv/`: a page bundled, minified and lowered by `oldTv()` draws a picture through @js-stack/renderer's image worker in headless Chrome. CI runs it after the build.
- `scripts/held-key-check.mjs` (`pnpm held-keys`) and `scripts/held-key/`: a page of card rows as a VirtualList of VirtualLists with `scrollMargin` against the same page in Lists, both renderers, arrows held by the clock in headless Chrome with its CPU slowed down, from a true cold start (a new browser, slowed before it opens the page). With no GPU (CI, after the build; 6 times slower) it fails on a card missing from a row that shows, fewer than 100 cards in the first frame of a cold start or more than 25 made under a key held from it on (at 12 and at 40 rows, 20 times slower: the rows it comes to first must be there), a key held half a second after such a start, while the page of 40 rows makes the others, that is heard more than 400 ms late (its page has the `motion` extension, as every app does), a card made while a later key is held (also Right and Left along the page's longest row, where a frame must also run at most 1.5 times a List's script, measured again before it counts: `--only row`), a lost or another focus, a wheel that ends elsewhere than List's (rows of different heights), or a slower start (of 2 rows at most a fifth and of 12 at most a quarter, by the fastest and by the middle start of 4 each, judged again at 12 and at 32 while over: all made at once with a box more each, about a tenth), and, on a CPU 20 times slower right after a cold start, on more than 45 cards made in one go (one browser task: no key is heard meanwhile) as Down is pressed every half second at 40 rows, or more than 20 made under Right held at 12; its frame rates then say nothing. `--gpu` (40 times slower, one page at a time, a few minutes a page) also holds the frame rate, the middle one of 3 runs (0.8 of List's; 0.65 for a key held at once and a second after a cold start, at 12 and at 40 rows, for those single presses and that Right, whose longest frame it holds too) and the time the focused card is cut; at 40 rows a key held from the start still falls below that (each key past the first frame's rows needs a new row; a page's `bufferSize` trades it for a later start), a known failure; it waits for a quiet machine before each page and measures again where another program kept it busy meanwhile. It removes each Chrome's profile (up to 170 MB, in the system's temporary folder) as it closes it, also after an error or Ctrl-C.
- `scripts/legacy-check.mjs` (`pnpm legacy`): the built packages' code a browser gets calls no built-in newer than Chromium 53 (`oldTv()`'s target: LG webOS 4.5; Samsung Tizen 5.5 has 69), comments left out, and their CSS text has no `inset` and no `dvh`/`svh`/`lvh` without a `vh` before it (the Vite preset's page CSS). A text scan with an `ALLOWED` list (file and API, each with its reason). It also runs `oldTv()`'s `OLD_TV_POLYFILLS` where none of `OLD_TV_BUILT_INS` exists and fails on one it does not define, or on one of its `POLYFILLED` list (what apps' own checks count on, `AbortController` among them) the list no longer names. CI runs it after the build.
- `scripts/fonts/build-font.py`: builds a face of the kit's font, Geist 400 (the docs site's font, SIL OFL, `Geist-LICENSE.txt` beside it), from the font's official release `Geist-Regular.ttf` (and the same way the opt-in `Geist-Medium.ttf` and `Geist-SemiBold.ttf`, into files of their own names; the release's `OFL.txt` beside the TTF): one woff (20 KB) with every Latin letter the font has (Latin-1, Latin Extended, every Vietnamese letter with every tone), its punctuation, U+25CC and the five tone marks and three MSDF atlases, `Geist-Regular` (ASCII, the punctuation, the tone keys' circle and marks), `Geist-Regular-latin` (and Latin-1) and `Geist-Regular-vi` (and the Vietnamese letters: the Vietnamese pack), each mark placed over the circle by the font's anchors, into `packages/app/fonts` and (`=vi`, the woff and the pack only) `website/public/fonts` (`website/src/previews/FONTS.md`). Python with fontTools, Pillow and zopfli, and npx.
- `scripts/size-check.mjs`, `scripts/size/*.tsx` and `scripts/size-baseline.json`: the bundle-size check. `plain-viestack` is the plain Input on `@tv-ui/adapter-viestack`, budgeted like the other plain apps and holding none of its extensions; each `viestack-<extension>` app measures one extension against it. The `app-*` apps measure `@tv-ui/app` (its start, frame, router, and every default on each adapter: `app-solidtv`, `app-viestack`; `app-fps` the opt-in FPS counter, which no other app may hold, `FPS`; `app-viewport` the opt-in live resize, `APP_VIEWPORT`; `app-i18n` the opt-in languages, `APP_I18N`; `app-pixel-ratio` the opt-in pixel ratio tracking, which only it and `app-viewport` may hold, `PIXEL_RATIO`) and are held to the baseline; no other app may hold its code.
- `test/features.tsx`: the shared feature suite, `runFeatures(name, probe, { skip })`: every opt-in extension (overlay, focus scope, image, clipboard, paste files, motion, hover, right click, links (a middle click, Ctrl/Cmd+click and Shift+click open a new tab or window, OK held and a finger held open a link's own menu, the link chip), reveal with `view`/`onScroll` and CardGrid windowing, scroll with the wheel and a bar's thumb, drag scrolling, touch, `nearestVisible`, `focusVisible`, `fixedFocus` with a focus mask, `scrollPastEnd`, `scrollMargin` (room kept around the focused row), `virtualScrollMargin` (the same on a VirtualList: `test/virtual-margin.tsx`), `truncate` (text cut after every character that fits), `springScroll` (the remote's scrolls on a spring), `overscroll` (a list pulled past its ends springs back), `liveViewport` (`setViewport`, reactive `useViewport()`), `desktop` (a held cursor, global scopes, a Tooltip on hover), `pointerTarget` (a dialog's title region drags it, its × keeps its press), `gestures` (a Picture Viewer's swipe, pinch, double tap, drag, double click, Ctrl+wheel and the plain wheel's zoom with `wheelZoom`; the probes' `touchStart`/`touchMove`/`touchEnd` take a `finger`, and `doubleClick`), `pullToRefresh` (a page pulled down at its top refreshes, short of the threshold it springs back, no pull when scrolled down or sideways, beside `overscroll`), `pagePlace` (a node's place on the page follows its list's scroll, cut by its clip box, `null` off the stage or under a layer), instant focus, `activeNode` after unmount) driven by pointer, wheel and key events as a browser sends them. Both browser adapters run it (`packages/adapter-solidtv/test/features.test.ts`, `packages/adapter-viestack/test/features.test.ts`, whose canvas and wheel events carry their fields as prototype getters, as a browser's do). `TV_RENDERER=dom` (`pnpm test:dom`, a step of CI) runs adapter-viestack's conformance and feature suites again on `@js-stack/renderer/dom` over happy-dom (`packages/adapter-viestack/test/dom-stage.ts`: each frame written and its elements checked against the node tree).
- `test/live.tsx`: the shared suite of `liveTexture`, `liveViewport`, `backdrop` and motion per frame (how many frames are drawn and where, on animation frames the test steps), of the bars of `textSkeleton` (`mountSlowText`), and of what only a real renderer's eases show (a focus mask held still in a gliding page), `runLive(name, probe)`, on each adapter's real renderer over a stand-in WebGL context that counts textures, uploads and frees (`test/fake-gl.ts`); run by `packages/adapter-solidtv/test/live.test.ts` and `packages/adapter-viestack/test/live.test.ts`.
- `test/conformance.tsx`: the adapter conformance suite. Every adapter runs it (`packages/adapter-test/src/conformance.test.ts`, `packages/adapter-solidtv/test/conformance.test.ts`, `packages/adapter-viestack/test/conformance.test.ts`); `runConformance(name, probe, { skip })` skips only specs a renderer cannot pass yet (a probe's optional `bounds(node)` reads where a node shows after layout and scroll; the headless test adapter has none), each a gap on the adapter's docs page and a debt to close (owner rule 1): a new feature adds no skip.
- `tsconfig.base.json` (compiler options), `tsconfig.source.json` (adds `paths` from every
  `@tv-ui/*` import and subpath to its `src`). Each package's `tsconfig.json`, used by
  `pnpm typecheck`, extends `tsconfig.source.json`, so typecheck reads sources and needs no build.
  Its `tsconfig.build.json`, used to emit `dist` types, extends `tsconfig.base.json` and resolves
  the other packages through their built `dist`. A new package gets `paths` entries there; a new
  subpath that follows the existing folder shape needs none.
- `pnpm-workspace.yaml` `overrides`: versions forced on dependencies of dependencies to fix
  `pnpm audit` advisories. Keep `pnpm audit` free of critical and high advisories.
- `rolldown.shared.js`: the build config every package uses (`packageConfig`) and the Solid JSX transform (`solidJsx`). Vitest and the website previews use it too.

## Owner rules

The owner decided these rules. They hold over anything else in this file or in a skill; the
sections below and the skills say how to follow them.

1. **Every adapter, fully.** A kit feature or extension works on every adapter
   (`@tv-ui/adapter-solidtv` and `@tv-ui/adapter-viestack`), and the shared tests
   (`test/conformance.tsx`, and `test/features.tsx` for the extensions) run against each. A change is not done while it works on one adapter
   only. The conformance skips and the gaps on an adapter's docs page are debts to close, never a
   place for a new feature: add no skip. A new adapter ships only when it passes the whole shared
   suite and its comparison table with `@tv-ui/adapter-solidtv` has no gaps.
2. **The OTT app's setup is every app's default.** The configuration and improvements of
   `apps/ott` (stage sizing, desktop and touch handling, scroll bars, focus memory, the Vite build)
   are the default for a new app. An app takes them from tv-ui's shared app defaults, `@tv-ui/app`
   (its starts `startSolidTV` and `startVieStack`, `AppFrame`, `createNavigation` and the Vite preset
   `tvApp`; see the `tv-ui-new-app` skill), never by copying files from `apps/ott`; an improvement
   every app should get goes into `@tv-ui/app`.
3. **Focused items never scale.** Focus shows as a fill change or a ring (rule 12 says which);
   `focus.scale` is 1 in the kit's themes and stays 1 in every component, block, preview and app
   here.
4. **Opt-in costs nothing.** An optional feature is its own module behind its own subpath, every
   package is `"sideEffects": false`, and each entry the size check measures has a budget. Any
   growth of a plain app or of a package's core path is justified byte by byte in the PR.
5. **Docs ship with the code.** Every component has its full docs, in English and Vietnamese, in
   the same change. Without them it is not done.
6. **Docs pages never scroll sideways.** No page and no element on it (a table, a code block, the
   table of contents, a preview frame or any inner frame) scrolls horizontally, at any window
   width; check each element, not only the page.
7. **Guidance moves with the code.** Anything added or changed updates `AGENTS.md` and the related
   skills in the same PR.
8. **oxlint everywhere.** Lint with oxlint and a shared config (`.oxlintrc.json` here), in every
   vie-stack repository, new ones included.
9. **Names left out.** Name no other UI library, including the one the kit was first modeled on, in
   code, docs, commits or PRs. Commits and PRs never mention the AI assistant that helped write
   them: no `Co-Authored-By` line for it, and no "Generated with" footer.
10. **Derived lists keep their identity.** A list of rows or items derived from data keeps its
    entries when the data changes: never rebuild the array on every change, and appending items
    never drops or moves the focus.
11. **`@js-stack/*` is framework-agnostic.** The core of every package under `@js-stack/*` imports
    no UI framework; bindings for a framework (Solid and others) go in optional subpaths.
12. **Fill for controls, outer ring for content.** With rule 3 (no scale anywhere): buttons and
    button-like controls (buttons, menu and nav items, keyboard keys, chips, tabs) show focus by
    changing their background to the theme's focus fill, with no ring. Pictures (cards, posters,
    thumbnails, artwork, avatars) show an outer ring around the image with no gap at any pixel
    (`imageRing`: as wide as any ring, its inner edge 1 pixel over the image's), its corners concentric with the image's; every other focusable shows an outer
    ring drawn outside the element with a small offset, following its corner radius, never an inner
    border. A rail, grid or list with fixed focus draws that ring with a focus mask (opt-in import,
    turned on by every app that uses fixed focus: the OTT app, LinkFim). An inner ring
    is only an opt-in option of a theme. The `$focus` border described under Theme tokens is what
    the kit draws today; the change that implements this rule updates that section and the skills.
13. **Back lands in place.** Focus memory on Back shows the previous screen already at the right
    scroll position on its first frame — every scrolled rail, vertical list and the page scroll
    itself, plus the focus on the item that was just opened: no scroll animation and no focus
    transition on the way back. Only the user's later moves animate. It is part of the shared app
    defaults (rule 2).
14. **Language and theme switch in place.** Switching the language or between dark and light
    never draws the app again: no `<Show when={lang()} keyed>`, no `key` on the root, no remount
    around it. The theme comes from `liveTheme` (`@tv-ui/component/theme/live`) and the text from a
    reactive `t()` (`createI18n` from `@tv-ui/app/i18n`), both read where they draw, so the focus,
    every list's scroll, an open dialog or menu, the selection and text being typed all stay. It
    holds for every app built on tv-ui, this repo's apps and the docs site's previews included.

## Commands

The repo uses pnpm 10 (`packageManager: pnpm@10.10.0`) and Node 22.23.4 or later (CI uses 24;
the website's Astro refuses older Node). Run every command from the repo root.

```bash
# Install (the submodule first: @js-stack/renderer comes from vendor/stack)
git submodule update --init
pnpm install --frozen-lockfile

# Build every package and the website (the website build also checks docs formatting, translations and links)
pnpm build

# Typecheck every package and the website previews (from source: no build needed)
pnpm typecheck

# Run all unit tests (Vitest; packages run from source, no build needed)
pnpm test

# Lint with oxlint (config in .oxlintrc.json; errors fail, warnings are reported)
pnpm lint

# Apply oxlint's safe fixes
pnpm lint:fix

# The adapter-viestack conformance and feature suites again, drawn by @js-stack/renderer/dom on happy-dom
pnpm test:dom

# Run the tests of one folder or file
pnpm vitest run packages/base/src/tag

# Show the console output of passing tests too (Vitest hides it when an agent runs it)
pnpm vitest run --reporter=default

# Bundle-size check (run `pnpm build` first: it measures the built dist)
pnpm size

# A build lowered by oldTv() still decodes its pictures in the renderer's image worker (after `pnpm build`; needs Chrome)
pnpm old-tv

# Read the pixels between a focused picture and its ring (after `pnpm build`; CHROME_PATH if Chrome is elsewhere; --zoom <folder> saves the corners)
pnpm rings

# Shipped code calls no built-in, and writes no CSS, newer than Chromium 53 (after `pnpm build`)
pnpm legacy

# A held key in a VirtualList with scrollMargin makes no card, misses none and keeps the focus, on a slowed CPU (after `pnpm build`; needs Chrome)
pnpm held-keys

# Its frame rates against List's too, on this machine's GPU (nothing else running; --table prints without checking)
node scripts/held-key-check.mjs --gpu

# Record the current sizes of the plain apps, block-search, block-hero and the app-* apps as the new baseline (only when growth is intended; commit scripts/size-baseline.json)
# CI's gzip (Linux) comes out a little larger than a Mac's for the same bytes (min sizes match): when the gap matters, take the gzip sizes from the CI run's `pnpm size` log
node scripts/size-check.mjs --write
```

Website:

```bash
# Build what the docs deploy builds: the website and every package it depends on
pnpm --filter "website..." build

# Format the tsx/ts code blocks in the docs with Prettier (the build fails on unformatted blocks)
pnpm --filter website format:docs

# Fail on any missing Vietnamese page
pnpm --filter website check:translations

# Build the site for https://vie-stack.github.io/tv-ui/, as the Pages workflow does (/tv-ui is also the default)
BASE_PATH=/tv-ui pnpm --filter "website..." build

# Dev server at http://localhost:4321/tv-ui (Astro starts it in the background; pages have no trailing slash, e.g. /tv-ui/components/tag)
pnpm --filter website dev
pnpm --filter website exec astro dev stop
```

Example on `@tv-ui/adapter-viestack` (`apps/viestack`; run `pnpm build` first, for `@js-stack/renderer`):

```bash
# Dev server at http://localhost:5175
pnpm --filter viestack-example dev
```

OTT app (`apps/ott`):

```bash
# Dev server at http://localhost:5174 (screens have their own URLs, e.g. /title/northern-line)
pnpm --filter ott dev

# Static build in apps/ott/dist (relative URLs unless BASE_PATH or OTT_BASE is set)
pnpm --filter ott build
```

The linter is oxlint (`oxlint` at the root, version pinned), set in `.oxlintrc.json`: the
`correctness` rules are errors, the `suspicious` ones warnings, with the typescript, unicorn, import
and jsx-a11y plugins (no React rules: they misfire on Solid). A rule that misfires on this code is
turned off there with a one-line comment saying why, never inline. Prettier stays the formatter.
Every vie-stack repository lints with oxlint and the same shared settings (owner rule 8): a new
repository starts from this `.oxlintrc.json` and runs `oxlint` in its CI.
Before a PR, run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:dom`, `pnpm build` and `pnpm size`. GitHub
runs the same six on every pull request (`.github/workflows/ci.yml`); the Pages deploy runs only
after merge.

## Code conventions

These rules describe what the code already does. Follow the code around the change when a rule
does not cover it.

### Files and exports

- One folder per component, in kebab case, with a PascalCase file: `packages/base/src/tag/Tag.tsx`,
  `packages/base/src/tag/Tag.test.tsx`, and `packages/base/src/tag/index.ts` holding `export * from "./Tag";`.
  `packages/component/src/tag/` mirrors it.
- Each package's `src/index.ts` re-exports its folders (`export * from "./tag";`). After `host` and
  `theme`, the base and component lists follow the same order.
- Shipped code runs on Chromium 53 (an old TV's browser) with no polyfill (`oldTv()`'s polyfills are for an
  app's libraries, and a build without `oldTv()` has none): never call `queueMicrotask`, `globalThis`, `AbortController`, `.at()`, `flat`/`flatMap`, `matchAll`, `Object.entries`,
  `values` or `fromEntries`, `padStart`/`padEnd`, `trimStart`/`trimEnd`, `Promise.prototype.finally` or
  newer built-ins; use core's `compat` (`microtask`, `globalScope`, `padStart`, `matchAll`,
  `packages/core/src/compat.ts`) or plain code. CSS the kit writes has no `inset` and puts a `vh` before a
  `dvh`. `pnpm legacy` fails on them. An app's CSS is lowered in its `oldTv()` build only, which sets
  `build.cssTarget` as well as `build.target` (a `cssTarget` of the app's own is kept): Vite copies the
  target to `cssTarget` before `configResolved`, so a plugin that changes one there must change both. Tests: `packages/app/src/old-tv.test.ts`.
- Core logic is one plain file per topic at `packages/core/src/<topic>.ts`, with
  `<topic>.test.ts` beside it, exported from `packages/core/src/index.ts`.
- Optional features are subpath exports (`@tv-ui/component/select/search`,
  `@tv-ui/base/input/context-menu`, `@tv-ui/component/dialog/drag`, `@tv-ui/component/dialog/resize`, `@tv-ui/core/icons`, `@tv-ui/component/keyboard/layouts`,
  `@tv-ui/component/scroll-bar`, `@tv-ui/component/list/focus-mask`, `@tv-ui/component/tabs/indicator`, `@tv-ui/component/link/menu`, `@tv-ui/adapter-solidtv/image`). Each one
  is listed in `exports` of its `package.json`, and the build reads its entry points from there (see
  `packageConfig` in `rolldown.shared.js`). Every package is `"sideEffects": false`. See the
  `tv-ui-opt-in-features` skill.
- Kit code (core, base, component) never imports an adapter or a renderer. Base and component
  JSX compiles against `@tv-ui/base/jsx-runtime`. Only adapter files use a renderer's JSX:
  `/** @jsxImportSource @solidtv/solid */` (see `jsxModuleFor` in `rolldown.shared.js`).

### Base and component

- A base component draws with host components from `../host` (`Box`, `Text`, `Focusable`,
  `HostList`, `Overlay`, `FocusScope`). It holds behavior, state and accessibility, and no colors or
  sizes of its own. Example: `packages/base/src/tag/Tag.tsx`.
- The styled component wraps the base one and adds only the look. It imports the base component
  under an alias (`import { Tag as BaseTag, type TagProps as BaseTagProps } from "@tv-ui/base"`)
  and extends its props with `OmitProps<BaseTagProps, "children">`. Example:
  `packages/component/src/tag/Tag.tsx`.
- A block (or a component) that fills the screen defaults its `width` and `height` to the stage's size from `useViewport()` (1920x1080 on a TV), never a fixed 1920 or 1080, so a larger stage is filled. Read it in the component; add no listener.
- A control a finger presses on a phone held upright is at least 36 CSS pixels tall: core's `controlHeight(theme, height)`
  (`NARROW_CONTROL_HEIGHT`, from `spacing.narrow`, so only a theme from `narrowTheme` changes; a TV, a desktop and a
  tablet keep their heights). The styled `md` and `lg` Button, the AlertDialog's buttons, a Radio's row (its padding
  growing alike above and below) and `actionsHeight` (a hero's and a title page's buttons) read it; an `sm` Button
  stays compact (chips, tags). A new text control that a finger presses reads it too.
- A label in a box (a button, a tag, a tab, a chip) is centered top to bottom by the box alone: the row's `align: "center"` and the `Text`'s theme `lineHeight`; never nudge it with a `y` or an uneven padding. Both adapters draw a text line with its capitals in the middle of the line: @js-stack/renderer by itself (`layoutText` gives the `baseline` it rasters at and the font's `capHeight`), @solidtv/renderer with `textBaselineMode: "cap"`, which `startSolidTV` sets (`solidTVRendererOptions` in `packages/app/src/solidtv.ts`). The conformance spec "a label's capitals are centered top to bottom in its Button and Tag, at every size" checks it on both, through the probes' `capBand(node)`.
- A glyph on a button or a trigger (close `×`, an expand mark, a submenu arrow) is an `Icon` from
  `@tv-ui/core/icons` (`x`, `plus`/`minus`, `chevronRight`/`chevronDown`), never a text character: a
  font's glyph sits on the text's baseline and shows off center, an icon is centered in its box both
  ways. The styled overlays' close button, the Toaster's and Alert's close, Collapsible and Accordion,
  the Menu's submenu mark, the Select's chevron (the drawn `Chevron` only without the adapter's images), the Number Input's − and + (`StepIcon`: `minus`/`plus`, bars only without images) and the Tree View and Sidebar branch marks (base `expandMark`) draw one. The
  one exception is the Input's clear button: the Input is in the plain apps, which hold no icon code.
- A text that can outgrow its box gets a `width` and `maxLines`, never a cut of its own (`slice`, a
  character count). Without help each renderer ends the last line after its last whole word, which
  can leave a wide gap before `…` (`A Charlie Brown…`). The opt-in `truncate` extension
  (`@tv-ui/adapter-<name>/truncate`; `startSolidTV` and `startVieStack` turn it on, `off: ["truncate"]`)
  cuts it in the kit instead: `truncateText` (`packages/core/src/truncate.ts`) wraps every line but the
  last at spaces and keeps on the last every character that fits before `…` (`A Charlie Brown Chri…`),
  its trailing spaces dropped, never splitting a character (`boundaries`: accents, combining marks,
  emoji), and a word wider than its line is cut between characters on every line, even when the whole text
  fits in `maxLines` (the renderer wraps only at spaces: the lines it is handed hold that break, so a long first
  word never runs past the text's width; spec "truncate: a word wider than its line…"), found by binary search with the adapter's `measureText` (the renderer's own, cached) when the
  text, the font, the width or `maxLines` changes, never per frame; the renderer gets lines that each
  fit and wraps none of them again. The host's Text checks one hook (`textHooks.cut` in
  `packages/adapter-solidtv/src/text-hooks.ts`, `k.cut` in `packages/adapter-viestack/src/kit.ts`), so a
  plain app carries none of it; the headless test adapter cuts the same way built in. `truncate="word"`
  on a `Text` keeps the renderer's cut. Label cuts its last line the same way (`headBefore`), and Select keeps its value (before the chevron) and its options (before the selected mark) to one line the same way, and its label at the field's width (its `Text` as wide as the field, never as its own measure, which a phone's browser may draw a touch wider: the label would lose its last letters; spec "truncate: a Select's label shows whole…"). A title
  that scrolls while focused (a marquee) shows its whole text; the cut is for the text at rest. Specs
  `truncate:` in `test/features.tsx`; size apps `truncate` and `viestack-truncate` (`TRUNCATE` in
  `scripts/size-check.mjs`).
- Chinese, Japanese and Thai write no spaces, and both renderers wrap only at spaces: the opt-in `lineBreaks` extension
  (`@tv-ui/adapter-<name>/line-breaks`, after `truncate`; no start turns it on) wraps them at a Text's `width` by core's
  `breaksIn` (`@tv-ui/core/line-break`: between characters less the marks that never start or end a line, Thai by
  `Intl.Segmenter`'s words), handed to `wrapText` and `truncateText` through `lineRules.breaks`. Other text is left alone.
  Specs `lineBreaks:` in `test/features.tsx`; size apps `line-breaks` and `viestack-line-breaks` (`LINE_BREAKS`); docs
  `website/src/content/docs/en/languages.md`.
- Text not drawn yet is a blank place on a canvas; the opt-in `textSkeleton(theme, { shimmer })` extension
  (`@tv-ui/adapter-<name>/text-skeleton`; the starts do not turn it on, an app gives it in `add` with its live theme)
  shows a rounded bar for each such line, in `skeletonColor(theme)` with a sheen (`textSkeletonSheen`, `textSkeletonRadius`,
  `packages/core/src/skeleton.ts`; none under reduced motion), then the text in the same place. adapter-viestack: lines the
  renderer had no time to raster yet, drawn on the lines' own quads by `@js-stack/renderer/text-skeleton`, no node made.
  adapter-solidtv: a text whose font is not ready (the renderer draws nothing for it), a box of bars from `wrapText` and
  `measureText` until the renderer's font registry says it is (`fonts.get(name).ready`, its `onChange` chained); a font
  that failed for good, or a text whose font is ready as it mounts, is the plain `<text>`. The bars take no focus. Specs
  `text skeleton` in `test/live.tsx` (the probes' `mountSlowText`), size apps `text-skeleton` and `viestack-text-skeleton`
  (`TEXT_SKELETON`), docs `website/src/content/docs/en/text-skeleton.md`; its preview's stage holds a font back
  (`tv-ui:late-font`, `website/src/previews/stages/solidtv.tsx`).
- Use `OmitProps` from `@tv-ui/base`, not TypeScript's `Omit`: `Omit` collapses props an adapter
  merges in through an index signature (`packages/base/src/host/types.ts`).
- Strip the props you handle yourself with Solid's `omit(props, ...)` and spread the rest. Never
  destructure props, or they stop being reactive.
- A prop read only at setup is read with `untrack(() => props.x)` and documented with "Read once."
  in its JSDoc.
- Every exported function, type and prop has a JSDoc comment. Write it as plain sentences that say
  what the prop does on a TV (keys, focus, what is announced).

### Naming

- Controlled and uncontrolled pairs: `value` / `defaultValue` / `onValueChange`; for two-state
  controls the Toggle names: `pressed` / `defaultPressed` / `onPressedChange` (from
  `ToggleStateProps` in core). Other states follow the same pattern: `open` / `onOpenChange`,
  `selected` / `onSelectedChange`.
- `onPress` for OK or a click. `disabled` dims the control, which the arrows and the pointer then
  skip. `label` is what the screen reader says. `autofocus` takes focus on mount.
- `size` is `"sm" | "md" | "lg"` (some components only `"sm" | "md"`), mapped to `theme.typography`.
  `variant` picks a button-like look; `tone` (`"primary" | "secondary" | "danger" | "success" |
"warning" | "info"`, `packages/component/src/theme/tone.ts`) picks the color of a badge, tag or
  icon.
- A prop whose value is a function that builds an optional feature is camelCase and named after
  the feature: `selectSearch()`, `contextMenu()`, `touchMenu()`.

### Focus and remote keys

The focus model is described in the `tv-ui-focus-navigation` skill. In short:

- Only a `Focusable` takes focus. OK (Enter) calls `onPress`. The arrows move focus within a
  `List` (`orientation` horizontal by default), never by hand. The one exception is a grid whose
  items have different widths, where the next item is picked by geometry: the Keyboard moves focus
  itself with `useFocus`, from `keyboardMove` in `packages/core/src/keyboard.ts` (the key under the
  focused key's center in the next row, else the nearest center; nothing remembered per row).
- `onKeyDown` runs before the adapter. Return `true` to consume a key, and return
  `false` for everything you do not handle.
- Back, Escape and Backspace close or leave a layer (`isBackKey` in `packages/base/src/overlay/index.tsx`,
  `isDismissKey` in `packages/core/src/feedback.ts`). Home and End
  jump to the first or last enabled item in a group (`edgeKey`, `packages/core/src/focus-group.ts`).
- A held arrow stops at its list's end (the owner's rule): once a key's repeats reach a list's first or last
  item, the focus goes on only to a list along the same axis with no list across it on the way (a grid's last
  row on to the page's next row); it never crosses into a list across that axis (a rail's first card into a
  menu beside the page) nor past a `FocusScope` (a page's top into a bar fixed above it). Only a new press
  (the key let go and pressed again) leaves, as a single press does today. Held is `keyHeld()`
  (`packages/base/src/host/key-hold.ts`, fed by `watchKeyHold(target)` in the capture phase before the adapter
  hears the key): the event's `repeat`, or the same key again within `HELD_GAP` (250 ms) with no keyup
  between, or within `RELEASE_GAP` (60 ms) of its keyup, for a TV that sets no `repeat`; a key the page made
  itself (untrusted) never counts. adapter-viestack: the keyDown loop in `src/adapter.ts` (`edge`, `crossed`);
  adapter-solidtv: the kit List's `onLeft`/`onRight` (`onUp`/`onDown`) after the app's own, `heldStop` in
  `src/held-edge.ts`, reading each List's axis (`AXIS`) and a focus scope's mark (`SCOPE`). Spec "held key: …"
  in `test/features.tsx`, unit tests `packages/base/src/host/key-hold.test.ts`. About 250 B gzip on each
  adapter's plain app (solidtv about 500 with base's part).
- Overlays hold focus in a `FocusScope` (with `trap` for dialogs), and give it back when they
  close: as the exit animation starts (`Layer`'s `active` turns false), so nothing that is leaving
  keeps the focus or takes a key or a press. The opener gets it where it shows, as a click gives it:
  `focus(node, { scroll: false })` (`FocusOptions.scroll`; adapter-viestack's reveal `"none"`,
  adapter-solidtv's `listHooks.pointerFocus`, the test adapter's `still`), so no list moves and a page
  the wheel or a finger scrolled before the layer opened stays where it was (a trailer or a picture
  opened from a scrolled page; a fixed-focus rail keeps its scroll and its mask goes to the item); a
  `returnFocusTo` node (nothing had focus) is brought into view as before. A Select's and a Menu's choice give it back the
  same way (spec "select: a choice that makes the page longer…"). Specs "overlay: a layer that
  closes gives the focus back where it shows…" and "fixedFocus: a layer that closes…" in
  `test/features.tsx`. A layer opened again while its exit still runs keeps its nodes and takes the focus as if it
  were new (`Layer`'s effect on `active`; spec "overlay: a dialog opened again while it is still leaving…"). An opener gone or hidden by the time the layer closes (a setting the layer changed
  made its row again) gives way to `returnFocusTo`, else to `focusFallback(host, focusPath(host,
  opener))` (`packages/base/src/host/focus-fallback.ts`, read through `parentNode`, `childNodes`,
  `hasFocusable`, `listState` and the optional `isHidden`, which each adapter's `focusScope` adds): the
  child that now stands where its branch stood in the nearest node above it still on the stage and
  shown (then the one before, the one after, …), its first shown focusable, up to the screen's first; `Menu` the same (spec "overlay: a layer whose opener is gone or hidden as it closes…"). A
  layer that opens in the same update keeps the focus it takes itself (the fallback waits two microtasks and
  gives way). The walk needs one tree: an overlay's way up through `parentNode` ends where the app's does, and
  one taken off the stage no longer reaches it (adapter-viestack's `focusScope` carries `parentNode` on to the
  stage's root; ending at the overlay, a closed dialog was its own root, "still shown", and its dead button got
  the focus and every key; conformance spec "parentNode: an overlay's way up…"), and an inert overlay holds no
  focusable (`hasFocusable`). A toaster's stack is in `passiveNodes`: lost focus never lands in it, since the
  app's keys do not reach it from there. And the
  focus is never lost: `AppFrame` (so `nav.Frame`) runs `keepFocus` (`packages/app/src/focus-keeper.ts`,
  subpath `@tv-ui/app/focus-keeper`, `keepFocus={false}` turns it off), which gives `focusFallback` of
  the last focused node's path the focus when `activeNode()` stays null for `FOCUS_GRACE` (250 ms) or a
  key comes while nothing has it (a window capture listener; an arrow or OK then does nothing more, since it
  would move from or press a node the user has not seen focused, and every other key goes on to the app:
  Back, a letter, Space, any key with Ctrl, Cmd or Alt, so an editor's Ctrl+E or Alt+Left for Back still
  acts; under adapter-solidtv the `desktop` extension's `global` scopes take a key only while the focus
  manager holds no node at all, `activeElement()`, since it still routes one from a focused node taken off
  the stage, and a key once reached the app twice); specs "focus keeper: …" in `test/features.tsx` (the
  probes' `key(name, modifiers)`; each probe's document has its window, `defaultView`, which hears a key
  first, as a browser's does), `packages/app/src/focus-keeper.test.tsx`. Where the focus sits is read as it changes, before the update's nodes go in
  or out (as the focus memory does): read after, a button whose press opened another screen in the same update stood in
  its own dropped tree and got the focus back, dead, and Back reached nothing (spec "focus keeper: a click that focuses a
  button and opens another screen…"). Its
  cost is in the app-* size apps (about 600 B gzip). A layer opened before anything had the focus (a dialog a
  first visit opens on) leaves it to `keepFocus`, on the app's first focusable; an editor whose arrows mean
  something else there focuses its own pane as the dialog closes. `navRail()` gives the page the focus back the same way when it closes (the toggle,
  the scrim, Back, Right): the page the wheel or a finger scrolled stays (it once jumped to its top); spec
  "nav rail: closing it gives the focus back where it shows…". When any `Layer` becomes active (`onLayerOpen` in
  `packages/base/src/overlay/index.tsx`), or when an interactive `Tooltip` trigger (`onPress`) is
  activated, `Tooltip` cancels any pending delay, hides immediately (no `closeDelay`, fade linger,
  or `skipDelay` carry-over), and stays suppressed while the same focus/hover persists until a fresh
  focus-in or hover-in.
- A press on the control that opened a menu (a Select's field, or its label) closes it, as a web
  page's select does. That press is also outside the menu, and the adapters send the two in either
  order (adapter-solidtv the field's `onPointerDown` first, adapter-viestack and the test adapter the
  overlay's `onPressOutside` first), so the field remembers on `onPointerDown` whether the menu was
  open or a press outside closed it in the same event (`pressedOpen`, `pressOutside` in
  `packages/base/src/select/Select.tsx`) and its click then closes instead of opening again. The styled
  Select's label is a `Focusable` placed after the field (so focus given to the Select lands on the
  field and the remote never stops on it) that presses like it through base `labelPress`. Specs
  `select:` in `test/features.tsx` (a click and a tap, both orders, the cursor).
- A popup that hangs on a node stays against it. `followNode(host, node, onGone)` (`packages/base/src/host/follow.ts`) reads the
  node's place once a frame while the popup is open (`frames`, else `animationFrames`), so a scroll, a resize, a turn or content
  that changes takes it along, and `onGone` closes it once the node is out of view: Select, Menu (submenus go with their panel),
  Popover and Tooltip; `followDrift` for one placed at a point of a field (the Input's edit menu, its suggestions). Never measure an
  anchor once at opening, nor again on a timer. A Select's menu takes the side with room, else the larger one, made shorter, inside
  `useViewport()`'s stage. An overlay with `holdScroll` (`OverlayProps`: menus, a trapping Popover) lets no list under it scroll,
  also outside its box: `layerAt` in adapter-viestack's `src/scroll.ts`, `heldAt` in adapter-solidtv's `src/layer.ts`; a trackpad's
  gesture under way as it opens ends there. A dialog's body (`FitBody`) brings only a focused node inside it into view, told by the
  tree and never by where the node lies: a Select's option drawn over the body once scrolled it to its end behind the open menu, far
  from its field (the owner's tablet). Specs "select: its menu …", "select: while its menu is open…", "select: opened on a field
  cut…" and "menu|popover|tooltip: open beside a button…" in `test/features.tsx`.
- A Select's field lines up with its open menu: its text starts where the options' text does (`look.padding` plus
  `look.itemPadding`), its chevron's stroke (not its icon's box) ends as far from the field's edge as the text starts, where the chosen option's mark ends, a long name is cut at the same place
  in both, and the menu is as wide as the field. The menu's paddings lead, the field follows (`inset`, `insetEnd` in
  `packages/base/src/select/Select.tsx`); an Input's padding is its own. A box in a column takes the column's side padding
  under @solidtv/solid only where the column has an `align`: the menu sets `align="start"`. Spec "select: its options line up
  with its field…" in `test/features.tsx`.
- A Select's `maxVisible` may be a fraction (`6.5`): the menu shows that part of the next option, a sign on a phone, whose bar
  shows only while it scrolls, that there are more. Spec "a Select: a fraction of maxVisible…" in `test/conformance.tsx`.
- A Select's menu with more options than `maxVisible` scrolls as a web page's select list does: its
  options are a List as tall as the menu shows (`scroll="edge"`, in a clipping box), so the keys keep the
  focused option in view, the adapter's `scroll` moves it for the wheel and the trackpad by pixels (only in
  the menu's layer: never the page behind it, also at its ends) and `dragScroll` drags it with a mouse or a
  finger and glides on, choosing nothing. Its scroll bar is the Select's `scrollBar`, else the app's default
  (`useScrollBar`), drawn in the menu's padding at its right edge inside the border, never over an option;
  with no bar the menu takes the wheel itself (`scroll.wheel`). It opens with the chosen option in view at
  once (`focus(node, { instant: true })`). Before, the options' List was as tall as all of them and took no
  wheel: the wheel only stepped the focus as arrows, and a long list never scrolled with it. Specs
  "select: a long menu opens on the chosen option and scrolls…" in `test/features.tsx`.
- A layer with a scrim is modal: the scrim (never inert, from mount to the end of the exit, while the
  panel goes inert as it leaves) takes every press, hover, cursor, right click, drag, wheel and touch
  over the app; a `Dialog` with `scrim={false}` keeps a transparent one. A press lands in the layer it
  went down on: the overlay extension records that layer on the press and the click that ends it
  presses only there (adapter-solidtv: `pressOf` and `pressHooks.click` in `src/overlay.tsx`, read by
  the pointer's click through `src/press-hooks.ts`, with `topLayerAt` in `src/layer.ts`;
  adapter-viestack: `hooks.click` and the order-5 pointer layer in `src/overlay.ts`, out of the core),
  so a press on a scrim that closes its dialog presses nothing behind it, even with no exit. The mouse
  events a browser sends after a tap are that tap's (`tapped`), not a press of their own. `onPressOutside` reaches only the overlays above the one the
  press lands in (a dialog over a sheet closes alone; adapter-solidtv: `isAbove`), and only for the
  main button (a right click on a scrim does nothing). A Popover (no scrim) is not modal: a press
  outside closes it and goes on. Specs `modal:` in `test/features.tsx`.
- Overlay motion: Dialog and AlertDialog (styled) fade in growing from 96% over the theme's `motion`
  (200 ms, ease-out), the scrim (`scrimColor`: `colors.overlay`, else black at 80%) fading with them,
  and leave in reverse (200 ms back to 96%). Over a scrim the opacities have curves of their own (`PANEL_IN`, `PANEL_OUT`, `SCRIM` in
  `packages/base/src/dialog/Dialog.tsx`): the panel is opaque before the scrim is dark and fades after it, since both on one curve
  showed the darkened page through a half-there light panel, a flash each way (spec "a light dialog over a light page never goes
  dark…" in `test/live.tsx`); a docked one waits past the stage's edge, without its motion, until its height is known and a frame left it as it
  was (`rise`), and only then comes up: started before, its offset was 0 from the start, and it stood in its place in one frame
  (spec "a docked dialog measured … slides up from the stage's edge and back down…", on content measured at once, late and in turn). A styled Sheet from a side comes in over 300 ms on
  `[0.05, 0.7, 0.1, 1]` and leaves over 200 ms on `[0.3, 0, 0.8, 0.15]`, its scrim (`sheetScrimColor`:
  `colors.sheetOverlay`, else `colors.overlay`, else black at 60%) fading 200 ms `"ease-in-out"`: the
  optional `motion.sheet` token (`{ enter, exit, scrim? }`, `MotionToken`s in
  `packages/core/src/tokens.ts`), with those values as the styled Sheet's fallback (`SHEET_MOTION`), so
  `darkTheme` and `lightTheme` carry none of it and a plain app pays nothing; the desktop themes set 70%
  scrims and 250 ms `"ease-out"` both ways. Docked at the bottom (drag to close) a Sheet or Dialog moves
  on `motion`, as a dialog. The base Sheet takes `exitMotion` and `scrimMotion`: its transition turns to
  the exit once the enter has run (`entered`), so the exit's curve is set before the value it eases
  changes (an adapter may apply a transition after a value set in the same flush), and the presence
  (`createDialogState`) holds it mounted for the longer of the exit and the scrim. Under reduced motion
  (`useReducedMotion`) they only fade (`packages/base/src/dialog/Dialog.tsx`,
  `packages/base/src/sheet/Sheet.tsx`). Only `x`/`y`, `scale` and `alpha` move: no blur (a TV pays for it
  every frame). A Dialog's height eased while it is open is opt-in: `resize={dialogResize()}` from
  `@tv-ui/base/dialog/resize` (styled: `@tv-ui/component/dialog/resize`; the base Dialog knows only the
  `DialogResize` type and an `AT_ONCE` default): its content lays out in a box it measures, the panel's
  height and place step on the adapter's frame clock (`createElapsed`) from where they stand to the new
  height, centered from the middle and docked from the bottom, the panel clipping meanwhile; nothing runs
  at rest, and only the panel lays out per frame. Size app `dialog-resize`, the only one allowed to hold it
  (`DIALOG_RESIZE` in `scripts/size-check.mjs`). A body that scrolls reaches the title's edge; with
  `headerFade={headerFade()}` (opt-in, `@tv-ui/component/dialog/header-fade`; Dialog, AlertDialog, Sheet) it ends in a fade a
  little below it (`FitBody`'s `veil` over a shorter `bleed`), and rests where it rests without; the fade comes in with the scroll (`past`)
  and a focused control is scrolled clear of it (`veilHeight`). `Fade`, in the same module, is the one definition of it (`fadeCover`,
  flat at both ends, 2 pixels past the edge so no line of content shows there), for a page under a bar too (`edge`, `past`); specs "fit body: with
  headerFade…", size app `dialog-header-fade` (`HEADER_FADE`). Specs `a sheet comes in on its motion…` and `a dialog whose
  content grows…` in `test/live.tsx` read the place in every frame on both real renderers. Drag to close is opt-in: `drag={dragToClose()}` from
  `@tv-ui/base/dialog/drag` (styled: `@tv-ui/component/dialog/drag`) docks a Dialog, AlertDialog
  or Sheet at the stage's bottom on a phone or a tablet (core's `isTouch`), and
  with a mouse (`pointer`: `(any-pointer: fine)`) keeps a Dialog centered with the pill (a Sheet
  docks), which the mouse drags the same way; a TV with only its remote gets nothing. Docked it is
  full width; the pill scales with `theme.spacing.xs` (`36×4` in compact desktop themes, `72×8` in
  1080p/phone themes, overridable via `pill`) and sits in a top grab strip `2 × spacing.xs`
  below the panel's edge and `spacing.xs / 2` above the header (`2.5 × spacing.xs` plus the pill's
  height, less the panel's own top padding), so the title sits right under the pill and the space above the
  pill matches the space between it and the title's capitals (styled `Dialog`, `AlertDialog` and
  `Sheet` set top padding to `0` when the pill shows: the strip takes its place). Dragging past `distance`
  (`30 × spacing.xs`: `120` desktop, `240` TV/phone) or flicking down (`dragCloses`, on `releaseVelocity`, the last 100 ms) slides the
  panel smoothly downward over 220 ms (accelerating, and fading out when centered; clicking/tapping
  the pill on an animated dialog slides down too; reduced motion disables the slide) and springs
  back (250 ms, decelerating) otherwise; with `elastic: true` (off by default) the scrim fades with the drag (`move`'s `scrim`, told to an app through `onScrim`) and a docked panel gives up to its corner radius upwards; a docked Sheet runs the theme's 200 ms, like the Dialog. The pill reads
  the finger's stage point as its own point plus `bounds(pill)`, since an adapter reports points relative to the moving panel. A
  value the pill reads from the panel's rect is a memo of that value alone (`width` in Dialog): a
  new measured height must not set it again, or the renderer lays out in a loop. The spec is in
  `test/features.tsx`; the size app `scripts/size/dialog-drag.tsx` is the only app allowed to hold it
  (`DIALOG_DRAG` in `scripts/size-check.mjs`). The title region drags too, with the adapter's
  `pointerTarget` extension (`HostAdapter.pointerTarget(node, target)`, `HostPointerTarget` in
  `packages/base/src/host/types.ts`; each adapter's `src/pointer-target.ts`): `DialogDrag.grip`
  gives the overlay's `OverlayControl.grip`, which the styled `Panel` calls in its setup (no
  `onCleanup` in a ref) and puts on its header's ref. The target is pointer-only: it takes a press
  only where no focusable or other pressable is under the point, nor within a finger's reach of one (`k.near`, set by `touch`) (the header's × keeps its press and
  cursor), shows `grab`/`grabbing` through `target.cursor`, and a tap on it closes nothing (only the
  pill's tap does). solidtv hit-tests with `hitPath(root, x, y, true)`, so a node past its parent's
  box is found; viestack adds a pointer layer at order 15 and picks the top overlay's deepest
  target. Without the extension (`host.pointerTarget` absent) `grip` returns nothing and only the
  pill drags. The plain styled dialog pays about 70 B gzip for the `grip` wiring in `Panel` and
  `Dialog`; the adapter code is only in the `pointer-target` size apps (`POINTER_TARGET`). Specs
  `pointerTarget:` in `test/features.tsx`; the solidtv harness lays boxes out inside out (children
  first) so a column of rows has its height, and gives a flex child with `grow` its share of the line's free space. Styled overlay panels (`Panel` in
  `packages/component/src/overlay/index.tsx`, exposed on `Dialog`, `AlertDialog` and `Sheet`) also
  take `titleAlign?: "start" | "center"` (default `"start"`; at the start a long title wraps in the column
  the icon and the × leave, its `Text` as wide as that column, never running under the ×; the description goes under the title's row over the panel's whole inner width, and makes room for the × only with no
  title above it: spec "a styled Dialog's description takes the panel's whole inner width…" in `test/conformance.tsx`): `"center"` balances `CloseButton` with
  a matching left spacer when no `icon` is present and centers title and description across the full
  header width a line at a time (`wrapText` in `packages/core/src/truncate.ts` wraps them with the
  adapter's `measureText`; each line is its own `Text`, since a text box centers no line), so a long
  description wraps into centered lines. The styled `AlertDialog`, tv-ui's confirm dialog, looks the
  same by default everywhere: `titleAlign` `"center"`, Cancel (`secondary`, gray) and the main action
  (filled `colors.foreground` with `colors.background` text, a `ThemeProvider` around it, whatever the
  brand's `primary`; `danger` keeps its fill) side by side as wide as the panel (`(inner width - spacing.sm) / 2` each, `md` text,
  `lineHeight + 2 * spacing.sm` tall, at least 36 CSS pixels on a phone held upright: `controlHeight`), `spacing.lg` above them (Panel's `footerGap`), focus shown with
  `focusStyle="ring"` (the ring, no fill change, no scale), no pill without `drag`. `@tv-ui/app`'s
  `ExitConfirm` is that dialog.
- A press a Focusable takes (`onPointerDown` returns true) keeps only the moves its `onPointerMove`
  returns true for; a move it does not keep goes on to the page, so `dragScroll` drags the list around it
  from where the press began (a vertical drag over a hero's swipe surface or a carousel scrolls the page,
  with its glide). adapter-solidtv: the press layer's unkept touch and mouse moves reach the drag's window
  listeners; adapter-viestack: the core's order-20 layer returns false for an unkept move and for the
  release after one (`taken.handed`), and `dragScroll` records each press's start in an order-19 layer
  (`begun`) and takes the press over at the first move that reaches it. Spec "hero slides: a finger's
  vertical drag over the banner scrolls the page…" in `test/features.tsx`.
- A `CarouselContent`'s press by a finger is a tap until it moved `TOUCH_SLOP` CSS pixels, then a drag of the
  track when it went the track's way (`VERTICAL_BIAS`), else the page's swipe and no tap; a mouse's drags after 10
  stage pixels along the track. `onDragChange` says when a drag begins and ends (false comes before the
  `onSelectedChange` of a drag that changed the item): an app that acts on a drag reads it, never a slop of its
  own. Spec "carousel: a finger's tap that jitters…" in `test/features.tsx`. On release, by the mouse and a finger
  alike, a drag past the first or last item (no `loop`) springs back, and with the Carousel's `rubberBand` (off by default) gives less and less on the way (`carouselDrag`, core's `rubberBand` in
  `swipe.ts`; spec "carousel: dragged past its first or last item…"), and `carouselSnap` moves on past a fifth of an item, `SNAP_DISTANCE` (50 CSS pixels) at most, so an item as
  tall as the screen turns by a short drag, or on a flick (`SNAP_FLICK`, 0.15 CSS pixels a ms over the last 100 ms:
  `releaseVelocity`, never the last move's speed, which a mouse's release slows); less springs back, and a flick back
  toward the start takes the drag back. Never a threshold in stage pixels, nor one of the app's own.
- The key focus and the mouse stay apart. Hover only sets the `$hover` state on the focusable
  under the pointer (`packages/adapter-solidtv/src/pointer.ts`); it never moves, steals or clears
  the focus or a list's `selected`, and a real key clears it. A click or a tap focuses what it hits
  (each list around it selects it, `focusNode` in `packages/adapter-solidtv/src/press.ts`) and
  presses it. The node that shows its focus look never takes `$hover`: a focused control looks the
  same hovered or not. While the pointer hides that look (`focusVisible`) the focused node looks like
  any control and takes `$hover` like any other (the owner's report: the More button a page gave the
  focus showed no hover), and the next real key shows its focus look alone again (solidtv: `holds`, the
  focus and the `$focus` state, and an effect on `activeElement` in `src/pointer.ts` that, once
  focus-visible has had its turn, takes the look off a hovered node the focus comes to with its look;
  viestack: `$hover` and a forwarded hover are off while `m.focused() && focusLook()`). Spec "hover: a
  focused control whose focus look the pointer hides…" in `test/features.tsx`. A focusable that is not a
  control but holds the focus (a dialog's scrolling body, `ScrollBody`: `cursor="default"`, and the styled
  Panel's `$hover: {}`) takes no hover look and shows the page's cursor. The
  hover look is shared and changes the background alone: under a theme and once `usePointer` runs (it
  sets the look, so an app without a pointer carries none of its code), base `Focusable`
  (`packages/base/src/host/components.ts`) gives a style sheet without its own `$hover` the theme's
  `focus.hover`, else core's `hoverFill`: the fill (`color`) tinted `HOVER_FILL_TINT` (0.12) through
  `hoverTint` toward the foreground (toward the background for a fill near the foreground), a clear fill
  or none a faint foreground (a control with no `color` gets a clear base to come back to). No ring or
  border: nothing moves or resizes, a control's own border (a field's frame) stays as it is, and the tint
  is lighter than the focus fill, so hover and focus never look alike. Buttons, chips, tabs, nav items,
  list rows, icon buttons and fields all take it. Rows in a panel give their own faint fill the same way:
  a Menu's and an Input edit menu's items (`hoverColor`, `destructiveHoverColor`, `HOVER_TINT` 12% through
  `hoverTint`), Tree View and Accordion rows. Pictures dim a step (`pictureHover(theme)` in core): a
  `Card`'s image takes the tint white moved `HOVER_FILL_TINT` toward the dark (only the image's sheet, white
  at rest; the placeholder under it takes none), the hero's thumbnails `alpha` 0.88. The outline is opt-in:
  `focus.hover: hoverOutline` (core, re-exported by `@tv-ui/component`; an opt-in import, so a pointer app
  without it carries none of its code) gives `hoverRing(theme)` outside every control instead (outside the
  box `focus.ringOffset` away, corners following its radius, `hoverWidth`, half the focus ring's, at least
  1, in `hoverColor`: the optional `colors.hover`, else `colors.foreground` at `HOVER_ALPHA`, 40%; its base
  value, width 0, takes it off again), a control with its own inner border (a Select) turning that border
  `colors.mutedForeground` at the same width instead, and pictures an `imageRing` in that color and width,
  tight to the picture (`pictureHover` reads the ring from `focus.hover`). `focus.hover` is a function
  from a control's base look (`HoverLook`: `color`, `border`) to a `HoverStyle` (its `$hover` and the base
  values it goes back to), merged into its sheet; `hoverOutline` holds the inner-border case, so base holds none. The focus look (tight outer ring, or the
  focus fill, no scale) is the same either way. A drag handle shows `grab` over it and holds `grabbing`
  (`host.setCursor`) while it drags (the dialog's pill strip). Specs "hover: by default the hover tints a
  control's fill and draws no ring…" and "hover: under a theme with focus.hover hoverOutline…" in
  `test/features.tsx`. Never make hover move focus.
- A card's title opens the card: `Card`'s focusable holds its artwork and, with `showText`, its title
  and subtitle (a box under the artwork, inside it), so a click or a tap on the text presses the card
  through the adapter's own hit test and a drag or a swipe that starts on it is the row's, with the
  same thresholds as on the artwork; its ring and hover look stay on the artwork (`forwardStates`), and a
  focus mask keeps the slot's height. While the mouse is over a card that opens something (`onPress` or
  `href`), its title is `linkHoverColor(theme)` (core `focus-look.ts`: the optional `colors.linkHover`,
  else `colors.ring`), from the card's `onHover` (the adapter's `hover` extension, chained before a
  `titleMarquee`'s): a finger and the remote's focus never set it, and a card that opens nothing keeps its
  title. Text beside the artwork (a list row's title and overview) goes in the card as `children` (a
  function gets `hovered`) with an `area` that holds it. `ProfilePicker`'s tile is one focusable the same
  way (the ring on the avatar's box, the name in `linkHoverColor` under the mouse). Specs "card title: …"
  in `test/features.tsx` and "a card's title and subtitle lie in its focusable…" and "a profile's name
  lies in its focusable…" in `test/conformance.tsx`.
- A finger's press shows like a phone's own controls (CSS's `:active`), never the mouse's or the remote's.
  It is part of each adapter's opt-in `touch` extension, so an app without it (a TV, a plain app) carries
  none of it: the extension gives the enabled focusable a touch or pen press is on (`showsPress(pointerType)`,
  judged per press, so a laptop with a touch screen shows it for a finger and not for a click) the `$active`
  state through core's `createPressTiming` (`packages/core/src/press-timing.ts`): `PRESS_DELAY` (80 ms) after
  the finger comes down, so a scroll that starts at once never flashes it; held while the finger stays; off
  at the release (a tap shorter than the delay shows it for `PRESS_TAP`, 100 ms, first), a cancel
  (`touchcancel`, `pointercancel`, the window's blur, a second finger), or when the press turns into a drag
  or a swipe (past `TOUCH_SLOP`; a press that catches a glide or lands on a scroll bar shows nothing).
  adapter-viestack's `touch` sets it from a pointer layer at order 19.5 and drops it in `cancelClick`
  (wrapped; called by `dragScroll`, `touch`, `scroll`'s bar); adapter-solidtv's `touch` sets it on
  `touchstart` (`clickableAt`) and drops it through `pressHooks.cancel` (called by `dragScroll` and a bar's
  press). As it goes, the keys its look set ease back over `PRESS_FADE` (150 ms, ease-out): adapter-viestack
  through `k.pressMotion`, which the core's `styleBox` asks for a box's transition, adapter-solidtv by
  `fadeOut` in `src/touch.ts` (the node's and its forwarded children's `transition` widened for `color` and
  `alpha` that long, one settings object so a write meanwhile retargets the same animation).
  adapter-viestack forwards `$active` through `Forward.active`, as `forwardStates` does under @solidtv/solid.
  `$pressed` stays a component's own on state (a Switch that is on). The look comes through the optional
  `HostAdapter.pressLook(style, theme, alpha)`, which only the `touch` extensions set (to core's
  `pressStyle`): under a theme, base `Focusable` hands it a style sheet without its own `$active`, and it
  adds the press fill, `pressFill(color, theme)` (core's `focus-look.ts`): its `color` (clear when none,
  with that clear base to come back to) tinted `pressTint(theme)` (the optional `focus.pressTint`, else
  `PRESS_FILL_TINT`, 0.24, twice the hover's) toward the optional `colors.pressed`, else as `hoverTint` (the
  foreground, the background for a light fill); the optional `focus.pressAlpha` (default 1) also fades the
  whole control, and `pressTint` 0 turns the look off. Pictures darken in every theme: `PressShade`
  (`packages/block/src/shared/press-shade.tsx`) lays a box over a `Card`'s artwork, a `ProfilePicker`
  avatar and the hero's thumbnails whose sheet is core's `pressShade(theme)`, clear at rest and black at
  `pressTint` while pressed (a box over the picture, since adapter-viestack draws a picture box's `color` as
  no tint of a raster picture); it is made only where `useHost().pressLook` is set, so a TV and a desktop
  make no node for it. Their focusables take `$active: {}` (no fill on the card's box) and forward their
  states to it. A control opts out with `$active: {}` in its sheet (`CLEAR_PRESS` for a drag surface; a
  wordmark that presses, `TopNav`'s `start` with `onStartPress` and the drawer's header, takes
  `startStyle(theme)`: no press look, and under the mouse `pictureHover`, a fade a step, so the logo shows
  it leads somewhere like every control). States order on both adapters: hover, active, focus, pressed, disabled (adapter-viestack's
  `STATES`, adapter-solidtv's `STATE_ORDER` as the Focusable's `stateOrder`): a focused control keeps its
  focus fill, never scales, and `$disabled` wins over it. Specs `press:` in `test/features.tsx` (the probes'
  `active(node)`, `touchCancel` and `wait`; a card's shade in a dark and a light theme), the fade in
  `packages/adapter-solidtv/test/touch.test.tsx` and `packages/adapter-viestack/test/adapter.test.tsx`, the
  timing in `packages/core/src/press-timing.test.ts`, the shade in `packages/block/src/card/card.test.tsx`.
  Its cost is in the touch size apps (`touch`, `viestack-touch`) and the app-* starts, which turn `touch` on.
- The focus look under the pointer is opt-in: the adapter's `focusVisible`
  (`@tv-ui/adapter-solidtv/focus-visible`, a pointer extension, so it runs only with `usePointer`)
  takes the `$focus` state off the focused node while the mouse moves, a button goes down, the wheel
  turns or a finger touches, and puts it back at the next real key other than Shift, Control, Alt or
  Meta, before the key acts (an arrow moves on in the same press). The focus itself and every list's
  `selected` stay; the focused node then takes the hover look like any other (above), and focus a click
  gives lands without the look. The adapter's optional `focusVisible()` turns `false` meanwhile (`HostAdapter.focusVisible`),
  and every component that draws a focus look from its own focus state reads it through
  `useFocusVisible()` (`packages/base/src/host/components.ts`; always `true` without the extension):
  Tabs, Pagination, Sidebar, Rating, Stepper, Menu, Select, the edit menu, OTP Input, Slider, Keyboard,
  and the styled Input, Number Input, Slider and Carousel. `startSolidTV` and `startVieStack` turn it on by default (`packages/app/src/solidtv.ts`, `viestack.ts`). It
  starts hidden where the app starts with a pointer: `createFocusVisible({ pointer: true })` (the same
  module; `focusVisible` is `createFocusVisible()`, shown from the start), which the starts pass
  `startsWithPointer()` (`packages/app/src/stage.ts`: not a TV, and any fine pointer or a touch screen), so a
  page opened or reloaded with a mouse or a finger never draws the ring of the focus it gives at start
  (the owner's report: a white focus fill on the hero's first button for the first frames, gone at the first
  mouse move); the first real key shows it, and a TV shows it from the first frame. `setupBrowser`'s
  `data-input` starts from the same test. Spec "focus-visible started from the pointer…" in
  `test/features.tsx` (the probes' `focusVisiblePointer`). Never hide the
  focus by moving it or by a style of your own.
- The mouse cursor is built into the adapter's pointer (`packages/adapter-solidtv/src/cursor.ts`):
  `pointer` over what a click presses (the node hover marks) — or that Focusable's custom `cursor`
  prop (e.g. `"col-resize"`, `"row-resize"`, `"ew-resize"`, `"text"`, `"crosshair"`) — and over a
  scroll bar, `grab` over the rest of a list `dragScroll` drags, `grabbing` while it drags, or a
  held drag cursor via `HostAdapter.setCursor` (`useCursor()`, from the `desktop` extension), the page's own cursor elsewhere and
  over a disabled control (the pointer skips it). It is set on the canvas the mouse is over, in the
  hover tick and the bar and drag handlers only, and written only when it changes; a real key or
  the mouse leaving the page gives the page's own back, so the key-mode CSS of `@tv-ui/app`'s Vite
  preset (`cursor: none !important`, with `data-input` from `setupBrowser`; turn off with
  `inputMode: false` in desktop apps) hides it. No new listener: a TV without a mouse runs none of it.
- The wheel, the trackpad and the Scroll Bar (`@tv-ui/component/scroll-bar`, with the adapter's
  `scroll` extension) scroll a list by pixels and never move focus. The next arrow goes on from the
  focused item as if it showed (Down to the row below, Right to its neighbour; nothing scrolls back
  first), and the reveal below brings the item it lands on into view; OK on a focused item out of view,
  or an arrow with nowhere to go, brings it back into view first (`revealFocus` in
  `packages/adapter-solidtv/src/scroll.ts`), so OK never presses what does not show.
  The wheel, a drag and a bar reach only the lists of the topmost layer under the pointer: the
  topmost overlay whose box holds the point (a dialog's panel; its scrim, which holds no list, takes
  them and scrolls nothing), else the app; never a screen behind an open dialog (`inTopLayer` in
  `packages/adapter-solidtv/src/layer.ts`, `layerAt` in `packages/adapter-viestack/src/scroll.ts`;
  under adapter-solidtv, drag scrolling also leaves a press on a bar to the bar, `barAt`). A
  scrolling dialog or sheet body (`ScrollBody`, `packages/base/src/dialog/ScrollBody.tsx`: the
  styled `bodyHeight`) holds its content in a List with `scroll="none"`, moved through the
  adapter's `scroll` (keys by `step`, PageUp/PageDown by a view), so the wheel, its bar (its
  `scrollBar`, else the app's default from `useScrollBar`), a drag and a swipe scroll it as any list;
  without `scroll` it moves the List itself. Spec "scroll: a dialog's scrolling body…" in
  `test/features.tsx`.
  The keys' scroll shows the focus look whole: a focused node's `reach` (`FocusableProps.reach`: how
  far its ring lies out of its box; base `Focusable` gives a styled one under a theme
  `revealReach(theme)`, `ringReach` plus `REVEAL_MARGIN` (4), core `focus-look.ts`; the styled Link
  `linkReach(theme) + REVEAL_MARGIN`) is room every `edge` list around it keeps on both sides, along
  either axis and through nested lists; the last child rests the list at its end (its end padding after
  it), and a ring that would be cut past that end still shows whole, the list going that much further
  (adapter-viestack `extentOf` in `src/adapter.ts`, read by `offsetFor` and `restingOffset`;
  adapter-solidtv `restingOffset` in `src/reveal.ts`, which `revealNode` runs after each focus change).
  Spec "reveal: the keys bring a focused node's whole ring into view…" in `test/features.tsx` (a link at
  a page's very bottom, a rail's last card).
  A list that fits never scrolls (a row of chips as wide as its chips: the last one's ring lies outside the
  row's box, where nothing cuts it), nor does one that overflows go past its end for a ring that shows in the
  inset it keeps there: the ring is measured against what cuts the list (adapter-viestack's
  `ListGeometry.room`: its clipping ancestor's end or the stage's, its own box only when it clips), never
  against the list's own box; spec "reveal: a row of chips that fits never scrolls…".
  The reach costs about 30 B gzip in base and 140 B in
  adapter-viestack's core.
  Without `bodyHeight` a styled Dialog's, AlertDialog's or Sheet's body fits the
  stage by itself (`FitBody`, `packages/base/src/dialog/FitBody.tsx`, which the styled `Panel` puts its
  body in): the base Dialog and Sheet set `OverlayControl.room()` (the stage less the `margin`, one docked,
  a sheet's depth, less the padding and the pill's strip, measured as the content box's `y`), the Panel
  takes its header's and footer's measured heights off it, and a body taller than that is cut to it and
  scrolls while the header, the × and the footer stay put; its view reaches through the gap to the header and the panel's padding to its edge (or the gap to the footer: FitBody's `bleed`, from Panel's `gutter`), so the content scrolls under them and rests just the padding in at its ends, the wheel, a drag and a fling as the keys (a box around its List clips, so the adapter's scroll ends the List at that box and never keeps the List's inset from the stage's top after it; spec "fit body: the wheel, a finger's fling and the keys…"); docked, the base Dialog adds the corner radius it runs past the stage's bottom edge to its bottom padding and takes it off the room (`sunk`), so that padding shows whole on a phone. Spec "fit body: docked at the bottom…". Its controls keep their focus order: after every
  focus change (`useActiveNode`, read a microtask later) it scrolls the focused node into view by `bounds` (on to the content's end or start when that still shows it, so the last control brings a card's bottom edge with it),
  `ringReach` around it, and its clip reaches that far past the sides; text alone gets one focus stop over
  the view (`onReader`, given the first focus when the keys have not moved it), keys by `step`, as
  `ScrollBody`; its bar goes in the panel's right padding (`gutter`), a thumb on a TV. A List as long as
  its rows inside a List with `scroll="none"` (this body, `ScrollBody`), with no clip box between, never
  scrolls itself: its owner moves it (adapter-viestack's `ownedAlong` in `geometry`, adapter-solidtv's
  `ownerLists`/`ownedAlong` in `src/list-hooks.ts`, read by `holdWhileFits` and `listView`), or the two would
  both scroll for one key. Without the adapter's `scroll` it moves that List by its own `y` in a box that
  stops being a column once the body scrolls (adapter-viestack gives a box whose `direction` goes back to
  none its children's own `x` and `y` again). Content that gets shorter while it is scrolled (the keyboard's room goes, rows are removed) goes back to
  its top, or to its new end, whatever still moves it (a glide, overscroll's spring, whose end is read again each frame: `inside`
  in `packages/core/src/overscroll/index.ts`), and stays clipped until it is there; spec "fit body: content that gets shorter…". Specs "fit body: a dialog or a sheet taller than the stage
  fits it…" and "fit body: without the adapter's scroll…" in `test/features.tsx`; the solidtv harness lays a box it sized out again each pass (`grown`), as the
  renderer's flex does.
  Focus that lands without a list's own arrows (a key into a rail the pointer scrolled, focus memory
  or `useFocus` to a far row, a row a grid makes as focus comes to it) is brought into view too: after
  each focus change, every list around the focused node that leaves it fully or partly hidden scrolls
  to where its arrows would rest it (`auto`/`always` to its start, `center` centered, `edge` as little
  as it takes) and selects it, so the next arrow goes on from there (`revealNode` in
  `packages/adapter-solidtv/src/reveal.ts`, run once per focus change and again when a list around a
  just-given focus lays out, never per frame). A click's (or a tap's) focus scrolls no list, not even
  one that cuts it at an edge: the item stays where it shows, so a row a card was opened from is where
  it was on Back (the pointer's focus is marked by `listHooks.pointerFocus` under adapter-solidtv and
  `byPointer` in `k.hooks.focused` under adapter-viestack; the reveal, `fixedFocus` and `scrollMargin`
  each leave it alone, also when a list lays out after it). Only the keys and focus given without the
  pointer move a list; specs `reveal: a click on a chip …`, `reveal: a tap on a chip …` and "a click
  focuses and presses what it lands on, and scrolls no list…" in `test/features.tsx`. The one exception
  is a list whose `selected` the app sets (a row of genres, filters or tabs, the Tabs, a top nav: the
  press chooses): a click or a tap on an item it cuts brings that item into view, eased as a key's
  scroll, in that list alone (`revealChosen` in adapter-solidtv's `src/reveal.ts`, the `byPointer` branch
  of `k.hooks.focused` in adapter-viestack's; a list with `fixedFocus` excepted); spec `reveal: a click
  or a tap on a chip the stage cuts, in a row whose selected the app sets…`. A list that has not been
  drawn yet moves at once: adapter-viestack's reveal marks a list young at its first `laidOut` until the
  next drawn frame (`stage.onFrame`) or a key, and its `k.hooks.scroll` places a young list's content
  without an ease, so a row made with its chosen item focused (a page loaded or reloaded on it) shows it
  in place on its first frame; under adapter-solidtv a new list has no transition until the remote
  moves it, so it lands at once already; spec `reveal: a row whose selected the app sets, made with that
  chip focused…`. Under
  adapter-solidtv a list moves its own box as it scrolls, so the pointer's hit test (`hitPath` in
  `src/press.ts`, `reaches`) also enters a list whose child holds the point when the list's box does
  not: a scrolled row's last cards take clicks. It is the opt-in
  `reveal` extension (`@tv-ui/adapter-solidtv/reveal`), which `scroll` applies too; a TV-only app
  that gives focus back to far items or shows a long grid adds it. The OTT app lists it first. With the
  opt-in `nearestVisible` (`@tv-ui/adapter-solidtv/focus-entry`, after `scroll`), a key into a
  list the pointer scrolled lands on its item that shows in full nearest the focus it comes from (the
  one nearest the view when the focus is off it) and that list does not scroll; with none in full
  view, the default holds. It also covers rows: when the pointer scrolled a vertical list (a page, a
  grid) so the focused row no longer shows in full, any arrow focuses the row that shows in full
  nearest it (the first at the top when the focus is above the view, the last at the bottom when it
  is below; a row cut by the edge is passed over) and nothing scrolls back; in that row it lands on
  the item the row's list remembers when that shows in full (a grid's column, a tab bar's active tab),
  else on the one nearest the focus's column (`nearestRow` in `packages/adapter-solidtv/src/focus-entry.ts`,
  run from `scroll`'s key handler through `setKeyEntry`; it stops the key before the focus manager but
  not before `focusVisible`, and focuses the row after it). With no row in full view, the default holds. When the
  pointer ran the list that holds the focus along its own line (a rail scrolled sideways) so the focused item no
  longer shows in full, an arrow along that line (Left or Right in a rail) lands on the item that shows in full
  nearest it (off the view's start: the first; off its end: the last) and goes no further, the rail staying where
  the pointer left it (`nearestAlong`); Up and Down still leave the rail, and an item that still shows in full
  leaves the keys as they were. A list with `fixedFocus` takes, in all three cases, the item or row that shows in
  full nearest its slot (`slotCenter`, from `fixedSlot`, which lives in `view.ts` / the viestack `reveal.ts` so
  `nearestVisible` carries none of the fixed-focus module): it then moves only the few pixels that hold it at the
  slot, and its mask slides there. `startSolidTV` and `startVieStack` turn it on by default.
  A row's `scrollBar()` takes the wheel and draws no bar unless `horizontal: true`; `ScrollBarProvider`
  (`enabled`) turns every bar below it off at runtime, and the wheel still scrolls.
  A bar's look: its track and thumb are drawn `thickness` thick (`SCROLL_BAR_THICKNESS`, 5) against the
  list's far edge, in a strip the pointer takes that is `hitThickness` wide (`SCROLL_BAR_HIT`, 16;
  `scrollBarAcross` in `packages/base/src/scroll-bar/ScrollBar.tsx`). Hover and a drag change only the
  thumb's color (`thumbActive`, then `thumbPressed`), never the bar's size: `hoverThickness` defaults to
  `thickness`. The styled bar reads the theme's optional `scrollBar` tokens (`thickness`,
  `hoverThickness`, `hitThickness`, `track`, `thumb`, `thumbActive`, `thumbPressed`, `minThumb`), else a
  `muted` track and a `mutedForeground` thumb that turns `foreground` under the pointer and while it
  drags (no color math: `thumbPressed` only from a token). Spec "scroll: the theme's bar is 5 pixels thick…" in
  `test/features.tsx` reads the size and fill on both adapters (the probes' `fill(node)`).
- Every screen scrolls by default: an app gives its bar once as `ScrollBarProvider`'s `bar`
  (undefined on a TV), and every block that scrolls a list reads it with
  `useScrollBar(() => props.scrollBar)` (`packages/base/src/list/default-scroll-bar.ts`, its own
  module, so an app with no block carries none of it): its own `scrollBar`, else the default, else
  none. A vertical list that does not scroll by itself (a `CardGrid` or `SettingsList` without a
  `height`) takes no default; the page around it scrolls it. A screen of an app draws the default for
  its page list with `useScrollBar()` (`apps/ott/src/screens/Shell.tsx`). A new block whose list can
  outgrow the screen (a page, a grid, a row) takes a `scrollBar` prop and reads the default the same
  way; never make a screen scroll with code of its own. On a TV nothing changes: no bar, the same
  nodes, nothing more per frame. Solid refuses `undefined` as a context value: the context holds
  `null` for none.
- Scrolled to its end, a list leaves after its last item the space it leaves before its first: its
  inset from the stage's start (a rail at `x={64}` ends 64 before the right edge, at any stage size),
  or in a clipping parent its clipping parent's end (a column) or its inset from that parent's start
  before it (a row: a phone's movie page's tabs, 16 CSS pixels in from the page that clips, end as far
  in from the edge), plus its own end `padding`. Keys, the wheel, a trackpad, a drag, a
  swipe and their glide, and the bar stop there alike, never further (spec "scroll: the wheel, a drag,
  its glide and a swipe's glide stop with a row's last item as far from the stage's end…"; with
  `scrollPastEnd` only the keys go past it, below): `holdWhileFits` in `packages/adapter-solidtv/src/host.tsx` sets the list's `endOffset`
  on layout and on each selection (no work per frame), and `listView` in
  `packages/adapter-solidtv/src/scroll.ts` reads the same end for the pointer; change both together.
  For the pointer a row that scrolls also ends at least as far after its last child as it starts
  before its first, from where its view starts (its nearest clipping ancestor's start, else the
  stage's): the row's inset and start padding count on both sides, so a row in a clipping box (a title
  page's rails, 64 in from the box the page scrolls in) or one as wide as the stage with the gutter as
  its `padding` never stops flush against the end (`rowView` in `packages/adapter-solidtv/src/scroll.ts`,
  `reach` in adapter-viestack's `geometry`, read by each `scrollMetrics`; spec "scroll: scrolled to its
  end by a drag, its glide, a swipe or the wheel, a row leaves after its last item the gap…"). The keys,
  and a click or a tap that brings a chosen tab into view (`revealChosen`), stop a row in a clipping
  ancestor the same way: its inset from that ancestor's start is its `trail` (adapter-viestack's
  `geometry`, which also shortens the `view` an `edge` scroll rests a tab against; adapter-solidtv's
  `holdWhileFits` `endOffset`, `listView`'s `trail`, and `restingOffset` in `src/reveal.ts`, which
  rests an `edge` row's item before it), so a tab scrolled into view at either end rests as far in from
  the edge as the row starts (spec "reveal: a row of tabs in a page that clips…" in `test/features.tsx`).
  Columns keep the end above.
  A list at the stage's edge that needs room after its last row gets end `padding`. A screen's page
  list (at the top of the stage) gets the screen's side inset (`sideInset(theme, width)`, `packages/core/src/narrow.ts`:
  the widest spacing step at most a thirtieth of the stage's width, `spacing.xl` (64) at 1920, `lg` on a tablet,
  and on a phone held upright `spacing.narrow`, which `narrowTheme(theme, width, ratio)` sets to `NARROW_INSET`, 16 CSS
  pixels on the phone's screen, from the stage's scale (else `md`)) as its end padding,
  so at the page's end the space below the last row is the space on its sides (`TitleDetail`, the
  OTT app's `Shell`); a page that fits does not scroll.
- A long grid makes only the rows near the view (`useRowWindow` in
  `packages/base/src/host/row-window.ts`, used by `CardGrid`, flat or not): each row is a box of
  its fixed height (so the scroller's length and a bar's thumb are the whole grid's, from the row count
  and height), filled with its row when it shows, when it is within a row's height of the view, or
  when it is the focused row or next to it; otherwise it holds a 0x0 stand-in `Focusable` that, given
  focus (focus memory to a far card), makes the row and hands the focus to it (`autofocus` on the made
  row). The adapter's `view` (what part of a node shows, at the scroll's target) and `onScroll` (after
  a key's scroll, a reveal, a pointer frame or a layout), which the `reveal` extension adds, drive it;
  without them every row is made. While
  the focus moves (a remote key, whose scroll follows it), the rows out of view are made and dropped
  350 ms after it settles, so the scroll's frames stay free; until then every row that showed at the
  last `SCROLL_LAG + 1` places the scroll was sent to stays made (a held key sends the scroll on before
  it gets there, and the `reveal` extension keeps it within `SCROLL_LAG` steps of its target, below, so
  the row draws between those places and never shows an empty place at either edge). Any other scroll
  (the wheel, a bar, a drag, a swipe and its glide) makes the buffer at once, so a glide never shows an
  empty row. Reading where the rows show is cheap, since every list's scroll calls every window: the
  rows' boxes are kept between readings (built again when a box comes or goes or a row moves), the
  first and last rows' `view` is read first and nothing more when it did not change (another list
  scrolled), and the rows in view are found by binary search (rows follow one another). A new
  block whose rows can outgrow the screen uses `useRowWindow` the same way. A `ContentRail` uses it
  along its row (`orientation: "horizontal"`, `reused: true`): each default card sits in a box of the
  card's width, made near the view and the focus, else a stand-in; a box is placed by its card's index
  accessor (`place(index)`), so a card kept by `id` keeps its box. With `renderItem` every item is made.
- A list whose rows the app draws itself gets the same window and reuse from `useItemWindow`
  (`@tv-ui/block/item-window`, `packages/block/src/item-window`; opt-in, not in the package root): it returns what draws an
  item in its box, for a `For` keyed by id or a `ContentRail`'s `renderItem`, with a stand-in for one not made; the item
  reads `item()` and `index()` where it draws and spreads `focus` on its focusable. Specs: "item window: …" in
  `test/features.tsx`; size app `block-item-window`; docs `block/item-window.md`, en and vi.
- A windowed `ContentRail` reuses its cards (`useRecycler` in `packages/block/src/shared/recycle.ts`):
  a card that leaves the window stays made in its box until a box coming into the window needs one;
  then the card farthest from the window takes that box's item and index (it reads them through a
  `slot()` accessor) and its node moves there. Nodes never leave the stage tree (a renderer may free a
  node taken out of it: @solidtv/solid destroys one removed and not inserted again in the same flush),
  so a move is one insert into the new box. With `reused`, the window wants only the rows that may show
  while the focus moves (the focused one, those shown at the last places the scroll was sent to): the
  others are what the next cards are made from, so a held key rebinds a card or two and mounts none,
  and the rail holds no more cards than its window ever needed at once (plus 2 for focus given to a far
  card, which gets a new card with `autofocus`, as before). A card's picture changing shows the
  skeleton color until the new one is in (`CardArtwork`'s `useImageState`). Specs: "a Content Rail
  reuses its cards…" in `test/features.tsx`, "a card given another item…" in `test/conformance.tsx`.
- A windowed `CardGrid` (flat or not) reuses whole rows the same way: `rowOf(place)` reads its index
  through `place()`, and its cards read their item through a memo, so a moved row only changes pictures,
  texts and handlers. A row reused for a shorter one (the last) keeps its spare cards made, hidden and
  disabled. `useRecycler`'s `reserve` holds, once the focus rests and not while a screen is being shown,
  the rows a held key needs at most (those that show `+ 2 * SCROLL_LAG + 1`); a row made out of view is
  filled a card a frame (`fill`) and at once when it comes to show (`RowWindow.shows`), and until it is
  whole its stand-in takes the focus given to it. So a held key makes no card. Where a row of cards takes
  over `SLOW_ROW` (33 ms, from the running average `cardCost`), a row a key needs before one is free
  shows every card's place (`CardFill`) with the card in the focus's column made, and the others are made
  between the keys (`FILL_SHARE`), or at once when Left or Right goes to one; a fast machine makes the row
  whole as before. With `renderItem` (which
  reads its item once) rows are made anew, as before. A value every card reads from its row is a memo of
  that value alone (`spare`), or an appended page sets every card's style again. Specs: "a long Card
  Grid reuses its rows…" and "a long Card Grid … where a card is slow to make…" in `test/features.tsx`,
  flat and not.
- A held key's eased scroll trails its target by at most `SCROLL_LAG` steps (2, `catchUp` in
  `packages/core/src/scroll-lag.ts`): each new scroll starts no further back than that from its target,
  so on a slow TV, whose keys come faster than its frames move the row, the row never falls behind the
  focus (a fixed focus ring between cards) and catches up within one scroll when the key is let go. It
  is part of the `reveal` extension on both adapters, so a plain app carries none of it:
  adapter-viestack moves the content's start in `k.hooks.easing` (called by `setOffset` before it eases
  for a focus change). One focus change is one step, measured from where the list was before it, even
  when it sends the list on twice (its `scroll`, then its `scrollMargin`), and a list that only laid out
  again goes on from where it draws: never measure a step from the target set a moment before, or a key
  throws the page forward (spec "scrollMargin: a key eases the page all the way to the margin…");
  adapter-solidtv in `trailAtMost` (`src/reveal.ts`), from `restList` and from @solidtv/solid's own
  scrolling through the list's `onScrolled`, set on the list by the reveal's hooks, the step measured from
  the list's `_targetPosition` (its own `y` reads where the ease draws: measured from that, no scroll was ever held to the
  lag, and rows used again ahead left the screen blank when several keys came in a frame). Spec "fixedFocus:
  a held key's scroll trails the focus by at most SCROLL_LAG cards…" (with the probe's `ease()`, which
  turns the eases on where the probe's clock runs them: adapter-viestack; adapter-solidtv's harness has
  no renderer and checks `trailAtMost` in `packages/adapter-solidtv/test/scroll-lag.test.ts`).
- Rows and items derived from data keep their identity (owner rule 10): a block that cuts items
  into rows or maps data to items reuses the entries that did not change (keyed by the item, not
  rebuilt as a new array on every change), so appending items (a page loaded at the end of a grid)
  keeps every made row, and the focus and each list's `selected` stay where they were.
- How the blocks do it: a block that draws focusables from an `items` prop keeps the
  focused node when `items` changes (a next page appended, the list fetched again as new objects,
  items put in front): never derive new arrays (rows cut with a `chunk()`) into a `For` keyed by
  object, which makes every node again and leaves the focus on a removed node (null under
  `@tv-ui/adapter-viestack`, a dead node under `@tv-ui/adapter-solidtv`). Rows of a grid are kept by
  place (`<Repeat count>`, cells `<For keyed={false}>`, `CardGrid` and `OnScreenKeyboard`); a single
  row by `id` (`<For keyed={(item) => item.id}>`, `ContentRail`). When the focused node does go
  (fewer items), give the focus to its list (focusing a `List` lands on its selected child), as
  `CardGrid` does; `useActiveNode()` turns null once the focused node is taken off the stage.
- A `CardGrid` given a `width` fills it: its cards grow, keeping their shape, so the columns end at
  the width (the space after the last column is the space before the first), and without `columns` it
  fits as many as it can at `cardWidth`, the least. With `columns` too the cards are as wide as those
  columns leave, narrower than `cardWidth` if need be, never past the width (`gridCardWidth` in
  `packages/block/src/shared/layout.ts`, which its skeleton reads too). Give a grid on a screen the width
  between the insets (`stage.width - 2 * inset`). A grid with a `height` that reaches the stage's
  bottom edge (its rows scroll right down to it, as LinkFim's search results do) gives the screen's
  inset as `endPadding`, so scrolled to its end its last row rests that far above the edge. A
  `SearchPanel` puts as many result cards in a row as fit at `cardWidth`, at most 5 (`searchColumns`
  in `packages/block/src/shared/layout.ts`, read by its skeleton too). Its results title and the grid's
  height are read where they draw, never as the grid is made: a new title (another query, another language)
  changes the heading in place and keeps the grid, its cards and the focus (spec "search: a new results
  title…" in `test/features.tsx`). The compact TV keyboard
  (`compactLayouts`, `compactVietnameseLayouts` in `packages/core/src/keyboard-layouts/compact.ts`: six
  square keys a row, Space, Delete, Clear and the page keys on top, a to z, the digits; in Vietnamese an
  `ăá` page of ă â đ ê ô ơ ư and the tones) is as narrow as the panel's default keyboard. A tone key (both Vietnamese layouts) shows its mark alone on a dotted circle (U+25CC and U+0301, U+0300, U+0309, U+0303 or U+0323). The kit's font, Geist, has U+25CC and anchors the marks on it in its mark-to-base lookups, so a browser's shaping (@js-stack/renderer's Canvas2D text, @solidtv/renderer's Canvas2D fallback) puts each mark on it; in each MSDF atlas (`packages/app/fonts`, `website/public/fonts`, built by `scripts/fonts/build-font.py`; see `website/src/previews/FONTS.md`) each mark's `xoffset`/`yoffset` is where those anchors put it after the circle, since an MSDF layout places no mark by anchors. A font of an app's own needs U+25CC for these keys. `packages/app/src/fonts.test.ts` checks every atlas. Its text is the look's `toneFontSize`, by default the letter keys' `fontSize`, so the circle and its mark read as large as a letter (Geist's circle is as tall as a capital). With
  `searchKeyboard`, Left from the results' first column (or first chip) reaches the panel's results
  `FocusScope` and lands on the key at the same height (the Keyboard's `control`, `focusRow(y, side)`,
  read through the adapter's `bounds`); spec "focus scope: Left from the search results' first column…"
  in `test/features.tsx`.
- Fixed focus is opt-in: a List's `fixedFocus` (`true`, or the index of the item whose place the
  focus keeps) holds the focus at one place while the list scrolls under it: past that place each
  arrow moves the row by one item; near its start and end, where it cannot scroll further, the focus
  moves along it; focus that enters it (a key, `useFocus`, focus memory on Back) is brought to the
  place, as a key would bring it; an item a click or a tap focuses stays where it shows (the row does
  not move; the place reported, and so the mask, is the item's), and the wheel, a drag and a bar still
  scroll it by pixels (the next arrow brings the focus back). With it the list reports where its focused node will show
  (`onFocusPlace`: `x`, `y`, `width`, `height` in the list's own box as it rests, `instant` for a focus
  given at once, `null` when the focus leaves): the focused node's own box, wherever it sits in the
  list's child (a card in a grid's row, the thumbnail of a row with its text beside it), summed up
  from it through every node and list in between where their scrolls are going; a focused node of no
  size (a windowed row's stand-in) reports nothing, and a list inside one with fixed focus that lays
  out (a row made on Back) reports the place again at once. It works the same along either axis: a
  vertical list moves its rows under the focus, and a grid (a vertical list of rows with `fixedFocus`)
  moves the place along the row with Left and Right and scrolls the rows under it with Up and Down. A
  List with fixed focus under @solidtv/solid has no length along its axis (no `height` on a vertical
  one): it moves its own box, which the renderer stops drawing once that box leaves its clipping
  parent; it scrolls against that parent. A `FocusMask` (`@tv-ui/base/list/focus-mask`;
  styled in `@tv-ui/component/list/focus-mask` with the theme's ring around the item, no
  gap: `maskRing(theme)`, 1 pixel over its edge; its corners follow the item's `radius`, which a block passes as the
  slot's `radius` (`ContentRail`: `cardRadius(theme)`, the artwork's), so the
  curves stay concentric) draws the focus once for
  the whole list: it holds still while the place does not change (no slide, no flicker), slides over
  `motion` when it does (in a page that scrolls its list, on the page's own motion: below), lands at once when `instant`, hides when the focus leaves and under
  `useFocusVisible()`, and never scales. A block takes it as a feature (`focusMask()`, a
  `FocusMaskFeature` from `packages/base/src/list/List.tsx`): `<ContentRail fixedFocus={1}
  focusMask={focusMask()} />` draws its row through the slot's `list` and its cards with `ring={false}`;
  `<CardGrid height={840} fixedFocus focusMask={focusMask()} />` (not `flat`) draws its rows' list the
  same way, the slot's `x`/`y` the list's place in the clip box and its `frame` a clipping box as large
  as that box (the List's parent, where its scroll stops); without a `height`, a box as large as every
  row, so the page around the grid measures it whole and scrolls to it. The mask is as tall as the
  artwork (the slot's `height`, without the title).
  In a page that scrolls the list (a grid as tall as its rows, a list of rows with no height) the mask
  lies in the page's content, so it would travel with it. `FocusMask` hands its moves to the adapter's
  optional `slideMask` (`HostAdapter`, part of the `fixedFocus` extension, `src/mask-slide.ts` in each
  adapter): while a list around the mask is on its way along an axis, the mask goes to its new place with
  that list's own motion (the same spring, or the same ease started again with it), so the two add up to
  the difference on the stage alone: 0 px in every frame when the row ends where the last one was, a
  straight glide in step with the page when it does not (rows 1 and 2, the page's end, a turn between
  margins). The page at rest (Left and Right) leaves the mask its `motion`; the pointer's scrolls move
  the page alone, so the ring goes along with its card. Nothing runs per frame for it. The two must start
  in the same frame: whatever sends the page on later in the key (the margins, the spring's own step) sends
  the mask on too, from the list hooks (`hooks.scrolled`; `onScroll` and `listHooks.sent`), and the mask
  takes back the reveal's catch-up jump. Any new motion for a list's scroll must be told to it (`k.spring`,
  `listHooks.glide`). Specs: `fixedFocus: a page that scrolls a grid under its focus mask…`, `…between
  margins the mask moves…` and `…the wheel takes the focus mask…` in `test/features.tsx` (the ring's place
  on every frame), and `a focus mask in a page that scrolls its list…` in `test/live.tsx`, on each
  adapter's real renderer (the headless tree of adapter-solidtv has no eases). Under @solidtv/solid a
  node's `x` and `y` read where it draws: keep a target apart (`Glide.to`, `_targetPosition`), never read it back.
  A fixed-focus list a page scrolls row by row never scrolls itself (`listHooks.held`, as `hooks.geometry`).
  With `scrollPastEnd` (a List prop, with `fixedFocus`; `ContentRail` and `CardGrid` pass it on) the
  list scrolls past its last child, so the focus keeps its place to the very end (`fixedFocus
  scrollPastEnd`: every item comes to the start) and a mask never slides there. It is its own opt-in
  extension, `scrollPastEnd` (`@tv-ui/adapter-<name>/scroll-past-end`, which applies `fixedFocus`), so
  an app with fixed focus alone carries 0 B of it. It lengthens the list itself: under
  adapter-solidtv it grows the list's end padding (`paddingRight`/`paddingBottom` on top of its own
  `padding`) when the list lays out, and @solidtv/solid's flex fits the list to it; under
  adapter-viestack it wraps `k.geometry`. Every reader of the list's length for the keys (the keys, the
  reveal, `listState`, focus memory) then stops where the last child sits at the place, with no change
  to the shared code. The pointer does not run past the end: the wheel, a trackpad, a drag, its glide,
  a swipe and a bar stop with the last child against the list's own end, its start gap after it,
  as without `scrollPastEnd`, reading the list without the extra length (`listHooks.pastEnd` under
  adapter-solidtv, `k.ownGeometry` under adapter-viestack, in each adapter's `scrollMetrics`); once the
  keys took the list past that end, the pointer goes back toward the start but no further on: only a list
  the extension lengthened, and never while `overscroll` holds it past an end (`listHooks.overscrolled`,
  `k.overscrolled`), or each pull would move its end out to where it shows and swipes that follow one
  another at the end would push it further and further (spec "overscroll: swipes that follow one another
  at a list's end…"; spec
  `scrollPastEnd: the wheel, a drag, a swipe's glide and the bar stop at the row's own end…`). Specs `scrollPastEnd:` in `test/features.tsx`; size apps
  `scroll-past-end` and `viestack-scroll-past-end`, measured against the fixed-focus apps (a size app's
  `// vs:` names any app), and only they may hold it (`SCROLL_PAST_END` in `scripts/size-check.mjs`).
  When the frame clips, the clip cuts the List
  only: `focusMask()` draws the mask above it, in a box `focus.ringWidth` larger than the clip box on
  every side, so the ring of an item at the clip's edge (the last row scrolled to the end) shows
  whole, the list's scroll and end stay as they are without a mask, and the ring never reaches more
  than its width past the clip box (over a title above it or a row below). A hand-built clipped list
  with a mask uses `focusMask()` with a `frame` too (the vertical list preview, LinkFim's "Coming
  soon"). Spec: "the focus mask's ring is drawn above the list's clip box" in `test/features.tsx`,
  through the probes' `clips(node)`.
  It is the adapter's `fixedFocus` extension (`@tv-ui/adapter-solidtv/fixed-focus`, which keeps
  @solidtv/solid's own scrolling off for the list and moves it through `listHooks`;
  `@tv-ui/adapter-viestack/fixed-focus`, through `hooks.focused`/`scrolled`/`laidOut`), each applying
  `reveal`; without it `fixedFocus` is ignored. When a list lays out (cards made, a page appended),
  each extension moves it only if the focused child no longer shows where it last reported: a page
  appended after the focus leaves the row and the focus in place (a jump would show cards the row
  window has not made yet), and the next key moves on. The headless test adapter has it built in. Specs:
  the `fixedFocus:` specs in `test/features.tsx` (rails, a vertical list of thumbnails with their text,
  a Card Grid: bounds and corners, still and sliding, held keys in every direction, Back, the wheel and
  a drag); size apps `fixed-focus`, `viestack-fixed-focus`,
  `focus-mask` and `block-rail-focus-mask` (`FIXED_FOCUS` in `scripts/size-check.mjs`).
- Room around the focused row is opt-in: a List's `scrollMargin` (a number for both ends, or
  `{ start, end }`; `ScrollMargin`, `scrollMarginOf` and `keepInMargin` in
  `packages/core/src/scroll-margin.ts`) keeps the focused child `end` pixels before the end of the
  list's view when the focus moves down or right (a peek of the next row) and `start` after its start
  when it moves up or left (room for a rail's title or a header over the page). It works on top of
  `scroll`: the list first rests as its `scroll` says (a key that moved the selection rests it there,
  other focus only when the child is hidden), then moves as little as it takes for the margins, the
  list's ends winning near them; a child longer than the room between the margins is held by its
  focused node. The view is the list's (`listView`/`geometry`: from where it rests to its clipping
  parent's end, else the stage's). Focus given at once (Back) lands between the margins on the first
  frame, and a list that lays out moves back to them unless the pointer scrolled it since. The
  `nearestVisible` focus counts only what shows between the margins (`zoneOf` / `zones.of` in
  `packages/adapter-solidtv/src/view.ts`, `k.zone` in `packages/adapter-viestack/src/kit.ts`, set by the
  extension), so the arrow after a pointer scroll lands clear of them and nothing moves. The wheel, a
  drag and a bar scroll as always; a click or a tap moves no list, as under the reveal (and a list that
  lays out after it is not put back between the margins).
  With `align: "center"` (core's `centerInMargin`; a first child that fits in the view, a billboard, is centred whole,
  so the rows inside it never scroll the page past its start) each key puts the focused row (the innermost child
  of a list along the same axis: a rail, a grid's row) at the view's middle instead, never before the
  list's start nor past where the margins rest its last child; a grid in it whose rows fit its box does
  not scroll itself (one in a clip box does, below), and a list around the focus that lays out puts every margin list around the focus
  back where the extension placed it (the reveal may have moved the page to show a whole grid).
  A list in the page that scrolls itself in a clip box shorter than its rows (4 of 10 shown, under a
  mask's `frame`) keeps doing so: `heldBy` (viestack `src/kit.ts`, solidtv `src/view.ts`) leaves a list's
  scrolling to the list around it only when the list's own box holds all its rows and no clip box between
  the two cuts them; a vertical list with no height is as tall as its rows, so its box alone says
  nothing. The page then aims at where the focused row shows once that list has scrolled, never at a row
  the clip hides: centred, it brings that place to the middle and stays still while the list scrolls (and
  moves on by a row where the list is at its end and the focus moves along the box); between margins it
  brings the whole box in once. Fixed focus places its list before the other extensions place the lists
  around it, whatever their order.
  With `fixedFocus` the margins are ignored. It is the adapter's `scrollMargin` extension
  (`@tv-ui/adapter-<name>/scroll-margin`, applying `reveal`): adapter-solidtv keeps @solidtv/solid's
  scrolling off for the list (`scroll="none"`, its mode kept apart) and moves it through `listHooks`
  and the focus; adapter-viestack moves it on from the core's offset in `hooks.focused` and
  `hooks.laidOut`. `NavLayout` and `TitleDetail` pass `scrollMargin` to their page list, `CardGrid`
  (it takes List props) to its rows. Specs `scrollMargin:` in `test/features.tsx`; size apps
  `scroll-margin` (vs `reveal`) and `viestack-scroll-margin` (vs `viestack-reveal`), and only they may hold
  it (`SCROLL_MARGIN` in `scripts/size-check.mjs`); the app-* starts do not turn it on (an app adds it).
- `scrollMargin` on a `VirtualList` is a further opt-in, the adapter's `virtualScrollMargin` extension
  (`@tv-ui/adapter-<name>/virtual-scroll-margin`, applying `scrollMargin`; shared part
  `virtualScrollMarginAdapter` in `packages/base/src/host/virtual-scroll-margin.tsx`). It wraps
  `adapter.VirtualList`: a list without the prop (read once) goes to the adapter's own, unchanged; one with
  it is the adapter's own `List` with one box per item, as long as the item, of which `useRowWindow` fills
  those near the view and the focus. So the resting places, the ends, the scroll range, `listState` and
  `restoreList` are a List's by construction: never give it margin or scroll math of its own. A list of few items (`small`: a page of at most `START` (12) rows, or
  `displaySize + bufferSize`, a row of three times its `displaySize` cards where the page keeps every row's contents: `keeps`) makes them all at once with no window at all (`MarginList`), and hands its contents
  to `windowOf` as they are when its items change past that. A place made with its content is that content's own box, one
  node more than in a List, until the content goes to another item; then, or from the start, a box not
  filled holds a 0x0 stand-in `Focusable` that takes focus given to it, makes the item and hands the focus
  on (past an item that takes none); a dropped item's lists keep their places (`keepLists`,
  `packages/base/src/host/keep-lists.ts`). An item never made is as long as the first one made;
  once two differ (`varied`), the farthest content is lent to each unmeasured item in turn at rest, so the wheel ends where
  List's does (not with `once`). What shows is made at once, always: only what is off the screen waits (`waiters`, the least `turn` first).
  The first frame makes what shows and, in a page, the rows after it up to `START`, each with the cards that show: a key held at once
  takes no work then, which it has no room for between a slow TV's frames. After it (`opened`) a page makes the rows next to those,
  `GIVES` (3) cards of a row at a time, up to `KEPT` (48) rows, which keep
  their contents, then up to `ALONG` (32) cards of every kept row, so a key held along one makes none either (at 40 rows it once ran at half
  a List's frames). The first frame's rows are `displaySize + bufferSize` when that is more than `START` (`firstRows`): the app's choice between a
  quick start and a key held from it. Lists make in slices (`next`): each in a task of its own after a drawn frame, never inside the frame (with the adapter's
  `frames`, which every app has, back-to-back frames full of work kept Chrome from handing over any key until all 40 rows were made, seconds on a slow TV), no
  other content begun after `WORK` ms (16; `FIRST`, 50, before any key), so no frame and no key waits long: never make several rows in one go.
  **A held key waits for the next row** (`onKey`, a window capture listener of each page's window): its repeats are swallowed until the row past those that
  show has its cards (`complete`: its content is its item's and no list in it waits for what shows), so a passed key makes nothing; meanwhile that row is
  made in the frames (`wanting`, the one work done inside a frame: a browser held a timer back 0.4 to 0.8 s while keys came), and after `WAIT` (2 s) the key
  goes on anyway. Before, each repeat had whole rows made, the repeats that came meanwhile asked for as many again, and a page of heavy cards drew
  nothing for 0.5 to 2 s at a time, or drew a row with another's cards once its contents were used again under the scroll. Held is told by the events'
  own `timeStamp`, never by when they are heard (presses that come together after a long frame are presses, all heard); presses under `RUN` (150 ms)
  apart count from the fifth on. It needs no `frames`. So on a slow machine a held key may end some rows before a List's.
  A new row's cards are taken to be as long as the least in the other rows (`sizes`), not `displaySize`'s share: with that, its first frame had empty places.
  **A key wins over it**: from a move of the focus in any of these lists, Right along a row too (`touch`, `busy`), until `PAUSE` after the last one
  (`moving`; `pressed` in the first moments of a page) only what the next key needs is made (`due`, a waiter's `now`), then until `REST` (1200 ms, `resting`) only what lies near (`soon`, `SOON`), so single
  presses keep their frames; and a row hears neither the
  page's scroll (`listen`) nor that the focus moves, unless something in it waits (`later`). Once every row is made (`whole`)
  a held key makes, gives and measures nothing,
  as in a List. Past those, what `children` made for an item that left the window (a `Content`) is given the
  item that comes in (`item()` and `index()` change) and moves to its box, never off the stage; a list in it
  gives its boxes and cards the new row's the same way (an item keeps its box, extra boxes wait `parked` in a
  disabled box, there as soon as the list is and filled in the same update that takes them out of the list: @solidtv/renderer frees a node off the stage; the content with the most cards is used again first (`Content.cards`), and a short row holds as many cards as any row needed, `widest`, or a longer row given its cards
  would show without its last ones) and goes back to where that row was. While a key is held the row after the next is
  given its item ahead (`ahead`), its cards `GIVES` a frame. A `children` that reads its item once, as it is made, cannot be given another:
  its items are made anew (`once`; `reuse` forces either). So **a kit component never reads a prop untracked at setup when it follows it later**: it reads it through a memo
  (`untrack(createMemo(() => props.src))`), or every card that holds it is made anew (`Image` did: 117 cards under a held key where there should be none; spec
  "a card made of the kit's pictures and texts is given the next item…"). One walk up from
  the focus, by the outermost list, tells the boxes around it (`holders`), and a row with all its cards (`still`) starts no timer and moves no window of its
  own: a key in one row once had 40 rows look, half again a List's script. Rows made but far from the view (`DRAWN`) are left out of the drawing where the adapter gives
  `leaveOut` (adapter-viestack: alpha 0, since its renderer walks every node it may draw each time the drawing order changes; `drawnNear`), back in as the
  scroll is sent to them, out again only at rest. The extended adapter's `parentNode` and `childNodes` skip the box around an item's content
  (`wraps`): with it or without it, by how the row was made, the focus memory's path to a card led nowhere and Back left the focus on the first row,
  off the screen. `pnpm held-keys` guards it. Specs
  `virtualScrollMargin:` in `test/virtual-margin.tsx` (run by `test/features.tsx` on both adapters), which
  give a List and a VirtualList the same key script and compare the focused node and each list's offset
  after every key (held keys, turns on the way, short and empty rows, rows of different heights, Back (also OK and Back six times from any row), a header that collapses, items
  that change, the pointer). Size apps `virtual-scroll-margin` (vs `scroll-margin`) and
  `viestack-virtual-scroll-margin`, the only ones that may hold it (`VIRTUAL_SCROLL_MARGIN`); no start
  turns it on.
- A spring for the remote's scrolls is opt-in: the adapter's `springScroll({ settle, all })`
  (`@tv-ui/adapter-<name>/spring-scroll`, applying `reveal`; docs `website/src/content/docs/en/spring-scroll.md`)
  runs the scroll a real (trusted) key's focus change gives a list on a critically damped spring instead
  of the 250 ms ease, which stays the default. The spring keeps its speed when the next key sends it on,
  so a held key glides on a slow TV instead of stopping and jumping per key. `settle` is the time a
  step takes to rest, in ms or `"soft"` (700) / `"firm"` (400), mapped to the spring by
  `springScrollOf` (`packages/core/src/spring-scroll.ts`, ω = 14000 / ms); a List's `springScroll`
  (`true`, ms, a preset, `false`) overrides it, and `all: false` leaves every list that does not ask on
  the ease. One key is one step; a frame moves the spring by at most 34 ms (`SPRING_SCROLL_MAX_STEP`,
  through the renderer animator's `maxStep` under adapter-viestack), or twice the recent frames'
  average when that is more, so a TV whose every frame is long keeps real time; a spring sent on by
  the next key keeps the time of its last frame (the renderer's animator) or its glide (adapter-solidtv),
  so a key each frame never runs it in slow motion. While a key is held the spring stiffens with the
  keys' pace (`paceSpringScroll`, `springScrollChase`: w = 2 * speed / maxLag), so the list trails the
  focus by at most `maxLag` (default `SPRING_SCROLL_MAX_LAG`, 400 px) and rests about half a second
  after the key is let go on a slow TV. One key counts once in that pace, to its last target: a reveal may
  first send the page to show a whole long grid and then to the focused row. It never passes its target (`overshoot: false`) and skips the
  reveal's catch-up; it applies `reveal` first on both adapters, so its hooks wrap the reveal's. The wheel, a drag, touch, a bar, a click, Back
  and `useFocus` scroll as before. A grid whose rows all fit its own box (a few rows of a `CardGrid`)
  inside a gliding page does not scroll itself; the page keeps the focused grid row between its margins
  (core's `keepInMargin`, from where the page was going when the key came), as little as it takes, as
  for rails: a row out of them is one row's step, so rail → grid → rail is one glide; a row in full view
  (a turn back, Left and Right) moves nothing, and no key moves the page against it. A list that scrolls itself
  in a clip box shorter than its rows (`heldBy`) is one row of the page instead. The size check lets
  the spring-scroll apps hold core's `scroll-margin.js` (`SCROLL_MARGIN_MATH`), never the adapter's. adapter-viestack takes the scroll
  over in `hooks.scroll` (called by `setOffset` before it tweens, on the core's animator) and gives the
  grid its room in `hooks.geometry`; adapter-solidtv runs the spring on its own frames from
  `listHooks.scrolling` (called by `trailAtMost`), listening for trusted keys on the window. Specs
  `springScroll:` in `test/features.tsx` (the probes' `longFrame(ms)` and `frameTime(ms)`, every frame
  that long: a slow TV; `gridPage` and `gridMoves`: each key's target in and around a grid, 1 s and
  300 ms apart; `clippedPage` and `clippedMoves`: a list in a clip box, the page's and the list's target
  per key, with and without the spring, centred and not; `longGrid`: a key held down a long `CardGrid`
  whose rows are made on the way and which grows meanwhile, no frame a jump) and
  `packages/adapter-solidtv/test/spring-scroll.test.ts`; size apps `spring-scroll` (vs `reveal`) and
  `viestack-spring-scroll` (vs `viestack-reveal`), and only they may hold it (`SPRING_SCROLL` in
  `scripts/size-check.mjs`); the app-* starts do not turn it on (an app adds it).
- Overscroll is opt-in and the pointer's alone: the adapter's `overscroll({ all, input, limit })`
  (`@tv-ui/adapter-<name>/overscroll`, applying `scroll`; docs `website/src/content/docs/en/overscroll.md`,
  with its previews `website/src/previews/app/overscroll.tsx`, which the site's stage gives `dragScroll`,
  `touch` and `overscroll()` for that page alone) lets a finger's or a mouse's drag, its fling and a
  trackpad pull a list past its start or end as a rubber band, showing empty room, and springs it back on
  release; a glide that runs into an end bounces and settles. Its math and per-list state are core's
  (`@tv-ui/core/overscroll`, `packages/core/src/overscroll/index.ts`: `overscrollResist`, `overscrollSpring`, `createOverscroll`,
  `overscrollPointer`), moving the list through the adapter's own `scrollTo` on its frames. Drag-scroll and
  the wheel know nothing of it and hold no hook (an app without it is byte for byte what it was): the
  extension follows the same presses and wheels itself, adapter-solidtv with window listeners registered
  before theirs, adapter-viestack with pointer layers just before theirs (18.9 and 29.9 for drags, 9.9 for
  the wheel), picking the list as they do (it wraps `scroll.drag` and `scroll.wheel` to know the bars'
  lists), and moves a list only past an end, where drag-scroll holds it still; a release past an end keeps
  drag-scroll's glide from running (adapter-viestack: `k.reduced` reads true for that release;
  adapter-solidtv: a wheel event of no delta, which stops a glide, after the release), and a glide that runs
  into an end is read from where the list shows each frame and bounces. The keys never take a list past an end and a key puts one back at once; only the
  dragged list bounces (a sideways pull at a rail's end leaves the page still); a trackpad gesture bounces
  its own list, and a new one at a list's end goes on to the list around it as before; a trackpad springs back `OVERSCROLL_WHEEL_IDLE` after its last event, or as soon as
  its events shrink one after another (the system's momentum after the fingers lift, or one that runs into the
  end: core's `overscrollWheel`, which both adapters feed each wheel event before their own), the rest of that
  momentum taken and moving nothing, so a list is never held stretched by it; a mouse's wheel always stops at the
  ends (the owner's rule): core's `wheelFingers` tells the two by an event's pixels against its legacy `wheelDelta` (three
  times the pixels on a Mac and in Firefox, the same in Chrome on Windows, for a trackpad; lines, notches of 120 beside other pixels,
  or Safari's lines in 65536ths for a mouse), a gesture pulls a list only after two events in a row surely a trackpad's, and one
  not told apart stops at the ends; never use `wheelKind` for it, which says how to scroll and takes a Mac's or a zoomed page's
  mouse for a trackpad; an event off the gesture's axis moves no other list. Unit tests `describe("overscroll wheel")`, specs "overscroll: a trackpad's momentum…" and
  "overscroll: a trackpad pulls a page…" (the probes' wheel takes `ms`, the time to run after it, and `legacy`, its
  `wheelDelta` for each pixel: 3 for a Mac's trackpad, none and it pulls nothing), `describe("wheel fingers")`. `all: false`
  limits it to lists with `overscroll` (`HostListProps.overscroll`); `overscroll={false}` opts a list out.
  One finger drives a drag at a time on both adapters, and a second never holds the page still (core's
  `createFingers`, `packages/core/src/scroll-bar/fingers.ts`): the newest finger down drives, one that rests gives
  way to one that moves past `TOUCH_SLOP`, and once the driving one moved that far the others wait until it lifts
  (a pinch never takes turns). When another takes over, the press of the one before ends as a cancel that presses
  nothing (a list past an end springs back) and the other's begins where it was; with more than one down none
  presses. adapter-solidtv reads it once per touch event for its three extensions (`touchTurn`, `src/fingers.ts`;
  the browser's `touches` says which are down). adapter-viestack's `touch` extension does it for every layer
  through the core's `hooks.input` (it sends the `up` and the `down` itself, `k.dispatch`); only layers with
  `multi`, the gestures' pinch, hear the other fingers, and a finger a gesture target holds (`k.holds`) drives
  nothing else. A finger the browser calls primary (`isPrimary`, the stage point's `primary`) came down on a bare
  screen, so it forgets every finger before it and ends its press: an app's own handler may keep a lift from the
  adapter (a pinch of its own in a capturing listener). Specs "overscroll: two fingers at once…", "drag-scroll: two
  fingers on a rail…", "touch: a second finger holds no scroll back…" and "touch: a finger whose lift the adapter
  never heard…" (the probes' `touchLost`);
  `input: "touch"` leaves a mouse and the wheel at the ends; an app adds it from its start's `add`, on a
  touch device only with `hasTouch()`; the app-* starts do not turn it on. Specs `overscroll:` in
  `test/features.tsx` (the probes' extensions `overscroll` and `overscrollTouch`); unit tests
  `packages/core/src/overscroll/overscroll.test.ts`; size apps `overscroll` (vs `drag-scroll`) and
  `viestack-overscroll` (vs `viestack-drag-scroll`), the only ones that may hold it (`OVERSCROLL`).
- A touch pad whose swipes are steps is `SwipePad` (base `@tv-ui/base/swipe-pad`, styled `@tv-ui/component/swipe-pad`; subpaths
  only, in no package index), a `Focusable` that takes its own press: `onStep(direction, repeat)`, `onPress` (a tap, OK),
  `onLongPress`, `onPoint` (the finger, for a mark under it). Its steps are core's `createSwipePad`
  (`@tv-ui/core/swipe-pad`, points in CSS pixels): the first after 24 pixels, one more each `step`; a rest at the end repeats,
  slowly, then faster, until the finger lifts; drift across the way does nothing, a clear turn takes the other. Never on a
  TV, and never the only way (arrow buttons stay). Spec `swipe pad:` in `test/features.tsx`; size app `swipe-pad`, the
  only one that may hold it (`SWIPE_PAD`). Docs: `base/swipe-pad.md` and `component/swipe-pad.md`, en and vi.
- A row swiped aside to show one action behind its end is `SwipeRow` (base `@tv-ui/base/swipe-row`, styled
  `@tv-ui/component/swipe-row`; subpaths only, in no package index; `width` and `height` are required). The row is a
  `Focusable` that takes its own press, as a carousel's track does: past `TOUCH_SLOP` CSS pixels (a mouse 10 stage
  pixels) and mostly sideways (`VERTICAL_BIAS`) it follows the pointer, else the move is the page's for good and no
  tap. Let go past `SWIPE_ROW_SHARE` (a third) of `actionWidth`, or on a flick (`SWIPE_ROW_FLICK`), it stays open,
  else it springs back (`swipeRowOffset`, `swipeRowOpens`, `packages/core/src/swipe-row`). One row is open at a time
  (a module's `current`); a press elsewhere, a scroll of a list around it (a row the keys opened leaves that one out,
  since the keys' own reveal scrolls), Back or the focus leaving closes it, and the press that closed it presses no
  row. Without a pointer: Right opens it with the focus on the action, Left and Back close it, Delete does it
  (`keys={false}` turns them off: give the action another place). Its handlers read plain mirrors of its signals
  (`isOpen`, `dragAt`), since two events may come before a flush. It needs no extension. An app deletes with an undo,
  never for good at once. Specs `swipe row:` in `test/features.tsx`; size app `swipe-row`, the only one that may hold
  it (`SWIPE_ROW`). Docs: `base/swipe-row.md` and `component/swipe-row.md`, en and vi.
- Pull to refresh is opt-in, touch first, and the pointer's alone: `PullToRefresh` (base
  `@tv-ui/base/pull-to-refresh`, styled `@tv-ui/component/pull-to-refresh`; subpaths only, in no package
  index) wraps a page or a vertical list. A finger (or a mouse, where `dragScroll` is on) that drags down
  while every vertical list under it is at its top pulls the content down under an indicator, with
  resistance (`pullShown`, core's `overscrollResist` at slope 1, at most `maxPull`); past `threshold` the
  label says release; let go there it calls `onRefresh` (a promise), holds the content at
  `indicatorHeight` with a spinner until the promise settles (or `refreshing` turns false), then springs
  back (`overscrollSpring`); short of it it springs back alone. A drag up or sideways, a page scrolled down,
  a press on a scroll bar and a horizontal rail inside never pull. The remote never pulls (a TV is inert);
  `control` hands an app `refresh()` to start it from a key. Labels (`labels`, defaults
  `PULL_TO_REFRESH_LABELS`) are read where they draw, so `t()` switches them in place; `indicator` draws
  its own from `PullToRefreshState`. Its state machine (`idle`, `pull`, `armed`, `refreshing`, `settle`)
  and the finger's resampling are core's (`@tv-ui/core/pull-to-refresh`: `createPullToRefresh`,
  `pullPointer`, unit tests beside it). The host contract gains `HostAdapter.pullTarget(node, target)`
  (`HostPullTarget`), set by the adapter's `pullToRefresh({ input })` extension
  (`@tv-ui/adapter-<name>/pull-to-refresh`): adapter-viestack adds pointer layers at 18.8 (press, release)
  and 29.8 (moves, before overscroll's and drag-scroll's), adapter-solidtv window listeners registered
  first (`pointerExtension(listen, true)`) that stop a pull's moves, cancel its click and are asked by
  `overscroll` first (`pullHooks.take` in `src/pull-hooks.ts`), so with both on the pull takes a page's top
  and overscroll keeps its end. `input: "touch"` leaves the mouse alone. The docs site's stage gives the
  pull-to-refresh previews `dragScroll`, `touch` and `pullToRefresh()`. Specs `pull to refresh:` in
  `test/features.tsx` (the probes' extensions `pullToRefresh` and `pullToRefreshTouch`; with overscroll in
  either order); size apps `pull-to-refresh` (vs `drag-scroll`) and `viestack-pull-to-refresh` (vs
  `viestack-drag-scroll`), the only ones that may hold it (`PULL_TO_REFRESH`; they may hold core's
  overscroll math, `OVERSCROLL_MATH`). Docs: `base/pull-to-refresh.md` and
  `component/pull-to-refresh.md`, en and vi.
- Press and drag scrolling is opt-in: the adapter's `dragScroll` extension after `scroll`
  (`@tv-ui/adapter-solidtv/drag-scroll`), which `@tv-ui/app` turns on. It drags every list whose
  items reach past where it shows, with a bar or without one (a row of chips or tabs, a rail, a
  column): the innermost list under the press along the drag's axis, a list whose bar has `drag`
  (`scrollBar({ drag: true })`) first. A press that moves more than 6 pixels is a drag that presses
  nothing and moves no focus; its moves and the glide after it go through the bar's wheel handler
  (a list with no bar: through `scroll.scrollTo`, counting the offset it asked for, `ownArea` in each
  adapter's `drag-scroll.ts`), so drag, wheel and keys share one offset. A virtual list drags only
  with a bar. The
  glide (`inertia`, `packages/core/src/scroll-bar/drag.ts`) slows down exponentially, then its speed
  falls evenly to 0 and it rests on a whole pixel: each frame moves a little less than the one before,
  with no frame that stands still or jumps (the spec in `test/features.tsx` checks every frame on both
  adapters). Under `@tv-ui/adapter-viestack` the renderer draws a moving list's translate layer to a
  fraction of a pixel and puts it on whole pixels once it holds still, so a slow scroll does not move
  in 1, 0, 1, 0 pixel steps. A
  finger's press becomes a drag past 10 CSS pixels (`TOUCH_SLOP`, whatever the stage's scale) and
  glides with a phone's time constant (`TOUCH_INERTIA_TIME`). Its axis is told then, once, by core's `dragLock`
  (`packages/core/src/swipe.ts`), which drag-scroll and overscroll both ask, so they never choose apart: sideways
  only when the finger moved over `VERTICAL_BIAS` (1.5) times as far sideways as up or down, since a thumb swipes up
  in an arc whose first pixels go sideways; a mouse goes the way it moved most. Where nothing scrolls along that
  axis (a sideways start on a row's title) the press is never dropped: it waits, and takes the other axis past the
  slop along it. Once told, the axis stays for the whole press: the other never scrolls. A block that takes a swipe
  of its own (`heroSlides`) counts its slop in CSS pixels too (`TOUCH_SLOP` times the event's `scale`), with the same
  bias, and lets the page have a swipe that goes on up or down before it is far enough to turn the slide. Specs
  "drag-scroll: a finger's swipe up that starts in an arc…", "…slop is counted in CSS pixels…" (the probes'
  `cssScale`) and "hero slides: a finger's vertical drag…". A phone's touches, and a desktop browser's
  mouse moves, come off the frames' beat (two in one frame, none in the next), so a dragged list, a finger's
  or the mouse's, moves once a frame (`drag.follow`, on the adapter's `frames`) to where the pointer was a
  sample's interval back (core's `resample`, `RESAMPLE_DELAY` at most), and the glide makes up that lag
  (`inertia`'s `behind`); a snap eases from where the pointer let go. Moved at each event instead, the list
  stood still in every other frame, and under `@tv-ui/adapter-viestack` the renderer put that still frame on
  whole pixels, so the list shook back and forth while it was dragged (the owner's report: Home dragged with
  the mouse shook, the wheel did not). Each sample is timed by
  when the browser made its event (core's `eventTime`: the event's own `timeStamp`, on
  `performance.now`'s clock, where a frame's time is read; adapter-viestack hands it on as the
  `StagePoint`'s `time`), never by when its handler ran, and keeps how late the page got it (`late`): a
  phone holds a finger's touches while a long frame runs (a big picture's upload) and hands them over
  together after it, and a browser that hands its moves over just before a frame hands each over late
  when it is behind; `resample` then reads that much further back (`RESAMPLE_LATE`, four frames, at most,
  on top of the interval), so each frame still lies between two samples (read at most `RESAMPLE_DELAY` back
  in all, it fell past the newest in every other frame). Both adapters add a sample with core's
  `trackSample`, which keeps the most any sample of the drag was late, less `LATE_EASE` (a tenth) of the
  time since: that delay rises at once and comes down slowly, so each frame reads a later time than the
  one before (one that dropped at once and rose again would read back in time for a frame, and the list
  would stand still, then jump) and a drag a hitch slowed is back to its own delay within about a second.
  The fling's speed (`releaseVelocity`) reads the same times, over the last 100 ms, from every sample since the
  press came down: a press keeps its samples before its axis is told (`keepSample`, `samplesAlong`; overscroll gets
  the same through `start`), and where a finger lifted is a move of its own (`onUp` in adapter-viestack's
  `adapter.ts`, the `touchend` in solidtv's), so a quick flick a phone hands over as one move, or only with its lift,
  glides on as one of many moves does (it had no speed before: the owner's iPhone stuck). A finger that sent nothing
  for a while stood still: a move after it counts as at most `RESAMPLE_DELAY` ms long. Its lift still flings nothing
  after a rest, and a cancel (a browser that takes the finger mid-swipe) glides on from the last move, its own place
  ignored (WebKit may send 0, 0). A glide and overscroll's spring start at the last frame that moved the list
  (`glideStart`), never "16 ms ago", so their first step is one frame long at 60 and at 120 Hz. Specs "drag-scroll: a
  finger's flick that comes as one move…" and "…a window that turns shorter while a finger drags…" (a phone's bars). Specs "drag-scroll: a
  finger's touches that come off the frames' beat…", "…that reach the page late, together after a long
  frame…", "…touches that each reach the page more than a frame after they were made…" and "a mouse's
  moves that come off the frames' beat…"; the harnesses mock `performance.now` to their frame clock and stamp every pointer and touch
  event with it (`timeStamp`; the probes' `time` gives an earlier one). `@tv-ui/app` turns it on on the
  desktop and on every touch screen (`defaultScrollBar` in `packages/app/src/scroll-bars.ts`).
  A list whose own box holds all its rows, in another along its axis with no clip box between (a card's rows in a page), is the outer's
  to scroll for the pointer, whatever its `scroll`: what cuts it is the page's end (`carried` in each adapter's `src/scroll.ts`; before, a
  swipe that began on it moved it in place of the page; spec "drag-scroll: a swipe that begins on a list the page's end cuts…").
  Nothing of one gesture is left for the next (the owner's iPhone: Home stuck once swipes over a rail, the billboard and
  the page followed each other). Every press, whoever takes it (a control's own swipe, a second finger), stops the glide
  that runs, and a new glide stops the one before: a glide left with no handle went on pushing the page under every later
  swipe. Only a press on the gliding list is `caught` (it presses nothing); a tap elsewhere still presses. A finger never
  drags a scroll bar's thumb where `dragScroll` is on (`k.fingerDrags`): a swipe beside the screen's edge scrolls the
  list; the mouse does. A press, and `restoreList`, end the 2 s in which a freshly given focus is revealed again as rows
  come (`settle`), so the page stays under the finger and where Back put it. A block that hands on the focus a press gave
  it does so with `focus(node, { scroll: false })` (`heroSlides`: a finger on a banner scrolled part-way sent the page to
  its top). `gestures` lets go of a finger whose lift
  the page never heard once a new one comes. Specs "drag-scroll: every press stops a glide…", "…a finger's swipe that
  starts on a scroll bar…", "…a tap on a row while a rail elsewhere glides on…", "reveal: a page put back where it
  was…" and "gestures: a finger whose lift the page never heard…".
- To see what a phone does with a gesture, adapter-viestack has `gestureDebug({ events, note })`
  (`@tv-ui/adapter-viestack/gesture-debug`): given first in `extensions`, it writes the live state over the page (the
  fingers, the layer that took the press and its moves, the axis, the glide, the lists that move and what moves them,
  the last events, late frames) in a `<pre>` that takes no press. A debugging tool of this adapter alone (it reads its
  pointer layers): import it on demand, never in a page's own bundle. Test in `test/touch-cancel.test.tsx`.
- Touch is opt-in: the adapter's `touch` extension after `scroll` and `dragScroll`
  (`@tv-ui/adapter-solidtv/touch`). It drops the mouse events a browser sends after a tap (all
  but the click, which presses), so a touch never sets `$hover` or a cursor (`pointer`, `grab`; a
  finger's drag holds no `grabbing` either), and sets `touch-action: none` on the
  canvas (no page pan, pinch or double-tap zoom; `@tv-ui/app`'s preset sets it on `html` and `body` too, for the
  strip a phone's bars leave below the canvas). adapter-viestack also prevents the canvas's `touchmove`, so a
  phone's browser never takes a swipe for its own and cancels the pointer mid-way. A finger that moves past `TOUCH_SLOP` is a swipe and
  presses nothing, whether or not a list scrolled under it (a list that fits presses nothing either:
  adapter-viestack's `touch` cancels the click from a pointer layer at order 0, adapter-solidtv's keeps
  the browser's click with `preventDefault` on the `touchend`). A tap that lands on nothing pressable
  presses the focusable nearest it within `TOUCH_REACH` (12 CSS pixels,
  `packages/core/src/touch-reach.ts`: `boxDistance`, `nearestWithin`), in the layer it lands in: the
  overlays topmost first, down to the first whose box holds the point (a modal's scrim, which holds
  no control, ends it there; a docked panel's controls may reach past its overlay's box), else the
  app; each box cut by its clipping parents. A disabled control counts as a place: a tap on one, or
  nearer one than any enabled control, presses nothing. All of it is in the `touch` extension, so a
  plain app carries none of it: adapter-viestack finds the node as the finger goes down (before a press
  outside closes a layer) and wraps `k.hooks.click` at the first press, once every extension has set
  its own (a tap's click that presses nothing then presses that node, while it still takes presses);
  the overlay's `layerAt` asks `k.reach`, so a tap beside a docked panel's control is no press
  outside, and the pointer target asks `k.near`, so a tap in a dialog's title region beside its ×
  is the ×'s. adapter-solidtv, on a tap's `touchend` that lands on nothing pressable, asks the overlay's
  `pressHooks.click` at the tap's point, prevents the browser's click and sends a click at the
  control's middle. Spec "touch: a tap on a disabled button…".
  Specs `touch:` in `test/features.tsx`. `startSolidTV` adds it on anything with a touch screen
  (`hasTouch` in `packages/app/src/stage.ts`: `navigator.maxTouchPoints` or `any-pointer: coarse`,
  never the user agent or the window's size), so a phone, a tablet and a laptop with a mouse and a
  touch screen all get it; the mouse keeps working beside it. A phone or a
  tablet (`isTouch` in `packages/core/src/device.ts`: a coarse main pointer, or touch points with nothing that
  hovers or a screen under 600 CSS pixels on its short side, since Android calls a touch screen that takes a
  stylus a fine pointer) gets bars that show while they scroll (`show: "scroll"`), a
  laptop the desktop's.

### Theme tokens

- `ThemeTokens` (`packages/core/src/tokens.ts`) are semantic: `colors.primary`, `colors.surface`,
  `colors.ring`, `colors.focus`, `radius.sm`, `spacing.md`, `typography.md`, `focus.scale`,
  `focus.ringWidth`, `focus.ring`, `focus.ringOffset`, `focus.buttons`, `focus.hover`, `focus.pressTint`, `focus.pressAlpha`, `motion.duration`, `motion.easing`, `borderWidth`. A component reads meanings; it never adds a token field of its
  own. Optional tokens (`success`, `warning`, `info`, `overlay`, `caret`, `scrollBar`, `colors.pressed`, `colors.linkHover`, `focus.pressTint`, `focus.pressAlpha`) need a fallback
  in the component (see `toneColors`; the focus tokens through `packages/core/src/focus-look.ts`).
- A frame's border (a field, a menu, a popover, a dialog, a sheet, a tooltip's key chip, a color
  picker's panel, hex input, preview and swatches, so a swatch the panel's color still shows, every
  outline variant) is `borderWidth(theme)` wide (`frameBorder(theme)`, `packages/core/src/focus-look.ts`):
  the optional `borderWidth` token, else 2. Never write a border width literal for a frame. A
  focused field (Input, Select, Number Input, OTP Input) draws `fieldFocus(theme)` /
  `fieldFocusWidth(theme)`: the focus ring without a `borderWidth`, else its own border recolored
  `colors.ring` at that width, so a hairline theme (the desktop themes set 1) never thickens a
  border or draws a second one on focus or hover.
- The optional `fieldHeight` token gives every one-line field (Input, Number Input, Select) a frame at least that tall, its text
  centered (`fieldPadding(theme, lineHeight)`, core's `focus-look.ts`); a multi-line Input has the same room above its first line and below its last. The kit's themes
  leave it out. An app sets it once in its theme (as tall as the buttons beside its
  fields: `controlHeight`), never a height per screen. The optional `fieldInset` is the same for the room at both sides of an Input's text (one-line and
  multi-line; without it `spacing.sm`, `lg` `spacing.md`); a Number Input's buttons keep their place. Test "the theme's fieldHeight…" in `packages/component/src/input/Input.test.tsx`.
- An input method's word in progress (an Android keyboard, Vietnamese typing) is drawn in an Input also when its `value`
  is controlled (`composed` in `packages/base/src/input/createTextField.ts`); the value changes, and `onValueChange`
  hears it, once the word is committed, which leaving the field and Enter (before `onSubmit`) do too (`openTextInput`'s `close`, flushed, so a
  Send button pressed over a word still being built reads all of it; a field that goes away writes nothing). A real keyboard's key pressed
  meanwhile commits the word first (`TextInputHandle.commit`), then edits. So an app may
  rewrite the value (to capitals): letters show as they are typed and only what is committed is rewritten. The one-line entry has `enterkeyhint="done"`:
  without it Android's keyboard breaks a line in it and sends no Enter.
- A Number Input's `onEditingChange` tells when typing begins and, after the kept value's `onValueChange`, when it has ended:
  an app that applies a number at once waits for the end. Spec "a NumberInput's onEditingChange…" in `test/conformance.tsx`.
- A Number Input centers its number between its buttons through the Input's `textAlign: "center"`
  (a one-line text only, and only while it fits): the Input shifts its text, caret, selection, handles
  and `origin` together and takes the shift off pointer points, so `indexAt` stays exact.
- An Input's and a Number Input's caret reads the optional `caret` token: `blink`, `width` (3) and
  `color` (`colors.ring`); the desktop themes set a 1-pixel caret in `colors.foreground`. The base
  Input centers it on the boundary between two characters (`x - floor(width / 2)`); its place comes
  from the adapter's `measureText`, the renderer's own, in the same font as the line's `Text`.
- A shape the kit draws round (a pill, a knob, a track, a thumb, a dot, a badge) takes its radius
  through `roundRadius(theme, r)` (core, `packages/core/src/round.ts`; base reads the provided theme
  with `useRound()`), never as a bare literal: it is never rounder than `radius.full`, so an app
  whose theme sets every radius to 0 (Reel Studio) gets square shapes everywhere and keeps no round
  default of the kit. Spec "a theme with square corners (radius.full 0) draws the drag pill and
  every round shape square" in `test/features.tsx`.
- Text has a weight: `TextProps.fontWeight` (`FontWeight`, core's `400 | 500 | 600 | 700`), and `TextFont.fontWeight`
  for `useMeasureText`. A weight draws in its face only once the app loaded it and told the adapters with
  `addFontFace(family, weight)` (`packages/base/src/host/font-face.ts`; the starts do it for `weights`); else in
  the nearest lighter loaded face, else regular (`fontFace`), never a family the renderer has not loaded
  (@solidtv/renderer draws nothing for one) and never a bold the browser makes up. adapter-solidtv gives the text
  the face's family name (`faceFamily`: `"Geist600"`, `faceOf` in `src/text.ts`, also in its measure and
  truncate); adapter-viestack gives the renderer's Canvas2D text the weight (`weightOf`, regular as `"normal"`, so
  its text caches keep their keys; @js-stack/renderer keys its layouts and line textures by the CSS font, weight
  included, and needs no change). Roles take theirs from the optional `typography.weight` (`FontWeightTokens`:
  `title`, `heading`): the overlay panels' titles (Dialog, Sheet, AlertDialog), Empty's, a title page's, a hero's
  stand-in title, ProfilePicker's, PlayerControls' and the states' titles are `title`; ContentRail's, RankRail's,
  CardGrid's, SearchPanel's results and Alert's titles are `heading` (block's `textOf(theme, size, color, role)`).
  The kit's themes set both to 600; an app without the 600 face draws them regular. A text measured to wrap or fit
  (`wrapText`, `fit`) passes the same weight to `measure`. Conformance spec "a Text's fontWeight draws in its
  loaded face…" (the probes' `face()`); docs `base/host.md#font-weights`, `component/theme.md#font-weights`.
- Colors are `#rrggbbaa` strings; transparent is `"#00000000"`.
- A gradient is a box's `colorEnd` (with `gradient`: `"vertical"` by default, or `"horizontal"`; a prop of
  the box, not of its style sheet), from `color` to `colorEnd` on the box's one quad: adapter-solidtv
  hands the renderer its corner colors (`colorTop`/`colorBottom`, `colorLeft`/`colorRight`, `color`
  left out so a new color never flattens it), adapter-viestack the renderer's own `colorEnd` and
  `gradient`. Never stack bands of a color to fake one: each band is a node an old TV draws. A fade into
  a background starts from `withAlpha(background, 0)`, never `"#00000000"`, so the colors between stay
  the background's. The probes read it with `gradient()`.
- Every loading placeholder takes the skeleton color, `skeletonColor(theme)` (`colors.secondary`,
  `packages/core/src/skeleton.ts`, re-exported by `@tv-ui/component`): a Skeleton, the loading
  state's rows, the box behind an Image and a card's artwork while its picture loads, fails or is
  missing. A picture never shows white while it loads: an image box draws nothing until its image is
  in, on every adapter (conformance spec "an image box paints nothing until its image is in", read
  through every probe's `fill(node)`). Per picture: an Image's `color`, an `Artwork`'s `color`, the
  `artworkColor` of a `Card`, `ContentRail` or `CardGrid`. A shimmer while it loads is opt-in:
  `artworkShimmer()` from `@tv-ui/block/card/shimmer` in `artworkLoading` (an `Artwork`'s `loading`),
  measured by `scripts/size/block-card-shimmer.tsx`; the default is a still fill that costs nothing
  per frame. A block prop must not take a name @solidtv/solid's node props already use
  (`placeholderColor`, `loading`): under `@tv-ui/adapter-solidtv` they merge into `FocusableProps`.
- A component that starts a picture over when its address changes (`Image`'s status, `HeroLogo`'s
  size) watches the address through a memo (`createMemo(() => props.src)`), never `() => props.src`
  in an effect: a Solid 2 effect runs again whenever what it reads runs again, even to the same value
  (a row kept by its id and handed a new item with the same picture), and an adapter tells a source's
  load once, so a picture started over on the same address waits for good (all but transparent under
  `fadeIn`). Specs "the same source read again…" in `packages/base/src/image/Image.test.tsx` and
  "the same logo handed again…" in `packages/block/src/hero/hero.test.tsx`.
- A page's first view while its data is on its way is `@tv-ui/block/skeleton` (opt-in, no other block
  imports it): `RailSkeleton`, `GridSkeleton`, `HeroSkeleton`, `TitleDetailSkeleton` (with `TitleDetail`'s narrow layout on a phone held upright: the backdrop across the page's top fading into it, the poster beside the title, the rest across the page; `detailNarrow`, `detailHeroHeight` in `shared/layout.ts`), `SearchSkeleton`
  and their parts, still fills in the skeleton color. A block and its skeleton read the same layout
  functions (`packages/block/src/shared/layout.ts`): a change to where a block puts its parts goes
  there, never in the block alone. Spec "a block's skeleton has its cards, keys and buttons exactly
  where the block puts them" in `test/features.tsx`, on every adapter; size app `block-skeleton`.
  `railHeight` and `gridHeight` size the empty place of a row not made yet; `CardPlace` is one card's
  place that takes the focus, with the card's ring, so a held arrow goes on through rows not made yet.
- The fills go one step apart, in this order: `background`, `surface`, `muted`, `secondary`. A
  component that puts one fill on another (a badge on a track, an active item next to a focused
  one) picks two different steps. Every text color reads at 4.5:1 or more on the fills it sits on,
  in both themes, the tone fallbacks included. `packages/component/src/theme/Theme.test.tsx` checks
  both rules.
- Styled components read the theme with `useTheme()` from `packages/component/src/theme` (dark
  by default). Base components take a look through props and read tokens only for defaults.
- A theme may change while the app runs: `liveTheme(() => theme)` (opt-in,
  `@tv-ui/base/theme/live`, styled re-export `@tv-ui/component/theme/live`; a Proxy whose every read,
  at every depth, reads the current theme, so `theme.colors` is live too) given once to the
  `ThemeProvider` (or `AppFrame`'s `theme`) recolors every node in place: nothing is made again, the
  focus, the scroll and an open dialog stay. So a component reads a color token where it draws it (a
  prop, a style sheet, a getter, a memo), never copies one into a `const` at setup
  (`const muted = () => theme.colors.mutedForeground`, `textOf(theme, size, () => color)`), never
  spreads a call that reads tokens into a component that has children (`<BaseList {...merge({ gap:
  theme.spacing.md }, props)} />` makes its children again when the theme changes, and an `Image`
  its picture: make the merge once, with getters), and never reads a token in an expression that
  makes a node holding state (a focusable, a list, a picture). A leaf a helper draws in a color (a
  `Text`, an icon) may be made again, as on a focus change, in the same frame; pass the helper
  `() => c.foreground` where it is cheap (Select, Pagination). A sheet built once (a Card's `frame`)
  is a memo of the theme: a static theme reads plain objects and never runs it again. The new colors land
  in one frame, also where a color has a transition: `liveTheme` turns `themeSwitch.on`
  (`packages/base/src/host/theme-switch.ts`) on while the switch reaches the nodes, and both adapters then set a
  color at once (a slide keeps its motion). A fill that comes and goes with a transition is clear in its own color
  (`withAlpha(c.primary, 0)`), never `"#00000000"`, which fades through grey. Specs:
  `packages/block/src/live-theme.test.tsx` (most of the kit: a switch draws what a fresh mount in the
  new theme draws, no focusable, list, overlay or picture made again, the focus kept) and "a live
  theme switches in place…" in `test/conformance.tsx`, on every adapter (with a picture already in,
  which loads nothing again); size app `theme-live` (vs `plain-component`), the only one that may
  hold it (`LIVE_THEME` in `scripts/size-check.mjs`).
- The language switches in place too (owner rule 14): `createI18n` (`@tv-ui/app/i18n`, opt-in,
  `packages/app/src/i18n.ts`) keeps the language in a signal and `t()` reads it, so a string given
  to a component where it draws changes with it; a component never copies a label into a `const`
  at setup. Spec "a language and theme switch change text and colors in place…" in
  `test/conformance.tsx`, on every adapter (a scrolled list keeps its place and focus and makes no
  row again, an open dialog keeps the text being typed); unit tests `packages/app/src/i18n.test.ts`;
  `packages/block/src/live-language.test.tsx` (most of the kit in two languages: a switch draws what a
  fresh mount in the new language draws, no focusable, list or picture made again, the focus kept).
  So a list of items the app gives (tabs, radios, a side nav, settings rows, steps, an alert's or an
  empty state's actions) keys its rows by the item's value or id, or by place, never by the object:
  an app's new item objects with labels in another language keep their rows and the focus (Tabs,
  RadioGroup, SideNav, SettingsList by value or id; Stepper, Alert and Empty actions by place);
  size app `app-i18n` (vs `app-frame`), the only one that may hold it (`APP_I18N`). Docs:
  `website/src/content/docs/en/languages.md`.
- State looks go in one style sheet: base values plus `$focus`, `$pressed`, `$disabled`
  overrides. Give a base value for every key a state sets, so leaving the state restores it.
  A sheet may also follow a state of the component's own (`tabStyle(s)`: a selected tab's fill,
  a Pagination page, a Sidebar item): every adapter draws the new sheet. @solidtv/solid takes a
  node's `style` once ("Style already set"), so adapter-solidtv's Box, Focusable and List give the
  node its first sheet and write each later one with `restyle` (`src/translate.ts`): the keys that
  changed, never one the box sets as a prop, and the active states applied again over the new base
  (conformance specs "a style sheet that changes is drawn…" and "the styled Tabs' fill follows…").
  Adapter JSX spreads props made once (`const native = toNodeProps(rest)`), never a call in the
  spread (`{...toNodeProps(rest)}`), which runs again on every prop change.
  Disabled is `alpha: 0.4`. The focused look, plus `scale: theme.focus.scale`, is one of two:
  - **The focus ring is outer by default.** Pictures (a `Card`'s artwork, a profile's avatar through
    `tileStyle`, a `FocusMask` through `maskRing`) draw `border: imageRing(theme)` (base value
    `noImageRing(theme)`): `focus.ringWidth` in `colors.ring`, offset `-IMAGE_RING_OVERLAP` (1 pixel
    over the picture's edge) whatever `focus.ringOffset` is, so it hugs the image. At offset 0 the two
    smoothed edges let the page through: a dark hairline in a light picture's corners, and all along it as
    a page glides. `pnpm rings` (`scripts/ring-check.mjs`, in CI after the build) reads the pixels on both
    renderers in headless Chrome (conformance spec "a focused card's ring hugs
    its picture"; the test adapter forwards a `forwardStates` parent's states to its children, as the
    renderers do). Every other focusable that is not button-like draws `border: focusRing(theme)` (base value
    `noRing(theme)`), from `packages/core/src/focus-look.ts`: `focus.ringWidth` in `colors.ring`,
    outside the box `focus.ringOffset` (3) from its edge, corners following its radius, like a CSS
    outline. It covers no content and moves nothing. `focus.ring: "inner"` draws it inside instead.
    Never build the ring border by hand. In the host contract it is a `Border` with an `offset`
    (`packages/base/src/host/types.ts`), drawn by every adapter (adapter-solidtv: the shader's
    `align` 1 and `gap`, `toBorder` in `src/translate.ts`; adapter-viestack: a ring node,
    `KitNode.setBorder` in `src/adapter.ts`; conformance specs in `test/conformance.tsx`). A row or
    grid that clips leaves `ringReach(theme)` (7) of room around its items (`CardGrid`); content that
    must clip goes in a box beside the one that draws the ring (a card's artwork, a carousel slide).
  - **Button-like controls change their fill** (Button, Tabs, Pagination, Keyboard keys, Tag, Sidebar
    and menu items, Switch rows, the blocks' nav items, rows and keys: `rowStyle` with `useRowFocus`
    in `packages/block/src/shared/style.ts`): `$focus` sets `color: focusFill(theme).fill` and their
    text turns `focusFill(theme).ink` (`colors.focus`, `colors.focusForeground`) while they hold the
    focus and `useFocusVisible()` is `true`. `focusFills(theme, props.focusStyle)` picks: a
    `focusStyle?: "fill" | "ring"` prop, else the theme's `focus.buttons` (`"fill"` by default);
    `"ring"` draws the outer ring instead. A focus look that cannot go in the style
  sheet (drawn from a focus signal: a border on a frame, a text color, a `focused` handed to a render
  prop) is drawn only while `useFocusVisible()` is `true`, so it hides with the ring under the pointer.
- Focused items never scale (owner rule 3); button-like controls change their fill and content
  tiles take an outer ring (owner rule 12). `focus.scale` is 1 in `darkTheme` and `lightTheme`, so
  the ring (and a fill or brightness change) shows focus and nothing around the control moves. The
  style sheet still reads `theme.focus.scale` (a base default has none), so the token keeps working,
  but no component, block, preview or app in this repo sets it above 1 or writes a focus scale
  literal. Animate with `transition` using `motion.duration` and `motion.easing`.

### Accessibility

- Every focusable has a `label`. Two-state controls announce their state with `stateLabel`
  (`packages/core/src/a11y.ts`): `"Drama, selected"`, `"Autoplay, on"`.
- Announce changes that are not focus changes with `useAnnounce()`.
- Respect reduced motion (`useReducedMotion`, `packages/base/src/motion/index.ts`).

### Live pixels, live resize and the desktop extension

- `LiveTexture` (base and component, `packages/base/src/live-texture`) draws the page's own pixels, a
  canvas, an `OffscreenCanvas`, an `ImageBitmap`, a video or a loaded image, through the optional
  `HostAdapter.LiveTexture`. An app makes a `LiveSource` with `createLiveSource(pixels)` and calls
  `update()` after it draws; a video is followed by itself (`live`). Rules both adapters keep
  (`src/live-texture.ts(x)`, specs in `test/live.tsx`): one texture per source however many boxes show
  it, one upload per frame however many updates, written into the same texture while the size holds,
  nothing uploaded without an update, freed when the last box goes. The kit never closes an app's
  bitmap. App code never imports a renderer for it. The Vite preset turns `"#rrggbbaa"` literals into
  numbers: a theme color goes through `numberToColor` (`packages/core/src/color.ts`) before a 2D context
  takes it.
- `liveViewport` resizes the stage for real (`setViewport(width, height, { ratio, pixelRatio })`):
  the canvas, the drawing buffer, the renderer's size and ratio, then every list settles as if laid out
  again. adapter-viestack calls `@js-stack/renderer/resize`; @solidtv/renderer compiles the stage's size
  into its shaders, so adapter-solidtv builds each program once more with the size as a uniform
  (`src/live-viewport.ts`) and later resizes only set it. Check a change by comparing a resized page
  with a fresh load at that size, pixel by pixel, on both adapters.
- `desktop` (`@tv-ui/adapter-<name>/desktop`, after `focusScope`, which it applies when missing) holds
  what an editor-like app asks for and a TV never does: `setCursor`, the hidden text input kept at the
  caret (`TextInputSession.rect`), and `FocusScope`'s `global`, `ignoreWhileEditing` and
  `onHoverWithin`. The logic is `desktopAdapter` in `packages/base/src/host/desktop.ts`; each adapter
  gives it a `DesktopPlatform`. Put the next desktop-only host feature there, not in an adapter's core.
- After `setViewport` gives the stage another pixel ratio, what is drawn for one is drawn again:
  adapter-solidtv frees and loads its SVG textures again (`redrawSvgs`), adapter-viestack calls
  `k.hooks.ratio`, which the `image` extension chains to draw its SVG bitmaps again (only those whose
  ratio changed; a plain app holds none of it). Text is measured and drawn at the new ratio by each
  renderer. Spec "an SVG is drawn again when the stage takes another pixel ratio" in
  `packages/adapter-viestack/test/adapter.test.tsx`.
- `ignoreTarget` is a function everywhere; `externalTarget(selector | test)` makes one, with the `keys`
  a focus manager listens to. Size apps `live-texture`, `live-viewport`, `desktop` and their `viestack-`
  twins; only they (and `app-viewport`) may hold that code (`LIVE_TEXTURE`, `LIVE_VIEWPORT`, `DESKTOP`).
- `Backdrop` (base and component, `packages/base/src/backdrop`) is a box drawn as a blurred, tinted copy
  of what is drawn behind it (a frosted panel), through the optional `HostAdapter.Backdrop` the
  `backdrop` extension adds; without it, or where the GPU cannot draw into a texture or the first blurs
  are too slow, it draws its `color` and calls `onActive(false, fallback)` (`"unsupported"`, `"slow"`,
  `"subpixel"`). The theme's `backdrop` tokens (`blur`, `tint`, `scrim`) give the component its look.
  adapter-viestack hands the node a `createBackdrop` texture of `@js-stack/renderer/backdrop`;
  adapter-solidtv wraps @solidtv/renderer's GL backend `draw`: the ops before the box, a copy of the
  canvas under it, halved, a Gaussian each way and the tint into the box's own texture, the rest of the
  ops; it gives back the renderer's GL state (its cache of bindings, the vertex array, attribute 0 on in
  the default one). Both blur again only when what is drawn before the box (or its place) changes, and
  call `onActive` after the effects, so an app may write its state there. Specs in `test/live.tsx`
  (the stand-in GL counts copies, passes (only with attribute 0 on) and framebuffer draws). Leave it out
  of a TV build. Size apps `backdrop` and `viestack-backdrop`; only they may hold that code (`BACKDROP`,
  `BACKDROP_EXTENSION`).

### Links

- `Link` (base `packages/base/src/link/Link.tsx`, styled `packages/component/src/link/Link.tsx`, also
  the subpath `@tv-ui/base/link`) is a focusable with an `href`: OK, a click or a tap calls `onPress`
  (`true` keeps it from opening), then opens the link through `useOpenLink`: a path of the app's own
  through the nearest `LinkProvider`'s `navigate` (`@tv-ui/app`'s `nav.Frame` sets it to `push`), else
  its `open`, else the adapter's `links`, else `location.assign`. Ctrl/Cmd+OK opens a tab and Shift+OK
  a window where `links.windows`. It is announced with ", link". The pure helpers (`resolveHref`,
  `isExternalHref`, `clickOpen`, `openFeatures`, `linkCommands`, `LINK_LONG_PRESS`) are
  `packages/core/src/link.ts`.
- A text link lines up with the text around it: the styled Link's box is its text's, with no padding
  (its text and line at `x` 0), so its first letter sits on the same edge as the paragraph above. Its
  hover fill, a finger's press and its focus ring are drawn on a box behind the text `linkBleed(theme)`
  (`spacing.xs`) wider on each side (`x` negative), which takes the link's states through
  `forwardStates` (its sheet gets the theme's hover look through base `withHoverLook`, present only once
  `usePointer` ran, and the adapter's `pressLook`); the link's own box shows none (`$hover: {}`, `$active: {}`, no border). The ring is
  `focusRing` around that box, so it reaches `linkReach(theme)` past the text (bleed, `ringOffset`,
  `ringWidth`): a parent that clips and starts at the text leaves that room. Links side by side take a gap of
  at least `2 * linkBleed`. Any other inline text action follows the same shape: flush box, outward look,
  never padding that shifts the text. Spec "link: a styled Link's text lines up…" in `test/features.tsx`.
- The host contract has `FocusableProps.href` (read only by the `links` extension) and the optional
  `HostAdapter.links` (`HostLinks`: `open(url, "self" | "tab" | "window")`, `windows`, `canShare`,
  `share`, `hovered()`), built by `domLinks` in `packages/base/src/host/dom.ts`. A card that is a link
  passes `href` through (`Card` spreads Focusable props), at no cost.
- The adapter's `links` extension (`@tv-ui/adapter-<name>/links`; `createLinks({ windows: false })` on
  a TV) opens a link in a new tab on a middle click (its `mousedown` default prevented, no autoscroll)
  and Ctrl/Cmd+click, in a new window on Shift+click, through `window.open(url, "_blank", "noopener")`
  (`"noopener,popup"` for a window) in the event's own handler, and presses nothing then; it takes OK
  held on a link with a menu (`holdLinkKey`: press on keyup before 500 ms, the menu after, repeats
  swallowed), tells the link under the pointer, and applies `rightClick` once (told by the adapter's
  `onRightClick`). Without `windows` the modifier clicks press as a plain click.
- The link's menu is drawn by the kit, never the browser: `linkMenu()` from `@tv-ui/base/link/menu`
  (styled `@tv-ui/component/link/menu`, the styled Menu), on `createMenuTrigger().context` (right
  click, Menu key, Shift+F10, a finger held) and `Menu`: Open link, Open in new tab, Open in new window
  (only with `links.windows`), Copy link address, Copy link text (only with a clipboard), Share… (only
  with `links.canShare()`), then the app's `items` after a separator. The link chip is `LinkStatus`
  from `@tv-ui/base/link/status` (styled `@tv-ui/component/link/status`), reading `links.hovered()`.
- Specs `links:` in `test/features.tsx` (both adapters; the probes' `click`, `contextMenu`, `hold`);
  size apps `link`, `links`, `link-menu`, `link-status`, `viestack-links` (`LINKS`, `LINK_MENU`,
  `LINK_STATUS` in `scripts/size-check.mjs`). Docs: `base/link.md` and `component/link.md`, en and vi.

### Context menu

- `ContextMenu` (base `packages/base/src/context-menu`, styled `packages/component/src/context-menu`; subpaths
  `@tv-ui/base/context-menu` and `@tv-ui/component/context-menu` only, in no package index) is the app's own menu on a right
  click anywhere, in place of the browser's: one per app, beside its screens. `items(target)` gives the entries for what was
  pressed (`x`, `y`, `node`, `href`); an empty list leaves the browser's menu. It is `Menu` at the pointer (`offset` 0), read
  where it draws, so a language or theme switch changes it in place.
- The right click comes from the host's optional `onRightClick(listener)`, which each adapter's `rightClick` extension adds:
  the focusable under the pointer has it first (`onContextMenu` returning `true`: an Input's menu, a link's), then the
  listeners get a `HostRightClick` (`retry()` asks again once a menu that covered the place has closed); one that returns
  `true` keeps the browser's menu away. It moves no focus, and a Mac's Ctrl+click presses nothing. On the test adapter
  `host.rightClick(x, y, node?)`.
- While it is open a clear `Overlay` lies over the stage under it, so the click that closes it presses nothing; the wheel (past
  `WHEEL_SLOP`), a resize, Back, Escape and a click outside close it, a right click elsewhere moves it there. The focus goes back
  where it was before the first one, with `{ scroll: false }`. `Menu`'s `control` hands over its `bounds()` and `close()`; in any
  menu opened while the focus look is hidden, the first Up or Down only shows the focus.
- A card's address is `CardItem.href` (rails, grids, the rank rail), an `href` prop on the card wins; a menu item's is
  `NavItem.href` (every nav block), `href` on `NavIconButton` and `NavRailButton`.
- An entry's `icon` (`MenuItemBase`, so every Menu's) is a vector icon (`IconData`), a glyph or a `(color) => Element`. A vector
  one is drawn at the text's size in the item's text color (focused, `destructive`), dims with a disabled item, and keeps its
  node as the focus moves. Any icon, checkbox or radio in a panel gives every item of it the same leading column.
- Specs `context menu:` in `test/features.tsx` (both adapters), unit tests beside both components. Size app `page-context-menu`
  (vs `menu`, `PAGE_CONTEXT_MENU`: the only app that may hold it). Docs: `base/context-menu.md` and `component/context-menu.md`,
  en and vi.

### Highlight

- `Highlight` (base `packages/base/src/highlight/Highlight.tsx`, styled `packages/component/src/highlight/Highlight.tsx`, pure geometry/SVG helpers in `packages/core/src/highlight-mark.ts`) annotates plain text (measured with `useMeasureText`, wrapped at `width` when set) or custom elements (measured from `onLayout`, resolved once via `children()`) in seven styles: `"highlight"` (marker fill behind text), `"circle"`, `"box"`, `"bracket"` (`brackets?: "left" | "right" | "both"`), `"crossed-off"`, `"strike-through"` and `"underline"`.
- Default padding is symmetric vertically so a `Highlight` placed inside a centered row stays aligned with plain `Text` beside it. `"circle"` and `"crossed-off"` draw crisp DPR-aware SVGs through `HostImage` when `useHasImages()` is true (falling back to a rounded outline or horizontal bar without it); the other five draw with plain `Box` nodes on every adapter.
- Draw-in animation (`animated`, `duration`, `delay`, `easing`) runs on the shared one-shot loop clock (`createLoop(..., { once: true })`) using clipped reveals of static nodes/SVGs (zero per-frame SVG regeneration), unsubscribes as soon as progress reaches 1, and skips the clock immediately when `animated={false}`, `active={false}`, or `useReducedMotion()` is true. Styled `Highlight` reads `theme.colors`, `theme.typography`, `theme.radius`, `theme.borderWidth`, and `theme.motion`.
- Size app `scripts/size/highlight.tsx`; `highlight` and `highlight-mark` are in `FEATURE` in `scripts/size-check.mjs` so plain apps ship none of it. Docs: `base/highlight.md` and `component/highlight.md`, en and vi.

### Marquee

- Text cut with an ellipsis that a viewer needs in full (a card's title) scrolls sideways while its
  item is focused or hovered: `Marquee` (base and component, `packages/base/src/marquee/Marquee.tsx`)
  with `createMarqueeTrigger(props)` (active while the focusable holds the focus with its focus look
  showing, `useFocusVisible`, or while the pointer hovers it through `onHover`, the adapter's
  `hover` extension; it chains the focusable's own `onFocusChange` and `onHover`). Text that fits
  never moves and runs no clock (`fontWeight` draws and measures it in a heavier face). The timing is plain math in `packages/core/src/marquee.ts`
  (`marqueeOffset`): rest for `delay` (1000 ms), move at `speed` px/s (60), rest for `pause`
  (1500 ms), and start over; `loop: "gap"` (the default: a copy follows `gap` px, 64, behind, so a
  pass ends with the text back at its start, no jump) or `"reset"` (stops when the end shows, then
  shows the start at once). It moves one box, `smooth` and as wide as the line and its copy it carries,
  inside a box that clips only while it moves, on the adapter's frame clock (`createElapsed` in
  `packages/base/src/motion/index.ts`); no text is laid out, written or drawn again per frame. When it stops being
  active it is back at its start with the ellipsis; under reduced motion it never moves. At rest its
  line is a `Text` with `width` and `maxLines={1}`, so the `truncate` extension cuts it tight before
  the ellipsis; the moving line and its copy have no width and hold the whole text (spec "truncate: a
  marquee at rest is cut tight…" in `test/features.tsx`).
- A box takes its children's new size in the same frame, however deep they are: @js-stack/renderer's frame makes 4 passes of a
  layout, each one box further out, and forgets the rest, so `KitNode.markLayout` (`packages/adapter-viestack/src/kit.ts`) lays the
  tree out to the outermost box in a microtask once an update is in. A list's content (`ListContent`) asks
  for it as a box does. A `width` or `height` that goes back to `undefined` gives the
  box or the list its children's size again, on both adapters. Specs "a box a dozen boxes around a part of a … that goes…" and "a column and
  a list whose height goes back to none…" in `test/live.tsx`.
- What moves a little on every frame must be drawn on every frame, where it is. Four rules, each with a
  spec in `test/live.tsx` ("motion on every frame") on both real renderers:
  - A box moved per frame with text in it is `smooth` (`BoxProps.smooth`, read once): under
    adapter-viestack a translate layer, because @js-stack/renderer puts text on whole canvas pixels, so a
    slow line stepped 1, 1, 0 (or 1, 2) pixels wherever the canvas is not 1 pixel per stage pixel. Its
    layers are exact on the axis that moves and on whole pixels on the one that does not, and on both
    at rest. Never move a `Text` itself per frame, and set `smooth` only while the box moves (63 layers).
    adapter-solidtv draws everything at its exact place and ignores it.
  - An adapter's `frames` calls back inside the renderer's frame, before it draws, and flushes, so what
    the callback set is in that frame. A frame later is the same at a steady rate, but when a frame is
    dropped the picture that stays longer shows the old place and the next one jumps (adapter-viestack: the
    renderer's ticker; adapter-solidtv: its `frameTick`, asked for on each animation frame).
  - An endless move at a constant speed takes its time from `createElapsed`, whose `createSteadyClock`
    (`packages/core/src/steady-clock.ts`) steps 20 ms a frame once the frames' times show a 50 Hz screen
    under a browser that counts 60 (16.7 ms four times, then 33.3, three rounds): placed by those times it
    would step 1, 1, 1, 1, 2. A frame told late or a lost picture does not stop it: it goes on by 20 ms and
    makes the rest up at 0.8 ms a frame at most, never by a jump. One clock per adapter: a screen known
    for 1.5 s is taken up at the next pass's first long frame. At any other cadence it is the frame's own time. Never average frame times
    for every screen: a frame dropped at 60 Hz is then drawn in the wrong place.
  - Where the adapter has no `frames`, the kit's loops go through `animationFrames`
    (`packages/base/src/host/dom.ts`, never a timer): it flushes what the callback set before it
    asks for the next frame. @solidtv/renderer sleeps when nothing changes and asks for its frame at the
    next write; with ours asked for first it drew two writes in one frame and slept through the next, so
    every loop ran at half the frames.
- Card titles take it as a feature: `titleMarquee()` from `@tv-ui/block/card/marquee` in the
  `titleMarquee` prop of `Card`, `ContentRail`, `CardGrid`, `SearchPanel`, `EpisodeList` (and `ContinueWatchingRail`, through the
  rail). `Card` reads it once and spreads its handlers on its focusable. Specs: the `marquee:` specs
  in `test/conformance.tsx` (no move when the text fits, the delay on focus, hover, back on blur, the
  clip), on every adapter; size apps `marquee` and `block-card-marquee` (`MARQUEE_CODE` in
  `scripts/size-check.mjs`).

### Hero

- `HeroBanner` (`packages/block/src/hero/HeroBanner.tsx`) draws a featured title: backdrop (`image`, or
  `backdrop`, an element: a muted trailer), scrims, `header` (drawn over the banner's top after the picture, under
  a scrim of its own: the screen's menu bar, handed by `NavLayout`'s `first(bar)`, so a billboard's picture runs up
  under the menu; Up from the content goes to it; its box is as tall as the header and the content's box starts
  under it, drawn up by as much, and with slides the swipe surface wraps both, so a click or a tap reaches the
  header's controls on both adapters (a pointer only looks inside a box that holds its point under adapter-solidtv,
  and takes the later sibling first under both), while the header's focus does not pause the slides: spec "hero
  slides: a click or a tap on the header's controls…"), `eyebrow`, then its slots in a column resting on
  the banner's bottom inset: `rank`, `logo` (in place of the title), `meta`, `chips`, `description`
  (`descriptionLines`, 3 by default), the actions' row (`actions`, and `aside` at its end: the row then
  spans the banner and is one horizontal `List`, so Right from the last action goes to what the aside
  holds; on a narrow stage, `isNarrow`, the aside follows the actions a `spacing.lg` gap after them). The parts are elements from opt-in subpaths, never strings the banner draws itself, so a plain
  banner carries none of their code (the slots and the slides' hooks cost the hero block about 200 B
  gzip): `@tv-ui/block/hero/parts` (`HeroRank`: a badge in the accent and a line; `HeroLogo`: the title's
  art fitted in its box on its bottom left corner, shown once its size is known, the title again without
  images or `src`; a picture not in after `HERO_LOGO_WAIT` (800 ms), failed or of no size leaves the title in
  its box, on its bottom edge, so a TV that never loads a logo never shows an empty place (spec "hero logo: …"
  in `test/features.tsx`); the same address handed again (its data asked for again: a pull to refresh, a language switch)
  keeps the logo shown and waits for nothing, since the picture's node loads nothing again: the effects read `src` through a
  memo, Solid 2 effects having no equality of their own (conformance spec "a hero's logo handed again…"); an SVG known by its address; a `width` given is the width its stand-in title wraps at, and `keepBox` keeps that stand-in in the box also with no `src` or no images (a `TitleDetail`'s `logo`, spec pair "title logo" in "a block's skeleton has its cards…"); `HeroChip`/`HeroChips`: facts in soft pills
  (`colors.secondary` at `HERO_CHIP_FILL`, 60%, no frame unless `color` highlights one; `roundRadius`, so
  square in a square theme; `heroChipPadding` in `shared/layout.ts`, which the skeleton reads too) with a
  kit icon or a picture; `HeroAside`: controls and the age rating past a divider) and
  `@tv-ui/block/hero/button` (`HeroButton`: text with a kit icon, or a round icon with a `label`; the
  theme's focus fill, no scale; as tall as `actionsHeight` in `shared/layout.ts`, which a title page's row
  and the skeletons read too: 36 CSS pixels on a phone held upright, core's `controlHeight`, its icon
  `spacing.sm` from its text, `actionsGap`).
- The scrims are gradient quads, never stacks of bands: the text's scrim (`colors.background` at 58%, a
  solid box then one horizontal gradient out to alpha 0), the header's (55% to 0 downward) and the bottom
  fade (`bottomFade`, 0.3 of the height by default, `HERO_BOTTOM_FADE`; `0` turns it off), from the
  background at alpha 0 to the background on the bottom edge, so the row below meets no edge. Each reads
  the theme in its getter, so a live theme recolors it in place. Four nodes where there were 36. Spec "a
  hero's backdrop fades into the background at its bottom…" in `test/conformance.tsx`.
- The `image` covers the banner with its shape kept on every adapter: `HeroPicture` (`packages/block/src/hero/picture.tsx`)
  draws a box of the picture's own shape (`coverRect`, from the `loaded` event's natural size: viestack's
  `dimensions.width`, solidtv's `dimensions.w`, the test adapter's `width`) inside a box that clips, placed by
  `imagePosition` (`HERO_IMAGE_POSITION`, `{ x: 1, y: 0 }`: the top right kept), never the renderer's own fit (
  @js-stack/renderer's box picture stretches, its cover only centres). Until its size is known it is taken as its
  `shape`: 16:9 (`HERO_IMAGE_SHAPE`), or a poster's 2:3 while `heroPortrait()` draws a `portraitImage` (`HeroPortraitParts.shape`,
  `HeroSlidesContext.shape`), so @js-stack/renderer, which decodes a picture at its box's size, decodes it once (a phone
  once decoded a poster at a still's size, showed one frame cut wrong, then decoded it again: spec "a narrow banner's poster
  is laid out at a poster's shape from its first frame…" in `packages/block/src/hero/hero.test.tsx`). With `slides` the
  first picture fades in under a veil of the backdrop's fill that fades out over the crossfade's time and goes (none
  under reduced motion, nor for a picture in within `HERO_VEIL_GRACE`, 100 ms: one already decoded, a screen made again
  on Back, lands as it was; spec "slides: the first picture fades in…"), and `onImageShown(src)` tells the app each picture
  drawn, so it can hold its other pictures until the first is in. A `HeroLogo` whose title already stood in (no `src` yet)
  keeps it in its box until the picture is in, with no empty frame between them. Conformance specs "a hero's backdrop keeps its
  shape…" and "a hero's header lies over the banner's top…". `imageFit="width"` (LinkFim's billboard) draws the
  picture whole instead: as wide as the banner, as tall as its shape (`reach` in `HeroBanner.tsx`: at least the
  banner's height, 16:9 until `onSize` reports the picture's own), below the banner's box behind the next row, which
  the page draws later and so over it (and which takes its clicks). The banner's box stays `height` (layout, scroll
  and focus unchanged); the surface fill, the text's scrims and the bottom fade (`bottomFade` of the picture's
  height, on its bottom edge) reach down with it: the same nodes, larger. With slides the banner hands the reach to
  the feature (`HeroSlidesContext.backdropHeight`, `onBackdropSize`). Spec "a hero with imageFit="width"…" in
  `test/conformance.tsx`.
- A phone held upright is the opt-in feature `portrait={heroPortrait()}` (`packages/block/src/hero/portrait/index.tsx`,
  `HeroPortraitFeature`): on a narrow banner (`isNarrow` of the banner's own `width`) the backdrop is
  `portraitImage` (a poster), else `image`; the banner and the slides read it through `HeroSlidesContext.image`
  and `position`, so a poster crossfades between slides as a still does. The app gives the banner a portrait
  height, `heroPortraitHeight(width, stageHeight)` (same subpath: 2:3 at the width, at most
  `HERO_PORTRAIT_SHARE`, 82%, of the stage's height read where it draws, so the next row's title peeks above the
  fold and a phone's bars coming and going change it in place). A narrow banner at least as tall as it is wide
  (`tall`) swaps the text's two scrims for the feature's two: clear over the top quarter, a vertical gradient
  from the background at alpha 0 to 90% by 60% of the height, then solid to the backdrop's bottom, under the
  bottom fade; the picture keeps its top middle unless `imagePosition` is set. A TV, a desktop and a tablet draw
  as before. The wiring costs the plain hero block about 70 B gzip; size app `block-hero-portrait`
  (`BLOCK_OPT_IN`). Spec "a narrow hero draws its portrait picture…" in `test/conformance.tsx`; unit tests in
  `hero.test.tsx`.
- A trailer in the picture's place is the feature `video={heroVideo({ shown, layer, fade, control })}`
  (`packages/block/src/hero/video/index.tsx`, `@tv-ui/block/hero/video`): the banner hands it its backdrop (the
  picture, or the slides' pictures) to wrap (`HeroVideoParts.wrap`), and while `shown()` the picture fades to
  alpha 0 over `fade` (twice `motion.duration`, at once under reduced motion) and back when it turns false, the
  scrims, text and buttons staying over it. What plays is the app's: a `layer` drawn in the picture's place while
  shown (a `LiveTexture` of a `<video>`, every adapter), or a player that cannot be a texture (an `<iframe>`, a TV's
  video plane) in a fixed DOM box at `z-index: -1` behind a see-through stage (`startVieStack({ seeThrough })`,
  `AppFrame`'s `seeThrough`, the theme's background on `html`), placed at `control`'s `place()` (the picture's
  box, `host.bounds`) and stopped once `control.offset()` (the scroll of every list around the banner, from
  `listState`) is not 0, since it does not move with the page. When it starts, mutes and stops is the app's.
  `HeroMuteButton` (same subpath) is its round mute button: a `secondary` `HeroButton` with `volume2`, `volumeX`
  while `muted`, for the aside. `compact` (`true` or `{ scale, delay, scrim }`) folds the text while the video
  shows, all of it in the video module: `heroVideo()` returns a `HeroVideo`, the feature with `text(parts)`, which
  the app calls once with the banner's text (`HeroVideoText`; changing values as functions) and spreads on the
  banner (`HeroVideoTextProps`): the eyebrow and the rank go in the banner's `rank` slot (`FoldedRank`), the title or
  its logo in `logo` (`FoldedTitle`), the facts, chips and description in `chips` (`FoldedFacts`), each a getter made
  once when the banner reads it, after the banner ran the feature (which makes the fold state, `compactOf`, under
  the banner's owner). The parts fold to no height (`Fold`, clipped, alpha 0), the title scales to
  `HERO_COMPACT_SCALE` from its bottom left (its box the scaled height less the gap the folded facts leave, its
  content moved by half of what it loses, x/y/scale on one ease), and `wrap` keeps `HERO_COMPACT_SCRIM` of the
  scrims (the banner hands `wrap` the picture and the scrims, `[picture, scrims]`); it unfolds while the focus has
  moved onto the actions (the banner's column, the box around the title's, and within the text's width where the
  adapter has `bounds`; never for the focus resting there when the video starts), the pointer is over the text
  column (the feature sets `HeroSlidesContext.hover`, which the slides' swipe surface calls) or the app reports one
  of its controls (`control.hover`), and folds again `HERO_COMPACT_DELAY` after; at once under reduced motion.
  Without `compact` `text()` gives the props back as they are. The plain hero pays only the hooks (one context
  object for portrait, video and slides; the backdrop handed as a pair): `block-hero` is held to the baseline, its
  minified size at most `HERO_MIN_NOISE` (16) bytes past it (`scripts/size-check.mjs`); size app `block-hero-video`
  (`BLOCK_OPT_IN`, which may hold `hero/button`). Unit
  tests in `hero.test.tsx`; spec "hero video compact: …" in `test/features.tsx` (both adapters); docs
  `block/hero.md#herovideo`.
- Slides are the feature `slides={heroSlides()}` (`packages/block/src/hero/slides/index.tsx`), with the
  banner's `thumbnails` (or `count`), `index` / `defaultIndex` / `onIndexChange` and `interval`; the app
  draws the other props for the slide shown. It adds the dots (the current one a pill in `accent`,
  default `colors.ring`; `heroDotSize`, `spacing.xs` tall, at the banner's left inset), the thumbnails (a `List` under the
  actions' row, in one vertical `List` with it: on a TV, a desktop and a tablet one line as wide as the row, the dots at
  its left and the thumbnails at its right end (`heroThumbsWidth`), resting on the banner's bottom inset; on a phone held
  upright (`isNarrow` of the banner's width) the thumbnails from the left inset and the dots on a line of their own under
  them; the skeleton reads the same (`HeroSkeleton`'s `thumbnails`); spec "hero slides: on a TV, a desktop or a tablet the
  thumbnails rest at the right end…" in `test/features.tsx`; Down from the actions, Up back; OK or a click turns to a slide; one ring each: the focused one the picture's
  ring, the current one an `imageRing` in the accent while not focused, never both; `$hover` dims it to
  `alpha` 0.88, or a thin ring under `focus.hover: hoverOutline`), the backdrop's crossfade (at most two pictures, keyed by id: the next one loads under the shown
  one, whole, since a renderer asks for no picture of a box at alpha 0 (@js-stack/renderer leaves such a box
  out of its draw order); at its `loaded` the shown one's clip box goes to `alpha` 0 on a `transition` set
  when it was made (`crossfade`, default `2 * motion.duration` on `motion.easing`), and a timer that long drops it;
  a slide picked during a fade waits for it, one picked while the next loads replaces it; the first picture and
  reduced motion show at once; spec "hero slides crossfade their backdrop…" in `test/conformance.tsx`, unit test in
  `hero.test.tsx`), swipes (a Focusable around the content takes the press: a move past 12 px mostly
  sideways and 64 px long turns; mostly up or down is let go for the page; a tap turns nothing; the
  focus a press gives it goes back to the last focus inside, as viestack focuses what a press lands on)
  and the timer, paused while the focus is inside (`activeNode` and `parentNode`, the `focusScope`
  extension's) or a press is held. Specs: "hero slides: …" and the skeleton pair `slides` in
  `test/features.tsx`, unit tests in `packages/block/src/hero/hero.test.tsx`; `HeroSkeleton` takes
  `rank`, `logo`, `chips` and `thumbnails` to match (layout in `shared/layout.ts`: `heroLogoSize`,
  `heroBadgeText`, `heroChipHeight`, `heroThumbSize`). Size apps `block-hero-slides`,
  `block-hero-parts` and `block-hero-button` (`BLOCK_OPT_IN`; the last two may hold icon code,
  `ICON_CODE_ANY`). Docs: `block/hero.md`, en and vi, with the `billboard` preview.

### Rank rail

- `RankRail` (`@tv-ui/block/rank-rail`, `packages/block/src/rank-rail`) is a `ContentRail` through its `renderItem`: posters
  in order, each beside a large number (its place in `items`, from 1) in `colors.mutedForeground` or `numberColor`, fading
  to 30 % at its foot, which stands on the poster's bottom edge with its right side behind the poster. The number is a
  picture: an SVG of Geist ExtraBold's digits (`digits.ts`, outlines, OFL: an app loads its font in one weight, and no
  adapter strokes or fades a text), white and tinted as an Icon is, so a theme switch recolors it. adapter-viestack
  keeps each inline SVG it loaded, so the rail's numbers are there in the frame its skeleton goes. Its box is the ink's
  own, so the 1 starts right on the row's left edge, flush with the title and the other rails' first cards. 2 to 9 have
  the same room (`SHOWN`), so a focus mask holds still there; the 1, about half as wide, and the 10 have their own, which
  the mask slides over. Without the adapter's `image` extension it is a `Text` of the theme's font, as tall and in the
  same place (the poster's box has a `zIndex`, or @solidtv/renderer, which draws its texts after its boxes, puts the text
  over it). `useRankLayout(cardWidth)` gives those places; the rail, `RankRailSkeleton` (the numbers drawn, the posters'
  places filled) and an app's own `CardPlace` all read it, never a second copy.
- `numberOutline` (a `Color`; none by default) outlines the numbers: a second white SVG over the digits, tinted the
  same way (`outlineSvg`: the digits' edges stroked at twice `numberOutlineWidth`, default 1.4 % of the numbers' height,
  3 stage pixels on a 240 poster, and cut to their ink with a `clipPath`), so the line lies inside the digits, no number
  grows or moves, the ring and a focus mask stay on the poster, and a theme switch recolors it in place. It fades to
  60 % at the foot, less than the digits. `RankRailSkeleton` takes both too. No adapter strokes a text: the `Text`
  fallback (no `image` extension) draws no outline. Spec "numberOutline draws a line inside…" in `rank-rail.test.tsx`.
  Each digit in `digits.ts` is one silhouette, no contour crossing itself (the font's joins in 3, 5, 6, 8 and 9 doubled back
  in a short spur, which the outline drew as a seam inside the digit; spec "each digit is one silhouette…"): keep it so
  when a digit's outline changes.
- The number and the poster are one focusable, so a press on either opens the title; the ring, the hover look and a
  finger's shade are the poster's alone. The rail wraps the `focusMask` it is given: the list reports the whole item's
  place, and the mask gets the poster's, its right end. A box in the page's color lies behind the poster, so the hover
  look (the picture faded) never shows the number through it.
- An item is read by its place, not from the object `renderItem` got once per id, so a list that comes back in another
  language shows its new titles and posters in the same cards, the focus kept.
- Specs: `rank rail:` in `test/features.tsx`, `packages/block/src/rank-rail/rank-rail.test.tsx`; size app `block-rank-rail`.
  Docs: `block/rank-rail.md`, en and vi.

### Picture Viewer

- `PictureViewer` (`packages/block/src/picture-viewer/PictureViewer.tsx`, subpath `@tv-ui/block/picture-viewer`)
  shows `pictures` (`{ src, width, height, zoomSrc?, label? }`) one at a time, fitted in the stage less the side
  inset and the hint's line. Left and Right turn with a slide (`TURN_TIME`, at once under reduced motion); every
  other key goes on (a `Layer`'s `onBack` closes it). The keys go to a `Focusable` of no size; the pictures are in
  a box made a gesture target. Only the shown picture and the ones beside it are made, kept by index (the next one
  becomes the shown one without being made again), the neighbours drawn just off the stage
  (`pictureSpacing`: inside @js-stack/renderer's 540-pixel preload margin, so a turn never shows an empty box).
  A picture is a box in the skeleton color with a `HostImage`; zoomed past 1.05 the shown one loads its
  `zoomSrc` once, over the smaller one. A zoom is the box's `scale` (about its middle; its radius divided by
  it), never a new `width`/`height`: @js-stack/renderer decodes a picture at its box's size, so a new size each
  frame was a new picture each frame, drawn as the skeleton until it came (a phone's pinch went grey); scaled,
  it keeps drawing the one it has and swaps in one at the drawn size only once the zoom rests and it is whole.
  Spec "a zoom is a scale…" in `picture-viewer.test.tsx`. Never animate a picture's box size; scale it. Zoomed past its file's size (a `src` with no `zoomSrc`, or a `zoomSrc` still smaller than the drawn size), @js-stack/renderer stretches the largest copy it has over the box (stack PR #54, its spec "drawn bigger than its file…"); @solidtv/renderer draws a scaled box's texture through its transform.
- The fingers and the mouse come through the adapter's opt-in `gestures` extension
  (`HostAdapter.gestureTarget(node, target)`, `HostGestureTarget` and `HostGesturePointer` in
  `packages/base/src/host/types.ts`; each adapter's `src/gestures.ts`): every pointer that presses the box where
  no focusable is (a focusable over the point, the close button, keeps its press; one around the target does
  not), a second finger going to the target that holds the first, with an `id` per finger, and the wheel over it
  (`onWheel`, a trackpad's pinch with `ctrl`). adapter-solidtv listens on the window before the pointer
  (touches by `identifier`, `preventDefault` on a held finger's `touchmove` and on Safari's `gesturestart`);
  adapter-viestack adds a pointer layer at order 10 (stage points carry the browser's `pointerId`, `StagePoint.id`),
  sets `touch-action: none` on the canvas while the pointer is on, and stops a Ctrl+wheel's page zoom over a target
  from a window listener. Without the extension the viewer answers its keys only.
- The viewer reads the pointers, a finger's once a frame (core's `resample`, as `dragScroll`; the mouse's at each
  move): one pointer pans the zoomed picture until its edge (`panRange`) and the rest moves the row (`dx`), a
  rubber band past the first and the last; two pinch (`pinchZoom`, a rubber band past 1 to `maxZoom`). Let go:
  `swipeTurn` (a third of the width, or a flick of 0.4 px/ms; none after a 50 ms rest) turns, else it springs
  back; a zoom past its limits settles; a zoomed fling glides (`inertia`). Two taps within 300 ms and 48 px zoom
  to 2.5× at the point or back. Ctrl and the wheel (a trackpad's pinch) zoom about the pointer at each event;
  a plain wheel pans a zoomed picture and, at rest, goes on (to the keys it stands for). With `wheelZoom` (a
  desktop's mouse: an app passes it where a fine pointer leads, never on a TV or a touch screen) a plain wheel
  zooms about the pointer too, eased over `WHEEL_ZOOM_TIME` (160 ms, the next notch going on from where the last
  was going), `WHEEL_ZOOM_PIXELS` (400) of wheel an e-fold, from 1 to `maxZoom`; it never turns a picture (a turn or
  a drag under way keeps going, a sideways wheel does nothing) and takes every wheel over the viewer. Specs "with
  wheelZoom…" in `picture-viewer.test.tsx` and "gestures: with wheelZoom…" in `test/features.tsx`. The hint and the close button (a round button with the focus fill) follow the
  input last used (`defaultInput`, else `"keys"` while the focus look shows). A finger's or the mouse's hint, after the counter, is wrapped at the stage's width less its insets (core's `wrapText` with the adapter's `measureText`), each line a centred `Text`, and the pictures' room leaves out every line, a picture at rest following when the count changes (spec "a hint longer than the stage is wide…" in `picture-viewer.test.tsx`); the keys' hint, with its icons, is one row. The arithmetic is core's
  `zoom-pan.ts` (unit tests beside it); the block's tests drive a stand-in gesture target on the test adapter
  (`picture-viewer.test.tsx`); specs `gestures:` in `test/features.tsx` run it on both adapters. Size apps
  `block-picture-viewer` (the only app that may hold the block and core's `zoom-pan.js`, `PICTURE_VIEWER`; it may also hold core's `truncate.js`, its hint's `wrapText`),
  `gestures` and `viestack-gestures` (the only ones that may hold the extension, `GESTURES`). Docs:
  `block/picture-viewer.md`, en and vi, with its preview.

### Ad slot

- `AdSlot` (base `packages/base/src/ad-slot`, styled `packages/component/src/ad-slot`; subpaths `@tv-ui/base/ad-slot` and
  `@tv-ui/component/ad-slot` only, in no package index) puts a web display ad at a place in the layout. The slot is a
  box of its size (`width`, `height`, `aspect`, or `sizes` by stage width: `adSlotSize`), so rows flow around it and
  the remote passes it by (`focusable` makes it a stop, `label` "Advertisement", `onPress`). The ad is a real DOM
  element: a fixed frame in `document.body` (`data-tv-ui-ignore`, `data-tv-ui-ad`, `pageZIndex` 10) as large as the
  part of the box that shows, `overflow: hidden`, with the provider's element inside it as large as the whole box.
  Its place comes from the host's optional `pagePlace(node, callback)` (`HostPagePlace`: `box` and `clip` in CSS
  pixels from the window's top left, `null` while hidden, off the stage, out of a clip box or under an overlay layer
  above the node's own; `options.inset`, read each frame, cuts bands off the stage's edges: the slot's `stageInset`, a
  fixed bar the page scrolls under), added by each adapter's `pagePlace` extension (`@tv-ui/adapter-<name>/page-place`); the shared
  loop is `pagePlaceAdapter` in `packages/base/src/host/page-place.ts` (one animation-frame loop while any node is
  followed, a callback only when the place changed; each adapter gives it `rect` drawn now, `area` cut by its clip
  boxes, `covered` by an overlay above it, and `toPage`). The ad is made and its network asked once the slot first
  shows; the provider's script loads once for the page (`loadAdScript`, kept by address). Providers are data the app
  gives (`AdProvider`: `script`, `create`, `fill`): `insProvider` for a network that loads one script and fills an
  `<ins>` of a class after a push to a global queue (the app gives the address, class, queue and client id: nothing
  of a network and no publisher id is in the code), `testAdProvider` for a striped test ad with no network (docs,
  development, screenshots). `consent` (default `true`) holds the script and the request; `test` adds the provider's
  `testAttributes`. `enabled` defaults to `adsAllowed()`: a browser, never a TV (`isTVBrowser`, the same user agents as
  `@tv-ui/app`'s `isTV`) and never an app shell (`isAppShell`: Tauri, Capacitor, Cordova, an Android webview); off, the
  slot draws nothing and takes no room. `fallback` (styled: `caption` on `colors.surface`) shows while no ad does
  (`onStatusChange`: `off`, `waiting`, `loading`, `filled`, `unfilled`, `blocked`, `unsupported`); a filled ad takes it
  away and the box keeps its size. `covered` (reactive) hides the ad while the app draws over the slot (a rail opened
  over the page), which no overlay layer tells. Specs: `pagePlace:` in `test/features.tsx` (both adapters), unit tests
  `packages/base/src/ad-slot/AdSlot.test.tsx` (a stand-in document: place, clip, fallback, script once, unmount, TV and
  shell, consent, blocked) and `packages/component/src/ad-slot/AdSlot.test.tsx`. Size apps `page-place` and
  `viestack-page-place` (`PAGE_PLACE`) and `ad-slot` (vs `page-place`, `AD_SLOT`); only they may hold that code. Docs:
  `base/ad-slot.md` and `component/ad-slot.md`, en and vi; the site's stage turns `pagePlace` on for those pages'
  previews only.

### Tabs indicator

- A finger's press over a sliding indicator shows the press fill, as every control; the styled Tabs' `pressFill={false}`
  leaves it to the slide.
- The selected tab's look switches at once by default. `indicator={tabsIndicator()}` (base
  `@tv-ui/base/tabs/indicator`, styled re-export `@tv-ui/component/tabs/indicator`) draws it once,
  behind the tabs, and slides it (`x`, `y`, `width`, `height` transitions on one box) to the new tab
  over `motion` (the theme's under the styled Tabs, 200 ms ease-out else); the first place and every
  move under reduced motion show at once; after the first place the motion stays set (adapter-solidtv
  applies a new `x` before a new `transition`, so a motion turned on with the move would jump).
  Base Tabs knows only the `TabsIndicatorFeature` type (`packages/base/src/tabs/Tabs.tsx`): with one,
  it hands the feature its list (`list(hooks)`: `wrap` draws a box around each tab's focusable, each
  tab then reports `onLayout` through `tab`, and `covered` gives each tab's `TabState.covered`), the
  selected value and the bar's place, size, fill and clip (`x`, `y`, `width`, `height`, `grow`,
  `color`, `radius`, `clip`), which go to a row frame around the list (the list itself is clear and
  does not clip, so it scrolls in the frame and adapter-solidtv finds its clipping parent). Each
  tab's box is a row that fits it; the first one holds the indicator in a 0×0 box before the tab, so
  the indicator lies in the list's content, above the bar's fill and below every tab, and scrolls with
  the tabs; its place is the selected tab's (its box's place plus its own) less the first box's. A
  box gets `skipFocus` with a disabled tab, so @solidtv/solid's arrows pass it. The styled Tabs passes
  the variant's selected look through the slot's `look` (`pill`/`segmented` fill, `underline` line
  from `place`, `outline` border) and its tabs then draw none of it; focus stays the tab's own (fill
  or outer ring, no scale).
- A label's selected ink follows the indicator, never the selection: `TabState.covered` (`selected`
  without an indicator) turns when the indicator covers half of the label's place (the indicator's
  place on that tab), and back when it leaves half of it. The times are worked out once per move
  (`cross` in `packages/base/src/tabs/indicator/index.tsx`: the move's progress by bisection on the
  covered share, then the time by bisection on the motion's curve from core's `easingToFunction`), from
  where the indicator is when the move starts (a move under way included), and set with timers:
  nothing runs per frame. The default label and the styled Tabs (`ink`, `badge`) read `covered`; a
  `tab` render prop should too.
- A tab the app selects out of the list's view is scrolled into it as the indicator slides there:
  `view` tells how much of the tab's box shows, and `scroll.scrollTo` (with `listState` for the
  offset and `parentNode` for the list) eases the list by as little as it takes; it needs the
  `focusScope`, `reveal` and `scroll` extensions (@tv-ui/app's defaults) and does nothing without them.
  The focus does not move.
- adapter-solidtv lays a child out before its flex parent places it, so a `List` calls its children's
  kit `onLayout` again after its own layout (`placeChildren`, `kitLayouts` in
  `packages/adapter-solidtv/src/translate.ts`): each reports only when its place or size changed.
- Specs "tabs indicator: …" in `test/conformance.tsx` (every adapter, bounds read where the probe
  has them: under the selected tab, in a bar that scrolls, the ink's timing) and "scroll: a tab the
  app selects out of a scrolled bar's view…" in `test/features.tsx`; unit tests in `packages/base/src/tabs/indicator/indicator.test.tsx`; size app
  `tabs-indicator` (vs `tabs`), the only app allowed to hold it (`TABS_INDICATOR` in
  `scripts/size-check.mjs`). Docs: `base/tabs.md` and `component/tabs.md`, en and vi.

## Apps

- What every app needs lives in `@tv-ui/app`, on by default, never in an app: an app holds its
  screens, data, state and routes. A new app follows the `tv-ui-new-app` skill. An app's Dialog,
  AlertDialog or Sheet that the user may close by hand takes `drag={dragToClose()}`
  (`@tv-ui/component/dialog/drag`); a blocking confirm that needs an explicit answer does not (see
  the `tv-ui-app` skill); a setup an app is
  about to copy (a stage size, a window listener, a scroll bar choice, a focus helper, a meta tag, a
  Vite option) goes into `@tv-ui/app` as a default with a way to turn it off, a line in the table of
  the "New app" docs page (en and vi), a test and its cost in the size check.
- Back works on every platform an app runs on, from `nav.Frame` alone (`packages/app/src/back.ts`, docs
  page `back.md`, en and vi): the remote's Back (webOS `GoBack`/461, Tizen `XF86Back`/10009, mapped by
  `toHostKey`), Escape and Backspace, the browser's Back (`popstate`: its button, Android's and iOS's
  gestures), the mouse's back button (3) and Alt+Left / Cmd+[ / Cmd+Left (not while text is typed) take
  one path: the focused control, the open layer, the screen (`nav.back()`), then on the first screen
  the exit question and `exit` (`exitApp`: webOS `platformBack`, Tizen `exit`; elsewhere the key goes
  on, so a phone shell closes the app). The question (`ExitConfirm`, `packages/app/src/exit-confirm.tsx`:
  the styled `AlertDialog` as it looks by default, "Exit" / "Are you sure you want to exit?", Cancel
  then Exit, the focus on Cancel; Back or Cancel closes it and gives the focus back) shows where the app can exit (`canExit()`:
  webOS, Tizen; or an `exit` of the app's own) and the adapter has `Overlay` (the starts turn `overlay`
  on by default); its texts come from `confirmExit` (an object or a function, for i18n), `false` exits
  unasked. A webOS package needs `disableBackHistoryAPI: true` (the `tvs` CLI's default), or
  webOS goes back in the history as well. An app never calls `history.back()` itself. Specs `back:` in
  `test/features.tsx` (both adapters); its cost is in `app-router`.
- The focus memory (`useFocusMemory`, `packages/app/src/focus-memory.ts`) reads the way to a new focus,
  and the lists around it, as the focus changes (in its effect's compute, before the update's nodes go
  in or out) and keeps them for the entry shown then: a click or a tap that focuses a card and opens a
  screen in the same update is kept for the screen it was on, so Back shows that card focused where it
  showed and its row where it was (spec "back after a click or a tap…" in `test/features.tsx`, both
  adapters, a plain row and one with fixed focus).
- What it keeps is the way to a node (each node's index in its parent), so a row that came or went meanwhile (a message
  above the list) makes the way lead to another node: a list or a box takes the focus for something inside it, which
  counts as given (`within`). A restore looks again in microtasks only while something moved, `MOST_MOVES` (32) times at
  most: without that end a focus that is never taken, or two that move one list, held the page for good (the owner's
  phone froze on it). Specs "back to a page whose rows moved meanwhile…" in `test/features.tsx`, "a restore ends…" in
  `packages/app/src/focus-memory.test.tsx`.
- A screen with no menu bar (a title's page that opens on its full-bleed picture) gets a Back button for
  a mouse and a finger: `BackButton` from `@tv-ui/app/back-button` (`packages/app/src/back-button.tsx`),
  rendered after the page in a box that does not scroll, so it stays put while the page scrolls under it.
  It shows where the app starts with a pointer (`startsWithPointer()`; `show` overrides), never on a TV,
  whose remote has Back; it is in no list (and `skipFocus`), so no key reaches it. A press goes
  `backOrHome(nav, home)`: back a screen while `nav.depth() > 0`, else `nav.replace(root + home, 0)`, so a
  deep link or a reload never leaves the app. Its look is fixed so it reads over any picture in either
  theme (`BACK_BUTTON_FILL`, black at 45%, `BACK_BUTTON_HOVER` under the mouse, a white arrow, the theme's
  focus fill when a click focused it and the focus look shows), at least `BACK_BUTTON_MIN` (44) CSS pixels
  from the stage's `ratio`, round through `roundRadius`. A page whose content starts in its top left corner
  takes `backButtonRoom(theme, width)` (the inset, the button, `spacing.md`; `undefined` where it does not
  show) as its first row's start: `TitleDetail`'s and `TitleDetailSkeleton`'s `top` (default the side inset;
  a narrow page's backdrop still runs across the top). While the page beside it scrolls down it slides up
  out of the stage and fades (`BACK_BUTTON_SLIDE`, 180 ms, no scale; at once under reduced motion; hidden it
  is disabled), and comes back as the page scrolls up or reaches its top: `hideOnScroll(state, offset, top,
  step)` hides once the page went `BACK_BUTTON_SCROLL` (12) CSS pixels down from its highest place past the
  button's own bottom edge, and shows once it went as far up from its lowest place or within that edge of
  the top, so a jitter never flips it. The page is the outermost list beside the button (under the node it
  was rendered in, so a dialog's list is not it), followed through the adapter's `onScroll`, `listState`
  and `parentNode` and only while the button shows (nothing on a TV); without them it stays. It reads where
  the page is going once a frame (the host's `frames`, one-shot, so nothing runs while the page rests), never at
  each target: one key may send the page on and back again (the reveal, then the margins or `nearestVisible`),
  which is no scroll, and read target by target that showed the button over the page. A page that gets shorter
  and holds its end (a tab or a season with fewer rows) moves its offset up with it: no scroll of the user's
  either, and the button stays as it was. A finger's fling that pulls the page past its end (overscroll's rubber
  band) springs back to it: the button reads the offset within the page (`0` to its `max`), so that bounce is no
  scroll up (the owner's report: on a phone the button came back over the episodes after a swipe).
  `hideOnScroll={false}` keeps it in place. Specs `back button:` in `test/features.tsx` (both
  adapters: a click and a tap go back, a deep link goes Home in place, hidden on a TV, out of the way
  as the page scrolls down by the wheel, the keys and a finger); unit tests
  `packages/app/src/back-button.test.tsx`; size app `app-back-button` (vs `app-router`), the only one that
  may hold it (`APP_BACK_BUTTON`).
- An FPS counter is opt-in: `FpsMeter` from `@tv-ui/app/fps`, last in the app's frame (`enabled`
  and `position` follow their props; `graph` adds a frame-time graph). Counting a frame allocates
  nothing (`createFrameMeter`: typed arrays made once) and the text changes `interval` apart (250 ms),
  so it does not slow a TV it measures. It reads the adapter's `frames` (the `motion` extension's),
  else the browser's animation frames, takes no focus and lets the pointer through. An app turns it on
  from a setting of its own and from `?fps=1` (`fpsFromUrl()`). Spec "fps: …" in
  `test/conformance.tsx`, on every adapter.
- An app that keeps a screen mounted, hidden, beside the one shown gives `nav.Frame` a `screen` (the
  root of the one shown): the focus memory then reads and restores that one alone. A part of a screen
  dropped while out of view and made again later keeps its lists' places with `keepLists`
  (`@tv-ui/app/focus-memory`; the code is base's `packages/base/src/host/keep-lists.ts`).
- `@tv-ui/app`'s defaults go through the host contract; a default that needs a capability one adapter
  lacks adds an optional `HostAdapter` member, implemented in every adapter with a spec in
  `test/conformance.tsx` (the focus memory added `parentNode`, `childNodes`, `focus(node, { instant
  })`, `listState` and `restoreList`, plus `onScroll` passing the scrolled lists). The renderer starts are the only renderer code in it, and each is type-checked apart
  (`packages/app/tsconfig.viestack.json`): both adapters type the kit's `HostNode` as their own node.
- A change to `@tv-ui/app` is a change to every app: build `apps/ott` and `apps/viestack`, compare
  screenshots before and after, and give the app-* sizes in the PR. Focus never scales.

## Adapters

- A new adapter must pass the full shared suite before it ships: `test/conformance.tsx` and
  `test/features.tsx`, run from its own `test/` (`runConformance` and `runFeatures`). It may skip
  only a spec its renderer cannot draw, and each skip is a gap listed on its docs page; a feature
  missing from an adapter is a failing spec, never a skip.
- Every adapter offers every feature and extension the others do, with the same API and behavior,
  as the same opt-in subpaths (`@tv-ui/adapter-<name>/<extension>`). An extension added to one
  adapter is added to each browser adapter in the same PR, with a spec in `test/features.tsx`.
- An adapter's `frames` serves many subscribers at once (tweens, the scroll's ease, a glide, the FPS
  counter): one that stops inside its own callback leaves every other running (conformance spec
  "frames: …"). Under adapter-viestack, stopping only turns the renderer's ticker off and the renderer
  drops it at its next frame: taking it out of the renderer's array from inside a frame also took
  out the ticker after it.
- Each extension gets a size app (`scripts/size/viestack-<extension>.tsx` for `adapter-viestack`),
  and the adapter's plain app (`plain-viestack`) holds none of them and must not grow.
- The docs page of an adapter keeps its comparison table with `@tv-ui/adapter-solidtv` complete:
  no empty cells, in English and Vietnamese.

## Adding a component

Follow the `tv-ui-new-component` skill. A component is usually one PR that touches:
core logic (if any), `packages/base/src/<name>/`, `packages/component/src/<name>/`, both
`src/index.ts`, a size app in `scripts/size/<name>.tsx` (and the patterns in
`scripts/size-check.mjs` when it is opt-in), conformance specs in `test/conformance.tsx` when the host
contract changes, docs pages in English and Vietnamese for Base and Components, and live previews.
Commit `Number Input and OTP Input` on `main` is a complete example.

## Docs

- Every component ships with its full docs page in the same PR, for both `base` and `component`,
  in `en` and `vi`. See the `tv-ui-component-docs` skill.
- A page whose frontmatter has `status: coming-soon` shows a "Soon" badge in the sidebar and a
  "Coming soon" label on the page. Remove that line from both languages once the page is real.
- Each block of `@tv-ui/block` has a page in `website/src/content/docs/en/block/` with previews in
  `website/src/previews/block/` (English; a missing Vietnamese page shows the English one), with a
  `## Mouse and pointer` section.
- An app gets a card in the apps gallery (one entry in `website/src/apps.ts`) and an intro page;
  see the `tv-ui-deploy` skill. Pages, the apps and their screenshots call them apps, never demos:
  the gallery is "Apps" and the OTT app's name is "OTT" (code and folder names such as
  `DEMO_APPS` and `ott-demo` stay).
- The previews draw text with the font in `website/public/fonts`, an MSDF atlas of the characters
  listed in `website/src/previews/FONTS.md` (ASCII, Latin-1, Vietnamese, the keyboard layouts'
  characters). A preview that shows a character outside it draws nothing for it: rebuild the atlas
  as FONTS.md says.
- Base previews read their colors from the frame's theme through `usePalette()` / `useLook()` in
  `website/src/previews/base/look.ts`, so they read in dark and light. See the
  `tv-ui-component-docs` skill.
- Pages describe tv-ui only. Do not compare it with, or name, other UI libraries.
- No page scrolls horizontally, and neither does any element on it (owner rule 6): tables, code
  blocks, the table of contents, preview frames and every inner frame wrap or shrink to the column at
  every window width, a phone's included. No build step checks this: before a docs or site-style PR,
  open the changed pages in the dev server at a phone width and a desktop width and check each
  element, not only the page.
- Install commands list exactly what each package needs: the kit with `solid-js` only
  (`pnpm add @tv-ui/component solid-js`), and the adapter as its own step
  (`pnpm add @tv-ui/adapter-solidtv @solidtv/solid@^2.0.0-1 @solidtv/renderer`). Never say or imply that
  the kit needs `@solidtv/solid`; say "Under `@tv-ui/adapter-solidtv`, …" for what that adapter does.

## Commits and pull requests

- Branch from the latest `origin/main`; branches are named `<user>/<topic>`.
- Commit messages and PR titles are short sentences in plain English that name what changed,
  without a `feat:` or `fix:` prefix: `Number Input and OTP Input`, `Select`,
  `Overlay props: keep the adapter's merged props (OmitProps)`.
- The PR body opens with a paragraph on what the PR adds and why. Then come sections such as
  `## Host contract`, `## What's added` (by package: core, base, component, docs) and what was found
  while testing, and finally the commands that were run.
- Say in the body when the plain apps' sizes changed and why, byte by byte (owner rule 4); otherwise
  say that they did not.
- Commits and PRs never mention the AI assistant that helped write them: no `Co-Authored-By` line
  for it and no "Generated with" footer (owner rule 9).
- Review a PR with the `tv-ui-review` skill.

## Keep this guidance current

AGENTS.md and the skills describe the repo as it is, so they change in the same PR as the code
(owner rule 7):

- A change that adds or alters a command, script, package, folder, convention, component
  pattern, test setup or docs rule updates `AGENTS.md` and every affected
  `skills/<name>/SKILL.md` in that PR. A rule that no longer matches the code is a bug.
- A new recurring workflow (something agents will be asked to do again) gets a new skill:
  `skills/<name>/SKILL.md` with `name` and `description` frontmatter, listed under Skills below.
- A command written here or in a skill must be one that was run and seen working.

## Skills

Skills for coding agents are in `skills/`, one folder each with a `SKILL.md`:

- **tv-ui-new-component** (`skills/tv-ui-new-component/SKILL.md`): add a component across core, base, component, size check, tests and docs.
- **tv-ui-component-docs** (`skills/tv-ui-component-docs/SKILL.md`): write or finish a component's docs page and its live previews, in English and Vietnamese.
- **tv-ui-focus-navigation** (`skills/tv-ui-focus-navigation/SKILL.md`): focus, remote keys, lists, overlays and the pointer.
- **tv-ui-opt-in-features** (`skills/tv-ui-opt-in-features/SKILL.md`): keep optional features out of apps that do not use them (subpath exports, extensions, size check).
- **tv-ui-performance** (`skills/tv-ui-performance/SKILL.md`): keep pages, rows, grids and cards fast on a slow TV (steps, skeletons, held arrows, pages loaded ahead, old browsers), and measure it.
- **tv-ui-testing** (`skills/tv-ui-testing/SKILL.md`): unit tests with the test adapter, conformance specs and preview tests.
- **tv-ui-review** (`skills/tv-ui-review/SKILL.md`): review a PR against these rules.
- **tv-ui-new-app** (`skills/tv-ui-new-app/SKILL.md`): create an app on `@tv-ui/app`'s defaults (the Vite preset, the renderer's start, the frame, routes and focus memory), and change a default for every app in `@tv-ui/app` instead of in one app.
- **tv-ui-app** (`skills/tv-ui-app/SKILL.md`): build an app with the kit under `apps/<name>`: Vite and the Pages base path, routes with `@solidjs/router` for a TV (remote Back, deep links, focus given back), the blocks, the gallery and the deploy.
- **tv-ui-deploy** (`skills/tv-ui-deploy/SKILL.md`): how the site and the apps are published at `/tv-ui`, how the org homepage and gallery in `vie-stack/vie-stack.github.io` relate to it, and how to add an app to the galleries.

When a task matches one of them, read its `SKILL.md` first.
