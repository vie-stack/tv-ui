---
title: Number Input
description: A styled number field with step buttons, for quantities, prices, channels and settings.
group: Component
order: 30
---

`NumberInput` takes a number: a quantity, a price, a channel, a temperature. It is the theme's framed field with − and + buttons inside the frame, a label above and help or an error below. The frame shows the focus ring while the field or either button has focus, and darkens while editing. It is built on the base [Number Input](/base/number-input).

On a TV the buttons are the quick way: Left and Right reach them and OK steps. OK on the field edits it with digits from the remote or the on-screen keyboard, where Up and Down step too. When editing ends the value is rounded and kept between `min` and `max`.

## Import

```tsx
import { NumberInput } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/number-input/usage"></tv-preview>

```tsx
<NumberInput label="Copies" defaultValue={1} min={1} max={9} />;
```

### Controlled

`value` and `onValueChange` hold the number in your state. An empty field is `null`:

<tv-preview name="component/number-input/controlled"></tv-preview>

```tsx
const [age, setAge] = createSignal<number | null>(18);

<NumberInput
  label="Age"
  value={age()}
  onValueChange={setAge}
  min={0}
  max={120}
/>;
```

### Range and steps

`min` and `max` bound the value: a button is dimmed at its end, and a number typed past an end is brought back when editing ends. `step` sets one step and `largeStep` how many Page Up and Page Down take. A decimal `step` shows that many decimals:

<tv-preview name="component/number-input/range"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput
    label="Volume (0 to 100, step 5)"
    defaultValue={50}
    min={0}
    max={100}
    step={5}
    largeStep={4}
  />
  <NumberInput
    label="Speed (step 0.25)"
    defaultValue={1}
    min={0.25}
    max={2}
    step={0.25}
  />
</List>;
```

### Format, prefix and suffix

`decimals` fixes the digits after the decimal mark and `separator` groups thousands while the field is not being edited. A string `prefix` or `suffix` is drawn muted, for a currency or a unit; an element is drawn as it is:

<tv-preview name="component/number-input/format"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput
    label="Price"
    prefix="$"
    defaultValue={1499.5}
    decimals={2}
    separator=","
    min={0}
    width={400}
  />
  <NumberInput
    label="Distance"
    suffix="km"
    defaultValue={12.5}
    step={0.1}
    min={0}
    width={400}
  />
</List>;
```

### Sizes

`size` takes the type, the field's height and the buttons from the theme's `sm`, `md` (default) and `lg` scale:

<tv-preview name="component/number-input/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput size="sm" label="Small" defaultValue={1} width={280} />
  <NumberInput label="Medium (default)" defaultValue={2} width={320} />
  <NumberInput size="lg" label="Large" defaultValue={3} width={360} />
</List>;
```

### Help, error, read-only and disabled

`description` is help below the field. `error` turns the frame red and shows its message in place of the help (`true` marks it with no message). `readOnly` shows the value with the buttons off; `disabled` dims it and takes no focus:

<tv-preview name="component/number-input/states"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <NumberInput
    label="Seats"
    description="Up to 8 per order"
    defaultValue={2}
    min={1}
    max={8}
  />
  <NumberInput label="Tickets" defaultValue={12} error="At most 10 tickets" />
  <NumberInput label="Read-only" defaultValue={4} readOnly />
  <NumberInput label="Disabled" defaultValue={4} disabled />
</List>;
```

### No buttons, arrows always step

`steppers={false}` leaves only the field. With `arrowKeys="always"`, Up and Down step the value without editing, like a channel number; they then do not move focus, so put such a field where Left and Right lead on:

<tv-preview name="component/number-input/plain"></tv-preview>

```tsx
<NumberInput
  label="Channel"
  defaultValue={101}
  min={1}
  max={999}
  steppers={false}
  arrowKeys="always"
  width={240}
/>;
```

### Events

`onValueChange` hears each typed edit that changes the number, each step, and the value kept in range when editing ends:

<tv-preview name="component/number-input/events"></tv-preview>

```tsx
const [log, setLog] = createSignal("Nothing yet");

<NumberInput
  label="Quantity"
  defaultValue={1}
  min={0}
  max={20}
  onValueChange={(v) => setLog(`Value: ${v ?? "empty"}`)}
/>;
```

### Pointer drag-to-scrub

Import `numberScrub()` from `@tv-ui/component/number-input/scrub` and pass it to `scrub` to scrub the number horizontally from either the label or the non-editing field with an `ew-resize` cursor (held with the adapter's `desktop` extension):

<tv-preview name="component/number-input/scrub"></tv-preview>

```tsx
import { numberScrub } from "@tv-ui/component/number-input/scrub";

