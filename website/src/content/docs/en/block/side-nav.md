---
title: SideNav
description: A vertical menu that widens when the focus enters it.
group: Block
order: 46
---

`SideNav` is the menu along the left edge of a screen. While the content has focus it shows icons only; when the focus enters it (Left from the content) it widens to show the labels, and narrows again when the focus leaves.

## Import

```tsx
import { SideNav } from "@tv-ui/block/side-nav";
```

## Usage

<tv-preview name="block/side-nav/usage"></tv-preview>

```tsx
<List autofocus selected={1}>
  <SideNav
    items={[
      { id: "home", label: "Home" },
      { id: "search", label: "Search" },
      { id: "settings", label: "Settings" },
    ]}
    active={section()}
    onActivate={setSection}
  />
  <Screen />
</List>;
```

The menu and the content sit in a horizontal `List`: Left from the content's first column opens the menu, Right goes back. `selected={1}` starts on the content. [NavLayout](/blocks/nav-layout) puts a screen's page beside it, or a [TopNav](/blocks/top-nav) above it, from one `position` prop.

## Props

`SideNav` takes the [List](/components/list) props except `children`, `orientation`, `selected` and `width`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly NavItem[]` | required | `{ id, label, icon?, disabled?, href? }` per item. `href`, its page's address, is for the app's [Context Menu](/components/context-menu) and the `links` extension. |
| `active` | `string` | | The current section: a bar beside it, and the item that takes focus first. |
| `onActivate` | `(id: string) => void` | | Enter on an item. |
| `activateOnFocus` | `boolean` | `false` | Switches section as soon as an item takes focus. |
| `collapsedWidth` | `number` | `112` (`SIDE_NAV_WIDTH`) | Width while the focus is outside. |
| `expandedWidth` | `number` | `360` | Width while an item has focus. |
| `expanded` | `boolean` | `false` | Keeps the labels shown when the focus is outside. |
| `header` | `Element` | | Drawn above the items: a wordmark. |
| `end` | `Element` | | Focusables after the items, apart from them (a settings button): Up and Down reach them, and the menu stays open while one has focus. |
| `height` | `number` | the stage's height | `useViewport()`: 1080 on a TV. |

An item's `icon` is a short glyph of one or two characters, or a `NavIcon`, a component that draws a vector icon in the color and size the menu gives it (`icon: (p) => <Icon icon={search} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />`): 1.25 times the label's font size, its stroke as thick as the label's letters. A vector icon draws on every device whatever fonts it has: a TV may have no font with a symbol such as ⌕ and show a missing-glyph box. Without one the menu shows the label's first letter.

## States

| State | Look |
| --- | --- |
| Collapsed | `collapsedWidth`, icons only. |
| Open (an item has focus, or `expanded`) | `expandedWidth`, icons and labels; the width animates with `motion`. |
| Current (`active`) | A bar before the icon and text in `colors.foreground`. |
| `$focus` | `colors.surface` fill and a ring in `colors.ring`. |
| `$disabled` | 40% opacity; skipped by navigation. |

## Focus and remote keys

- **Up / Down** move between items.
- **Enter** calls `onActivate`.
- **Right** leaves the menu for the content when both sit in a horizontal `List`.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering an item shows its hover look; a click focuses it, which opens the nav, and calls `onSelect`. The nav closes when the focus leaves it.

## Accessibility

Each item announces its label, and the current one adds "current". The labels are announced also while the menu is collapsed.

## Theme tokens

`colors.surface`, `foreground`, `mutedForeground`, `ring`; `typography.md`; `spacing.xs`, `sm`, `md`, `lg`, `xl`; `radius.md`, `radius.full`; `focus.ringWidth`; `motion.duration`, `motion.easing`.
