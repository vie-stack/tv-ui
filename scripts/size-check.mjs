// Bundle-size check for the opt-in modules and components: the Input's features, the overlay components,
// and every component an app imports on its own (Image, Icon, Avatar, Badge, Tag, Label, Alert, Empty,
// Progress, Radio, Slider, Rating, ...) with the adapter's extensions. Each app in scripts/size is
// bundled the way an app would be (rolldown, minified, the built packages' dist), and gzipped. Solid and the renderer
// are left out (external): every app pays the same for them, and the check is about the kit.
//
// - The plain apps (plain-*.tsx: an Input and nothing else) must not contain any module of an
//   opt-in feature or of a component they do not use. They and block-search (the search block
//   with its default keyboard) must not grow past scripts/size-baseline.json by more than noise.
//   block-hero (the plain hero, with none of its opt-in parts) is held to it too, and its minified size
//   may grow by at most HERO_MIN_NOISE bytes: what the opt-in parts need from it are a few hooks, their code
//   lives in their own modules.
// - Every other app shows what one feature (or one more component) costs on top of the plain
//   styled Input.
// - Each block app (block-<name>.tsx) imports one block of @tv-ui/block: it may contain only that
//   block's modules and those of the blocks it is built from (BLOCK_DEPS), and no opt-in Input
//   module. block-root-hero imports the hero from the package root, to show the root tree-shakes the same.
//   An opt-in module of a block (pointer-seek, search/keyboard, search/filters, card/shimmer, card/marquee, hero/button,
//   hero/parts, hero/portrait, hero/slides, hero/video) may appear only in the app named after it (block-player-controls-pointer-seek,
//   block-search-keyboard, block-search-filters, block-card-shimmer, block-card-marquee, block-hero-button,
//   block-hero-parts, block-hero-portrait, block-hero-slides, block-hero-video, which may also hold hero/button
//   for its mute button), and a
//   block's scroll bar only in a block app named <block>-scroll-bar.
// - plain-viestack is the plain styled Input on @tv-ui/adapter-viestack: it holds none of that adapter's
//   extensions (one opt-in subpath each) and is held to the baseline too. Each viestack-<name> app adds
//   one extension and measures it against plain-viestack; the rules that keep an extension in the app
//   named after it read the name without its `viestack-` prefix.
//
// - The app-* apps measure @tv-ui/app: its shared start, its frame, its router and the whole default
//   setup on each adapter (app-solidtv, app-viestack). They are held to the baseline too; no other app may hold its code.
//
// Run `pnpm build` first. `--write` records the current sizes of the plain apps, block-search, block-hero and the app-* apps as the baseline.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";
import { solidJsx } from "../rolldown.shared.js";

const dir = fileURLToPath(new URL("./size/", import.meta.url));
const baselineFile = fileURLToPath(new URL("./size-baseline.json", import.meta.url));
const write = process.argv.includes("--write");
// Paths of the opt-in feature modules, in the packages' dist: the Input's features, the Select's
// search, the Keyboard's opt-in layouts, the components a plain Input app does not import, their
// core helpers (grid editing too), the icon set, the loop clock, the scroll bar (its folder in core, base
// and component, and the adapter's scroll, drag-scroll and touch modules), the adapter's focus reveal (reveal, view) and the adapter's image and motion modules. The overlay components
// (dialogs, sheets, popovers, tooltips, notifications) and what they share count as features too: an
// app that does not use one must not ship any of them. So do the navigation components (a folder in
// base and component, a file in core), and @tv-ui/app (the app setup), which only the app-* apps import.
const FEATURE =
  /\/(input\/(context-menu|touch-menu|edit-menu|tokens)|select\/search|number-input\/scrub|number-scrub|scroll-bar|keyboard\/layouts|keyboard-layouts|edit-commands|text-tokens|image|icon|icons|avatar|badge|tag|label|highlight|carousel|grid-layout|grid-edit|progress|spinner|skeleton|shimmer|motion|alert|empty|overlay|dialog|alert-dialog|sheet|popover|tooltip|notification|toast|focus-mask|marquee|link|split-pane|collapsible|color-picker|tree-view|live-texture|overscroll|ad-slot)\/|\/dist\/(icon|avatar|badge|highlight|highlight-mark|image|carousel|grid)\.js$|\/(progress|loop|motion|marquee|feedback|scroll|drag-scroll|gesture-debug|touch|focus-entry|focus-visible|fixed-focus|mask-slide|scroll-past-end|scroll-margin|spring-scroll|overscroll|truncate|text-skeleton|live-viewport|live-texture|desktop|pointer-target|gestures|page-place|zoom-pan)\.js$|\/adapter-solidtv\/dist\/(reveal|view)\.js$|\/adapter-viestack\/dist\/(overlay|focus-scope|clipboard|paste-files|hover|right-click|reveal)\.js$|\/adapter-(solidtv|viestack)\/dist\/links\.js$|\/dist\/(tabs|pagination|stepper|menu|sidebar|navigation)\/|\/core\/dist\/(tabs|pagination|stepper|menu|popup|tree|focus-group|split-pane|collapsible|color-picker)\.js|\/(packages|@tv-ui)\/app\/dist\//;
