---
title: NavLayout
description: A screen's frame with its menu at the top or on the left.
group: Block
order: 46.5
---

`NavLayout` is the frame of a screen with a menu: the page's rows with a [TopNav](/blocks/top-nav) above them, or a [SideNav](/blocks/side-nav) beside them. One prop, `position`, moves the menu, so an app can let its users choose (a setting kept in the browser's storage) and every screen follows.

## Import

```tsx
import { NavLayout, navPageWidth } from "@tv-ui/block/nav-layout";
```

## Usage

<tv-preview name="block/nav-layout/usage"></tv-preview>

```tsx
<NavLayout
  position={position()}
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
    { id: "search", label: "Search" },
  ]}
  active="home"
  onActivate={showSection}
  start={<Wordmark />}
  end={<Button label="Settings">Settings</Button>}
>
  <HeroBanner autofocus {...hero} />
  <ContentRail title="Popular" items={popular} x={64} />
</NavLayout>;
```

At the top, the bar stays fixed over the page while it scrolls (`fixed`, the default; `fixed={false}` makes it the page's first row, which scrolls away with it). On the left, the menu stays and the page scrolls in its own column, `navPageWidth("left", stage.width)` wide (the stage's width less the collapsed menu, 112). Give the page's rows that width:

```tsx
const width = navPageWidth(position(), stage.width);
<HeroBanner width={width} {...hero} />;
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `"top" \| "left"` | `"top"` | Where the menu sits. |
| `items` | `readonly NavItem[]` | required | `{ id, label, icon?, disabled?, href? }` per item. A `NavIcon` `icon` (`(p) => <Icon icon={search} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />`) draws a vector icon before the label at the top and in the glyph's place on the left, on every device whatever its fonts. `href`, its page's address, is for the app's [Context Menu](/components/context-menu) and the `links` extension. |
| `active` | `string` | | The current section. |
| `onActivate` | `(id: string) => void` | | Enter on an item. |
| `start` | `Element` | | A wordmark: before the tabs at the top, above the items on the left. |
| `end` | `Element` | | Focusables after the items (a settings button): at the end of the bar, or apart under the items. |
| `navRef` | `(node: HostNode) => void` | | The menu's list, to tell whether the focus is in the menu. |
| `gap` | `number` | `spacing.md` | Space between the page's rows. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | The page's scroll bar, for the pointer. |
| `scrollBarFull` | `boolean` | `false` | With the fixed bar: the page's scroll bar is drawn over the bar, from the stage's top edge. See [Fixed bar](#fixed-bar). |
| `scrollMargin` | `number \| { start?: number; end?: number }` | | The room the page keeps above (`start`) and below (`end`) the focused row as the remote scrolls it: a peek of the next row, room for a rail's title. Needs the adapter's `scrollMargin` extension. See [Scroll margins](/base/list#scroll-margins). |
| `rail` | `NavRailFeature` | | On the left, a rail that opens over the page: `navRail()`. See [Rail over the page](#rail-over-the-page). |
| `fixed` | `boolean` | `true` | At the top: the bar stays at the top of the screen while the page scrolls under it. `false`: it is the page's first row and scrolls away. See [Fixed bar](#fixed-bar). |
| `backdrop` | `(props: NavBarBackdropProps) => Element` | | The fixed bar's fill once the page has left its top: `Backdrop` for a frosted bar. Default a `colors.background` fill. |
| `endAt` | `"tabs" \| "edge"` | `"tabs"` | At the top, where `end` sits: right after the tabs, or against the bar's right edge. |
| `onStartPress` | `() => void` | | A click or a tap on `start` at the top (a logo that leads home), and on the drawer's `header`, which also closes the drawer. The remote never stops on it; the mouse shows the hand over it and the picture's hover look (it fades a step, or with `hoverOutline` takes the thin ring). Read once. |
| `startLabel` | `string` | `"Home"` | What a screen reader says for `start` when `onStartPress` is set. |
| `drawer` | `NavDrawerFeature` | | At the top on a narrow stage (a phone held upright): `navDrawer()`, the items in a drawer from the left behind a menu button. See [Drawer on a phone](#drawer-on-a-phone). |
| `children` | `Element` | | The page's rows. |
| `first` | `(bar: Element \| undefined) => Element` | | The page's first row, handed the bar to draw over itself: a [HeroBanner](/blocks/hero)'s `header`, so its picture runs up under the menu. On the left the menu is not in the page, and it is handed `undefined`. |

`navPageWidth(position, width)` returns the page's width beside a menu at `position` on a stage `width` wide.

## Rail over the page

`rail={navRail()}` (from `@tv-ui/block/nav-layout/rail`, opt-in: a layout without it carries none of its code) draws the menu on the left as a rail that opens over the page instead of pushing it aside.

<tv-preview name="block/nav-layout/railUsage"></tv-preview>

```tsx
import { NavRailButton, navRail } from "@tv-ui/block/nav-layout/rail";

