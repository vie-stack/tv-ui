---
title: Swipe Row
description: An unstyled row that a drag moves aside to show one action behind its end.
group: Base
order: 56
---

`SwipeRow` is a `Focusable` in a box of its size, with one action behind its end. A finger or a mouse drags the row toward its start and the action shows; past a third of the action's width, or on a flick, the row stays open, else it springs back. One row is open at a time. It has no colors of its own. For the themed one, use the styled [Swipe Row](/components/swipe-row).

## Import

```tsx
import { SwipeRow } from "@tv-ui/base/swipe-row";
```

It is an opt-in subpath: an app that does not import it carries none of it.

## Usage

<tv-preview name="base/swipe-row/usage"></tv-preview>

```tsx
<List orientation="vertical" gap={12} autofocus>
  <For each={items()} keyed={(item) => item.id}>
    {(item) => (
      <SwipeRow
        width={880}
        height={80}
        label={item().title}
        onPress={() => open(item())}
        style={rowStyle}
        actionLabel="Delete"
        actionWidth={180}
        actionStyle={{ color: "#b91c1cff", radius: 12 }}
        action={<Text color="#ffffffff">Delete</Text>}
        onAction={() => remove(item().id)}
      >
        <Text>{item().title}</Text>
      </SwipeRow>
    )}
  </For>
</List>;
```

The action's box lies under the whole row and is only there while the row is aside, so give the row an opaque fill. What the action shows is centered in its `actionWidth`.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width`, `height` | `number` | | The row's size. Both are required; the action is as tall. |
| `onPress` | `() => void` | | Called on OK, a click or a tap on the row; never by a swipe, nor by the tap that closes it. |
| `actionLabel` | `string` | | Names the action, announced when it takes the focus. Required. |
| `actionWidth` | `number` | | How far the row slides. Required. |
| `onAction` | `() => void` | | What the action does. The row closes first. |
| `action` | `Element \| ((focused) => Element)` | | What the action shows. A function gets whether it has the focus. |
| `actionStyle` | `BoxStyleSheet` | | The action's look, with `$focus` for the remote. |
| `keys` | `boolean` | `true` | Right shows the action with the focus on it, and the Delete key does it. |
| `motion` | `Motion` | 200 ms, `"ease-out"` | How the row slides open, closed or back. |
| `onOpenChange` | `(open) => void` | | Called with `true` when the row opens and `false` when it closes. |

Every other [Focusable](/base/host) prop goes to the row.

## States

| State | What happens |
| --- | --- |
| closed | Only the row is made. |
| dragged | The row follows the pointer; past the action's width it follows less and less. |
| open | The row rests `actionWidth` aside. |
| disabled | No press, swipe or key. |
| reduced motion | The row lands open or closed at once. |

## Focus and remote keys

Right on the row opens it with the focus on the action; OK there calls `onAction`; Left and Back close it, with the focus back on the row. The Delete key on the row calls `onAction` at once. When the focus leaves an open row, it closes. `keys={false}` turns Right and Delete off.

## Mouse and pointer

With [usePointer](/base/pointer) running, a mouse drags the row past 10 pixels. A press elsewhere, a scroll of a list around it, or a press on the open row closes it; that press does nothing else to a row.

## Touch

A finger's swipe starts past 10 CSS pixels when it goes mostly sideways; one that goes up or down is the list's for good. A cancel (the browser takes the finger) puts the row back as it was.

## Accessibility

- `label` and `actionLabel` are announced when the row and the action take the focus.
- The keys do what the swipe does; with `keys={false}` give the action a button elsewhere.

## Adapters

It works the same on both adapters and needs no extension of its own. Closing on a scroll uses the `scroll`, `reveal` and `focusScope` extensions; add `dragScroll` and `touch` where fingers scroll the list.