<NumberInput
  label="Opacity"
  suffix="%"
  defaultValue={75}
  min={0}
  max={100}
  scrub={numberScrub()}
  width={320}
/>;
```

## Props

Every [base Number Input](/base/number-input#props) prop except its look props (`fontSize`, `textColor`, `style`, `padding`, `height`, `stepperStyle`, `stepperSize` and the like), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | | Text above the field, also announced. One line, cut with `…` to the field's width when longer. |
| `description` | `string` | | Help below the field, also announced. |
| `error` | `string \| boolean` | | A red frame, and the message below in place of `description`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Type, height and buttons from the theme's scale. |
| `prefix`, `suffix` | `Element \| string` | | Before and after the number; a string is drawn muted. |
| `value` | `number \| null` | | Controlled value; `null` is empty. |
| `defaultValue` | `number \| null` | `null` | Initial value when uncontrolled. |
| `onValueChange` | `(value: number \| null) => void` | | Each change. |
| `min`, `max` | `number` | | The range. |
| `step`, `largeStep` | `number` | `1`, `10` | One step; steps per Page Up / Page Down. |
| `decimals` | `number` | `step`'s | Digits after the decimal mark. |
| `decimal`, `separator` | `string` | `"."`, none | The decimal mark; the thousands separator shown while not editing. |
| `arrowKeys` | `"editing" \| "always"` | `"editing"` | When Up and Down step. |
| `steppers` | `boolean` | `true` | The − and + buttons, drawn with the icon set's `minus` and `plus`. |
| `textAlign` | `"start" \| "center"` | `"center"` | Where the number sits between the buttons. |
| `stepperLabels` | `[string, string]` | `["Decrease", "Increase"]` | The buttons' names, announced. |
| `width` | `number` | `360` | The frame's width. |
| `disabled`, `readOnly` | `boolean` | `false` | |
| `scrub` | `NumberScrubFeature` | | Opt-in horizontal drag-to-scrub (`numberScrub()` from `@tv-ui/component/number-input/scrub`). Read once. |

## States

| State | Look |
| --- | --- |
| idle | `colors.surface` frame with a 2 px `colors.border`; buttons transparent. |
| focused | The frame's border becomes the `focus.ringWidth` ring in `colors.ring`, whichever part has focus; a focused button fills with `colors.muted` and gets the ring too. |
| editing | The frame fills with `colors.background`; caret `caret.width` (3) wide in `caret.color` (`colors.ring`), selection `colors.ring` at 40%. |
| at an end | That button at 40% opacity, skipped by focus. |
| error | The frame's border `colors.destructive`, the message in `colors.destructive`. |
| disabled | 40% opacity. |

## Focus and remote keys

| Key | On a button | On the field, not editing | On the field, editing |
| --- | --- | --- | --- |
| **Left** / **Right** | Moves to the field or on. | Moves to a button. | Moves the caret. |
| **Enter** / OK | One step. | Starts editing. | Ends editing. |
| **Up** / **Down** | Moves focus. | Moves focus (`arrowKeys="always"`: one step). | One step. |
| **Page Up** / **Page Down** | | `largeStep` steps. | `largeStep` steps. |
| **Back** | Not consumed. | Not consumed. | Ends editing. |
| **0**–**9** | | Starts editing and types it. | Types it. |

Only a number can be typed: digits, one decimal mark and a leading minus when `min` is unset or below 0.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the field's ring (its border in `colors.ring`) is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover changes a button's background, and over the field tints the field's fill, its frame unchanged (with the adapter's `hover` extension). A press on a button steps once, and held it repeats (after 400 ms, every 80 ms). A press on the field edits it and places the caret.

## Touch

A tap on a button steps, and a held finger repeats. A tap on the field opens the on-screen keyboard with digits, and a decimal key when the field has decimals. A pasted `"1,234.50"` or full-width `"１２３"` is read as a number; text that is not one is not pasted.

## Accessibility

The field is announced with its label, value and description. The buttons are announced as `"Decrease"` and `"Increase"` (`stepperLabels` renames them), and each step speaks the new value, interrupting.

## Adapters

Works on every adapter that runs [Input](/base/input#adapters). Under `@tv-ui/adapter-solidtv` the on-screen keyboard opens with the `numeric` or `decimal` input mode.

## Theme tokens

`colors.surface`, `background`, `foreground`, `mutedForeground`, `muted`, `border`, `ring`, `destructive`; `typography.fontFamily`, `sm` (label, help), `sm`/`md`/`lg` (field); `spacing.xs`; `radius.sm` (buttons), `radius.md` (frame); `focus.ringWidth`; `caret.blink`.
