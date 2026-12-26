---
title: Popover
description: An unstyled panel next to the node that opened it (or at a point), placed and flipped to stay on the stage.
group: Base
order: 19
---

`Popover` is an unstyled panel above the app, next to what opened it: under a button, beside a poster, at the point of a right click. It places itself on the side you ask for, flips to the other side when there is no room, and is kept inside a boundary (the stage). It has no scrim: the app stays in view. Like a dialog, it takes the focus when it opens, keeps the arrows inside, closes on Back or a press outside and gives the focus back.

The placing is `placeAnchored({ anchor, size, side, align, offset, boundary, margin, flip })` in `@tv-ui/core/overlay`, a plain function.

## Import

```tsx
import { Popover, useOverlay, type PopoverProps } from "@tv-ui/base";
```

## Usage

<tv-preview name="base/popover/usage"></tv-preview>

```tsx
const [quality, setQuality] = createSignal("Auto");

<Popover
  width={360}
  color="#171717ff"
  radius={16}
  padding={24}
  gap={12}
  trigger={(popover) => (
    <Button label="Quality" onPress={popover.toggle}>
      <Text>Quality</Text>
    </Button>
  )}
>
  {["Auto", "1080p", "720p"].map((q) => (
    <Item onPick={setQuality}>{q}</Item>
  ))}
</Popover>;
```

`open()` anchors it to the node that has the focus: the trigger that was just pressed. `anchor` names another node.

### Sides

<tv-preview name="base/popover/sides"></tv-preview>

```tsx
<List gap={24}>
  {(["top", "bottom", "left", "right"] as const).map((side) => (
    <Popover
      side={side}
      width={280}
      trigger={(popover) => (
        <Button label={side} onPress={popover.toggle}>
          <Text>{side}</Text>
        </Button>
      )}
    >
      <Text>{`side="${side}"`}</Text>
    </Popover>
  ))}
</List>;
```

### At a point

`openAt(x, y)` opens it at a point on the stage, for a right click; `point` does the same as a prop:

<tv-preview name="base/popover/atPoint"></tv-preview>

```tsx
<Popover
  width={360}
  trigger={(popover) => (
    <Focusable
      label="Poster"
      onPress={() => popover.open()}
      onContextMenu={(e) => (popover.openAt(e.x, e.y), true)}
    >
      <Text>Poster</Text>
    </Focusable>
  )}
>
  <Item onPick={setPicked}>Play</Item>
  <Item onPick={setPicked}>Add to my list</Item>
</Popover>;
```

## Props

The panel's [Box](/base/host#box) props, the [Dialog](/base/dialog#props)'s open-state and closing props (`open`, `defaultOpen`, `onOpenChange`, `closeOnBack`, `closeOnPressOutside`, `onBeforeClose`, `onClose`, `trap`, `autofocus`, `restoreFocus`, `layer`, `announce`, `motion`), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `(control: PopoverTriggerControl) => Element` | | Drawn in place; `control` has `open()`, `close()`, `toggle()`, `openAt(x, y)`, `opened()`. |
| `anchor` | `HostNode` | the focused node | What it opens next to. |
| `point` | `{ x, y }` | | A point to open at, in place of an anchor. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | The anchor's side it opens on. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | How it lines up along that side. |
| `offset` | `number` | `12` | The gap to the anchor. |
| `flip` | `boolean` | `true` | Goes to the other side when this one has no room and that one has more. |
| `boundary` | `Rect` | the stage | The rectangle it stays in. |
| `margin` | `number` | `24` | Space kept from the boundary's edges. |
| `width` | `number` | `480` | Its width. |
| `height` | `number` | the content's | Its height. |
| `onPlacement` | `(placement: { x, y, side, arrow }) => void` | | Where it went: the side after a flip, and `arrow`, the anchor's center along its edge. |

## States

`opened()` on the trigger's control. With a `motion`, it fades in and out.

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Arrows** | Move inside it; never out (`trap`, default `true`). |
| **Back** / **Escape** | Closes it with `"back"`, and focus returns to the trigger. |

## Mouse and pointer

Hover and presses reach its content. A press anywhere outside closes it (`"outside"`), and a press on the trigger right after does not open it again, so a click on the trigger toggles it. The app around it is not covered, but takes no press while it is open. It follows its anchor when that moves, and with `trap` nothing behind it scrolls while it is open.

## Touch

A tap inside goes to its content, a tap outside closes it.

## Accessibility

Focus moves in when it opens and back when it closes. `announce` is spoken when it opens.

## Adapters

`Overlay`, `FocusScope`, `bounds(node)` (the anchor's place) and `viewport()`. `rightClick` in `@tv-ui/adapter-solidtv` reports right clicks to `onContextMenu`, for `openAt`.

## Theme tokens

None.
