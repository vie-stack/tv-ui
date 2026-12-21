---
title: Radio
description: A styled radio group for picking one option out of a few.
group: Component
order: 26
---

`RadioGroup` and `Radio` let the viewer pick exactly one option out of a few that all fit on screen: a streaming quality, a picture mode, a subscription plan. Each radio is an outlined circle with a dot when checked, followed by its label and an optional description. They are built on the base [Radio](/base/radio).

On a TV the group is a focus group: the D-pad moves between the radios, and **OK** checks the one that has focus. Focus entering the group lands on the checked radio. For a longer list of options that needs to stay compact, use a select instead.

## Import

```tsx
import { Radio, RadioGroup } from "@tv-ui/component";
```

## Usage

`options` makes the radios for you; a string is both the value and the label:

<tv-preview name="component/radio/usage"></tv-preview>

```tsx
<RadioGroup options={["Auto", "1080p", "720p", "480p"]} defaultValue="Auto" />;
```

### Radios as children

Write the radios yourself when you want them in your own layout, or with their own props. The group checks the radio whose `value` is its value:

<tv-preview name="component/radio/children"></tv-preview>

```tsx
<RadioGroup defaultValue="en">
  <Radio value="en" label="English" />
  <Radio value="de" label="Deutsch" />
  <Radio value="it" label="Italiano" />
</RadioGroup>;
```

### Controlled

The owner holds the value and updates it from `onValueChange`:

<tv-preview name="component/radio/controlled"></tv-preview>

```tsx
const [quality, setQuality] = createSignal("Auto");

<Box direction="column" gap={24}>
  <RadioGroup
    options={["Auto", "1080p", "720p"]}
    value={quality()}
    onValueChange={setQuality}
  />
  <Text>{`Streaming quality: ${quality()}`}</Text>
</Box>;
```

`value` can be any type: a number, a string, an object. `null` checks none.

### Horizontal

`orientation="horizontal"` lays the radios in a row; Left and Right move between them, Up and Down leave the group:

<tv-preview name="component/radio/horizontal"></tv-preview>

```tsx
<RadioGroup
  orientation="horizontal"
  options={["Small", "Medium", "Large"]}
  defaultValue="Medium"
/>;
```

### Descriptions

An option object takes a `description`: a muted line under the label, which is announced too:

<tv-preview name="component/radio/descriptions"></tv-preview>

```tsx
<RadioGroup
  defaultValue="standard"
  options={[
    { value: "basic", label: "Basic", description: "One screen, HD" },
    {
      value: "standard",
      label: "Standard",
      description: "Two screens, Full HD",
    },
    {
      value: "premium",
      label: "Premium",
      description: "Four screens, 4K and HDR",
    },
  ]}
/>;
```

### Extra content

A `Radio`'s children go under its label and description: a price, a badge, any element:

<tv-preview name="component/radio/content"></tv-preview>

```tsx
<RadioGroup orientation="horizontal" defaultValue="year">
  <Radio value="month" label="Monthly" description="Cancel any time">
    <Text color={theme.colors.primary}>$9.99 / month</Text>
  </Radio>
  <Radio value="year" label="Yearly" description="Two months free">
    <Text color={theme.colors.primary}>$99 / year</Text>
  </Radio>
</RadioGroup>;
```

### Sizes

`size` picks the type size and the circle from the theme's `sm`, `md` and `lg` type scale; on a group it sizes the radios made from `options`:

<tv-preview name="component/radio/sizes"></tv-preview>

```tsx
<List orientation="horizontal" gap={64}>
  <RadioGroup size="sm" options={["Small", "Option"]} defaultValue="Small" />
  <RadioGroup size="md" options={["Medium", "Option"]} defaultValue="Medium" />
  <RadioGroup size="lg" options={["Large", "Option"]} defaultValue="Large" />
</List>;
```

### Disabled

A disabled option is dimmed and skipped by the D-pad and the pointer; a disabled group disables all of its radios and keeps its value:

<tv-preview name="component/radio/disabled"></tv-preview>

```tsx
<List orientation="horizontal" gap={64}>
  <RadioGroup
    defaultValue="wifi"
    options={[
      { value: "wifi", label: "Wi-Fi" },
      {
        value: "ethernet",
        label: "Ethernet",
        description: "No cable",
        disabled: true,
      },
      { value: "mobile", label: "Mobile hotspot" },
    ]}
  />
  <RadioGroup disabled options={["On", "Off"]} defaultValue="Off" />
</List>;
```

### Check on focus

By default the arrows only move focus and **OK** checks, so browsing the options never changes a setting by accident. `followFocus` checks the radio focus moves to, as a desktop radio group does with the arrow keys. Use it where a change is cheap and shows at once, such as a filter:

<tv-preview name="component/radio/followFocus"></tv-preview>

```tsx
<RadioGroup
  followFocus
  orientation="horizontal"
  options={["Movies", "Series", "Kids"]}
  defaultValue="Movies"
/>;
```