const rail = navRail({
  expandLabel: "Expand menu",
  collapseLabel: "Collapse menu",
});

<NavLayout
  position="left"
  rail={rail}
  items={[
    { id: "home", label: "Home", icon: HomeIcon },
    { id: "search", label: "Search", icon: SearchIcon },
  ]}
  active="home"
  onActivate={showSection}
  start={<LogoMark />}
  end={
    <NavRailButton
      icon={SettingsIcon}
      label="Settings"
      onPress={openSettings}
    />
  }
>
  <ContentRail autofocus title="Popular" items={popular} x={64} />
</NavLayout>;
```

- **Collapsed** (the default): a column `SIDE_NAV_WIDTH` (112) wide in `colors.surface` with the items' icons (give every item an `icon`; without one its label's first letter shows), `start` (a logo mark) centered above them, the block of both centered top to bottom, and a toggle (a chevron) at the bottom. The page sits beside it, `navPageWidth("left", width)` wide, as without a rail.
- **Open**: the rail grows to `openWidth` (360), or wider when a row's label needs it (every `NavRailButton` in it: the items, the `end`'s, the toggle with either label, so the longest label keeps as much room after it as before its icon, in any language), over the page, which does not move, and shows each item's label beside its icon; on a short stage the logo, items and `end` never lie over the toggle: the room above and below narrows from `spacing.xl` to `spacing.sm`, and shorter still the logo stays at the top, `end` and the toggle at the bottom, and only the items scroll between them in a box that clips them (collapsed or open): the keys keep the focused item in view, the wheel, a drag and a finger's swipe with its glide scroll them, and the app's scroll bar (its `ScrollBarProvider`'s, none on a TV) is drawn in the rail's side padding, never over a row; Up from `end` comes back to the last item; a scrim (`colors.overlay`) dims the page. Its width, the labels and the scrim follow `motion` (at once under reduced motion).
- It is open while the focus is in it. Left from the page's first column, or a click or a tap on the toggle, opens it on the current section's item. Right, Back (Escape), OK on the toggle, or a click or a tap on the scrim give the focus back to the page where it was, and close it; the press on the scrim presses nothing behind it. The focus goes back where it shows, as a closing [dialog](/components/dialog) gives it to its opener: no list moves, so a page the wheel, a drag or a finger scrolled while the rail was closed stays where it was (the focused row may be out of view; the next key lands on the row in view, with `nearestVisible`). Choosing an item closes it: the current section gives the focus back to the page, another leaves it for the screen that section shows (its own `autofocus`).
- The items are button-like rows: the current one in `colors.secondary`, the focused one in the theme's focus fill (no ring, no scale), the hover tint and the press tint under a finger. `NavRailButton` draws a row of the same look for `end` (a settings button); it follows the rail it is in.
- Needs the adapter's `focusScope` extension (`@tv-ui/app`'s starts turn it on): the page and the rail are each a `FocusScope`, which hear the keys their content does not take.
- **Frosted**: `navRail({ backdrop: Backdrop })`, with [Backdrop](/components/backdrop) from `@tv-ui/component/backdrop` and the adapter's `backdrop` extension, draws the rail as a blur of the page behind it with the theme's tint (`backdrop.tint`, else `surface` at 65%) instead of a solid `surface`; while the blur is drawn, the scrim keeps `backdrop.scrim` (half) of its strength. Where the GPU cannot blur, or is too slow, the rail is solid and the scrim full, as without it. Leave it out on a TV. A rail without it carries none of the Backdrop's code.

<tv-preview name="block/nav-layout/railFrosted"></tv-preview>

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `openWidth` | `number` | `360` | The rail's least width while open: it opens wider for a label that needs it. |
| `expandLabel` | `string` | `"Expand menu"` | The toggle's label while collapsed (shown when open, spoken). A getter follows a language switch. |
| `collapseLabel` | `string` | `"Collapse menu"` | The toggle's label while open, and the scrim's. |
| `backdrop` | `(props) => Element` | | `Backdrop`: a frosted rail (above). |
| `backToMenu` | `boolean` | `false` | Back (Escape, Backspace, a remote's Back) that the page leaves opens the rail on the current section's item, as Left from the first column does; Back again from there goes on to the app's Back (the screen before, or the exit question), so it never turns back and forth. A rail opened another way closes on Back. |

## Fixed bar

At the top the bar is fixed by default: it is drawn over the page, which starts with a box as tall as the bar (handed to `first` in the bar's place, so a [HeroBanner](/blocks/hero)'s picture still runs up under it), and the rows scroll under it.

<tv-preview name="block/nav-layout/fixedBar"></tv-preview>

```tsx
import { NavIconButton } from "@tv-ui/block/top-nav";

