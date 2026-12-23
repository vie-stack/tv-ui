---
title: Empty
description: A styled empty state with an icon, a title, a description and buttons for what to do next.
group: Component
order: 31
---

`Empty` is a styled empty state: an icon in a muted circle, a title, a description in the muted color and buttons for what to do next, centered and optionally framed. Use it for a search with no results, an empty list or a first visit. It is built on the base [Empty](/base/empty).

## Import

```tsx
import { Empty } from "@tv-ui/component";
```

## Usage

The first action is a primary button, the others secondary. `autofocus` focuses the first:

<tv-preview name="component/empty/usage"></tv-preview>

```tsx
<Empty
  icon="?"
  title="No results"
  description="Try another word, or browse the categories."
  actions={[
    { label: "Search again", onPress: retry },
    { label: "Browse", onPress: browse },
  ]}
  autofocus
/>;
```

### Appearances

`plain` (default) has no frame, `outline` a border and `filled` the surface color:

<tv-preview name="component/empty/appearances"></tv-preview>

```tsx
<Empty size="sm" icon="+" title="Plain" description="No frame." />
<Empty
  size="sm"
  appearance="outline"
  icon="+"
  title="Outline"
  description="A border."
/>
<Empty
  size="sm"
  appearance="filled"
  icon="+"
  title="Filled"
  description="The surface color."
/>
```

### Sizes

`sm`, `md` (default) and `lg` set the icon (64, 96 or 128 pixels), the type and the buttons:

<tv-preview name="component/empty/sizes"></tv-preview>

```tsx
<Empty size="sm" icon="!" title="Small" />
<Empty size="md" icon="!" title="Medium" />
<Empty size="lg" icon="!" title="Large" />
```

### Aligned to the start

`align="start"` lines it up on the left, for a panel beside a menu; `actionsOrientation="vertical"` stacks the buttons:

<tv-preview name="component/empty/start"></tv-preview>

```tsx
<Empty
  align="start"
  title="Your list is empty"
  description="Add shows and films to watch them later."
  actions={[{ label: "Browse films" }, { label: "Browse shows" }]}
  actionsOrientation="vertical"
  autofocus
/>;
```

### Media of your own

`media` takes any element instead of the icon circle: a picture, an avatar:

<tv-preview name="component/empty/media"></tv-preview>

```tsx
<Empty
  media={<Image src={recordingArt} width={320} height={180} />}
  title="Nothing recorded yet"
  description="Press Record while watching live TV."
  appearance="filled"
  width={720}
/>;
```

`actions` also takes an element of your own (buttons, a link), and `children` anything after the actions.

## Props

Every [base Empty](/base/empty#props) prop except `media`, `title`, `description`, `actions`, `label`, `children`, `color`, `border` and `style`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `string \| Element` | | A character in a muted circle, or any element. |
| `media` | `Element` | | Your own media, without the circle. Wins over `icon`. |
| `title` | `string` | | What is missing. In the theme's title weight (`typography.weight.title`, 600 in the kit's themes, once the app loads that face). |
| `description` | `string` | | Why, and what to do next. Wraps within the width. |
| `actions` | `{ label, onPress?, variant? }[] \| Element` | | Buttons (the first primary), or an element. |
| `children` | `Element` | | Anything after the actions. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Icon, type and buttons. |
| `appearance` | `"plain" \| "outline" \| "filled"` | `"plain"` | The frame. |
| `width` | `number` | `960` | Its width; text wraps within it. |
| `label` | `string` | the title and the description | What `speak` reads. |

## States

| State | Look |
| --- | --- |
| `plain` | No frame, no padding. |
| `outline` | A 2-pixel `colors.border` frame. |
| `filled` | `colors.surface`. |
| button focused | The [Button](/components/button) focus look. |

## Focus and remote keys

- The empty state takes no focus; its buttons do. Left and Right (Up and Down when vertical) move between them, OK presses one.
- Use `autofocus` when it fills the screen; leave it out when it sits beside a menu that keeps focus.

## Mouse and pointer

Its buttons work like any [Button](/components/button): hover marks, a click or a tap focuses and presses. The rest ignores the pointer.

## Accessibility

- `speak` reads the title and the description when it appears (or `label`). Use it when it replaces content the user was waiting for.
- Keep the title short and the description practical: what happened and what to do.

## Adapters

Works on every adapter: boxes, text, buttons and the announcer.

## Theme tokens

`colors.muted`, `mutedForeground` (the icon and the description), `foreground` (the title), `surface`, `border` (the frames); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.sm`, `md`, `xl`; `radius.lg`, `full`; the [Button](/components/button#theme-tokens) tokens.
