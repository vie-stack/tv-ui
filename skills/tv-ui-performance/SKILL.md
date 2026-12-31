---
name: tv-ui-performance
description: Keep an app built with tv-ui fast on a slow TV - page switches made in steps behind a skeleton, held arrows that never wait for a card, row and card reuse, what may run while keys keep coming, pages loaded ahead by time with skeletons at the end and retries, the build for an old browser, the costs found in profiles, and how to measure on a TV, on Chromium 53 and on a desktop. Use when building or changing a page, a row, a grid or a component that a TV draws, when the remote feels slow, when keys are lost, or before giving a performance number in a PR.
---

# Fast on a slow TV

The TV to keep in mind is a 2018 set with Chrome 53. It **drops a key** that comes while the one before
is still being handled, so a slow step does not feel slow, it loses keys. Two rules follow:

1. **Nothing heavy runs in a key's handler**, nor between the keys of a held arrow.
2. **Every answer to a key is on the next frame**, with the real content after it.

How focus, lists and windows work is in `tv-ui-focus-navigation`; the app's start in `tv-ui-new-app`;
keeping a feature out of apps that do not use it in `tv-ui-opt-in-features`; specs in `tv-ui-testing`.

Numbers marked **TV** were measured on that set, **C53** on Chromium 53 slowed down 4 times (see
Measure). "28 of 40" is how many keys of a held arrow, one every 100 ms, the page heard.

## Page switches

A page made whole in one go blocks for as long as all its cards take. **TV**: going back to Home took
5.6 to 6.3 s in one block; made in steps it takes 0.1 to 0.5 s.

- **The menu answers first**: set the chosen item at once, start the page after the frame that shows it.
- **Make the page in steps**: its frame, a skeleton of the first view, the rows in view, then the others,
  each in its own turn, the nearest to the focus first. Cards within a row come over steps too. Drop the
  steps of a page that was left.
- **A skeleton has the size of the content**: `@tv-ui/block/skeleton`, given the same layout props as the
  block, with the titles the app already knows; `railHeight` and `gridHeight` for a row not made yet.
  Nothing may move when the content comes (0 px on every page, **TV**). It stands still: no timer.
- **The last choice wins**: make the page hidden behind the one shown, keep the focus in the menu while
  keys keep coming, and let it go in once they rest. **TV**: 27 of 27 quick double choices. A hidden page
  takes no focus (`autofocus={false}` on `EmptyState` and `ErrorState` too).
