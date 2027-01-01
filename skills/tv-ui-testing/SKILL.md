---
name: tv-ui-testing
description: How to test tv-ui - Vitest from source, unit tests for core logic, base and styled components with the headless @tv-ui/adapter-test (mount, focus, keys, labels, tokens), the solidtv adapter harness, the adapter conformance suite in test/conformance.tsx, and the docs preview tests. Use when writing or fixing tests, when adding a component or a host capability, or when deciding what a change needs tested.
---

# Testing tv-ui

```bash
pnpm test                                      # every test (Vitest, from source: no build needed)
pnpm vitest run packages/base/src/tag          # one folder or file
pnpm vitest run website/src/previews           # the docs preview tests
pnpm vitest run --reporter=default            # also print the console output of passing tests
pnpm typecheck                                 # types, including the tests (from source: no build needed)
```

Vitest 4 hides the console of passing tests when an agent runs it. Use `--reporter=default` to see
Solid's dev warnings (a prop read outside a tracking scope, a style set twice) and count them.

`vitest.config.js` compiles Solid JSX with the same transform as the build (`solidJsx` from
`rolldown.shared.js`), uses Solid's client build (`browser` condition), and maps every
`@tv-ui/*` import and subpath to its `src`. Tests are found in
`packages/*/{src,test}/**/*.test.{ts,tsx}` and `website/src/**/*.test.{ts,tsx}`.

`pnpm rings` (after `pnpm build`; needs Chrome) draws focused white pictures over a dark page with both
renderers and reads the pixels: no darker line between a picture and its ring, drawn by a Card or a focus
mask, at 1080p and 720p, at rest, at fractions of a pixel and in every frame of a glide; and the ring as
wide as the theme says. `--zoom <folder>` saves the corners. Scenes: `scripts/ring/`. Use it for anything
headless tests cannot see about a ring or a picture's edge.

## What to test

Test behavior and contracts, not every prop. A component's tests cover:

- **Core**: the logic's branches and edge cases: empty, limits, wrapping, Unicode
  (`packages/core/src/number.test.ts`, `packages/core/src/range.test.ts`).
- **Base**: whether it takes focus, what OK and the other keys do, which states it sets
  (`$pressed`, `$disabled`), what it announces, controlled and uncontrolled state, disabled skips
  presses (`packages/base/src/tag/Tag.test.tsx`).
- **Component**: that the theme reaches the nodes: colors, sizes, radius, the focus look (the
  outer ring, `{ width, color, offset }`, or the focus fill and its text on a button-like control,
  and `scale` staying 1 on focus with the default themes: focused items never scale, owner rule 3), per variant, tone and size, read from `darkTheme` and never typed as literals
  (`packages/component/src/tag/Tag.test.tsx`).
- **Adapter**: that the real renderer gets what the kit asked for
  (`packages/adapter-solidtv/test/component-button.test.tsx`).

- **Derived lists**: a block or component that derives rows or items from data keeps their
  identity (owner rule 10). Test that appending data keeps the focused node the same node, still
  focused, with each list's `selected` unchanged.

Do not add tests that only restate a prop's value without any logic in between. One test per
behavior, with a name that says the behavior: `"removable: Delete or Backspace removes it; Enter
too when it does nothing else"`.

## Test file layout

- Next to the code: `packages/base/src/<name>/<Name>.test.tsx`,
  `packages/component/src/<name>/<Name>.test.tsx`, `packages/core/src/<topic>.test.ts`.
- Tests that cross components go in the package's `src` root: `packages/component/src/states.test.tsx`,
  `packages/component/src/navigation.test.tsx`.
- Adapter tests are in `packages/adapter-solidtv/test/`, named `base-<name>.test.tsx` or
  `component-<name>.test.tsx`.
- Imports: `vitest`, `mount` from `@tv-ui/adapter-test`, and the component from its relative
  file (`./Tag`). Base tests import host pieces from `../host`.

## The test adapter

`mount(ui)` renders with the headless adapter, runs pending updates and autofocus, and returns
`{ root, roots, host, dispose }`.

