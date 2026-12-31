---
title: Blocks
description: Ready-made screen sections for TV and OTT apps, built from the styled kit.
group: Block
order: 0
---

`@tv-ui/block` is a set of screen sections an OTT app needs on almost every screen: a featured hero, rails of posters, card grids, a top or side menu, a title page with seasons and episodes, player controls, search with an on-screen keyboard, a profile picker, a settings list, and empty, error and loading states. Each block is a small, typed component built only from [Component](/components) controls, host components and theme tokens, so it takes the theme, the focus ring and the motion of the rest of the app, and runs on any [adapter](/docs/adapters).

Blocks are meant to be composed: a home screen is a `TopNav` above a `HeroBanner` and a vertical `List` of `ContentRail`s; a series page is a `TitleDetail` with an `EpisodeList` inside it. The [OTT app](/blocks/ott-demo) puts every block together: [try it live](/apps/ott).

## Install

```sh
pnpm add @tv-ui/block @tv-ui/component solid-js
```

That is all the kit needs. To draw, the app adds an [adapter](/docs/adapters) and sets it up at the root; see [Getting started](/docs/getting-started).

## Import only what you use

Every block is its own subpath, and the package has no side effects (`"sideEffects": false`), so an app pays only for the blocks it imports:

```tsx
import { ContentRail } from "@tv-ui/block/rail";
import { HeroBanner } from "@tv-ui/block/hero";
```

The package root re-exports everything (`import { ContentRail } from "@tv-ui/block"`) and tree-shakes to the same modules. The repository's size check (`pnpm size`) bundles one app per block and fails if a block pulls in another block it is not built from.

| Subpath | Blocks | Built from |
| --- | --- | --- |
| `@tv-ui/block/card` | `Card`, `Artwork` | |
| `@tv-ui/block/rail` | `ContentRail` | card |
| `@tv-ui/block/rank-rail` | [`RankRail`](/blocks/rank-rail): a top 10, each poster beside its large number | rail, card |
| `@tv-ui/block/continue-watching` | `ContinueWatchingRail` | rail, card |
| `@tv-ui/block/hero` | `HeroBanner` | card |
| `@tv-ui/block/grid` | `CardGrid` | card |
| `@tv-ui/block/top-nav` | `TopNav` | |
| `@tv-ui/block/side-nav` | `SideNav` | |
| `@tv-ui/block/title-detail` | `TitleDetail` | card |
| `@tv-ui/block/episodes` | `EpisodeList` | card |
| `@tv-ui/block/player-controls` | `PlayerControls` | |
| `@tv-ui/block/player-controls/pointer-seek` | `pointerSeek` (opt-in mouse seeking) | |
| `@tv-ui/block/keyboard` | `OnScreenKeyboard` | |
| `@tv-ui/block/search` | `SearchPanel` | grid, keyboard, card |
| `@tv-ui/block/profile-picker` | `ProfilePicker` | |
| `@tv-ui/block/settings-list` | `SettingsList` | |
| `@tv-ui/block/states` | `EmptyState`, `ErrorState`, `LoadingState` | card |
| `@tv-ui/block/picture-viewer` | [`PictureViewer`](/blocks/picture-viewer): pictures full screen, swiped, pinched and panned | |
| `@tv-ui/block/item-window` | [`useItemWindow`](/blocks/item-window): only the rows near the view made, in a long list whose rows the app draws (opt-in; not in the package root) | |
| `@tv-ui/block/skeleton` | [Page skeletons](/blocks/skeleton): placeholders with the exact places of the rail, the grid, the hero, the title page and search (opt-in; not in the package root) | card |

## Mouse and pointer

The blocks are made of Focusables, so the kit's [`usePointer`](/base/pointer) drives them with no block code: hovering shows a hover look and leaves the focus alone, a click focuses and presses like Enter, the vertical wheel steps like Up and Down and a sideways wheel like Left and Right. Pointer behaviour that needs code of its own, such as seeking on the player's timeline, is a separate subpath that an app imports only if it wants it.

## Sizes

Blocks lay out to the stage they are drawn on: without a `width` (and, for full-screen blocks, a `height`), they take the size the adapter reports through [`useViewport`](/base/host), which is 1920×1080 on a TV. An app whose stage grows with a wide or tall window (see the [OTT app](/blocks/ott-demo)) gets backdrops, rails and nav bars that reach every edge with no extra code; give a `width` to fit another area. Images cover their box: a backdrop on a wider or taller stage is cropped, never stretched. The size is read where a block is set up and does not change while it runs, so a TV does no work for it. Text sizes come from the theme's type scale and never grow with the stage; a big title (`display`) is `typography.lg` scaled by 1.6.

## Images

The host components have no image yet, so the cards, the hero and the title page draw an `Artwork`: a filled, rounded placeholder with a box carrying `src` on top. `@tv-ui/adapter-solidtv` draws that image; while it loads, the placeholder shows. Without an image, the placeholder shows the title instead.
