---
title: Select
description: A styled select for picking one option from a list that opens over the screen.
group: Component
order: 29
---

`Select` shows the chosen option in a framed field, with a label above it and help or an error below. **OK**, a click or a tap opens a menu of options over the screen; the viewer moves through it with the D-pad and chooses with **OK**. It suits a list too long to lay out as [radios](/components/radio): a country, an audio track, a sleep timer. It is built on the base [Select](/base/select).

The menu is drawn in the adapter's overlay. With `@tv-ui/adapter-solidtv`, create the renderer with the `overlay` extension:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay]);
```

## Import

```tsx
import { Select } from "@tv-ui/component";
```

## Usage

`items` lists the options; a string is both the value and the label:

<tv-preview name="component/select/usage"></tv-preview>

```tsx
<Select
  label="Quality"
  items={["Auto", "1080p", "720p", "480p"]}
  defaultValue="Auto"
/>;
```

The menu opens on the selected option. **Back** closes it without a change, and focus goes back to the field either way.

### Controlled

The owner holds the value and updates it from `onValueChange`:

<tv-preview name="component/select/controlled"></tv-preview>

```tsx
const [quality, setQuality] = createSignal<string | null>("Auto");

<Box direction="column" gap={24}>
  <Select
    label="Quality"
    items={["Auto", "1080p", "720p"]}
    value={quality()}
    onValueChange={setQuality}
  />
  <Text>{`Streaming quality: ${quality()}`}</Text>
</Box>;
```

### Placeholder and clearing

`placeholder` shows while nothing is chosen. `clearable` adds an option at the top of the menu, labeled with the placeholder, that sets the value back to `null`. `maxVisible` sets how many options show at once; the rest scroll, as a web page's select list does (the keys, the wheel, the app's scroll bar beside them, a drag, a swipe), and the menu opens scrolled to the chosen option:

<tv-preview name="component/select/placeholder"></tv-preview>

```tsx
<Select
  label="Country"
  placeholder="Choose a country"
  items={countries}
  clearable
  maxVisible={5}
/>;
```

### Options with descriptions

An option can be an object with a `value` of any type, a `label`, a muted `description` and `disabled`:

<tv-preview name="component/select/options"></tv-preview>

```tsx
<Select
  label="Plan"
  defaultValue="standard"
  items={[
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
    {
      value: "family",
      label: "Family",
      description: "Coming soon",
      disabled: true,
    },
  ]}
/>;
```

A disabled option is dimmed and skipped by the D-pad.

### Groups

`{ group, options }` puts options under a heading. The heading is read with the first option of its group:

<tv-preview name="component/select/groups"></tv-preview>

```tsx
<Select
  label="Audio"
  defaultValue="en-51"
  items={[
    {
      group: "English",
      options: [
        { value: "en-51", label: "English 5.1" },
        { value: "en-st", label: "English Stereo" },
        { value: "en-ad", label: "English (Audio Description)" },
      ],
    },
    {
      group: "Other languages",
      options: [
        { value: "de", label: "Deutsch" },
        { value: "es", label: "Espanol" },
        { value: "it", label: "Italiano" },
      ],
    },
  ]}
/>;
```

### Search

For a long list, `search` adds a search field at the top of the menu. It is opt-in, from its own module, so a select without search does not carry a text field:

<tv-preview name="component/select/search"></tv-preview>

```tsx
import { selectSearch } from "@tv-ui/component/select/search";

<Select
  label="Country"
  placeholder="Choose a country"
  items={countries}
  search={selectSearch()}
  searchPlaceholder="Search countries"
  maxVisible={5}
/>;
```

Letters typed with a keyboard go straight to the search, and focus moves to the first match. With a remote, **Up** from the first option reaches the field and **OK** opens the on-screen keyboard; **Down** goes back to the results. The search ignores case and accents and also looks in descriptions; `match` replaces it, and `emptyText` is shown when nothing matches (default `"No results"`). `selectSearch(options)` passes `options` on to the [Input](/components/input), for a `prefix` or an `inputMode`.

### Sizes

`size` takes the field's height and type size, and the menu's, from the theme's scale:

<tv-preview name="component/select/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Select size="sm" label="Small" items={["One", "Two"]} width={360} />
  <Select label="Medium (default)" items={["One", "Two"]} width={420} />
  <Select size="lg" label="Large" items={["One", "Two"]} width={480} />
</List>;
```

### Help, errors and disabled

`description` adds help under the field. `error` turns the frame red, and a string replaces the help with it. `disabled` dims the field; it takes no focus and does not open:

<tv-preview name="component/select/states"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Select
    label="Subtitles"
    description="Shown on every title"
    items={["Off", "English", "Deutsch"]}
    defaultValue="Off"
  />
  <Select
    label="Profile"
    placeholder="Choose a profile"
    items={["Kids", "Guest"]}
    error="Choose a profile to go on"
  />
  <Select label="Region" items={["Europe"]} defaultValue="Europe" disabled />
</List>;
```

### Custom value and options

`renderValue` draws the field's content and `renderItem` draws each option inside its row; `renderItem` gets whether the option has focus and whether it is selected. `menuWidth` sets the menu's width apart from the field's:

<tv-preview name="component/select/custom"></tv-preview>

```tsx
const swatch = (color: string) => (
  <Box width={28} height={28} radius={14} color={color} />
);
const row = (option: SelectOption | null, color = theme.colors.foreground) => (
  <Box direction="row" align="center" gap={16}>
    {option ? swatch(option.value) : null}
    <Text color={color}>{option?.label ?? "No color"}</Text>
  </Box>
);

