---
title: Color Picker
description: An unstyled HSV/HSL color picker with a 2D saturation-brightness area, hue and alpha bars, hex input, and swatches.
group: Base
order: 51
---

`ColorPicker` picks an 8-digit `#rrggbbaa` color using a 2D saturation-brightness selector, a hue spectrum bar, an optional alpha slider, a hex text field with live preview, and optional preset swatches. It supports pointer dragging (`crosshair` and `ew-resize` cursors) and full remote/keyboard control.

## Import

```tsx
import { ColorPicker } from "@tv-ui/base";
// or opt-in subpath:
import { ColorPicker } from "@tv-ui/base/color-picker";
```

## Usage

<tv-preview name="base/color-picker/usage"></tv-preview>

```tsx
const [color, setColor] = createSignal<Color>("#3b82f6ff");
<ColorPicker
  width={340}
  areaHeight={160}
  value={color()}
  onValueChange={setColor}
  swatches={["#ef4444ff", "#f59e0bff", "#22c55eff", "#3b82f6ff", "#a855f7ff"]}
  autofocus
/>;
```

## Props

Every [Box](/base/host#box) prop except `children`, `direction`, and `alpha`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Color` | — | Controlled 8-digit `#rrggbbaa` color. |
| `defaultValue` | `Color` | `"#3b82f6ff"` | Initial color when uncontrolled. |
| `onValueChange` | `(color: Color) => void` | — | Called whenever the color changes. |
| `alpha` | `boolean` | `true` | Shows the opacity slider and 8-digit hex. |
| `showInput` | `boolean` | `true` | Shows the hex text input and swatch preview. |
| `swatches` | `readonly Color[]` | — | Preset color swatches shown below the sliders. |
| `width` | `number` | `320` | Total picker width in stage pixels. |
| `areaHeight` | `number` | `180` | Height of the 2D saturation-brightness area. |
| `barHeight` | `number` | `20` | Height of the hue and alpha bars. |
| `swatchSize` | `number` | `28` | Size of each preset swatch square. |
| `gap` | `number` | `12` | Space between controls. |
| `columns` | `number` | `12` | Horizontal cell count in the 2D gradient grid. |
| `rows` | `number` | `8` | Vertical cell count in the 2D gradient grid. |
| `hueSteps` | `number` | `24` | Number of color stops in the hue bar. |
| `disabled` | `boolean` | `false` | Disables all controls. |
| `label` | `string` | `"Color"` | Accessible label prefix. |
| `look` | `ColorPickerLook` | — | Style sheets, thumb colors, checker colors, input props, and `preview` (the preview swatch's `radius`, default 4, and a `border` drawn over its color, so a color the same as the panel still shows its edge; none by default). |
| `autofocus` | `boolean` | `false` | Focuses the 2D area on mount. |

## States

| State | Look |
| --- | --- |
| Idle | Base keys of `look.areaStyle`, `look.barStyle`, `look.swatchStyle`. |
| `$focus` | Focus style on the active control (2D area, hue bar, alpha bar, input, or swatch). |
| `$disabled` | Applied when `disabled` is true. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | Move between the 2D area, hue bar, alpha bar, hex input, and swatches (or adjust brightness when 2D edit mode is toggled with **OK**, or with **Shift**). |
| **Left** / **Right** | Adjust saturation, hue, or opacity (`Shift` for fine steps), or move across swatches. |
| **OK** / Enter | Toggle 2D brightness editing on the area, open text edit on the hex input, or choose a swatch. |
| **Home** / **End** | Jump hue or opacity to its minimum or maximum. |

## Mouse and pointer

With [`usePointer`](/base/pointer), dragging the 2D area holds `crosshair`, dragging the hue or alpha bars holds `ew-resize`, and clicking any swatch selects it immediately.

## Accessibility

Each sub-control announces its role and current value (e.g. `"Color saturation and brightness, #3B82F6FF"`, `"Color hue, 217 degrees"`, `"Color opacity, 100%"`).

## Adapters

Works on every adapter. Draws all gradients with plain host boxes so no custom shaders are required.

## Theme tokens

None. The styled [Color Picker](/components/color-picker) reads the theme.