// Paths of components a plain app does not use: their modules must be shaken out.
const UNUSED = /\/(radio|slider|rating|select|number-input|otp-input|keyboard)\/|\/core\/dist\/(range|slider|choice|select|number|otp|keyboard)\.js$|\/component\/dist\/theme\/desktop\.js$/;
// The opt-in keyboard layouts: only an app named keyboard-<something> may hold them (keyboard.tsx,
// with the default layouts only, must not).
const KEYBOARD_LAYOUTS = /\/(keyboard\/layouts|keyboard-layouts)\//;
// Icon code (the Icon component, the icon set, the keyboard's icon plug-in): a keyboard app holds it
// only when it imports a layout with icons or the plug-in (keyboard-grid, keyboard-all-layouts).
const ICON_CODE = /\/base\/dist\/icon\/|\/core\/dist\/icons\/|\/keyboard\/icons\//;
// The adapter's drag scrolling: only an app named after it (drag-scroll), and those that ride beside it
// (overscroll, pull-to-refresh), may hold it; a scroll bar
// without `drag` must not.
const DRAG_SCROLL = /\/adapter-(solidtv|viestack)\/dist\/drag-scroll\.js$/;
// The adapter's touch extension: only an app named for it (ending in -touch) may hold it.
const TOUCH = /\/adapter-(solidtv|viestack)\/dist\/touch\.js$/;
// The adapter's nearest-visible focus entry: only the app named for it (focus-entry) may hold it.
const FOCUS_ENTRY = /\/adapter-(solidtv|viestack)\/dist\/focus-entry\.js$/;
// The adapter's focus-visible extension: only the app named for it (focus-visible) may hold it.
const FOCUS_VISIBLE = /\/adapter-(solidtv|viestack)\/dist\/focus-visible\.js$/;
// The focus mask and the adapter's fixed focus: only the apps named for them (fixed-focus, focus-mask,
// block-rail-focus-mask) may hold them; a List or a rail without them must not.
const FIXED_FOCUS = /\/adapter-(solidtv|viestack)\/dist\/(fixed-focus|mask-slide)\.js$|\/list\/focus-mask\//;
// Scrolling past the end, on top of fixed focus: only the apps named for it (scroll-past-end,
// viestack-scroll-past-end) may hold it; an app with fixed focus alone must not.
const SCROLL_PAST_END = /\/adapter-(solidtv|viestack)\/dist\/scroll-past-end\.js$/;
// Scroll margins (a List's `scrollMargin`), with their math in core: only the apps named for them
// (scroll-margin, viestack-scroll-margin) and the starts' defaults may hold them. The spring scroll
// apps may hold the core's math alone (`keepInMargin`: a grid's row kept in the page's margins), never
// the adapter's extension.
const SCROLL_MARGIN = /\/adapter-(solidtv|viestack)\/dist\/scroll-margin\.js$|\/core\/dist\/scroll-margin\.js$/;
const SCROLL_MARGIN_MATH = /\/core\/dist\/scroll-margin\.js$/;
// The adapter's spring scroll and its math: only the apps named for it (spring-scroll, viestack-spring-scroll) may hold them.
const SPRING_SCROLL = /\/adapter-(solidtv|viestack)\/dist\/spring-scroll\.js$|\/core\/dist\/spring-scroll\.js$/;
// Overscroll (the rubber band past a list's ends) and its math: only the apps named for it (overscroll, viestack-overscroll) may hold them.
const OVERSCROLL = /\/adapter-(solidtv|viestack)\/dist\/overscroll\.js$|\/core\/dist\/overscroll\/index\.js$/;
const OVERSCROLL_MATH = /\/core\/dist\/overscroll\/index\.js$/;
// Pull to refresh (the component, the adapter's extension and their math): only the apps named for it
// (pull-to-refresh, viestack-pull-to-refresh) may hold it; they may hold overscroll's math in core (its
// rubber band and spring), never the overscroll extension.
const PULL_TO_REFRESH = /\/adapter-(solidtv|viestack)\/dist\/pull-to-refresh\.js$|\/(core|base|component)\/dist\/pull-to-refresh\//;
// The swipe pad (a touch pad whose swipes are steps): only the app named for it (swipe-pad) may hold it.
const SWIPE_PAD = /\/(core|base|component)\/dist\/swipe-pad\//;
// The swipe row (a row dragged aside to show an action): only the app named for it (swipe-row) may hold it.
const SWIPE_ROW = /\/(core|base|component)\/dist\/swipe-row\//;
// Line breaks in scripts without spaces (core's rules, each adapter's extension): only line-breaks and viestack-line-breaks.
const LINE_BREAKS = /\/(core\/dist\/line-break\/|adapter-(solidtv|viestack)\/dist\/line-breaks\.js$)/;
// The adapter's truncate extension (text cut after every character that fits before the ellipsis):
// only the apps named for it (truncate, viestack-truncate) and the app-* defaults may hold it.
const TRUNCATE = /\/adapter-(solidtv|viestack)\/dist\/truncate\.js$/;
// The adapter's text skeleton extension (bars in the place of text not drawn yet): only the apps named for it
// (text-skeleton, viestack-text-skeleton) may hold it; @tv-ui/app's starts do not turn it on.
const TEXT_SKELETON = /\/adapter-(solidtv|viestack)\/dist\/text-skeleton\.js$/;
// The adapter's links extension: only the apps named for it (links, viestack-links) and the Link apps
// built on it (link-menu, link-status) may hold it; a Link without it must not.
const LINKS = /\/adapter-(solidtv|viestack)\/dist\/links\.js$/;
// A Link's menu and the link chip: each only in the app named for it (link-menu, link-status).
const LINK_MENU = /\/link\/menu\//;
const LINK_STATUS = /\/link\/status\//;
// The FPS counter (`@tv-ui/app/fps`) and its frame meter in core: only the app named for it (app-fps)
// may hold them; the app-* defaults must not.
const FPS = /\/app\/dist\/fps\.js$|\/core\/dist\/fps\.js$/;
// The adapter's desktop extension and what both share of it in base (a held cursor, the input method
// beside the caret, global key scopes): only desktop and viestack-desktop may hold it.
const DESKTOP = /\/adapter-(solidtv|viestack)\/dist\/desktop\.js$|\/base\/dist\/host\/desktop\.js$/;
// The adapter's pointer-target extension (a press on a box that is no focusable, a dialog's title
// region): only pointer-target and viestack-pointer-target may hold it.
const POINTER_TARGET = /\/adapter-(solidtv|viestack)\/dist\/pointer-target\.js$/;
// The adapter's gestures extension (every finger of a pinch, the mouse and the wheel on a box): only
// gestures and viestack-gestures may hold it.
const GESTURES = /\/adapter-(solidtv|viestack)\/dist\/gestures\.js$/;
// The adapter's page-place extension and what both share of it in base (where a node shows on the
// page, for a DOM element laid over the canvas): only page-place, viestack-page-place and ad-slot may hold it.
const PAGE_PLACE = /\/adapter-(solidtv|viestack)\/dist\/page-place\.js$|\/base\/dist\/host\/page-place\.js$/;
// The arrows by what is drawn, their rules in base and their arithmetic in core: only the apps named for them (arrows,
// viestack-arrows) and the starts' defaults may hold them.
const ARROWS = /\/adapter-(solidtv|viestack)\/dist\/arrows\.js$|\/base\/dist\/host\/arrows\.js$/;
// The focus test and the stage it runs on: for development, in no app.
const FOCUS_TEST = /\/focus-test(\/|\.js$)|\/adapter-viestack\/dist\/headless\.js$/;
// An ad slot (AdSlot, its providers): only ad-slot may hold it.
const AD_SLOT = /\/(base|component)\/dist\/ad-slot\//;
// The app's right-click menu (ContextMenu): only page-context-menu may hold it (an Input's own is `input/context-menu`).
const PAGE_CONTEXT_MENU = /\/(base|component)\/dist\/context-menu\//;
// The Picture Viewer block and its zoom and pan arithmetic in core: only block-picture-viewer may hold them.
// It may also hold core's truncate.js: its hint wraps with `wrapText` on a narrow stage.
const PICTURE_VIEWER = /\/block\/dist\/picture-viewer\/|\/core\/dist\/zoom-pan\.js$/;
// Live resize (`live-viewport`): only live-viewport, viestack-live-viewport and app-viewport may hold it.
const LIVE_VIEWPORT = /\/adapter-(solidtv|viestack)\/dist\/live-viewport\.js$/;
// Live pixels in a box (the LiveTexture component and the adapters' `live-texture`): only live-texture
// and viestack-live-texture may hold them.
const LIVE_TEXTURE = /\/live-texture\/|\/adapter-(solidtv|viestack)\/dist\/live-texture\.js$/;
// A frosted box (the Backdrop component, and the adapters' `backdrop` extension): only backdrop and
// viestack-backdrop may hold it (a nav rail is given the component by the app).
const BACKDROP = /\/(base|component)\/dist\/backdrop\//;
const BACKDROP_EXTENSION = /\/adapter-(solidtv|viestack)\/dist\/backdrop\.js$/;
// Reactive viewport tracking (`@tv-ui/app/viewport`): only app-viewport may hold it.
const APP_VIEWPORT = /\/app\/dist\/viewport\.js$/;
// The pixel ratio and the pinch followed (`@tv-ui/app/pixel-ratio`): only app-viewport (createViewport
// uses it) and app-pixel-ratio may hold it.
const PIXEL_RATIO = /\/app\/dist\/pixel-ratio\.js$/;
// NumberInput horizontal drag-to-scrub: only number-input-scrub may hold it; plain number-input must not.
const NUMBER_SCRUB = /\/number-input\/scrub\/|\/core\/dist\/number-scrub\//;
// A dialog's drag to close: only the app named for it (dialog-drag) may hold it; a Dialog, an
// AlertDialog or a Sheet without `drag` must not.
const DIALOG_DRAG = /\/dialog\/drag\//;
// A dialog's eased height: only the app named for it (dialog-resize) may hold it; a Dialog without
// `resize` must not.
const DIALOG_RESIZE = /\/dialog\/resize\//;
// A scrolling panel's fade under its title: only the app named for it (dialog-header-fade) may hold it.
const HEADER_FADE = /\/dialog\/header-fade\//;
// The Tabs' sliding indicator: only the app named for it (tabs-indicator) may hold it; a Tabs bar
// without `indicator` must not.
const TABS_INDICATOR = /\/tabs\/indicator\//;
const LIVE_THEME = /\/theme\/live\//;
// The app's languages (`@tv-ui/app/i18n`): only app-i18n may hold it.
const APP_I18N = /\/app\/dist\/i18n\.js$/;
// The Back button of a screen with no menu bar (`@tv-ui/app/back-button`): only app-back-button may hold it.
const APP_BACK_BUTTON = /\/app\/dist\/back-button\.js$/;
// Growth of a plain app that still counts as noise: 1% of its baseline. The plain Input carries the
// extension point itself (the `extensions` loop, the props an extension adds to the focusable, the
// paste data argument, a caret blink that follows its prop); every feature lives in its own module.
const NOISE = 0.01;
// The apps held to scripts/size-baseline.json: the plain apps, the search block with its default
// keyboard (another keyboard is the opt-in search/keyboard module), and @tv-ui/app's setups (app-*).
const BUDGETED = /^(plain-|block-search$|block-hero$|app-)/;
// How many bytes the plain hero's minified code may grow past its baseline: the hooks its opt-in parts
// (slides, portrait, video) use. The minified size is the same on every machine, unlike gzip's.
const HERO_MIN_NOISE = 16;
// The apps whose defaults are the adapter's pointer extensions (drag, touch, focus entry, focus visible):
// they may hold them without being named after each.
const DEFAULTS = /^app-(solidtv|viestack)$/;
// The folders of @tv-ui/block's dist each block may pull in: itself, the blocks it is built from,
// and the internal shared helpers.
const BLOCK_DEPS = {
  card: ["card"],
  rail: ["rail", "card"],
  "continue-watching": ["continue-watching", "rail", "card"],
  "rank-rail": ["rank-rail", "rail", "card"],
  hero: ["hero", "card"],
  grid: ["grid", "card"],
  "top-nav": ["top-nav"],
  "side-nav": ["side-nav"],
  "nav-layout": ["nav-layout", "top-nav", "side-nav"],
  "nav-layout-rail": ["nav-layout", "top-nav", "side-nav"],
  "nav-layout-drawer": ["nav-layout", "top-nav", "side-nav"],
  "title-detail": ["title-detail", "card"],
  episodes: ["episodes", "card"],
  "player-controls": ["player-controls"],
  keyboard: ["keyboard"],
  search: ["search", "grid", "keyboard", "card"],
  "profile-picker": ["profile-picker"],
  "settings-list": ["settings-list"],
  states: ["states", "card"],
  // Opt-in: in no other block's list, so a block that imported a skeleton would fail here.
  skeleton: ["skeleton", "card"],
  "root-hero": ["hero", "card"],
  "player-controls-pointer-seek": ["player-controls"],
  "search-keyboard": ["search", "grid", "keyboard", "card"],
  "search-filters": ["search", "grid", "keyboard", "card"],
  "rail-scroll-bar": ["rail", "card"],
  "rail-focus-mask": ["rail", "card"],
  "card-shimmer": ["card"],
  "card-marquee": ["card"],
  "hero-button": ["hero", "card"],
  "hero-parts": ["hero", "card"],
  "hero-portrait": ["hero", "card"],
  "hero-slides": ["hero", "card"],
  "hero-video": ["hero", "card"],
  "picture-viewer": ["picture-viewer"],
  // Opt-in: in no other block's list (the rail and the grid use the shared window itself).
  "item-window": ["item-window"],
};
// What the opt-in search filters bring: the Tabs (base, styled, core), allowed only in block-search-filters.
const TABS_CODE = /\/dist\/(tabs|navigation)\/|\/core\/dist\/(tabs|focus-group)\.js$/;
// Opt-in modules inside a block: absent from every block app but the one named after it.
const BLOCK_OPT_IN = /\/block\/dist\/(?:player-controls\/(pointer-seek)|search\/(keyboard|filters)|card\/(shimmer|marquee)|hero\/(button|parts|portrait|slides|video)|nav-layout\/(rail|drawer))\//;
// What a block's scroll bar brings (the bar, the adapter's scroll module, the reduced-motion check):
// allowed only in a block app named <block>-scroll-bar.
const SCROLL_BAR_CODE = /\/scroll-bar\/|\/adapter-solidtv\/dist\/(scroll|motion|reveal|view)\.js$|\/base\/dist\/motion\//;
// What the card's opt-in shimmer brings (the base Skeleton, its frame loop, the reduced-motion check):
// allowed only in block-card-shimmer.
const SHIMMER_CODE = /\/block\/dist\/card\/shimmer\/|\/base\/dist\/(skeleton|motion)\/|\/core\/dist\/loop\.js$/;
// What the card's opt-in title marquee brings (the Marquee, its clock, the reduced-motion and
// focus-visible checks): allowed only in block-card-marquee.
const MARQUEE_CODE = /\/block\/dist\/card\/marquee\/|\/(base|component)\/dist\/marquee\/|\/base\/dist\/motion\/|\/core\/dist\/(marquee|loop|steady-clock)\.js$/;
// The icon code the hero's button and chips bring (the Icon component, base and styled, and the icons they draw):
// allowed only in block-hero-button and block-hero-parts.
const ICON_CODE_ANY = /\/(base|component)\/dist\/icon\/|\/core\/dist\/(icons\/|icon\.js$)/;
// `svgDataUrl`, which the rank rail draws its numbers with: no icon and no Icon component.
const SVG_URL = /\/core\/dist\/icon\.js$/;
const BLOCK_MODULE = /\/block\/dist\/(?:([^/]+)\/)?[^/]+\.js$/;

