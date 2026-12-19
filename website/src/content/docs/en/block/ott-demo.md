---
title: OTT app
description: A runnable streaming app built from the blocks.
group: Block
order: 60
---

`apps/ott` in the repository is a small streaming app made from the blocks and the kit components, to see them together and to start an app from. It runs in a browser on a stage of 1920×1080 or more, scaled to cover the window and is driven by the keyboard's arrows, Enter and Escape (or Backspace) as a remote's Back, or by the mouse.

Try it on this site: the [OTT page](/apps/ott) shows the screens and the controls, and [the live preview](/apps/ott/preview/) runs the app.

## Run it

```sh
pnpm install
# http://localhost:5174
pnpm --filter ott dev
# static files in apps/ott/dist
pnpm --filter ott build
```

## Screens

| Screen | Blocks |
| --- | --- |
| Profiles | `ProfilePicker` |
| Home | `TopNav`, `HeroBanner`, `ContinueWatchingRail`, `ContentRail` |
| Movies, Series | `TopNav`, `CardGrid`, `LoadingState` |
| Title | `TitleDetail`, `EpisodeList`, `ContentRail` |
| Player | `PlayerControls` over a placeholder video (a backdrop and a clock) |
| Search | `SearchPanel` |
| Settings | `SettingsList`, `EmptyState` |

## How it is put together

