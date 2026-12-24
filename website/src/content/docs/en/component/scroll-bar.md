---
title: Scroll Bar
description: An opt-in scroll bar drawn in the app, for lists the mouse scrolls on a desktop or with a pointer remote.
group: Component
order: 24
---

`ScrollBar` draws a scroll bar for a [List](/components/list) inside the app's own canvas: a track along the list's viewport and a thumb as long as the share of the content that shows, as far along as the list has scrolled. The mouse drags the thumb, a click on the track pages, and the wheel or a trackpad scrolls the list by pixels. It is for apps that also run in a desktop browser or with a pointer remote: it shows while the pointer is in use and hides after a remote key, so a TV driven by the remote never shows it. It is the base [Scroll Bar](/base/scroll-bar) in the theme's look.

It is opt-in: it lives in its own subpath, and an app that never imports it ships none of its code.

## Import

```tsx
import {
  ScrollBar,
  ScrollBarProvider,
  scrollBar,
} from "@tv-ui/component/scroll-bar";
```

It needs the adapter's `scroll` extension. Under `@tv-ui/adapter-solidtv`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";

const { render } = createRendererWith([scroll]);
```

## Usage

Give the bar the list's node (from its `ref`) and its place: a vertical bar at the right edge of the box the list scrolls in, as tall as it. Move the mouse over the list, or turn the wheel:

<tv-preview name="component/scroll-bar/usage"></tv-preview>

```tsx
const [list, setList] = createSignal<HostNode>();

<Box width={900} height={560} clip>
  <List ref={setList} orientation="vertical" gap={8} autofocus>
    {settings.map((label) => (
      <Switch label={label} width={840} justify="space-between" />
    ))}
  </List>
  <ScrollBar target={list} x={884} height={560} show="always" />
</Box>;
```

The list keeps scrolling by focus as before: the remote never reaches the bar. The bar follows the list however it moves, by focus, by the wheel or by a drag.

### A row

`orientation="horizontal"` puts the bar under a row. Without a `width`, the bar is as long as the row's viewport:

<tv-preview name="component/scroll-bar/row"></tv-preview>

```tsx
const [row, setRow] = createSignal<HostNode>();

<Box width={1400} height={140}>
  <List ref={setRow} autofocus>
    {episodes.map((episode) => (
      <Button>{episode.title}</Button>
    ))}
  </List>
  <ScrollBar
    target={row}
    orientation="horizontal"
    y={100}
    width={1400}
    show="always"
  />
</Box>;
```

### Only with the pointer

By default (`show="pointer"`) the bar shows once the mouse moves or the wheel turns, and fades out at the next remote key. Press an arrow key here, then move the mouse:

<tv-preview name="component/scroll-bar/pointer"></tv-preview>

```tsx
<ScrollBar target={list} x={884} height={560} />;
```

`show="scroll"` shows it only while the list moves (and for `hideDelay` milliseconds after, 1000 by default) or while the pointer is over it, the remote's scrolling included. `show="always"` keeps it on. None of them draws a bar when everything fits.

### In a block

The blocks that scroll a list take a `scrollBar` prop: [ContentRail](/blocks/rail), [ContinueWatchingRail](/blocks/continue-watching), [CardGrid](/blocks/grid), [EpisodeList](/blocks/episodes) and [SettingsList](/blocks/settings-list). Pass `scrollBar()`: the block puts the bar in place, over a vertical list's right edge. A row (a rail) draws no bar by default: it still takes the wheel with Shift, a sideways swipe and the remote. `scrollBar({ horizontal: true })` draws one under its cards. The block only knows the prop's type, so a block without a bar carries no bar code.

```tsx
const bar = scrollBar({ horizontal: true });

<ContentRail
  title="Trending now"
  width={1856}
  items={titles}
  scrollBar={bar}
/>;
```

`scrollBar(options)` takes every `ScrollBar` prop but `target`, `orientation`, `x`, `y`, `width` and `height`, plus `placement` and `horizontal`. The feature is a function of a slot (the list, its orientation and its viewport in the container), which a screen of your own can call too:

<tv-preview name="component/scroll-bar/feature"></tv-preview>

```tsx
const bar = scrollBar({ show: "always" });
const [list, setList] = createSignal<HostNode>();

