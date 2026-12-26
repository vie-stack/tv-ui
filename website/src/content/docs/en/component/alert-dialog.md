---
title: Alert Dialog
description: A styled dialog that asks to confirm an action, with Cancel and a main action.
group: Component
order: 27
---

`AlertDialog` interrupts the user to confirm something with consequences: deleting a profile, signing out everywhere, leaving a party, or to tell them something they must acknowledge. It is a [Dialog](/components/dialog) with a title, a message and two buttons, Cancel and the main action, made for a remote: Cancel takes the focus, so a stray **OK** never deletes anything. It is built on the base [AlertDialog](/base/alert-dialog).

By default it looks the same everywhere: a dark rounded panel (the theme's `surface`), its title and description centered (a long description wraps, each line centered), and the two buttons side by side under them, as wide as the panel together: Cancel on the left in the `secondary` fill (gray), the main action on the right filled with the theme's `foreground` color and its text in `background` (white with dark text on a dark theme, near-black with light text on a light one), whatever the brand's `primary` is; with `variant="danger"` it keeps the destructive fill. The buttons show focus with the ring around them, never a fill change or a scale, so which one is Cancel stays plain. On a phone held upright the buttons are at least 36 CSS pixels tall (`controlHeight`), as every button there. There is no pill unless you pass `drag`. The exit question of `@tv-ui/app` ([Back](/docs/back#asking-before-it-exits)) is this dialog.

Unlike a dialog, a press outside does not close it, and it is announced at once, interrupting what is being said.

## Import

```tsx
import { AlertDialog } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/alert-dialog/usage"></tv-preview>

```tsx
const [result, setResult] = createSignal("No answer yet");

<AlertDialog
  title="Restart the app?"
  description="Playback stops while the app restarts."
  confirmLabel="Restart"
  onConfirm={() => void setResult("Restarted")}
  onCancel={() => setResult("Cancelled")}
  trigger={(d) => <Button onPress={d.open}>Restart</Button>}
/>;
```

`onConfirm` runs on the main action, `onCancel` on Cancel, **Back** and the × button. Both then close it; `onClose(reason)` follows with why.

### Destructive actions

`variant="danger"` paints the main action in the destructive color. Say what will happen in the button's own words (`"Delete profile"`, not `"OK"`):

<tv-preview name="component/alert-dialog/destructive"></tv-preview>

```tsx
<AlertDialog
  title="Delete this profile?"
  description="Its watch history, list and settings are deleted. This cannot be undone."
  variant="danger"
  confirmLabel="Delete profile"
  icon={<StatusMark glyph="!" />}
  trigger={(d) => (
    <Button variant="danger" onPress={d.open}>
      Delete profile
    </Button>
  )}
/>;
```

### A notice

`cancelLabel={false}` leaves one button, for a message to acknowledge:

<tv-preview name="component/alert-dialog/notice"></tv-preview>

```tsx
<AlertDialog
  title="Download complete"
  description="The episode is ready to watch offline."
  cancelLabel={false}
  confirmLabel="OK"
  trigger={(d) => <Button onPress={d.open}>Show notice</Button>}
/>;
```

### Waiting for the action

When `onConfirm` returns a promise, the dialog stays open with its buttons disabled and an ellipsis after the main action's label (`Sign out…`) until the promise settles, then closes. Resolve `false` (or return `false` at once) to keep it open, for example when the action failed:

<tv-preview name="component/alert-dialog/async"></tv-preview>

```tsx
<AlertDialog
  title="Sign out everywhere?"
  description="Every device signed in to this account is signed out."
  variant="danger"
  confirmLabel="Sign out"
  onConfirm={() => api.signOutEverywhere()}
  trigger={(d) => <Button onPress={d.open}>Sign out everywhere</Button>}
/>;
```

Back, the × and a press outside are ignored while it waits.

### Focusing the main action

Cancel takes the focus by default. When the main action is the safe, expected one (installing an update, continuing to watch), `focusConfirm` starts on it:

<tv-preview name="component/alert-dialog/focusConfirm"></tv-preview>

```tsx
<AlertDialog
  title="Update available"
  description="Version 4.2 fixes playback on some 4K streams."
  confirmLabel="Update now"
  cancelLabel="Later"
  focusConfirm
  trigger={(d) => <Button onPress={d.open}>Check for updates</Button>}
/>;
```

### Opened by the app

Controlled with `open` and `onOpenChange`, the app opens it when something happens, such as a long time without a key press. The message can change while it is open:

<tv-preview name="component/alert-dialog/sessionTimeout"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);
const [left, setLeft] = createSignal(30);

<AlertDialog
  open={open()}
  onOpenChange={setOpen}
  closeOnBack={false}
  title="Are you still watching?"
  description={`Playback pauses in ${left()} seconds.`}
  confirmLabel="Keep watching"
  cancelLabel="Stop"
  focusConfirm
/>;
```

### Closing

`closeOnBack={false}` makes the user choose an answer. `closeOnPressOutside` lets a press outside cancel, and `closeButton` adds a × button:

<tv-preview name="component/alert-dialog/options"></tv-preview>

```tsx
<List gap={24}>
  <AlertDialog
    title="Leave the party?"
    closeOnBack={false}
    confirmLabel="Leave"
    trigger={(d) => <Button onPress={d.open}>Back ignored</Button>}
  />
  <AlertDialog
    title="Clear search history?"
    closeOnPressOutside
    closeButton
    confirmLabel="Clear"
    trigger={(d) => <Button onPress={d.open}>Outside press cancels</Button>}
  />
</List>;
```

## Props

Every [Dialog](/components/dialog#props) prop is accepted except `footer` (the buttons are built in), with these changes:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | | Required: the question. In the theme's title weight (`typography.weight.title`, 600 in the kit's themes, once the app loads that face). |
| `description` | `string` | | What happens, in a sentence or two. |
| `titleAlign` | `"start" \| "center"` | `"center"` | Where the header's title and description sit; `"center"` centers each of their lines across the full header width. |
| `headerFade` | `HeaderFade` | | Fades a body that scrolls out a little below the header: `headerFade()` from `@tv-ui/component/dialog/header-fade` (see [A gap under the title](/components/dialog#a-gap-under-the-title)). Read once. |
| `icon` | `Element` | | Before the title. |
| `children` | `Element` | | More content under the description. |
| `confirmLabel` | `string` | `"OK"` | The main action's text. |
| `cancelLabel` | `string \| false` | `"Cancel"` | The cancel button's text; `false` for none. |
| `variant` | `"default" \| "danger"` | `"default"` | `"danger"`: the main action in the destructive color. |
| `onConfirm` | `() => boolean \| void \| Promise<boolean \| void>` | | The main action. `false` keeps the dialog open; a promise keeps it open, busy, until it settles. |
| `onCancel` | `() => void` | | Cancel, Back, Escape, the × or a press outside. |
| `focusConfirm` | `boolean` | `false` | The main action takes the focus in place of Cancel. |
| `width` | `number` | `720` | The panel's width. |
| `closeButton` | `boolean` | `false` | A × button in the header. |
| `closeOnPressOutside` | `boolean` | `false` | A press outside cancels. |
| `urgent` | `boolean` | `true` | Announces it at once, interrupting. |
| `animated` | `boolean` | `true` | `false`: no entrance or exit. |

On a touch screen, `drag={dragToClose()}` from `@tv-ui/component/dialog/drag` docks it at the bottom with a pill (with a mouse it stays centered with the pill), as on the [Dialog](/components/dialog#drag-to-close); a drag that closes it cancels (`onCancel`), and while an async `onConfirm` is busy it springs back. It enters and leaves as the Dialog does: a fade growing from 96%, only a fade under reduced motion.

## States

| State | Look |
| --- | --- |
| open | A [Dialog](/components/dialog#states) panel, the title and description centered, Cancel (`secondary`) and the main action (`foreground` fill) side by side as wide as the panel; it grows in from 95%. |
| focused button | The focus ring around it, its fill unchanged. |
| danger | The main action is a `danger` [Button](/components/button). |
| busy | Both buttons disabled (40% opacity), an ellipsis after the main action's label. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **OK** / **Enter** | Presses the focused button. |
| **Left** / **Right** | Moves between Cancel and the main action. |
| **Back** / **Escape** | Cancels (`onCancel`), unless `closeOnBack` is `false` or the action is running. |

Cancel has the focus when it opens (the main action with `focusConfirm`); the arrows cannot leave the dialog; focus returns to the trigger when it closes.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks a button and a click focuses and presses it. A click outside does nothing unless `closeOnPressOutside` is set (then it closes it and presses nothing behind); the app behind takes no hover, no cursor, no right click, no wheel and no press.

## Touch

A tap presses a button. A tap outside does nothing unless `closeOnPressOutside` is set.

## Accessibility

Opening announces the title and the description at once, interrupting: `"Delete this profile?, Its watch history, list and settings are deleted. This cannot be undone."`, then the focused button: `"Cancel, button"`. The buttons are plain [Button](/components/button)s and read their labels; while busy, the main action is disabled.

## Adapters

Like [Dialog](/components/dialog#adapters): it needs `Overlay` and `FocusScope`, the `overlay` and `focusScope` modules of `@tv-ui/adapter-solidtv`.

## Theme tokens

The [Dialog](/components/dialog#theme-tokens)'s, the [Button](/components/button)'s for `secondary` and `danger`, and `foreground` and `background` for the main action.