<NavLayout
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
  ]}
  active="home"
  onActivate={showSection}
  start={<Wordmark />}
  endAt="edge"
  end={[
    <NavIconButton icon={search} label="Search" onPress={openSearch} />,
    <NavIconButton icon={settings} label="Settings" onPress={openSettings} />,
  ]}
>
  <ContentRail autofocus title="Popular" items={popular} x={64} />
</NavLayout>;
```

- Up from the page's first row goes to the bar, on the current tab; Down goes back where the focus was in the page. Needs the adapter's `focusScope` extension (`@tv-ui/app`'s starts turn it on): the page and the bar are each a `FocusScope`.
- While the page is at its top the bar is clear. Once it has scrolled (the adapter's `onScroll` and `listState`, which the `reveal` extension adds) the bar takes a fill, `colors.background`, over the theme's `motion`, so the rows that pass under it do not show through its labels. Without those hooks the fill always shows.
- `backdrop={Backdrop}` (from `@tv-ui/component/backdrop`, with the adapter's `backdrop` extension) makes that fill a blur of the page behind the bar with the theme's tint; where the GPU cannot blur it is `surface`. Leave it out on a TV.
- The bar's height is added to the start of `scrollMargin` (with the adapter's `scrollMargin` extension), so the focused row rests clear of the bar.
- `endAt="edge"` puts `end` against the bar's right edge (less the side inset) in a list of its own: icon buttons apart from the tabs. Right from the last tab goes on to them. When no tab is current (the section the end's first button opens, a search), Up from the page lands on the end's first button, and Left from it on the last tab.
- The page's scroll bar runs the stage's whole height, and the fixed bar is drawn over its top. `scrollBarFull` draws the scroll bar over the bar instead, so its track starts at the stage's top edge beside the bar's icons, as a web page's scroll bar beside its fixed header; its thumb maps the whole page either way, and the mouse drags it from the top. Give it on a desktop (`scrollBarFull={isDesktop()}`, from `@tv-ui/app`); a phone's bar, shown only while the page scrolls, can stay under the bar, and a TV has none.
- `fixed={false}` gives the bar of before: the page's first row, scrolled away with it.

## Drawer on a phone

`drawer={navDrawer()}` (from `@tv-ui/block/nav-layout/drawer`, opt-in: a layout without it carries none of its code) changes the bar on a narrow stage, a phone held upright (`isNarrow` from `@tv-ui/core`): the tabs go into a drawer, and the bar shows `start` on the left and, at its right edge, `end` then a menu button, the last one at the edge. On a wider stage and on a TV the bar keeps its tabs.

<tv-preview name="block/nav-layout/drawerUsage"></tv-preview>

```tsx
import { navDrawer } from "@tv-ui/block/nav-layout/drawer";
import { NavIconButton } from "@tv-ui/block/top-nav";

const drawer = navDrawer({
  menuLabel: "Menu",
  closeLabel: "Close menu",
});

<NavLayout
  drawer={drawer}
  items={sections}
  active={section()}
  onActivate={showSection}
  start={<Wordmark />}
  end={[
    <NavIconButton icon={search} label="Search" onPress={openSearch} />,
    <NavIconButton icon={settings} label="Settings" onPress={openSettings} />,
  ]}
>
  …
