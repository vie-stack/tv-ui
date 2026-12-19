---
title: Input
description: A styled text field with a label, help and error text, buttons and formats.
group: Component
order: 25
---

`Input` is a framed text field for forms, search and sign-in screens: a label above, the text in a frame sized from the theme, and help text, an error or a character counter below. It takes text from the remote's keys, a keyboard, the platform's on-screen keyboard, the mouse and touch. A clear button, a password Show / Hide button, a loading indicator, prefixes and suffixes, validation, input formats and several lines come built in. It is built on the base [Input](/base/input).

On a TV the field is first a focus stop like any other: D-pad keys move past it. **Enter** (or a click, or a tap) starts editing; the frame darkens and a caret appears. **Back** or **Escape** ends editing and gives the D-pad back to navigation.

## Import

```tsx
import { Input } from "@tv-ui/component";
```

The edit menus are opt-in modules, in the theme's look; an app that does not import them does not ship them:

```tsx
import { contextMenu } from "@tv-ui/component/input/context-menu";
import { touchMenu } from "@tv-ui/component/input/touch-menu";
import { tokens, TokenText } from "@tv-ui/component/input/tokens";
// The theme's look for a menu of your own built on the base EditMenu:
import { editMenuLook } from "@tv-ui/component/input/edit-menu";
```

## Usage

<tv-preview name="component/input/usage"></tv-preview>

```tsx
<Input autofocus label="Name" placeholder="Enter your name" />;
```

### Default value

Uncontrolled, the field keeps its own value and starts from `defaultValue`:

<tv-preview name="component/input/defaultValue"></tv-preview>

```tsx
<Input label="Name" defaultValue="Ada Lovelace" />;
```

### Controlled

The owner holds the value and updates it from `onValueChange`:

<tv-preview name="component/input/controlled"></tv-preview>

```tsx
const [name, setName] = createSignal("Grace");

<Box direction="column" gap={24}>
  <Input label="Profile name" value={name()} onValueChange={setName} />
  <Text>{`Hello, ${name() || "stranger"}!`}</Text>
</Box>;
```

### Sizes

`size` picks the type size and the field height from the theme's `sm`, `md` and `lg` type scale:

<tv-preview name="component/input/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input size="sm" width={560} placeholder="Small" />
  <Input size="md" width={560} placeholder="Medium (default)" />
  <Input size="lg" width={560} placeholder="Large" />
</List>;
```

### Prefix and suffix

`prefix` and `suffix` sit inside the frame, before and after the text. A string is drawn in the muted color (a scheme, a unit); any element works too, such as an icon:

<tv-preview name="component/input/adornments"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input placeholder="Search movies and shows" prefix={<SearchIcon />} />
  <Input label="Website" prefix="https://" placeholder="example.com" />
  <Input label="Weight" defaultValue="72" suffix="kg" width={360} />
</List>;
```

### Clear button

`clearable` adds a × button while the field has a value. The remote reaches it with Right from the field; pressing it empties the field and gives focus back to it:

<tv-preview name="component/input/clearable"></tv-preview>

```tsx
<Input
  clearable
  label="Search"
  defaultValue="The Expanse"
  prefix={<SearchIcon />}
/>;
```

To clear with the remote without leaving the field, use `clearOnEscape`: while editing, Back or Escape first clears a value, and a second press ends editing.

<tv-preview name="component/input/clearOnEscape"></tv-preview>

```tsx
<Input clearOnEscape label="Search" defaultValue="Press Enter, then Escape" />;
```

### Password

`masked` draws every character as a dot, and asks the platform for a password keyboard. Copy and cut are refused. `revealable` adds a Show / Hide button after the text:

<tv-preview name="component/input/password"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input label="Wi-Fi password" masked revealable defaultValue="password123" />
  <Input
    label="PIN"
    masked
    placeholder="4 digits"
    maxLength={4}
    pattern={/^\d*$/}
    width={360}
  />