- **Keep the page just left, hidden**, so Back makes nothing (same card, same pixel, 12 of 12, **TV**):
  `<nav.Frame screen={() => current}>` tells the focus memory which one shows. A page that waits longer
  gives back its far rows, and `keepLists` restores their scroll. Keep one, not all: each costs memory.
  Hide it with `hidden` (a `FocusScope`'s or a box's), never by moving it off the screen or under the shown
  one: @js-stack/renderer loads no picture and rasters no text in a hidden subtree (stack #37), and loads
  them when it shows. A page drawn under another, or a hidden one on an older renderer, keeps asking for
  pictures the full atlas evicts at once: 170 pictures asked for 32,523 times in three menu rounds on a
  48 MB TV budget. Count requests per URL with the page's and the image worker's network (CDP) when a
  page is kept.

tv-ui has no scheduler for the steps. LinkFim's (`app/src/work.ts`) is the pattern: one lane per page,
short steps after a frame within a time budget, and others that wait until the remote rests.

## Held arrows

- **Focus goes on through what is not made yet.** A row out of view is a box of its height; a skeleton
  takes the focus on a `CardPlace`; a windowed block has its own stand-ins. Never make a row because the
  focus reached it. **TV**, Home right after launch: 16 of 40 keys before, 40 of 40 now.
- **Reuse, never remount.** `ContentRail` and `CardGrid` move a card or a row that left the view to the
  place coming in (`useRecycler`), and make a few spare ones while the focus rests (`reserve`). So a card
  reads its item through `slot()`, never once. `renderItem` turns the reuse off in a `CardGrid`.
  A `VirtualList` with `scrollMargin` reuses rows and their cards the same way, while its `children` reads
  `item()` where it is drawn; read once, each row is made anew. **TV**, held Down through 40 rows made anew
  whole: 9 to 14 frames a second, 43 to 44 in a `List`. It keeps 48 rows, so a page of that many is only
  scrolled by a held key once they are made.
- **What shows is never left for later.** Only what is off the screen is made in steps. A row given to a
  longer one needs that row's cards before it shows: made one by one then, the last ones were missing for
  0.4 to 0.6 s on a slowed desktop (`VirtualList` with `scrollMargin`; `pnpm held-keys` looks for it).
- **Where making a card is slow**, `CardGrid` shows the places of a row a key needs and makes only the card
  the focus lands on, the others between the keys. **C53**, Genres right after a switch: 27 to 31 of 40
  without it, 31 to 33 with it (at 5 times slower).
- **Who hears a key?** Each key's scroll and each change of "the focus moves" reach every row that reads them: 40 rows
  that each looked where their cards show took a held key at 30 a second from 60 to 33 frames. A row listens to its own
  list alone, and to the page only while something in it waits.
- **Making ahead in slices.** `VirtualList` with `scrollMargin` once made nine rows in one go right after the
  first frame: on a CPU 40 times slower no key was heard for over a second, and single presses had frames of
  300 ms. A slice is about a frame of work (3 cards, then look at the clock), runs in a task of its own after a frame was drawn, and
  waits for *any* key: a key held along a row must stop the page's making too, or 50 cards are made under it.
  Count the cards made in one task of the browser, not between two frames, to check it (`pnpm held-keys`).
- **Never work inside back-to-back animation frames.** Slices made in the frames of the adapter's `frames` left Chrome no gap to
  hand over a key: on a CPU 20 times slower the first held key was heard 0.65 s late, at 40 to 60 times 2 to 3.6 s, then all came
  at once. From the frame, set a timer and work there. Measure how late a key is heard (`performance.now()` less the event's
  `timeStamp`), on a page with the extensions apps have (`motion`): without `frames` the fault did not show. The exception: work
  a held key itself waits for, one row at most, since a timer may be held back many frames while keys come.
- **Several repeats of a held key may come before one frame.** Rows filled for each hold that frame up for rows no one sees:
  the next frame then has as many again to fill, and so on, in blocks of 0.5 to 2 s. `VirtualList` with `scrollMargin` does not hear
  a repeat until the next row is made, a slice a frame. Do not only fill once a frame: the focus runs on, and rows still drawn are taken
  for those ahead (a row showed another's cards).
- **Check with cards as heavy as an app's**, not only light ones: a gradient, a rounded picture from the network, a title under it,
  and the CPU slowed until a `List` starts as slowly as on the TV (80 times on a fast laptop). Light cards ran at 53 frames a
  second where an app's ran at 7. And count the cards made: any at all in a list that uses them again means one reads its item
  untracked as it is made (`shared.once`).
- **Nodes that do not show still cost.** `@js-stack/renderer` walks every node it may draw each time the drawing order
  changes, which a scrolled row does on each step: a page of 40 rows made whole walked thousands. Rows far from the view get
  alpha 0 (`leaveOut`), which keeps their place. And an `onLayout` for every card must compare numbers, not build objects
  and strings: it runs on every frame.
- **What a key held at once needs is made in the start.** The rows its first presses come to cost more to make than
  the frames of a slow TV leave free: made in slices under the key they took it from 40 frames a second to 7, in one go
  after the first frame they froze it. The first frame of a page has 12 rows, each with the cards that show; a larger `bufferSize` makes
  more, for a later start. A key held from the start past those rows drops frames: that is the trade, not a waste to find.
- **Ask for one layout, not one per node.** Under `@tv-ui/adapter-viestack` each node made with an `onLayout` asked for
  a flush of its own that read every other node: 157 cards cost 190 ms of a slowed start.
- **A short list needs no window.** On a cold start a slow browser first reads and compiles the window's code: a
  page of two rows took a third longer than in a `List` until it made them all at once.
- **Nothing else while keys keep coming**: no trimming or taking down of a hidden page, no next page added
  to a grid (it is laid out again). Ask for the data early, keep it aside, add it
  once the remote rests. A trim of a hidden Home cost 312 ms in the middle of a hold (**TV**). When it does
  run, do it in small steps: a few cards each, and after a frame, so a waiting key is heard first.
- **"At rest" means no key is held.** Keep it from keydown to keyup; a timer alone fires between the keys
  of a slow remote. Forget a key whose keyup never came.
- **Keep identities** (owner rule 10): items, rows and the arrays they come from. A value every card reads
  from its row is a memo of that value alone, or one appended page sets every style again.

## Scrolling

- One scroll target per key, trailing the focus by at most two places (`SCROLL_LAG`), or `maxLag` pixels
  with the `springScroll` extension. Then a row that shows is always among those kept made.
- `springScroll` keeps its speed from key to key, and one late frame moves it by at most
  `SPRING_SCROLL_MAX_STEP` ms of motion, so a stall is a small delay and not a jump.
- `fixedFocus` with `focusMask()` draws one ring that stays still while the cards move under it: no ring
  per card to animate. Scrolling moves one node; anything that sets a value per card per frame is wrong.

## Loading ahead

A row or grid read page by page must never make the remote, the wheel or a finger wait at its end while
pages are left.

- **Count from the farthest point**: the focus, or the last card in view, whichever is further. The wheel,
  a drag, touch with its glide and a bar scroll without moving the focus. Read the last card in view from
  the host: a rail's `listState(node).offset` in `onScroll` (it fires for a key's scroll, each pointer
  frame and a layout), a grid's `view(node, "vertical").end` (a grid a page scrolls has no offset of its
  own). Before the first scroll, take the first view's last card as the point: a jump from the focus to
  it reads as a flight and asks for pages nobody needs.
