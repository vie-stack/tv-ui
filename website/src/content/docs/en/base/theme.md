---
title: Theme
description: Semantic theme tokens and the context that provides them.
group: Base
order: 10
---

The base theme module defines **what a theme is**, not what it looks like. It gives you the `ThemeTokens` type, a `ThemeProvider` to put a theme in context and `useTheme` to read it. Base components ship no default theme: bring your own, or use the ready-made themes in [`@tv-ui/component`](/components/theme).

## Import

```tsx
import { ThemeProvider, useTheme, type ThemeTokens } from "@tv-ui/base";
// The token types and helpers, without Solid, for adapters and tools:
import { type Easing, easingToCss, colorToNumber } from "@tv-ui/core";
```

## Usage

<tv-preview name="base/theme/usage"></tv-preview>

```tsx
const myTheme: ThemeTokens = {
  colors: {
    background: "#000000ff",
    foreground: "#ffffffff",
    surface: "#111111ff",
    surfaceForeground: "#ffffffff",
    primary: "#e50914ff",
    primaryForeground: "#ffffffff",
    secondary: "#222222ff",
    secondaryForeground: "#ffffffff",
    muted: "#222222ff",
    mutedForeground: "#999999ff",
    destructive: "#dc2626ff",
    destructiveForeground: "#ffffffff",
    border: "#333333ff",
    ring: "#ffffffff",
  },
  radius: { sm: 6, md: 10, lg: 16, full: 999 },
  spacing: { xs: 8, sm: 16, md: 24, lg: 40, xl: 64 },
  typography: {
    fontFamily: "Geist",
    sm: { fontSize: 24, lineHeight: 32 },
    md: { fontSize: 30, lineHeight: 40 },
    lg: { fontSize: 40, lineHeight: 52 },
  },
  focus: { ringWidth: 4, scale: 1 },
  motion: { duration: 200, easing: "ease-out" },
};

function App() {
  return (
    <ThemeProvider theme={myTheme}>
      <HomePage />
    </ThemeProvider>
  );
}

function Tile() {
  const theme = useTheme();
  return (
    <Box
      width={300}
      height={170}
      color={theme.colors.surface}
      radius={theme.radius.lg}
    />
  );
}
```

## API

### `ThemeProvider`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `theme` | `ThemeTokens` | required | The tokens every component below reads. |
| `children` | `Element` | | The subtree that receives the theme. |

### `useTheme(fallback?)`

Returns the nearest provided `ThemeTokens`. When no provider is above the caller it returns `fallback`, and when there is no fallback either it throws `useTheme: no ThemeProvider above this component and no fallback theme given`.

| Argument | Type | Description |
| --- | --- | --- |
| `fallback` | `ThemeTokens` (optional) | Returned when no `ThemeProvider` is mounted above. |

### `ThemeTokens`

Tokens are semantic: components ask for a meaning such as `primary` or `surface`, never a per-component field.

| Group | Keys | Notes |
| --- | --- | --- |
| `colors` | `background`, `foreground`, `surface`, `surfaceForeground`, `primary`, `primaryForeground`, `secondary`, `secondaryForeground`, `muted`, `mutedForeground`, `destructive`, `destructiveForeground`, `border`, `ring`, `info`?, `infoForeground`?, `success`?, `successForeground`?, `warning`?, `warningForeground`?, `focus`?, `focusForeground`? | Each is a `Color`: an 8-digit `#rrggbbaa` string. The adapter converts it to what its renderer takes. `ring` is the focus ring. `info`, `success` and `warning` are optional, for status colors, each with an optional `…Foreground` for text and icons on it (the styled Alert, Badge, Tag and Icon fall back to their own). `focus` and `focusForeground` are the fill of a focused button-like control and its text (default `ring` and white). |
| `radius` | `sm`, `md`, `lg`, `full` | Corner radii in pixels. |
| `spacing` | `xs`, `sm`, `md`, `lg`, `xl` | Gaps and padding in pixels. |
| `typography` | `fontFamily`, `sm`, `md`, `lg`, `display`?, `weight`? | Each size is a `TextStyleToken`: `{ fontSize, lineHeight }`. `weight` gives the `FontWeight` (400, 500, 600 or 700) of a `title` (a dialog's, a sheet's, a page's) and a `heading` (a rail's, a grid's), each optional: regular without it. The styled themes set both to 600. |
| `focus` | `ringWidth`, `ring`?, `ringOffset`?, `buttons`?, `scale` | Ring width in pixels. `ring`: `"outer"` (default) draws the ring outside the control, against its edge (`ringOffset` pixels away, default 0), like an outline; `"inner"` draws it inside. `buttons`: `"fill"` (default) makes button-like controls show focus with the `focus` fill, `"ring"` with the ring. `scale`: 1 for none (the kit's themes), above 1 to make focused controls grow. |
| `motion` | `duration`, `easing`, `reduced` (optional) | Default transition: milliseconds and an [`Easing`](#easing). `reduced: true` asks every loading indicator for less motion (see [Host components](/base/host#motion)). |
| `caret` (optional) | `blink` | The caret of every styled [Input](/components/input#caret-blink): milliseconds per blink phase, or `false` for a steady caret. Default 500. A field's own `caretBlink` wins. |

### Easing

`Easing` is a named curve, `"linear"`, `"ease"`, `"ease-in"`, `"ease-out"` or `"ease-in-out"`, or the control points of a cubic Bézier, `[x1, y1, x2, y2]` as in CSS `cubic-bezier()`. Every adapter supports all of them: `@tv-ui/adapter-solidtv` passes the CSS form (`easingToCss`), and a renderer that tweens in JavaScript uses `easingToFunction`. Both are in `@tv-ui/core`.

```ts
const motion = { duration: 250, easing: [0.2, 0, 0, 1] } as const;
```

The token types, `Color` helpers (`isColor`, `colorToNumber`, `numberToColor`, `colorToRgba`) and easing helpers live in `@tv-ui/core`, which has no dependencies; `@tv-ui/base` re-exports the types.

## Focus and remote keys

The theme takes no focus and handles no keys. The focus ring is outer by default: a base component given `focusRing(theme)` from `@tv-ui/core` as its `$focus` border gets `{ width, color, offset }`, and every adapter draws a border with an `offset` outside the box, without moving anything (see [Host components](/base/host)). Under a theme, a `Focusable`'s default hover changes its background alone; the opt-in outline hover (`focus.hover: hoverOutline`) sits where the focus ring does.

## Adapters

The theme is plain data and works on every adapter.

## Accessibility

Nothing is announced. Keep `foreground` on `background` (and each `*Foreground` on its pair) at a readable contrast for a TV viewed from across the room.
