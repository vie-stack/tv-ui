---
title: Keyboard
description: "An unstyled on-screen keyboard for the remote: layouts as data, focus by key position, typing into a bound Input."
group: Base
order: 22
---

`Keyboard` is an unstyled on-screen keyboard: one `Focusable` per key, placed from its layout, which is data (rows of keys of any width). The arrows move between keys by where they are on screen, OK types the focused key, and Done submits. It types into the [Input](/base/input) bound to it with `createKeyboardTarget()`, or edits a value of its own, and `onKey` and `onInput` hear every key.

Focus follows position. Up and Down go to the key of the next row that is under a vertical line through the focused key's center; only when no key is under it (a shorter, centered row) do they go to the key whose center is nearest. There is no column remembered per row, so Up from a wide space bar goes to the key over its middle, wherever focus was in that row before. Left and Right stay in the row, with `wrap` off by default. A layout switch puts focus on the key of the new layout under the old key's center, or else the nearest one.

The keys are drawn from `look`; `renderKey` draws your own.

## Import

```tsx
import {
  Keyboard,
  createKeyboardTarget,
  type KeyboardLayout,
  type KeyboardLook,
} from "@tv-ui/base";
// Opt-in layouts, one export each:
import { vietnameseLayout } from "@tv-ui/base/keyboard/layouts";
```

## Usage

`createKeyboardTarget()` binds the keyboard to Inputs: give `target.input` to each Input's `extensions` and `target` to the Keyboard. The keys edit the Input that had focus last (the first one until then), through the same path as typing, so `maxLength`, `pattern` and `format` apply. While a key has focus, the field draws its caret:

<tv-preview name="base/keyboard/usage"></tv-preview>

```tsx
const target = createKeyboardTarget();

<HostList orientation="vertical" gap={24}>
  <Input label="Name" extensions={[target.input]} {...fieldLook} />
  <Keyboard autofocus target={target} look={keyLook} />
</HostList>;
```

### Look

`look` sets the key size, gap, corners, font and fills, and what focus does to a key (`focus`, the `$focus` state of its style sheet):

<tv-preview name="base/keyboard/look"></tv-preview>

```tsx
<Keyboard
  look={{
    keyWidth: 72,
    keyHeight: 56,
    gap: 12,
    radius: 28,
    fontSize: 26,
    keyColor: "#1e1b4bff",
    actionKeyColor: "#312e81ff",
    activeKeyColor: "#a855f7ff",
    activeTextColor: "#ffffffff",
    textColor: "#e0e7ffff",
    focus: {
      color: "#a855f7ff",
      border: { width: 4, color: "#ffffffff" },
    },
  }}
/>;
```

### Your own keys

`renderKey` draws inside each key, from its `key`, `label` (upper case with Shift), whether it is `focused`, `active` (Done, Shift or Caps lock on) or a `character` key, and its `width` and `height`:

<tv-preview name="base/keyboard/renderKey"></tv-preview>

```tsx
<Keyboard
  look={{ keyColor: "#00000000", actionKeyColor: "#00000000" }}
  renderKey={(key) => (
    <Box
      width={key.width}
      height={key.height}
      direction="column"
      justify="center"
      align="center"
      gap={6}
    >
      <Text fontSize={key.character ? 30 : 20}>{key.label}</Text>
      <Box
        width={key.focused ? 24 : 8}
        height={4}
        radius={2}
        color={key.focused ? "#3b82f6ff" : "#404040ff"}
      />
    </Box>
  )}
/>;
```

### A layout of your own

A layout is data: an `id` (what layout keys switch to), a `name` (announced on a switch), an optional `locale` (for upper case) and `rows` of keys. A key has an `action`, a `width` in key widths (default 1), an optional `label` and `spoken` text, and an optional `icon` shown in place of the label. `chars("1234")` makes one key per character; `actionKey(action, width, label, spoken)` any other:

<tv-preview name="base/keyboard/custom"></tv-preview>

```tsx
const quizLayout: KeyboardLayout = {
  id: "quiz",
  name: "Quiz",
  rows: [
    [
      actionKey({ type: "text", text: "Yes" }, 2),
      actionKey({ type: "text", text: "No" }, 2),
    ],
    chars("1234"),
    chars("5678"),
    [
      actionKey({ type: "clear" }, 2),
      actionKey({ type: "enter" }, 2, "Answer", "Answer"),
    ],
  ],
};

<Keyboard
  layouts={[quizLayout]}
  value={value()}
  onValueChange={setValue}
  onSubmit={setAnswer}
/>;
```

