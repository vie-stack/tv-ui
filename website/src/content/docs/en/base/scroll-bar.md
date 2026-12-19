---
title: Scroll Bar
description: An unstyled, opt-in scroll bar for a List, driven by the mouse, the wheel and the trackpad.
group: Base
order: 13
---

`ScrollBar` is an unstyled scroll bar for a [List](/base/list), drawn inside the app: a track along the list's viewport and a thumb as long as the share of the content that shows, as far along as the list has scrolled. The pointer drags the thumb, a press on the track pages, and the wheel or a trackpad scrolls the list by pixels; hovering the bar or dragging it changes only the thumb's look, never its size. It takes no focus. The look comes from your props; the styled [Scroll Bar](/components/scroll-bar) gives it the theme's.

It is opt-in: an app that never imports `@tv-ui/base/scroll-bar` ships none of its code.

## Import

```tsx
import { ScrollBar, scrollBar } from "@tv-ui/base/scroll-bar";
```

## Usage

<tv-preview name="base/scroll-bar/usage"></tv-preview>

```tsx
const [list, setList] = createSignal<HostNode>();

<Box width={900} height={560} clip>
  <List ref={setList} orientation="vertical" gap={8} autofocus>
    {rows.map((row) => (
      <Button label={row.label} width={840} height={72} style={look}>
        <Text fontSize={30}>{row.label}</Text>
      </Button>
    ))}
  </List>
  <ScrollBar
    target={list}
    x={884}
    height={560}
    show="always"
    track={{ color: "#262626ff" }}
    thumb={{ color: "#a3a3a3ff" }}
    thumbActive={{ color: "#cececeff" }}
    thumbPressed={{ color: "#fafafaff" }}
  />
</Box>;
```

`target` is the list's node, from its `ref`; a function (a signal) lets the bar be made before the list mounts. The list's viewport is the box it sits in: its parent's length, from where the list starts in it.

### The bar's geometry