<Select
  label="Subtitle color"
  items={[
    { value: "#ef4444ff", label: "Red" },
    { value: "#f59e0bff", label: "Amber" },
    { value: "#22c55eff", label: "Green" },
    { value: "#3b82f6ff", label: "Blue" },
  ]}
  defaultValue="#f59e0bff"
  width={360}
  menuWidth={280}
  renderValue={(option) => row(option)}
  renderItem={(option, state) =>
    row(option, state.focused ? "#ffffffff" : theme.colors.foreground)
  }
/>;
```

### Events

`onOpenChange` hears the menu open and close; `onValueChange` gets the value and the option chosen:

<tv-preview name="component/select/events"></tv-preview>

```tsx
const [log, setLog] = createSignal("Nothing yet");

<Box direction="column" gap={24}>
  <Select
    label="Speed"
    items={["0.5x", "1x", "1.5x", "2x"]}
    defaultValue="1x"
    onOpenChange={(open) => setLog(open ? "Opened" : "Closed")}
    onValueChange={(value) => setLog(`Chose ${value}`)}
  />
  <Text>{log()}</Text>
</Box>;
```

Pass `open` to control the menu yourself.

### A settings screen

Selects in a vertical [List](/components/list): **Up** and **Down** move between them, **OK** opens one. The menu opens below its field, or above it when there is no room below; `placement` forces either:

<tv-preview name="component/select/form"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Select
    label="Picture mode"
    items={["Vivid", "Standard", "Cinema", "Game"]}
    value={mode()}
    onValueChange={setMode}
  />
  <Select
    label="Sound output"
    items={["TV speakers", "Soundbar", "Bluetooth"]}
    defaultValue="TV speakers"
  />
  <Select
    label="Sleep timer"
    items={["Off", "15 minutes", "30 minutes", "1 hour"]}
    defaultValue="Off"
    placement="above"
  />
</List>;
```

## Props

Every [base Select](/base/select) prop except `style` is accepted (`items`, `value`, `onValueChange`, `placeholder`, `clearable`, `search`, `renderItem`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | | Text above the field, also announced. One line, laid out at the field's width: a label the field holds shows whole on every screen (a phone's browser may draw a font a touch wider than it measures), and only one longer than the field is cut with `…` at its edge. A click or a tap on it opens or closes the menu, as on the field; the remote never stops on it. |
| `description` | `string` | | Help text below the field. |
| `error` | `string \| boolean` | | Marks the value invalid: a red frame, and a string message below in place of `description`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Field height and type size, for the field and the menu. |
| `width` | `number` | `480` | Width of the field, and of the menu unless `menuWidth` is set. A value or an option longer than that keeps to one line, cut with an ellipsis, and is announced whole. |
| `look` | `Partial<SelectLook>` | | Overrides the theme's look of the menu (see [base Select](/base/select#props)). |

`selectLook(theme, size)` returns the menu's look in a theme, for a base `Select` of your own.

## States

| State | Look |
| --- | --- |
| idle | `colors.surface` fill, 2 px `colors.border` border, `radius.md`. |
| `$focus` | A `focus.ringWidth` border in `colors.ring`. |
| error | The border in `colors.destructive`, and the message below in it. |
| `$disabled` | 40% opacity. |
| menu | A `colors.surface` card with a 2 px `colors.border` border; the focused option fills with `colors.focus` (text in `colors.focusForeground`), and a `colors.ring` dot marks the selected one. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Enter** / OK on the field | Opens the menu, with focus on the selected option (the first, when none is), already in view. |
| A letter (keyboard) on the field | Chooses the next option that starts with it, without opening the menu. |
| **Up** / **Down** in the menu | Moves between options, skipping disabled ones; the list scrolls to keep focus in view. At the ends focus stays in the menu. |
| **Left** / **Right** in the menu | Nothing: the menu keeps them. |
| **Enter** / OK on an option | Chooses it and closes the menu. |
| A letter (keyboard) in the menu | Jumps to the next option that starts with the letters typed; with `search`, types into the search. |
| **Back** / **Escape** | Closes the menu without a change. |

When the menu closes, focus goes back to the field.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused option's fill and text is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Click** on the field or on its label opens the menu, and another click on either closes it again, as a web page's select does; focus goes back to the field. **Click** on an option chooses it.
- The cursor is the hand over the field and over the label's text.
- **Hover** over the field turns its border `colors.mutedForeground` at the same width (no ring); over an option it marks it, and a click chooses it.
- **Wheel** and **trackpad** over a long menu scroll its options by pixels (never the page behind it); the app's scroll bar shows beside them, in the menu's padding, and drags them. A **drag** moves them too, choosing nothing.
- A **click** outside the menu closes it.

## Touch

- **Tap** the field or its label to open the menu, and again to close it; tap an option to choose it.
- **Swipe** a long menu to scroll its options; it glides on after the finger lifts and chooses nothing.
- A tap outside the menu closes it.

## Accessibility

The field reads its label, its role and its value: `"Country, pop-up button, Japan"`, or the placeholder while nothing is chosen, with `"expanded"` while the menu is open. Each option reads its label, its description, `"selected"` and its place: `"Japan, selected, 3 of 10"`; the first option of a group starts with the group's heading. A letter typed on the closed field announces the option it chose.

## Adapters

Needs an adapter with an overlay (`Overlay` and `bounds`): under `@tv-ui/adapter-solidtv`, its `overlay` extension. Without one the field shows its value but the menu does not open, and a warning is logged. Everything else is built from [host components](/base/host) and theme tokens.

## Theme tokens

`colors.foreground`, `mutedForeground`, `surface`, `border`, `ring`, `destructive`; `typography.fontFamily`, `sm` (label, help), `sm`, `md`, `lg` (by `size`); `spacing.xs`, `sm`; `radius.md`; `focus.ringWidth`.