<Box width={900} height={560} clip>
  <List ref={setList} orientation="vertical" gap={8} autofocus>
    {settings.map((label) => (
      <Button width={840}>{label}</Button>
    ))}
  </List>
  {bar({
    target: list,
    orientation: "vertical",
    x: 0,
    y: 0,
    width: 900,
    height: 560,
  })}
</Box>;
```

### Turn them all off

`ScrollBarProvider` is the app-wide switch (and holds the [default bar](#every-screen-scrolls-by-default)): every bar below it is drawn only while `enabled` is on, and it follows a change at once, so a "Show scroll bars" setting can flip it. Off, no bar is drawn and none takes the pointer; the wheel and the trackpad still scroll.

```tsx
import { ScrollBarProvider } from "@tv-ui/component/scroll-bar";

const [showBars, setShowBars] = createSignal(true);

<ScrollBarProvider enabled={showBars()}>
  <App />
</ScrollBarProvider>;
```

Without a provider, the bars are on.

### Every screen scrolls by default

Give the app's bar once, as the provider's `bar`, and every block below draws it for its list when it gets no `scrollBar` of its own: a title's page ([Title Detail](/blocks/title-detail)), a grid or a settings list with a `height`, the search results, and the rails and the episodes (which take the wheel and a swipe and draw no bar). Each screen taller than the window then scrolls as one page by the wheel, the bar, a drag and a swipe; the keys still move the focus and the page follows it; a page that fits does not move. A screen of your own reads the same bar with `useScrollBar()` from `@tv-ui/component` and draws it for its page list:

```tsx
const touchScreen =
  navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;
const bars = desktop
  ? scrollBar({ drag: true })
  : touchScreen
    ? scrollBar({ drag: true, show: "scroll" })
    : undefined;

<ScrollBarProvider bar={bars}>
  <App />
</ScrollBarProvider>;

// In a screen: its page list and the app's bar.
const bar = useScrollBar();
const [page, setPage] = createSignal<HostNode>();

<Box width={stage.width} height={stage.height}>
  <List
    ref={setPage}
    orientation="vertical"
    padding={[0, 0, 64, 0]}
    scroll="edge"
  >
    {rows}
  </List>
  {bar()?.({
    target: page,
    orientation: "vertical",
    x: 0,
    y: 0,
    width: stage.width,
    height: stage.height,
  })}
</Box>;
```

Give a page list at the top of the screen the screen's side inset (`spacing.xl`, 64) as its end padding: scrolled to its end by any input, it then keeps below its last row the space it keeps on its sides.

A block's own `scrollBar` wins over the default. A vertical grid or settings list without a `height` takes no default: it does not scroll by itself, the page around it does.

### Only on a desktop or a touch screen

A TV app that also runs in a desktop browser or on a phone, a tablet or a laptop with a touch screen gives the bars there only, as the [OTT app](/blocks/ott-demo) does. Tell a touch screen by what the device can do (`navigator.maxTouchPoints`, `any-pointer: coarse`), never by its user agent or its size; a laptop with a mouse and a touch screen gets both. On a TV `bars` is undefined: the provider adds nothing, and every block draws what it drew without it.

```tsx
const tv = /Web0S|Tizen|SMART-TV/i.test(navigator.userAgent);
const desktop = !tv && matchMedia("(hover: hover) and (pointer: fine)").matches;

export const bars = desktop ? scrollBar() : undefined;

