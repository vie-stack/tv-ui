---
title: Marquee
description: Unstyled one-line text that scrolls sideways while its item is focused or hovered, when it is too long for its box.
group: Base
order: 48
---

`Marquee` draws one line of text in a box of a given `width`. Text that fits shows as it is. Text that is too long is cut with an ellipsis, and while the marquee is `active` (its item is focused or hovered) it rests for a moment, then scrolls sideways at a constant speed so the whole line can be read, rests at the end of the pass and starts over. When it stops being active it is back at its start, cut with an ellipsis again. It takes no focus: put it inside the focusable it names and turn it on with `createMarqueeTrigger`.

## Import

```tsx
import { Marquee, createMarqueeTrigger } from "@tv-ui/base";
```

## Usage

Move to a row with the remote, or hover it with the mouse: a title that does not fit starts to move after a second.

<tv-preview name="base/marquee/usage"></tv-preview>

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
      <Marquee
        fontSize={30}
        lineHeight={40}
        color="#fafafaff"
        width={420}
        active={trigger.active()}
      >
        {props.title}
      </Marquee>
    </Focusable>
  );
}
```

`createMarqueeTrigger(props)` returns `active`, which is `true` while the focusable holds the focus with its focus look showing, or while the pointer hovers it, and `focusable`, the `onFocusChange` and `onHover` handlers to spread on it. They call the `onFocusChange` and `onHover` of the `props` you pass, so the focusable keeps its own.

### Timing and loop

Without `active`, a marquee always moves. The first line uses the defaults, the second `loop="reset"`, the third a faster speed, a shorter delay and a wider gap, and the last one is never active.

<tv-preview name="base/marquee/options"></tv-preview>

```tsx
<Marquee {...line}>{title}</Marquee>
<Marquee {...line} loop="reset" pause={1000}>
  {title}
</Marquee>
<Marquee {...line} speed={120} delay={300} gap={120}>
  {title}
</Marquee>
<Marquee {...line} active={false}>
  {title}
</Marquee>
```

One pass:

1. It rests at its start for `delay` (1 s by default), still cut with an ellipsis.
2. It moves left at `speed` pixels per second (60 by default), so a long title takes longer than a short one.
3. It rests for `pause` (1.5 s by default) at the end of the pass.
4. It starts over. With `loop="gap"`, the default, a copy of the line follows `gap` pixels (64) behind it, so the pass ends with the title back where it started, read from its first letter, with no jump. With `loop="reset"`, the line moves only until its end meets the box's end, rests there, and then shows its start again at once.

The gap loop is the default because on a TV it never jumps: the eye follows one smooth movement and the title comes round to its start, where the next pass waits.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | required | The text, on one line. |
| `width` | `number` | required | The box's width. Text wider than this is cut with an ellipsis, and moves while `active`. |
| `active` | `boolean` | `true` | Whether it moves. Set it from `createMarqueeTrigger`. |
| `speed` | `number` | `60` | Pixels per second. The text is sharpest at a speed that is a whole number of pixels a frame: 60 on a 60 Hz screen, 50 on a 50 Hz one. |
| `delay` | `number` | `1000` | Milliseconds at rest before each pass. |
| `pause` | `number` | `1500` | Milliseconds at rest at the end of each pass. |
| `loop` | `"gap" \| "reset"` | `"gap"` | How it starts over, see above. |
| `gap` | `number` | `64` | With `loop="gap"`: pixels between the end of the text and its copy. |
| `fontFamily`, `fontSize`, `fontWeight`, `lineHeight`, `color` | | | The text's look. The box is `lineHeight` high (1.3 times `fontSize` without it). |
| `x`, `y`, `alpha` | `number` | | The box's place and opacity. |

## States

| State | Look |
| --- | --- |
| fits | The text, still. No clock runs. |
| too long, not active | Cut at `width` with an ellipsis (with the adapter's `truncate` extension, every character that fits stays before it). No clock runs. |
| too long, active | After `delay`, the whole text and its copy, uncut, move inside a box that clips them at `width`. |
| reduced motion | Never moves: cut with an ellipsis. |

## Focus and remote keys

A marquee takes no focus. It moves while the focusable around it holds the focus (with `createMarqueeTrigger`), and stops when the focus leaves.

## Mouse and pointer

With [`usePointer`](/base/pointer) and the adapter's `hover` extension, `createMarqueeTrigger` turns it on while the pointer is over its focusable and off when the pointer leaves. While the pointer is in use the focus look hides (the adapter's `focusVisible`), and so does the focused item's marquee: only the hovered one moves.

## Accessibility

The text is not announced by itself: the focusable around it carries the `label`, which should hold the whole title. Under reduced motion (the platform's setting or the theme's `motion.reduced`) the text never moves.

## Adapters

Works on every adapter: it needs text, a clipping box and the adapter's `measureText`. It moves one box that carries the line (and its copy) inside the clipping box, a [`smooth`](/base/host) one: drawn on every frame, to a fraction of a pixel, so each frame moves it as far as its time asks for, at any canvas size. No text is laid out or drawn again while it moves, and at rest it is on whole pixels, sharp. It steps on the adapter's frame clock (`frames`, from the `motion` extension); without it, on the browser's animation frames. Hover needs the `hover` extension. Only one marquee runs at a time in practice: the focused or hovered one.

## Theme tokens

None. The styled [Marquee](/components/marquee) reads the theme.
