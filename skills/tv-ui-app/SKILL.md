---
name: tv-ui-app
description: Build or change an app made with tv-ui under apps/<name> (the OTT app is the example) - project layout, the Vite setup and the base path for GitHub Pages, routes with @solidjs/router for a TV (screen stack, remote Back, deep links, the 404 restore, focus given back on Back), screens made of @tv-ui/block, and adding the app to the gallery and the deploy. Use when asked to start a new app, add or change a screen or a route in apps/ott, or fix navigation, Back or deep links in an app.
---

# Build an app with tv-ui

Read `AGENTS.md` first. Start a new app with the `tv-ui-new-app` skill: the setup every app shares
(the stage, the browser, the scroll bars, the focus given back, the router's screen stack, the
renderer's start, the Vite config, the page) is `@tv-ui/app`'s, on by default (owner rule 2 in `AGENTS.md`); an app
never copies it, and an improvement every app should get goes into `@tv-ui/app`, not into one app. `apps/ott` is the working example of what is left: screens, routes and data. Commands run from
the repo root.

## Layout

```
apps/<name>/
  index.html        # <title> and <div id="app">; the preset (tvApp) adds the page's meta, CSS and scripts
  package.json      # private; "name": "<name>"; dev, build, preview, typecheck scripts
  tsconfig.json     # extends tsconfig.base.json, "declaration": false, paths to packages/*/src
  vite.config.js    # plugins: [tvApp({ name, workspace })] from @tv-ui/app's preset
  src/
    main.tsx        # startSolidTV (or startVieStack), then render(<Router> in nav.Frame)
    router.tsx      # routes, typed paths; the screen stack from createNavigation (push / replace / reset / back)
    layout.ts       # the app's own layout constants (the side inset); `stage` comes from @tv-ui/app
    data.ts state.ts
    screens/<Screen>.tsx
```

- The app depends on `@tv-ui/*` as `workspace:*`, `solid-js`, `@solidtv/solid`,
  `@solidtv/renderer`, `@solidjs/router` and `@solidjs/web` (a peer of the router). The kit
  packages never import the router or a renderer: routing is the app's own business.
- `tsconfig.json` sets `"declaration": false`: an app emits no types, and the router's inferred
  types cannot be named in a declaration.

## Vite and the base path

`tvApp` from `@tv-ui/app/vite` (`packages/app/src/vite.ts`) is the whole config
(`apps/ott/vite.config.js`):

- It compiles the app's and the packages' `.tsx` in Solid's universal mode (and `@solidtv/solid`'s
  `.jsx`, which also stays out of `optimizeDeps`), and turns `"#rrggbbaa"` literals into
  `@solidtv/renderer`'s numbers. `workspace` runs the packages from `src`, so a change to a block
  shows at once.
- It keeps the router lean: `@solidjs/web/server-functions` (exact match) resolves to
  `@tv-ui/app/no-server-functions`, a no-op stand-in. The router's root component reaches that
  module's client (subscribing to flight data at mount, form posts, redirect headers), so
  tree-shaking keeps it: about 13 KB min that only server functions use. An app on a static host
  has none. `/server-functions/server` is not aliased: the router imports it lazily on the server
  only. Import the router only from `@solidjs/router`, and use only `createRouter`, `defineRoute`,
  `useNavigate`, `useLocation` and `Router.paths`. Do not use `query`, `action`, `createAsync`
  against a server, or forms that post to `actionBase`: they need the real module.
