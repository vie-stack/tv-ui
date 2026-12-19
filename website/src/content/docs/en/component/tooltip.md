---
title: Tooltip
description: A styled label that appears next to a focused button after a short wait, to say what it does.
group: Component
order: 30
---

`Tooltip` names what a button does when the button alone cannot: an icon in a player's toolbar, a badge, a control whose effect needs a word. It appears next to the button half a second after the button takes focus, and goes when focus moves on. It never takes focus itself, so the remote keeps moving as if it were not there. It is built on the base [Tooltip](/base/tooltip), in inverted colors: the theme's foreground as the fill and its background as the text.

On a TV, focus is what a mouse's hover is on a computer: a tooltip follows the focus, whether it was moved by the D-pad, a click or a tap.

## Import

```tsx
import { Tooltip } from "@tv-ui/component";
```

## Usage

Wrap the button; `content` is the text:

<tv-preview name="component/tooltip/usage"></tv-preview>

```tsx
<Tooltip content="Add to my list">
  <Button>+ My list</Button>
</Tooltip>;
```

### Icon buttons

The tooltip is how an icon button tells what it does. Give the button the same `label`, which is what a screen reader says:

<tv-preview name="component/tooltip/toolbar"></tv-preview>

```tsx
<List gap={24}>
  <Tooltip content="Back 10 seconds">
    <IconButton glyph="<" label="Back 10 seconds" />
  </Tooltip>
  <Tooltip content="Pause">
    <IconButton glyph="=" label="Pause" />
  </Tooltip>
  <Tooltip content="Forward 10 seconds">
    <IconButton glyph=">" label="Forward 10 seconds" />
  </Tooltip>
</List>;
```

Moving along the row, the first tooltip waits, and the next ones show at once: once a tooltip has shown, another one within `skipDelay` (300 ms) skips the wait.

### Placement

`side` is `"top"` by default; `"bottom"`, `"left"` and `"right"` work too, and `align` lines it up (`"center"` by default). It flips to the other side when there is no room and stays on the screen:

<tv-preview name="component/tooltip/placement"></tv-preview>

```tsx
<List gap={48}>
  {(["top", "bottom", "left", "right"] as const).map((side) => (
    <Tooltip content={`side="${side}"`} side={side}>
      <Button variant="secondary">{side}</Button>
    </Tooltip>
  ))}
</List>;
```

### Shortcut

A text that fits on one line is centered in the bubble. `shortcut` shows a remote key or a keyboard shortcut that does the same, in a chip at the bubble's end after the text:

<tv-preview name="component/tooltip/shortcut"></tv-preview>

```tsx
<List gap={24}>
  <Tooltip content="Search" shortcut="S">
    <IconButton glyph="?" label="Search" />
  </Tooltip>
  <Tooltip content="Subtitles" shortcut="CC">
    <IconButton glyph="T" label="Subtitles" />
  </Tooltip>
</List>;
```

### Long text

The tooltip fits its text up to `maxWidth` (560), then wraps. Keep it short: a tooltip is read from across a room, and goes when the focus moves:

<tv-preview name="component/tooltip/long"></tv-preview>

```tsx
<Tooltip
  maxWidth={480}
  side="bottom"
  content="Downloads are kept for 30 days, or 48 hours after you start watching, whichever comes first."
>
  <Button>Download</Button>
</Tooltip>;
```

### Custom content

`content` can be any element; give it a `width`, and an `announcement` for what to say:

<tv-preview name="component/tooltip/custom"></tv-preview>

```tsx
const theme = useTheme();

<Tooltip
  width={420}
  announcement="4K, Dolby Vision, Dolby Atmos"
  content={
    <Box direction="column" gap={4}>
      <Text color={theme.colors.background}>Best quality available</Text>
      <Text color={theme.colors.mutedForeground}>
        4K · Dolby Vision · Dolby Atmos
      </Text>
    </Box>
  }
>
  <Button variant="secondary">4K</Button>
</Tooltip>;
```

### Timing