### A settings screen

Several groups side by side, each under a heading, in a horizontal [List](/components/list) so Left and Right move between them:

<tv-preview name="component/radio/settings"></tv-preview>

```tsx
const [mode, setMode] = createSignal("standard");

<List orientation="horizontal" gap={96}>
  <Box direction="column" gap={16} width={360}>
    <Text>Picture mode</Text>
    <RadioGroup
      value={mode()}
      onValueChange={setMode}
      options={[
        { value: "vivid", label: "Vivid" },
        { value: "standard", label: "Standard" },
        {
          value: "cinema",
          label: "Cinema",
          description: "Warmer, as the director meant",
        },
        { value: "game", label: "Game", description: "Lowest input lag" },
      ]}
    />
  </Box>
  <Box direction="column" gap={16} width={360}>
    <Text>Sound output</Text>
    <RadioGroup
      options={["TV speakers", "Soundbar", "Bluetooth"]}
      defaultValue="TV speakers"
    />
  </Box>
</List>;
```

## Props

### RadioGroup

Every [base List](/base/list) prop except `selected` and `onSelectedChange` is accepted (`orientation`, `gap`, `wrap`, `autofocus`, layout), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `(string \| RadioOption<V>)[]` | | Radios made for you. An object has `value`, `label`, and optional `description` and `disabled`. |
| `value` | `V \| null` | | Controlled value. `null` checks none. |
| `defaultValue` | `V \| null` | | Initial value when uncontrolled. |
| `onValueChange` | `(value: V) => void` | | Called with the value of the radio OK, a click or a tap checked. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | The direction of the radios and of the arrows that move between them. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Size of the radios made from `options`. |
| `disabled` | `boolean` | `false` | Disables every radio of the group. |
| `followFocus` | `boolean` | `false` | Checks the radio that gets focus. |
| `wrap` | `boolean` | `false` | Past the last radio, the arrows go on at the first. |
| `children` | `Element` | | Radios of your own, after the ones from `options`. |

### Radio

Every [base Radio](/base/radio) prop except `label` and `children` is accepted, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `V` | | Its value in the group. |
| `label` | `string` | required | Text beside the circle, also announced. |
| `description` | `string` | | A muted line under the label, also announced. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Type size and circle size. |
| `disabled` | `boolean` | `false` | Dimmed, skipped by navigation, ignores OK and the pointer. |
| `checked`, `defaultChecked`, `onCheckedChange` | | | A radio outside a group: its own checked state (see [base Radio](/base/radio#a-radio-on-its-own)). |
| `children` | `Element` | | Content under the label and description. |

## States

| State | Look |
| --- | --- |
| not checked | Transparent circle with a 3 px `colors.border` outline. |
| checked (`$pressed`) | Outline `colors.primary` and a `colors.primary` dot that fades in. |
| `$focus` | The row gets a `colors.surface` background and a `focus.ringWidth` ring in `colors.ring`. |
| `$disabled` | 40% opacity. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | Vertical group: moves to the previous or next radio, skipping disabled ones; past the ends, focus leaves the group (or wraps, with `wrap`). |
| **Left** / **Right** | Horizontal group: the same along the row. |
| **Enter** / OK | Checks the focused radio and calls `onValueChange`. Pressing the checked radio again changes nothing. |
| **Back** | Not consumed: the app gets it. |

Focus entering the group goes to the checked radio, or to the first one when none is checked. With `followFocus`, moving focus checks as well.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** tints only the radio circle (leaving the label row transparent); the focus stays where it is.
- **Click** checks it, the same path as OK.
- **Wheel** moves focus through the group, like the arrow keys.
- **Disabled:** a disabled radio ignores hover and click.

## Touch

- **Tap** focuses a radio and checks it.
- A swipe that starts on a radio scrolls the page.
- On a phone held upright (a theme from `narrowTheme`) a radio's row is at least 36 CSS pixels tall (`controlHeight`), the room above and below its content growing alike.

## Accessibility

On focus the announcer reads the label, the role, the state, the place in the group and the description: `"1080p, radio button, selected, 2 of 4"` or `"Ethernet, radio button, not selected, 2 of 3, No cable"`. A radio's place counts the radios of its group in the order they mount.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) (a List and Focusables) and theme tokens. Under `@tv-ui/adapter-solidtv`, the circles' rounded corners and borders draw through @solidtv/solid's default shaders, which the app registers at startup (`registerDefaultShaders`).

## Theme tokens

`colors.foreground`, `mutedForeground`, `primary`, `border`, `surface`, `ring`; `typography.fontFamily`, `sm` (description), `sm`, `md`, `lg` (by `size`); `spacing.xs`, `sm`, `md` (gap of a horizontal group); `radius.md`; `focus.ringWidth`; `motion.duration`, `easing` (the dot's fade).
