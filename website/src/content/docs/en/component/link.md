---
title: Link
description: A link in the theme's look, with new tabs, its own menu and the link chip as options.
group: Component
order: 66
---

`Link` is a text that leads somewhere: a path inside the app or a URL out of it. OK, a click or a tap goes there, inside the app through the router (`@tv-ui/app`'s `nav.Frame` sets it up). It draws its text over a line in `colors.foreground`, in a box as wide as its text, so the text lines up with the text around it; its hover fill and its focus ring reach outward past the text. It is built on the base [Link](/base/link), which describes the `links` extension (new tabs and windows from the pointer, OK held), the menu and the chip in full.

## Import

```tsx
import { Link, linkBleed, linkReach } from "@tv-ui/component";
import { linkMenu } from "@tv-ui/component/link/menu";
import { LinkStatus } from "@tv-ui/component/link/status";
```

## Usage

<tv-preview name="component/link/usage"></tv-preview>

```tsx
<List autofocus gap={32}>
  <Link href="/components/tag">Tag</Link>
  <Link href="/components/menu">Menu</Link>
  <Link href="/components/list">List</Link>
</List>;
```

The text is what is announced (followed by ", link") and what "Copy link text" copies, unless `label` or `text` says otherwise.

### Sizes and the line

<tv-preview name="component/link/sizes"></tv-preview>

```tsx
<List autofocus gap={32} align="center">
  <Link href="/components/link" size="sm">
    Small
  </Link>
  <Link href="/components/link">Medium</Link>
  <Link href="/components/link" size="lg">
    Large
  </Link>
  <Link href="/components/link" underline={false}>
    No line
  </Link>
</List>;
```

### In a paragraph

<tv-preview name="component/link/text"></tv-preview>

```tsx
<Box direction="column" gap={theme.spacing.sm} align="start">
  <Text fontSize={theme.typography.sm.fontSize}>
    The text above starts on the same edge as the link below.
  </Text>
  <Link size="sm" href="/components/link">
    Read about links
  </Link>
</Box>;
```

The link has no padding: its box is its text's, so its first letter is where the first letter of the line above is, and a link in a row of text keeps the row's rhythm. Its hover fill (and a finger's press) is a box `linkBleed(theme)` (`spacing.xs`) wider on each side, behind the text, and the focus ring is drawn outside that box, `focus.ringOffset` away. Both reach past the text and move nothing.

A parent that clips (a scroll box, a card) cuts what reaches past its edge. When a link starts at a clipping parent's edge, put it `linkReach(theme)` in (the bleed, the ring's offset and its width), or give the parent that much room, so its ring shows whole. Links side by side in a row take a gap of at least `2 * linkBleed(theme)`, so their fills do not touch.

### Its own menu

<tv-preview name="component/link/menu"></tv-preview>

```tsx
const [saved, setSaved] = createSignal(false);

<Link
  href="/components/menu"
  menu={linkMenu({
    items: () => [
      {
        label: saved() ? "Remove from My List" : "Add to My List",
        onSelect: () => setSaved((s) => !s),
      },
    ],
  })}
>
  Menu docs
</Link>;
```

The styled `linkMenu` draws the styled [Menu](/components/menu): the theme's surface and border, the focused item in the focus fill. A right click opens it at the pointer; OK held (with the adapter's `links` extension), the Menu key or Shift+F10 under the link; a finger held at the finger. It offers Open link, then Open in new tab and Open in new window where the platform has them (not on a TV), Copy link address and Copy link text with a clipboard, Share… with a share sheet, then the app's items. Its options are the base [`linkMenu`'s](/base/link#its-own-menu).

### The link chip

<tv-preview name="component/link/status"></tv-preview>

```tsx
<Box width={1920} height={1080}>
  <List autofocus gap={32}>
    <Link href="/components/tag">Tag</Link>
    <Link href="/components/menu">Menu</Link>
  </List>
  <LinkStatus />
</Box>;
```

While the pointer is over a link, the chip shows its address at the bottom of the stage, on the theme's surface with its border, in the `sm` type size. It needs the adapter's `links` extension and draws nothing on a TV. Render it last.

## Props

Every [base Link](/base/link#props) prop except `children`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | required | The text. Also announced and copied, unless `label` or `text` is set. |
| `href` | `string` | required | Where it leads: a path inside the app, or a URL out of it. |
| `target` | `"_self" \| "_blank"` | `"_self"` | `"_blank"` opens it in a new tab where the platform has tabs. |
| `onPress` | `() => boolean \| void` | | Called first on OK or a click. Return `true` to keep it from opening. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | From the theme's type scale. |
| `underline` | `boolean` | `true` | Draws the line under the text. |
| `menu` | `LinkMenuFeature` | | Its own menu: `linkMenu()`. Read once. |
| `disabled` | `boolean` | `false` | 40% opacity, skipped by navigation and the pointer. |
| `label` | `string` | the text | What is announced, followed by ", link". |

## Helpers

| Name | Returns |
| --- | --- |
| `linkBleed(theme)` | How far the hover fill reaches past the text on each side: `spacing.xs`. |
| `linkReach(theme)` | How far the focus ring reaches past the text on each side: the bleed, `focus.ringOffset` and `focus.ringWidth`. The room a clipping parent leaves. |

## States

| State | Look |
| --- | --- |
| idle | The text and its line in `colors.foreground`, no fill. The link's box is its text's. |
| `$focus` | The `focus.ringWidth` ring in `colors.ring`, `focus.ringOffset` outside the box behind the text (`linkBleed` wider than the text on each side), its corners `radius.sm`. No scale: nothing around it moves. |
| `$hover` | The shared hover look on the box behind the text: no fill, so a faint `colors.foreground` tint reaching `linkBleed` past the text on each side, never a ring (with `focus.hover: hoverOutline`, the hover ring around that box). |
| `$disabled` | 40% opacity. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **OK** / Enter | `onPress`, then the link opens. |
| **OK** held | With a menu and the `links` extension: the menu. |
| **Ctrl** / **Cmd** + OK | A new tab, where the platform has tabs. |
| **Shift** + OK | A new window, where the platform has windows. |
| **Menu**, **Shift** + F10 | With a menu: the menu. |

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks the link and a click or a tap does what OK does. With the adapter's `links` extension, a middle click and Ctrl/Cmd+click open it in a new tab, Shift+click in a new window, a right click opens its menu, and the link chip shows its address. A disabled link ignores all of them.

## Accessibility

It is announced by its text (or `label`) followed by ", link": `"Help center, link"`.

## Adapters

Works on every adapter. The `links` extension is `@tv-ui/adapter-solidtv/links` and `@tv-ui/adapter-viestack/links`, with the same behavior; the menu needs the adapter's `overlay`, and `clipboard` for its copy items.

## Theme tokens

`colors.foreground`, `ring`, `mutedForeground`; for the menu and the chip `colors.surface`, `surfaceForeground`, `border`, `focus`, `focusForeground`; `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`; `radius.sm`, `md`; `focus.ringWidth`, `focus.ringOffset`, `focus.scale`.
