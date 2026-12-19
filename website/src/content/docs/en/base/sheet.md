---
title: Sheet
description: An unstyled panel along one edge of the stage, the whole length of it, that slides in and keeps the remote.
group: Base
order: 18
---

`Sheet` is a [Dialog](/base/dialog) placed along one edge of the stage, the whole length of that edge: a drawer for settings, filters or a menu beside the screen it belongs to. With a `motion`, it slides in from that edge and back out. Everything else (focus in and back, the arrows kept inside, Back and a press outside closing it) works as in a dialog.

The rectangle comes from `sheetRect(side, size, stage, hidden)` in `@tv-ui/core/overlay`.

## Import

```tsx
import { Sheet, useOverlay, type SheetProps } from "@tv-ui/base";
```

## Usage

<tv-preview name="base/sheet/usage"></tv-preview>

```tsx
<Sheet
  title="Settings"
  color="#171717ff"
  padding={40}
  direction="column"
  gap={24}
  motion={{ duration: 250 }}
  trigger={(sheet) => (
    <Button label="Settings" onPress={sheet.open}>
      <Text>Settings</Text>
    </Button>
  )}
>
  <Text>Settings</Text>
  <Close />
</Sheet>;
```

### Sides

`side` is the edge: `"right"` (the default), `"left"`, `"top"` or `"bottom"`. `size` is its width from the left or the right (640) and its height from the top or the bottom (400):

<tv-preview name="base/sheet/sides"></tv-preview>

```tsx
<List gap={24}>
  {(["left", "right", "top", "bottom"] as const).map((side) => (
    <Sheet
      side={side}
      size={side === "top" || side === "bottom" ? 320 : 560}
      motion={{ duration: 250 }}
      trigger={(sheet) => (
        <Button label={side} onPress={sheet.open}>
          <Text>{side}</Text>
        </Button>
      )}
    >
      <Close />
    </Sheet>
  ))}
</List>;
```

## Props

Every [Dialog](/base/dialog#props) prop except `x`, `y`, `width`, `height`, `top`, `margin` and `entrance`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"left" \| "right" \| "top" \| "bottom"` | `"right"` | The edge it lies along and slides in from. |
| `size` | `number` | `640` across, `400` down | Its width (left, right) or height (top, bottom). |
| `exitMotion` | `Motion` | `motion` | Its exit, when it leaves on another curve or time than it came (speeding off its edge after it slowed into place). Set on the panel once it is in, so every adapter eases the exit with it. |
| `scrimMotion` | `Motion` | the panel's | The scrim's fade, both ways. |
| `pull` | `SheetPull` | | A drag pulling the open panel back toward its edge: `{ by, held?, back?, across? }`. While `held` the panel follows at once and the scrim fades with it (gone at `across`, default the panel's size); let go with `back` it eases back on its enter motion. Set `held: false` a frame before closing it, so it leaves from where it was on its exit. The nav drawer's drag uses it. |
| `drag` | `DialogDrag` | | Drag to close on a touch screen or with a mouse: `dragToClose()` from `@tv-ui/base/dialog/drag`. With its pill, it is a bottom sheet whatever its `side` (its `size` kept 48 below the stage's top), with a pill to drag down. See [Dialog](/base/dialog#drag-to-close). Read once. |

## States

As [Dialog](/base/dialog#states); with a `motion`, the panel's offset runs from outside the stage to its place, and the scrim fades. It leaves on `exitMotion` when given one (the styled Sheet passes the theme's `motion.sheet.exit`), its scrim on `scrimMotion`. Under reduced motion it fades in and out in place instead.

## Focus and remote keys

As [Dialog](/base/dialog#focus-and-remote-keys). A sheet keeps the arrows by default (`trap`); with `trap={false}` and no scrim, a side panel lets the arrows go back to the screen beside it.

## Mouse and pointer

As [Dialog](/base/dialog#mouse-and-pointer): a press on the scrim closes it and presses nothing behind it, and a dialog over the sheet closes alone.

## Touch

A tap inside goes to its content, a tap outside closes it. With `drag`, a finger drags its pill down to close it.

## Accessibility

The `title` and `description` are spoken when it opens; focus moves in and back.

## Adapters

As [Dialog](/base/dialog#adapters): `Overlay`, `FocusScope` and `viewport()`.

## Theme tokens

None.