<ContentRail items={titles} width={1856} scrollBar={bars} />;
```

### Where the remote goes on after the pointer

After the mouse, a drag or a swipe scrolled a list, the remote's focus may be out of view. An arrow key still goes on from it, as if it showed: **Down** from a card whose row scrolled off the screen focuses the row below, and **Right** from a card scrolled out of its rail focuses its neighbour, each scrolled into view where the arrows would have left it. Nothing scrolls back first, and one key is enough. A key that enters another list the pointer scrolled (Down into a rail scrolled sideways) focuses the item that list remembered and scrolls it into place. **OK** on a focused item that is out of view brings it back into view and presses nothing, so what you press is what you see; an arrow with nowhere to go does the same. Focus never stays hidden.

An app can choose instead to have the remote go on from what shows, with the adapter's `nearestVisible` extension, after `scroll` (an app on `@tv-ui/app` has it by default). It changes three things, and nothing scrolls back for any of them:

- **A key into a list the pointer scrolled** lands on its item that shows in full nearest the focus it comes from (the same column, else the one nearest the view), and that list does not scroll.
- **An arrow from a row the pointer scrolled out of view.** When the wheel, a bar, a drag or a swipe scrolled a page, a grid or any other vertical list so the focused row no longer shows in full, the next arrow focuses a row that does, and the page stays where the pointer left it:

| The focused row is | Key | Focus goes to |
| --- | --- | --- |
| above the view | **Down** or **Up** | the first row in full view, at the top |
| below the view | **Up** or **Down** | the last row in full view, at the bottom |
| above or below | **Left** or **Right** | the same row as for Up and Down: the one nearest the old row |

A row shows only when its items show in full: a row cut by the top or the bottom edge is passed over for the next one in. A key that points away from the view (Up with the focused row above it) lands on the row nearest the old one too, not on a row out of view: the ring always lands where you can see it, closest to where you left it, and the next press goes on from there. In that row, the focus goes where a key into it would land when that item shows in full (a grid keeps the focus's column, a tab bar its active tab, so the shown season does not change), else on the item that shows in full nearest the old focus's column (a rail the pointer scrolled sideways). A long grid has made every row that shows, so the rows it has not made never take part.

- **An arrow along a list the pointer ran the focus out of.** When the wheel, a bar, a drag or a swipe scrolled the rail that holds the focus (or any list, along its own line) so the focused card no longer shows in full, the next arrow along that list (**Left** or **Right** in a rail) lands on the card that shows in full nearest it, and the rail stays where the pointer left it:

| The focused card is | Key | Focus goes to |
| --- | --- | --- |
| off the view's start | **Left** or **Right** | the first card in full view |
| off the view's end | **Left** or **Right** | the last card in full view |

The first press only lands: it puts the ring on a card you can see and goes no further, so you never skip past what is on screen, and the next press moves on from there. **Up** and **Down** still leave the rail as they always do. A rail whose focused card still shows in full is left to the keys as before.

A list with fixed focus (`fixedFocus`) keeps its focus at one place, so in each of the three cases it takes the card (or the row) that shows in full nearest that place instead: the list then moves only the few pixels that put it exactly there, and a focus mask slides to it, with no jump back and forth. With `scrollPastEnd`, a rail the wheel ran to its very end lands on its last card, already at the place.

Where no row shows in full, the default holds: the key moves one step from the focus and scrolls to it, as it does in a rail where no card shows in full. Once the focus is back, the arrows move and scroll as they always do. With the adapter's `focusVisible`, the ring hidden under the pointer shows again on the row the key lands on, in the same press.

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { nearestVisible } from "@tv-ui/adapter-solidtv/focus-entry";

const { render } = createRendererWith([scroll, nearestVisible]);
```

It runs on the first key after a pointer scroll only, and an app that does not import it does not ship it. A TV without a pointer runs none of it. Hover never moves focus either way.

## Wheel and trackpad

With the bar on a list, the wheel and the trackpad scroll that list by pixels, as a web page scrolls, instead of stepping its focus:

- A mouse wheel's notch eases over 200 ms; lines and pages (`deltaMode` 1 and 2) become pixels first. Notches that come while the list is still moving add up.
- A trackpad's deltas are followed as they come, the platform's momentum included. The list moves once per frame, to where all the events of that frame go.
- A vertical list takes the up-and-down wheel. A row takes a sideways swipe, or the wheel with Shift held.
- The innermost list under the pointer takes a gesture first (a rail inside a page takes a sideways swipe, the page the up-and-down wheel) and keeps it until the gesture ends. At its end it stops, without jitter; the next gesture goes on to the list around it.
- The end is where the remote's own scrolling stops: the last item in full, with the list's gap twice after it (nothing after it when the list sits in a `clip` box, whose edge is the end). The thumb then reaches the end of the track.
- While the pointer scrolls, focus stays where it is. The first arrow after it moves on from the focus, which need not show, and scrolls the item it lands on into view; **OK** on a focused item out of view brings it back into view, eased, and does nothing else.
- With reduced motion (the platform's setting, or the theme's `motion.reduced`), notches, pages and that return jump instead of easing.

