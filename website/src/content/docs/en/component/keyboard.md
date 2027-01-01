---
title: Keyboard
description: "A styled on-screen keyboard for the remote: layouts as data, focus that follows where keys are, typing into an Input."
group: Component
order: 32
---

`Keyboard` is an on-screen keyboard for a TV: the remote's arrows move between keys and OK types the focused one. It types into an [Input](/components/input) bound to it, or keeps a value of its own. Each layout is data (rows of keys), so the default QWERTY and number pages, the opt-in layouts (ABC order, number pads, email, web address, search, Vietnamese, Spanish, German) and your own all work the same way. It is the theme's keys on a `surface` panel, built on the base [Keyboard](/base/keyboard).

Focus follows where keys are on screen, not a column remembered per row: Up and Down go to the key in the next row under the focused key's center, or to the nearest center when no key is under it, so a wide space bar, Shift and Delete line up as they look. A switch of layout (`?123`, `ABC`, Shift, another language) puts focus on the key under the same place.

## Import

```tsx
import { Keyboard, createKeyboardTarget } from "@tv-ui/component";
// Opt-in layouts, one export each:
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
```

## Usage

Bind the keyboard to an Input with `createKeyboardTarget()`: give `target.input` to the Input's `extensions` and `target` to the Keyboard. The keys then insert at the Input's caret, Delete removes the character before it, `<` and `>` move it, Clear empties the field and Done calls the Input's `onSubmit`. While a key has focus, the field shows its caret.

<tv-preview name="component/keyboard/usage"></tv-preview>

```tsx
const target = createKeyboardTarget();

<List orientation="vertical" gap={24}>
  <Input
    label="Name"
    placeholder="Type with the remote"
    width={872}
    extensions={[target.input]}
    onSubmit={(value) => save(value)}
  />
  <Keyboard autofocus target={target} />
</List>;
```

The default layouts are QWERTY (with Shift for one capital and Caps lock) and two pages of numbers and symbols: `?123` opens the first, `#+=` the second, `ABC` goes back to the letters.

### Numbers and symbols

`defaultLayout` picks the layout shown first, by its id: `"abc"`, `"123"` or `"#+="`. A masked Input takes the keys like any other and never reads them out:

<tv-preview name="component/keyboard/symbols"></tv-preview>

```tsx
const target = createKeyboardTarget();

<List orientation="vertical" gap={24}>
  <Input label="Password" width={872} masked extensions={[target.input]} />
  <Keyboard autofocus target={target} defaultLayout="123" />
</List>;
```

### Alphabetical order

`alphabetLayout` puts the letters in order, seven to a row, as many TV keyboards do. Its id is `"abc"`, so it works with the default number pages:

<tv-preview name="component/keyboard/alphabet"></tv-preview>

```tsx
import { alphabetLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[alphabetLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Letters and numbers grid

`alphanumericGridLayout` is a grid of 12 equal columns: `a` to `l`, `m` to `x`, then `y`, `z` and `0` to `9`. The last row has `#$%` (to the symbols), Shift, `@`, `.`, a wide Space, Clear and Delete. Shift, Space and Delete show icons (`arrowUpFromLine`, `space` and `deleteLeft` from `@tv-ui/core/icons`), which this layout draws itself: only an app that imports it ships the icon code. There is no Done key; Back leaves the keyboard. Its id is `"abc"`, so the symbols' `ABC` key comes back to it. `variant="outline"` draws keys with an outline and fills the focused one:

<tv-preview name="component/keyboard/grid"></tv-preview>

```tsx
import { alphanumericGridLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  variant="outline"
  size="lg"
  layouts={[alphanumericGridLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

Focus still goes by position. Down from `3` goes to Space, the key under its center, and Up from Space goes to `4`, the key over its center. `#$%`, Clear and Delete, each two keys wide, are centered on the line between two keys and overlap both as much, so Up goes to the right one: `z`, `7` and `9`. `#$%` and `ABC` sit in the same place, so switching to the symbols and back puts focus where it was.

### Number pads

`numericLayout` is a number pad with a decimal point and caret keys; `pinLayout` a PIN pad with Clear and a wide Done; `phoneLayout` a phone pad with `*`, `#` and `+`. Without a `target`, the keyboard edits its own `value`:

<tv-preview name="component/keyboard/numberPads"></tv-preview>

```tsx
import {
  numericLayout,
  phoneLayout,
  pinLayout,
} from "@tv-ui/component/keyboard/layouts";

const [pin, setPin] = createSignal("");

<List gap={64}>
  <Keyboard layouts={[numericLayout]} />
  <Keyboard layouts={[pinLayout]} value={pin()} onValueChange={setPin} />
  <Keyboard layouts={[phoneLayout]} />
</List>;
```

