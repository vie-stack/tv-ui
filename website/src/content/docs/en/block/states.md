---
title: Empty, error and loading
description: What a screen shows before, instead of, or without its content.
group: Block
order: 54
---

Three blocks for the moments a screen has no content to show: `EmptyState` when there is nothing yet, `ErrorState` when loading failed, and `LoadingState` while content is on its way.

## Import

```tsx
import { EmptyState, ErrorState, LoadingState } from "@tv-ui/block/states";
```

## EmptyState

<tv-preview name="block/states/empty"></tv-preview>

```tsx
<EmptyState
  title="Your list is empty"
  message="Add movies and series to watch them later."
  actionLabel="Browse titles"
  onAction={() => navigate("/browse")}
/>;
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required | |
| `message` | `string` | | Up to three lines. |
| `actionLabel` | `string` | | Shows a button that takes focus. |
| `onAction` | `() => void` | | |
| `autofocus` | `boolean` | `true` | Whether the button takes focus as it appears. |
| `width` | `number` | the stage's width less its side insets | `useViewport()` less the screen's side inset (`sideInset`) on each side: 1792 on a TV. |
| `height` | `number` | `600` | |

## ErrorState

<tv-preview name="block/states/error"></tv-preview>

```tsx
<ErrorState
  message="We could not load this page. Check your connection and try again."
  code="Error 1042"
  onRetry={reload}
  onBack={() => history.back()}
/>;
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | `"Something went wrong"` | |
| `message` | `string` | | |
| `onRetry` | `() => void` | | Shows a Retry button, which takes focus. |
| `retryLabel` | `string` | `"Try again"` | |
| `onBack` | `() => void` | | Shows a second button. |
| `backLabel` | `string` | `"Go back"` | |
| `code` | `string` | | A code for support, drawn small. |
| `autofocus` | `boolean` | `true` | Whether Retry (or Back without Retry) takes focus as it appears. `false` where the user may be elsewhere on the screen, such as in its navigation. |
| `width`, `height` | `number` | the stage's width less 128, `600` | The width is `useViewport()` less the screen's side inset (`sideInset`) on each side: 1792 on a TV. |

## LoadingState

<tv-preview name="block/states/loading"></tv-preview>

```tsx
<LoadingState layout="grid" rows={2} count={6} />;
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Loading"` | Announced once. |
| `layout` | `"rail" \| "grid"` | `"rail"` | One row of skeleton cards, or `rows` of them. |
| `variant` | `"poster" \| "landscape"` | `"poster"` | Skeleton card shape. |
| `count` | `number` | `6` or `4` | Cards per row. |
| `rows` | `number` | `2` | Rows, for `grid`. |
| `cardWidth` | `number` | the variant's | |
| `pulse` | `number \| false` | `800` | Milliseconds per pulse; `false` keeps the skeleton still (reduced motion). |

## Focus and remote keys

- `EmptyState` focuses its action, if it has one. `ErrorState` focuses Retry (or Back without Retry); **Left / Right** move between them, **Enter** presses.
- `LoadingState` is not focusable: keep the focus on the screen's navigation while it shows.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a button shows its hover look and a click focuses and presses it. `LoadingState` takes no pointer input.

## Accessibility

`ErrorState` announces its title and message when it appears, interrupting other speech. `LoadingState` announces its `label` once. `EmptyState` relies on its button's label; announce the title with [`useAnnounce`](/base/host) if the screen has no button.

## Theme tokens

`colors.foreground`, `mutedForeground`, `secondary` (skeletons, through `skeletonColor`, the color cards then show while their images load), and the [Button](/components/button) tokens; `typography.lg`, `md`, `sm`; `spacing.md`, `lg`; `radius.sm`, `md`.