</NavLayout>;
```

- The menu button opens the drawer: the styled [Sheet](/components/sheet) from the left (`side="left"`, the theme's `motion.sheet`, its scrim), with the items as rows (an item's `icon` before its label), the current one in `colors.secondary`, the focus on it, the focused one in the theme's focus fill (no ring, no scale).
- A tap or OK on an item calls `onActivate` and closes the drawer. A tap on the scrim, Back and Escape close it and give the focus back to the menu button; the tap on the scrim presses nothing behind it.
- A finger or the mouse dragging left, from anywhere on the drawer or the scrim, pulls the drawer with it and fades the scrim. Let go past a third of its width, or flung left, it closes on its usual motion; otherwise it eases back open. A mostly vertical drag is left to the lists, so the items still scroll. The pull is the base Sheet's [`pull`](/base/sheet#props).
- With NavLayout's `onStartPress`, a tap on `start` in the bar and on the drawer's `header` presses it (the header also closes the drawer).
- Up and Down move along the items; the arrows stay in the drawer while it is open.
- On a screen too short for all the items, the `header` stays at the top and the items scroll under it: the drawer opens with the current one in view, the keys keep the focused one in view, and a finger's swipe up or down scrolls them; with the app's default scroll bar, the wheel too.
- `menuButton` draws the button the way the app draws its others (it is handed `label`, `onPress`, `ref`); without it a [`NavIconButton`](/blocks/top-nav#icon-buttons) with the kit's `menu` icon, like the end's.
- On a phone the bar's icon buttons are 32 CSS pixels square (2 times the menu text, `navButtonSide`), centered in the bar, which keeps its height, with 8 CSS pixels between them (`navButtonGap`).
- An item's `icon` in the drawer is 1.25 times its label's font size, its stroke as thick as the label's letters (`navIconSize`, `navIconStroke`): it follows the phone's larger text and the app's font.
- `backdrop: Backdrop` draws the drawer as a blur of the page behind it; where the GPU cannot, it is `surface`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `menuLabel` | `string` | `"Menu"` | The menu button's label. A getter follows a language switch. |
| `closeLabel` | `string` | `"Close menu"` | The label of the scrim's place, which a tap closes. |
| `width` | `number` | 80% of the stage, at most 640 | The drawer's width. |
| `header` | `() => Element` | | Drawn above the items: a wordmark. |
| `menuButton` | `(props: NavMenuButtonProps) => Element` | a `NavIconButton` with the `menu` icon | The menu button. |
| `backdrop` | `(props) => Element` | | `Backdrop`: a frosted drawer. |

## Focus and remote keys

- **Top**: Up from the first row goes to the bar, Down from the bar comes back (to where the focus was, with the fixed bar); Left and Right move along the tabs and on to `end`. On a phone with `drawer`, Left and Right move along `end` and the menu button.
- **Left**: Left from the content's first column opens the menu (it widens to show the labels and pushes the page aside), Right goes back to the content; Up and Down move along the items and on to `end`, which keeps the menu open.
- **Left, with `rail`**: Left from the content's first column opens the rail over the page on the current item; Up and Down move along the items, on to `end` and to the toggle; Right, Back or the toggle close it and give the focus back to the page.
- The page scrolls with the focus and ends with the screen's side inset (`sideInset` from `@tv-ui/core`: `spacing.xl` at 1920 wide, `lg` on a tablet, `spacing.narrow`, 16 CSS px, on a phone) below its last row. With `scrollMargin` the focused row stops that far from the screen's top and bottom: `scrollMargin={{ start: 96, end: 160 }}` keeps the row above's last line and a peek of the row below in view.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, the menu's items and the page's rows take hover and clicks as they do alone; the wheel and the app's default scroll bar scroll the page. Over the fixed bar a click or a tap presses the bar's control, never the row under it. With `drawer`, a tap on the menu button opens the drawer, a tap on an item chooses it, and a tap on the scrim closes it; a drag to the left pulls it and, past a third of its width or flung, closes it. With `onStartPress`, a click or a tap on `start` (and on the drawer's `header`) presses it, with the hand cursor over it. With `rail`, the toggle opens and closes the rail, the scrim over the page closes it (and presses nothing behind), and its rows show the hover tint, the press tint under a finger and the pointer cursor.

## Accessibility

The menu's items announce their label, and the current one adds "current", in both positions.

## Theme tokens

Those of [TopNav](/blocks/top-nav) and [SideNav](/blocks/side-nav), plus `spacing.md` and `spacing.xl`; the fixed bar's fill is `colors.background`, the drawer's `colors.surface` and its scrim the [Sheet](/components/sheet)'s.
