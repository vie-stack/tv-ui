---
title: Theme
description: The default dark and light TV themes.
group: Component
order: 20
---

`@tv-ui/component` ships two complete themes sized for a 1920×1080 stage viewed from about three metres: `darkTheme` (the default) and `lightTheme`. Every styled component reads them through `useTheme`, which falls back to `darkTheme` when no `ThemeProvider` is mounted, so the components work without any setup.

## Import

```tsx
import {
  ThemeProvider,
  darkTheme,
  lightTheme,
  useTheme,
  type ThemeTokens,
} from "@tv-ui/component";
```

`ThemeProvider` and the token types are the same ones as in [`@tv-ui/base`](/base/theme).

## Usage

<tv-preview name="component/theme/usage"></tv-preview>

```tsx
// No provider: components use darkTheme.
<Button>Play</Button>;

// Light theme for the whole app.
<ThemeProvider theme={lightTheme}>
  <App />
</ThemeProvider>;

// Your brand on top of the default.
const brand: ThemeTokens = {
  ...darkTheme,
  colors: { ...darkTheme.colors, primary: "#e50914ff", ring: "#ffffffff" },
};
<ThemeProvider theme={brand}>
  <App />
</ThemeProvider>;
```

Inside your own components, `useTheme()` returns the provided theme or `darkTheme`:

<tv-preview name="component/theme/panel"></tv-preview>

```tsx
function Panel(props: { children: Element }) {
  const theme = useTheme();
  return (
    <Box
      color={theme.colors.surface}
      radius={theme.radius.lg}
      padding={theme.spacing.lg}
      direction="row"
    >
      {props.children}
    </Box>
  );
}
```

## Exports

| Export | Type | Description |
| --- | --- | --- |
| `darkTheme` | `ThemeTokens` | Light text on a near-black stage. The default. |
| `lightTheme` | `ThemeTokens` | Dark text on white. |
| `desktopDarkTheme` | `ThemeTokens` | Compact 1:1 CSS-pixel density dark theme for desktop editor apps (`sm`/`md`/`lg`: 12/16, 14/20, 18/24; `focus.ringWidth` 2, `borderWidth` 1, `scale` 1). |
| `desktopLightTheme` | `ThemeTokens` | Compact 1:1 CSS-pixel density light theme for desktop editor apps. |
| `useTheme` | `() => ThemeTokens` | The nearest provided theme, else `darkTheme`. |
| `ThemeProvider` | component | Re-exported from base: `theme` and `children` props. |
| `liveTheme` | `<T = ThemeTokens>(current: () => T) => T` | From `@tv-ui/component/theme/live` (opt-in): a theme that follows `current`, for a theme switch in place. Any object of tokens works (an app's own look beside the kit's). |

## Switching the theme while the app runs

A setting that switches between dark and light gives the provider a live theme once, instead of drawing the app again with another theme. `liveTheme` is opt-in (`@tv-ui/component/theme/live`): an app that never switches ships none of it.

```tsx
import { createSignal } from "solid-js";
import { ThemeProvider, darkTheme, lightTheme } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";

const [name, setName] = createSignal<"dark" | "light">("dark");

function App() {
  return (
    <ThemeProvider
      theme={liveTheme(() => (name() === "dark" ? darkTheme : lightTheme))}
    >
      <Screens />
    </ThemeProvider>
  );
}
```

Every component keeps the same theme object, and each token it reads reads the current theme: `setName("light")` recolors every node in place. Nothing is made again, so the focus, every list's scroll, an open dialog and its focus stay where they are, with no blank frame. All colors change in the same frame, also those with a transition of their own. Its parts are live too (`const c = theme.colors` still follows a switch). A token copied out of the theme at setup (`const muted = theme.colors.mutedForeground`) keeps the value it had: read tokens where you draw them, or through a function.

Never switch a theme by drawing the app again (a `<Show keyed>` or a remount around it): that loses the focus, the scroll and every open dialog. The language is switched in place the same way: see [Languages and themes at runtime](/docs/languages).

## Token values

