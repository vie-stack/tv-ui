---
title: Dialog
description: An unstyled modal layer that takes the remote, closes on Back and gives the focus back; and the Layer to build your own overlays.
group: Base
order: 16
---

`Dialog` is an unstyled modal panel above the app: it opens over a scrim, takes the focus, keeps the arrows inside, closes on **Back**, **Escape** or a press outside, and gives the focus back to what had it. You give it its look and its content. [Alert Dialog](/base/alert-dialog), [Sheet](/base/sheet) and [Popover](/base/popover) share its machinery, and `Layer`, the part they are all built on, is exported for overlays of your own.

The placing rules (centering, edges, the side of an anchor, flipping) are plain functions in `@tv-ui/core/overlay` with no Solid in them: `centerRect`, `sheetRect`, `placeAnchored`.

## Import

```tsx
import {
  Dialog,
  ScrollBody,
  useOverlay,
  createDialogState,
  Layer,
  type DialogProps,
} from "@tv-ui/base";
```

Overlays are optional in the [host contract](/base/host#overlays): the adapter draws them with its `overlay` and `focusScope` modules, which an app adds only when it uses them (see [Adapters](#adapters)).

## Usage

The examples give the panel one look so it shows:

<tv-preview name="base/dialog/usage"></tv-preview>

```tsx
function CloseAction(props: { children: string }) {
  const dialog = useOverlay();
  return (
    <Button label={props.children} onPress={() => dialog.close()}>
      <Text>{props.children}</Text>
    </Button>
  );
}

<Dialog
  title="Rename profile"
  width={720}
  color="#171717ff"
  radius={16}
  padding={40}
  direction="column"
  gap={24}
  trigger={(dialog) => (
    <Button label="Open" onPress={dialog.open}>
      <Text>Open</Text>
    </Button>
  )}
>
  <Text>Rename profile</Text>
  <List gap={24}>
    <CloseAction>Cancel</CloseAction>
    <CloseAction>Save</CloseAction>
  </List>
</Dialog>;
```

The panel is a column centered on the stage, as tall as its content unless you give it a `height`, cut down to keep `margin` (48) free on every side. `top` puts it that far from the top, centered across; `x` and `y` put it anywhere.

### Closing

`close(reason)` from `useOverlay()` closes the dialog around the caller. Back or Escape closes it with `"back"`, a press outside with `"outside"`; `closeOnBack` and `closeOnPressOutside` turn those off, `onBeforeClose(reason)` can refuse any close by returning `false`, and `onClose(reason)` follows a close:

<tv-preview name="base/dialog/dismissal"></tv-preview>

```tsx
const [reason, setReason] = createSignal("not closed yet");

<Dialog
  closeOnPressOutside={false}
  onClose={(why) => setReason(why)}
  trigger={(dialog) => <Action onPress={dialog.open}>Open</Action>}
>
  <Text>A press outside does nothing here.</Text>
  <CloseAction>Close</CloseAction>
</Dialog>;
```

The reasons are `"back"`, `"outside"`, `"dismiss"` (a × button), `"timeout"` and `"close"` (the app).

### Controlled

<tv-preview name="base/dialog/controlled"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);
<>
  <Action onPress={() => setOpen(true)}>Open</Action>
  <Dialog open={open()} onOpenChange={setOpen}>
    <Text>The app owns the open state.</Text>
    <Action onPress={() => setOpen(false)}>Done</Action>
  </Dialog>
</>;
```

`onOpenChange(open, reason)` also tells why it closed.

### Scrolling body

`FitBody` is a body that fits the room it is given and scrolls past it, as a web page's modal does: content that fits lays out as it is, taller content is cut to `room` and moves under it. The controls inside keep their own focus order and the focused one is scrolled into view, `reach` around it, however the focus comes to it (a key, `useFocus`, Up from the buttons). Text alone, with nothing to focus, becomes one focus stop that **Up** and **Down** scroll, as `ScrollBody`. The dialog and the sheet tell what is inside them how much room it has (`useOverlay().room()`: the stage less the `margin`, the padding and the drag pill's strip), and the styled panel fits its body in what its header and footer leave of that. A List inside it that is as long as its rows is the body's to scroll: it never scrolls itself (a List with `scroll="none"` holds the lists inside it).

`ScrollBody` is a focus stop that clips its content to its height and scrolls it: **Up** and **Down** by `step` (80), **Page Up** and **Page Down** by a page, the wheel and a drag. At either end the arrow goes on to the next focus stop, so the buttons below stay in reach. Its content sits in a List the adapter scrolls, so with the adapter's `scroll` extension the wheel and the trackpad scroll it by pixels and its scroll bar drags it (the app's default bar, from `ScrollBarProvider`, or its own `scrollBar`), and with `dragScroll` a mouse or a finger drags it and it glides on. The wheel, a drag and a bar reach only the topmost layer under the pointer: the dialog's own lists, never the screen behind it, and nothing over the scrim. Without a bar (a TV), `thumbColor` draws a scroll thumb:

<tv-preview name="base/dialog/scrolling"></tv-preview>

```tsx
<Dialog trigger={(dialog) => <Action onPress={dialog.open}>Terms</Action>}>
  <ScrollBody
    label="Terms of use"
    width={720}
    height={360}
    thumbColor="#525252ff"
    style={{ $focus: { color: "#262626ff" } }}
  >
    <Text width={680}>{terms}</Text>
  </ScrollBody>
  <CloseAction>Accept</CloseAction>
