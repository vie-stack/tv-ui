---
title: Number Input
description: "An unstyled number field: an Input that takes a number, with step buttons either side."
group: Base
order: 20
---

`NumberInput` is an unstyled number field: a base [Input](/base/input) that takes only a number, with − and + buttons either side. The remote moves between the three with Left and Right. OK on a button steps the value; OK on the field edits it, where Up and Down step and the on-screen keyboard shows digits. When editing ends the value is rounded to its decimals and kept between `min` and `max`. A press held on a button repeats it.

The state is `createNumberField`, so a field of your own (like the styled [Number Input](/components/number-input)) gets the same parsing, stepping and keys.

## Import

```tsx
import {
  NumberInput,
  StepIcon,
  createNumberField,
  holdToRepeat,
  type NumberInputProps,
} from "@tv-ui/base";
```

## Usage

The field takes every [Input](/base/input) look prop; `style` draws its frame and focus:

<tv-preview name="base/number-input/usage"></tv-preview>

```tsx
<NumberInput
  label="Copies"
  defaultValue={1}
  min={1}
  max={9}
  style={{
    padding: [12, 20],
    color: "#262626ff",
    radius: 12,
    border: { width: 2, color: "#404040ff" },
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
  fontSize={30}
  textColor="#fafafaff"
/>;
```

### Decimals

The field shows as many decimals as `step` has (`decimals` sets them), and the on-screen keyboard gets a decimal key. `0.1 + 0.2` steps to `0.3`, never `0.30000000000000004`:

<tv-preview name="base/number-input/decimals"></tv-preview>

```tsx
<NumberInput label="Speed" defaultValue={1} min={0.25} max={2} step={0.25} />;
```

### Your own buttons

`stepperStyle` draws the buttons, `stepperSize` sizes them and `stepperLabels` names them for the announcer. `steppers={false}` leaves only the field:

<tv-preview name="base/number-input/custom"></tv-preview>

```tsx
<NumberInput
  label="Temperature"
  defaultValue={21.5}
  step={0.5}
  min={16}
  max={30}
  width={440}
  height={72}
  stepperSize={72}
  stepperStyle={{
    color: "#262626ff",
    radius: 36,
    direction: "row",
    justify: "center",
    align: "center",
    $focus: { color: "#a855f7ff" },
  }}
  stepperLabels={["Cooler", "Warmer"]}
/>;
```

### Pointer drag-to-scrub