Both themes share everything except colors.

| Token | Value |
| --- | --- |
| `radius` | `sm` 8, `md` 12, `lg` 20, `full` 999. `full` is also the most any round shape the kit draws may take (a drag pill, a slider's track and thumb, a switch, a scroll bar, a toast's bar, a dot, a badge): an app whose theme sets every radius to 0 gets square corners everywhere, with no round default left over (core's `roundRadius`, base's `useRound`). |
| `spacing` | `xs` 8, `sm` 16, `md` 24, `lg` 40, `xl` 64 |
| `typography.fontFamily` | `"Geist"` (Geist 400, the docs site's font; `startSolidTV` and `startVieStack` load it, see [New app](/docs/new-app#fonts); started another way, load it as your adapter requires: with adapter-solidtv, @solidtv/solid's `loadFonts`) |
| `typography.sm` / `md` / `lg` | 24/32, 30/40, 40/52 (font size / line height) |
| `typography.weight` | `title` 600, `heading` 600: a dialog's, a sheet's, an alert dialog's, an empty state's and a page's title (a title page's, a hero's without its logo, a player's), and a rail's, a grid's, a search's results and an alert's title draw semibold. An app draws them so once it loads Geist SemiBold (`weights: [600]` on its start, see [Fonts](/docs/new-app#fonts)); without it they draw regular, as before. Set `weight: {}` for regular titles, or other weights per role. |
| `typography.display` | not set: a hero's or a page's title is `lg` times 1.6. `narrowTheme` sets it on a phone held upright ([New app](/docs/new-app#phones-held-upright)). |
| `spacing.narrow` | not set: a phone held upright keeps `spacing.md` at its sides. `narrowTheme` sets it to 16 CSS pixels in stage pixels ([New app](/docs/new-app#phones-held-upright)). |
| `focus` | `ringWidth` 4, `ring` `"outer"`, `ringOffset` 0, `buttons` `"fill"`, `scale` 1 (no scale on focus) |
| `motion` | `duration` 200 ms, `easing` `"ease-out"`; `reduced` not set. Set `reduced: true` for less motion in every loading indicator ([Progress](/components/progress), [Spinner](/components/spinner), [Skeleton](/components/skeleton), [Shimmer](/components/shimmer)). A [Dialog](/components/dialog#motion) grows from 96% and fades on `duration` and `easing`, both ways, and eases to a new height on them. |
| `motion.sheet` | not set: a [Sheet](/components/sheet#motion) from a side comes in over 300 ms on `[0.05, 0.7, 0.1, 1]` (it slows into place) and leaves over 200 ms on `[0.3, 0, 0.8, 0.15]` (it speeds off its edge), its scrim fading 200 ms `"ease-in-out"` both ways. Set `{ enter, exit, scrim }` (each a `duration` and an `easing`; `scrim` optional, else with the panel) for other ones. The desktop themes set 250 ms `"ease-out"` both ways. |
| `colors.hover` | not set: the hover ring of `focus.hover: hoverOutline` is `colors.foreground` at 40%. Set it for a hover ring of the app's own color; keep it lighter than `colors.ring`, so hover never looks like focus. |
| `focus.hover` | not set: the pointer's hover changes a control's background alone (`hoverFill`: its fill tinted 12%, a clear one a faint foreground, no ring or border) and dims a picture a step. Set `hoverOutline` (imported from `@tv-ui/component`) for the hover ring outside every control and around pictures instead, or a function of your own from the control's base `color` and `border` to its `$hover` look and the base values it goes back to. |
| `focus.pressTint` | not set: while a finger (or a pen) presses a control, its fill is tinted 24% (`PRESS_FILL_TINT`, twice the hover's 12%) toward `colors.foreground` (toward `colors.background` for a light fill), a clear fill becoming a faint foreground, and a picture (a card's artwork, an avatar, a hero thumbnail) darkens under black at that alpha, in a dark and a light theme alike. The mouse and the remote never show it. Set a smaller or larger amount, or `0` to turn the press look off everywhere. |
| `focus.pressAlpha` | not set: a pressed control keeps its alpha. Set it (keep it well above the disabled 0.4) to fade the whole control too while a finger presses it. |
| `colors.pressed` | not set: the press tints toward the foreground or the background, as the hover does. Set it for a press color of the app's own (a dark overlay in a light theme, for one); a focused control keeps its focus fill. |
| `borderWidth` | not set: frames (fields, menus, popovers, dialogs, sheets, outlines) are 2 pixels and a focused field draws the focus ring. The desktop themes set 1: frames are hairlines, and a focused field only turns its border `colors.ring`, so focus and hover never thicken a border or add a second one. |
| `fieldHeight` | not set: a one-line field's frame (Input, Number Input, Select) is its text line with `spacing.xs` above and below. Set, the frame is at least this tall, its text in the middle, so an app gives all its fields one height (the height of the buttons beside them, say). A multi-line Input has the same room above its first line and below its last. |
| `fieldInset` | not set: an Input's text starts `spacing.sm` in from its frame (`spacing.md` for a `lg` one) and ends as far before the other side. Set, it is this far on both sides, for one-line and multi-line Inputs alike. A Number Input's buttons stay where they are. |
| `caret` | not set: a caret blinks 500 ms per phase. Set `caret: { blink: false }` for a steady caret in every [Input](/components/input#caret-blink). `caret.width` (default 3) and `caret.color` (default `colors.ring`) style it; the desktop themes set a 1-pixel caret in `colors.foreground`. |

| Color | `darkTheme` | `lightTheme` |
| --- | --- | --- |
| `background` | `#0a0a0aff` | `#ffffffff` |
| `foreground` | `#fafafaff` | `#0a0a0aff` |
| `surface` | `#171717ff` | `#f5f5f5ff` |
| `surfaceForeground` | `#fafafaff` | `#0a0a0aff` |
| `primary` | `#fafafaff` | `#171717ff` |
| `primaryForeground` | `#171717ff` | `#fafafaff` |
| `secondary` | `#333333ff` | `#d9d9d9ff` |
| `secondaryForeground` | `#fafafaff` | `#171717ff` |
| `muted` | `#262626ff` | `#e5e5e5ff` |
| `mutedForeground` | `#a3a3a3ff` | `#5c5c5cff` |
| `destructive` | `#dc2626ff` | `#dc2626ff` |
| `destructiveForeground` | `#fafafaff` | `#fafafaff` |
| `border` | `#404040ff` | `#d4d4d4ff` |
| `ring` | `#3b82f6ff` | `#2563ebff` |
| `focus` | `#2563ebff` | `#1d4ed8ff` |
| `focusForeground` | `#ffffffff` | `#ffffffff` |
| `overlay` | not set | not set |
| `sheetOverlay` | not set | not set |

`overlay` is the scrim behind a [Dialog](/components/dialog) and an [Alert Dialog](/components/alert-dialog) (and a sheet docked at the bottom), black at 80% when the theme leaves it unset; `sheetOverlay` the lighter one behind a [Sheet](/components/sheet) from a side, so the app beside it still reads: `overlay` when only that is set, else black at 60%. The desktop themes set both to black at 70%.

## Font weights

Text takes a weight through `Text`'s `fontWeight` (400 regular, 500 medium, 600 semibold, 700 bold), and the styled components and blocks take theirs from `typography.weight`. The kit ships Geist's 400, 500 and 600 faces; an app loads the ones it draws (`weights` on its start), and a weight whose face is not loaded draws in the nearest lighter one that is, else regular: never with no text, and never a bold the browser makes up. A text is measured, wrapped and cut in the face it draws in. Each line below is drawn by the library, in the face named before it; the panel is a title in the theme's title weight over its description:

<tv-preview name="component/theme/weights"></tv-preview>

```tsx
const theme = useTheme();
const type = theme.typography;
<Text
  fontFamily={type.fontFamily}
  fontWeight={type.weight?.title}
  fontSize={type.lg.fontSize}
  lineHeight={type.lg.lineHeight}
>
  Sonic the Hedgehog 4
</Text>;
```

## Focus and remote keys

The theme handles no keys. It decides how every styled component looks when focused, and nothing changes size, so nothing around the focused control moves:

- **Pictures** (cards, posters, thumbnails, profile avatars, and a focus mask over a row or grid of them) draw a **ring right on the picture's edge**, with no gap: `focus.ringWidth` wide in `colors.ring`, its inner edge 1 pixel over the picture's, so nothing of the page shows between them, and its corners concentric with the picture's. The carousel, whose viewport clips its slides, draws it on the slide's edge, inside.
- **Other controls** (inputs, sliders, checkboxes, links) draw a **ring outside** their edge: `focus.ringWidth` wide in `colors.ring`, against the edge (`focus.ringOffset` away from it when a theme sets one), its corners following the control's radius. Like an outline, it covers nothing and takes no space. Rows and grids that clip leave room around their items for it.
- **Button-like controls** (Button, Tabs, Pagination, Keyboard keys, Tag, Sidebar items, Switch rows, menu and select options, the blocks' nav items, rows and keys) **change their fill**: `colors.focus` with their text in `colors.focusForeground` (white reads on it at 4.5:1 or more in both themes).

The first row shows the defaults: the tiles' ring outside them, the button's focus fill. The second row is the same under `{ ring: "inner", buttons: "ring" }`:

<tv-preview name="component/theme/focus"></tv-preview>

To draw the ring inside the edge instead, set `focus.ring` to `"inner"`. To give button-like controls the ring instead of the fill, set `focus.buttons` to `"ring"`, or pass `focusStyle="ring"` to one of them (`focusStyle="fill"` does the reverse):

```tsx
const look: ThemeTokens = {
  ...darkTheme,
  focus: { ...darkTheme.focus, ring: "inner", buttons: "ring" },
};
<ThemeProvider theme={look}>
  <Button>Play</Button>
  <Button focusStyle="fill">Trailer</Button>
</ThemeProvider>;
```

A focus look of your own reads the same tokens through `focusRing(theme)` (the ring as a `border`: `{ width, color, offset }`, or `{ width, color }` when inner), `noRing(theme)` (its base value), `focusFill(theme)` and `focusFills(theme, focusStyle)`, all exported from `@tv-ui/component`. `ringReach(theme)` is how far the ring reaches past the edge (4 by default, 0 when inner): leave that much room inside a clipping row. A picture's ring is `imageRing(theme)` (1 pixel over its edge, `IMAGE_RING_OVERLAP`: no gap, whatever `ringOffset` is), with `noImageRing(theme)` its base value and `imageRingReach(theme)` the room to leave for it (`ringWidth`, 0 when inner).

`focus.scale` is 1 in both themes, so focused controls do not grow. To make them grow (buttons, tags, tabs, keys, cards, profile tiles and every other styled control), set it above 1 in your theme. A grown tile covers part of its neighbours and the text above it, so leave room around tiles in rows and grids:

```tsx
const grow: ThemeTokens = {
  ...darkTheme,
  focus: { ...darkTheme.focus, scale: 1.08 },
};
<ThemeProvider theme={grow}>
  <App />
</ThemeProvider>;
```

## Adapters

The themes are plain data and work on every adapter. Colors are `#rrggbbaa` strings and `motion.easing` is a named curve; each adapter converts them for its renderer.

## Accessibility

Nothing is announced. Primary and foreground colors are near-white on near-black (and the reverse) for contrast at a distance; keep that when you override them.

The fills step away from `background` in one order, a step each: `surface`, then `muted`, then `secondary`. No two share a color, so a fill always shows on the one under it (a `muted` track on a `surface` panel, a badge on a `secondary` tab track). `foreground` and `mutedForeground` read at 4.5:1 or more on all four, and each `*Foreground` on its own fill. When a theme sets no `success`, `warning` or `info`, the tones fall back to `#15803dff`, `#f59e0bff` and `#2563ebff`, with text that also reads at 4.5:1 or more. Keep both rules when you write a theme of your own.