- **Routes**: the app routes with `@solidjs/router` 2 (`createRouter` in `apps/ott/src/router.tsx`), one route per screen under the build's base: `/`, `/home`, `/movies`, `/series`, `/search`, `/settings`, `/title/:id`, `/watch/:id/:episode?` and `/message/:kind`. The browser's Back and Forward work, and a link to a screen can be shared or reloaded. The stage is a canvas with no links in it, so screens move with the router's `navigate`, through three helpers: `push` opens a screen over this one (a new history entry), `showSection` shows a top-bar section in its place, and `back` goes back.
- **Back**: a key handler at the root of the app turns Escape and Backspace into Back, unless a block handled it first. While the app has added history entries, Back is the browser's Back. On the entry the app was opened at (a shared link or a bookmark), it opens the screen's parent in its place, named by the route's `info.parent`: the player leads to the title, the title to Home. On Home and on the profiles, Back does nothing.
- **Focus**: each screen mounts with `autofocus` on its first control; the top bar and the content sit in a vertical `List`, so Up and Down move between them. Going back to a screen gives the focus back to the control that had it, such as the card you opened in a rail, already in place on the first frame, with no scroll or focus animation (`@tv-ui/app`'s focus memory, see [New app](/docs/new-app)).
- **Data** is made up: titles, synopses and people's names are invented, and the pictures are placeholder photos from Lorem Picsum, free to use under the Unsplash License. There are no real brands or logos. Home shows 24 titles with pictures of their own; Movies, Series and Search show 112 (56 movies and 56 series, eight rows of seven at 1920×1080), the others made up from two word lists and each showing the pictures of one of the 24, so the browser fetches no more pictures for them.
- **Player**: the video is a placeholder; the controls hide after three seconds without a key and come back on any key.

## Mouse and desktop

- **Pointer and keys** stay in step: moving the mouse puts the app in pointer mode, where hovering tints the background of the item under the pointer while the focus ring stays where the keys left it, and a click focuses and presses; an arrow key puts it back in key mode, hides the cursor and moves on from the focus. The mode is on `<html data-input="pointer|key">`.
- **Cursor**: as on a web page, the cursor is `pointer` over what a click presses (cards, buttons, tabs, toggles, the scroll bars), `grab` over the rest of a list that drags (the screen, a rail, a grid), `grabbing` while it drags, and the default arrow elsewhere. The kit sets it on the canvas; `@tv-ui/app`'s page CSS hides it in key mode with `cursor: none !important`.
- **Scrolling**: the app fills the window like a native app, and the browser page never scrolls: the stage is scaled to fit the window, the side the window has to spare makes the stage larger, and the canvas covers the window exactly (it starts again at the new size when the window is resized or zoomed). Everything scrolls inside the canvas. On a desktop browser only (a fine pointer that hovers, not a TV), the screen, each rail, the grids, the episodes and the settings have a [Scroll Bar](/components/scroll-bar) (`@tv-ui/app`'s default bar): it shows while the mouse is in use and hides in key mode. The wheel and the trackpad never reach the browser; they scroll what is under the pointer by pixels (a notch eases, a swipe follows the fingers), the innermost first: a sideways swipe or Shift with the wheel scrolls a rail, the up-and-down wheel the screen. Dragging a bar's thumb or clicking its track scrolls too. Focus stays put while the mouse scrolls. An arrow key then moves one step from the focus while its row still shows, even when the mouse scrolled its card out of the rail: Right goes to the card next to it, and the rail scrolls that one into view. The app's start adds the adapter's `nearestVisible` by default, so Down into a rail scrolled sideways lands on a card that shows, nearest the focus, with nothing scrolling back. And when the mouse or a finger scrolled the screen so the focused row is out of view, the next arrow focuses a row that shows in full, the one nearest the old row (the first at the top when the old row is above, the last at the bottom when it is below), in the focus's column on Movies and Series, and the screen does not jump back. A rail with no card in full view still gets its remembered card, scrolled into place. While the mouse or a finger is in use the focus ring hides (the adapter's `focusVisible`), and the next key shows it again where the key goes; hover keeps its look.
- **Every screen scrolls**: the app gives its bar once, as the default bar of `ScrollBarProvider` (in `@tv-ui/app`'s frame), and every block's list draws it ([Every screen scrolls by default](/components/scroll-bar)): Home, Movies, Series, Search and Settings scroll as one page under the top bar, a title's page scrolls over its backdrop, and the search results scroll beside the keyboard, by the wheel, the bar, a drag and a swipe, whenever they are taller than the window. A screen that fits does not move. Scrolled to its end, every page keeps below its last row the inset it keeps on its sides (64), by keys and pointer alike.
- **Touch**: anything with a touch screen (`hasTouch` from `@tv-ui/app`: touch points or a coarse pointer, never the user agent or the window's size) gets the adapter's `touch`: a phone, a tablet, and a laptop with a mouse and a touch screen, where the mouse and the finger both work, one after the other, without a reload. A swipe scrolls the list under it and glides on.
- **Player**: clicking or dragging on the timeline seeks, through the opt-in [`pointerSeek`](/blocks/player-controls#mouse-and-pointer); moving the mouse shows the controls.
- **Layout**: every screen lays out to the stage's size (`stage` from `@tv-ui/app`), so on a wide (21:9) or tall window the backdrops, the hero, the player and the nav bar reach every edge, rails run to the right edge, and the Movies, Series and Search grids add columns (cards keep at least their size, so they read the same from the sofa) and grow their cards a little so the columns fill the width between the insets: the space left of the first column is the space right of the last, at any window size. Movies and Series scroll as one page, like Home: the grid's rows sit in the screen's list (`CardGrid flat`), so the top bar and the heading scroll away with them under the one page scroll bar. The grids make only the rows near the view ([Rows made near the view](/blocks/grid#rows-made-near-the-view)): on a TV, Movies holds about 210 to 270 nodes instead of 490, and going back to a screen puts the focus on the card it had, its row made again and scrolled into view. Text keeps the theme's sizes, and the safe area stays `spacing.xl` (64) on each side. At 1920×1080 the screens are exactly the TV's.
- Resizing the window reloads the page, to lay the stage out at the new size: the renderer fixes its size when it starts. A TV never resizes and does no work for it.

## Publishing

The docs site publishes the app with it: the site's [apps gallery](/apps) lists it, the intro page is at `/apps/ott`, and the built app at `/apps/ott/preview/`. The site is served at `vie-stack.github.io/tv-ui`, so the app is at https://vie-stack.github.io/tv-ui/apps/ott/preview/. The org's homepage at `vie-stack.github.io` lists every vie-stack project, and its gallery at https://vie-stack.github.io/apps lists their apps; it sends the older `/apps/ott` and `/apps/ott/preview/` addresses to the app here. One build does both, as the Pages workflow runs it:

```sh
# The site and the app, built
BASE_PATH=/tv-ui \
  pnpm --filter "website..." build
```

- The website depends on the `ott` package, so the build makes the app first. `apps/ott/vite.config.js` reads the same `BASE_PATH` and builds the app for `<base>/apps/ott/preview/`. `OTT_BASE` sets another path. Without either, the app uses relative URLs and runs from any folder.
- The site's build copies `apps/ott/dist` into `website/dist/apps/ott/preview/`. It stops if the app was built for another path.
- A static host has no file at a screen's URL, such as `/apps/ott/preview/title/northern-line`. GitHub Pages serves the site's `404.html` there, and that page sends the browser back to the app with `?route=title/northern-line`. The app puts the URL back before the router reads it, so the router opens that screen.