- **By time, not by a count of cards.** Keep what the point goes through while a page is asked for and
  added: its pace (items a second over the last second, over at least 250 ms so two keys are not a
  flight) times the time of an answer (a running average of the list's own, a guess before the first)
  plus the time to add it, plus a few cards. A held key at 50 ms is 20 cards a second; a fixed 6 cards
  ahead lasts 300 ms. A point that does not move asks for nothing.
- **Ask early, add late.** While keys keep coming, ask for twice that and keep the pages aside; add them
  only when fewer are left than the least that is needed, or once the remote rests. A page added lays a
  row out again and costs a slow TV a key.
- **No burst at start.** Ask for no later page of a row nobody is in: 30 rows asking for their second
  page at once are 30 requests and 30 pages of cards on a TV's heap. Once the remote rests, the row that
  holds the focus may get its next page; the others wait for the point to come.
- **Skeletons at the end.** If the end is reached all the same (a slow connection), cards of the same
  size and place stand after the last item while pages are left, and the focus and a held key go on
  through them. Keep the cards by place (the card at place `i` has id `i`, a placeholder its own), so
  the item that comes takes the same card: 0 px shift, the focus and the scroll stay. A grid whose page
  centres the focused row also needs a row's place below its last one, or the page moves when rows come.
  Add places past the first view a few at a time (a step each), never a page's twenty at once.
- **Retries by themselves.** A later page that fails keeps what the row has and shows no message: ask for
  it again after growing pauses (1, 3 and 9 s), then once each time the point nears the end, not more
  often than every few seconds. Never an endless loop. The first page's error is the screen's to show.
- **Measure** with trusted keys at 100 and 50 ms, the wheel, a drag and a touch flick, with answers
  delayed by 0, 300 and 1000 ms and one page failing: stops at the end and the longest, the shift in px
  when skeleton cards become cards, and the requests a page makes in its first 10 s, before and after.

## Old browsers

Chrome 53 runs `let`, `const`, destructuring, `for...of`, default parameters and spread, but its engine
compiles a function that uses them with a compiler whose code it throws away at the next value of another
shape. In one held arrow the renderer's `writeNode` was compiled 8 times, about 0.7 s in all (**C53**).

- Give such a TV its own build with `oldTv()` from `@tv-ui/app/old-tv` (see `tv-ui-new-app`). **C53**,
  Genres, the first hold after a rest: 28 and 30 of 40 without it, 39 three times with it; right after a
  switch 24 and 25, then 33 to 35. Not measured on the TV yet.
- It costs about 12% more script (438 to 493 KB for LinkFim, before gzip), so other devices do not get it.
- It must run after the minifier, which writes the short forms back.
- A function made a string to run elsewhere (the renderer's image worker) keeps its text: lowered, it
  called Babel's helpers, which the worker lacks, and every picture stayed blank. `pnpm old-tv` checks it.
- Do not write old syntax by hand in the sources for this.
- `oldTv()`'s polyfills (`OLD_TV_POLYFILLS`, in its build only) are for an app's libraries, and no app should
  pay for one elsewhere: the kit's shipped code calls no built-in newer than Chromium 53 (`queueMicrotask`, `globalThis`, `AbortController`, `.at`, `flat`/`flatMap`, `matchAll`,
  `Object.entries`/`values`/`fromEntries`, `padStart`, `trimStart`, `finally`, ...) and its CSS has no
  `inset` and no `dvh` without a `vh` before it. Use core's `compat` (`microtask`, `globalScope`,
  `padStart`, `matchAll`) or plain code (`arr[arr.length - 1]`, `[].concat(...rows)`, `Object.keys`).
  `pnpm legacy` (`scripts/legacy-check.mjs`, in CI after the build) fails on one in the built dist.

