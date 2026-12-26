---
title: Menu
description: A styled popup menu, a menu button and context menus.
group: Component
order: 51
---

`Menu` is the [base Menu](/base/menu) in the theme's look: a `surface` card with the theme's border, the focused item in the theme's focus fill (`colors.focus`), headings and hints in `mutedForeground`, destructive items in `destructive`. The item under the pointer takes the theme's hover fill (a faint `foreground`), a destructive one a faint `destructive`, with the pointer cursor; the focus stays where it is. `MenuButton` is a styled [Button](/components/button) that opens one beside it. For a context menu on a poster or a row, use `createMenuTrigger` with `Menu`.

The menu holds the remote's focus while it is open: Up and Down move through the items, OK chooses, Right opens a submenu, Back closes a level, and focus goes back to what opened it.

## Import

```tsx
import {
  Menu,
  MenuButton,
  createMenuTrigger,
  menuLook,
  type MenuEntry,
} from "@tv-ui/component";
```

The menu draws in the adapter's overlay: add `overlay` where the app is created (see [Adapters](#adapters)).

## Usage

<tv-preview name="component/menu/usage"></tv-preview>

```tsx
<MenuButton
  variant="secondary"
  items={[
    { label: "Play from the start", onSelect: playFromStart },
    { label: "Add to my list", onSelect: addToList },
    { label: "Rate", hint: "4 of 5", onSelect: rate },
    { type: "separator" },
    { label: "Not interested", destructive: true, onSelect: hide },
  ]}
>
  More
</MenuButton>;
```

OK, a click or a tap opens the menu below the button; it flips above when there is no room. `onOpenChange` tells when it opens and closes.

### Icons, descriptions and destructive items

<tv-preview name="component/menu/open"></tv-preview>

```tsx
<Menu
  {...menu.menu}
  items={[
    { label: "Play from the start" },
    { label: "Add to my list", icon: plus },
    { label: "Download", description: "1.2 GB in HD" },
    { type: "separator" },
    { label: "Not interested", icon: x, destructive: true },
  ]}
/>;
```

`icon` is a vector icon of `@tv-ui/component/icons` (here `plus` and `x`), drawn in the item's text color: it follows the focus and `destructive`, and dims with a disabled item. Once one item has an icon, every label of the menu starts after the icons' column, so they stay aligned. It also takes a glyph of the font (check that the font has it) or a function `(color) => Element`. A vector icon needs the adapter's image module, as [Icon](/components/icon#adapters) does.

### Checkbox and radio items

A checkbox item flips and keeps the menu open; a radio item chooses one of a group and closes it. The checked marks are drawn shapes, so they do not depend on the font.

<tv-preview name="component/menu/checkable"></tv-preview>

```tsx
const [subtitles, setSubtitles] = createSignal(true);
const [speed, setSpeed] = createSignal("1×");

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
    { type: "label", label: "Speed" },
    ...["0.5×", "1×", "1.5×", "2×"].map((s) => ({
      type: "radio" as const,
      label: s,
      checked: speed() === s,
      onSelect: () => setSpeed(s),
    })),
  ]}
/>;
```

### Submenus

A submenu's `hint` shows its current value. Right, OK or a click opens it beside the item; Left or Back closes it.

<tv-preview name="component/menu/submenus"></tv-preview>

```tsx
<Menu
  {...menu.menu}
  items={[
    {
      type: "submenu",
      label: "Audio",
      hint: audio(),
      items: ["English", "Spanish", "Japanese"].map((a) => ({
        type: "radio" as const,
        label: a,
        checked: audio() === a,
        onSelect: () => setAudio(a),
      })),
    },
    { type: "submenu", label: "Quality", hint: quality(), items: qualities },
    { label: "Report a problem" },
  ]}
/>;
```

### Context menu

A right click, a long press, or the keyboard's Menu key on a poster opens its menu; a plain click or OK still plays it. For one menu over the whole app, in place of the browser's, see [Context Menu](/components/context-menu).

<tv-preview name="component/menu/contextMenu"></tv-preview>

```tsx
function Poster(props: { title: string }) {
  const menu = createMenuTrigger();
  return (
    <>
      <Button
        variant="secondary"
        width={260}
        height={360}
        {...menu.context(() => play(props.title))}
      >
        {props.title}
      </Button>
      <Menu
        {...menu.menu}
        label={props.title}
        items={[
          { label: "Play", onSelect: () => play(props.title) },
          { label: "Details", onSelect: () => details(props.title) },
          { label: "Remove from row", destructive: true },
        ]}
      />
    </>
  );
}
```