### Email

`emailLayout` has `@`, `.`, `_`, `-` and `.com` within reach, and a row of common domains that each type a whole run (`@gmail.com`):

<tv-preview name="component/keyboard/email"></tv-preview>

```tsx
import { emailLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[emailLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Web address

`urlLayout` has `/`, `.`, `:`, `-`, `.com`, `www.` and `https://`, no space bar, and Go for Done:

<tv-preview name="component/keyboard/url"></tv-preview>

```tsx
import { urlLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[urlLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Search

`searchLayout` is a compact grid of a to z and 0 to 9, six to a row, with Space, Delete, Clear and a wide Search key. Here the keyboard keeps the query itself and the results follow it:

<tv-preview name="component/keyboard/search"></tv-preview>

```tsx
import { searchLayout } from "@tv-ui/component/keyboard/layouts";

const [query, setQuery] = createSignal("");

<Box direction="row" gap={64}>
  <Keyboard layouts={[searchLayout]} value={query()} onValueChange={setQuery} />
  <Results query={query()} />
</Box>;
```

### Compact TV keyboard

The compact TV keyboard fits a narrow column beside a search's results: six square keys to a row, Space (2 wide), Delete and Clear on top with the page keys, then a to z in alphabetical order and the digits. `compactLayouts` is its English set (letters, then `&?` for `compactSymbolsLayout`); `compactVietnameseLayouts` adds `ăá`, which opens `compactAccentsLayout`: ă â đ ê ô ơ, then ư and the five tone keys, placed as on `vietnameseLayout`. Every page is six units wide, so the keyboard never changes width as it switches pages. It has no Done key: a search follows what is typed. Space, Delete and Clear carry icons; make the layouts with `withKeyIcons` (or pass `keyIcon`) to draw them:

<tv-preview name="component/keyboard/compact"></tv-preview>

```tsx
import { compactVietnameseLayouts } from "@tv-ui/component/keyboard/layouts";
import { withKeyIcons } from "@tv-ui/component/keyboard/icons";

<Keyboard
  layouts={compactVietnameseLayouts.map(withKeyIcons)}
  value={query()}
  onValueChange={setQuery}
/>;
```

### Vietnamese

`vietnameseLayout` adds the letters ă â đ ê ô ơ ư and the five tone keys (sắc, huyền, hỏi, ngã, nặng). Type a word, then a tone: it goes on the vowel the spelling rules pick (`hoa` + sắc gives `hóa`, `muôn` + sắc gives `muốn`, `qua` + sắc gives `quá`), replaces the word's other tone, and comes off when pressed again, as Telex does. Each tone key shows its mark alone on a dotted circle (◌́ ◌̀ ◌̉ ◌̃ ◌̣: U+25CC and the combining mark), as large as a letter key's text (`toneFontSize` in the look), and says the tone's name ("Sắc tone"). The kit's font has the dotted circle with the marks' anchors on it, and its MSDF atlas places each mark on the circle, so both adapters draw the marks centered above it and the dot below it; with a font of your own, check that it has U+25CC.

<tv-preview name="component/keyboard/vietnamese"></tv-preview>

```tsx
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";

<Keyboard
  target={target}
  layouts={[vietnameseLayout, symbolsLayout, symbolsMoreLayout]}
/>;
```

### Other languages

A language is a layout with its letters and marks, and a `locale` for upper case. `spanishLayout` has ñ, ¿ ¡ and the accent keys ´ and ¨, which mark the letter before the caret (`e` then ´ gives `é`); `germanLayout` is QWERTZ with ä ö ü ß. Swap the layouts to switch language; focus stays on the key under the same place:

<tv-preview name="component/keyboard/locales"></tv-preview>

```tsx
import {
  germanLayout,
  spanishLayout,
  vietnameseLayout,
} from "@tv-ui/component/keyboard/layouts";

const languages = {
  English: qwertyLayout,
  Español: spanishLayout,
  Deutsch: germanLayout,
  "Tiếng Việt": vietnameseLayout,
};
const [language, setLanguage] = createSignal("Español");

<Keyboard
  size="sm"
  target={target}
  layouts={[languages[language()], symbolsLayout, symbolsMoreLayout]}
/>;
```

### A layout of your own

A layout is an object: an `id`, a `name` (announced when the keyboard switches to it) and `rows` of keys. `chars("abc")` makes a key per character (with a second string for their Shift characters), and `actionKey(action, width, label, spoken)` any other key. A key's `width` is in key widths:

<tv-preview name="component/keyboard/custom"></tv-preview>

```tsx
import { actionKey, chars, type KeyboardLayout } from "@tv-ui/component";

