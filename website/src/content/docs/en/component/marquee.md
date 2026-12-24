---
title: Marquee
description: One line of text in the theme's type that scrolls sideways while its item is focused or hovered, when it is too long.
group: Component
order: 68
---

`Marquee` is one line of text in the theme's type. When it is too long for its `width` it is cut with an ellipsis, and while its item is focused or hovered it scrolls sideways so the whole line can be read; text that fits never moves. It is built on the base [Marquee](/base/marquee). For the titles of cards, rails and grids, use `titleMarquee()` from [Card](/blocks/card#title-marquee).

## Import

```tsx
import { Marquee, createMarqueeTrigger } from "@tv-ui/component";
```

## Usage

Move to a row with the remote, or hover it with the mouse:

<tv-preview name="component/marquee/usage"></tv-preview>

```tsx
function Row(props: { title: string }) {
  const trigger = createMarqueeTrigger();
  return (
    <Focusable
      label={props.title}
      width={460}
      height={72}
      {...trigger.focusable}
    >
      <Marquee width={420} active={trigger.active()}>
        {props.title}
      </Marquee>
    </Focusable>
  );
}
```

`createMarqueeTrigger()` is `true` while the focusable holds the focus with its focus look showing, or while the pointer hovers it. Spread its `focusable` handlers on the focusable; pass the focusable's own `onFocusChange` and `onHover` to it (`createMarqueeTrigger(props)`) to keep them.

### Sizes

<tv-preview name="component/marquee/sizes"></tv-preview>

```tsx
<Marquee size="sm" width={360}>
  Small: The Glass Orchard…
</Marquee>
<Marquee size="md" width={360}>
  Medium: The Glass Orchard…
</Marquee>
<Marquee size="lg" width={360}>
  Large: The Glass Orchard…
</Marquee>
```

### Timing and loop

Without `active`, a marquee always moves.

<tv-preview name="component/marquee/timing"></tv-preview>

```tsx
<Marquee width={420}>Gap loop: a copy follows the title round</Marquee>
<Marquee width={420} loop="reset" pause={1000}>
  Reset loop: rests at the end, then shows the start again
</Marquee>
<Marquee width={420} speed={120} delay={300}>
  Faster, shorter delay
</Marquee>
```

A pass rests for `delay` (1 s), moves at `speed` pixels per second (60), rests for `pause` (1.5 s) and starts over. The default `loop="gap"` lets a copy follow the line `gap` pixels (64) behind, so the title comes back to its start with no jump, which is the easiest to follow on a TV. `loop="reset"` stops when the end of the line shows, then shows its start again at once. See the [base Marquee](/base/marquee#timing-and-loop).

## Props

Every [base Marquee](/base/marquee#props) prop except `fontFamily`, `fontSize` and `lineHeight`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | required | The text, on one line. |
| `width` | `number` | required | The box's width. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Type size from the theme. |
| `color` | `Color` | `colors.foreground` | Text color. On a focus fill, pass `focusFill(theme).ink`. |
| `fontWeight` | `FontWeight` | regular | The weight, as [`Text`](/base/host#font-weights)'s: a title in the semibold face passes `typography.weight?.title`. |
| `active` | `boolean` | `true` | Whether it moves. |
| `speed`, `delay`, `pause` | `number` | `60`, `1000`, `1500` | Pixels per second; milliseconds before and after each pass. |
| `loop`, `gap` | `"gap" \| "reset"`, `number` | `"gap"`, `64` | How it starts over. |

## States

| State | Look |
| --- | --- |
| fits | `colors.foreground` text, still. |
| too long, not active | Cut with an ellipsis. |
| too long, active | Moves inside its box after `delay`. |
| reduced motion | Never moves. |

## Focus and remote keys

A marquee takes no focus. It moves while the focusable around it holds the focus, through `createMarqueeTrigger`.

## Mouse and pointer

With [`usePointer`](/base/pointer) and the adapter's `hover` extension, the hovered item's marquee moves and stops when the pointer leaves. While the pointer is in use, the focused item's marquee stops with its focus look.

## Accessibility

The focusable around it announces the whole title in its `label`; the marquee itself says nothing. Under reduced motion it never moves.

## Adapters

Works on every adapter: text, a clipping box, `measureText`, and the adapter's frame clock (the `motion` extension; a 16 ms timer without it). Hover needs the `hover` extension.

## Theme tokens

`colors.foreground`; `typography.fontFamily`, `sm`, `md`, `lg`; `motion.reduced`.
