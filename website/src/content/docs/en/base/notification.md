---
title: Notification
description: An unstyled toaster with a store of toasts, their timers, placement, stacking and announcements, drawn your own way.
group: Base
order: 21
---

A notification, or toast, is a short message that shows in a place on the stage and goes by itself. The base gives you the state and behavior: `createToaster()` makes a store you call from anywhere, and `Toaster` draws its toasts in stacks above the app with a `render` function you write. It handles the timers (paused while the focus or pointer is on a toast), at most `max` toasts per place with the rest waiting, Back on a focused toast, the focus going back, and speaking each toast.

The list rules (adding, replacing by id, what shows where, the clock) are plain functions in `@tv-ui/core/toast`: `upsertToast`, `removeToast`, `visibleToasts`, `toastPlacements`, `startClock`, `pauseClock`, `resumeClock`, `clockLeft`, `toastAnnouncement`.

## Import

```tsx
import {
  Toaster,
  createToaster,
  type Toast,
  type ToastControl,
  type ToastOptions,
  type ToasterStore,
} from "@tv-ui/base";
```

## Usage

<tv-preview name="base/notification/usage"></tv-preview>

```tsx
const toaster = createToaster({ placement: "top-right" });

<>
  <Button label="Notify" onPress={() => toaster.show({ message: "Saved" })}>
    <Text>Notify</Text>
  </Button>
  <Toaster
    toaster={toaster}
    width={480}
    render={(toast, control) => (
      <Box
        width={480}
        padding={24}
        radius={12}
        color="#262626ff"
        direction="column"
        align="start"
        gap={8}
      >
        <Text>{toast.message ?? ""}</Text>
        <Text>
          {control.left() === null
            ? ""
            : `${Math.ceil(control.left()! / 1000)} s left`}
        </Text>
      </Box>
    )}
  />
</>;
```

`render` gets the toast and a `control`: `dismiss()` (its close button), `act()` (runs its action, then dismisses unless the action returned `false`), `left()` (milliseconds left, `null` when it stays) and `shown()` (false for one tick, for an entrance).

## API

`createToaster({ placement?, max?, duration? })` returns `{ show, info, success, warning, error, update, dismiss, toasts, options }`. The [Notification](/components/notification#api) component page lists every option and toast field; they are the same here.

### `Toaster` props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `toaster` | `ToasterStore` | | Required: the store to draw. |
| `render` | `(toast: Toast, control: ToastControl) => Element` | | Required: draws one toast. |
| `width` | `number` | `560` | Width of a toast and of a stack. |
| `gap` | `number` | `16` | Space between toasts. |
| `margin` | `number` | `48` | Space from the stage's edges. |
| `layer` | `number` | `20` | Stacking: above dialogs (`0`) and tooltips (`10`). |
| `motion` | `Motion` | | With one, `shown()` turns on a tick after a toast mounts. |

## States

A toast is waiting (more than `max` in its place), shown, or gone. `left()` counts down while it shows and stops while focus is inside it.

## Focus and remote keys

Toasts never take the focus, unless a toast has `focus: true`. With the focus inside a toast, **Back** or **Escape** dismisses it (`"user"`) and the focus goes back to the node that had it before, or, when that node is gone, to the nearest focusable still shown; its timer waits meanwhile. Focus that lost its place (its dialog closed) never lands in a toast.

## Mouse and pointer

The stacks take only the space their toasts cover. A click moves the focus into a toast, which holds its timer; when it goes, the focus goes back. Hover alone does not move the focus.

## Touch

A tap reaches the toast's buttons like any other.

## Accessibility

Each new toast is spoken once with `toastAnnouncement`: `"Error"` or `"Warning"` for those types, then its title and message. Errors and warnings interrupt; the rest wait. Updates are not spoken.

## Adapters

`Overlay` (one per place, at `layer`), `FocusScope` (for the focus inside a toast and Back), `viewport()` and `activeNode()`: the `overlay` and `focusScope` modules of `@tv-ui/adapter-solidtv`.

## Theme tokens

None.