const hexLayout: KeyboardLayout = {
  id: "hex",
  name: "Hex color",
  rows: [
    chars("0123"),
    chars("4567"),
    chars("89ab", "89AB"),
    chars("cdef", "CDEF"),
    [
      actionKey({ type: "backspace" }, 2),
      actionKey({ type: "enter" }, 2, "Apply", "Apply"),
    ],
  ],
};

<Keyboard
  layouts={[hexLayout]}
  value={hex()}
  onValueChange={setHex}
  onSubmit={apply}
/>;
```

A key's action is one of:

| Action | What it does |
| --- | --- |
| `{ type: "char", text, shifted? }` | Types `text`; with Shift or Caps lock, `shifted` (default: `text` upper-cased in the layout's `locale`). |
| `{ type: "text", text }` | Types a run of text: `".com"`, `"https://"`. |
| `{ type: "space" }`, `{ type: "backspace" }`, `{ type: "clear" }` | A space; deletes the character before the caret (or the selection); empties the text. |
| `{ type: "left" }`, `{ type: "right" }` | Moves the caret. |
| `{ type: "enter" }` | Done: submits. |
| `{ type: "shift" }`, `{ type: "caps" }` | One capital; capitals until pressed again. |
| `{ type: "layout", layout }` | Switches to the layout with that id (the first one, when there is none). |
| `{ type: "mark", mark, tone? }` | Puts a combining mark on the letter before the caret, or takes it off; with `tone`, a Vietnamese tone on the vowel the spelling picks. |
| `{ type: "spacer" }` | An empty place in a row: it takes no focus. |

### Focus follows position

Up and Down go to the key of the next row under the focused key's center; only when no key is under it (a shorter, centered row) to the key whose center is nearest. Nothing is remembered per row. Here each key shows a tick at its center. From the wide space bar, Up goes to `k`, the key over its middle, wherever focus came down from. Left and Right stay in the row and, unless `wrap` is set, let focus leave the keyboard at either end:

<tv-preview name="component/keyboard/focus"></tv-preview>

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

<Keyboard layouts={[uneven]} />;
```

### Sizes

`size` takes the key size and the type from the theme's `sm`, `md` (default) and `lg` scale:

<tv-preview name="component/keyboard/sizes"></tv-preview>

```tsx
<List gap={48} align="end">
  <Keyboard size="sm" layouts={[pinLayout]} />
  <Keyboard layouts={[pinLayout]} />
  <Keyboard size="lg" layouts={[pinLayout]} />
</List>;
```

### Standalone, with onKey

Without a `target`, the keyboard edits its own `value` (`defaultValue`, `onValueChange`). `onInput` hears the text each key types, and `onKey` every key first: return `true` from it to handle a key yourself:

<tv-preview name="component/keyboard/standalone"></tv-preview>

```tsx
const [value, setValue] = createSignal("");

<Keyboard
  value={value()}
  onValueChange={setValue}
  onKey={(key) => console.log(key.action.type)}
/>;
```

## Props

