---
title: Tooltip
description: An unstyled label that shows next to the focused node after a delay, never taking focus or the pointer.
group: Base
order: 20
---

`Tooltip` wraps one or more focusable nodes and shows its `content` next to the focused one after a short wait, while the focus stays inside. It is drawn on an inert layer: it never takes the focus or a press, so the remote and the pointer act as if it were not there. Moving from one tooltip to the next shows the next one at once.

The timing rule is `tooltipDelay(now, lastClosedAt, delay, skip)` in `@tv-ui/core/overlay`, with `TOOLTIP_DELAY` (500), `TOOLTIP_CLOSE_DELAY` (150) and `TOOLTIP_SKIP_DELAY` (300).

## Import

```tsx
import { Tooltip, type TooltipProps } from "@tv-ui/base";
```

## Usage

<tv-preview name="base/tooltip/usage"></tv-preview>

```tsx
<List gap={24}>
  {["Play", "Restart", "Subtitles"].map((name) => (
    <Tooltip
      content={<Text color="#0a0a0aff">{name}</Text>}
      announcement={name}
      width={200}
      height={48}
      bubble={{ color: "#fafafaff", radius: 8, padding: [8, 16] }}
    >
      <Button label={name}>
        <Text>{name[0]}</Text>
      </Button>
    </Tooltip>
  ))}
</List>;
```

The wrapper is a row [FocusScope](/base/host#overlays) around its children: give it Box props to lay them out.

## Props

The wrapper's Box props, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `Element \| string` | | Required: what it shows. |
| `children` | `Element` | | What it is for. |
| `bubble` | `BoxProps` | | The look of the box around the content. |
| `width` | `number` | `320` | The box's width. |
| `height` | `number` | the content's | The box's height. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | The focused node's side it shows on. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | How it lines up. |
| `offset` | `number` | `12` | The gap to the node. |
| `margin` | `number` | `24` | Space kept from the stage's edges. |
| `delay` | `number` | `500` | Milliseconds of focus before it shows. |
| `closeDelay` | `number` | `150` | Milliseconds before it hides once focus has left. |
| `skipDelay` | `number` | `300` | After one hides, the next shows at once within this. |
| `announcement` | `string \| false` | `content` when a string | Spoken when it shows. |
| `disabled` | `boolean` | `false` | Never shows. |
| `open`, `defaultOpen`, `onOpenChange` | | | Shows it from the app. |
| `motion` | `Motion` | none | Its fade. |
| `onPlacement` | `(placement) => void` | | Where it went: `{ x, y, side, arrow }`. |

## States

Shown or hidden; with a `motion`, the box's alpha fades.

## Focus and remote keys

It takes no focus. Focus entering its children starts the delay; leaving starts the close delay. Activating an interactive trigger (`onPress`) or opening a modal/overlay layer (`Dialog`, `Sheet`, `Popover`, `Menu`) cancels any pending show timer and hides the tooltip immediately. **Back** or **Escape** hides a shown tooltip and is consumed; when none is shown, Back goes on to the app.

## Mouse and pointer

Its layer is inert: the pointer passes through it. By default, hovering a child does not move the focus or show the tooltip; pass `hover` (with the adapter's `desktop` extension) to show the tooltip on pointer hover as well while keeping focus triggers working. A click or a tap focuses the child, which also shows it. While it shows it follows its trigger (a page that scrolls takes it along), and it hides once the trigger is out of view.

## Touch

A tap focuses a child; the tooltip shows after the delay.

## Accessibility

`announcement` (or a string `content`) is spoken when it shows, after what is being said: the child's own label first, the tooltip after. Give every child a `label` of its own; the tooltip only adds to it.

## Adapters

`Overlay` (with `inert`), `FocusScope` (for `onFocusWithin` and Back), `bounds(node)` and `activeNode()`. In `@tv-ui/adapter-solidtv`, the `overlay` and `focusScope` modules; an inert layer is left out of the pointer's hit test.

## Theme tokens

None.
