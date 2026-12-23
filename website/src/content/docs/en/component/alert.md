---
title: Alert
description: A styled alert in five variants, with a title, actions, a close button, a banner form and a timeout.
group: Component
order: 30
---

`Alert` is a styled alert: a framed message with an icon in the variant's color, an optional title, buttons and a close button. It is spoken when it appears; Back on one of its buttons closes it; with `duration` it closes by itself. `banner` makes it a full-width strip for a message about the whole service. It is built on the base [Alert](/base/alert).

## Import

```tsx
import { Alert, alertColor, type AlertVariant } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/alert/usage"></tv-preview>

```tsx
<Alert variant="info" title="New episodes">
  Season 2 of The Expanse is now available.
</Alert>;
```

### Variants

`default` is neutral. `info`, `success`, `warning` and `error` color the frame and the icon, and say the variant's word first when spoken (`"Warning: …"`):

<tv-preview name="component/alert/variants"></tv-preview>

```tsx
<Alert>Downloads continue while the TV is off.</Alert>
<Alert variant="info">Subtitles are available in 12 languages.</Alert>
<Alert variant="success">Your profile was saved.</Alert>
<Alert variant="warning">Storage almost full.</Alert>
<Alert variant="error">Could not connect to the server.</Alert>
```

### With a title

The title is drawn larger; the message under it takes the muted color:

<tv-preview name="component/alert/title"></tv-preview>

```tsx
<Alert variant="warning" title="Storage almost full">
  Free up space to keep recording your shows.
</Alert>;
```

### Actions and a close button

`actions` adds buttons under the message, and `closable` a × button at the end. They form one focus row. `autofocus` focuses the first button when the alert appears, for an alert the user must answer. Back on any button closes the alert. Press OK on a button or Back, then Show again:

<tv-preview name="component/alert/actions"></tv-preview>

```tsx
<Alert
  open={open()}
  onOpenChange={setOpen}
  variant="error"
  title="Payment failed"
  actions={[
    { label: "Retry", onPress: retry, closes: true },
    { label: "Update card", onPress: editCard, closes: true },
  ]}
  closable
  autofocus
>
  Check your card details, or use another card.
</Alert>;
```

### Banner

`banner` draws one tinted line, 1600 pixels wide by default, with no corners and no title (the title is still spoken). Its buttons sit at the end of the line:

<tv-preview name="component/alert/banner"></tv-preview>

```tsx
<Alert
  banner
  variant="info"
  actions={[{ label: "Details", onPress: openDetails }]}
  closable
  autofocus
>
  Service maintenance tonight from 2:00 to 4:00.
</Alert>;
```

### Closing by itself

`duration` closes the alert after that many milliseconds. The countdown pauses while one of its buttons has focus or the pointer. Press Add to list, then move to Undo or away:

<tv-preview name="component/alert/duration"></tv-preview>

```tsx
<Alert
  open={open()}
  onOpenChange={setOpen}
  variant="success"
  duration={4000}
  actions={[{ label: "Undo", onPress: undo, closes: true }]}
  width={720}
>
  Added to your list.
</Alert>;
```

### Sizes

`sm`, `md` (default) and `lg` take the type and the padding from the theme's scale:

<tv-preview name="component/alert/sizes"></tv-preview>

```tsx
<Alert size="sm" variant="info" title="Small">
  For a side panel.
</Alert>
<Alert size="md" variant="info" title="Medium">
  The default.
</Alert>
<Alert size="lg" variant="info" title="Large">
  For a message across the screen.
</Alert>
```

### Icons

`icon` replaces the variant's character with another (drawn in the same circle), with any element, or with nothing (`false`):

<tv-preview name="component/alert/icons"></tv-preview>

```tsx
<Alert variant="success" icon="°">
  The temperature sensor is connected.
</Alert>
<Alert variant="success" icon={false}>
  No icon: the frame's color carries the variant.
</Alert>
```

## Props

Every [base Alert](/base/alert#props) prop except `children`, `color`, `style`, `direction` and `label`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"default" \| "info" \| "success" \| "warning" \| "error"` | `"default"` | Colors the frame and the icon. `error` is assertive. |
| `title` | `string` | | A short heading. Not shown in a banner, still spoken. In the theme's heading weight (`typography.weight.heading`). |
| `children` | `string \| Element` | | The message. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Type and spacing. |
| `banner` | `boolean` | `false` | A full-width tinted strip. |
| `icon` | `string \| Element \| false` | the variant's | A character in a colored circle, an element, or none. |
| `actions` | `{ label, onPress?, closes? }[]` | | Buttons after the message. `closes` closes the alert after `onPress`. |
| `closable` | `boolean` | `false` | A close button (×) at the end. |
| `closeLabel` | `string` | `"Close"` | What the close button is called. |
| `autofocus` | `boolean` | `false` | Focuses the first button when the alert appears. |
| `label` | `string` | the variant, title and message | What is spoken when it appears. |
| `width` | `number` | `960`, `1600` for a banner | Its width. |

`alertColor(theme, variant)` returns a variant's color from a theme, for a look of your own.

## States

| State | Look |
| --- | --- |
| `default` | `colors.surface` with a `colors.border` frame, no icon. |
| `info` / `success` / `warning` / `error` | The frame and the icon circle in the variant's color. |
| banner | The variant's color at 16%, no frame, no corners. |
| button focused | A `focus.ringWidth` ring in `colors.ring`, no scale (see [Theme](/components/theme) to opt in). |
| closed | Nothing drawn. |

## Focus and remote keys

- The alert takes no focus; its buttons do. Leave out `autofocus` for a passing message, so focus stays where the user is.
- Left and Right move between the buttons; OK presses one.
- Back or Escape on a button closes the alert, unless `dismissible={false}`.
- When an alert with focus closes, move focus back to where it makes sense.

## Mouse and pointer

Hovering a button marks it and, with the adapter's `hover`, pauses the countdown; a click or a tap focuses and presses it. The rest of the alert ignores the pointer.

## Accessibility

- Spoken when it appears: the variant's word, the title and a text message (`"Error: Payment failed. Check your card details."`). Pass `label` when the message is an element.
- `error` interrupts the screen reader (`assertive`); the others wait their turn.
- The variant is in the words and the icon, not only in the color.
- Give a closing alert 4 seconds or more; the countdown waits while the user is on its buttons.

## Adapters

Works on every adapter: boxes, text, buttons, the announcer and timers.

## Theme tokens

`colors.surface`, `border`, `foreground`, `mutedForeground`, `background` (the icon's character), `muted` (a default alert's icon), `info`, `success`, `warning`, `destructive` (the variants), `secondary`, `secondaryForeground`, `ring` (the buttons); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.md`, `full`; `focus.scale`, `ringWidth`; `motion.duration`, `easing`.

`info`, `success` and `warning` are optional theme colors. Without them the alert uses a blue, a green and an amber of its own, deeper on a light `background`.