Every [base Keyboard](/base/keyboard#props) prop, with `look` from the theme, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Key and type size from the theme's scale. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How focus shows: `"fill"` turns the focused key (`"filled"` variant) to `colors.focus` with its text in `colors.focusForeground`; `"ring"` draws the `focus.ringWidth` ring in `colors.ring` outside it, against its edge (`focus.ringOffset` away when the theme sets one). |
| `variant` | `"filled" \| "outline"` | `"filled"` | `"outline"`: keys with no fill, a `colors.border` outline and `radius.md` corners; the focused key is filled in `colors.foreground` with its text in `colors.background`. Action keys' text is as large as a character's. |
| `panel` | `boolean` | `true` | Draws the keys on a `colors.surface` panel. |
| `target` | `KeyboardTarget` | | The Inputs it types into, from `createKeyboardTarget()`. |
| `layouts` | `KeyboardLayout[]` | QWERTY and the two number pages | The layouts its layout keys switch between. |
| `layout`, `defaultLayout` | `string` | the first layout | The id of the layout shown, controlled or initial. |
| `onLayoutChange` | `(id: string) => void` | | A layout key was pressed. |
| `value`, `defaultValue` | `string` | | Its own value, without a `target`. |
| `onValueChange` | `(value: string) => void` | | Each edit of its own value. |
| `onKey` | `(key: KeyboardKey) => boolean \| void` | | Every key pressed, first; `true` handles it. |
| `onInput` | `(text: string) => void` | | The text a key types. |
| `onSubmit` | `(value: string) => void` | | Done, with the value. |
| `onKeyDown` | `(event: HostKeyEvent) => boolean \| void` | | Every key sent while a key has focus, before the arrows move. Return `true` to consume it (Back to leave the screen, a hardware keyboard's letters). |
| `wrap` | `boolean` | `false` | Left and Right go round a row. |
| `autofocus` | `boolean` | `false` | Focuses the first key on mount. |
| `disabled` | `boolean` | `false` | The keys ignore OK and the pointer, dimmed. |
| `look` | `KeyboardLook` | from the theme | Overrides the keys' look. |
| `renderKey` | `(key: KeyboardKeyState) => Element` | | Draws inside a key. |
| `keyIcon` | `KeyIconRenderer` | the layout's, else none | Draws the keys' icons: `keyIcon` from `@tv-ui/component/keyboard/icons`. `alphanumericGridLayout` brings its own; see [Keys with icons](/base/keyboard#keys-with-icons). |
| `control` | `(control: KeyboardControl) => void` | | Called once at mount with `focusRow(y, side)`: focus the first (`"start"`) or last (`"end"`) key of the row nearest stage height `y`, so a Left from content beside the keyboard lands at the same height. Returns `false` where the adapter has no `bounds` (the `overlay` extension). Read once. |

`keyboardLook(theme, size, variant)` returns the look the keyboard uses, to start a look of your own from. `createKeyboardTarget()`, `chars`, `actionKey`, `layoutKey`, `bottomRow`, `qwertyLayout`, `symbolsLayout`, `symbolsMoreLayout` and `defaultKeyboardLayouts` are exported too.

The opt-in layouts are in `@tv-ui/component/keyboard/layouts`: `alphabetLayout`, `alphanumericGridLayout`, `numericLayout`, `pinLayout`, `phoneLayout`, `emailLayout`, `urlLayout`, `searchLayout`, `vietnameseLayout`, `spanishLayout`, `germanLayout`, and the compact TV keyboard's `compactLayout`, `compactVietnameseLayout`, `compactAccentsLayout` and `compactSymbolsLayout` (in sets: `compactLayouts`, `compactVietnameseLayouts`). An app ships only those it imports.

## States

| State | Look |
| --- | --- |
| idle | Character keys `colors.muted`, other keys `colors.secondary`, text `colors.foreground`, `radius.sm` corners. |
| active | Done, and Shift or Caps lock while on: `colors.primary` with `colors.primaryForeground` text. |
| `$focus` | `colors.focus` fill, text in `colors.focusForeground` (`"filled"`); with `focusStyle="ring"`, the `focus.ringWidth` ring in `colors.ring` outside the key. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| outline idle | `variant="outline"`: no fill, a 2 px `colors.border` outline, `radius.md` corners, text and icons `colors.foreground`. |
| outline `$focus` | `colors.foreground` fill and outline, text and icons `colors.background`; no scale unless the theme's `focus.scale` is above 1. |
| `$disabled` | 40% opacity. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | The key of the row above or below under the focused key's center, or with none under it the key whose center is nearest. On the line between two keys, the one overlapping the focused key more, then the right one. Past the top or bottom row, focus leaves the keyboard (to the Input above it in a vertical list). |
| **Left** / **Right** | The next key in the row. At the row's end focus leaves the keyboard, or with `wrap` goes on from the other end. |
| **OK** / Enter | Presses the focused key. |
| **Back** / Escape | Not consumed: it goes on to the screen. |

After a layout key, focus goes to the key of the new layout under the center of the one pressed (or else the nearest), so `?123` and `ABC` sit under each other. Shift changes the labels only; focus does not move.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused key's look is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks a key and a click focuses and presses it, as OK does. The arrows go on from the focused key, not the one under the pointer.

## Accessibility

Each key is announced when it takes focus: its character (`"a"`, or `"A"` with Shift), or its name (`"Space"`, `"Delete"`, `"Done"`, `"Move left"`, `"Numbers and symbols"`). Shift and Caps lock add their state, `"Shift, on"`, and say it again when pressed. A layout switch announces the new layout's name (`"Letters"`, `"More symbols"`). The bound Input reads its value as usual when it has focus.

## Adapters

Needs only `Focusable` with `autofocus`, `onKeyDown` and `useFocus`, which every adapter has. No extension, except that the icons of `alphanumericGridLayout` draw through the adapter's image module, like any [Icon](/components/icon).

## Theme tokens

`colors.surface` (panel), `muted`, `secondary`, `primary`, `primaryForeground`, `foreground`, `ring`, and with `variant="outline"` `border` and `background`; `typography.fontFamily`, `sm`/`md`/`lg` (key size and text; action keys one step smaller, or the same with `variant="outline"`; tone keys one step smaller again, below `sm` by `md` less `sm`); `spacing.sm` (key padding, panel padding), `xs` (gap); `radius.sm` (keys; `md` with `variant="outline"`), `md` (panel); `focus.scale`, `focus.ringWidth`; `motion.duration`, `motion.easing`.
