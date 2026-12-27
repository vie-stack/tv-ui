---
title: Button
description: The styled button for TV screens.
group: Component
order: 21
---

The styled `Button` is the base [Button](/base/button) with a complete look: theme colors per variant, a height and padding from the type scale, rounded corners, and the theme's focus fill when focused (`colors.focus`, or the ring outside it with `focusStyle="ring"`). Its text is its `children`, which is also what the announcer reads.

## Import

```tsx
import { Button } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/button/usage"></tv-preview>

```tsx
<Button autofocus onPress={() => player.play()}>
  Play
</Button>;
```

## Variants

<tv-preview name="component/button/variants"></tv-preview>

```tsx
<List>
  <Button variant="primary">Play</Button>
  <Button variant="secondary">Add to list</Button>
  <Button variant="ghost">Trailer</Button>
  <Button variant="danger">Remove</Button>
</List>;
```

| Variant | Background | Text |
| --- | --- | --- |
| `primary` (default) | `colors.primary` | `colors.primaryForeground` |
| `secondary` | `colors.secondary` | `colors.secondaryForeground` |
| `ghost` | transparent | `colors.foreground` |
| `danger` | `colors.destructive` | `colors.destructiveForeground` |

## Sizes

<tv-preview name="component/button/sizes"></tv-preview>

```tsx
<Button size="sm">Skip intro</Button>
<Button size="md">Play</Button>
<Button size="lg">Start watching</Button>
```

| Size | Text | Height | Horizontal padding |
| --- | --- | --- | --- |
| `sm` | `typography.sm` | `sm.lineHeight + 2 × spacing.xs` (48) | `spacing.sm` (16) |
| `md` (default) | `typography.md` | `md.lineHeight + 2 × spacing.xs` (56) | `spacing.md` (24) |
| `lg` | `typography.lg` | `lg.lineHeight + 2 × spacing.xs` (68) | `spacing.lg` (40) |

Numbers in brackets are for the default themes.

On a phone held upright (a theme from `narrowTheme`) an `md` or `lg` button is at least 36 CSS pixels tall, a finger's size (`controlHeight` and `NARROW_CONTROL_HEIGHT` in `@tv-ui/core`), its text still centered; an `sm` button stays compact, for chips and tags. A TV, a desktop and a tablet keep the heights above.


## Icon

An `icon` draws an icon or a small picture before the text; it is given the size to draw:

<tv-preview name="component/button/icon"></tv-preview>

```tsx
<Button icon={(size) => <Icon icon={search} size={size} />}>Search</Button>;
```

## Props

Every [base Button](/base/button) prop (`onPress`, `disabled`, `label` and every [Box](/base/host#box) prop) is accepted, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | required | The text on the button. |
| `icon` | `(size: number) => Element` | | Draws an icon or a small picture before the text, `size` high (the line height of its `size`). Not announced. |
| `variant` | `"primary" \| "secondary" \| "ghost" \| "danger"` | `"primary"` | Color scheme, see above. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Text size, height and padding, see above. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How focus shows: `"fill"` turns the button to `colors.focus` with its text in `colors.focusForeground`; `"ring"` draws the `focus.ringWidth` ring in `colors.ring` outside it, against its edge (`focus.ringOffset` away when the theme sets one). |
| `label` | `string` | `children` | What the announcer reads, when it should differ from the text. |
| `onPress` | `() => void` | | Called on Enter and on a pointer click. |
| `disabled` | `boolean` | `false` | Dims the button to 40% and removes it from navigation; it ignores Enter, hover and click. |

Props you pass override the built-in style, for example `width={320}` for a fixed width.

## States

| State | Look |
| --- | --- |
| `$focus` | `colors.focus` fill, text in `colors.focusForeground`; with `focusStyle="ring"`, the `focus.ringWidth` ring in `colors.ring` outside the button, against its edge. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| `$disabled` | 40% opacity. |

## Focus and remote keys

- **Enter** calls `onPress`.
- Put buttons in a [List](/components/list) to move between them with the arrow keys.
- A disabled button is skipped by navigation and ignores Enter.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** shows the hover look (its fill tinted 12% toward `foreground`, or `background` when it is near the foreground; never a ring) and leaves the focus where it is.
- **Click** focuses the button and presses it.
- **Click** calls `onPress`, the same path as Enter.
- **Disabled:** a disabled button ignores hover and click.
- **Turning it off:** the pointer is off until the app calls [`usePointer`](/base/pointer); `usePointer({ enabled: false })` or an `enabled` accessor turns it off app-wide. There is no per-component switch: only a disabled component is out of the pointer's reach.

## Accessibility

On focus the announcer reads `label`, or the button text when there is no `label`:

<tv-preview name="component/button/accessibility"></tv-preview>

```tsx
<Button variant="ghost" label="Back to home">
  Back
</Button>; // announces "Back to home"
```

## Adapters

Works on every adapter: it is built only from [host components](/base/host) and theme tokens. Under `@tv-ui/adapter-solidtv`, the rounded corners and border draw through @solidtv/solid's default shaders, which the app registers at startup (`registerDefaultShaders`).

## Theme tokens

`colors.primary`, `primaryForeground`, `secondary`, `secondaryForeground`, `foreground`, `destructive`, `destructiveForeground`, `ring`; `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.md`; `focus.scale`, `focus.ringWidth`; `motion.duration`, `motion.easing`.
