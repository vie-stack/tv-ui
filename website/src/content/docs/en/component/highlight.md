---
title: Highlight
description: Styled text annotations in seven styles — highlight, circle, box, bracket, crossed-off, strike-through and underline.
group: Component
order: 74
---

`Highlight` draws a visual annotation around or over text (or any element) using the theme's colors, typography, radius and motion tokens. It supports seven styles — `"highlight"`, `"circle"`, `"box"`, `"bracket"`, `"crossed-off"`, `"strike-through"` and `"underline"` — with optional draw-in animation that stops once complete and respects reduced motion. Built on the base [Highlight](/base/highlight).

## Import

```tsx
import { Highlight } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/highlight/usage"></tv-preview>

```tsx
<Highlight type="highlight">Highlight</Highlight>
<Highlight type="circle" tone="warning">
  Circle
</Highlight>
<Highlight type="box" tone="info">
  Box
</Highlight>
<Highlight type="bracket" tone="success">
  Bracket
</Highlight>
<Highlight type="crossed-off" tone="danger">
  Crossed-off
</Highlight>
<Highlight type="strike-through" tone="danger">
  Strike-through
</Highlight>
<Highlight type="underline">Underline</Highlight>
```

### Inline with text

Default padding is symmetric vertically, so a `Highlight` placed inside a centered row aligns with plain `Text` beside it:

<tv-preview name="component/highlight/inline"></tv-preview>

```tsx
<Box direction="row" align="center" gap={10}>
  <Text fontSize={30} lineHeight={40}>
    Watch the
  </Text>
  <Highlight type="circle" tone="warning">
    premiere
  </Highlight>
  <Text fontSize={30} lineHeight={40}>
    tonight in
  </Text>
  <Highlight type="underline">4K HDR</Highlight>
</Box>;
```

### Bracket sides

With `type="bracket"`, pick `"both"` (default), `"left"`, or `"right"` through `brackets`:

<tv-preview name="component/highlight/brackets"></tv-preview>

```tsx
<Highlight type="bracket" brackets="both">
  Both sides
</Highlight>
<Highlight type="bracket" brackets="left" tone="success">
  Left only
</Highlight>
<Highlight type="bracket" brackets="right" tone="warning">
  Right only
</Highlight>
```

### Sizes and tones

<tv-preview name="component/highlight/sizes"></tv-preview>

```tsx
<Highlight type="underline" size="sm">
  Small
</Highlight>
<Highlight type="box" size="md" tone="info">
  Medium
</Highlight>
<Highlight type="circle" size="lg" tone="warning">
  Large
</Highlight>
```

### Controlling and animating draw-in

Toggle `active` to show or hide the annotation; stagger multiple marks with `delay` and `duration`. Press OK on the button to replay:

<tv-preview name="component/highlight/interactive"></tv-preview>

```tsx
<Highlight type="highlight" active={active()} duration={400} delay={0}>
  New
</Highlight>
<Highlight
  type="circle"
  tone="warning"
  active={active()}
  duration={500}
  delay={150}
>
  Featured
</Highlight>
<Highlight
  type="underline"
  tone="success"
  active={active()}
  duration={400}
  delay={300}
>
  Top Pick
</Highlight>
```

## Props

Every [base Highlight](/base/highlight#props) prop except `fontFamily`, `fontSize` and `lineHeight`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string \| Element` | required | Plain text (measured with `measureText`) or a custom element (measured from layout). |
| `type` | `"highlight" \| "circle" \| "box" \| "bracket" \| "crossed-off" \| "strike-through" \| "underline"` | `"highlight"` | Annotation style. |
| `brackets` | `"left" \| "right" \| "both"` | `"both"` | Which sides to draw when `type="bracket"`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Type size from `theme.typography`. |
| `tone` | `"primary" \| "secondary" \| "danger" \| "success" \| "warning" \| "info"` | | Semantic color from `theme.colors`. Defaults to `colors.ring` (35% alpha for `"highlight"`). Ignored when `color` is set. |
| `color` | `Color` | from `tone` or `colors.ring` | Explicit fill or stroke color. |
| `textColor` | `Color` | `colors.foreground` | Text color when `children` is plain text. |
| `strokeWidth` | `number` | `3` (or `borderWidth + 1`) | Stroke thickness in stage pixels for stroke types. |
| `padding` | `number \| [v, h] \| [t, r, b, l]` | by `type` | Space around the annotated content. |
| `radius` | `number` | `radius.sm` | Corner radius for `"highlight"` fill and `"box"` outline. |
| `active` | `boolean` | `true` | Shows or hides the annotation. |
| `animated` | `boolean` | `true` | Animates draw-in when `active` turns `true`; `false` draws at once. |
| `duration` | `number` | `motion.duration * 2` | Draw-in duration, in milliseconds. |
| `delay` | `number` | `0` | Wait before draw-in starts, in milliseconds. |
| `easing` | `Easing` | `motion.easing` | Easing curve for the draw-in. |

## States

| State | Look |
| --- | --- |
| `active` (default) | Annotation drawn around or over the text; `"highlight"` sits behind text at 35% alpha so `colors.foreground` reads cleanly in both themes. |
| `active={false}` | Plain text or element with no annotation. |
| reduced motion, `animated={false}` | Full annotation drawn immediately with no frame loop. |

## Focus and remote keys

A highlight takes no focus and handles no keys. Place it inside or beside a focusable control when the text belongs to an action.

## Mouse and pointer

No pointer handling: hover and clicks pass through.

## Accessibility

- Do not rely on the annotation color or style alone to carry meaning (pair a crossed-off price with the new price, or include the status in the surrounding label).
- While motion is reduced (`motion.reduced` or the platform's setting), the annotation appears at once without animating.

## Adapters

Works on every adapter (`@tv-ui/adapter-solidtv` and `@tv-ui/adapter-viestack`). `"highlight"`, `"box"`, `"bracket"`, `"strike-through"` and `"underline"` draw with plain boxes alone. `"circle"` and `"crossed-off"` draw DPR-sharp SVGs through `HostImage` when the adapter's `image` extension is installed, and fall back to a rounded outline or horizontal bar without it.

## Theme tokens

`colors.foreground`, `ring`, `primary`, `secondary`, `destructive`, `success`, `warning`, `info`; `typography.fontFamily`, `sm`, `md`, `lg`; `radius.sm`; `borderWidth`; `motion.duration`, `easing`, `reduced`.
