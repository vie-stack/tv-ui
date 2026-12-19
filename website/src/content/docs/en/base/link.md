---
title: Link
description: An unstyled link that goes to a path inside the app or a URL out of it, with new tabs, its own menu and the link chip as options.
group: Base
order: 46
---

`Link` is a focus stop that leads somewhere: a path inside the app (`/title/42`) or a URL out of it (`https://…`, `mailto:…`). OK, a click or a tap goes there. Inside the app it goes through the router (the `navigate` of a [`LinkProvider`](#linkprovider), which `@tv-ui/app`'s `nav.Frame` sets to `push`), so Back comes back to where you were. A link is announced with ", link".

Three things are opt-in, each its own module, so an app pays only for what it imports:

- **The `links` extension** of the adapter: a middle click or Ctrl/Cmd+click opens a link in a new tab, Shift+click in a new window, OK held opens its menu, and the adapter knows the link under the pointer.
- **The link's own menu** (`menu={linkMenu()}`), drawn by the kit, never the browser's: Open link, Open in new tab, Open in new window, Copy link address, Copy link text, Share…, and items of the app's own.
- **The link chip** (`<LinkStatus />`): the address of the link under the pointer, at the bottom of the stage.

## Import

```tsx
import { Link, LinkProvider } from "@tv-ui/base";
import { linkMenu } from "@tv-ui/base/link/menu";
import { LinkStatus } from "@tv-ui/base/link/status";
```

## Usage

<tv-preview name="base/link/usage"></tv-preview>

```tsx
const style = {
  height: 56,
  padding: [0, 12],
  radius: 8,
  direction: "row",
  align: "center",
  alpha: 1,
  border: noRing(theme),
  $focus: { border: focusRing(theme) },
  $disabled: { alpha: 0.4 },
} as const;

<List autofocus gap={24}>
  <Link href="/base/tag" label="Tag" style={style}>
    <Text>Tag</Text>
  </Link>
  <Link href="/base/menu" label="Menu" style={style}>
    <Text>Menu</Text>
  </Link>
</List>;
```

The link draws only what you give it: here a text with the theme's outer focus ring (`focusRing`), which never scales. The preview's `LinkProvider` shows where a link would go instead of leaving the page.

### LinkProvider

Every `Link` below a `LinkProvider` opens through it:

```tsx
<LinkProvider
  navigate={(href) => nav.push(href)}
  open={(url, how) => tizenOpen(url)}
>
  <App />
</LinkProvider>;
```

- `navigate(href)` takes an `href` of the app's own (a path, or a URL of the page's origin). `@tv-ui/app`'s `nav.Frame` sets it to the router's `push`, so an app on it needs nothing more.
- `open(url, how)` opens a URL out of the app, or in a new tab or window, your own way: a TV platform's browser or app launcher. Return `true` when it did. Otherwise the adapter's `links` extension opens it, and without that the page goes to it in place.
- `base` is the address links are read against (default the page's).

`onPress` runs first on OK or a click; return `true` from it to keep the link from opening (to count the press, or to open it yourself).

### The links extension

```tsx
import { links } from "@tv-ui/adapter-solidtv/links";
// or "@tv-ui/adapter-viestack/links"

createRendererWith([overlay, clipboard, links]);
```

With it, on every focusable with an `href` (a `Link`, or a card given an `href`):

- A middle click opens the link in a new tab, and the browser's scroll mode does not start.
- Ctrl+click (Cmd+click on a Mac) opens it in a new tab, Shift+click in a new window.
- Each calls `window.open` with `noopener` inside the click's own handler, so a popup blocker lets it through. A plain click still presses the link.
- OK held on a link that has a menu (half a second, `LINK_LONG_PRESS`) opens the menu; let go sooner, the link is pressed when OK comes up. Its repeats while held choose nothing.
- The right click reaches the link's menu: the extension applies `rightClick`.
- The adapter's `links` (`HostLinks`: `open`, `windows`, `canShare`, `share`, `hovered`) is there for the menu and the chip.

A TV has no tabs or windows: use `createLinks({ windows: false })`. The modifier clicks then press the link as a plain click does, and the menu offers no new tab or window.

```tsx
import { createLinks } from "@tv-ui/adapter-solidtv/links";

createRendererWith([overlay, createLinks({ windows: !isTV() })]);
```

### Its own menu

<tv-preview name="base/link/menu"></tv-preview>

```tsx
const [saved, setSaved] = createSignal(false);

<Link
  href="/base/menu"
  label="Menu docs"
  style={style}
  menu={linkMenu({
    look: menuLook,
    items: () => [
      {
        label: saved() ? "Remove from My List" : "Add to My List",
        onSelect: () => setSaved((s) => !s),
      },
    ],
  })}
>
  <Text>Menu docs</Text>
</Link>;
```

The menu is a [Menu](/base/menu) in the adapter's overlay. It opens:

- at the pointer on a right click;
- under the link when OK is held (with the `links` extension), on the Menu key or on Shift+F10;
- at the finger when a finger rests on the link.

It takes the remote's focus and gives it back to the link when it closes (Back, Escape, a choice, a press outside). Its items, those the platform can do:

| Item | Shown | Does |
| --- | --- | --- |
| Open link | always | What OK does: `onPress`, then the link opens. |
| Open in new tab | the platform has tabs (`links.windows`) | `open(url, "tab")`. |
| Open in new window | the platform has windows | `open(url, "window")`. |
| Copy link address | the adapter has a clipboard | Copies the absolute URL. |
| Copy link text | a clipboard, and the link has `text` (or `label`) | Copies the text. |
| Share… | a share sheet (`navigator.share`, on a phone) | Shares the URL and the text. |

Then the app's `items`, after a separator.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `(link: LinkMenuContext) => MenuEntry[]` | | Items of the app's own, after the built-in ones. `link` has `href`, `url`, `text`, `open(how)` and `press()`. |
| `commands` | `LinkCommand[]` | all | The built-in items to offer, of those the platform can do. |
| `labels` | `Partial<Record<LinkCommand, string>>` | English | The built-in items' labels, to translate them. |
| `label` | `string` | `"Link"` | The menu's name, announced as it opens. |
| `look` | `MenuLook` | | How the menu looks. |
| `render` | `(props: MenuProps) => Element` | the base `Menu` | Draws the menu your own way. |

### The link chip

<tv-preview name="base/link/status"></tv-preview>

```tsx
<Box width={1920} height={1080}>
  <List autofocus gap={24}>
    <Link href="/base/tag" label="Tag" style={style}>
      <Text>Tag</Text>
    </Link>
  </List>
  <LinkStatus look={{ color: "#262626ff", textColor: "#fafafaff" }} />
</Box>;
```

While the pointer is over a link, `LinkStatus` shows its address in a chip at the bottom left of the stage (`corner="end"`: the right), cut with an ellipsis past `maxWidth` (half the stage). It goes when the pointer leaves the link or a key is pressed. It takes no focus and no press; render it last, above the screens. It needs the adapter's `links` extension; without it, and on a TV, it draws nothing.

### A card that is a link

A focusable given an `href` is a link to the `links` extension: a [Card](/blocks/card) with `href` opens in a new tab on a middle click or Ctrl/Cmd+click, and shows in the link chip. Its `onPress` stays yours (`onPress={() => nav.push(href)}`).

## Props

Every [Focusable](/base/host#focusable) prop except `onPress` and `href`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` | required | Where it leads: a path inside the app, or a URL out of it. |
| `target` | `"_self" \| "_blank"` | `"_self"` | `"_blank"` opens it in a new tab where the platform has tabs (in place on a TV). |
| `onPress` | `() => boolean \| void` | | Called on OK or a click, first. Return `true` to keep the link from opening. |
| `text` | `string` | `label` | The text "Copy link text" copies. |
| `label` | `string` | | What the screen reader says, followed by ", link". |
| `menu` | `LinkMenuFeature` | | Its own menu: `linkMenu()`. Read once. |
| `children` | `Element` | | Its content. |

`LinkStatus` takes `corner` (`"start"` or `"end"`), `inset` (16), `maxWidth` (half the stage) and `look` (`fontFamily`, `fontSize`, `lineHeight`, `textColor`, `color`, `border`, `radius`, `padding`).

## States

| State | When |
| --- | --- |
| `$focus` | It has focus. |
| `$hover` | The pointer is over it. |
| `$disabled` | `disabled` is set: it keeps its place in focus order and opens nothing. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| Arrows | Move focus to the next focus stop. |
| OK (Enter) | Calls `onPress`, then opens the link. With a menu and the `links` extension, on release. |
| OK held | With a menu and the `links` extension: opens the menu under the link. |
| Ctrl+OK, Cmd+OK | Opens it in a new tab, where the platform has tabs. |
| Shift+OK | Opens it in a new window, where the platform has windows. |
| Menu key, Shift+F10 | With a menu: opens it under the link. |

## Mouse and pointer

A click or a tap does what OK does, and hover gives it `$hover` without moving the focus. With the `links` extension, a middle click and Ctrl/Cmd+click open the link in a new tab and Shift+click in a new window; a right click opens its menu at the pointer, and a finger held on it at the finger. The pointer over a link is what the link chip shows.

What the kit's menu cannot do that a browser's link menu does: items other browser add-ons put there, saving the link's target as a file, a private window or another profile, opening a tab in the background (`window.open` brings the new tab forward), dragging the link out of the page, the phone's long-press preview and the `:visited` color.

## Accessibility

A link is read by its `label` followed by ", link": `"Menu docs, link"`. Its menu is announced by its name (`"Link"`) and each item by its label.

## Adapters

`Link` is built from `Focusable` and works under every adapter. The `links` extension has the same API and behavior on `@tv-ui/adapter-solidtv` and `@tv-ui/adapter-viestack` (`@tv-ui/adapter-<name>/links`); the shared feature suite checks both. The menu needs the adapter's `overlay` (and `clipboard` for the copy items).

## Theme tokens

None. The styled [Link](/components/link) reads the theme.