async function measure(file) {
  const bundle = await rolldown({
    input: dir + file,
    external: (id) => /^(solid-js|@solidjs|@solidtv|@lightningjs|@vie-stack|@js-stack)(\/|$)/.test(id),
    plugins: [solidJsx()],
    logLevel: "silent",
  });
  const { output } = await bundle.generate({ format: "esm", minify: true });
  await bundle.close();
  const chunk = output.find((o) => o.type === "chunk" && o.isEntry);
  const code = output
    .filter((o) => o.type === "chunk")
    .map((o) => o.code)
    .join("\n");
  const modules = output.filter((o) => o.type === "chunk").flatMap((o) => o.moduleIds ?? Object.keys(o.modules ?? {}));
  return { min: Buffer.byteLength(code), gzip: gzipSync(code, { level: 9 }).length, modules, entry: chunk?.fileName };
}

const apps = readdirSync(dir)
  .filter((f) => /\.[jt]sx?$/.test(f))
  .sort((a, b) => Number(!a.startsWith("plain-")) - Number(!b.startsWith("plain-")) || a.localeCompare(b));
const baseline = (() => {
  try {
    return JSON.parse(readFileSync(baselineFile, "utf8"));
  } catch {
    return {};
  }
})();
const results = {};
const errors = [];
for (const file of apps) {
  const name = file.replace(/\.[jt]sx?$/, "");
  const r = await measure(file);
  results[name] = r;
  // A viestack-<name> app is held to the rules of <name>: the extension it is named after is its own.
  const feature = name.replace(/^viestack-/, "");
  if (name.startsWith("block-")) {
    const block = name.slice("block-".length);
    const allowed = new Set([...(BLOCK_DEPS[block] ?? []), "shared"]);
    if (!BLOCK_DEPS[block]) errors.push(`${name}: add "${block}" to BLOCK_DEPS in scripts/size-check.mjs`);
    const paths = r.modules.map((m) => m.replaceAll("\\", "/"));
    const blocks = paths.map((m) => BLOCK_MODULE.exec(m)).filter(Boolean);
    if (blocks.length === 0) errors.push(`${name} contains no @tv-ui/block module: is the package built?`);
    const extra = blocks.filter((m) => !allowed.has(m[1] ?? "index")).map((m) => m[0]);
    if (extra.length) errors.push(`${name} contains other blocks' modules:\n    ${extra.join("\n    ")}`);
    const optIn = paths.filter((m) => {
      const hit = BLOCK_OPT_IN.exec(m);
      // The hero's video brings its mute button: a round hero button.
      if (block === "hero-video" && hit?.[4] === "button") return false;
      return hit && !block.endsWith(`-${hit[1] ?? hit[2] ?? hit[3] ?? hit[4] ?? hit[5]}`);
    });
    if (optIn.length) errors.push(`${name} contains an opt-in block module it does not import:\n    ${optIn.join("\n    ")}`);
    const bar = block.endsWith("-scroll-bar");
    // The opt-in search keyboard's app imports a layout of its own.
    const layouts = name === "block-search-keyboard";
    // The opt-in search filters are a styled Tabs bar.
    const tabs = name === "block-search-filters";
    // A focus mask brings the adapter's fixed focus (with its reveal) and the reduced-motion check.
    const mask = block.endsWith("-focus-mask");
    const shimmer = name === "block-card-shimmer";
    const marquee = name === "block-card-marquee";
    // The hero's button and chips (in its parts) draw the kit's icons, and so do the video's mute button and the nav rail's toggle.
    const heroIcons = name === "block-hero-button" || name === "block-hero-video" || name === "block-hero-parts" || name === "block-nav-layout-rail" || name === "block-nav-layout-drawer";
    // The Picture Viewer draws the kit's icons (the arrows, its close button), reads a finger's touches
    // with the drag's arithmetic (core's scroll-bar) and follows reduced motion.
    const viewer = name === "block-picture-viewer";
    // The nav rail follows reduced motion (base's motion module).
    const rail = name === "block-nav-layout-rail";
    // The nav drawer is the styled Sheet (its overlay, dialog and motion, the panel's text cut).
    const navDrawer = name === "block-nav-layout-drawer";
    const SHEET_CODE = /\/(core|base|component)\/dist\/(overlay\/|dialog\/|sheet\/|motion\/|truncate\.js$)/;
    // The pages' placeholders are a folder named as the base Skeleton's is.
    const places = name === "block-skeleton";
    const leaked = paths.filter((m) => FEATURE.test(m) && !(places && m.includes("/block/dist/skeleton/")) && !(bar && SCROLL_BAR_CODE.test(m)) && !(layouts && KEYBOARD_LAYOUTS.test(m)) && !(tabs && TABS_CODE.test(m)) && !(shimmer && SHIMMER_CODE.test(m)) && !(marquee && MARQUEE_CODE.test(m)) && !(heroIcons && ICON_CODE_ANY.test(m)) && !(name === "block-rank-rail" && SVG_URL.test(m)) && !(viewer && (ICON_CODE_ANY.test(m) || /\/core\/dist\/(scroll-bar\/|zoom-pan\.js$|truncate\.js$)|\/base\/dist\/motion\//.test(m))) && !(rail && /\/base\/dist\/motion\//.test(m)) && !(navDrawer && SHEET_CODE.test(m)) && !(mask && (FIXED_FOCUS.test(m) || /\/adapter-solidtv\/dist\/(reveal|view)\.js$|\/base\/dist\/motion\//.test(m))));
    if (leaked.length) errors.push(`${name} contains opt-in Input modules:\n    ${leaked.join("\n    ")}`);
  }
  if (!feature.startsWith("drag-scroll") && feature !== "overscroll" && feature !== "pull-to-refresh" && !DEFAULTS.test(name)) {
    const drag = r.modules.filter((m) => DRAG_SCROLL.test(m.replaceAll("\\", "/")));
    if (drag.length) errors.push(`${name} contains drag scrolling it does not import:\n    ${drag.join("\n    ")}`);
  }
  if (!name.endsWith("-touch") && !DEFAULTS.test(name)) {
    const held = r.modules.filter((m) => TOUCH.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the touch extension it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "focus-visible" && !DEFAULTS.test(name)) {
    const held = r.modules.filter((m) => FOCUS_VISIBLE.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the focus-visible extension it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "focus-entry" && !DEFAULTS.test(name)) {
    const held = r.modules.filter((m) => FOCUS_ENTRY.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the focus-entry extension it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!/(fixed-focus|focus-mask|scroll-past-end)$/.test(name)) {
    const held = r.modules.filter((m) => FIXED_FOCUS.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the focus mask or fixed focus it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!name.endsWith("scroll-past-end")) {
    const held = r.modules.filter((m) => SCROLL_PAST_END.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains scrolling past the end it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!name.endsWith("scroll-margin") && !DEFAULTS.test(name)) {
    const held = r.modules.filter((m) => SCROLL_MARGIN.test(m.replaceAll("\\", "/")) && !(name.endsWith("spring-scroll") && SCROLL_MARGIN_MATH.test(m.replaceAll("\\", "/"))));
    if (held.length) errors.push(`${name} contains scroll margins it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!name.endsWith("spring-scroll")) {
    const held = r.modules.filter((m) => SPRING_SCROLL.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the spring scroll it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!name.endsWith("overscroll")) {
    const held = r.modules.filter((m) => OVERSCROLL.test(m.replaceAll("\\", "/")) && !(name.endsWith("pull-to-refresh") && OVERSCROLL_MATH.test(m.replaceAll("\\", "/"))));
    if (held.length) errors.push(`${name} contains overscroll it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!name.endsWith("pull-to-refresh")) {
    const held = r.modules.filter((m) => PULL_TO_REFRESH.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains pull to refresh it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "swipe-pad") {
    const held = r.modules.filter((m) => SWIPE_PAD.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the swipe pad it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "swipe-row") {
    const held = r.modules.filter((m) => SWIPE_ROW.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the swipe row it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "truncate" && feature !== "line-breaks" && !DEFAULTS.test(name)) {
    const held = r.modules.filter((m) => TRUNCATE.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the truncate extension it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "line-breaks") {
    const held = r.modules.filter((m) => LINE_BREAKS.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the line breaks it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "text-skeleton") {
    const held = r.modules.filter((m) => TEXT_SKELETON.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the text skeleton it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!/^(links|viestack-links|link-menu|link-status)$/.test(name)) {
    const held = r.modules.filter((m) => LINKS.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the links extension it does not import:\n    ${held.join("\n    ")}`);
  }
  for (const [rule, app] of [
    [LINK_MENU, "link-menu"],
    [LINK_STATUS, "link-status"],
  ]) {
    if (name === app) continue;
    const held = r.modules.filter((m) => rule.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains ${app} code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "app-fps") {
    const held = r.modules.filter((m) => FPS.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the FPS counter it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "live-viewport" && name !== "app-viewport") {
    const held = r.modules.filter((m) => LIVE_VIEWPORT.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains live-viewport code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "desktop") {
    const held = r.modules.filter((m) => DESKTOP.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains desktop code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "pointer-target") {
    const held = r.modules.filter((m) => POINTER_TARGET.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains pointer-target code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "gestures") {
    const held = r.modules.filter((m) => GESTURES.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains gestures code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "page-place" && name !== "ad-slot") {
    const held = r.modules.filter((m) => PAGE_PLACE.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains page-place code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "arrows" && !DEFAULTS.test(name)) {
    const held = r.modules.filter((m) => ARROWS.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the drawn arrows it does not import:\n    ${held.join("\n    ")}`);
  }
  const testing = r.modules.filter((m) => FOCUS_TEST.test(m.replaceAll("\\", "/")));
  if (testing.length) errors.push(`${name} contains the focus test, which is for development only:\n    ${testing.join("\n    ")}`);
  if (name !== "ad-slot") {
    const held = r.modules.filter((m) => AD_SLOT.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the ad slot it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "page-context-menu") {
    const held = r.modules.filter((m) => PAGE_CONTEXT_MENU.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the right-click menu it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "block-picture-viewer") {
    const held = r.modules.filter((m) => PICTURE_VIEWER.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the Picture Viewer it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "backdrop") {
    const ext = r.modules.filter((m) => BACKDROP_EXTENSION.test(m.replaceAll("\\", "/")));
    if (ext.length) errors.push(`${name} contains the backdrop extension it does not import:\n    ${ext.join("\n    ")}`);
    const held = r.modules.filter((m) => BACKDROP.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains backdrop code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (feature !== "live-texture") {
    const held = r.modules.filter((m) => LIVE_TEXTURE.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains live texture code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "app-viewport") {
    const held = r.modules.filter((m) => APP_VIEWPORT.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains reactive viewport code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "app-viewport" && name !== "app-pixel-ratio") {
    const held = r.modules.filter((m) => PIXEL_RATIO.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains pixel ratio tracking it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "number-input-scrub") {
    const held = r.modules.filter((m) => NUMBER_SCRUB.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains number scrub code it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "tabs-indicator") {
    const held = r.modules.filter((m) => TABS_INDICATOR.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the tabs indicator it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "app-i18n") {
    const held = r.modules.filter((m) => APP_I18N.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the language switch it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "app-back-button") {
    const held = r.modules.filter((m) => APP_BACK_BUTTON.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the Back button it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "theme-live") {
    const held = r.modules.filter((m) => LIVE_THEME.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the live theme it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "dialog-drag") {
    const held = r.modules.filter((m) => DIALOG_DRAG.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains drag to close it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "dialog-header-fade") {
    const held = r.modules.filter((m) => HEADER_FADE.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the dialog's header fade it does not import:\n    ${held.join("\n    ")}`);
  }
  if (name !== "dialog-resize") {
    const held = r.modules.filter((m) => DIALOG_RESIZE.test(m.replaceAll("\\", "/")));
    if (held.length) errors.push(`${name} contains the eased dialog height it does not import:\n    ${held.join("\n    ")}`);
  }
  if (!name.startsWith("keyboard-") && name !== "block-search-keyboard") {
    const layouts = r.modules.filter((m) => KEYBOARD_LAYOUTS.test(m.replaceAll("\\", "/")));
    if (layouts.length) errors.push(`${name} contains opt-in keyboard layouts it does not import:\n    ${layouts.join("\n    ")}`);
  }
  if (name.startsWith("keyboard") && !/grid|all-layouts|icons/.test(name)) {
    const icons = r.modules.filter((m) => ICON_CODE.test(m.replaceAll("\\", "/")));
    if (icons.length) errors.push(`${name} contains icon code it does not use:\n    ${icons.join("\n    ")}`);
  }
  if (BUDGETED.test(name)) {
    const base = baseline[name];
    const budget = base && Math.round(base.gzip * NOISE);
    if (base && !write && r.gzip > base.gzip + budget) errors.push(`${name} grew from ${base.gzip} to ${r.gzip} bytes gzipped (noise is ${budget})`);
    if (base && !write && name === "block-hero" && r.min > base.min + HERO_MIN_NOISE)
      errors.push(`${name} grew from ${base.min} to ${r.min} bytes minified (at most ${HERO_MIN_NOISE}): put the code of an opt-in part in its own module`);
  }
  if (name.startsWith("plain-")) {
    const leaked = r.modules.filter((m) => FEATURE.test(m.replaceAll("\\", "/")) || UNUSED.test(m.replaceAll("\\", "/")));
    if (leaked.length) errors.push(`${name} contains opt-in feature or unused component modules:\n    ${leaked.join("\n    ")}`);
  }
}

// An app measures its cost against plain-component, or the app its first comment names
// (`// vs: plain-button`): the overlay apps have no Input, and an extension that builds on another
// (`scroll-past-end` on `fixed-focus`) is measured against that one's app.
const against = (file) => /\/\/ vs: ([\w-]+)/.exec(readFileSync(dir + file, "utf8"))?.[1] ?? "plain-component";
const files = Object.fromEntries(apps.map((f) => [f.replace(/\.[jt]sx?$/, ""), f]));
const rows = Object.entries(results).map(([name, r]) => {
  const vs = against(files[name]);
  const plain = results[vs];
  const base = baseline[name];
  const vsMain =
    BUDGETED.test(name) && base
      ? `${r.gzip - base.gzip >= 0 ? "+" : ""}${r.gzip - base.gzip} vs baseline ${base.gzip} (${(((r.gzip - base.gzip) / base.gzip) * 100).toFixed(2)}%)`
      : "";
  // A block app has no Input to compare with: list the block folders it holds instead.
  const held = name.startsWith("block-")
    ? `blocks: ${[...new Set(r.modules.map((m) => BLOCK_MODULE.exec(m.replaceAll("\\", "/"))?.[1]).filter(Boolean))].sort().join(", ")}`
    : "";
  const cost = held || (!name.startsWith("plain-") && plain ? `+${r.gzip - plain.gzip} over ${vs}` : "");
  return `${name.padEnd(22)} ${String(r.min).padStart(7)} B min ${String(r.gzip).padStart(6)} B gzip   ${vsMain || cost}`;
});
console.log(`Bundle sizes (kit code only; solid-js, @solidtv, @vie-stack and @js-stack external):\n  ${rows.join("\n  ")}`);

if (write) {
  const out = Object.fromEntries(
    Object.entries(results)
      .filter(([n]) => BUDGETED.test(n))
      .map(([n, r]) => [n, { min: r.min, gzip: r.gzip }]),
  );
  writeFileSync(baselineFile, JSON.stringify(out, null, 2) + "\n");
  console.log(`Baseline written to ${baselineFile}`);
}
if (errors.length) {
  console.error(`Size check failed:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
console.log("Size check passed: the plain apps hold no opt-in feature code, and each block app only its own blocks.");
