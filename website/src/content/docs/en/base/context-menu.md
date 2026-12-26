---
title: Context Menu
description: "The app's own menu on a right click, unstyled: for the page, and for the link under the pointer."
group: Base
order: 57
---

`ContextMenu` shows the app's own menu when the mouse's right button is pressed anywhere on the stage, in place of the browser's. You say what it holds: the page's entries (Back, Reload), and more when a link is under the pointer (Open in new tab, Copy link). It is for an app on the web; a remote has no right button, so on a TV leave it out.

It is a [Menu](/base/menu) at the pointer, so the arrows move in it, OK or Enter chooses and Back or Escape closes it. The styled [Context Menu](/components/context-menu) is the same in the theme's look. For the menu of one control alone (a poster, a row), use `createMenuTrigger().context` of [Menu](/base/menu) instead.

## Import

```tsx
import {
  ContextMenu,
  type ContextMenuProps,
  type ContextMenuTarget,
} from "@tv-ui/base/context-menu";
import { link, rotateCw } from "@tv-ui/base/icons";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";
```

An opt-in subpath: an app that does not import it ships none of it. The right click comes from the adapter's `rightClick` extension (see [Adapters](#adapters)).

## Usage

Right-click a title, then the empty part of the preview: the entries differ.

<tv-preview name="base/context-menu/usage"></tv-preview>

```tsx
const items = ({ href }: ContextMenuTarget): readonly MenuEntry[] => {
  const page: MenuEntry[] = [
    { label: "Reload", icon: rotateCw, onSelect: () => location.reload() },
  ];
  if (!href) return page;
  return [
    { label: "Copy link", icon: link, onSelect: () => copy(href) },
    { type: "separator" },
    ...page,
  ];
};

<>
  <Button label="Paper Boats" href="/title/1" onPress={open}>
    <Text>Paper Boats</Text>
  </Button>
  <ContextMenu label="Page" look={look} items={items} />
</>;
```

Put one `ContextMenu` in the app, beside its screens and inside its theme. `items` is called with what was right-clicked: `target.href` is the `href` of the focusable under the pointer, which a [Link](/base/link), a [Card](/blocks/card) (`item.href`) or any [Focusable](/base/host#focusable) can have. The right click moves no focus.

### Icons

Any item can have an `icon`: a vector icon of `@tv-ui/base/icons`, as `rotateCw` and `link` above. It takes the item's text color, on a dark theme and a light one, and dims with a disabled item. Every label starts after the icons' column, an item's without an icon too. See [Menu](/base/menu) for the other kinds of `icon`.

### Labels that follow the language

`items` is read where the menu draws, so a label read from a signal changes in place while the menu is open.

```tsx
<ContextMenu
  items={(target) => [
    { label: t("reload"), onSelect: reload },
    ...(target.href ? [{ label: t("copyLink"), onSelect: copyLink }] : []),
  ]}
/>;
```

### The browser's menu where you want it

Return an empty list and the browser's own menu opens. A focusable with an `onContextMenu` that returns `true` (an Input with [`contextMenu()`](/base/input#right-click-menu), a Link with [`linkMenu()`](/base/link)) keeps its own menu, and `items` is not called there. What lies above the canvas in the page (a video's frame) never reaches the app.

## Props

Every [Menu](/base/menu#props) prop except `items`, `open`, `onClose`, `anchor`, `x`, `y`, `placement`, `offset`, `restoreFocus` and `control`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `(target: ContextMenuTarget) => readonly MenuEntry[]` | required | The entries for what was right-clicked. An empty list leaves the browser's menu. |

`ContextMenuTarget` is what was right-clicked:

| Field | Type | Description |
| --- | --- | --- |
| `x`, `y` | `number` | The point, in stage units. |
| `node` | `HostNode \| null` | The focusable under the pointer. |
| `href` | `string \| undefined` | That focusable's `href`. |

## States

Its items look as [Menu](/base/menu#states) draws them.

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | Moves through the enabled items; the focus stays in the menu. Where the adapter hides the focus look under the pointer (`focusVisible`), the first arrow only shows it, on the first item. |
| **Home** / **End** | The first or last item. |
| **OK** / Enter | Chooses the item: the menu closes, the focus goes back, then `onSelect` runs. |
| **Back** / Escape | Closes the menu. |

The focus goes back to what had it before the right click, and no list scrolls for it.

## Mouse and pointer

- A **right click** opens the menu with its corner at the pointer; near an edge it flips or shifts to stay on the stage. A Mac's Ctrl+click is one too, and presses nothing.
- A **right click elsewhere** closes it and opens the one for that place.
- A **click outside** closes it and presses nothing behind it.
- **Hover** marks an item by its background, a **click** chooses it.
- The **wheel** (past a small slop) and a **resize** of the window close it.

It needs [`usePointer`](/base/pointer) running.

## Touch

A long press does not open it: a finger's long press is left to the controls that use it.

## Accessibility

Opening it announces its `label` (`"Page, menu"`), then the focused item (`"Reload"`), as [Menu](/base/menu#accessibility) does.

## Adapters

It needs two opt-in extensions, `overlay` and `rightClick`, which both adapters have (in `@tv-ui/adapter-viestack` under the same names):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([overlay, rightClick]);
```

An app that also runs on TVs adds `rightClick` off a TV only:

```tsx
if (!isTV()) add.push(rightClick);
```

Vector icons in the items need the `image` module too, as [Icon](/components/icon#adapters) does: without it their column stays empty.

Without `overlay` or `rightClick` nothing is drawn and the browser's menu opens.

## Theme tokens

None. The styled [Context Menu](/components/context-menu) reads the theme.
