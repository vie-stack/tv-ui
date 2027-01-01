---
name: tv-ui-focus-navigation
description: The focus and remote-key conventions of tv-ui - Focusable, List and VirtualList focus groups, OK/Back/arrow/Home/End handling through onKeyDown, overlays that trap and restore focus, disabled items, announcements, and pointer/touch as a second input. Use when writing or reviewing any component that takes focus or handles keys, or when debugging focus that gets lost, stuck or skips items.
---

# Focus and remote keys

A TV is driven by a remote: arrows, OK, Back, sometimes Home and End or number keys. A pointer
(an LG Magic Remote, a mouse) and touch come second. Every control must work with the remote alone.
For what may run while keys keep coming, and how to measure a held arrow, see `tv-ui-performance`.

The host contract is in `packages/base/src/host/types.ts`. Read the JSDoc of `FocusableProps`,
`ListProps`, `FocusScopeProps` and `HostKeyEvent` before changing focus behavior.

## Who takes focus

- Only a `Focusable` (from `packages/base/src/host`) takes focus. A `Box` never does. A
  component that is sometimes a control decides once, at setup: `packages/base/src/tag/Tag.tsx`
  returns a `Box` for a plain tag and a `Focusable` when it is selectable, pressable or removable.
- `disabled` on a `Focusable`: OK, hover and click do nothing, list navigation skips it (so does an arrow into a box
  that holds it: focus lands on the box's next focusable), and it gets
  the `$disabled` state. Do not remove a disabled item from the list; it stays visible and dimmed.
- `autofocus` takes focus on mount. A screen's first `List` usually has it.
- A slot in a focus list that must never take focus (a heading, a gap, a divider) is an `Inert`
  (`packages/base/src/navigation/index.ts`), so the arrows pass over it on every adapter.
- Move focus from code with `useFocus()` (call it during setup, keep the function, pass it a node
  from `ref`). Check `useHasFocusable()` before focusing a node that may hold no focusable.

## The rules, and the test that checks them

Every app follows the nine rules of the docs page `focus-rules.md` with nothing of its own. Read it before a change to
focus, and run the walks after one: `pnpm vitest run website/src/previews/focus- apps/ott/test` (short), `pnpm walks`
(long). A fault names the page, the rule, the last keys and the seed; mend the cause in the kit (or the preview), and
add an exception with a reason only for a page that means it. An app tests its own pages with `testFocus` from
`@tv-ui/app/focus-test` (dev only).

- With the adapter's `arrows` extension (both starts turn it on) an arrow goes by drawn places: in line first, else
  the nearest further that way, also in another list, column or scroll area; the opposite one comes back; a page
  stands at its very ends; text is read by steps. `arrowKeys` in `packages/base/src/host/arrows.ts`. An `onKeyDown`
  that returns `true` keeps the key from it: return `false` for what you do not use. Never write arrow handling to
  cross from one part of a screen to another.
- A list whose `selected` you set (tabs, a menu) is entered at that child, with `enter="place"` by place; any other
  list by place. `skipFocus` on what only the pointer uses; a focusable with no look for the focus is passed by too.
  A box that clips is as wide as its widest row and the ring around it: the focus test tells a ring cut at its sides.
- A component that moves focus by its own geometry checks `host.drawnArrows` and lets the arrows go.
- An open layer keeps the focus while it is on top (`holdFocus`, `packages/base/src/host/hold-focus.ts`): an app
  never writes a guard for a page that takes the focus behind a dialog.

## Moving focus: lists, never by hand

- The arrows move focus between the children of a `List` (`HostList` in base, `List` in the kits).
  `orientation` is `"horizontal"` (Left and Right, the default) or `"vertical"` (Up and Down) and is read
  once. Nest lists for grids and screens: a vertical list of horizontal rows (see the example in
  `website/src/content/docs/en/getting-started.md`).
- A key a list cannot use (Up in a horizontal list, Right past the end without `wrap`) bubbles to
  the enclosing list. Do not write arrow handling that the list already does.
- A held arrow stops at its list's end: its repeats (`keyHeld()`, `@tv-ui/base`: `repeat`, or the same key
  within 250 ms with no keyup, or 60 ms after one) go on only to a list along the same axis with no list
  across on the way (a grid's last row to the page's next row), never into a list across it (a rail's first
  card into the menu beside the page) nor past a `FocusScope` (the page's top into a fixed bar). A new press
  leaves as before. Both adapters do it; an app writes nothing for it. A screen whose parts should stop a held
  key between them puts a `FocusScope` around each part (`NavLayout` does).
- `selected` and `onSelectedChange` keep the focused index; `wrap` continues past the ends;
  `scroll` (`"auto" | "edge" | "always" | "none"`) keeps the focused child in view. A list whose
  children fit where it shows (its clipping parent, else the stage) never scrolls by focus: the
  solidtv adapter's `List` hands @solidtv/solid `scroll="none"` until they overflow, because its
  first scroll (on layout, with `selected` above 0) would put the selected child at the start
  (`holdWhileFits` in `packages/adapter-solidtv/src/host.tsx`).
- Long or endless content uses `VirtualList` (`displaySize`, `bufferSize`, `onEndReached`). A long list of
  the app's own rows that needs a `List`'s props (`fixedFocus`, a focus mask, a page that scrolls it) uses
  `useItemWindow` (`@tv-ui/block/item-window`): the window below for rows the app draws. A long
  grid of rows (a `CardGrid`) keeps every row as a box of its fixed height and makes only the rows
  near the view and the focus (`useRowWindow` in `packages/block/src/shared/row-window.ts`, from the
  adapter's `view` and `onScroll`, which the `reveal` extension adds); a row not made holds a 0x0 stand-in `Focusable` that, given focus,
  makes the row and hands focus to it. The rows next to the focused one are always made, so an arrow
  never lands on an empty row. A long `ContentRail` does the same along its row
  (`useRowWindow({ orientation: "horizontal", reused: true })`): each card in a box of its width, the
  cards next to the focused one always made. While the focus moves, every row that showed at the last
  `SCROLL_LAG + 1` places the scroll was sent to stays made until it settles: a held key's scroll
  trails the focus by at most `SCROLL_LAG` steps (`catchUp` in `packages/core/src/scroll-lag.ts`,
  applied by each adapter's `reveal` extension), so the row draws between those places and must never
  show a dropped row there. The rail reuses its cards (`useRecycler` in
  `packages/block/src/shared/recycle.ts`): a card that leaves the window stays made in its box until a
  box coming in needs one, then takes that box's item and moves there, so a held key mounts no card. A
  `CardGrid` reuses whole rows the same way, holds at rest the rows a held key needs (`reserve`), and
  fills a row made out of view a card a frame; where cards are slow to make, a row a key needs at once
  shows their places, with the card the focus lands on made first. A
  new block that windows heavy items along a row does the same: give `make(slot, autofocus)` the item
  through `slot()`, never a value read once, and keep every node in the stage tree.
- New items never drop the focus. A block that draws focusables from an `items` prop keeps the
  focused node when `items` changes (a next page appended, the list fetched again as new objects,
  items put in front): never derive new arrays (rows cut with a `chunk()`) into a `For` keyed by
  object, which makes every node again and leaves the focus on a removed node (null under
  `@tv-ui/adapter-viestack`, a dead node under `@tv-ui/adapter-solidtv`). Rows of a grid are kept by
  place (`<Repeat count>`, cells `<For keyed={false}>`, `CardGrid` and `OnScreenKeyboard`); a single
  row by `id` (`<For keyed={(item) => item.id}>`, `ContentRail`). When the focused node does go
  (fewer items), give the focus to its list (focusing a `List` lands on its selected child), as
  `CardGrid` does; `useActiveNode()` turns null once the focused node is taken off the stage.
- Focus given back on Back (focus memory) lands in place (owner rule 13 in `AGENTS.md`): the
  previous screen shows on its first frame already scrolled to the kept position of every list on
  the screen (every rail, vertical list, and the page list itself), with the kept item focused and
  every list's remembered selection restored, with no scroll animation and no focus transition;
  only the user's later moves animate. A card a click or a tap focused and opened in the same update
  is kept too: the focus memory reads the way to a new focus, and the lists around it, as the focus
  changes, before the update's nodes go in or out. Restore the lists' offsets and the focus before the screen is
  drawn, never by animating a reveal. `@tv-ui/app`'s focus memory does it with `listState` /
  `restoreList` (added by the `reveal` extension on both browser adapters, and `onScroll` passing
  the scrolled lists) and `focus(node, { instant: true })` (the `focusScope` extension on
  `@tv-ui/adapter-solidtv`, built in on `@tv-ui/adapter-viestack`): outer lists restore first,
  notifying `onScroll` so windowed rails and grids build the items at the restored offsets, and
  lists whose restored offset is past the first page keep retrying as more pages load until they
  reach it or the user interacts. Use `focus(node, { instant: true })` only for focus that should
  not be seen moving.
  What is kept is a way of indexes, so it may lead to a list or a box once a row came or went: focus inside it counts
  as given, and a restore looks again at once at most `MOST_MOVES` (32) times, so it always ends. Never retry in
  microtasks without such an end: the page freezes.
- Focus that lands without a list's own arrows (a key into a rail the pointer scrolled, focus memory,
  `useFocus` to a far item) never stays hidden: the solidtv adapter scrolls every list around the
  focused node that leaves it hidden to where its arrows would rest it, and selects it there, so the
  next arrow goes on from it (`revealNode` in `packages/adapter-solidtv/src/reveal.ts`; once per focus
  change). A click's or a tap's focus scrolls no list, not even one that cuts the item at an edge:
  the item stays where it shows (the reveal, `fixedFocus` and `scrollMargin` all leave the pointer's
  focus alone, `listHooks.pointerFocus` / `byPointer`), so the row a card was opened from is where it
  was on Back. Never add a scroll for a click, with one exception the reveal holds: a list whose
  `selected` the app sets (genre or filter chips, Tabs, a top nav: the press chooses) brings an item a
  click or a tap chose into view, eased, in that list alone. A list not drawn yet (its first layout,
  before the next frame) moves at once, so a page loaded on a chosen chip shows it on its first frame. It is the opt-in `reveal` extension
  (`@tv-ui/adapter-solidtv/reveal`), which `scroll` applies too; the host's lists call it only
  through `listHooks` (`src/list-hooks.ts`), so a plain app ships none of it. Do not scroll a list by
  hand to show focus.
- Roving focus inside a component (tabs, menu items, sidebar rows, page buttons) uses the helpers in
  `packages/core/src/focus-group.ts`: `edgeIndex` (first or last enabled item), `edgeKey` (Home ->
  first, End -> last) and `typeaheadIndex` (jump by typed letters). Every focus group of the kit
  supports Home and End.
- A grid whose items have different widths (the Keyboard: a space bar, Shift, Delete) cannot use
  nested lists, which go by index. It places each item from its own geometry and moves focus itself:
  each key's `onKeyDown` takes the arrows, asks `keyboardMove` (`packages/core/src/keyboard.ts`)
  for the key of the next row under a vertical line through the focused key's center (or, with
  none under it, the nearest center; a tie goes to the key overlapping more, then the right one),
  and focuses that key's node with `useFocus()`. Nothing is remembered per row. At an edge it returns
  `false`, so the arrow bubbles out as it does from a list. When its items are replaced (a new
  layout), the item under the old one's center, or else the nearest (`keyboardNearest`), takes focus through
  `autofocus`, read as it mounts. With `host.drawnArrows` it leaves all this to the `arrows` extension (but `wrap`).
  See `packages/base/src/keyboard/Keyboard.tsx`.
- To know whether focus is anywhere in a group of parts (for a highlight that stays on while focus
  moves between them), use `createFocusWithin()` from `packages/base/src/navigation/index.ts`.

## Keys

- `onPress` is OK (Enter) and a pointer click. Use it for the main action. Do not read
  `"Enter"` in `onKeyDown` for that.
- `onKeyDown(event)` runs before the adapter's own handling. Return `true` only for a key you
  consumed; return `false` (or nothing) for the rest, so Enter still presses and the arrows still
  move. Call the user's handler first and stop if it consumed the key:

  ```tsx
  onKeyDown={(e) => {
    if (props.onKeyDown?.(e) === true) return true;
    if ((e.key === "Delete" || e.key === "Backspace") && props.onRemove) {
      props.onRemove();
      return true;
    }
    return false;
  }}
  ```

  (from `packages/base/src/tag/Tag.tsx`).

- Key names are the keyboard event's `key`: `"Enter"`, `"ArrowLeft"`, `"Home"`, `"Escape"`,
  `"Backspace"`, a printable character. The remote's Back key always arrives as `"Back"`. Test
  for Back with `isBackKey(event)` (`packages/base/src/overlay/index.tsx`) in base code, or
  `isDismissKey(key)` (`packages/core/src/feedback.ts`) in core. Both accept `"Back"` and `"Escape"`;
  `isBackKey` also `"Backspace"`, as the app's frame does (a field that is editing takes Backspace
  first). Every other way back (the browser's Back, the mouse's back button, Alt+Left, a phone
  shell's Back) reaches the app as an Escape key down the focus path (`@tv-ui/app/back`), so a
  layer closes on it before the screen goes back.
- `event.repeat` is true while a key is held. The Slider counts repeats to step faster
  (`repeatSteps` from `packages/core/src/range.ts`, used in `packages/base/src/slider/Slider.tsx`). An action that must not run twice should
  ignore repeats.

## Overlays and layers

- A dialog, sheet, popover or menu is a `Layer` (`packages/base/src/overlay/index.tsx`) over a
  `FocusScope`:
  - it takes focus when it opens (`autofocus`: its first focusable, or the node a function returns);
  - with `trap` the arrows cannot leave it (`Dialog` traps by default:
    `packages/base/src/dialog/Dialog.tsx`);
  - Back, Escape or Backspace left over inside it calls `onBack`, which closes it;
  - it gives focus back to the node that opened it when it closes (`restoreFocus`, default `true`),
    as its exit starts (`active` false): a layer that is animating out holds no focus and takes no
    key or press. It gives it with `focus(node, { scroll: false })`, as a click focuses: no list moves,
    so a page or a rail the wheel or a finger scrolled before it opened stays where it was (only a
    `returnFocusTo` node, when nothing had focus, is brought into view). Spec "overlay: a layer that
    closes gives the focus back where it shows…" and "fixedFocus: a layer that closes…" in
    `test/features.tsx`. `navRail()` closing gives the page the focus back the same way (`toPage`:
    `focus(page, { scroll: false })`), whether the toggle, the scrim, Back or Right closes it; spec "nav
    rail: closing it gives the focus back where it shows…".
  - an opener gone or hidden as it closes (a setting the layer changed made its row again: LinkFim's
    "Watch region" button, gone once a region is chosen) gives way to `returnFocusTo`, else to
    `focusFallback(host, focusPath(host, opener))` (`packages/base/src/host/focus-fallback.ts`): in the
    nearest node above the opener that is still on the stage and shown, the child that now stands where
    the opener's branch stood (`focusPath` keeps each place), then the one before, the one after, and so
    on, what is drawn in it nearest to where the opener was, up to the screen's first. `stillShown` walks `parentNode` checking
    each node is among its parent's `childNodes` and none `isHidden` (the host contract's optional
    `isHidden`, from each adapter's `focusScope`). `Menu` does the same. A layer that opened in the same
    update keeps the focus it takes. Every adapter's `parentNode` leads from an overlay to the root the app
    has, and from a node taken off the stage no longer there (conformance spec "parentNode: an overlay's way
    up…"): an adapter that ends it at the overlay gives the focus to a closed dialog's dead button, which
    then keeps every key. Overlay content that must never take lost focus (the `Toaster`) adds its node to
    `passiveNodes`. Spec "overlay: a layer whose
    opener is gone or hidden as it closes…" in `test/features.tsx`.
- The focus is never lost (`keepFocus`, `packages/app/src/focus-keeper.ts`, on in `AppFrame` and
  `nav.Frame`, `keepFocus={false}` turns it off): it keeps the path of the focused node (read as the
  focus changes, before a screen opened by the same press takes the button off the stage); when
  `activeNode()` turns null and stays so for `FOCUS_GRACE` (250 ms), or a key comes while nothing has
  the focus (a window capture listener, before the adapter's: under adapter-solidtv a node taken off the
  stage reads as null only when asked), the focus goes to `focusFallback` of that path. The same when what has it is disabled or hidden at two looks in a
  row (`FOCUS_LOOK`, 300 ms). That key does
  nothing more only when it is an arrow or OK (`LANDING_KEYS`) with no Ctrl, Cmd or Alt; every other key
  (Back, a letter, Space, a shortcut such as Ctrl+E or Alt+Left) goes on to the app: never swallow an app's
  shortcut to land the focus. A screen that gives the focus within the grace wins. Under adapter-solidtv a
  `global` scope takes a key only while `activeElement()` is null, since the focus manager still routes a
  key from a focused node taken off the stage. A layer opened before anything had the focus has no opener:
  once it is gone the focus lands on the app's first focusable; an app that wants another place (an editor's
  canvas, where the arrows step frames) focuses it as the dialog closes. Specs "focus keeper: …" in `test/features.tsx` and
  `packages/app/src/focus-keeper.test.tsx`.
- Drag to close (`@tv-ui/base/dialog/drag`, opt-in) adds a strip `Focusable` (the pill's row,
  `2.5 × spacing.xs` plus the pill's height, the pill `spacing.xs / 2` above the header so the title sits
  right under it; the panel's width) at the top of a Dialog or Sheet on a touch screen (docked) or with a
  mouse (a Dialog stays centered); never on a TV with only its remote. The first focus still goes to
  the content: it sits in a box that `autofocus` targets, never the pill. OK on the pill closes, like
  a tap or a click; while it has the focus the pill (not the strip) takes the focus fill.
  With the adapter's `pointerTarget` extension the header (the title region) drags it too, for the
  pointer only: it takes no focus and no key, its × keeps its own press, and a tap there closes nothing.
- Several fingers on one box (a pinch) need the adapter's opt-in `gestures` extension:
  `host.gestureTarget(node, target)` hands the box every pointer that lands on it where no focusable is
  (a button over it keeps its press), each with its `id`, a second finger to the target that holds the
  first, and the wheel over it (a trackpad's pinch comes with `ctrl`). Read a finger's points once a frame
  with core's `resample`, as the Picture Viewer (`@tv-ui/block/picture-viewer`) does; keep the remote's keys
  working without the extension (a TV loads none of it).
- Overlay motion comes from the theme: a dialog on `motion` (in and out; its height eased while open
  with the opt-in `resize={dialogResize()}`), a side sheet on `motion.sheet` (`enter`, `exit`, `scrim`;
  the styled Sheet's fallback is 300 ms in, 200 ms out), each scrim on `colors.overlay` /
  `colors.sheetOverlay`. Give a hand-built overlay the same tokens (`exitMotion`, `scrimMotion` on the
  base Sheet), never literal durations or curves; move only `x`/`y`, `scale` and `alpha`, and let reduced
  motion fade it.
- An overlay's close reason says why it closed: Back, a press outside, a timer, or its × button (see
  `packages/core/src/overlay/index.ts`).
- A press on the control that opened a menu closes it (a Select's field or its label), as a web
  page's select does: the press outside the menu that comes with it, before or after the control's own
  `onPointerDown` by adapter, must not leave the click to open it again (see `pressedOpen` in
  `packages/base/src/select/Select.tsx`). A label that presses like its control is a `Focusable` placed
  after the control in the tree, so focus given to the pair lands on the control.
- A popup that hangs on a node follows it: `followNode(host, node, onGone)` from `packages/base/src/host/follow.ts` (a place read once
  a frame while open; `onGone` closes it as the node leaves the view), never a place measured once. A menu's `Overlay` takes
  `holdScroll`, so the wheel, a drag or a swipe scrolls nothing behind it. Code that scrolls the focused node into view (`FitBody`)
  first checks the node is inside its box by `parentNode`: a popup's items lie over the box without being in it.
- A menu's list longer than it shows (a Select's options past `maxVisible`) is a List as tall as the
  part that shows, in a clipping box: the keys keep the focused item in view (`scroll="edge"`), the
  adapter's `scroll` and `dragScroll` move it for the wheel, a bar, a drag and a swipe, and it opens on the
  chosen item with `focus(node, { instant: true })`. Never a List as tall as all its items in a clip box:
  nothing then scrolls it but the keys, and the wheel only steps the focus.
- Overlay components need the adapter's `overlay` and `focus-scope` extensions. See the
  `tv-ui-opt-in-features` skill.

## What is announced

- Every `Focusable` has a `label`, spoken when it takes focus. A styled component passes its text
  down as the label unless the user sets one.
- Two-state controls add their state with `stateLabel(label, pressed, words)` from
  `packages/core/src/a11y.ts`: `"Autoplay, on"`, `"Remember me, checked"`, `"Drama, selected"`. Text
  fields use `inputLabel` from the same file, which never reads a masked value aloud.
- Say a change that is not a focus change (a value changed by a held key, a toast) with
  `useAnnounce()`.
- An item that does not take focus is not announced. Put what it says into the label of the
  control it describes.

## Look of focus

In the styled kit, the focus ring is outer by default: `border: focusRing(theme)` (from
`@tv-ui/core`, base value `noRing(theme)`), a `theme.focus.ringWidth` ring in `theme.colors.ring`
drawn outside the control, against its edge (`theme.focus.ringOffset` away when a theme sets one; 0 by default), plus `scale: theme.focus.scale`,
on the `$focus` state of the style sheet, animated with `theme.motion`. Controls that are not
button-like show it. Pictures (a card's artwork, a poster, a thumbnail, an avatar, a focus mask over
them) draw `imageRing(theme)` instead (base `noImageRing(theme)`): the same ring around the
picture, its inner edge 1 pixel over the picture's (`IMAGE_RING_OVERLAP`), so it hugs the image: at offset 0
both smoothed edges let the page through, a hairline in a light picture's corners; a rail, grid or list with `fixedFocus` draws it once
with a focus mask (`focusMask()`, an import of its own that every app with fixed focus turns on). Button-like controls (buttons, tabs, keys, chips, nav and menu items, list rows)
change their fill instead: `focusFill(theme)` (`colors.focus`, text `colors.focusForeground`) when
`focusFills(theme, props.focusStyle)` (`focus.buttons`, `"fill"` by default). `focus.ring: "inner"`
moves the ring inside; `focus.buttons: "ring"` or `focusStyle="ring"` gives a button the ring (the
styled AlertDialog's Cancel and main action do, by the owner's choice: their gray and white fills
tell them apart, so the focus fill would hide which is which; the exit question is that dialog). An
outer ring takes no space but a clipping list cuts it: leave `ringReach(theme)` of room.
The keys' scroll keeps it whole by itself: a focused node's `reach` (base `Focusable` under a theme:
`revealReach(theme)`, its ring and `REVEAL_MARGIN`; the styled Link: `linkReach(theme) + REVEAL_MARGIN`)
is room every `edge` list around it keeps, the last child resting the list at its end and past it when
its ring would be cut there. A list that fits never scrolls for a ring: one past the list's own box (the
last chip of a row as wide as its chips) shows, so give such a row no spare width or padding for it. A focusable that draws its own look outside its box gives its own `reach`.
A text link (the styled Link) has no padding: its box is its text's, so it lines up with the text
around it, and its hover fill and ring are drawn on a box behind it `linkBleed(theme)` wider on each
side (`forwardStates`); a clipping parent leaves `linkReach(theme)` of room. An inline text action of
your own does the same: never pad the text to make room for its look.
`focus.scale` is 1 in `darkTheme` and `lightTheme`: focused items never scale (owner rule 3 in
`AGENTS.md`), and the ring (or outline) with a fill or brightness change shows focus without moving
anything. Components, blocks, previews and apps never hard-code a focus scale or raise
`focus.scale` above 1. Which look shows focus depends on the control (owner rule 12): a
button-like control (a button, a menu or nav item, a key, a chip, a tab) changes its background to
the theme's focus fill and draws no ring; a picture (a card, a poster, artwork) takes an outer ring
around it with no gap, and any other focusable an outer ring outside the element with a
small offset, both following its corner radius,
never an inner border (an inner ring is only a theme's opt-in).
Give a base value for every key `$focus` sets (`scale: 1`, `border: { width: 0, … }`), so losing
focus restores it. When the platform asks for reduced motion, check `useReducedMotion()`
(`packages/base/src/motion/index.ts`).

## Pointer and touch

- Pointer input is off until the app calls `usePointer()`. With it, hover gives the focusable
  under the pointer the `$hover` state and never moves, steals or clears the key focus (nor a
  list's `selected`), so the next arrow moves on from the focus; a real key clears the hover look.
  A click or a tap focuses the focusable (each list around it selects it) and presses it like OK.
  The wheel moves lists like the arrows. Nothing needs the pointer: never put an action only on
  hover or on a click, and never make hover move focus.
- Opt-in `focusVisible` (`@tv-ui/adapter-solidtv/focus-visible`, runs with `usePointer`) hides the
  focus look while the pointer is in use (mouse move, button, wheel, touch) by taking `$focus` off
  the focused node, and gives it back at the next real key (not a lone modifier) before the key acts.
  Focus and `selected` never change for it; meanwhile the focused node looks like any control and takes the hover look under the mouse (only a node showing its focus look never does). The adapter's
  `focusVisible()` turns `false` meanwhile; a component that draws a focus look from its own focus
  signal gates it with `useFocusVisible()` from base (always `true` without the extension), so every
  focus look hides alike. Test it through `node.states.has("$focus")`
  (`packages/adapter-solidtv/test/focus-visible.test.tsx`). `createFocusVisible({ pointer: true })`
  starts with the look hidden (no ring until the first key); `@tv-ui/app`'s starts pass it
  `startsWithPointer()` (not a TV, with a mouse, a trackpad or a touch screen), so a page opened with a
  mouse or a finger never flashes the ring, and a TV still shows it from the first frame.
- Fixed focus (opt-in): `<List fixedFocus={1} onFocusPlace={setPlace}>` keeps the focus at the
  place of item 1 while the list scrolls under it (near the ends the focus moves along; entry and
  Back are brought to the place; a click's or a tap's item stays where it shows and the mask goes to
  it; the wheel and a drag scroll by pixels and the next arrow brings it back), and reports where the focus shows. `FocusMask` from
  `@tv-ui/base/list/focus-mask` (styled: `@tv-ui/component/list/focus-mask`) draws the ring once at
  that place, after the List in a box without a `direction`: still while the place is, sliding when it
  changes, at once when `instant`, hidden off the list and under `useFocusVisible()`. The styled mask
  hugs the item (`maskRing`: the theme's `imageRing`) with corners concentric with the item's; a block passes its items' radius as the slot's `radius`. A page appended after the focus at
  the row's end moves nothing; the next key moves on. The items draw no
  ring of their own (`Card`'s `ring={false}`); blocks take `focusMask()` as a `FocusMaskFeature`
  (`ContentRail`, `CardGrid` with a `height`). The place is the focused node's own box, so a vertical
  list of rows with a thumbnail and text rings only the thumbnail, and a grid (a vertical list of rows
  with `fixedFocus`) slides the ring along the row and scrolls the rows under it. Give a fixed-focus
  List no length along its axis: it scrolls against its clipping parent (under @solidtv/solid a List
  moves its own box, which stops drawing once it leaves that parent).
  In a page that scrolls the list (a grid or a list as tall as its rows) the mask holds still on the
  screen too: the adapter's `slideMask` (in its `fixedFocus` extension, `src/mask-slide.ts`) gives it the
  page's own motion (spring or ease), so only the difference shows; the pointer's scrolls take it along
  with its card. Check it by the ring's place on the stage in every frame, not at rest (`fixedFocus:`
  specs in `test/features.tsx`, `test/live.tsx` on the real renderers).
  `scrollPastEnd` (with `fixedFocus`; `ContentRail` and `CardGrid` pass it through) lets the list
  scroll past its last child, so the focus keeps its place to the end (`fixedFocus scrollPastEnd`:
  every item comes to the start) and the mask never slides there. It is its own extension,
  `scrollPastEnd` (`@tv-ui/adapter-<name>/scroll-past-end`, applying `fixedFocus`), so fixed focus
  alone costs nothing more. It lengthens the list itself (adapter-solidtv: the list's end padding,
  which @solidtv/solid's flex fits it to; adapter-viestack: it wraps `k.geometry`), so the keys, the
  reveal, `listState` and focus memory all stop where the last child sits at the place. The pointer
  (the wheel, a trackpad, a drag, its glide, a swipe, a bar) does not: it stops at the list's own
  end, the last child as far before it as the first starts after the view's start (`listHooks.pastEnd`
  / `k.ownGeometry`, read by each adapter's `scrollMetrics`).
  When the slot's `frame` clips,
  `focusMask()` puts the List alone in the clip box and draws the mask above it, in a box
  `focus.ringWidth` larger on every side: the ring of an item at the clip's edge shows whole, the
  list's scroll and end are unchanged, and the ring never reaches more than its width past the clip
  box (spec "the focus mask's ring is drawn above the list's clip box" in `test/features.tsx`, read
  through the probes' `clips(node)`). Build a clipped list with a mask through `focusMask()` and a
  `frame`, never a `FocusMask` inside the clip box.
  Needs the adapter's `fixedFocus` extension (`@tv-ui/adapter-<name>/fixed-focus`, which applies
  `reveal`); specs in `test/features.tsx` (`fixedFocus:`, `scrollPastEnd:`).
- Room around the focused row (a default of both starts): a List's `scrollMargin` (a number, or `{ start, end }`;
  `ScrollMargin` and the math, `keepInMargin`, in `packages/core/src/scroll-margin.ts`) keeps the
  focused child `end` pixels before the view's end when the focus moves down (a peek of the next row)
  and `start` after its start when it moves up. It runs on top of `scroll`: the list first rests as
  its `scroll` says (a key that moved the selection; other focus only when the child is hidden), then
  moves as little as it takes for the margins; a child longer than the room between them is held by
  its focused node. The view is the list's (from where it rests to its clipping parent's end, else the
  stage's). Focus given at once (Back) lands there on the first frame; `nearestVisible` counts only
  what shows between the margins (`zoneOf` in adapter-solidtv's `view.ts`, `k.zone` in adapter-viestack),
  so the arrow after a pointer scroll lands clear of them and nothing moves; the wheel, a drag and a
  bar scroll as always, and a click or a tap moves no list. `fixedFocus` wins over
  it. It is the adapter's `scrollMargin` extension (`@tv-ui/adapter-<name>/scroll-margin`, applying
  `reveal`): adapter-solidtv keeps the list's own scrolling off (`scroll="none"`, its mode kept apart)
  and moves it with `restList`; adapter-viestack moves it on from the core's offset in `hooks.focused`
  and `hooks.laidOut`. `NavLayout` and `TitleDetail` pass `scrollMargin` to their page list, and
  `CardGrid` (it takes List props) to its rows. Specs `scrollMargin:` in `test/features.tsx`.
  With `align: "center"` (`scrollMargin={{ start, end, align: "center" }}`; core's `centerInMargin`)
  each key puts the focused row at the view's middle instead (a first child that fits in the view, a
  billboard, is centred whole, so the rows inside it never scroll the page past its start): the row is the innermost child of a
  list along the same axis around the focus (a rail, a grid's row), so Left and Right in a row and a
  turn back keep to one row's step; it never scrolls before 0 nor past where the margins rest the last
  child (`last - view + end`, or the list's max), so the end is as without it. A list inside it along
  the same axis whose own box holds all its rows (a grid) does not scroll itself (adapter-viestack:
  `hooks.geometry`; adapter-solidtv: `scroll="none"` in `listHooks.selected`), unless a clip box between
  the two is shorter than its rows (`heldBy`: a list with no height showing 4 of 10 rows): that list
  scrolls itself and the page goes where the focused row shows in the box, so it stays still meanwhile,
  and between plain margins it brings the whole box in once. springScroll's grid
  follow steps aside for it. When a list around the focus lays out, every list with margins around the
  focus that was still where the extension placed it is put back after the other hooks (the reveal
  may have moved the page to show a whole grid). Specs `scrollMargin: align "center"…` (with and
  without springScroll, `centreMoves`, a grid that lays out after the key) and `springScroll: with
  align "center"…` (300 ms keys, 100 ms frames held).
- One key is one eased step. A focus change gives each list around the focus one target, its
  scroll margin included, and the list eases there from where it draws (250 ms ease-out on
  adapter-viestack). The held-key catch-up (`catchUp`, at most `SCROLL_LAG` steps behind) measures the
  step from where the list was before the change, never from a target set a moment earlier in the
  same change, and never for a layout correction (a row that grew): a list that only laid out again
  goes on from where it draws. adapter-viestack keeps this in `setFocus`/`setOffset`
  (`packages/adapter-viestack/src/adapter.ts`); adapter-solidtv sets an edge page's target once,
  margins included (`keep` in its `scroll-margin.ts`). For anyone touching adapter scroll code or
  adding a scroll extension:
  - Set a list's target once per key. If an extension must send it on again in the same focus change
    (as `scrollMargin` does after the core's `scroll`), that second target is not a step: it goes
    through `setOffset` inside the focus change, which counts it against the first.
  - Never measure the catch-up step from a target set a moment before (a second target for the same
    key, or one a layout set). Measured that way, a 160 px margin counts as a whole step and throws
    the page 320 px before it eases: a 612 px row step drew as 292, 60, 52, 45 px per frame.
  - The guard is spec "scrollMargin: a key eases the page all the way to the margin…" in `test/features.tsx` (an edge list with a margin, one Down
    and one Up: the first frame must not move, and a row that grows on the way moves the page on from
    where it draws). Every adapter runs it.
- Known limits of held keys with the default 250 ms ease, measured on a TV: each key restarts the
  ease, so its first frame does not move and the next is its fastest (a horizontal rail shows one
  still frame per key); a long frame after a key lets the ease jump, since it runs on the clock; at 20
  keys a second the catch-up still moves the page forward at most keys, by design. An app that wants a
  held key to glide adds the opt-in `springScroll` extension (below); the default stays the ease.
  Measured on a slow TV with frames of 100 ms or more: a spring whose clock is capped at a fixed 34 ms
  and restarted by each key runs in slow motion and trailed a held key by up to 2700 px, resting 1.3 to
  2.1 s after it was let go; the frame-pace cap, the kept frame time and `maxLag` are what bound it.
  Measure a change here as the `tv-ui-testing` skill says (Checking scroll motion).
- A spring for the remote's scrolls is opt-in: the adapter's `springScroll({ settle, all })`
  (`@tv-ui/adapter-<name>/spring-scroll`, applying `reveal`) runs the scroll a real key's focus change
  gives a list on a critically damped spring (`springScrollOf` in `packages/core/src/spring-scroll.ts`:
  ω = 14000 / settle ms; `settle` in ms or `"soft"` 700 / `"firm"` 400), which keeps its speed when the
  next key sends it on, so a held key glides instead of stopping and jumping per key. A frame moves it
  by at most `SPRING_SCROLL_MAX_STEP` (34 ms) or twice the recent frames' average (so a TV whose every
  frame is long keeps real time), a spring sent on keeps the time of its last frame, it stiffens with a
  held key's pace so it trails by at most `maxLag` (400 px by default: `springScrollChase`; a key that
  sends the list on twice, to show a whole long grid and then to its row, counts once, to its last
  target, or the first presses of a held key snap a row a frame), it never
  passes its target, and it skips the reveal's catch-up (a jump is a throw; the spring bounds its own
  lag). It applies `reveal` first, so its `easing` hook wraps the reveal's whatever the extensions'
  order (the catch-up the reveal's wrapper runs after its own would otherwise jump the page). A List's `springScroll` (`true`, ms, a
  preset, `false`) overrides the app's; `all: false` leaves every list that does not ask on the ease.
  Only trusted keys glide (adapter-viestack: a key layer, which hears no wheel; adapter-solidtv: a
  capture `keydown` on the window that skips `isTrusted === false`, so the wheel's synthetic keys
  ease); the wheel, a drag, touch, a bar, a click, Back and `useFocus` scroll as before. In a page
  whose grid holds all its rows in its own box (a few rows of a `CardGrid`), the grid does not scroll
  itself (adapter-viestack: `hooks.geometry` gives it no room to scroll; adapter-solidtv: its `scroll`
  set to `"none"` in `listHooks.selected`; a list in a clip box shorter than its rows, `heldBy`, scrolls
  itself and is one row of the page) and the page keeps the focused grid row (not only the card)
  between its margins with `keepInMargin`, from where the page was going when the key came (the reveal
  may since have moved it to show the whole grid), moving as little as it takes: a row out of the
  margins is one row's step (row and gap), as rail to rail, so rail → grid → rail is one glide with no
  still frame; a row in full view (a turn back, Left and Right) moves nothing, and the page never moves
  against the key (v1 and v2 snapped the row to the margin on the key's side, which moved it 310 px the
  wrong way on a turn and 587 px on Right). Its hooks:
  adapter-viestack's `hooks.scroll` (called by `setOffset` before it tweens; true takes the scroll over,
  on the core's own animator) and `hooks.geometry`; adapter-solidtv's `listHooks.scrolling` (called
  by `trailAtMost` before its catch-up). Specs `springScroll:` in `test/features.tsx`, and
  `packages/adapter-solidtv/test/spring-scroll.test.ts` for the frames under adapter-solidtv.
- Overscroll is opt-in and the pointer's alone: the adapter's `overscroll({ all, input, limit })`
  (`@tv-ui/adapter-<name>/overscroll`, applying `scroll`) lets a finger's or a mouse's drag, its fling and a
  trackpad pull a list past its start or end as a rubber band (`overscrollResist`: about half of the first
  pixels, never past `limit`, 0.25, of the view) and springs it back on release on a critically damped
  spring (`overscrollSpring`, `OVERSCROLL_SPRING`, about 500 ms, never past the end); a glide that runs into
  an end bounces (`bounce`, at most half the limit); a trackpad springs back `OVERSCROLL_WHEEL_IDLE` after its last event, or as soon as
  its events shrink one after another (the system's momentum after the fingers lift, or one that runs into the
  end: core's `overscrollWheel`, which both adapters feed each wheel event before their own), the rest of that
  momentum taken and moving nothing, so a list is never held stretched by it; a mouse's wheel always stops at the
  ends (the owner's rule): core's `wheelFingers` tells the two by an event's pixels against its legacy `wheelDelta` (three
  times the pixels on a Mac and in Firefox, the same in Chrome on Windows, for a trackpad; lines, notches of 120 beside other pixels,
  or Safari's lines in 65536ths for a mouse), a gesture pulls a list only after two events in a row surely a trackpad's, and one
  not told apart stops at the ends; never use `wheelKind` for it, which says how to scroll and takes a Mac's or a zoomed page's
  mouse for a trackpad; an event off the gesture's axis moves no other list.
  A list back at its end keeps its state one frame more (`home`): a scroll that read its place before that frame
  would leave it past the end. The keys never take a list past an end, and any key puts one that
  is back at once (`settle`). The state is core's `createOverscroll` (`packages/core/src/overscroll/index.ts`),
  moving the list through the adapter's own `scrollTo`, so its offset past an end is what `scroll.watch`,
  a bar and the focus memory read until it springs back. Drag-scroll and the wheel hold no hook: the
  extension follows the same presses and wheels before them (adapter-solidtv: window listeners registered
  first; adapter-viestack: pointer layers 18.9, 29.9 and 9.9), picks the list as they do, and feeds core's
  `overscrollPointer` (the rubber band past the end, where drag-scroll's own `dragOffset` holds the list; a
  press holds a list springing back where it shows and a drag takes it on from there; a release past an end
  stops drag-scroll's glide; a glide that runs into an end, read from the list's offset each frame,
  bounces); the wheel: a latched gesture at its list's end pulls it, a new gesture goes on to the list
  around it and pulls the innermost only when every list there is at its end. Only the dragged list
  bounces. `all: false` limits it to lists with `overscroll`; a List's `overscroll={false}` opts out;
  `input: "touch"` leaves a mouse and the wheel at the ends; reduced motion turns it off. While it holds a
  list past an end, the list's metrics keep its own end (`listHooks.overscrolled`, `k.overscrolled`, read by
  each `scrollMetrics`): never stretch a list's end to where it shows past one, or each swipe at the end
  moves the end out. One finger drives a drag at a time and a second never holds the page still
  (core's `createFingers`): the newest down drives, one that rests gives way to one that moves, the press before ends
  as a cancel that presses nothing (adapter-viestack: the `touch` extension, through the core's `hooks.input`; a
  layer that needs every finger, the gestures' pinch, says `multi`; adapter-solidtv: `touchTurn`, `src/fingers.ts`;
  a primary finger, `StagePoint.primary`, forgets the fingers before it, whose lift an app's own handler may
  have kept from the adapter: never trust the page's events to bring every finger's lift). Specs
  `overscroll:` in `test/features.tsx`; math and state in `packages/core/src/overscroll/overscroll.test.ts`.
- Pull to refresh (`PullToRefresh`, `@tv-ui/base/pull-to-refresh`, styled `@tv-ui/component/pull-to-refresh`)
  is the pointer's alone too: with the adapter's `pullToRefresh({ input })` extension
  (`@tv-ui/adapter-<name>/pull-to-refresh`, `HostAdapter.pullTarget`) a finger or a mouse drag down past
  `TOUCH_SLOP`, mostly vertical, while every vertical list under it is at its top, pulls the content under
  an indicator; release past `threshold` refreshes (`onRefresh`), short of it springs back; a finger that goes back
  above its start scrolls the page on from there (`handedBack`). The keys never
  pull and the focus never moves; an app starts it from a key with `control`'s `refresh()`. With
  `overscroll` on, the pull takes a page's top first (`pullHooks.take` under adapter-solidtv, an earlier
  pointer layer under adapter-viestack) and overscroll keeps its end. Specs `pull to refresh:` in
  `test/features.tsx`; state machine in `packages/core/src/pull-to-refresh/pull-to-refresh.test.ts`.
- A swipe row (`SwipeRow`, `@tv-ui/base/swipe-row`, styled `@tv-ui/component/swipe-row`) takes its own press: a mostly
  sideways drag moves it aside over an action, a mostly vertical one is the list's. The keys do the same: Right opens
  it with the focus on the action, Left and Back close it and give the row the focus, Delete does the action. One row
  is open at a time; a press elsewhere, a scroll or the focus leaving closes it. Specs `swipe row:` in
  `test/features.tsx`.
- The hover look: under a theme and once `usePointer` runs (it sets the look, so an app without a
  pointer carries none of its code), base `Focusable` adds to a style sheet without its own `$hover` the
  theme's `focus.hover`, else core's `hoverFill`: the background changes alone, the fill (`color`) tinted
  `HOVER_FILL_TINT` (0.12) through `hoverTint` (a clear one, or none, a faint foreground), no ring or
  border, a field's frame unchanged. The node that holds the focus never takes `$hover`, its focus look
  shown or hidden by the pointer. Rows in a panel (menu items, tree and accordion rows) give their own
  `$hover` fill (`hoverColor` in a Menu's or an edit menu's look, `HOVER_TINT` through `hoverTint`);
  pictures dim a step through `pictureHover(theme)` (a `Card`'s image tint, the hero's thumbnails at
  `alpha` 0.88). The outline is opt-in: `focus.hover: hoverOutline` (core, an opt-in import) draws the hover
  ring, `hoverRing(theme)`: outside the control like the focus ring, half its width (`hoverWidth`) in
  `hoverColor` (`colors.hover`, else the foreground at 40%); a control with its own inner border (a
  Select's frame) then turns that border `colors.mutedForeground` at the same width, and pictures take
  `imageRing` in that color and width. Specs "hover: by default the hover tints…" and "hover: under a
  theme with focus.hover hoverOutline…". Give a style sheet its own `$hover` to change it.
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
- The press look (CSS's `:active`), a finger's or a pen's only: each adapter's pointer gives the enabled
  focusable a touch press is on the `$active` state `PRESS_DELAY` (80 ms) after the finger comes down, through
  core's `createPressTiming` (`packages/core/src/press-timing.ts`; `showsPress(pointerType)`), and takes it
  off at the release (a tap shorter than the delay shows it for `PRESS_TAP`, 100 ms, first), a cancel
  (`touchcancel`, `pointercancel`, the window's blur, a second finger) or when the press turns into a drag or a
  swipe (adapter-viestack: `cancelClick`, which `dragScroll`, `touch` and a caught glide call;
  adapter-solidtv: `pressHooks.cancel`, called by `dragScroll`, `touch` and a scroll bar's press). The mouse
  and the remote never set it. As it goes, the keys its look set ease back over `PRESS_FADE` (150 ms,
  ease-out): adapter-viestack through `k.pressMotion` (read by the core's `styleBox`), adapter-solidtv by `fadeOut` in `src/touch.ts`
  (the node's and its forwarded children's `transition` widened for `color` and `alpha` for that long, one
  settings object so a write meanwhile retargets it). adapter-viestack forwards `$active` through
  `Forward.active` as @solidtv/solid's `forwardStates` does. `$pressed` stays a component's own on state (a
  Switch that is on). All of it is in each adapter's opt-in `touch` extension, which also sets
  `HostAdapter.pressLook` (core's `pressStyle`); under a theme, base `Focusable` hands it a style sheet without
  its own `$active`, which adds the press fill: its `color` (clear when none) through `pressFill(color, theme)`, tinted
  `pressTint(theme)` (`focus.pressTint`, else `PRESS_FILL_TINT` 0.24) toward `colors.pressed`, else as
  `hoverTint`; `focus.pressAlpha` (default 1) fades it too; `pressTint` 0 turns it off. Pictures darken in
  every theme under `PressShade` (`packages/block/src/shared/press-shade.tsx`, core's `pressShade`: black at
  `pressTint`) over Card's artwork, ProfilePicker's avatar and the hero's thumbnails, made only where
  `pressLook` is set; their focusable takes `$active: {}` and forwards its states. `$active: {}` opts a control out. States order on both adapters: hover, active,
  focus, pressed, disabled, so a focused control keeps its focus fill. Never scales, no ring.
  Specs `press:` in `test/features.tsx` (the probes' `active(node)` and `touchCancel`).
- A layer with a scrim (Dialog, AlertDialog, Sheet, your own `Layer` with `scrim`) is modal: until
  its exit ends, nothing behind it takes a press, hover, cursor, right click, drag, wheel or touch. A
  press lands in the layer it went down on, so the click of a press on a scrim that closes its dialog
  presses nothing behind it; `onPressOutside` reaches only the layers above the one pressed (a dialog
  over a sheet closes alone), for the main button only. Never add a full-stage Focusable or a listener
  of your own to block the app: give the layer a scrim (`"#00000000"` to not dim). A Popover, with no
  scrim, lets a press outside go on after it closes. Specs `modal:` in `test/features.tsx`.
- A Scroll Bar is a 5-pixel track and thumb in a 16-pixel strip the pointer takes (`thickness`,
  `hitThickness`); hover and a drag change only the thumb's color (`thumbActive`, `thumbPressed`, from
  the theme's `scrollBar` tokens in the styled kit), never the bar's size. Do not make it grow.
- With the adapter's `scroll` extension and a Scroll Bar on a list (`scrollBar` prop or
  `<ScrollBar target>`), the wheel and the trackpad scroll that list by pixels instead, and focus
  stays where it was: the innermost list that can still move along the wheel's axis takes the
  gesture (Shift or a sideways swipe scrolls a rail), among the lists of the topmost layer under the
  pointer only (an open dialog's, never the screen behind it; nothing over its scrim). A dialog's or a
  sheet's scrolling body (base `ScrollBody`) is such a list: the wheel, its bar
  (the app's default), a drag and a swipe scroll it, and the keys step it; so is the body a styled
  dialog, alert dialog or sheet fits to the stage, or to its `bodyHeight` (`FitBody`): its controls keep
  their own Up and Down and the focused one is scrolled into view, text alone is one stop the keys step,
  and a List in it as long as its rows never scrolls itself (give such a List no height). The next arrow goes on from the focused item
  as if it showed, in one press (Down to the row below, Right to the neighbour), and the reveal
  scrolls the item it lands on into view. OK on a focused item out of view, or an arrow that moves
  nothing, scrolls it back into view first (`revealFocus`; OK is consumed, so it never presses what
  does not show). A key that enters another list the pointer scrolled lands on its remembered item,
  which the reveal scrolls into place. With the opt-in `nearestVisible`
  (`@tv-ui/adapter-solidtv/focus-entry`, after `scroll`) a key into a scrolled list lands on its
  item that shows in full nearest the focus it comes from, and that list stays put; with none in full
  view the default holds. It covers rows too: when the pointer scrolled a vertical list so the
  focused row no longer shows in full, any arrow focuses the row that shows in full nearest it (first
  at the top when the focus is above the view, last at the bottom when below; a row cut by an edge
  does not count) without scrolling back, on the item that row's list remembers if it shows in full
  (a grid's column, a tab bar's active tab), else the one nearest the focus's column; no row in full
  view keeps the default. The extension's `setKeyEntry` hook takes the key with `stopPropagation`
  (the document's focus manager never sees it, `focusVisible` on the window still does), focuses the
  row in a microtask and returns `true`. When the pointer ran the list that holds the focus along
  its own line (a rail scrolled sideways) so the focused item no longer shows in full, an arrow
  along that line lands on the item that shows in full nearest it and goes no further (the first
  press only lands; the rail stays where the pointer left it; Up and Down still leave the rail;
  `nearestAlong`). A list with `fixedFocus` takes, in every case, the item or row that shows in full
  nearest its slot (`slotCenter`), so it moves only the pixels that hold it there and its mask
  slides; `fixedSlot` lives in `view.ts` (viestack: `reveal.ts`) so `nearestVisible` carries none of
  the fixed-focus module. Inside a list whose focused item still shows in full, an arrow still
  moves one step from the focus. Pointer
  scrolling must never move focus; only a key does, in either mode.
  A row's `scrollBar()` draws no bar unless `horizontal: true`, and `ScrollBarProvider enabled={false}`
  hides every bar; in both cases the list still takes the wheel. A hidden bar takes no pointer, so
  hover and clicks reach the cards under it.
- Every screen scrolls by default: `ScrollBarProvider bar={...}` gives the app's bar once (none on a
  TV), and each block that scrolls a list draws `useScrollBar(() => props.scrollBar)` (its own bar,
  else the default, else none; `packages/base/src/list/default-scroll-bar.ts`). `TitleDetail` draws it
  over the screen's right edge for its page, `SearchPanel` for its results, `CardGrid` and
  `SettingsList` only with a `height` (without one the page scrolls them), the rails and the episodes
  as the wheel and a swipe without a bar. An app's screen draws `useScrollBar()` for its page list. A
  new block whose list can outgrow the screen takes a `scrollBar` prop and reads the default the same
  way. Test it with `packages/adapter-solidtv/test/page-scroll.test.tsx` (wheel, swipe and keys stop
  at the same end; a page that fits never moves; no default draws nothing).
- Pointer scrolling and remote scrolling share one position. The `scroll` extension writes it at
  once, past the key transition `@solidtv/solid` leaves on a list after a remote move, and stops a
  key animation still running; the wheel moves only the way its delta points, so a list the remote
  left past an end is never pulled back (`scrollListTo` in `packages/adapter-solidtv/src/scroll.ts`,
  `wheelScroll` in core). The wheel, a drag and a bar stop where the remote stops, and that end
  mirrors the start: against the stage, the space after the last child is the list's inset from the
  stage's start (a rail at `x={64}` ends 64 before the right edge, at any stage size); in a clipping
  parent, the parent's end for a column, and for a row its inset from the parent's start before it. `holdWhileFits` in `packages/adapter-solidtv/src/host.tsx` sets the
  Row's or Column's `endOffset` (which `@solidtv/solid`'s focus scrolling reads) on layout and on
  each selection, so nothing runs per frame on a TV; `listView` in `scroll.ts` gives `scrollMetrics`
  the same end (`trail`) and lives in the opt-in module so plain apps do not pay for it. Change the
  two together. The list's own end `padding` adds to it: a list at the stage's edge or in a
  clipping box that needs space after its last row gets end `padding` (as `TitleDetail` and the OTT
  app's page list do). A screen's page list ends with the screen's side inset (`sideInset`: `spacing.xl`, 64, on a 1920 stage),
  so the space below its last row at the end is the space on its sides, by every input. Test both ends (`packages/adapter-solidtv/test/scroll.test.tsx`).
  For the pointer a row also leaves after its last child at least the gap before its first, measured
  from where its view starts (its nearest clipping ancestor's start, else the stage's): its inset and
  its start padding count on both sides (`rowView` in adapter-solidtv's `scroll.ts`, `reach` in
  adapter-viestack's `geometry`). A title page's rails (64 in from the clipping box the page scrolls
  in) and a row as wide as the stage with the gutter as its `padding` stop 64 before the end, never
  flush; spec "scroll: scrolled to its end by a drag, its glide, a swipe or the wheel, a row leaves
  after its last item the gap…" in `test/features.tsx`. The keys and a click or a tap on a tab of a
  row whose `selected` the app sets do the same for a row in a clipping ancestor: its inset from that
  ancestor's start is the row's `trail` (adapter-viestack's `geometry`; adapter-solidtv's
  `holdWhileFits`, `listView`, `restingOffset`), and an `edge` row rests the tab it scrolls to that far
  in from the view's end, never flush with the edge (a phone's movie page's tabs, 16 CSS pixels in);
  spec "reveal: a row of tabs in a page that clips…".
- Press and drag scrolling is opt-in: the adapter's `dragScroll` extension (after `scroll`). It drags
  every list whose items reach past where it shows, with a bar or without one (a row of chips, a
  tab row): a list with no bar moves through `scroll.scrollTo` (`ownArea` in each adapter's
  `drag-scroll.ts`), and a bar with `drag` (`scrollBar({ drag: true })`, `{ snap: true }` to settle on
  an item) routes its list's drag through the bar instead. A list whole in its own box, inside another
  along its axis with no clip box between (a card's rows in a page), is the outer's to scroll for the
  pointer, whatever its `scroll` (`carried` in each adapter's `scroll.ts`). A press that
  moves more than 6 stage pixels (`DRAG_THRESHOLD`) is a drag: it stops the mouse moves and the
  click from reaching hover and press, so it presses nothing and moves no focus; a smaller move still
  clicks. Every drag move, the glide after it (`inertia` in `packages/core/src/scroll-bar/drag.ts`:
  exponential down to `INERTIA_SETTLE`, then its speed falls evenly to 0 and it rests on a whole
  pixel, so no frame stands still or jumps while it moves; `test/features.tsx` checks each frame's
  step) and the snap go through the bar's
  wheel handler (or `scrollTo` for a list with no bar), so drag, wheel and keys share one offset and
  one end; never move the list from the drag code itself. Its listeners are in the bubble phase, so a field's or a bar's press (taken in
  the capture phase) never becomes a drag. It works for mouse, touch and pen; a wheel or a key
  stops a glide (`packages/adapter-solidtv/src/drag-scroll.ts`). A finger's slop is 10 CSS pixels
  (`TOUCH_SLOP`, counted on the screen, not the stage) and its glide uses `TOUCH_INERTIA_TIME`. The fling's speed
  reads every sample of the last 100 ms since the press came down, its lift included (`samplesAlong`,
  `releaseVelocity`), so a flick a phone hands over as one move glides too. A dragged list, a finger's or the
  mouse's, moves once a frame to where the pointer was a sample's interval back (core's `resample`),
  since a phone's touches and a desktop browser's mouse moves come off the frames' beat (moved at each
  event, it stood still every other frame, and adapter-viestack's renderer put those frames on whole
  pixels: the list shook), and the glide makes up that lag (`inertia`'s `behind`); a snap starts from
  where the pointer let go. A sample is timed by its event's own `timeStamp` (core's `eventTime`, on
  `performance.now`'s clock), never by when its handler ran, and keeps how late it reached the page
  (`late`): touches a phone hands over together after a long frame, or each a frame late, are then still
  placed where the finger was, and `resample` reads that much further back (`RESAMPLE_LATE` at most). Add
  a sample with core's `trackSample`, never by hand: it keeps the most the drag was late, eased down by
  `LATE_EASE`, so the delay never drops at once and rises again (a frame read back in time stands the
  list still, then jumps). A
  finger's drag holds no cursor (only a mouse or a pen shows `grabbing`). Every press stops the glide
  that runs, also one a control takes, and a new glide stops the one before; a tap on another list still
  presses. A finger on a scroll bar scrolls the list, it never drags the thumb (the mouse does). A press
  and `restoreList` end the re-reveal of a freshly given focus, so nothing pulls the page from under a
  finger. Gestures that follow each other wrongly on a real phone: read them with adapter-viestack's
  `gestureDebug()` (`@tv-ui/adapter-viestack/gesture-debug`, first in `extensions`, imported on demand).
- The mouse cursor follows the pointer as on a web page (`packages/adapter-solidtv/src/cursor.ts`):
  `pointer` over the node hover marks (whatever a click presses) and over a scroll bar, `grab` over
  the rest of a list that drags, `grabbing` while it drags, the page's own elsewhere and over a
  disabled control. Hover sets it with `setCursor` in its throttled tick; a bar or a drag holds one
  over it with `holdCursor` and lets go after; a real key and leaving the page call `clearCursor`.
  It writes the canvas's `style.cursor` only when it changes. An extension gives the cursor of empty
  space through `cursorArea.at` (drag-scroll's `grab`). Never set `style.cursor` anywhere else.
- Touch is opt-in: the adapter's `touch` extension (after `scroll` and `dragScroll`) drops the
  mouse events a browser sends after a tap, in the capture phase before every other pointer
  listener, so a touch never sets `$hover`, a cursor (`pointer`, `grab`) or shows a bar; the click still comes and presses. It
  sets `touch-action: none` on the canvas. A swipe's axis is told as it becomes a
  drag, by core's `dragLock` (never your own comparison): sideways only when over `VERTICAL_BIAS` (1.5) times as far
  sideways as up or down (a thumb's arc starts sideways), the other axis when nothing scrolls that way, and it keeps
  it: a vertical swipe on a rail scrolls the page and the rail stays. Never drop a press whose axis has no list: let
  it wait. A control's own swipe (`onPointerMove`) counts a finger's slop as `TOUCH_SLOP * (e.scale ?? 1)`, never a
  number of stage pixels (12 of them are 5 CSS pixels on a phone), and returns false for what the page should scroll
  (`packages/adapter-solidtv/src/touch.ts`). A `Carousel` turns by a short drag, the mouse's as a finger's: past a fifth of an
  item, `SNAP_DISTANCE` (50 CSS pixels) at most, or on a flick; never a release threshold of your own.
  A finger that moves past `TOUCH_SLOP` presses nothing,
  even over a list that fits and does not scroll. A tap that misses presses the focusable
  nearest it within `TOUCH_REACH` (12 CSS pixels) in the layer it lands in (a dialog's or a
  sheet's panel included, never through its scrim); when that nearest one is disabled (or the tap is
  on a disabled one) it presses nothing. So a compact control
  (a 24-pixel icon) still takes a finger: size a touch layout's visuals for the eye and let the reach
  give the 44-pixel target; never pad a control's box only to catch a finger.
- Links are opt-in: a focusable with `href` (a `Link`, a card given one) is a link to the adapter's
  `links` extension (`@tv-ui/adapter-<name>/links`; `createLinks({ windows: false })` on a TV). A
  middle click (its press kept from the browser's scroll mode) and Ctrl/Cmd+click open it in a new
  tab, Shift+click in a new window, each through `window.open(url, "_blank", "noopener")` inside the
  event's own handler; a plain click still presses it. Its listeners go on before the pointer's own
  (adapter-solidtv's `pointerExtension(listen, true)`; adapter-viestack a layer at order 30, with the
  keys read from the canvas's `pointerdown` in `hooks.pointer`). OK held on a link with a menu
  (`href` and `onContextMenu`) is taken from the focus engine (`holdLinkKey` in
  `packages/base/src/host/dom.ts`): let go before `LINK_LONG_PRESS` (500 ms) it presses on the keyup;
  held, its menu opens and the repeats choose nothing. The extension applies `rightClick` (once:
  told by the adapter's `onRightClick`). The link's menu is the kit's own (`linkMenu()` from
  `@tv-ui/base/link/menu`, built on `createMenuTrigger().context` and `Menu`), never the browser's.
- A right click goes to the focusable's `onContextMenu`, and what it does not take to the host's
  `onRightClick` listeners: the app's `ContextMenu` (`@tv-ui/component/context-menu`), one menu over the whole
  app. It moves no focus; the menu gives the focus back where it was, scrolling no list.
- `onPointerDown` / `onPointerMove` / `onPointerUp` are for drags (a slider's thumb, text
  selection). Return `true` from `onPointerDown` to take the press, and `true` from `onPointerMove`
  for each move you keep: a move you do not keep goes on to the page, whose `dragScroll` then drags
  the list around you (a swipe surface that claims only sideways moves lets a vertical drag scroll the
  page), on both adapters.
- A disabled focusable ignores the pointer; a non-focusable never receives it.

## Testing focus

Use `@tv-ui/adapter-test` (see the `tv-ui-testing` skill): `node.focus()`,
`host.key("enter" | "left" | "right" | "up" | "down")` for the focus engine, `host.keyDown("Delete")`
for any other key, and `expect(root.label).toBe(...)` for what is announced. Specs that every
adapter must pass go in `test/conformance.tsx`. `@tv-ui/adapter-viestack` keeps the same rules in its
own focus engine (`packages/adapter-viestack/src/adapter.ts`) and the same extensions (`scroll`,
`reveal`, `dragScroll`, `touch`, `nearestVisible`, `focusVisible`, `fixedFocus`, one module each in
`packages/adapter-viestack/src`): a change to them changes it too, with a spec in `test/features.tsx`,
which both browser adapters run, in the same PR: every focus rule and extension works on every
adapter (owner rule 1).

Lists derived from data keep their identity (owner rule 10): when items are appended to a grid or a
rail, the made rows and the focused node stay the same nodes, so the focus and each list's
`selected` do not move. Rebuilding the array of rows on every change remakes the focused node and
drops the focus.

## A menu on the left that opens over the page

`NavLayout`'s `rail={navRail()}` (`@tv-ui/block/nav-layout/rail`) keeps its keys in two `FocusScope`s, not a
horizontal `List` (a List would draw the page over the open rail): the page's scope takes the Left its content
did not (the first column) and focuses the current item; the rail's scope takes Right, Back, Escape and
Backspace and focuses the page's List, which lands where the focus was. The rail is open while the focus is in
it (`onFocusWithin`); choosing another section closes it and leaves the focus for that section's screen. A click
on the toggle that brings the focus into the rail opens it (the turn the focus arrived in), and the scrim's
`onPointerDown` takes the press, so nothing behind is pressed. On a stage shorter than its parts the rail's
vertical List holds three children that each hold a focusable (a box with none would take the focus nowhere
under @solidtv/solid): the logo with the items' List, which scrolls itself in a clip box (`scroll="edge"`, an
explicit `y`), then `end`, then the toggle, so the logo, `end` and the toggle never scroll away; the items'
`selected` is the item focused last while the focus is in the rail, so Up from `end` lands on the last item.
Specs: "nav rail: …" in `test/features.tsx`.

- `navRail({ backToMenu: true })`: Back (Escape, Backspace, a remote's Back) that the page leaves gives the focus to
  the current section's item, opening the rail; Back from a rail opened so goes on to the app's Back (the screen
  before, the exit question), so Back never turns between the page and the rail. A rail opened by Left or the
  toggle closes on Back, as before.

## A menu bar fixed at the top, and a drawer on a phone

`NavLayout` at the top keeps its bar fixed over the page by default (`fixed`; `fixed={false}` makes it the
page's first row again). The same two-`FocusScope` pattern as the rail, along the other axis: the page's scope
takes the Up its first row did not and focuses the bar's list (`navRef`), the bar's scope takes Down and
focuses the page's List, which lands where the focus was. The page starts with a box as tall as the bar
(`topNavHeight(theme)`), marked `skipFocus` (`{...({ skipFocus: true } as object)}`) so @solidtv/solid's arrows
pass it, and the bar's height is added to the start of `scrollMargin`. The bar's fill (`colors.background`, or
NavLayout's `backdrop`) shows once the page's `listState` offset is above 0, heard through `onScroll`.
`endAt="edge"` puts `end` in a list of its own at the bar's right edge: the wordmark sits before one List
(its width the bar's less the wordmark's, measured by `onLayout`) that holds the tabs' List, a `grow` box
(`skipFocus`) and the end's List; a List's own `grow` and `justify` are not honored by every adapter, a Box's
`grow` is. The wordmark is outside every List, so with `onStartPress` it is a pointer-only press (a clear
`Focusable`, `startStyle(theme)`: no fill, a fade a step under the mouse like any picture) the remote never reaches. `drawer={navDrawer()}`
(`@tv-ui/block/nav-layout/drawer`) swaps the bar on a narrow stage (`isNarrow`) for `start`, `end` and a menu
button, and puts the items in the styled `Sheet` from the left. The Sheet spans the stage: the drawer on its
left, a clear `Focusable` over the scrim's place (a tap closes); its rows, its empty space and that place take
their own presses (`onPointerDown` true), so a tap that does not move presses a row, and a mostly horizontal
drag pulls the drawer through the base Sheet's `pull` (`by`, `held`, `back`, `across`: the panel follows at
once and the scrim fades; let go past a third of its width or flung at 0.5 px/ms it closes, else eases back).
A drag reads stage points (the event's point plus `bounds(node)`), since an adapter gives a node its points in
its own box, which the drag moves. Back closes it too. On a screen too short for the items they
scroll in a clipped box under the `header` (`scroll="edge"`, the app's default scroll bar in the drawer's
padding), the current one in view as it opens; while they fit nothing scrolls. Under adapter-solidtv a new press clears the
`suppressClick` a taken press set, so a tap right after one is pressed. Specs:
"nav layout: …" and "nav drawer: …" in `test/features.tsx`.