`wheel={false}` leaves the wheel to the lists, which then step their focus as the arrow keys do.

## Drag to scroll

`drag` lets the pointer grab the list and drag it, as a carousel on a web page does. It is off by default. Turn it on for a desktop app, with the adapter's `dragScroll` extension after `scroll`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";

const { render } = createRendererWith([scroll, dragScroll]);
const bars = scrollBar({ drag: true });

<ContentRail items={titles} width={1856} scrollBar={bars} />;
```

- Press on the list and move: once the pointer has moved more than 6 pixels, it is a drag. The content follows the pointer 1:1, nothing is pressed and focus does not move; the cursor shows `grabbing`. A press that moves less still clicks as before. Before the press, the cursor is `pointer` over an item (a click presses it) and `grab` over the rest of the list.
- Let go while moving: the list glides on and slows down (its speed from the last 100 ms, decaying exponentially), its speed falling evenly to 0 at the end so it never stops mid-move, and comes to rest on a whole pixel, or at the end it reaches, without going past it. Each frame of the glide moves a little less than the one before. A press while it glides stops it there and presses nothing.
- `drag: { snap: true }` eases to the nearest item's start on release instead of gliding.
- A drag goes through the same scrolling as the wheel: it stops at the same end, and the wheel and the arrow keys go on from where the drag left the list (an arrow moves on from the focus, and the item it lands on scrolls into view).
- Sideways, it drags the innermost row under the press; up and down, the innermost vertical list (a rail inside a page drags sideways, the page up and down).
- A finger or a pen drags the same way. A finger's press becomes a drag past 10 CSS pixels (`TOUCH_SLOP`), whatever the stage's scale, so a tap that jitters still presses; its fling glides on longer, as a phone's own scrolling does (`TOUCH_INERTIA_TIME`, 500 ms: 0.998 of its speed each millisecond). The fling's speed counts from where the finger came down to where it lifted, so a quick flick that a busy phone hands over as a single move glides on too. A phone's touches come off the frames' beat (two in one frame, none in the next), so a finger's list does not jump to each one: once a frame it moves to where the finger was a sample's interval back (`resample` in `@tv-ui/core`, at most `RESAMPLE_DELAY`, 34 ms), an even step each frame; the glide after it makes up that little lag. Each touch is timed by when the browser made it (its event's `timeStamp`, `eventTime`), never by when the page got it: a phone holds the touches made during a long frame (a big picture's upload) and hands them over together after it, and the list then reads that much further back (at most `RESAMPLE_LATE`, 67 ms, more), so it still moves an even step each frame instead of standing still and then jumping. A mouse's drag moves the same way, once a frame: a desktop browser may hand its moves over on no frame's beat too, and a list moved at each one stood still every other frame and shook. While a finger drags a list, the page under it does not pan.
- With reduced motion, the release does not glide.
- **Every list drags, with a bar or without one.** With `dragScroll`, a press and drag scrolls any list whose items reach past where it shows: a row of chips or tabs, a rail, a column, a plain [List](/components/list) with no bar. A bar's `drag` sends the drag through the bar (the drag, the wheel and the bar share one offset) and adds `snap`; without one the drag moves the list directly, with the same feel: the content follows the pointer to a fraction of a pixel, glides on and stops where the keys stop, and the release clicks nothing.
- **A click or a tap on an item a list cuts** focuses it where it shows and scrolls nothing: the list stays where the pointer left it. In a list whose `selected` the app sets (genre or filter chips), the press chooses, and the chosen item comes into view. See [List: mouse and pointer](/base/list#mouse-and-pointer).

Nothing of it runs on a TV driven by the remote: it listens only to the pointer, and an app that does not import `dragScroll` ships none of its code. A wheel or a remote key stops a glide.

## Touch: phones and tablets

On a phone or a tablet, add the adapter's `touch` extension after `scroll` and `dragScroll`, and give the bars `drag`. A finger then works the app as it works a native app:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { touch } from "@tv-ui/adapter-solidtv/touch";

const { render } = createRendererWith([scroll, dragScroll, touch]);
// A phone's bars show only while their list scrolls.
const bars = scrollBar({ drag: true, show: "scroll" });
```