```tsx
import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Tag } from "./Tag";

test("a filter tag toggles with Enter and announces its state", async () => {
  const onPressedChange = vi.fn();
  const { root } = await mount(() => (
    <Tag label="Drama" onPressedChange={onPressedChange} />
  ));
  expect(root.kind).toBe("focusable");
  expect(root.label).toBe("Drama, not selected");
  root.focus();
  root.host.key("enter");
  expect(onPressedChange).toHaveBeenLastCalledWith(true);
  expect(root.states.has("$pressed")).toBe(true);
});
```

Nodes (`TestNode`, `packages/adapter-test/src/node.ts`):

- Read: `kind` (`"box"`, `"focusable"`, `"text"`, `"list"`, …), `get("color")` (the resolved
  style, states applied), `props`, `label`, `states`, `disabled`, `focusable`, `selected`,
  `children`, `text`, `find(pred)`.
- Act: `focus()`, `press()`, `click()`, `pointerDown/Move/Up`, `hover()`, `contextMenu()`,
  `move(direction)`, and `load()` / `fail()` for images.

Host (`TestHost`, `packages/adapter-test/src/adapter.ts`):

- `rightClick(x, y, node?)`: a right click no focusable took (`TestNode.contextMenu()` falls through to it), for
  the app's `ContextMenu`; it returns whether it was taken.
- `key("enter" | "up" | "down" | "left" | "right")` goes through the focus engine: Enter presses,
  arrows move in lists and bubble up the tree as a real engine does.
- `keyDown("Delete")`, `keyDown("Back")`, `type("abc")` send any key to the focused node.
- `focused()`, `spoken` (what was announced), `textInputs`, `pressOutside()`,
  `advance(ms)` (the clock, for timers and animations), `setReducedMotion(true)`, `images`.

After changing a signal outside an event, call `flush()` from `solid-js` before you read the
nodes again.

## The adapter-viestack suites on the DOM output

`TV_RENDERER=dom` (`pnpm test:dom`, run by CI after `pnpm test`) runs
`packages/adapter-viestack/test/conformance.test.ts` and `features.test.ts` again with the headless stage
made by `createDomRenderer` of `@js-stack/renderer/dom` (`packages/adapter-viestack/test/dom-stage.ts`, on
happy-dom, a root devDependency): `harness.ts` takes its root and `draw()`, which writes a frame and checks the
elements against the node tree, and `features.test.ts` sends its pointer and wheel events to the DOM root with
happy-dom's `Event`. A spec that passes on WebGL and fails there is a bug of the DOM output or of the spec's
probe, never a skip.

## The solidtv harness

`packages/adapter-solidtv/test/harness.tsx` exports `host(app, adapter?)` (renders with the real
`@solidtv/solid` and returns the root `ElementNode`), `hostRoot(app, adapter?)` (the same, plus
`dispose`: call it when the test renders many apps, as the preview tests do) and
`mountWithPointer(app, options)`. Pass an adapter built with `extendAdapter(solidtv, overlay, …)`
when the app needs extensions. Use it to check what reaches the renderer: `el.color`,
`el.style?.$focus`, `el.announce`, a node's `onEnter`. Each mount starts with nothing focused, so a
layer's opener is never a node left over from an earlier test.