## What cards cost

A new row of 7 cards in LinkFim's grid: about 133 ms of script and 25 to 38 ms of frame (**TV** profile).
A reused row: about 59 ms to update, and 35 ms of frame.

| Part of the new row | ms |
| --- | --- |
| Setting up the effects of each box's style | 49 |
| Passing props through proxies (`omit`, spread) | 27 |
| The row, its list and its window | 19 |
| Cutting titles to fit (`truncate`, which measures) | 14 |
| Measuring titles that may move | 14 |

- **Keep a card to few boxes and few layers of props**: each box pays for its style's effects, and each
  wrapper that spreads or omits props pays again.
- **Measure text only when it is needed**: a `Marquee` measures its line only while it is `active`.
- **Effects and memos per card add up**: running them is 22 of the 59 ms of a reused row. Leave out those
  that only one state needs.
- **Keep a measure out of an effect that also reads look or place**: a Text's effect reads its color, alpha
  and place too, and every focus move or reused card reran its cut and measured the same title again (518
  cuts for 306 titles in one held Down). The adapter keeps the last cut and cuts again only when the text,
  width, `maxLines`, font or `truncate` changes. A size every card reads (a grid's columns, card width, row
  height) is a memo, not a getter through merged props.
- **Blank text on a page that opens is text waiting for its turn**: @js-stack/renderer rasters lines within a time per
  frame, and pictures and layout used it up first. LinkFim's old-TV build in headless Chrome slowed 8 times: a text on the
  screen stayed blank up to 304 ms as the app opened and 81 ms in a held Down; with a time of its own for text (stack PR
  #61) 30 and 19 ms, the frames as before. What is left shows as bars with the opt-in `textSkeleton(theme)`
  (`@tv-ui/adapter-<name>/text-skeleton`). A font is not the cause: the starts wait for it before the first frame, and
  `tvApp` preloads the web fonts under viestack so that wait is short.
- **Pictures, not script, were the cost of a held Down in a grid (TV trace, Chrome 53)**: 7 new posters a
  step, and a worker's request and the `blob:` decode both cost the page's main thread there (1.85 s of
  4.5 s). The renderer loads at most 6 pictures at once, the newest first, and never loads one that no node
  draws by its turn (stack PR #44): 26 of 40 keys became 40 of 40 in LinkFim's Genres grid on TV_KH.
- **On a phone, a new picture's upload and a new title's line were the cost of the first scroll** (a row
  shook only the first time, while its pictures came in; back over them it did not). In WebKit (iPhone
  emulation: 390x664, pixel ratio 3) a whole 1.7 MB card picture took 3 to 5 ms to upload and each text
  line drawn on the GPU 4 ms, read back on the main thread. `startVieStack` sets `touchRendererOptions()` on
  a touch screen: 512 KB of pictures a frame, a larger one cut in bands by the renderer's worker (cut on
  the main thread they cost ten times more) one a frame, and text drawn in memory in WebKit only (Chrome
  draws in memory more slowly). The renderer never decodes a picture larger than its file (a 780-pixel
  file drawn at 878 went up at 878). First pass right, 6 new cards: frames over 20 ms 15 to 6 (as many as a
  pass over loaded cards), frames with 4 ms of work or more 10 to 2, worst 7 to 4 ms, 10.4 to 8.2 MB.
  Throttled Chrome does not show the readback: measure in WebKit with the phone's viewport.
- **A picture that grows on screen is scaled, never resized.** @js-stack/renderer decodes a picture at its
  box's size (times the ratio), so a box whose `width` or `height` changes in each frame (a zoom, a growing
  card) asks for a new picture each frame and draws nothing, the skeleton under it, until one is in: the
  Picture Viewer's pinch went grey on a phone. Lay it out once and change its `scale`: the renderer draws the
  picture it has, scaled, and swaps in one at the drawn size once the scale rests and that one is whole.