Import `numberScrub()` from `@tv-ui/base/number-input/scrub` and pass it to `scrub` for opt-in horizontal pointer scrubbing with an `ew-resize` cursor (held with the adapter's `desktop` extension) (hold **Shift** for fine steps, **Alt** for coarse steps; plain clicks still open text editing):

<tv-preview name="base/number-input/scrub"></tv-preview>

```tsx
import { numberScrub } from "@tv-ui/base/number-input/scrub";

<NumberInput
  label="Opacity"
  defaultValue={75}
  min={0}
  max={100}
  scrub={numberScrub()}
/>;
```

### Your own field on `createNumberField`

`createNumberField(props)` holds the value and the text. Spread its `input` on any `Input` and call `step` from your buttons; `holdToRepeat` repeats a held press and `StepIcon` draws a − or + (the icon set's `minus` and `plus` when the adapter draws images, else bars):

```tsx
function Quantity(props: NumberFieldProps) {
  const number = createNumberField(props);
  const minus = holdToRepeat(() => number.step(-1));
  return (
    <List orientation="horizontal" gap={8} selected={1}>
      <Focusable
        width={64}
        height={64}
        label="Fewer"
        disabled={!number.canStep(-1)}
        onPress={() => number.step(-1)}
        onPointerDown={minus.onPointerDown}
        onPointerUp={minus.onPointerUp}
      >
        <StepIcon plus={false} size={24} color="#fafafaff" />
      </Focusable>
      <Input label="Quantity" width={160} {...number.input} />
    </List>
  );
}
```

## Props

Every [Input](/base/input#props) prop except `value`, `defaultValue`, `onValueChange`, `format`, `allow`, `pattern`, `inputMode`, `onPaste`, `multiline` and `masked`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number \| null` | | Controlled value; `null` is an empty field. |
| `defaultValue` | `number \| null` | `null` | Initial value when uncontrolled. |
| `onValueChange` | `(value: number \| null) => void` | | Each edit that changes the number, each step, and the value kept in range when editing ends. |
| `onEditingChange` | `(editing: boolean) => void` | | When typing in the field begins, and once it has ended, after the kept value's `onValueChange`: an app that applies a number at once can wait for the end of typing. |
| `min`, `max` | `number` | | The range. With a `min` of 0 or more the field takes no minus sign. |
| `step` | `number` | `1` | One step. |
| `largeStep` | `number` | `10` | Steps per Page Up / Page Down. |
| `decimals` | `number` | `step`'s | Digits after the decimal mark. |
| `decimal` | `string` | `"."` | The decimal mark. |
| `separator` | `string` | | Groups thousands while not editing, e.g. `","`. |
| `arrowKeys` | `"editing" \| "always"` | `"editing"` | Up and Down step while editing; with `"always"` also when not, and then they do not move focus. |
| `announceSteps` | `boolean` | `true` | Speaks the value after a step. |
| `disabled`, `readOnly` | `boolean` | `false` | No editing and no steps; `disabled` also takes no focus. |
| `steppers` | `boolean` | `true` | The − and + buttons. |
| `textAlign` | `"start" \| "center"` | `"center"` | Where the number sits between the buttons. |
| `stepperStyle` | `BoxStyleSheet` | a dark square, blue with focus | The buttons' look. |
| `stepperSize` | `number` | the field's height | The buttons' size. |
| `stepperLabels` | `[string, string]` | `["Decrease", "Increase"]` | The buttons' names, announced. |
| `width` | `number` | `360` | The whole row, buttons included. |
| `gap` | `number` | `8` | Space between the buttons and the field. |
| `scrub` | `NumberScrubFeature` | | Opt-in horizontal drag-to-scrub (`numberScrub()` from `@tv-ui/base/number-input/scrub`). Read once. |

### `createNumberField(props)`

Takes the props above from `value` to `readOnly` and returns:

| Member | Type | Description |
| --- | --- | --- |
| `draft` | `() => string` | The text shown: as typed while editing, printed with grouping otherwise. |
| `value` | `() => number \| null` | The value. |
| `step` | `(steps: number) => void` | Steps the value (negative steps down), kept in range. |
| `commit` | `() => void` | Rounds, keeps in range and prints the text, as when editing ends. |
| `input` | `InputProps` | `value`, `onValueChange`, `onEditingChange`, `allow`, `onPaste`, `inputMode` and `extensions` for an `Input`. |
| `canStep` | `(dir: 1 \| -1) => boolean` | Whether a step that way would change the value; disable a button with it. |

`holdToRepeat(run)` returns `onPointerDown` and `onPointerUp`: `run` at once, then after 400 ms every 80 ms until the release. `StepIcon` takes `plus`, `size` (the glyph's width) and `color`; it draws the `minus` or `plus` icon when the adapter draws images, else bars.

The text logic is in `@tv-ui/core`, with no Solid in it: `parseNumberText`, `formatNumberText`, `isNumberDraft`, `normalizeDigits`, `clampNumber` and `stepNumber`.

## States

| State | When |
| --- | --- |
| `$focus` | On the field's `style` while it has focus; on `stepperStyle` while that button has it. |
| `$disabled` | `disabled`; a button is also disabled at the end of the range. |

Editing has no state of its own: read `editing()` through `fieldRef`.

## Focus and remote keys

The row is a list: Left and Right move between the − button, the field and the + button; it starts on the field.

| Key | On a button | On the field, not editing | On the field, editing |
| --- | --- | --- | --- |
| **Enter** / OK | One step. | Starts editing. | Ends editing: the value is rounded and kept in range. |
| **Up** / **Down** | Moves focus. | Moves focus; with `arrowKeys="always"`, one step. | One step up or down. |
| **Page Up** / **Page Down** | | `largeStep` steps. | `largeStep` steps. |
| **Back** / **Escape** | Not consumed. | Not consumed. | Ends editing, as Enter. |
| A digit | | Starts editing and types it. | Types it. |

The field takes digits, one decimal mark and, when `min` is below 0 or unset, a leading minus; any other key is ignored. Digits of other scripts (Arabic-Indic, full-width and others) type as 0–9.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks a button or the field. A press on a button steps once, and held for 400 ms it repeats every 80 ms until the release. A press on the field edits it like any [Input](/base/input#mouse-and-pointer).

## Touch

A tap on a button steps, and a held finger repeats. A tap on the field opens the on-screen keyboard with digits (and a decimal key when the field has decimals). A pasted number is read with its grouping and its digits from any script: `"1,234.5"` and `"１２３"` paste as `1234.5` and `123`; a paste that is not a number is dropped.

## Accessibility

The field is announced like an [Input](/base/input#accessibility): its label and value. The buttons are announced by `stepperLabels`, and each step speaks the new value, interrupting, so a held key reads where it is.

## Adapters

Works on every adapter that runs [Input](/base/input#adapters); the buttons need `Focusable`'s `onPress` and pointer handlers.

## Theme tokens

None.
