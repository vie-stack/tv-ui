---
title: Swipe Row
description: A list row that a finger swipes aside to show one action behind it, such as Delete.
group: Component
order: 77
---

`SwipeRow` is a row with one action behind its end: a finger (or a mouse's drag) moves the row aside and "Delete" shows, in the theme's destructive color. Past a third of the action's width, or on a quick swipe, the row stays open; short of it, it springs back. One row is open at a time. The remote and a keyboard reach the same action with Right. It is built on the base [Swipe Row](/base/swipe-row).

## Import

```tsx
import { SwipeRow } from "@tv-ui/component/swipe-row";
```

It is an opt-in subpath: an app that does not import it carries none of it.

## Usage

Swipe a row to the left and press Delete, or press Right, then OK. Undo puts the last one back.

<tv-preview name="component/swipe-row/usage"></tv-preview>

```tsx
<List orientation="vertical" gap={12} autofocus>
  <For each={shows()} keyed={(show) => show.id}>
    {(show) => (
      <SwipeRow
        width={900}
        height={96}
        label={show().name}
        onPress={() => open(show())}
        actionLabel="Delete"
        onAction={() => remove(show())}
      >
        <Text>{show().name}</Text>
      </SwipeRow>
    )}
  </For>
</List>;
```

Give the row its `width` and `height`; the action is as tall. A swipe is easy to make by mistake, so do not lose anything for good at once: remove the row and offer Undo for a few seconds (a [Notification](/components/notification) with an action), or ask in an [Alert Dialog](/components/alert-dialog).

### Another action

`tone` changes the action's color and `action` what it shows. Without `action` it shows its label.

<tv-preview name="component/swipe-row/anotherAction"></tv-preview>

```tsx
<SwipeRow
  width={900}
  height={96}
  label={title}
  actionLabel="Mark as watched"
  tone="primary"
  onAction={markWatched}
>
  <Text>{title}</Text>
</SwipeRow>;
```

## Props

Every [base Swipe Row](/base/swipe-row#props) prop except `actionStyle`, with these of its own:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | The row's size. Both are required. |
| `onPress` | `() => void` | | Called on OK, a click or a tap on the row; never by a swipe, nor by the tap that closes it. |
| `actionLabel` | `string` | | Names the action: its text, and what is announced when it takes the focus. Required. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How the row and its action show focus: the focus fill, or the focus ring (around the row; inside the action, which the row's place cuts). |
| `onAction` | `() => void` | | What the action does. The row closes first. |
| `tone` | `Tone` | `"danger"` | The action's color. |
| `actionWidth` | `number` | the label's width and `spacing.lg` on both sides | How far the row slides. |
| `action` | `Element \| ((focused) => Element)` | the label | What the action shows. |
| `keys` | `boolean` | `true` | Right shows the action with the focus on it, and the Delete key does it. |
| `motion` | `Motion` | 200 ms, `"ease-out"` | How the row slides open, closed or back. |
| `onOpenChange` | `(open) => void` | | Called when the row opens or closes. |

The row is a [Focusable](/base/host): it takes its `label`, `disabled`, `autofocus`, `style` and layout props.

## States

| State | Look |
| --- | --- |
| closed | A `surface` row with the theme's `md` corners; the action is not made. |
| dragged | The row follows the finger, the action behind it; past the action's width it follows less and less. |
| open | The row rests aside by the action's width. |
| focused | The row, or the action, in the theme's focus fill. |
| disabled | At 40%; no press, swipe or key. |
| reduced motion | The row lands open or closed at once; it still follows the finger. |

## Focus and remote keys

| Key | Does |
| --- | --- |
| OK on the row | `onPress`. |
| Right on the row | Shows the action, with the focus on it. |
| OK on the action | `onAction`. |
| Left or Back on the action | Closes the row, with the focus back on it. |
| Delete on the row | `onAction`, without opening the row. |
| Up, Down | Go on to the next row; the open one closes. |

Where Right leads elsewhere (a panel beside the list), set `keys={false}` and give the action another place, such as a button on the row's own page.

## Mouse and pointer

With [usePointer](/base/pointer) running, a drag to the left past 10 pixels moves the row, as a finger does. A click presses the row. A press elsewhere, a scroll or a click on the open row closes it, and that press does nothing else to a row.

## Touch

A finger's swipe starts past 10 CSS pixels, and only when it goes mostly sideways: a swipe up or down scrolls the list as before, even when it starts on a row. A swipe never presses the row, and a second row opened closes the first.

## Accessibility

- Give `label` and `actionLabel`; both are announced when they take the focus.
- A swipe is never the only way: the keys do the same. With `keys={false}` give the action a button elsewhere.
- Announce what was removed, and where to undo it.

## Adapters

It works the same on both adapters and needs no extension of its own. Closing on a scroll uses the `scroll`, `reveal` and `focusScope` extensions, which `@tv-ui/app` turns on; add `dragScroll` and `touch` where fingers scroll the list.

## Theme tokens

`colors.surface` (the row), `destructive` and `destructiveForeground` (the action), `focus` and `focusForeground` (the focused part); `radius.md`; `spacing.lg` (beside the action's label); `typography.fontFamily`, `md`; `motion.reduced`.
