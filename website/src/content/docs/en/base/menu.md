---
title: Menu
description: An unstyled popup menu and the trigger that opens it, as a menu button or a context menu.
group: Base
order: 31
---

`Menu` is a list of actions drawn above the app, beside what opened it: plain actions, checkbox items (Subtitles on or off), radio items (one audio language of several), headings, separators and submenus that open beside it. While it is open it holds the remote's focus: Up and Down move through the items and never leave the menu, OK chooses, Back closes it, and focus goes back to what opened it.

`createMenuTrigger` holds the open state and gives the props that open it: for a **menu button** (OK, a click or a tap opens it) or for a **context menu** on any focus stop (a right click, a long press, or the Menu key). [Menu](/components/menu) in `@tv-ui/component` is the same menu in the theme's look, with a `MenuButton`.

Where the menu goes (`placePopup`, which flips and shifts it to stay on screen), the typeahead and the announcements are plain functions in `@tv-ui/core`.

## Import

```tsx
import {
  Menu,
  createMenuTrigger,
  MENU_LONG_PRESS,
  type MenuEntry,
  type MenuLook,
  type MenuProps,
} from "@tv-ui/base";
```

The menu draws in the adapter's overlay: add `overlay` where the app is created (see [Adapters](#adapters)). An app that imports neither `Menu` nor the overlay does not ship them.

## Usage

A button that opens a menu: spread `menu.button` on the button and `menu.menu` on the menu. An item's `onSelect` runs once the menu has closed.

<tv-preview name="base/menu/usage"></tv-preview>

```tsx
const menu = createMenuTrigger();

<>
  <Button label="Options" width={220} height={64} {...menu.button}>
    <Text fontSize={30}>Options</Text>
  </Button>
  <Menu
    {...menu.menu}
    label="Options"
    items={[
      { label: "Play from the start", onSelect: playFromStart },
      { label: "Add to my list", onSelect: addToList },
      { type: "separator" },
      { label: "Not interested", onSelect: hide },
    ]}
  />
</>;
```

The menu goes below the button, lined up with its left edge (`placement="bottom-start"`), and flips above or to the other side when there is no room. Focus starts on the first enabled item, or on a checked radio item.

### Checkbox and radio items

A checkbox item flips with OK and keeps the menu open, so several can be changed in a row; a radio item chooses and closes it. The items are yours: build them from your state, and the menu follows.

<tv-preview name="base/menu/checkable"></tv-preview>

```tsx
const [subtitles, setSubtitles] = createSignal(true);
const [quality, setQuality] = createSignal("Auto");

<Menu
  {...menu.menu}
  items={[
    {
      type: "checkbox",
      label: "Subtitles",
      checked: subtitles(),
      onCheckedChange: setSubtitles,
    },
    { type: "separator" },
    { type: "label", label: "Quality" },
    ...["Auto", "1080p", "720p"].map((q) => ({
      type: "radio" as const,
      label: q,
      checked: quality() === q,
      onSelect: () => setQuality(q),
    })),
  ]}
/>;
```

Set `keepOpen` on an item to change either rule.

### Submenus, hints and descriptions

A submenu opens beside its item with Right, OK or a click, and closes with Left or Back. A `hint` sits at the item's end (the current value, a shortcut); a `description` is a second line.

<tv-preview name="base/menu/submenu"></tv-preview>

```tsx
<Menu
  {...menu.menu}
  items={[
    {
      type: "submenu",
      label: "Audio",
      hint: "English",
      items: [
        { type: "radio", label: "English", checked: true },
        { type: "radio", label: "Spanish", checked: false },
      ],
    },
    {
      label: "Report a problem",
      description: "Sends the last minute of logs",
    },
  ]}
/>;
```

### Context menu

`menu.context(onPress)` goes on anything with a menu of its own, such as a poster. A right click opens the menu at the pointer, a touch held for `MENU_LONG_PRESS` (500 ms) opens it at the finger, and the keyboard's Menu key or Shift+F10 opens it beside the poster. A tap or a click that is not one of those still calls `onPress`.