</Dialog>;
```

### Your own overlay on `Layer`

`Layer` is one overlay panel at stage coordinates: an optional scrim, then a focus scope holding the content. It takes the focus when it mounts (`autofocus`), keeps the arrows inside (`trap`), calls `onBack` for Back or Escape left over inside, `onPressOutside` for a press elsewhere, and gives the focus back when it goes (`restoreFocus`), where the node shows: no list moves, so a page the wheel or a finger scrolled before it opened stays where it was. An opener gone or hidden by then gives way to `returnFocusTo`, else to the nearest focusable still shown where it was (`focusFallback` from `@tv-ui/base`): the focus never lands on nothing. It has no open state: mount it to open it.

```tsx
<Show when={open()}>
  <Layer
    x={560}
    y={240}
    width={800}
    height={600}
    scrim="#000000b3"
    trap
    onBack={() => setOpen(false)}
    onPressOutside={() => setOpen(false)}
    announce="Quick settings"
  >
    <QuickSettings />
  </Layer>
</Show>;
```

`createDialogState(props)` is the dialog's open state and its close rules (`closeOnBack`, `closeOnPressOutside`, `onBeforeClose`), for a dialog drawn your own way. `createPresence(open, duration)` keeps a closing layer mounted while its exit runs.

## Props

`Dialog` accepts the panel's [Box](/base/host#box) props (`color`, `radius`, `padding`, `border`, `direction`, `gap` and the rest), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean, reason?: CloseReason) => void` | | It opens or closes, and why. |
| `trigger` | `(control: { open(); opened() }) => Element` | | Drawn in place: what opens it. |
| `width`, `height` | `number` | the content's | The panel's size. |
| `x`, `y` | `number` | centered | The panel's place on the stage. |
| `top` | `number` | | That far from the top, centered across. |
| `margin` | `number` | `48` | Space kept free on every side. |
| `title`, `description` | `string` | | Spoken when it opens. |
| `urgent` | `boolean` | `false` | Speaks them at once, interrupting. |
| `closeOnBack` | `boolean` | `true` | Back or Escape closes it. |
| `closeOnPressOutside` | `boolean` | `true` | A press outside closes it. |
| `onBeforeClose` | `(reason: CloseReason) => boolean \| void` | | Return `false` to keep it open. |
| `onClose` | `(reason: CloseReason) => void` | | It closed. |
| `scrim` | `Color \| false` | `"#000000b3"` | The fill over the app; `false` for none (the app still takes no pointer). |
| `trap` | `boolean` | `true` | The arrows cannot leave it. |
| `autofocus` | `boolean \| () => HostNode` | `true` | Focus its first focusable, or the node returned. A node inside with `autofocus` wins. |
| `restoreFocus` | `boolean` | `true` | Gives focus back when it closes, where the node shows: no list scrolls. When that node is gone or hidden by then (a setting the dialog changed made its row again), the trigger takes it, else the nearest focusable still shown where it was: the same row, then the parts around it, up to the screen's first. |
| `layer` | `number` | `0` | Stacking among overlays; a later one at the same layer is above. |
| `motion` | `Motion` | none | Its enter and exit. Size and place follow its `easing`. Over a scrim the opacities take its `duration` on curves of their own: the panel is there before the scrim and gone after it, so the page behind never darkens a light panel on its way. |
| `resize` | `DialogResize` | | Eases a change of its height while it is open (its content grew or shrank) instead of a jump: `resize={dialogResize()}` from `@tv-ui/base/dialog/resize` (`dialogResize({ motion })`, default the dialog's `motion`). A centered dialog from its middle, a docked one from the stage's bottom, the panel clipping its content meanwhile; only with no `height`, at once under reduced motion. The content lays out in a box of its own that the dialog measures, and only the panel's height and place step each frame. Opt-in: a dialog without it ships none of it. Read once. |
| `entrance` | `"fade" \| "scale" \| "slide" \| "none"` | `"fade"` | How it comes in, with a `motion`: a fade, a fade growing from 96%, or a fade sliding down 40 pixels. Only a fade under reduced motion. |
| `drag` | `DialogDrag` | | Drag to close on a touch screen (see below). Read once. |

### Drag to close

`drag={dragToClose()}`, from `@tv-ui/base/dialog/drag`, makes a dialog a bottom sheet on a touch screen (a coarse main pointer, `(pointer: coarse)`): it docks at the stage's bottom across its full width, slides up from it with a `motion`, and draws a slim pill in a grab strip at its top, before the content: the pill `2 × spacing.xs` below the panel's edge and `spacing.xs / 2` above the content (a panel's own top padding counts toward the space above), so a title sits right under it. The pill scales with the theme's `spacing.xs` (`36×4` in compact desktop themes, `72×8` in 1080p themes or without a theme). A finger (or the mouse) dragging anywhere on that strip moves the panel with it, one to one; let go past `distance` stage pixels (`30 × spacing.xs`: `120` in compact desktop themes, `240` in 1080p themes or without a theme), or flicked down fast (its speed carried 150 ms reaches 1.6 times that), it slides down over 220 ms (accelerating, and fading out when centered) and closes with `"dismiss"`, and otherwise springs back over 250 ms (decelerating). A tap or click on the pill, or **OK** on it, closes it too (sliding down when animated). With a mouse (`(any-pointer: fine)`) the dialog stays centered and draws the pill at its top, which the mouse drags and slides down the same way. Over the strip the cursor is `grab`, and `grabbing` while a press drags it (held wherever the mouse goes, with the `desktop` extension); once let go it is `grab` again, and the controls inside the dialog keep their own cursor. On a TV with only its remote it changes nothing.

```tsx
import { dragToClose } from "@tv-ui/base/dialog/drag";

<Dialog
  motion={{ duration: 200 }}
  drag={dragToClose()}
  color="#262626ff"
  padding={40}
>
  …
</Dialog>;
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `touch` | `boolean` | `(pointer: coarse)` | Dock with the pill. Read once. |
| `pointer` | `boolean` | `(any-pointer: fine)`, or `touch` | The pill on the centered dialog, for the mouse. Read once. |
| `distance` | `number` | `30 × spacing.xs` (`120` desktop, `240` TV/phone) | How far down a drag closes it. |
| `label` | `string` | `"Close"` | What the pill announces. |
| `color` | `Color` | `colors.border`, else white at 24% | The pill. |
| `focusColor` | `Color` | the theme's focus fill | The pill while its strip has the focus. |
| `pill` | `{ width?: number; height?: number }` | `9 × spacing.xs` by `spacing.xs` (`36×4` desktop, `72×8` TV/phone) | The pill's size in stage pixels. |
| `elastic` | `boolean` | `false` | The scrim fades with the panel as it is dragged down and comes back with it, and a docked panel gives a little upwards, as a phone's own sheets do. Without it the scrim stays until the dialog closes. |
| `onScrim` | `(left: number, motion: Motion) => void` | | With `elastic`: told how much of the scrim is left (1 to 0) as a drag changes it, for what an app dims itself. |

`dragCloses(distance, speed, threshold?)` is the rule it lets go by. With the pill, the first focus goes to the content, not the pill. A Sheet takes `drag` too: wherever its pill shows (a touch screen or a mouse), it becomes a bottom sheet whatever its `side`. The module is opt-in: a dialog without `drag` ships none of it.

`useOverlay()` returns `{ close(reason?) }` for the dialog, sheet or popover around the caller; it throws outside one.

### `FitBody`

`width` (required), `room` (the most height it takes; taller content scrolls), `gutter` (room at its right for the scroll bar, a panel's padding), `bleed` (`[start, end]`, default `[0, 0]`: how far its view reaches past `room` above and below while it scrolls, so the content scrolls through a panel's gap and padding and rests that far in at its ends), `veil` (drawn over the view's first `bleed` pixels while it scrolls: `(size) => Element`, `size` with its `width()`, `height()` and `past()`, how far the content has scrolled), `veilHeight` (how tall the veil is: a focused control is scrolled clear of it; default the `bleed` alone), `gap`, `step` (`80`), `reach` (`8`: room kept around the focused control, and how far the cut reaches past the sides for its ring), `thumbColor`, `scrollBar`, `label` and `readerStyle` (the focus stop of a body of text), `onReader` and `children`.

### `ScrollBody`

Every [Focusable](/base/host#focusable) prop except the key and pointer handlers, plus `width` and `height` (required: the clip), `step` (`80`), `thumbColor` (drawn when no bar is), `scrollBar` (default: the app's, from `ScrollBarProvider`), `onScroll(y)` and `children`.

### `Layer`

`x`, `y`, `width`, `height` (required), `autoHeight`, `offset`, `scrim`, `scrimAlpha`, `scrimTransition`, `active`, `onBack`, `onPressOutside`, `onKeyDown`, `autofocus`, `restoreFocus`, `layer`, `inert`, `announce`, `urgent`, and the [FocusScope](/base/host#overlays) props (`trap`, `onFocusWithin` and the Box props).

## States

The panel is a plain Box: style it with props. `opened()` from the trigger's control says whether it is open; with a `motion`, its alpha (and scale or offset, per `entrance`) runs from hidden to shown over the duration, and back as it closes. As it starts closing, focus goes back and it takes no key or press. Under reduced motion (`useReducedMotion`) only the alpha runs.

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Arrows** | Move between the focus stops inside; never out (`trap`). |
| **OK** / **Enter** | Goes to the focused stop. |
| **Back** / **Escape** | Left over by the content: closes it with `"back"` unless `closeOnBack` is `false`. A field that is editing takes it first. |

When it opens, focus goes to the first focus stop inside it (or the one with `autofocus`); when it closes, back to the node that had it, if focus is still inside. Nested dialogs stack: Back closes the top one.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, presses and hover reach the dialog's content only: the dialog is modal. A press on the scrim, or anywhere outside the panel, calls `onPressOutside` (closing it unless `closeOnPressOutside` is `false`); without a scrim, the app still takes no press while it is open.

The scrim holds every pointer gesture over the app, from the moment the dialog opens to the end of its exit:

- **Nothing behind is pressed.** The press that closes the dialog ends there: its click, and a drag that follows it, reach nothing behind it, even though the dialog is gone (or leaving) by the time the button comes up. A press lands in the layer it went down on.
- **No hover and no cursor** behind it, **no right click** (a right click on the scrim neither closes the dialog nor opens a menu behind it), and **no wheel, drag or swipe**: the screen behind keeps its scroll, while the dialog is open and after it closes.
- **While it leaves**, the panel lets the pointer through but the scrim still holds it, so a second click as it fades presses nothing either.
- **Stacked layers.** A press on the topmost scrim reaches only the layers above it: a dialog over a sheet closes alone, and the sheet stays until a press on its own scrim.

A [Popover](/base/popover) has no scrim and is not modal: a press outside closes it and goes on to what is under it.

`Layer` does the same for an overlay of your own once it has a `scrim` (`"#00000000"` for a modal layer that does not dim).

## Touch

The same as the mouse: a tap inside goes to the content, a tap outside closes it, and a swipe on a `ScrollBody` scrolls it. With [drag to close](#drag-to-close), a finger drags the pill down to close it, as the mouse does.

## Accessibility

On open the `title` and `description` are spoken, after what is being said (`urgent`: at once). Focus moves in and comes back; nothing behind takes focus or the pointer meanwhile. Give a `ScrollBody` a `label`.

## Adapters

Two optional parts of `HostAdapter` (see [Host components](/base/host#overlays)): `Overlay`, a layer above the app at stage coordinates, with `layer`, `inert`, `onMount` and `onPressOutside`; and `FocusScope`, a box that hands the keys left over inside it to `onKeyDown`, keeps the arrows in with `trap`, and reports `onFocusWithin`. `viewport()` gives the stage's size, `activeNode()` the focused node and `hasFocusable(node)` whether a part has anything to focus. Without `Overlay` a dialog draws nothing; without `FocusScope` it draws, but the arrows can leave it and Back goes on to the app.

`@tv-ui/adapter-solidtv` ships them as opt-in modules:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay, focusScope]);
```

`overlay` draws each layer as a child of the root node, above the app (a z-index of 100000 plus `layer`), and keeps an `inert` one out of the pointer's way. `focusScope` handles the keys on the focus path, with Back keys (webOS `GoBack`, Tizen `XF86Back`) mapped to `"Back"`, and reads the stage's size from the renderer. With `HostProvider`, use `extendAdapter(solidtv, overlay, focusScope)`.

## Theme tokens

None.