In `mountWithPointer` the stubbed window stands in for the canvas too (`tagName: "CANVAS"`, a
`style`): the mouse events it receives carry it as their target, and `pointer.cursor()` reads the
cursor the pointer set on it ("" for the page's own). `packages/adapter-solidtv/test/cursor.test.tsx`
checks hover, disabled controls, keys, the scroll bar and drag-scroll's `grab` and `grabbing` with it.

In the feature suite, the solidtv probe's `layout()` (`flexLayout` in
`packages/adapter-solidtv/test/features.test.ts`, then the harness's `layout`) places a flex box's
children children first, after the box's start `padding`, so a box with no length takes its children's
(and both paddings) once theirs are known, as the renderer's flex layout does; a child
with no length (a text not measured yet) counts as 0, never `NaN`, which would leave every node under it
at no place the pointer can hit. Read a point to hover or click from `host().bounds(node)` after
`layout()`, not from `drawn`. A list's scroll moves the list's own `x` or `y`, which the harness places
only when the list is not a flex child: a spec that clicks a row after scrolling it puts the row in a
plain `Box` and calls `layout()` after the scroll, or the click lands on where the cards were.

`packages/adapter-solidtv/test/scroll.test.tsx` tests the `scroll` extension (wheel, trackpad,
Scroll Bar drag, chaining, `revealFocus`). It replaces `requestAnimationFrame` with a fake clock
(the extension's frame loop runs only when a test advances it) and gives each child an explicit
`y`, because the harness does not lay children out. The base `ScrollBar` tests use a fake
`HostScroll` instead (`packages/base/src/scroll-bar/ScrollBar.test.tsx`), and the scroll math is
plain core tests (`packages/core/src/scroll-bar/scroll-bar.test.ts`). The `scroll` member of the
host contract has no conformance spec: the test adapter has no layout to measure.
The scroll bar's look on each real adapter (5 pixels thick, the same size under hover and a drag,
the thumb's color per state) is the spec "scroll: the theme's bar is 5 pixels thick…" in
`test/features.tsx`, which reads a node's fill through the feature probes' `fill(node)`.

`page-scroll.test.tsx` checks the rule that every screen scrolls: a screen's page list with the
app's default bar (`ScrollBarProvider bar`, read with `useScrollBar`) scrolls by the wheel, a swipe
and the keys to the same end, with the side inset (64) below its last row; a page that fits never
moves; without a default bar (a TV) nothing is drawn. Block tests check what the block hands the bar
(`ScrollBarSlot`) and, for `CardGrid`, that the columns fill `width` with equal space on both sides.

`focus-entry.test.tsx` checks focus that lands without the arrows: Down into a rail the wheel
scrolled focuses its remembered card scrolled to where keys rest it (`auto`: at its start), focus
given to a far row scrolls the page and selects the row, an arrow from a focused item the wheel
scrolled away (page or rail) moves one step and shows where it lands, OK brings it back, and with
`nearestVisible` a key into a scrolled rail focuses what shows in full while the rail stays put, and
an arrow from a row the wheel scrolled above (or below) the view focuses the first (or last) row in
full view while the page stays, Left and Right included, a cut row passed over, the ring shown in the
same press with `focusVisible`, and Right in a rail the wheel ran the focus out of landing on the
first card in full while the rail stays; the shared cases run in both modes. `grid-window.test.tsx` runs the
row cases on a windowed `CardGrid` scrolled far away (it writes the cards' x, which the harness lays
out without). It dispatches each key on the stubbed
window first (the scroll extension listens there) and on the document only if it was not taken. Between
  the two the solidtv probe runs the microtasks, as a browser does between two listeners (@solidtv/solid gives the focus in one).
`focus-visible.test.tsx` checks the opt-in `focusVisible`: a mouse move, the wheel or a click takes
`$focus` off the focused node (focus stays, hover shows on it), a key gives it back and moves on, a
lone Shift does not, and without the extension nothing hides. Its keys go to the window too, where
the extension listens. The shared spec "focus-visible started from the pointer…" in `test/features.tsx` mounts
`createFocusVisible({ pointer: true })` (the probes' `focusVisiblePointer`) and checks that the focus an app
gives at mount shows no look in the first frame, nor after a focus given without a key, until a real key.
`grid-window.test.tsx` mounts a flat `CardGrid` in a page list, writes each row box's `y` (the
harness does not), calls `scrolled()` from `src/view.ts` and waits out the 350 ms settle: only the
rows near the view are made, every row box keeps its height (the page's content is the whole grid's,
which sizes a bar's thumb), focus given to a far row's stand-in makes the row and focuses its card,
paging down by keys drops the rows left behind, and Down from a focused row the wheel scrolled far
away focuses the card below it, in view (the harness has a `ScrollBar` so the wheel scrolls the page). The conformance suite checks the portable part:
focus given deep inside a list that already held it moves the list's selection there.

`drag-scroll.test.tsx` and `touch.test.tsx` drive presses with `mouseDown`/`mouseMove`/`mouseUp`
and `touchStart`/`touchMove`/`touchEnd`, stub `Date.now`, `performance.now` and
`requestAnimationFrame` with one fake clock for the glide, and set
`Config.rendererOptions.deviceLogicalPixelRatio` for a phone's small stage. Each of them takes an
optional `finger` (a touch's `identifier`, 1 by default; `touches` lists every finger still down), so a
spec pinches with two; the feature probes pass it on (`touchStart(x, y, finger)`, `touchMove(x, y, ms,
finger)`, `touchEnd(x, y, finger, time, ms)`: `ms` after the lift, 600 by default, shorter for swipes that
follow one another), `cssScale(scale)` (a stage pixel is `scale` CSS pixels from now on, a phone's 0.4: a slop is
counted on the screen; a finger's points stay stage pixels), `touchLost(finger)` (the finger lifts but the adapter never hears it: an app's own
handler kept the lift; the browser forgets it, and the viestack probe's next touch on a bare screen is
`isPrimary`, as a browser's) and add `doubleClick(x, y)`, two clicks as fast as a double click
(each probe's other pointer calls wait 600 ms after a release). As a browser does, the solidtv harness sends
no tap's mouse events or click for a finger that shared the screen with another. A drag times its samples by each event's
own `timeStamp` (core's `eventTime`), so the harness stamps every pointer and touch event with the fake
`performance.now` (an optional last `time` argument gives an earlier one: a touch handed over late); an
event made with a bare `new Event` carries Node's own clock instead: stamp it too. A block driven by the
fingers is unit-tested on the test adapter with a stand-in `host.gestureTarget` that keeps the target and
calls its `onDown`/`onMove`/`onUp` (the Picture Viewer's `picture-viewer.test.tsx`, `performance.now`
mocked to `host.time`). `tapEnd(x, y)` lifts a finger and then sends the mouse events and the click a browser makes
up after a tap, unless the touchend was prevented: use it to check that a tap presses, that a swipe
does not, and that a touch shows no hover.

The shared feature suite's `requestAnimationFrame` stub (`packages/adapter-solidtv/test/features.test.ts`)
runs a frame as a browser does: every 16 ms, every callback asked for in that frame with the same
time. A stub that advanced the time per callback would make a glide that runs beside other frame
loops see 48 ms frames. The glide spec in `test/features.tsx` records each frame's offset through the
bar's `onScroll` (one a frame, with `motion` giving the frame clock) and fails on a frame that stands
still, jumps or speeds up, and on a glide that stops mid-move or between pixels.

## Conformance suite

`test/conformance.tsx` holds `runConformance(name, probe)`: kit-level specs that every adapter
must pass. Every kit feature and extension works fully on every adapter (owner rule 1 in
`AGENTS.md`), so a behavior that both adapters share is tested here, not in one adapter's tests
only. Every adapter runs it (`packages/adapter-test/src/conformance.test.ts`,
`packages/adapter-solidtv/test/conformance.test.ts`, `packages/adapter-viestack/test/conformance.test.ts`).
A third argument, `{ skip: [titles] }`, skips the specs an adapter's renderer cannot pass (a gap its
docs page lists: `@tv-ui/adapter-viestack` skips "rotation is drawn"). Each skip is a debt to
close, never a way to land a feature: add no new skip, and when a spec fails on one adapter, fix
that adapter in the same PR. A new adapter ships only when it runs the whole suite with no skip. A
probe's optional `countAnimations()` turns the adapter's transitions on and counts its animations
(adapter-solidtv: the ones that start; adapter-viestack: the ones running,
`internalOf(adapter).animations()`): the instant focus spec (`focus(node, { instant: true })`)
expects none, and some for a plain focus. `internalOf(adapter).tweened()` counts the nodes adapter-viestack holds for its
own width, height and color tweens: none once they end (a test in `adapter.test.tsx` checks a
node is let go). A probe's optional `bounds(node)` gives where a node
shows on the stage after layout and every list's scroll (adapter-viestack: `adapter.bounds`, the
renderer's `liveRect`; adapter-solidtv: each node's `x`/`y` summed up the tree); the headless test
adapter, which lays nothing out, leaves it out and its specs return early. The spec "a key scrolls
the focused item into view" checks with it that a rail past the stage's end and a page of rails
(each at its own `x` in the page's column) scroll the focused card into view. A probe's optional `capBand(node)` gives the stage rows a text node's
first line draws its capitals between, from the renderer's own line layout (adapter-viestack: the
node's `textLayout`, `baseline` and `capHeight` from @js-stack/renderer's `layoutText`, which the
harness's stage runs on every text node; adapter-solidtv: @solidtv/renderer's baseline for the
`textBaselineMode` of `solidTVRendererOptions` from `@tv-ui/app/solidtv`, with the metrics of the
font in `packages/app/fonts`, after the row is laid out); the spec "a label's capitals are centered
top to bottom in its Button and Tag, at every size" holds them within a pixel of the box's middle.
A probe's `style("clip")` reads whether a node clips its children (adapter-viestack: `_clip`;
adapter-solidtv: `clipping`; the test adapter: its `clip` prop): the `marquee:` specs check with it
that a long card title moves only inside its clipping box, after its delay, on focus and on hover,
never when it fits, and is back at its start with no clip once the focus or the pointer leaves.
Timing specs wait in real milliseconds on the probes that need it, so keep their delays near a
second. Every probe's `fill(node)` gives the plain fill the renderer paints for a node now: a box's
`color`, and none (`#00000000`) for a box with a `src`, whose color is its image's tint (adapter-viestack:
the node's `_color`, which the adapter keeps 0 on such a box; adapter-solidtv: the node's
`placeholderColor`, unset, since @solidtv/renderer draws a textured node only once its texture is in;
the test adapter: none for a box with a `src`). The spec "an image box paints nothing until its image is
in" checks with it that a card's artwork shows the skeleton color while its image loads, never white,
and keeps it when the image fails. `loadImage` and `failImage` drive a plain box with a `src` through
its `onEvent` (`loaded`, `failed`), as a renderer sends them; the test adapter's `node.load()` and
`node.fail()` do the same. When you add or change the host contract (a
host prop, an optional host component, a key or pointer rule), add a spec there, and extend the
probes if they cannot read the new thing yet. Do not test one adapter's internals in it. Focus
rules of overlays belong there too: a Menu closed by a press outside takes focus off its items, and
a Dialog, Sheet or Popover opened with `defaultOpen` gives focus to its trigger when it closes.

## Focus walks

`testFocus` (`@tv-ui/app/focus-test`, docs `focus-rules.md#the-test`) opens pages on
`@tv-ui/adapter-viestack/headless`, a stage that draws nothing, with the starts' extensions, and checks the nine focus
rules on every arrow of every control and on random walks from a seed. In this repository: every preview
(`website/src/previews/focus-{base,component,block}.test.ts` over `walk.ts`, which holds the exceptions, each with its
reason; a new preview is walked by itself), the kit's parts on one page (`packages/app/src/focus-test.test.tsx`) and
the OTT app (`apps/ott/test`). `pnpm test` walks them short, `pnpm walks` long in both themes. Vitest's fake clock runs
a walk (`wait: (ms) => vi.advanceTimersByTimeAsync(ms)`; fake `setInterval` too: the looks for a disabled focus run on
it). One app, one window per test file. Keep `--silent` on long walks. A mended fault gets a spec in
`test/features.tsx` (`arrows:`), which runs on both adapters: the walk itself runs on one.

## Live textures, live resize and motion per frame

`test/live.tsx` holds `runLive(name, probe)`, run by each browser adapter's `test/live.test.ts` on its
real renderer over `test/fake-gl.ts`, a WebGL stand-in that keeps no pixels but counts textures,
uploads, frees and programs. Test there what must not be created or uploaded twice. What is drawn needs
a browser: compare a page resized while it runs with one loaded at that size.

Text held back is tested there too ("text skeleton"): each probe's `mountSlowText` turns `textSkeleton` on over text
that cannot be drawn at once (adapter-viestack: a clock that leaves a frame time for one line; adapter-solidtv: a font
not loaded until `ready()`), and `bars()` reads the bars drawn (adapter-viestack from `gl.store`, the whole vertex
buffer).

Motion per frame is tested there too ("motion on every frame"): the test steps the animation frames
itself, in the order they were asked for, as a browser does, then reads how many frames were drawn
(`gl.frames`) and where the first quad was in each. A component that moves something on every frame gets
such a spec: every frame drawn, each step the speed times the frame's time, also when a frame comes late and on a 50 Hz screen told at
60 (`frames(count, after)` takes the gap before each frame). To see a shake in a browser,
read the pixels back each frame (`preserveDrawingBuffer`) and follow the center of one glyph, at a window
of 1920, 1280 and 1512 and at 1 and 2 device pixels per CSS pixel: watching it, or reading the node's `x`,
does not tell a skipped frame or a rounded place.

## Feature suite

`test/features.tsx` holds `runFeatures(name, probe, { skip })`: every opt-in extension of an
adapter, driven by pointer, wheel and key events as a browser sends them (hover and the cursor,
the wheel with and without a bar, a bar's thumb, OK and an arrow after the wheel, `view`/`onScroll`
and CardGrid windowing, drag scrolling, touch, `focusVisible`, `nearestVisible` for a rail and a
row (entering a scrolled rail; an arrow along a rail the wheel or a drag ran the focus out of, either
way; a Card Grid; a row, a column and a Card Grid with `fixedFocus`, landing at the slot; `scrollPastEnd`;
Up into a scrolled fixed row; a focused card still in view changes nothing), `fixedFocus` (the focus held at its place while a row scrolls, the mask still, sliding only at the
ends; entry, leaving and an instant focus; the wheel and a drag; a Content Rail's mask on Back, hugging
the card with its corners, held keys that leave no empty place, a page appended at the row's end; a
vertical list that rings only each row's thumbnail; a Card Grid's mask on its artwork, sliding between
columns and holding its row, held keys in all four directions, Back, the wheel and a drag), `scrollPastEnd` (the place kept to the
row's last item, entry and an instant focus at the end, the wheel, a drag, a swipe's glide and the
bar stopping at the row's own end while only the keys run past it, a Content Rail's still mask with Back at its last card and held keys both ways, a Card Grid
holding its row to the last), `scrollMargin` (Down and Up keeping the room at each end as little as
it takes, a number with `scroll="auto"`, an instant focus to a far row, the arrow after the wheel
landing between the margins, a click that moves nothing, `fixedFocus` winning, and rails with masks in
a page with margins; `align: "center"`: `centreMoves`, each key's exact target through rails, a grid,
Left and Right, turns and both ends, with and without `springScroll`, the end read from the same page
without centring (`lastRest`), and a grid whose rows grow after the key; a list that scrolls in its own clip box, `clippedPage` and
`clippedMoves`: the page's and the list's target per key, 1 s and 300 ms apart and held, centred and between
margins, with and without fixed focus and `springScroll`, in either order of the extensions), `overscroll` (a finger past a page's end as a rubber band and back with every frame closer, a mouse past a rail's start that leaves the page still, a fling that bounces, a trackpad that springs back once its events stop, its momentum that bounces at the end once and is then ignored, a mouse's wheel that never pulls (a probe's wheel is a trackpad with `legacy: 3`), off without the extension, with `overscroll={false}` and for a mouse with `input: "touch"`, a key that puts it back; the probes' extensions `overscroll` and `overscrollTouch`), `pullToRefresh` (a finger pulls a page at its top past the threshold and it refreshes and springs back, short of it springs back, a mouse pulls too, no pull from a page scrolled down, a drag up or sideways, without the extension or for a mouse with `input: "touch"`, and with `overscroll` in either order the pull takes the top and overscroll the end; the probes' extensions `pullToRefresh` and `pullToRefreshTouch`; a drag that ends still rests 200 ms first, so no glide reaches the next spec), `springScroll` (a held key at 100 and 50 ms moves the page every frame with no
throw, and once let go it rests on the focused row without passing it; a long frame moves it no
further than two frames would; a list's own `springScroll` overrides the app's and the wheel keeps the
ease; rails, then a grid whose rows fit the view, then rails (`gridPage`): every key down moves the page
on, and a held key glides through; the same page with `gridMoves`, the exact target per key for Down
into and through the grid, Down Up Down Up, Down Down Up, Up Up, Right Right Left Left: keys 1 s apart
(`key`) and 300 ms apart (`repeat(key, 0)` and 16 ms frames), no target against its key, no frame
moving away from the target; on 100 ms frames (the probe's `frameTime(ms)`, adapter-viestack's
harness also giving `performance.now` its clock) two keys a frame keep the page within `maxLag` and it
rests within 500 ms; a key held down a long `CardGrid` whose rows are not made yet and which grows
meanwhile (`longGrid`), centred and between margins, moves the page by no jump and never back; the probe's `longFrame(ms)` makes one frame that long), `truncate` (text cut by `maxLines` fits its width while one more
character would not, no space before `…`, whole words on every line but the last, Vietnamese accents
precomposed and combining never split, `truncate="word"` left to the renderer; read through the
probe's `text(node)`), `links` (a middle click, Ctrl/Cmd+click and Shift+click open a link through
`window.open` and press nothing; without the extension they do nothing special; a right click, OK held,
the Menu key and a finger held open the link's own menu and its items open, copy and give the focus
back; the link under the pointer is `links.hovered()`), instant focus, `activeNode` after the focused node unmounts). Both browser adapters run it:
`packages/adapter-solidtv/test/features.test.ts` and `packages/adapter-viestack/test/features.test.ts`.
The probe mounts a UI with the extensions a spec names, and drives `mouseMove`/`mouseDown`/`mouseUp`,
`wheel`, `touchStart`/`touchMove`/`touchEnd`, `click(x, y, { button, ctrl, meta, shift })` (a whole
click with a button and the keys held; resolves to whether the press's default was prevented),
`contextMenu(x, y)` (a right click; resolves to whether the page's menu was kept away), `key(name,
modifiers)` (the keydown and its keyup, with `{ ctrl, meta, alt, shift }`; the window hears it first, as a
browser's capturing listeners do, and the document only unless the window prevented it: each probe's document
has the window as its `defaultView`), `hold(name, ms)` (a key held with its repeats, then let go) and
`repeat(name, ms = 50)` (a held key's repeat:
the keydown and `ms`, the scroll still running; a short `ms` is a slow TV whose keys come faster than
its frames) at stage coordinates, and reads what the renderer draws with `drawn(node)` (where a node
draws now, an eased scroll's step included; `bounds` may read where it is going), `radius(node)`, `ring(node)` (an outer ring's edge and outer radius, in stage pixels) and `clips(node)` (whether the renderer clips its children: a ring is whole when every clipping ancestor holds it); offsets are compared
with `toBeCloseTo(…, 0)`, since a wheel notch eases. Both probes land list scrolls at once
(`animate: false`, and adapter-solidtv's harness has no renderer); the optional `ease()` turns the
eases on for the rest of a spec where the probe's clock runs them (adapter-viestack), for specs about
how a scroll trails its target. adapter-solidtv's own `test/scroll-lag.test.ts` checks its part. Every spec's `stop` runs even when it fails, so
one failure does not leak a scroll watch into the next spec. The viestack probe's canvas and wheel
events carry their fields as prototype getters, as a browser's do (a spread of a DOM event copies
none of them).

How a key scrolls a list is checked frame by frame with the probe's `ease()`, `repeat(name, 17)` and
`drawn(node)`: spec "scrollMargin: a key eases the page all the way to the margin…" sends one Down and one Up to an edge list with
a 60 px margin and expects the first frame not to move, the next frames to be short of the target,
and a row that grows on the way to move the page on from where it draws. It fails if a key's scroll
measures its catch-up step from a target set earlier in the same key, or applies the catch-up to a
layout correction. Probes without `ease()` check only where the page ends.

**A new adapter must pass the full shared suite before it ships**: `runConformance` and
`runFeatures`, from its own `test/`. Skip only a spec its renderer cannot draw (a gap on its docs
page); a feature missing from an adapter is a failing spec, never a skip. A new extension, or a new
behavior of one, gets a spec here in the same PR, and every browser adapter implements it.

## The viestack adapter's tests

`packages/adapter-viestack/test/harness.ts` mounts a UI with `@tv-ui/adapter-viestack` on a stage
without WebGL: the nodes are @js-stack/renderer's own, laid out by its `runLayout`, text is measured
at half the font size per character, and `advance(ms)` moves the frame clock. Read a node's kit side
with `metaOf(node)` (its kind, props, `focused()`, a list's `content` and `offset`) and its children
with `kitChildren(node)`; drive it with `adapter.keyDown(event)` and `adapter.pointer.down/move/up`
at stage coordinates. `mount` applies every extension that needs no layout by default (`ALL`:
overlay, focus scope, image, clipboard, motion, hover, right click, paste files, reveal); pass
`extensions` to choose. An extension's internals are reached with `internalOf(adapter)` from
`src/kit.ts`. They need @js-stack/renderer built (`pnpm build`), like the example app.

## Overlay features in the shared suite

`test/features.tsx` also drives kit features that ride on the pointer, such as a Dialog's drag to
close: open it with a key, drag with `touchStart`/`touchMove`/`touchEnd` (a touch screen, docked)
or `mouseMove`/`mouseDown`/`mouseMove`/`mouseUp` (a mouse, centered: `touch: false, pointer: true`)
at stage points, and check
the result through `onOpenChange` and `focused()`. `labels()` walks the app's root only, not the
overlay layer, so read an overlay's state through its callbacks. A finger that stops before it lifts
has no speed: hold still (a `wait` and a move to the same point) before `touchEnd` when a spec needs
a slow release. The headless harnesses lay out without `justify`: place a child by `x` when a spec
must hit it.

## Docs previews

`website/src/previews/previews.test.ts` checks that every `<tv-preview>` in the docs names a
preview, that every preview is shown on a page, and that each one renders with the test adapter
and with the solidtv adapter. A new preview with no page, or a page naming a missing preview,
fails `pnpm test`.

## Checking scroll motion

For held arrows, page switches and keys lost on a slow TV, see `tv-ui-performance` (Measure).

Unit specs prove the rules; how a scroll looks is measured in a browser, then on a TV. An FPS counter
is no help here: it averages over a second, so a page that jumps 300 px at each key still reads 55 or
60. Log what is drawn instead:

- Wrap `requestAnimationFrame` so each frame's time is known, and on the renderer's `onFrame` record
  that time, the drawn position of the scrolled list's content (its `y` for a page, its `x` for a
  rail) and the focused node's position on the stage. Record each key too: its time, how long its
  handler took, and the content's position before and after it (a change inside the handler is a
  throw: the list moved before any frame eased it). On @js-stack/renderer the start exposes
  `__renderer` and `__active()`; inject the probe through the browser's debugging protocol, so the
  build under test needs no change.
- Run four cases from a page that has loaded (on a TV about 30 s after launch), 3 runs each: single
  presses 1.5 s apart, presses 300 ms apart, and a held key at 100 ms and at 50 ms, down the page and
  along a rail, and across a grid (into it, through its rows and out, both ways). Send the keys through
  the debugging protocol (`Input.dispatchKeyEvent`, `autoRepeat` on the held ones): they are trusted,
  as a remote's are. A key made in the page (`dispatchEvent`) is not, and `springScroll` leaves it on
  the ease, so it would measure the wrong motion.
- Read, per key: px per frame (a glide falls off evenly, about 60, 52, 45… for a 250 ms ease-out at
  60 fps), a throw at the key, still frames while the key's scroll should move, and long frames (over
  34 ms) after the key. Over a run: the largest px per frame, the spread (standard deviation) of px per
  frame, and frame intervals (median, 95th percentile, longest). Compare before and after a change on
  the same build and device.
- Compare with a horizontal rail: it sets its target once per key, so its first frames are its
  reference glide.

## Before a PR

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm size
```

GitHub runs the same five on every pull request (`.github/workflows/ci.yml`). Run them locally
first and paste the results in the PR body.