</List>;
```

### Read-only and disabled

A read-only field takes focus, a caret and a selection, and can be copied from, but refuses edits. A disabled field is dimmed and skipped by navigation and the pointer:

<tv-preview name="component/input/states"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input label="Account ID (read-only)" readOnly defaultValue="TV-4821-0093" />
  <Input label="Email (disabled)" disabled defaultValue="ada@example.com" />
</List>;
```

### Validation

`error` paints the frame in the destructive color; a string shows below in place of `description` and is announced. `pattern` and `allow` refuse an edit that would make the value invalid, so it never reaches `onValueChange`:

<tv-preview name="component/input/validation"></tv-preview>

```tsx
const [email, setEmail] = createSignal("ada@");
const valid = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email());

<List orientation="vertical" gap={24}>
  <Input
    label="Email"
    value={email()}
    onValueChange={setEmail}
    error={valid() ? undefined : "Enter an email like name@example.com"}
  />
  <Input
    label="Amount"
    description="Numbers only: other keys are refused"
    allow={(v) => v === "" || /^\d*\.?\d*$/.test(v)}
  />
  <Input
    label="Username"
    description="Letters and digits"
    pattern={/^[a-zA-Z0-9]*$/}
  />
</List>;
```

### Maximum length and counter

`maxLength` cuts typed and pasted text to fit. `showCount` shows the count below, `12/20` with a maximum, in the destructive color at the limit:

<tv-preview name="component/input/maxLength"></tv-preview>

```tsx
<Input
  label="Profile name"
  maxLength={20}
  showCount
  defaultValue="Living room TV"
/>;
```

### Input formats

`format` shapes the value as it is typed. A pattern string places a digit at each `9`, a letter at each `A` (upper-cased) and a letter or digit at each `*`; other characters are inserted for you. A number format groups thousands and limits decimals. `onValueChange` receives the value as shown and, second, the value without the format:

<tv-preview name="component/input/formats"></tv-preview>

```tsx
const [amount, setAmount] = createSignal("");

<List orientation="vertical" gap={24}>
  <Input label="Phone" format="(999) 999-9999" placeholder="(555) 123-4567" />
  <Input
    label="Activation code"
    format="AAA-999"
    placeholder="ABC-123"
    width={360}
  />
  <Input
    label="Amount"
    format={{ type: "number", decimals: 2 }}
    prefix="$"
    onValueChange={(_, raw) => setAmount(raw)}
    description={`Number(value): ${amount() ? Number(amount()) : "-"}`}
  />
</List>;
```

A format also picks the on-screen keyboard: digits for a pattern of `9`s, a decimal pad for a number with decimals. Set `inputMode` to choose it yourself.

### Currency

A currency amount is a number format with the locale's marks, and the symbol as a prefix or a suffix. In English, `$` before the amount, `,` between thousands and `.` before two decimals; in Vietnamese, the currency after it (`VND`, or `₫` when the app's font has the glyph), `.` between thousands and no decimals (a `,` would mark them). The second argument of `onValueChange` is the amount ready for `Number()` either way:

<tv-preview name="component/input/currency"></tv-preview>

```tsx
const [usd, setUsd] = createSignal("");
const [vnd, setVnd] = createSignal("");

<List orientation="vertical" gap={24}>
  <Input
    label="Price (en)"
    prefix="$"
    format={{ type: "number", separator: ",", decimal: ".", decimals: 2 }}
    defaultValue="1,234.50"
    inputMode="decimal"
    onValueChange={(_, raw) => setUsd(raw)}
    description={`Number: ${usd() || "1234.5"}`}
  />
  <Input
    label="Price (vi)"
    suffix="VND"
    format={{ type: "number", separator: ".", decimal: ",", decimals: 0 }}
    defaultValue="1.250.000"
    inputMode="numeric"
    onValueChange={(_, raw) => setVnd(raw)}
    description={`Number: ${vnd() || "1250000"}`}
  />
</List>;
```

### Right-click menu

`contextMenu()` from `@tv-ui/component/input/context-menu` gives the field a menu on a right click, drawn in the theme: Cut, Copy, Paste and Select all, only those that apply (a read-only field offers Copy and Select all, a masked one never Cut or Copy). A right click outside the selection moves the caret there; inside, the selection stays. The remote moves through the menu and OK chooses; Back, Escape or a click elsewhere close it. The ContextMenu key and Shift+F10 open it at the caret:

<tv-preview name="component/input/contextMenuUsage"></tv-preview>

```tsx
import { contextMenu } from "@tv-ui/component/input/context-menu";

<List orientation="vertical" gap={24}>
  <Input
    label="Title"
    defaultValue="Right-click the text"
    extensions={[contextMenu()]}
  />
  <Input
    label="Wi-Fi password"
    masked
    defaultValue="password123"
    extensions={[contextMenu()]}
  />
</List>;
```

Your own items come before the built-in ones, with the character under the pointer as `index`. `labels` translates the built-in items, `look` overrides parts of the theme's look, `onOpen` returning `true` replaces the menu with your own, and `enabled: false` turns it off (all as on the [base Input](/base/input#right-click-menu)):

<tv-preview name="component/input/contextMenuItems"></tv-preview>

```tsx
const [found, setFound] = createSignal("");

<Box direction="column" gap={24}>
  <Input
    label="Search"
    defaultValue="Blade Runner 2049"
    extensions={[
      contextMenu({
        items: ({ field, index }) => [
          {
            id: "word",
            label: "Search this word",
            onSelect: () => {
              const v = field.value();
              const start = v.lastIndexOf(" ", index - 1) + 1;
              const end = v.indexOf(" ", index);
              setFound(v.slice(start, end < 0 ? v.length : end));
            },
          },
        ],
      }),
    ]}
  />
  <Text>{found() ? `Searching for "${found()}"` : "Right-click a word"}</Text>
</Box>;
```

### Touch edit menu

`touchMenu()` from `@tv-ui/component/input/touch-menu` shows the same menu as a bar above a touch selection when a long press lifts: Cut, Copy, Paste and Select all over a word, Paste and Select all over a space or an empty field. It steps aside while a handle is dragged or the page scrolls, comes back above the selection, and a tap on the selection brings it back. It goes with the handles when a key, typing or a tap elsewhere moves the selection. Use both menus together:

<tv-preview name="component/input/menus"></tv-preview>

```tsx
import { contextMenu } from "@tv-ui/component/input/context-menu";
import { touchMenu } from "@tv-ui/component/input/touch-menu";

<Input
  label="Title"
  defaultValue="Long-press or right-click"
  extensions={[contextMenu(), touchMenu()]}
/>;
```

The menus need the adapter's overlay, right clicks and clipboard; see [Adapters](#adapters).

### Pasting images and files