- **A swipe scrolls.** Up and down scrolls the innermost vertical list under the finger (the screen), sideways the innermost row (a rail). The axis is told once the finger moved past the slop, sideways only when it moved clearly sideways (`VERTICAL_BIAS`, 1.5 times as far as up or down), since a thumb swipes up in an arc whose first pixels go sideways; where nothing scrolls that way the swipe waits for the other axis. It stays for the whole swipe: a vertical swipe that starts on a rail scrolls the screen, and a rail does not drift while the screen scrolls.
- **The release glides** and slows down as a phone's own scrolling does, and stops at the list's end, the same end the remote and the wheel stop at. A touch during the glide stops it there and presses nothing.
- **A tap presses** what it lands on and focuses it, as a click does, with no hover look: the mouse events a browser sends after a tap are dropped before they reach hover, so only a real mouse shows `$hover` and changes the cursor (a finger's drag shows no `grabbing` either). A press that moves more than 10 CSS pixels (`TOUCH_SLOP`) is a swipe, which presses nothing and moves no focus, whether or not a list scrolled under it.
- **A tap reaches past small controls.** A finger covers more than a pixel: a tap that lands on nothing pressable presses the enabled control nearest it within 12 CSS pixels (`TOUCH_REACH`, from `@tv-ui/core`), in the layer it lands in (a dialog's panel, or the app; never through a dialog's scrim). So a 24-pixel icon takes taps over 48 pixels, and controls can stay compact on a phone while each still takes a finger. Of two controls, the nearer wins; a tap on a control is always that control's, a tap on a disabled control (or nearer a disabled one than any other) presses nothing, and a mouse click never reaches.
- **The canvas takes every gesture** (`touch-action: none`): no page pan, no pinch or double-tap zoom, no pull to refresh. A long press opens neither the browser's menu nor a text selection.

Nothing of it runs until a finger touches the screen, and an app that does not import `touch` ships none of its code. Under `@tv-ui/adapter-solidtv`, the app also keeps its page from scrolling (a fixed `body`) and sizes its stage for the phone; the [OTT app](/apps/ott) shows both.

## Props

Every [base Scroll Bar](/base/scroll-bar#props) prop except `track`, `thumb`, `thumbActive` and `thumbPressed`, which come from the theme. The base props:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `target` | `HostNode \| (() => HostNode \| undefined) \| undefined` | required | The List it follows and scrolls, from its `ref`. A function is read in a reactive scope, so the bar can come before the list mounts. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | The list's direction. Read once. |
| `show` | `"pointer" \| "scroll" \| "always" \| "never"` | `"pointer"` | When it shows. `never` draws nothing, and the wheel still scrolls. Never when everything fits. |
| `hideDelay` | `number` | `1000` | Milliseconds it stays after the list stops, with `show="scroll"`. |
| `thickness` | `number` | `scrollBar.thickness`, else 5 | Thickness of the track and thumb. |
| `hoverThickness` | `number` | `scrollBar.hoverThickness`, else `thickness` | Thickness while the pointer is over the bar or drags it. By default the bar does not grow. |
| `hitThickness` | `number` | `scrollBar.hitThickness`, else 16 | The bar's width (or height) for the pointer: a strip wider than the drawn bar, so a mouse finds it easily. |
| `minThumb` | `number` | `scrollBar.minThumb`, else 48 | The shortest the thumb gets. |
| `motion` | `Motion` | `motion.duration`, `motion.easing` | How the bar fades. None while motion is reduced. |
| `wheel` | `boolean` | `true` | The wheel and the trackpad scroll the list while the pointer is over it. Read once. |
| `drag` | `boolean \| { snap?: boolean }` | `false` | Press and drag scrolls the list (with the adapter's `dragScroll`); `snap` settles on an item. See [Drag to scroll](#drag-to-scroll). Read once. |
| `onScroll` | `(offset: number) => void` | | Called with the offset the bar scrolled the list to. |
| `x`, `y` | `number` | | The bar's place. |
| `width`, `height` | `number` | | A vertical bar's `height` is its length (default: the list's viewport) and `width` its breadth (default `hitThickness`); the other way round for a row. |

`scrollBar(options)` takes the same props but `target`, `orientation`, `x`, `y`, `width` and `height`, plus:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `placement` | `"inside" \| "outside"` | `"inside"` for a vertical list, `"outside"` for a row | `inside` draws the bar over the viewport's far edge, `outside` just past it (under a row's cards). |
| `horizontal` | `boolean` | `false` | Draw a bar on a row (a rail) too. Off, a row draws none and still takes the wheel with Shift and sideways swipes. |

`ScrollBarProvider` takes:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Whether the bars below are drawn. Off, none is drawn and none takes the pointer; the wheel, a drag and a swipe still scroll. |
| `bar` | `ScrollBarFeature` | | The default bar of every block below that gets no `scrollBar` of its own; `useScrollBar()` reads it in a screen of the app. Leave it out on a TV. Read once. See [Every screen scrolls by default](#every-screen-scrolls-by-default). |

## States

| State | Look |
| --- | --- |
| Hidden | `alpha` 0: in key mode with `show="pointer"`, when the list is still with `show="scroll"`, or when everything fits. |
| Shown | A `colors.muted` track and a `colors.mutedForeground` thumb, `thickness` thick against the far edge. |
| Hover | The thumb turns `colors.foreground` (`scrollBar.thumbActive`); the track and thumb keep their size. |
| Drag | The thumb stays `colors.foreground` (`scrollBar.thumbPressed`, else `thumbActive`); still the same size. |

Fading uses `motion.duration` and `motion.easing`.

## Focus and remote keys

It takes no focus and no keys: the remote scrolls the list by moving its focus, as before. After the pointer scrolled a list, the next **Up**, **Down**, **Left** or **Right** moves on from the focus as if it showed, and the item it lands on scrolls into place; **OK** on a focused item out of view brings it back into view instead of pressing it. Either hides the bar. With the adapter's `nearestVisible`, a key that enters a list the pointer scrolled focuses what shows there instead, an arrow from a row scrolled out of view focuses the nearest row that shows, and an arrow along a rail the pointer ran the focus out of lands on the nearest card that shows (see [Where the remote goes on after the pointer](#where-the-remote-goes-on-after-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** over the bar's 16-pixel strip turns the thumb `colors.foreground` and shows the `pointer` cursor; the bar does not grow. It does not move focus to what is under it.
- **Drag** the thumb: the list follows, by the content's length over the room the thumb has to move.
- **Click** the track before or after the thumb: the list pages that way by 90% of its viewport, eased. The click does not press what is under the bar.
- **Wheel** and **trackpad**: see [Wheel and trackpad](#wheel-and-trackpad).
- **Press and drag** the list itself, with `drag`: see [Drag to scroll](#drag-to-scroll).

## Accessibility

The bar says nothing and is never focused: a screen reader follows the focus, which the remote moves item by item. The list's items announce themselves as before.

## Adapters

It needs the adapter's optional `scroll` (see [Host components](/base/host#scrolling)). Under `@tv-ui/adapter-solidtv` it comes from `@tv-ui/adapter-solidtv/scroll`, installed with `createRendererWith([scroll])`. Without it, the bar draws nothing and the lists work as before. `drag` also needs the adapter's drag scrolling: under `@tv-ui/adapter-solidtv`, `dragScroll` from `@tv-ui/adapter-solidtv/drag-scroll`, after `scroll`. Without it, `drag` does nothing. `nearestVisible`, from `@tv-ui/adapter-solidtv/focus-entry`, after `scroll`, has a key into a list the pointer scrolled land on what shows there, and an arrow from a row the pointer scrolled out of view land on the nearest row that shows.

## Theme tokens

`scrollBar.thickness`, `scrollBar.hoverThickness`, `scrollBar.hitThickness`, `scrollBar.minThumb`, `scrollBar.track`, `scrollBar.thumb`, `scrollBar.thumbActive` and `scrollBar.thumbPressed`, all optional; without them `colors.muted` (track), `colors.mutedForeground` (thumb), `colors.foreground` (the thumb under the pointer and, without `thumbPressed`, while it drags), a 5-pixel bar that keeps its size under the pointer, a 16-pixel strip for the pointer, and a 48-pixel shortest thumb. `motion.duration` and `motion.easing` for the fade.

```tsx
const theme = {
  ...darkTheme,
  scrollBar: {
    thickness: 4,
    hitThickness: 20,
    thumb: "#737373ff",
    thumbActive: "#a3a3a3ff",
    thumbPressed: "#fafafaff",
  },
};
```
