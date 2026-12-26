---
title: Icon
description: Vector icons in the theme's colors, at sizes that read from across a room.
group: Component
order: 61
---

`Icon` draws a single-color vector icon at a TV size (`sm` 24, `md` 32, `lg` 48 pixels) in the theme's foreground color, or in a tone's color. It draws any of the [icon set](#the-icon-set), an icon of your own, an SVG or an image file. It is built on the base [Icon](/base/icon).

An icon is drawn once, in white, and tinted: changing its color (on focus, when a heart is liked) costs no new image.

## Import

```tsx
import { Icon } from "@tv-ui/component";
import { play, search, star } from "@tv-ui/component/icons";
```

Each icon of the set is its own export: an app ships only the icons it imports. Icons are drawn as images, with the adapter's opt-in image module (see [Adapters](#adapters)).

## Usage

<tv-preview name="component/icon/usage"></tv-preview>

```tsx
<Box direction="row" gap={40}>
  <Icon icon={play} />
  <Icon icon={search} />
  <Icon icon={settings} />
  <Icon icon={user} />
  <Icon icon={bell} />
</Box>;
```

### Sizes

<tv-preview name="component/icon/sizes"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={heart} size="sm" />
  <Icon icon={heart} size="md" />
  <Icon icon={heart} size="lg" />
  <Icon icon={heart} size={96} />
</Box>;
```

### Colors

`tone` picks a color of the theme: `"muted"` for secondary icons, `"danger"`, `"success"`, `"warning"`, `"info"`, `"primary"` or `"secondary"`. `color` sets any color. `fill` fills the shape too; `strokeWidth` sets the line width, in the icon's 24 units:

<tv-preview name="component/icon/colors"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={heart} size="lg" />
  <Icon icon={heart} size="lg" tone="muted" />
  <Icon icon={heart} size="lg" tone="danger" fill />
  <Icon icon={heart} size="lg" tone="success" />
  <Icon icon={heart} size="lg" tone="warning" />
  <Icon icon={heart} size="lg" tone="info" />
  <Icon icon={heart} size="lg" color="#ec4899ff" strokeWidth={3} />
</Box>;
```

### A star rating

Filled and outlined stars show a score; `starHalf` draws the half star:

<tv-preview name="component/icon/rating"></tv-preview>

```tsx
<Box direction="row" gap={8}>
  <Icon icon={star} size="lg" tone="warning" fill />
  <Icon icon={star} size="lg" tone="warning" fill />
  <Icon icon={star} size="lg" tone="warning" fill />
  <Icon icon={starHalf} size="lg" tone="warning" fill />
  <Icon icon={star} size="lg" tone="muted" />
</Box>;
```

### Rotation and spinning

`rotation` turns an icon, in radians, clockwise: one chevron serves for the four directions. `spin` turns it for good, one turn per second (or per the milliseconds you give): a loading indicator.

<tv-preview name="component/icon/rotation"></tv-preview>

```tsx
<Box direction="row" gap={40} align="center">
  <Icon icon={chevronRight} size="lg" />
  <Icon icon={chevronRight} size="lg" rotation={Math.PI / 2} />
  <Icon icon={chevronRight} size="lg" rotation={Math.PI} />
  <Icon icon={loaderCircle} size="lg" tone="muted" spin />
</Box>;
```

### Your own icons

`icon` takes any `{ body, viewBox? }`: the SVG elements of a stroke icon on a 24 (or `viewBox`) grid, so icons of your own sit with the set. `svg` draws a complete SVG document with its own colors; `src` draws an image file, such as a channel logo. Both keep their colors unless you set `color`:

<tv-preview name="component/icon/custom"></tv-preview>

```tsx
const verifiedSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#22c55e"/><path d="M7 12l3 3 7-7" stroke="#fff" stroke-width="2.5" fill="none"/></svg>';
const tvIcon = {
  body: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 18v2M16 18v2"/>',
};

<Box direction="row" gap={40} align="center">
  <Icon svg={verifiedSvg} size="lg" />
  <Icon icon={tvIcon} size="lg" />
  <Icon src="/images/logo.png" size={96} />
</Box>;
```

### In buttons

An icon goes inside any focusable: beside the text of a button, or alone. A button that shows only an icon needs a `label`, which is what the announcer reads:

<tv-preview name="component/icon/inButtons"></tv-preview>

```tsx
// look: a row with padding, the theme's radius and a focus ring; iconButton: the same, 64 square.
const [liked, setLiked] = createSignal(false);

<List autofocus>
  <Focusable label="Play" style={look}>
    <Icon icon={play} fill />
    <Text fontSize={30}>Play</Text>
  </Focusable>
  <Focusable
    label={liked() ? "Unlike" : "Like"}
    onPress={() => setLiked(!liked())}
    style={iconButton}
  >
    <Icon icon={heart} fill={liked()} tone={liked() ? "danger" : undefined} />
  </Focusable>
  <Focusable label="Search" style={iconButton}>
    <Icon icon={search} />
  </Focusable>
</List>;
```

An [Input](/components/input)'s `prefix` and `suffix` take icons too: `<Input prefix={<Icon icon={search} tone="muted" />} />`.

### The icon set

`@tv-ui/component/icons` (the same as `@tv-ui/base/icons` and `@tv-ui/core/icons`) holds 108 stroke icons for TV apps, adapted from [Lucide](https://lucide.dev) (ISC license):

<tv-preview name="component/icon/set"></tv-preview>

- **Playback:** `play`, `pause`, `skipForward`, `skipBack`, `rewind`, `fastForward`, `square`, `circle`, `volume2`, `volume1`, `volumeX`, `captions`, `repeat`, `shuffle`, `maximize`, `minimize`, `cast`, `headphones`.
- **Navigation:** `chevronLeft`, `chevronRight`, `chevronUp`, `chevronDown`, `arrowLeft`, `arrowRight`, `arrowUp`, `arrowDown`, `house`, `menu`, `ellipsis`, `ellipsisVertical`, `list`, `layoutGrid`, `filter`, `slidersHorizontal`, `search`, `settings`.
- **Actions:** `check`, `x`, `plus`, `minus`, `pencil`, `trash2`, `download`, `upload`, `share2`, `link`, `externalLink`, `refreshCw`, `rotateCw`, `logOut`, `power`.
- **People and social:** `user`, `users`, `userRound`, `circleUser`, `heart`, `star`, `starHalf`, `thumbsUp`, `thumbsDown`, `bookmark`, `bell`, `mail`, `messageCircle`, `inbox`.
- **Status:** `info`, `circleAlert`, `triangleAlert`, `circleCheck`, `circleX`, `circleHelp`, `badgeCheck`, `loaderCircle`, `lock`, `lockOpen`, `eye`, `eyeOff`, `shieldCheck`, `wifi`, `wifiOff`, `bluetooth`.
- **Media and things:** `tv`, `film`, `clapperboard`, `music`, `mic`, `radio`, `gamepad2`, `image`, `camera`, `monitor`, `smartphone`, `globe`, `calendar`, `clock`, `mapPin`, `car`, `tag`, `sun`, `moon`, `flame`, `trophy`, `crown`, `sparkles`, `zap`.
- **Keyboard:** `arrowUpFromLine` (Shift), `space`, `deleteLeft` (Delete), the keys of the [Keyboard](/components/keyboard)'s grid layout.

## Props

Every [base Icon](/base/icon) prop, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `IconData` | | A vector icon: one of the set, or `{ body, viewBox? }` of your own. |
| `svg` | `string` | | A complete SVG document, drawn with its own colors. |
| `src` | `string` | | An image file's address. |
| `size` | `"sm" \| "md" \| "lg" \| number` | `"md"` | 24, 32 or 48 pixels, or any size. |
| `tone` | `Tone \| "muted"` | | A color from the theme. |
| `color` | `Color` | `colors.foreground` | Any color; wins over `tone`. |
| `fill` | `boolean` | `false` | Fills the shape (with `icon`). |
| `strokeWidth` | `number` | `2` | Line width in the icon's units (with `icon`). |
| `rotation` | `number` | `0` | Radians, clockwise. |
| `spin` | `boolean \| number` | `false` | Turns for good: `true` is one turn a second, a number the milliseconds per turn. Read once. |
| `label` | `string` | | What the icon means, for your own labels. |

`Tone` is `"primary" | "secondary" | "danger" | "success" | "warning" | "info"`.

## Focus and remote keys

An icon takes no focus. Put it in a focusable, as in [In buttons](#in-buttons).

## Mouse and pointer

An icon takes no pointer input; the focusable around it does.

## Accessibility

An icon is not announced. An icon-only button must have a `label` (`"Search"`, `"Like"`), and a button whose icon changes (a liked heart) changes its label with it. A decorative icon beside text needs nothing.

## Adapters

`Icon` draws its SVG as an image through the adapter's optional `Image` host component, tinted with the node's color; under `@tv-ui/adapter-solidtv` add the `image` module (`createRendererWith([image])`). The renderer rasterizes an SVG at the size it is drawn, so an icon is sharp at any size. Without the module, an icon is an empty box of its size. Spinning uses the adapter's rotation transition.

## Theme tokens

`colors.foreground` (default), `mutedForeground` (`tone="muted"`), `primary`, `secondaryForeground`, `destructive`, and `success`, `warning`, `info` when the theme has them.