`onPaste` gets the pasted text and, where the adapter passes them, the pasted files in `data.files` (`name`, `type`, `size`, and the platform's own object in `data`). Return `true` to take the paste, so nothing is inserted:

<tv-preview name="component/input/pasteFiles"></tv-preview>

```tsx
const [files, setFiles] = createSignal<string[]>([]);

<Box direction="column" gap={24}>
  <Input
    label="Message"
    placeholder="Paste text, an image or a file"
    onPaste={(_, data) => {
      if (!data?.files.length) return;
      setFiles(
        data.files.map((f) => `${f.name}, ${Math.ceil(f.size / 1024)} KB`),
      );
      return true;
    }}
  />
  <Text>
    {files().length ? `Attached: ${files().join("; ")}` : "No attachments"}
  </Text>
</Box>;
```

Which platforms pass files is on the [base Input](/base/input#adapters) page: desktop browsers do, TV browsers do not.

### Caret blink

The theme's `caret.blink` sets the caret for every Input in the app: milliseconds per blink phase, or `false` for a steady caret. A field that is focused and editing follows a change at once. A field's own `caretBlink` wins over the theme:

<tv-preview name="component/input/caretBlink"></tv-preview>

```tsx
const theme = useTheme();

<ThemeProvider theme={{ ...theme, caret: { blink: false } }}>
  <List orientation="vertical" gap={24}>
    <Input label="Steady, from the theme" defaultValue="caret.blink is false" />
    <Input
      label="Its own blink"
      caretBlink={250}
      defaultValue="caretBlink={250} wins"
    />
  </List>
</ThemeProvider>;
```

### Inline tokens

`tokens()` from `@tv-ui/component/input/tokens` puts atomic tokens in the text, drawn as chips in the theme: a person after `@`, a document after `#`. A token is one unit for the caret, the selection and Backspace. Suggestions open as the query is typed (Up, Down, Enter; a click or a tap). The arrows select a chip before they step past it: OK then activates it (`onActivate`), and so does a click. Its `preview` shows above it while it is selected or under the pointer. See the [base Input](/base/input#inline-tokens) for every option, `derive` (tokens from typed text) and which fields can hold tokens (not masked, formatted or patterned fields):

<tv-preview name="component/input/tokensUsage"></tv-preview>

```tsx
import {
  createTokenTable,
  tokens,
  type TextToken,
} from "@tv-ui/component/input/tokens";

const find = (list: TextToken[]) => (q: string) =>
  list.filter((t) => t.label.toLowerCase().includes(q.toLowerCase()));
const table = createTokenTable();
const [opened, setOpened] = createSignal("");

<Box direction="column" gap={24}>
  <Input
    width={900}
    label="Message"
    description="@ for a person, # for a document"
    defaultValue={`Ask ${table.charFor(team[2]!)} about ${table.charFor(docs[0]!)} `}
    extensions={[
      tokens({
        table,
        triggers: [
          { char: "@", suggest: find(team) },
          { char: "#", suggest: find(docs) },
        ],
        onActivate: (token) => setOpened(token.label),
        preview: (token) =>
          token.kind === "doc"
            ? `Document: ${token.label}`
            : `${token.label}, engineer`,
      }),
    ]}
  />
  <Text>
    {opened()
      ? `Opened ${opened()}`
      : "Select a chip with the arrows and press OK, or click it"}
  </Text>
</Box>;
```

Save a draft with `toMarkup` (or `toSegments`, which keeps each token's `data`) and restore it with `fromMarkup`. A submitted value keeps its tokens with the same table, and `TokenText` shows it outside a field, in the theme's type (`size`, like the Input's):

<tv-preview name="component/input/tokensSaved"></tv-preview>

```tsx
import {
  TokenText,
  createTokenTable,
  fromMarkup,
  toMarkup,
  tokens,
} from "@tv-ui/component/input/tokens";

const table = createTokenTable();
const [draft, setDraft] = createSignal(
  fromMarkup("Thanks @[Alan Turing](person:2)! ", table),
);
const [sent, setSent] = createSignal<string[]>([]);

<Box direction="column" gap={24}>
  <Input
    width={900}
    label="Reply"
    value={draft()}
    onValueChange={setDraft}
    onSubmit={(value) => {
      setSent((list) => [...list, value]);
      setDraft("");
    }}
    extensions={[tokens({ table, triggers: [{ suggest: find(team) }] })]}
  />
  <Text>{`Saved: ${toMarkup(draft(), table) || "(empty)"}`}</Text>
  <For each={sent()}>
    {(message) => <TokenText value={message} table={table} size="sm" />}
  </For>
</Box>;
```

`tokenLook(theme)` gives the theme's look for chips of your own: `colors.secondary` and `secondaryForeground` for a chip, `colors.ring` when selected, and the surface card of the menus for the suggestions and the preview.

### Several lines

`multiline` makes a text area: Enter breaks the line, Up and Down move between lines, and the text wraps at the field's width. It shows `rows` lines and grows with its text up to `maxRows`, then scrolls. Ctrl+Enter submits.

<tv-preview name="component/input/multiline"></tv-preview>

```tsx
<Input
  multiline
  rows={2}
  maxRows={4}
  width={900}
  label="Message"
  description="Grows to four lines, then scrolls"
  defaultValue="Enter breaks the line. Back or Escape ends editing."
/>;
```

### Loading

`loading` shows pulsing dots after the text and adds "loading" to the announcement, for example while search results load:

<tv-preview name="component/input/loading"></tv-preview>

```tsx
<Input loading label="Search" defaultValue="Star" prefix={<SearchIcon />} />;
```

### Events

`onFocusChange`, `onEditingChange`, `onValueChange` and `onSubmit` report what the field does:

<tv-preview name="component/input/events"></tv-preview>

```tsx
<Input
  label="Events"
  placeholder="Type, then press Enter"
  onFocusChange={(f) => add(f ? "focus" : "blur")}
  onEditingChange={(e) => add(e ? "editing started" : "editing ended")}
  onValueChange={(v) => add(`change: ${v}`)}
  onSubmit={(v) => add(`submit: ${v}`)}
/>;
```

### Search with suggestions

Put the field and its suggestions in a vertical [List](/components/list): Down moves from the field to the first suggestion once editing ends. Pressing one fills the field and gives it focus back with [`useFocus`](/base/host#services):

<tv-preview name="component/input/suggestions"></tv-preview>

```tsx
const focus = useFocus();
let input!: HostNode;
const [query, setQuery] = createSignal("");
const matches = () =>
  titles
    .filter((t) => query() && t.toLowerCase().includes(query().toLowerCase()))
    .slice(0, 4);

<List orientation="vertical" gap={8}>
  <Input
    ref={(node) => (input = node)}
    label="Search titles"
    value={query()}
    onValueChange={setQuery}
    prefix={<SearchIcon />}
  />
  <For each={matches()}>
    {(title) => (
      <Button
        variant="ghost"
        size="sm"
        onPress={() => {
          setQuery(title);
          focus(input);
        }}
      >
        {title}
      </Button>
    )}
  </For>
</List>;
```

### A form

Fields in a vertical List: Up and Down move between them when not editing, and Enter on the last one submits it:

<tv-preview name="component/input/form"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input label="Name" value={name()} onValueChange={setName} />
  <Input
    label="Email"
    value={email()}
    onValueChange={setEmail}
    inputMode="email"
  />
  <Button onPress={send}>Send</Button>
</List>;
```

### Your own frame

`appearance={false}` drops the frame's fill, border and padding, for a look of your own around the field:

<tv-preview name="component/input/appearance"></tv-preview>

```tsx
const [focused, setFocused] = createSignal(false);

<Box direction="column" width={640}>
  <Input
    appearance={false}
    placeholder="A field with no frame"
    onFocusChange={setFocused}
  />
  <Box
    width={640}
    height={focused() ? 4 : 2}
    color={focused() ? theme.colors.ring : theme.colors.border}
  />
</Box>;
```

## Props

Every [base Input](/base/input) prop is accepted except the look ones (`fontFamily`, `fontSize`, `lineHeight`, the colors, `caretWidth`, `maskChar`, `style`, `padding`, `height` and `invalid`), which come from the theme. The main ones and the styled additions:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | | Text above the field, also announced. One line, cut with `…` to the field's width when longer. |
| `placeholder` | `string` | | Shown in the muted color while the value is empty. |
| `value` | `string` | | Controlled value. |
| `defaultValue` | `string` | `""` | Initial value when uncontrolled. |
| `onValueChange` | `(value: string, unformatted: string) => void` | | Called on every edit; with a `format`, the second argument is the value without it. |
| `onSubmit` | `(value: string) => void` | | Enter while editing one line; editing then ends. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Type size and field height from the theme. |
| `width` | `number` | `640` | Width of the field and of the text around it. |
| `description` | `string` | | Help text below the field, also announced. |
| `error` | `string \| boolean` | | Marks the value invalid: a destructive frame, and the message (a string) below in place of `description`. |
| `prefix`, `suffix` | `Element \| string` | | Inside the frame, before and after the text. A string is drawn muted. |
| `clearable` | `boolean` | `false` | A clear button while there is a value. |
| `masked` | `boolean` | `false` | Draws dots in place of the characters (a password). |
| `revealable` | `boolean` | `false` | With `masked`: a Show / Hide button. |
| `loading` | `boolean` | `false` | Pulsing dots after the text, announced as "loading". |
| `showCount` | `boolean` | `false` | The character count below: `n/maxLength`, or `n`. |
| `maxLength` | `number` | | At most this many characters. |
| `pattern` | `RegExp` | | Every value must match it; test the whole value: `/^\d*$/`. |
| `allow` | `(value: string) => boolean` | | An edit that makes it false is refused. |
| `format` | `string \| NumberFormat` | | Shapes the value as it is typed; see [Input formats](#input-formats). |
| `inputMode` | `"text" \| "numeric" \| "decimal" \| "email" \| "tel" \| "url" \| "search"` | from `format` | The on-screen keyboard to ask for. |
| `multiline` | `boolean` | `false` | Several lines. |
| `rows`, `maxRows` | `number` | `3`, `rows` | Lines shown by a multi-line field, and how far it grows. |
| `readOnly` | `boolean` | `false` | Focus, caret and selection, no edits. |
| `disabled` | `boolean` | `false` | 40% opacity, no focus, no edits, out of the pointer's reach. |
| `clearOnEscape` | `boolean` | `false` | Back or Escape clears a value before it ends editing. |
| `appearance` | `boolean` | `true` | `false` drops the frame. |
| `autofocus` | `boolean` | `false` | Takes focus when it mounts. |
| `onFocusChange` | `(focused: boolean) => void` | | Focus enters or leaves the field. |
| `onEditingChange` | `(editing: boolean) => void` | | Editing starts or ends. |
| `onPaste` | `(text: string, data?: HostPasteData) => boolean \| void` | | Pasted text, before it is inserted; return `true` to insert nothing. `data.files` holds pasted images and files; see [Pasting images and files](#pasting-images-and-files). |
| `caretBlink` | `number \| false` | theme's `caret.blink`, else `500` | Milliseconds per caret blink phase, or `false` for a steady caret. |
| `extensions` | `TextFieldExtension[]` | | Opt-in features: `contextMenu()`, `touchMenu()`, `tokens()`. |
| `fieldRef` | `(field: TextField) => void` | | The field's state and actions; see [`createTextField`](/base/input#createtextfieldprops-view-options). |

`NumberFormat` is `{ type: "number", separator?: string, decimal?: string, decimals?: number, negative?: boolean }`, by default `","` between thousands, `"."` before decimals, no decimals and no minus sign.

## States

| State | Look |
| --- | --- |
| idle | Frame filled `colors.surface`, 2px border `colors.border`. |
| focused | Border `focus.ringWidth` wide in `colors.ring`, also while one of the field's buttons has focus. |
| editing | Frame filled `colors.background`, a blinking caret, `caret.width` (3) wide in `caret.color` (`colors.ring`), the selection highlighted in `colors.ring` at 40%. |
| error | Border `colors.destructive`, message below in `colors.destructive`. |
| read-only | Like idle; editing shows a caret and a selection but refuses changes. |
| disabled | 40% opacity. |

## Focus and remote keys

When the field has focus but is not editing, the arrow keys move focus as usual.

| Key | Not editing | Editing |
| --- | --- | --- |
| **Enter** / OK | Starts editing, the caret at the end. | One line: calls `onSubmit` and ends editing. Several lines: breaks the line (Ctrl+Enter submits). |
| **Back** / **Escape** | Goes to the app (closes a screen). | Ends editing and keeps the value; with `clearOnEscape`, first clears it. |
| **Left** / **Right** | Moves focus. | Moves the caret; at the start or end it stays. |
| **Up** / **Down** | Moves focus. | One line: moves focus (editing ends). Several lines: moves between lines, and past the first or last moves focus. |
| A character | Starts editing and types it. | Types it in place of the selection. |
| **Backspace** / **Delete** | | Deletes before / after the caret, or the selection. |

A keyboard adds the usual editing keys: Shift with the arrows selects; Ctrl (or Alt) moves and deletes by word; Home and End go to the line's edges, Ctrl+Home and Ctrl+End to the value's; Ctrl+A selects all; Ctrl+Z undoes and Ctrl+Y or Ctrl+Shift+Z redoes; Ctrl+C, Ctrl+X and Ctrl+V copy, cut and paste. On a Mac, Cmd stands in for Ctrl and Cmd with the arrows goes to the edges.

Editing opens the platform's text entry, so a TV's or a phone's on-screen keyboard comes up and input methods for languages like Vietnamese, Chinese or Korean compose text in the field.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the field's ring (its border in `colors.ring`) is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** turns the frame's border `colors.mutedForeground`, at the same width (with the adapter's `hover` extension); the focus stays where it is.
- **Click** focuses the field, starts editing and puts the caret under the pointer.
- **Drag** selects from the press to the pointer; a one-line field scrolls as the drag passes its edge.
- **Shift+click** extends the selection to the pointer.
- **Double click** selects a word (the whole value in a masked field), and a drag from it extends by whole words; **triple click** selects all.
- **The buttons** (clear, Show / Hide) take hover and clicks like any button.
- **Right click**, with `contextMenu()`: the edit menu at the pointer.
- **Disabled:** a disabled field ignores hover, clicks and touches.

## Touch and selection

On a phone or a touch screen:

- **Tap** focuses the field, starts editing with the caret under the finger and brings up the on-screen keyboard, on iOS Safari and Android Chrome alike. Tapping again moves the caret.
- **Double tap** selects a word; **triple tap** selects all.
- **Long press** selects the word under the finger (the whole value when masked) and shows a handle in the ring color at each end. Drag without lifting to extend the selection; lifting starts editing with it.
- **Handles:** drag one to move that end of the selection. Typing, a key or a mouse press hides them.
- **Scrolling:** a swipe that starts on the field scrolls the page, as long as the finger moves before the long press.
- **Edit menu**, with `touchMenu()`: a bar above the selection when a long press lifts.

The selection is shared with the platform's text entry, so the system's copy, cut and paste act on it.

## Accessibility

On focus the announcer reads the label, the kind of field, its state and value, then the description or error, for example `"Email, text field, ada@example.com"`, `"Wi-Fi password, password field, 11 characters"` (a masked value is never read out), `"Notes, text area, read only, empty"` (an empty field with a placeholder reads the placeholder) or `"Email, text field, ada@, invalid, Enter an email like name@example.com"`. Starting to edit announces `"Editing"`. The buttons announce `"Clear"`, `"Show password"` and `"Hide password"`.

The edit menu's items announce their labels; the right-click menu takes focus on its first item and gives it back to the field when it closes.

The hidden platform input that receives the on-screen keyboard is hidden from screen readers: the app's announcer speaks for the field.

## Adapters

Works on every adapter that implements text measurement and the platform's text entry (see [Adapters](/docs/adapters)); an adapter without text entry still edits with keys. Under `@tv-ui/adapter-solidtv`, text is measured with the renderer's font metrics and editing opens a hidden DOM input, which brings up the on-screen keyboard on webOS, Tizen, Android TV and phones. Remote Back keys (webOS `GoBack`, Tizen `XF86Back`) work like Escape.

The menus and file paste need opt-in adapter modules, added where the app is created:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { clipboard } from "@tv-ui/adapter-solidtv/clipboard";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { pasteFiles } from "@tv-ui/adapter-solidtv/paste-files";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([
  overlay,
  rightClick,
  clipboard,
  pasteFiles,
]);
```

`overlay` is needed by both menus and by the tokens' suggestions and preview, `hover` by the preview under the pointer, `rightClick` by the right-click menu, `clipboard` for the system clipboard (on a secure page; otherwise the menus keep a clipboard inside the app), and `pasteFiles` for `data.files`. The [base Input](/base/input#adapters) page lists what each does and the platforms' limits.

## Theme tokens

`colors.foreground`, `mutedForeground`, `surface`, `background`, `border`, `ring`, `destructive`, `muted`; `typography.fontFamily`, `sm` (label, help, counter, buttons), `sm`, `md`, `lg` (the field by `size`); `spacing.xs`, `sm`, `md`; `radius.sm`, `md`; `focus.ringWidth`; `caret.blink`, `caret.width`, `caret.color` (optional: the caret's blink, width and color for every Input). The edit menus: `colors.surface`, `surfaceForeground`, `border`, `ring`; `typography.fontFamily`, `sm`; `radius.md`; `spacing.xs`, `sm`.