A remote has no right button: keep the same actions reachable another way, or open the menu from a key of the remote with `createMenuTrigger({ keys: [...] })`.

### Long menus

Past `maxHeight` the menu scrolls to keep the focused item in view. Typing a letter jumps to the next item that starts with it.

<tv-preview name="component/menu/scrolling"></tv-preview>

```tsx
<MenuButton
  variant="secondary"
  maxHeight={480}
  items={languages.map((label) => ({ label }))}
>
  Language
</MenuButton>;
```

### Placement

`placement` is a side and an alignment: `bottom-start` (the default), `top-end`, `right-start`… The menu flips to the other side and shifts along to stay on the stage.

<tv-preview name="component/menu/placement"></tv-preview>

```tsx
<List gap={48}>
  <MenuButton placement="bottom-start" items={items}>
    Below
  </MenuButton>
  <MenuButton placement="right-start" items={items}>
    Right
  </MenuButton>
  <MenuButton placement="top-end" items={items}>
    Above
  </MenuButton>
</List>;
```

## Props

`Menu` takes every [base Menu](/base/menu#props) prop; `look` overrides parts of the theme's (`menuLook(theme)`).

`MenuButton` takes every [Button](/components/button) prop except `onPress`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `MenuEntry[]` | required | The menu's entries (see [base Menu](/base/menu#props)). |
| `placement` | `PopupPlacement` | `"bottom-start"` | Where the menu goes beside the button. |
| `menuWidth` | `number` | the button's `width` | The menu's least width. |
| `maxHeight` | `number` | the stage's height | Past it, the menu scrolls. |
| `menuLabel` | `string` | the button's text | The menu's name, announced when it opens. |
| `onOpenChange` | `(open: boolean) => void` | | Called when the menu opens or closes. |
| `keys` | `string[]` | `["ContextMenu"]` | Keys that open the menu from the button, besides OK. |
| `look` | `MenuLook` | | Overrides parts of the theme's look. |

## States

| Part | Look |
| --- | --- |
| menu | `colors.surface` fill, a 2 px `colors.border` border, `radius.lg`. |
| item | `colors.surfaceForeground` text; hints, headings and descriptions in `colors.mutedForeground`; destructive items in `colors.destructive`. |
| focused item | `colors.focus` fill with its text in `colors.focusForeground`. |
| checked | A filled square (checkbox) or circle (radio) before the label. |
| separator | A 1 px `colors.border` line. |

## Focus and remote keys

| Key | Does |
| --- | --- |
| **Up** / **Down** | Moves through the enabled items; focus stays in the menu. |
| **Home** / **End** | The first or last item. |
| **OK** | Chooses; a checkbox flips and the menu stays open. |
| **Right** / **Left** | Opens / closes a submenu. |
| **Back** / **Escape** | Closes a level; focus goes back to the button. |
| A letter | Jumps to the next item starting with it. |

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused item's fill and text is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running: **hover** marks an item, a **click** chooses it, a **click outside** closes the menu, and the **wheel** scrolls a long one. A **right click** opens a context menu at the pointer (with the `rightClick` module).

## Touch

A **tap** opens a menu button's menu and chooses an item; a **tap outside** closes it. A **long press** (500 ms) on a context menu's trigger opens the menu at the finger.

## Accessibility

Opening announces `"More, menu"`. Items announce their label and kind: `"Subtitles, checkbox, checked"`, `"English, option, selected"`, `"Audio, submenu, English"`.

## Adapters

The menu needs the adapter's `Overlay`, `bounds` and `viewport`, and a context menu's right click needs `onContextMenu`. In `@tv-ui/adapter-solidtv` they are opt-in modules:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

Without `overlay`, the menu is not drawn. Under `@tv-ui/adapter-solidtv`, rounded corners draw through @solidtv/solid's default shaders (`registerDefaultShaders`).

## Theme tokens

`colors.surface`, `surfaceForeground`, `mutedForeground`, `destructive`, `border`, `ring`; `typography.fontFamily`, `md` (items), `sm` (hints, headings, descriptions); `spacing.xs`, `md`; `radius.sm`, `lg`, `full`. `MenuButton` adds the [Button](/components/button#theme-tokens) tokens.