The actions are `char`, `text`, `space`, `backspace`, `clear`, `left`, `right`, `enter`, `shift`, `caps`, `layout`, `mark` and `spacer`; the [Keyboard component page](/components/keyboard#a-layout-of-your-own) lists what each does. Every row is centered in the widest row of all the keyboard's layouts, so the layouts line up when it switches between them.

### Keys with icons

A key can have an `icon` (an `IconData`, such as one from `@tv-ui/core/icons`). Drawing it is opt-in, so a keyboard with no icons ships no icon code: `keyIcon` from `@tv-ui/base/keyboard/icons` draws it with the [Icon](/base/icon) component, in the key's text color, in place of its label. Pass it as the Keyboard's `keyIcon`, or make a layout that brings it with `withKeyIcons(layout)`. Without either, the key shows its label. The label is still what `renderKey` gets, and the spoken name does not change. `alphanumericGridLayout`, from `@tv-ui/base/keyboard/layouts`, is made with `withKeyIcons`: it shows Shift, Space and Delete as icons, on a grid of 12 equal columns, with nothing more to import (the one in `@tv-ui/core/keyboard-layouts` is data only). The look's `border` outlines every key, and `focusTextColor` is the text and icon color of a focused key whose `focus` fills it:

<tv-preview name="base/keyboard/grid"></tv-preview>

```tsx
import { alphanumericGridLayout } from "@tv-ui/base/keyboard/layouts";
import { space } from "@tv-ui/core/icons";

<Keyboard
  autofocus
  layouts={[alphanumericGridLayout, symbolsLayout, symbolsMoreLayout]}
  look={{
    keyColor: "#00000000",
    actionKeyColor: "#00000000",
    border: { width: 2, color: "#3f3f46ff" },
    focus: { color: "#fafafaff", border: { width: 2, color: "#fafafaff" } },
    focusTextColor: "#09090bff",
  }}
/>;
```

A layout of your own with icons:

```tsx
import { keyIcon, withKeyIcons } from "@tv-ui/base/keyboard/icons";
import { space } from "@tv-ui/core/icons";

const spaceKey = { ...actionKey({ type: "space" }, 3), icon: space };
const myLayout = withKeyIcons({
  id: "abc",
  name: "Letters",
  rows: [chars("abc"), [spaceKey]],
});

// Or keep the layout as data and pass the renderer:
<Keyboard
  layouts={[{ id: "abc", name: "Letters", rows: [chars("abc"), [spaceKey]] }]}
  keyIcon={keyIcon}
/>;
```

Each icon is its own export, and the icon code ships only with `keyIcon`: a keyboard that draws no icon pays for neither.

### Standalone

Without a `target`, the keyboard edits its own value (`value`, `defaultValue`, `onValueChange`). `onInput` hears the text a key types, and `onKey` every key before the keyboard acts on it (return `true` to stop it):

<tv-preview name="base/keyboard/standalone"></tv-preview>

```tsx
const [typed, setTyped] = createSignal("");

<Keyboard
  onInput={(text) => setTyped((t) => t + text)}
  onKey={(key) => {
    if (key.action.type === "backspace") setTyped((t) => t.slice(0, -1));
    if (key.action.type === "clear") setTyped("");
  }}
/>;
```

### Focus by position

Keys of different widths and rows of different lengths: Up and Down pick the key under the focused key's center in the next row, or the nearest center when none is under it; Left and Right walk the row (here with `wrap`):

<tv-preview name="base/keyboard/focus"></tv-preview>

```tsx
const uneven: KeyboardLayout = {
  id: "uneven",
  name: "Uneven rows",
  rows: [
    chars("abcdef"),
    chars("ghij"),
    [
      actionKey({ type: "shift" }, 1.5),
      ...chars("k"),
      actionKey({ type: "backspace" }, 2),
    ],
    [actionKey({ type: "space" }, 4), ...chars("x")],
  ],
};

<Keyboard wrap layouts={[uneven]} look={{ keyWidth: 96, keyHeight: 72 }} />;
```

## Props

Every [Box](/base/host#box) prop except `children`, `width` and `height` (the keys size it), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `layouts` | `KeyboardLayout[]` | `defaultKeyboardLayouts` | The layouts its layout keys switch between: QWERTY and two number and symbol pages by default. |
| `layout` | `string` | | Controlled id of the layout shown. |
| `defaultLayout` | `string` | the first layout | Id of the layout shown first. |
| `onLayoutChange` | `(id: string) => void` | | A layout key was pressed. |
| `target` | `KeyboardTarget` | | The Inputs it types into, from `createKeyboardTarget()`. |
| `value` | `string` | | Controlled value, without a `target`. |
| `defaultValue` | `string` | `""` | Initial value, without a `target`. |
| `onValueChange` | `(value: string) => void` | | Each edit, without a `target`. |
| `onKey` | `(key: KeyboardKey) => boolean \| void` | | Every key pressed, first. `true` handles it: the keyboard does nothing more. |
| `onInput` | `(text: string) => void` | | The text a key types: a character, a run (`.com`), a space. |
| `onSubmit` | `(value: string) => void` | | Done, with the value. A bound Input's own `onSubmit` is called too. |
| `onKeyDown` | `(event: HostKeyEvent) => boolean \| void` | | Every key sent while a key has focus, before the arrows move. Return `true` to consume it (Back to leave the screen, a hardware keyboard's letters). |
| `wrap` | `boolean` | `false` | Left and Right go on from the other end of a row. |
| `autofocus` | `boolean` | `false` | Gives focus to the first key on mount. |
| `disabled` | `boolean` | `false` | The keys ignore OK and the pointer, with `$disabled`. |
| `look` | `KeyboardLook` | | The keys' look, below. |
| `renderKey` | `(key: KeyboardKeyState) => Element` | | Draws inside a key. |
| `keyIcon` | `KeyIconRenderer` | the layout's, else none | Draws the keys' icons: `keyIcon` from `@tv-ui/base/keyboard/icons`. Without it, a key with an icon shows its label. |
| `control` | `(control: KeyboardControl) => void` | | Called once at mount with `focusRow(y, side)`: focus the first (`"start"`) or last (`"end"`) key of the row nearest stage height `y`, so a Left from content beside the keyboard lands at the same height. Returns `false` where the adapter has no `bounds` (the `overlay` extension). Read once. |

### `KeyboardLook`

| Key | Default | Description |
| --- | --- | --- |
| `keyWidth`, `keyHeight` | `64`, `64` | A one-unit key. A key `n` units wide covers `n` keys and the gaps between them. |
| `gap` | `8` | Between keys and rows. |
| `radius` | `8` | Key corners. |
| `fontFamily`, `fontSize`, `actionFontSize` | the default font, `28`, `fontSize * 0.75` | Character keys, other keys. |
| `toneFontSize` | `fontSize` | A tone key's text (a `mark` key with `tone`: its mark on a dotted circle, ◌́ ◌̀ ◌̉ ◌̃ ◌̣), as large as a letter key's. |
| `textColor`, `keyColor`, `actionKeyColor` | `#fafafaff`, `#262626ff`, `#404040ff` | The labels, character keys, other keys. |
| `activeKeyColor`, `activeTextColor` | `#fafafaff`, `#171717ff` | Done, and Shift or Caps lock while on. |
| `focusTextColor` | unchanged | The text and icon of the focused key, for a `focus` that fills it. |
| `border` | none | An outline around every key while not focused; `focus` can change it. |
| `iconSize` | `fontSize` | The side of a key's icon. |
| `focus` | a 4 px blue border, no scale | The `$focus` state of a key. |
| `transition` | | Each key's transitions. |

### `createKeyboardTarget()`

Returns a `KeyboardTarget`: `input`, a [text field extension](/base/input) to give each Input; `field()`, the bound field now; and `setActive`, which the Keyboard calls while a key has focus. Call it inside a component.

### Core

The logic is in `@tv-ui/core`, with no Solid in it: `keyboardGeometry` (where each key is), `keyboardMove` (where an arrow goes), `keyUnder` and `nearestInRow` (the key under a point of a row, the nearest one), `keyboardNearest` (the key to focus after a switch), `keyboardEdit` (what a key does to a text and caret), `applyMark` and `vietnameseToneIndex` (accents and tones), `nextShiftState`, `keyLabel` and `keySpokenLabel`. The opt-in layouts are in `@tv-ui/core/keyboard-layouts`, re-exported by `@tv-ui/base/keyboard/layouts`.

## States

| State | When |
| --- | --- |
| `$focus` | A key has focus: `look.focus`. |
| `$disabled` | `disabled` is true: 40% opacity. |
| active | Done, and Shift or Caps lock while on: `activeKeyColor`. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | The key of the next row under the focused key's center (each key's span reaches to the middle of the gap beside it); with none under it, the key whose center is nearest. A center on the line between two keys goes to the one overlapping the focused key more, then to the right one. A row of spacers only is passed over. Past the top or bottom row the key is not consumed, so focus leaves the keyboard. |
| **Left** / **Right** | The next key in the row, passing over spacers. At the row's end, not consumed (focus leaves), or with `wrap`, the other end. |
| **OK** / Enter | Presses the key: types, deletes, moves the caret, switches layout or submits. |
| **Back** / Escape | Not consumed. |

Each key is a `Focusable` in a `Box`, not in a `List`: the keyboard moves focus itself with `useFocus`, from its geometry. After a layout switch the key under the center of the one pressed (or else the nearest) takes focus (`autofocus` on the new key); Shift and Caps lock only change the labels.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused key's `focusTextColor` (and `focused` in `renderKey`) is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks a key and a click focuses and presses it; the arrows go on from the focused key.

## Accessibility

Each key's `label` is what it types (`"a"`, `"A"` with Shift) or its name (`"Space"`, `"Delete"`, `"Done"`, `"Move left"`, `"Move right"`, `"Clear"`, a layout key's `"Numbers and symbols"`). Shift and Caps lock add their state (`"Shift, on"`) and announce it when pressed; a layout switch announces the layout's `name`.

## Adapters

Needs `Focusable` (`autofocus`, `onKeyDown`, `onFocusChange`, `ref`) and `useFocus`, which every adapter has. The conformance suite runs a Keyboard on each adapter. A key with an `icon` draws it as an image, through the adapter's image module like any [Icon](/base/icon#adapters); without it, the key keeps the icon's place empty.

## Theme tokens

None. The styled [Keyboard](/components/keyboard) reads the theme.
