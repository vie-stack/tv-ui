---
title: Color Picker
description: A themed HSV/HSL color picker panel with 2D saturation-brightness area, hue and alpha sliders, hex input, and swatches.
group: Component
order: 71
---

`ColorPicker` draws a themed color picker panel with a 2D saturation-brightness area, hue and optional opacity sliders, a hex text input with a live preview swatch, and optional preset swatches. Focused controls show the theme's outer focus ring with no scaling. It is built on the base [Color Picker](/base/color-picker).

## Import

```tsx
import { ColorPicker } from "@tv-ui/component";
// or opt-in subpath:
import { ColorPicker } from "@tv-ui/component/color-picker";
```

## Usage

<tv-preview name="component/color-picker/usage"></tv-preview>

```tsx
const [color, setColor] = createSignal<Color>("#3b82f6ff");
<ColorPicker
  value={color()}
  onValueChange={setColor}
  swatches={["#ef4444ff", "#f59e0bff", "#22c55eff", "#3b82f6ff", "#a855f7ff"]}
  autofocus
/>;
```

### Compact without alpha

Set `size="sm"` and `alpha={false}` for compact inspector panels that edit opaque RGB colors:

<tv-preview name="component/color-picker/compact"></tv-preview>

```tsx
const [color, setColor] = createSignal<Color>("#22c55eff");
<ColorPicker
  size="sm"
  alpha={false}
  value={color()}
  onValueChange={setColor}
  autofocus
/>;
```

## Props

Every [base Color Picker](/base/color-picker) prop except `look`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md"` | `"md"` | Density preset derived from theme spacing and typography. |

## States

| State | Look |
| --- | --- |
| Idle | Panel fill `colors.surface` with the theme's frame border, `frameBorder(theme)` (`borderWidth`, else 2, in `colors.border`), as the hex input, the preview and every swatch: a swatch (or a picked color) the same as the panel still shows its edge. The area and the bars have `noRing(theme)`. Hover turns a swatch's outline `colors.mutedForeground`. |
| `$focus` | Outer `focusRing(theme)` on the focused area, slider, input, or swatch, `scale: focus.scale` (1). |
| `$disabled` | Disabled controls dim and skip pointer/focus. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | Move across the 2D area, hue bar, alpha bar, hex input, and swatches (or adjust brightness in 2D edit mode). |
| **Left** / **Right** | Adjust saturation, hue, opacity (`Shift` for fine steps), or select across swatches. |
| **OK** / Enter | Toggle 2D brightness mode, edit hex text, or apply a swatch. |
| **Home** / **End** | Jump hue or opacity to its ends. |

## Mouse and pointer

With [`usePointer`](/base/pointer), dragging the 2D area holds `crosshair`, dragging the hue or opacity bars holds `ew-resize`, and clicking swatches picks them directly.

## Accessibility

Announces each sub-control and its formatted hex, hue angle, or opacity percentage.

## Adapters

Works on every adapter.

## Theme tokens

`colors.surface`, `colors.background`, `colors.muted`, `colors.secondary`, `colors.border`, `colors.foreground`, `colors.mutedForeground`, `colors.ring`, `borderWidth`, `radius.sm`, `radius.md`, `spacing.xs`, `spacing.sm`, `typography.sm`, `typography.md`, `focus.scale`, `focus.ringWidth`, `focus.ringOffset`.