`delay` is the wait before it shows (500 ms), `closeDelay` before it goes once focus has left (150 ms), `skipDelay` the window in which the next one shows at once (300 ms). `disabled` turns it off:

<tv-preview name="component/tooltip/timing"></tv-preview>

```tsx
<List gap={24}>
  <Tooltip content="Shows at once" delay={0}>
    <Button variant="secondary">delay 0</Button>
  </Tooltip>
  <Tooltip content="Waits a second and a half" delay={1500}>
    <Button variant="secondary">delay 1500</Button>
  </Tooltip>
  <Tooltip content="Never shows" disabled>
    <Button variant="secondary">disabled</Button>
  </Tooltip>
</List>;
```

## Props

Every [base Tooltip](/base/tooltip#props) prop is accepted except `bubble` (the look comes from the theme), with these additions:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `content` | `Element \| string` | | Required: what it says. |
| `children` | `Element` | | What it is for: one or more focusable things. |
| `shortcut` | `string` | | A key that does the same, in a chip after the text. |
| `maxWidth` | `number` | `560` | The widest it gets; longer text wraps. |
| `width` | `number` | fits the text | A fixed width. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"top"` | The side it shows on. |
| `align` | `"start" \| "center" \| "end"` | `"center"` | How it lines up with the button. |
| `offset` | `number` | `12` | The gap to the button. |
| `margin` | `number` | `24` | Space kept from the screen's edges. |
| `delay` | `number` | `500` | Milliseconds of focus before it shows. |
| `closeDelay` | `number` | `150` | Milliseconds before it goes once focus has left. |
| `skipDelay` | `number` | `300` | After one closes, the next shows at once within this. |
| `announcement` | `string \| false` | the text | What it says to a screen reader; `false` for nothing. |
| `disabled` | `boolean` | `false` | Never shows. |
| `hover` | `boolean` | `false` | Also opens when a pointer hovers the trigger (needs the adapter's `desktop` extension). Focus triggers still work. |
| `open`, `defaultOpen`, `onOpenChange` | | | Shows it from the app, such as a hint on the first visit. |
| `onPlacement` | `(placement) => void` | | Where it went: `{ x, y, side, arrow }`. |
| `animated` | `boolean` | `true` | Fades in and out with the theme's motion. |

## States

| State | Look |
| --- | --- |
| hidden | Nothing drawn. |
| shown | Fill `colors.foreground`, text `colors.background` in the `sm` type, `radius.sm`, `spacing.sm` across and `spacing.xs` down; the shortcut chip in `colors.mutedForeground`. Fades in over `motion.duration`. |

## Focus and remote keys

The tooltip has no keys of its own and never takes focus; the arrows and **OK** reach the button as usual.

| Key | Action |
| --- | --- |
| Focus enters the button | Shows it after `delay` (at once within `skipDelay` of another). |
| Focus leaves | Hides it after `closeDelay`. |
| **OK** / **Enter** / click on an action trigger, or an overlay opens | Cancels any pending delay and hides it immediately. |
| **Back** / **Escape** | Hides a tooltip that is showing, and goes no further; when none is showing, Back reaches the app. |

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a button only marks it: the focus, and so the tooltip, stay where they are. A click focuses the button, so its tooltip shows after the delay. The tooltip itself takes no pointer: a click on it reaches whatever is under it.

## Touch

A tap focuses and presses the button, and its tooltip shows after the delay. Touch screens have no hover, so do not hide anything only in a tooltip that a touch user needs to see first.

## Accessibility

When it shows, the text (or `announcement`) is spoken after the button's own label, as a description: `"Pause, button"`, then `"Pause"`. Give icon buttons a `label` too: a screen reader reads the label at once, and the tooltip only after the delay.

## Adapters

It needs `Overlay`, `FocusScope` and `bounds` from the adapter: the `overlay` and `focusScope` modules of `@tv-ui/adapter-solidtv`; nothing for the pointer: it follows the focus.

## Theme tokens

`colors.foreground`, `background`, `mutedForeground`; `typography.fontFamily`, `sm`; `spacing.xs`, `sm`; `radius.sm`; `motion.duration`, `easing`.