<tv-preview name="base/menu/contextMenu"></tv-preview>

```tsx
function Poster(props: { title: string }) {
  const menu = createMenuTrigger();
  return (
    <>
      <Focusable
        label={props.title}
        width={240}
        height={340}
        {...menu.context(() => play(props.title))}
      >
        <Text fontSize={30}>{props.title}</Text>
      </Focusable>
      <Menu
        {...menu.menu}
        label={props.title}
        items={[
          { label: "Play", onSelect: () => play(props.title) },
          { label: "Add to my list", onSelect: () => add(props.title) },
          { label: "Remove from row", destructive: true },
        ]}
      />
    </>
  );
}
```

A remote has no right button: give the poster's screen another way to reach the same actions (a button on the details screen, or `keys` such as a color key: `createMenuTrigger({ keys: ["ColorF0Red"] })`).

### A menu of your own

Without the trigger, `Menu` needs `open` and `onClose`, and an `anchor` (a node, from a `ref`) or a point (`x`, `y`) on the stage:

```tsx
const [open, setOpen] = createSignal(false);
let button!: HostNode;

<Menu
  open={open()}
  onClose={() => setOpen(false)}
  anchor={button}
  placement="right-start"
  items={items}
/>;
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `MenuEntry[]` | required | The entries, below. |
| `open` | `boolean` | required | Shown while true. |
| `onClose` | `(reason: "select" \| "key" \| "outside") => void` | required | Asks to close: an item was chosen, Back or Escape, or a press outside. |
| `anchor` | `HostNode` | | What opened it: the menu goes beside it, and focus goes back to it. |
| `x`, `y` | `number` | | Or a point on the stage it opens at. |
| `placement` | `PopupPlacement` | `"bottom-start"` | A side (`top`, `bottom`, `left`, `right`) and an alignment (`start`, `center`, `end`). It flips to stay on the stage. |
| `offset` | `number` | `8` | Space between the anchor and the menu. |
| `width` | `number` | | The menu's least width; it grows to fit its items. |
| `maxHeight` | `number` | the stage's height | Past it, the menu scrolls to keep the focused item in view. |
| `wrap` | `boolean` | `false` | Past the last item, Down goes to the first. |
| `label` | `string` | | The menu's name, announced when it opens. |
| `restoreFocus` | `boolean` | `true` | Focus goes back to `anchor` when the menu closes by a key or a choice; no list scrolls for it. |
| `control` | `(menu: MenuControl) => void` | | Hands over the open menu: `bounds()`, its place on the stage, and `close()`, which closes it as a press outside does and gives the focus back. |
| `look` | `MenuLook` | | Colors, font, sizes and marks, below. |
| `item` | `(item, state: Accessor<MenuItemState>) => Element` | icon or mark, label, description, hint | Draws an item's content your own way. |
| `words` | `MenuWords` | English | The words items are announced with. |

Entries (`MenuEntry`):

| Type | Fields |
| --- | --- |
| action (`type` omitted or `"item"`) | `label`, `onSelect`, `keepOpen`, and the common fields. |
| `"checkbox"` | `checked`, `onCheckedChange(checked)`, `keepOpen` (default `true`). |
| `"radio"` | `checked`, `onSelect`, `keepOpen` (default `false`). |
| `"submenu"` | `items`: the entries of the menu it opens. |
| `"separator"` | A line between groups; not a focus stop. |
| `"label"` | `label`: a heading over a group; not a focus stop. |

Every item also takes `icon` (before the label, in the item's text color: a vector icon of `@tv-ui/base/icons`, a glyph of the font or a function `(color) => Element`; the menu's labels then start after the icons' column), `hint`, `description`, `disabled`, `destructive` (drawn in `destructiveColor`) and `id`.

`MenuLook`: `fontFamily`, `fontSize` (26), `textColor`, `mutedTextColor`, `destructiveColor`, `color` (the fill), `focusColor` and `focusTextColor` (the focused item), `hoverColor` and `destructiveHoverColor` (the item under the pointer: by default the theme's hover look, none without a theme), `disabledAlpha` (a disabled item's opacity, 1; the styled menu's is 0.4), `border`, `radius` (12), `padding` (8), `itemHeight` (`fontSize * 2`), `itemPadding` (20), `separatorColor`, and the marks `checkMark`, `radioMark`, `submenuMark` (`"✓"`, `"●"`, `"›"`): a glyph of the font, or a function `(color) => Element` that draws one.

### `createMenuTrigger(options?)`

| Returns | Description |
| --- | --- |
| `open()` | Whether the menu is open. |
| `show(at?)` | Opens it: beside the trigger, or at `{ x, y }` on the stage. |
| `close()` | Closes it. |
| `button` | Props for a menu button: OK, a click or a tap opens the menu. |
| `context(onPress?)` | Props for a context menu: right click, long press, the Menu key. |
| `menu` | The menu's `open`, `onClose`, `anchor`, `x` and `y`. |

`options.keys`: the keys that open the menu from the trigger. Default `["ContextMenu"]`; Shift+F10 always does.

## States

An item's `MenuItemState` (for `item`): `focused`, `disabled`, `checked` (a checked item, or a submenu that is open) and `level` (0 for the menu, 1 for its submenu). The focused item is drawn in `focusColor`; a disabled one is skipped and drawn at `disabledAlpha`.

## Focus and remote keys

| Key | Does |
| --- | --- |
| **Up** / **Down** | Moves to the previous or next enabled item; at the ends focus stays (with `wrap`, it goes round). |
| **Home** / **End** | The first or last enabled item. |
| **OK** / **Enter** | Chooses the item: runs it and closes the menu (a checkbox flips and stays), or opens a submenu. |
| **Right** | Opens a submenu and moves into it. |
| **Left** | Closes a submenu, back to its item. |
| **Back** / **Escape** | Closes one level: a submenu, then the menu. Focus goes back to the trigger. |
| A letter | Moves to the next item that starts with what was typed in the last 700 ms. |
| **Tab** | Kept in the menu. |

On the trigger: **OK** opens a menu button's menu; **Menu** (`ContextMenu`) or **Shift+F10** opens a context menu.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused item's `focusColor` and `focusTextColor` (and the `focused` state of a custom item) is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** gives an item `$hover`; the focus stays where it is. A click focuses and chooses it.
- **Click** chooses an item, the same path as OK.
- **Click outside** closes the menu (`onClose("outside")`); focus stays where the pointer put it.
- **Wheel** over the menu moves through the items. Nothing behind an open menu scrolls: not by the wheel beside it, a drag or a swipe.
- A menu opened next to an `anchor` stays there: it moves with the anchor in the same frame, and closes (`onClose("outside")`) once the anchor is out of view.
- **Right click** on a context menu's trigger opens the menu at the pointer (needs the `rightClick` module). For one menu over the whole app, see [Context Menu](/base/context-menu).
- In a menu opened while the adapter hides the focus look (`focusVisible`), the first **Up** or **Down** only shows the focus, on the item it is on; the next one moves.

## Touch

- **Tap** a menu button to open the menu; **tap** an item to choose it; **tap outside** to close.
- **Long press** (500 ms, without moving more than 12 px) on a context menu's trigger opens the menu at the finger. A shorter tap calls the trigger's `onPress`.

## Accessibility

Opening announces the menu's `label`: `"Options, menu"`. Items announce their label and kind: `"Open"`, `"Subtitles, checkbox, checked"`, `"English, option, selected"`, `"Audio, submenu, English"`, then the description. Pass `words` (`checkbox`, `radio`, `checked`, `notChecked`, `selected`, `submenu`) for another language.

## Adapters

The menu needs two optional parts of the adapter: `Overlay` (a layer above the app) and `bounds(node)` (where the anchor is), and it reads the stage's size from `viewport()`. A right click on a trigger needs `Focusable`'s `onContextMenu`. Without `Overlay`, nothing is drawn. `@tv-ui/adapter-solidtv` ships them as opt-in modules:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

`@tv-ui/adapter-test` has all of them, with a 1920×1080 stage.

## Theme tokens

None: the look comes from `look`.