- **Parts that show on demand are made when asked for** (a dialog: the first time it opens).
- **A fade or a scrim is one gradient quad** (a box's `colorEnd`), never a stack of see-through bands:
  the hero's three scrims were 36 boxes, each a node and a blend an old TV draws every frame, and now are
  four, with no banding.
- **A crossfade is two layers at most**: the hero's slides load the next picture under the one shown
  (never at alpha 0: a renderer asks for no picture of a box at alpha 0), then fade the shown one out
  over it (alpha on one box, a transition set when it is made) and drop it; a third picture waits. A picture drawn taller (`imageFit="width"`) is the same nodes, larger, never another layer.

## Measure

- **Send trusted keys by the clock** (`Input.dispatchKeyEvent` over the DevTools protocol, one every
  100 ms, without waiting for the answer), and count the `keydown`s the page hears. Waiting for each key
  hides every loss. Give also the longest gap between two frames.
- **A first hold is not a later one.** The old engine compiles in the first. With the same build: 26 and 27
  of 40 after 30 s of rest (**TV**), 40 of 40 after a warm-up of 40 Down and 41 Up (**C53**). Say which one
  a number is, measure both, and never compare one with the other: that once looked like a regression.
- **Also measure right after a switch**, while the rows still come in, and after another page was used.
- **Same machine, same slowdown, before and after, at least 3 runs each**, with every run given. One run
  moves by 2 or 3 keys.
- **Chromium 53 slowed down 4 times was close to the TV** in Genres: 27 and 28 of 40 where the TV gave 26
  and 27, and 20 to 23 where it gave 17 to 19. Use it to find a cause and to choose between fixes.
- **A desktop browser of today cannot show** the old engine's compiling: slowed down 40 or 80 times it
  showed no difference between builds the old one told apart. It does show long blocks, lost focus, moved
  pixels and wrong order. Neither shows the TV's GPU, image decoding or frame rate.
- **Frames of a whole page**: `node scripts/held-key-check.mjs --gpu` holds the arrows in a slowed Chrome of
  today, 40 times (at 6 both pages drew 60 frames a second), each page from a cold start in a new browser: a page
  opened again in a warm one hides what its first keys cost. It showed the gap between a List and a
  VirtualList that the TV showed. Look at how long the first key waits too: a page frozen before it hears a key
  has a fine frame rate once it moves. Set `--slow` so that List's own rate is the TV's: too slow hides the gain of
  work spread over the frames. Without the GPU the drawing is the slow part, and frame rates say nothing.
- **Find the cause by parts**: build the commits apart, and change one thing at a time. A trace of the
  engine's compiling (`--trace-opt --trace-deopt`) and a CPU profile tell where the time goes.
- **Heap**: after a garbage collection, once every row is made and after a few rounds through the pages. A
  page whose far rows are still missing looks light and is not.
- Give in the PR what was not measured on a TV.

## Checklist

A new page:

- [ ] The menu shows the choice on the next frame, and the page is made in steps.
- [ ] Its skeleton comes from `@tv-ui/block/skeleton` with the same layout constants; nothing moves.
- [ ] Leaving it drops its steps; Back shows it as it was.
- [ ] A held Down right after the switch goes on through its rows.

A new row or grid:

- [ ] It makes what is near the view, reuses it, and reads its item through `slot()`. A list whose rows the app
  draws gets that from `useItemWindow` (`@tv-ui/block/item-window`).
- [ ] A place not made yet takes the focus, and hands it over once made.
- [ ] More data does not rebuild what is there, and is added while the remote rests.
- [ ] Its next pages are asked for by time from the farthest of the focus and the last card in view, with
      skeleton cards at its end while pages are left, and a failed page tried again by itself.

A new component or a change to a card:

- [ ] No box, wrapper or effect more than it needs; nothing measured, timed or animated while it is idle.
- [ ] What only some cards use is opt-in (`tv-ui-opt-in-features`).
- [ ] A held arrow was measured before and after, first hold and later, and the numbers are in the PR.