A vertical bar's `height` is its track's length (default: the viewport's) and its `width` the strip the pointer takes (default `hitThickness`, 16); a row's bar the other way round. The drawn track and thumb are `thickness` thick (5) against the far edge (the right of a vertical bar, the bottom of a row's) and stay so while the pointer is over the bar or drags it: only the thumb's look changes (`thumbActive`, then `thumbPressed`). The strip is wider than what it draws, so a mouse finds the thin bar easily. A `hoverThickness` of your own grows the drawn bar under the pointer, inside the same strip.

The arithmetic is in `@tv-ui/core/scroll-bar`, as plain functions: `thumbGeometry(metrics, track, minThumb)` (the thumb's start and length), `dragScroll` (the offset a drag asks for), `pageScroll` and `trackPressDirection` (a press on the track), `wheelScroll`, `wheelPixels`, `wheelAlong` and `wheelKind` (the wheel), `revealScroll` (bringing an item into view) and `scrollBarVisible`.

### For a block

`scrollBar(options)` returns a `ScrollBarFeature`: what a block's `scrollBar` prop takes. The block calls it with a `ScrollBarSlot` (`target`, `orientation`, and its viewport's `x`, `y`, `width` and `height`), and `scrollBarRect(slot, breadth, placement)` puts the bar over the viewport's far edge (`inside`, the default for a vertical list) or just past it (`outside`, the default for a row). A row gets the wheel and no bar unless the options ask for one with `horizontal: true`.

`ScrollBarProvider` (`enabled`) is the app-wide switch: below it, the bars are drawn only while `enabled` is on, and the wheel scrolls either way. Its `bar` is the app's default bar: a block given no `scrollBar` draws it for its list, so every screen taller than the window scrolls by the wheel, the bar, a drag and a swipe. A block reads it with `useScrollBar(() => props.scrollBar)` from `@tv-ui/base` (its own bar, else the default, else none), and a screen of the app with `useScrollBar()`. Leave `bar` out on a TV: the blocks then draw what they drew without it. See [Every screen scrolls by default](/components/scroll-bar#every-screen-scrolls-by-default).

```tsx
<SettingsList items={items} height={600} scrollBar={scrollBar({ thumb })} />;
```

## Props

Every [Box](/base/host#box) prop except `children` and `direction`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `target` | `HostNode \| (() => HostNode \| undefined) \| undefined` | required | The List it follows and scrolls. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | The list's direction. Read once. |
| `show` | `"pointer" \| "scroll" \| "always" \| "never"` | `"pointer"` | `pointer`: while the pointer is in use (a mouse moved, a wheel turned), hidden after a remote key. `scroll`: while the list moves and while the pointer is over the bar. `always`. `never` draws nothing, and the wheel still scrolls. Never when everything fits. |
| `hideDelay` | `number` | `1000` | Milliseconds the bar stays after the list stops, with `show="scroll"`. |
| `thickness` | `number` | `5` | Thickness of the drawn track and thumb. |
| `hoverThickness` | `number` | `thickness` | Thickness of the drawn track and thumb while the pointer is over the bar or drags it. By default the bar does not grow. |
| `hitThickness` | `number` | `16` | The bar's breadth: the strip along the list's edge that takes the pointer. Never less than what it draws. |
| `minThumb` | `number` | `48` | The shortest the thumb gets on a long content. |
| `track` | `BoxStyle` | | Look of the track. Its radius defaults to half its thickness. |
| `thumb` | `BoxStyle` | | Look of the thumb. |
| `thumbActive` | `BoxStyle` | | Look of the thumb while the pointer is over the bar, over `thumb`. |
| `thumbPressed` | `BoxStyle` | `thumbActive` | Look of the thumb while the pointer drags it or holds a press on the track, over `thumb` and `thumbActive`. |
| `motion` | `Motion` | 150 ms, `ease-out` | How the bar fades (and grows, with a `hoverThickness`). None while motion is reduced. |
| `wheel` | `boolean` | `true` | The wheel and the trackpad scroll the list while the pointer is over it. Read once. |
| `drag` | `boolean \| { snap?: boolean }` | `false` | Press and drag on the list scrolls it through this bar, with the mouse, a finger or a pen; `snap` settles on the nearest item's start. Needs the adapter's `scroll.drag`, whose `dragScroll` drags every list that scrolls, with a bar or without one. Read once. |
| `onScroll` | `(offset: number) => void` | | Called with the offset the bar scrolled the list to: a drag, a press on the track, the wheel. |

## States

| State | Look |
| --- | --- |
| Hidden | `alpha` 0. A hidden bar lets presses through to what is under it. |
| Shown | `track` and `thumb`, `thickness` thick. |
| Hover | `thumbActive` over `thumb`; the same size. |
| Drag | `thumbPressed` over `thumbActive` and `thumb`; the same size. |

## Focus and remote keys

It takes no focus and no keys; the list scrolls by focus as before. After the pointer scrolled a list, the next arrow moves on from the focus even when it is out of view, and the item it lands on scrolls into view; **OK** on a focused item out of view brings it back into view and does nothing else.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** over the bar's strip changes the thumb's look (`thumbActive`), never its size, shows the `pointer` cursor and never moves focus to what is under it.
- **Drag** the thumb to scroll: the list moves by its scroll room over the thumb's room.
- **Press** the track before or after the thumb to page by 90% of the viewport (`PAGE_FRACTION`), eased; holding the press then drags from there.
- The **wheel** and the **trackpad** scroll the list by pixels: a wheel's notch eases, a trackpad's swipe is followed as it comes, once a frame. A vertical list takes the up-and-down wheel, a row a sideways swipe or Shift with the wheel. The innermost list under the pointer takes a gesture and keeps it; at its end it stops, and the next gesture goes to the list around it. At both ends the offset is clamped, at the end the remote reaches: see [Where scrolling stops](/base/list#where-scrolling-stops). See [Scroll Bar](/components/scroll-bar#wheel-and-trackpad).
- With `drag`, a **press and drag** on the list scrolls it: past 6 pixels (`DRAG_THRESHOLD`) the press is a drag that presses nothing and moves no focus, the content follows 1:1, and the release glides on (`inertia`: it slows down exponentially, then its speed falls evenly to 0 and it rests on a whole pixel) or snaps (`snapScroll`). A finger's press becomes a drag past 10 CSS pixels instead (`TOUCH_SLOP`), and its release glides with a longer time constant (`TOUCH_INERTIA_TIME`). With the adapter's `touch`, a finger works the whole app this way: see [Touch](/components/scroll-bar#touch-phones-and-tablets). Each move reaches the list through the same handler as the wheel, so they share one offset and one end. See [Drag to scroll](/components/scroll-bar#drag-to-scroll).

## Accessibility

The bar is never focused and announces nothing: a screen reader follows the focus, which the remote moves item by item, and each item announces itself.

## Adapters

It needs the adapter's optional `scroll` (see [Host components](/base/host#scrolling)): it reads the list's metrics each frame it moves, moves it, and gives the bar the pointer and the wheel. Under `@tv-ui/adapter-solidtv` it comes from `@tv-ui/adapter-solidtv/scroll`: `createRendererWith([scroll])`. Without it, `ScrollBar` draws nothing. `drag` uses the adapter's optional `scroll.drag`: under `@tv-ui/adapter-solidtv`, the `dragScroll` extension from `@tv-ui/adapter-solidtv/drag-scroll`, after `scroll`. Without it, `drag` does nothing.

## Theme tokens

None. The styled [Scroll Bar](/components/scroll-bar) reads the theme.