- `base`: the `baseEnv` variable if set (`APP_BASE`; the OTT app passes `OTT_BASE`); else, when
  `BASE_PATH` is set (the Pages build), the app's place in the site, `<BASE_PATH>/apps/<name>/preview/`;
  else `"./"`, so the build runs from any folder (a TV's local files). An absolute base is what lets a
  reload at a deep link find the scripts. The preset puts it in the page, where `appRoot()` reads it.

## Routes on a TV

The stage is a canvas: there are no `<a>` elements, so the router's link handling never applies.
Screens move with the router's `navigate` only. `@solidjs/router` 2.0.1 is the version for Solid
2 (`@solidtv/solid` lists it as an optional peer). Its parts used here are `createRouter`,
`defineRoute`, `useNavigate`, `useLocation`, `Router.match` and the typed `Router.paths`.

```tsx
// router.tsx (shape; see apps/ott/src/router.tsx)
export const nav = createNavigation({ match: (path) => Router.match(path) });
export const appRoot = nav.root;

export const Router = createRouter({
  base: appRoot,
  routes: [
    { path: "/", component: Profiles },
    { path: "/home", component: Home },
    defineRoute({
      path: "/title/:id",
      info: { parent: () => "home" },
      component: (p) => (
        <Show when={p.location.pathname} keyed>
          {(_path) => <TitleScreen id={p.params.id} />}
        </Show>
      ),
    }),
    { path: "*", component: () => (nav.replace(appRoot, 0), undefined) },
  ],
});
```

```tsx
// main.tsx: the root layout is the router's render-prop child, @tv-ui/app's frame
const { render } = await startSolidTV({ theme: darkTheme });
render(() => <Router>{(props) => <nav.Frame theme={darkTheme}>{props.children}</nav.Frame>}</Router>);
```

Rules the OTT app follows:

- **One route per screen**, each path under `base: appRoot`. Two screens a section can switch
  between are two routes (`/movies`, `/series`), so each mounts anew and takes the focus.
- **Same route, other params** (another title, another episode): wrap the screen in a keyed
  `<Show>` on `p.location.pathname`, so it mounts again and `autofocus` runs.
- **A language or theme setting never remounts** (owner rule 14): a keyed `<Show>` is for another
  screen, never for `lang()` or the theme's name. `t()` from `createI18n` (`@tv-ui/app/i18n`) and
  `liveTheme` in `nav.Frame`'s `theme` switch both in place, keeping the focus, the scroll and an
  open dialog (`website/src/content/docs/en/languages.md`).
- **URLs**: `Router.paths` builds them with the base: `paths.title(id)`. An optional param stops a
  call (`paths.watch(id)(episode)`; `paths.watch(id)(undefined)` writes `undefined`), so give such
  a route a small helper (`watchPath`). The root is `appRoot` (with its slash), not `paths()`.
- **Navigate from handlers**: `useNavigate()` only works during a component's setup. `nav.Frame`
  keeps it for `nav.push`, `nav.replace`, `nav.reset` and `nav.back` (the OTT app's `showSection`
  is a `nav.replace`). Back from a key handler runs with no owner, as the kit's own components run
  `onPress` and `onSelect`.
- **Screen stack** (`createNavigation`, `packages/app/src/router.tsx`): `push(to)` opens a screen
  over this one, as a new history entry with `state: { tvDepth: depth + 1 }`; the replaces keep the
  depth. The depth counts the entries the app added above the one it was opened at.
- **Remote Back** (Back, Escape or Backspace on the frame's `FocusScope`, reached only when no block
  took the key): with a depth above 0, `history.back()`, so remote Back and the browser's Back are the same
  step. At depth 0 (a deep link), open the route's parent in place: each route names it in
  `info.parent` (`@tv-ui/app/router` augments `RouteInfo`), found with the `match` you give
  `createNavigation`.
  On a screen without a parent (Home, the profiles) the frame asks first where the app can exit
  (`ExitConfirm` from `@tv-ui/app/exit-confirm`: the styled AlertDialog, Cancel and Exit side by side, the focus on Cancel; give
  its texts in the app's language with `createNavigation({ confirmExit: () => ({ title, description,
  exit, cancel }) })`, never a dialog of the app's own), then calls `exit` (default `exitApp` from
  `@tv-ui/app/back`: webOS's `platformBack`, Tizen's `exit`; elsewhere it returns `false` and the key
  goes on to the platform, so a phone shell closes the app).
- **Back on every platform** (`packages/app/src/back.ts`, wired by `nav.Frame`; docs page `back.md`):
  the browser's Back (`popstate`, a phone's Back gesture) is heard through the router's
  `useBeforeLeave` and sent down the focus path as an Escape key (`sendBack`): an open layer that
  takes it keeps the entry (the router steps forward again), one that reaches `nav.back()` lets the
  router show the entry. The mouse's back button and Alt+Left / Cmd+[ (`listenBackButtons`, the
  `backButtons` option) are taken before the browser acts and sent the same way. `own` marks the
  step `nav.back()` or `reset` asked of the history, so it is not sent again. Until a step's `popstate`
  arrives (`stepping`), another Back is taken and does nothing: fast presses go back one screen. A screen never
  calls `history.back()` itself. Specs `back:` in `test/features.tsx`, on both adapters. A webOS
  package sets `disableBackHistoryAPI: true`.
- **A Back button where there is no menu bar** (a title's page on its full-bleed picture): render
  `BackButton` from `@tv-ui/app/back-button` after the page, in a box that does not scroll, with
  `nav={nav}`. It shows only where the app starts with a pointer (`startsWithPointer()`; a TV draws
  nothing), sits in no list (the remote never stops on it), and goes `backOrHome`: `nav.back()` while
  `nav.depth() > 0`, else `nav.replace(root + home, 0)`, never out of the app. It slides up out of the
  stage while the page beside it scrolls down and comes back on a scroll up or at the top
  (`hideOnScroll={false}` keeps it). Screens with the menu
  bar keep it as it is. A page whose content starts in its top left corner gets
  `top={backButtonRoom(theme, stage.width)}` (`TitleDetail`), so the button never covers it. Specs `back button:` in `test/features.tsx`; size app `app-back-button`.
- **Start over** (`reset`, after picking a profile): `history.go(-depth)`, then replace the first
  entry with the target once `popstate` has come, so Back from Home does not walk into the old
  screens.
- **A page in steps**: while its data is on its way a page shows `@tv-ui/block/skeleton`'s
  placeholders with its blocks' own layout props, so nothing moves when the content comes; rows out
  of view are an empty `Box` of `railHeight` / `gridHeight` until their turn, and a `CardPlace` over a
  skeleton's first card takes the focus, so no key waits for a row to be made. An app that keeps
  another screen mounted passes `nav.Frame` a `screen`; one that drops far rows keeps their places
  with `keepLists`.
- **Focus and scroll given back**: `useFocusMemory` (`packages/app/src/focus-memory.ts`, run by
  `nav.Frame`) keeps, per history entry (depth and path), both the way from the frame to the focused
  node (child indexes) and every scrolled or non-zero-selected list's path, target scroll offset and
  remembered item index, through the host contract (`activeNode`, `parentNode`, `childNodes`,
  `listState`, `restoreList`, `onScroll`). Recording runs O(depth) on `activeNode` changes (ancestor
  lists) and on `onScroll(lists)` (any list scrolled by keys, wheel, bar or drag). When an entry is
  shown again, it restores every saved list (outer lists like the page before inner rails and grids)
  with `restoreList` (a list whose `selected` prop the app sets, a Card Grid's row following its one
  column, gets only its offset back: its saved index can be older than the column, since a Left or
  Right moves every row with no focus or scroll in them) and focuses the kept node with `focus(node, { instant: true })`, all at once
  with no scroll or focus animation, retrying across initial microtasks (for cached paged data and
  trailing `autofocus`), on `onScroll`, and on a timer for up to two seconds (for slow-loading
  screens or load-more pages whose restored offset is past the first page; user key, wheel or
  pointer input meanwhile cancels it). Restoring a list notifies `onScroll` so windowed rails and
  grids (`useRowWindow`) build only the items near each rail's restored offset on the first frame;
  where a far item still lands on a stand-in, focusing it makes the row or card and hands focus on.
  Owner rule 13 in `AGENTS.md`: on Back the screen is already at the right position on its first
  frame (every rail and the page scroll included), focused on the item just opened, with no scroll
  animation and no focus transition; only the user's later moves animate. `push` and the replaces
  forget the target entry's focus and saved list offsets, so a screen opened anew starts at its
  `autofocus` and scroll start.
- **Cursor**: the adapter's pointer sets the canvas's cursor (`pointer` over what a click presses
  and over a scroll bar, `grab` and `grabbing` over a list that drags with `dragScroll`, the page's
  own elsewhere); the app adds nothing for it. The preset's CSS hides it in key mode
  (`html[data-input="key"] canvas { cursor: none !important; }`; `!important`, since the cursor the
  pointer sets is inline), and `setupBrowser` sets `data-input`.
- **No page scroll**: the document never scrolls (the preset's CSS, `setupBrowser`); every
  scroll is inside the canvas. `createRouter` gets `scrollRestoration: false`, since there is no
  page scroll for the router to keep; the focus memory brings the list scroll back instead.
- **404 restore**: a static host has no file at `/preview/title/x`. GitHub Pages serves the
  site's `404.html`, which goes back to the app with `?route=title/x`
  (`website/src/pages/404.astro`). `createNavigation` puts the URL back with `history.replaceState`
  (`restoreRoute`) when it is made, before the router reads it. An unknown path falls to the `*` route, which
  replaces it with the root. The 404 page's `location.replace` drops `history.state`, so on Pages
  a reload counts as depth 0: Back then opens the parent, and the kept focus (held in memory) is
  gone. Under `pnpm dev` a reload keeps the state and Back walks the history.

## Screens and blocks

A screen is a few blocks from `@tv-ui/block` (one subpath each, such as
`@tv-ui/block/rail`) and components from `@tv-ui/component` in a `Box` of the stage's size (`stage.width` x
`stage.height` from `@tv-ui/app`, at least 1920x1080 on a TV or a desktop and 960x540 on a phone).
Give one
control `autofocus`. Put a top bar and the content in one vertical `List` (`screens/Shell.tsx`)
so Up and Down move between them; for a menu the user can move to the left, use `NavLayout`
(`@tv-ui/block/nav-layout`, `position` "top" or "left") and size the page's rows from
`navPageWidth(position, stage.width)`; for a left menu that opens over the page (icons collapsed, labels and a
scrim when open, no layout shift) pass `rail={navRail()}` from `@tv-ui/block/nav-layout/rail` and put a
`NavRailButton` in `end`. At the top the bar stays fixed while the page scrolls (`fixed`, default `true`);
`endAt="edge"` puts `end` (icon buttons) at the bar's right edge, and `drawer={navDrawer()}` from
`@tv-ui/block/nav-layout/drawer` puts the items in a drawer from the left behind a menu button on a phone held
upright (a finger or the mouse drags it closed). `onStartPress` makes the logo in `start` (and the drawer's
`header`) a click or a tap that goes home; the remote never stops on it. Read the block's docs page for its props
and keys. Call
`push(paths.x(...))` from `onSelect` and `onPress`, and pass `back` to a block's `onBack`.

Layout follows the stage's size, never a fixed 1920x1080: on a desktop the stage grows with a wide
or tall window, and a hard-coded 1920 leaves an empty strip. Full-screen blocks (`HeroBanner`,
`TitleDetail`, `PlayerControls`, `ProfilePicker`, `TopNav`, `SideNav`) already default to the
stage through `useViewport()`; size the rest from `stage.width` and `stage.height` less `inset`
(`sideInset(theme, stage.width)` from `@tv-ui/core`: `spacing.xl`, 64, at 1920, `lg` on a tablet, and
on a phone held upright `spacing.narrow`, 16 CSS pixels, which `narrowTheme(theme, stage.width, stage.ratio)` sets) on the sides, and a phone's text at its own sizes in CSS pixels (`NARROW_TYPE`: 14, 16, 20, 26) with the same `narrowTheme`. Backdrops cover the stage (cropped, never stretched);
request them at the stage's size, not the largest one. On a phone held upright a hero takes a poster with
`portrait={heroPortrait()}` and `portraitImage`, and a portrait height, `heroPortraitHeight(stage.width,
stageHeight)`, both from `@tv-ui/block/hero/portrait`, its text resting at its bottom over a scrim rising from
the page's background. A trailer in a hero's picture is `video={heroVideo()}` from `@tv-ui/block/hero/video`: a
`LiveTexture` layer, or an embedded player behind a see-through stage (`startVieStack({ seeThrough })` and
`AppFrame`'s `seeThrough`), stopped once the page scrolls the banner (`control.offset()`); with `compact` its text
folds while the video plays (the logo smaller, the rest away, the buttons kept) and unfolds when the focus moves onto
the actions or the pointer is over the text (`control.hover` from the buttons' `onHover`); the text then goes
through the feature: `const text = video.text({ title, rank, logo, meta, chips, description })` once, `<HeroBanner {...text} video={video} />`. Rails run to the right edge; grids keep the
card size and add columns (`apps/ott/src/screens/Browse.tsx`); give a grid the width between the
insets (`stage.width - 2 * inset`) and its cards grow so the columns fill it, with the same space on
the left and the right. A screen scrolls as one page: a
grid screen puts its rows into the screen's list with `CardGrid flat`, so the top bar and the
heading scroll away with them under the one page scroll bar; never a grid that scrolls inside a
fixed box under a fixed header. The grid makes only the rows near the view (no prop; it needs the adapter's `reveal` extension), so a
catalog of any length costs the nodes of the rows on screen; a long rail the same. Both reuse their
cards as the focus moves (a grid or a rail with `renderItem` makes its own anew, so a held key costs
more on a slow TV: prefer the default cards in long ones). Give card items a picture near the size the card draws on the device (its
width in stage pixels times `stage.ratio * stage.pixelRatio`): an image server's size nearest by
ratio (a 240 poster on a 1:1 screen: 185, not 342 or 500), since a TV decodes and uploads every
picture it shows. Map items once per page (`createMemo`), not in a getter a block reads on every
scroll, and keep one item object per source item and size. Text keeps the theme's sizes.

**Every screen scrolls by default.** The root layout gives the app's bar once:
`AppFrame` (and `nav.Frame`) wraps the screens in `ScrollBarProvider` with `defaultScrollBar()`
from `@tv-ui/app/scroll-bars` (undefined on a TV) and `showScrollBars` (the OTT app's setting, from
`createScrollBarSetting()`). Every block's list then draws it with no
`scrollBar` prop (a title's page, the search results, a grid or a settings list with a `height`, the
rails and the episodes), and a screen of the app draws it for its page list with `useScrollBar()`
(`screens/Shell.tsx`). Each screen taller than the window scrolls by the wheel, the bar, a drag and
a swipe; the keys still move the focus and the page follows it; a screen that fits never moves.
Give a page list at the top of the stage the screen's side inset (`sideInset`) as its end
padding, so at its end the space below the last row is the space on its sides. Check every new
screen at a short window (1280x720), a phone held both ways and a tablet: it must scroll to its end
by every input, or fit.

**Overlays.** A Dialog, an AlertDialog or a Sheet from `@tv-ui/component` opens and closes with the
theme's motion by itself (a dialog grows in from 96% and fades, a sheet slides; reduced motion only
fades). One the user may close by hand (details, info, a picker, a sheet of options) also takes
`drag={dragToClose()}` from `@tv-ui/component/dialog/drag`: on a phone or a tablet it docks at the
bottom with a pill a finger drags down to close, with a mouse it stays centered with the same pill,
and a TV with only its remote gets nothing (`apps/viestack`'s "More info" dialog). A blocking confirm
that needs an explicit answer (an AlertDialog that deletes, signs out or loses work, `@tv-ui/app`'s
`ExitConfirm`) gets no `drag`. Only an app that has such an overlay imports the drag module.

**Ads.** A web display ad between rows (or anywhere a box goes) is `AdSlot` from `@tv-ui/component/ad-slot`
with the adapter's `pagePlace` added to the start (`add: [pagePlace]`). Make one provider for the app
(`insProvider({ script, className, queue, attributes })`, `testAdProvider()` in development) from the build's
environment: never commit a publisher's client id or a slot id. Put it behind a setting that is off by default,
give it a `fallback` of its size, and leave `enabled` at its default: a TV and the app's desktop and phone shells
load no web ads. See `website/src/content/docs/en/component/ad-slot.md`.

**A right-click menu.** On the web an app shows its own menu in place of the browser's: `ContextMenu` from
`@tv-ui/component/context-menu`, one beside the screens inside the theme, with the adapter's `rightClick` added
off a TV only. `items(target)` returns the page's entries (Back, Reload) and, when `target.href` is set, the
link's (Open in new tab, Copy link): give every card its page's address as `item.href`, and a `Focusable` that
opens a page its `href`. Give every entry an `icon` from `@tv-ui/component/icons` (`arrowLeft`, `rotateCw`,
`externalLink`, `link`), or none: one entry with an icon indents them all. See
`website/src/content/docs/en/component/context-menu.md`.

## Phones and tablets

Every app on `@tv-ui/app` runs on a phone or a tablet too (`isTouch` from
`@tv-ui/app`, in `packages/core/src/device.ts`: a coarse main pointer, or touch points with nothing that hovers or a
phone's screen size, so a stylus never makes it a desktop; never a TV). What it does there,
by default (owner rule 2):

- **The stage is sized for the phone** (`stageFor`): 0.5 CSS pixels per stage pixel, so the theme's
  30px body text reads at 15px, and smaller when the window cannot hold 960x540 at that scale. A
  phone held upright (390x844) gets a stage about 960x2077, turned (844x390) 1688x780. At 1920x1080
  stage pixels it would draw 30px text at 6 CSS pixels. Screens must therefore lay out at 960 wide:
  no row wider than `stage.width` less the insets (the blocks shrink their text column, poster and
  avatars on a narrow stage; `Shell` drops the wordmark under 1200 wide).
- **The canvas has a pixel budget** (`pixelRatioFor`): at most 3 device pixels per CSS pixel
  (`TOUCH_MAX_DPR`) and 2560x1440 device pixels (`TOUCH_MAX_PIXELS`), set as
  `devicePhysicalPixelRatio`. A 3x phone held upright draws at its own ratio (1170x2532, 3 million
  pixels, sharp text); a large tablet is held at 2560x1440. A pinch of the page draws more only
  under `createViewport` (`zoomedPixelRatio`: up to 3840x2160 and 4096 a side, `ZOOM_MAX_PIXELS`,
  `ZOOM_MAX_SIDE`); the app's own pages turn page zoom off. On a TV (`isTV`) it is at most 1920x1080 device pixels
  (`TV_MAX_PIXELS`): a TV that reports 2 device pixels per CSS pixel still shows its page on a
  1080p plane, so a bigger canvas only costs fill, and images sized by `stage.pixelRatio` twice as
  wide to decode and upload.
- **The page never moves**: the preset's CSS fixes the body (no pan, rubber band or pull to refresh),
  sets `maximum-scale=1, user-scalable=no`, and leaves `viewport-fit` at `auto`, so the browser
  keeps the page out of the notch and the home bar; the body's color fills those strips.
- **Turning the phone starts the app again** at the new size (`setupBrowser`): the renderer fixes
  its size when it starts. The stage is as tall as the window shows with the browser's bars out
  (`shownHeight`: `innerHeight`, at most CSS `100svh`), so the bars coming and going start nothing
  and never cover the last row; the height alone never starts the app again. A window that still
  turns out shorter than the stage (a first visit, whose address bar settles after the stage was
  read) is followed in place by `createViewport({ heightOnly: true })` with the adapter's
  `liveViewport`, never while text is typed; screens then read `useViewport().height`. On a desktop a
  new size, zoom or pixel ratio (the window moved to another screen, told by a `resolution` media
  query that stops matching) starts it again, so the canvas is drawn sharp for it.
- **Back to the remote**: the start adds `nearestVisible` (`@tv-ui/adapter-solidtv/focus-entry`,
  after `scroll`): after the mouse or a finger scrolled a rail, a key that enters that rail lands on
  the card that shows nearest the focus instead of scrolling back to the remembered one, and an
  arrow from a row the pointer scrolled out of view focuses the nearest row that shows in full
  (same column in a grid) without the screen jumping back; Left or Right in a rail the pointer ran
  the focused card out of lands on the card that shows in full nearest it, and with `fixedFocus` on
  the one at the focus's place, so the mask slides there instead of the rail jumping back. It also adds `focusVisible`
  (`@tv-ui/adapter-solidtv/focus-visible`): the focus ring hides while the mouse or a finger is in
  use and comes back at the next key, and on a desktop, a phone or a tablet it is hidden from the first
  frame (`startsWithPointer()`), so no ring flashes at start or on reload; on a TV, with no pointer, it never runs. Leave
  it out to keep the default (the remembered card, scrolled into place).
- **The focus under a pointer remote** (a store that wants the selected look on what the pointer is over): `add: [hoverFocus]`
  from `@tv-ui/adapter-<name>/hover-focus` with `off: ["focusVisible"]`; never `onHover` with a `focus` call.
- **Touch** comes from the adapter's `touch` extension, after `scroll` and `dragScroll`
  (`startSolidTV`), and bars with `drag` and `show: "scroll"` (`defaultScrollBar`):
  a tap presses with no hover look, a swipe scrolls the list under it along its axis and glides,
  and the canvas takes every gesture. A TV loads neither. Load it on anything with a touch screen,
  told by what the device can do (`hasTouch`: `navigator.maxTouchPoints > 0` or
  `any-pointer: coarse`), never by its user agent or its size: a laptop with a mouse and a touch
  screen gets it too, keeps the desktop's stage and bars, and takes the mouse and the finger one
  after the other without a reload. The stage's size follows `isTouch`.

Check a change on a phone with Chromium's device emulation (touch on, mobile on, dpr 3) at
390x844, 844x390, tablets at 768x1024, 820x1180, 1024x768, 1180x820 and 800x1280, a touch laptop
(a desktop window with `navigator.maxTouchPoints` above 0: wheel and swipe both scroll), and on a real phone with `pnpm --filter ott dev --host` and the LAN
URL it prints.

Keep the TV path free of resize work. A TV's window never changes, so `stage` is read once at
start and nothing tracks it: no resize listener, `ResizeObserver` or size signal that runs on a TV,
nothing per frame, no extra nodes or larger textures. The only resize handling is the reload in
`setupBrowser` on a desktop or a phone (the renderer fixes its size when it starts). Measure a layout change at
1920x1080 with the CPU throttled (frame times, node count, texture memory) before and after.

On an old TV engine (Chromium 69 and similar) write code that runs per frame or per key (a ticker, a
frame walk, a scroll's hooks) with indexed `for` loops over arrays, not `for...of` or array methods
that make a callback and an iterator each call: the old engine does not optimize those away, and in
a frame walk they cost more than the drawing. Scroll motion is measured per frame, not with the FPS
counter (`tv-ui-testing`, Checking scroll motion).

## Check it

```bash
pnpm --filter <name> typecheck
pnpm --filter <name> dev          # http://localhost:5174 for ott
BASE_PATH=/tv-ui pnpm --filter "website..." build
```

Then serve `website/dist` under `/tv-ui` with a server that answers a missing file with
`404.html`, as Pages does (`astro preview` does not), and in a browser at
`/tv-ui/apps/<name>/preview/`: open every screen; use the browser's Back and Forward; reload on a
deep link (`.../preview/watch/<id>/<episode>`) and press Escape until Home; go back from a title
to the rail and see the same card focused on the first frame. `globalThis.__active()` (set by the start) returns
the focused node, whose `announce` is its label.

Report the app's bundle size from `pnpm --filter <name> build` when a dependency changes. For
the OTT app with the router, the JS loaded at startup is one `index` chunk; a
`server-*.js` chunk is built but never fetched (it holds the router's server-only flash cookie
decoder).

## Gallery and deploy

Follow the `tv-ui-deploy` skill: an entry in `website/src/apps.ts`, the intro pages, the website's
`devDependencies` and the copy hook in `website/astro.config.mjs`, the 404 redirect for the
app's preview path, and the entry in the org's gallery. Give the app a docs page like
`website/src/content/docs/en/block/ott-demo.md` (and its `vi` twin).
