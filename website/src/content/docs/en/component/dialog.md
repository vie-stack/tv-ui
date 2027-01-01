---
title: Dialog
description: A styled modal panel over the app, with a title, a body and buttons.
group: Component
order: 26
---

`Dialog` is a panel in the middle of the screen, over a dimmed app: a title and a description, any content, and buttons along the bottom. Use it for a short task the user must finish or leave before going on: renaming a device, a form, terms to accept, a choice that needs an explanation. It is built on the base [Dialog](/base/dialog), in the theme's look.

On a TV a dialog owns the remote while it is open. Focus moves into it, the arrows cannot leave it, **Back** closes it and focus returns to the button that opened it. A mouse or a touch reaches every button in it, and a press on the dimmed app outside closes it.

## Import

```tsx
import { Dialog, useOverlay } from "@tv-ui/component";
```

Dialogs draw on a layer above the app and keep the remote inside them, which the adapter provides as two opt-in modules (see [Adapters](#adapters)). An app that uses no overlay does not ship them.

## Usage

`trigger` draws what opens it, in place; `footer` holds the buttons. A button inside closes the dialog through `useOverlay()`:

<tv-preview name="component/dialog/usage"></tv-preview>

```tsx
function Close(props: { children: string; variant?: "primary" | "secondary" }) {
  const dialog = useOverlay();
  return (
    <Button
      variant={props.variant ?? "secondary"}
      onPress={() => dialog.close()}
    >
      {props.children}
    </Button>
  );
}

<Dialog
  title="Sign out of this TV?"
  description="Your profiles and downloads stay on your account."
  trigger={(d) => <Button onPress={d.open}>Sign out</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Close variant="primary">Sign out</Close>
    </>
  }
/>;
```

Focus goes to the first focusable part of the dialog: the first field of the body, else the first button. Give a button `autofocus` to start on it. **Up** and **Down** move between the header, the body and the footer.

### Sizes

`size` sets the width from a scale made for a TV: `"sm"` (640), `"md"` (880, the default) or `"lg"` (1200). `width` sets any other; the height follows the content, cut down to fit the screen:

<tv-preview name="component/dialog/sizes"></tv-preview>

```tsx
<List gap={24}>
  <Dialog
    size="sm"
    title="Small"
    trigger={(d) => <Button onPress={d.open}>sm</Button>}
  />
  <Dialog
    size="md"
    title="Medium"
    trigger={(d) => <Button onPress={d.open}>md</Button>}
  />
  <Dialog
    size="lg"
    title="Large"
    trigger={(d) => <Button onPress={d.open}>lg</Button>}
  />
</List>;
```

### A form

The body is any content. Fields, switches and lists in it work as anywhere else; the arrows go from the last field to the footer:

<tv-preview name="component/dialog/form"></tv-preview>

```tsx
const [name, setName] = createSignal("Living room");

<Dialog
  title="Rename this TV"
  description="Other devices show this name."
  trigger={(d) => <Button onPress={d.open}>Rename</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Close variant="primary">Save</Close>
    </>
  }
>
  <List orientation="vertical" gap={24}>
    <Input label="Name" value={name()} onValueChange={setName} width={800} />
    <Switch label="Show on the home screen" defaultPressed />
  </List>
</Dialog>;
```

### Icon

`icon` goes before the title: a status mark, a picture:

<tv-preview name="component/dialog/icon"></tv-preview>

```tsx
<Dialog
  title="Connection lost"
  description="The stream will resume when the network is back."
  icon={<StatusMark glyph="!" color="#f59e0bff" />}
  trigger={(d) => <Button onPress={d.open}>Show</Button>}
  footer={<Close variant="primary">OK</Close>}
/>;
```

### Scrolling content

A dialog never runs off the screen. Its body takes the room the stage leaves it, less the margins, the padding, the header and the footer; content taller than that scrolls inside the body while the title, the × and the buttons stay where they are, as a web page's modal does. While it scrolls, the content passes under the gap to the header and through the panel's padding to its bottom edge (or to the footer), and scrolled to an end, by the keys, the wheel, a drag or a fling alike, it rests just the padding in from it (docked at the bottom too: the rounded corners it runs past the screen's edge never take from that padding). You set nothing for it. With controls in the body (rows of settings, a list of choices), **Up** and **Down** keep their own order and the body scrolls each focused control into view, its ring whole. With text alone, the body becomes one focus stop that **Down** and **Up** scroll a step at a time, then hand on to the footer. The wheel and the trackpad scroll it by pixels, a mouse or a finger drags it and it glides on, and its scroll bar sits in the panel's padding at the right, never over the content (a TV shows a thin thumb there). A List in the body is scrolled by the body: give it no height of its own.

For a body of a set height, use `bodyHeight`: the body is always that tall and scrolls what is longer, in the same way. Controls in it keep their own order, and each comes into view as it takes the focus. Text alone (long terms, release notes) is one focus stop: **Down** and **Up** scroll it, then move on to the footer at the end; the mouse wheel and a drag scroll it too, and a thumb shows how far you are. It is text to read, not a control: the mouse over it shows the page's own cursor and no hover look, even while it holds the focus:

<tv-preview name="component/dialog/scrolling"></tv-preview>

```tsx
<Dialog
  title="Terms of use"
  bodyHeight={420}
  bodyLabel="Terms of use, press Down to read on"
  trigger={(d) => <Button onPress={d.open}>Read the terms</Button>}
  footer={
    <>
      <Close>Decline</Close>
      <Close variant="primary">Accept</Close>
    </>
  }
>
  <Text width={760}>{terms}</Text>
</Dialog>;
```

### Closing

By default **Back** (or **Escape**), the × button and a press outside close the dialog. `closeOnBack` and `closeOnPressOutside` turn the last two off, `closeButton={false}` drops the ×, and `scrim={false}` leaves the app undimmed (it still takes no pointer while the dialog is open):

<tv-preview name="component/dialog/dismissal"></tv-preview>

```tsx
<List gap={24}>
  <Dialog
    title="Back only"
    closeOnPressOutside={false}
    trigger={(d) => <Button onPress={d.open}>No outside press</Button>}
  />
  <Dialog
    title="Use the button"
    closeOnBack={false}
    closeOnPressOutside={false}
    closeButton={false}
    trigger={(d) => <Button onPress={d.open}>Button only</Button>}
    footer={<Close variant="primary">Done</Close>}
  />
  <Dialog
    title="No scrim"
    scrim={false}
    trigger={(d) => <Button onPress={d.open}>No scrim</Button>}
  />
</List>;
```

Keep at least one way out: on a remote, a dialog that ignores Back must have a button that closes it.

### Unsaved changes

`onBeforeClose(reason)` runs before every close, with why: `"back"` (Back or Escape), `"outside"` (a press outside), `"dismiss"` (the × button) or `"close"` (a button calling `close()`); return `false` to keep the dialog open, for example to ask about changes first:

<tv-preview name="component/dialog/unsaved"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);
const [dirty, setDirty] = createSignal(false);
const [asking, setAsking] = createSignal(false);

<>
  <Dialog
    open={open()}
    onOpenChange={setOpen}
    onBeforeClose={(reason) => {
      if (reason === "close" || !dirty()) return true;
      setAsking(true);
      return false;
    }}
    title="Edit profile"
  >
    <Input label="Display name" onValueChange={() => setDirty(true)} />
  </Dialog>
  <AlertDialog
    open={asking()}
    onOpenChange={setAsking}
    title="Discard your changes?"
    confirmLabel="Discard"
    variant="danger"
    onConfirm={() => setOpen(false)}
  />
</>;
```

### Nested dialogs

A dialog can open another. The newer one is drawn above; **Back** closes the top one first and focus returns into the one below:

<tv-preview name="component/dialog/nested"></tv-preview>

```tsx
<Dialog
  title="Settings"
  trigger={(d) => <Button onPress={d.open}>Settings</Button>}
  footer={
    <>
      <Dialog
        size="sm"
        title="Advanced"
        trigger={(d) => <Button onPress={d.open}>Advanced…</Button>}
        footer={<Close variant="primary">Back</Close>}
      />
      <Close variant="primary">Done</Close>
    </>
  }
/>;
```

### Controlled

`open` and `onOpenChange(open, reason)` put the app in charge, for a dialog that opens from anywhere (a timer, a message) or closes when work is done. Without `trigger` the dialog draws nothing in place:

<tv-preview name="component/dialog/controlled"></tv-preview>

```tsx
const [open, setOpen] = createSignal(false);

<>
  <Button
    onPress={() => {
      setOpen(true);
      checkForUpdates().then(() => setOpen(false));
    }}
  >
    Check for updates
  </Button>
  <Dialog
    open={open()}
    onOpenChange={setOpen}
    title="Checking for updates…"
    description="This closes when the check is done."
  />
</>;
```

### Motion

The dialog fades in and grows from 96% to its size over the theme's `motion` (200 ms, ease-out), and the scrim (`colors.overlay`, black at 80% unless the theme sets it) fades in in the same time, the panel's opacity ahead of it so that a light panel never goes dark on the way; closing runs the same in reverse (200 ms, back to 96% as it fades, the panel's opacity behind the scrim's), and the dialog takes no key or press while it leaves. `entrance` picks `"scale"` (the default), `"fade"`, `"slide"` (down a little as it fades) or `"none"`; `animated={false}` shows it at once:

<tv-preview name="component/dialog/motion"></tv-preview>

```tsx
<List gap={24}>
  <Dialog
    entrance="scale"
    title="Scale"
    trigger={(d) => <Button onPress={d.open}>scale</Button>}
  />
  <Dialog
    entrance="fade"
    title="Fade"
    trigger={(d) => <Button onPress={d.open}>fade</Button>}
  />
  <Dialog
    entrance="slide"
    title="Slide"
    trigger={(d) => <Button onPress={d.open}>slide</Button>}
  />
  <Dialog
    animated={false}
    title="None"
    trigger={(d) => <Button onPress={d.open}>none</Button>}
  />
</List>;
```

When the user asks for reduced motion (the platform's setting, or a theme with `motion.reduced`), every entrance only fades: nothing moves or grows. On slow TVs, pass a theme with a `motion.duration` of `0` to show dialogs at once.

### A gap under the title

A body taller than its room scrolls up to the title's edge. Give the dialog `headerFade={headerFade()}`, from `@tv-ui/component/dialog/header-fade`, and the content fades out a little below the title instead, so nothing comes near it while it scrolls. The fade comes in with the first pixels of the scroll: at its top the content stands where it stood, with no second gap and nothing washed out, and a body that fits draws nothing more. A control the keys move to stops clear of it. `height` is how long the fade is (default the theme's `spacing.lg + spacing.sm`, 28 CSS pixels on a phone), `gap` how much of the room under the header it takes (default `spacing.sm`, at most that room) and `color` the panel's color where it is not `colors.surface`. An `AlertDialog` and a `Sheet` take it too. It is its own module: a dialog without it ships none of it:

<tv-preview name="component/dialog/headerGap"></tv-preview>

```tsx
import { headerFade } from "@tv-ui/component/dialog/header-fade";

<Dialog
  title="Settings"
  headerFade={headerFade()}
  trigger={(d) => <Button onPress={d.open}>Settings</Button>}
>
  <SettingsRows />
</Dialog>;
```

`Fade`, from the same module, is that fade for a page of your own that scrolls under a bar: laid over the page's edge (`edge="bottom"` for its foot), it takes the page's background as `color` and, as `past`, how far the page has scrolled beyond that edge.

### Height changes

Give it `resize={dialogResize()}`, from `@tv-ui/component/dialog/resize`, and when its content grows or shrinks while it is open (a switch that shows more, a tab with other fields, a message that comes or goes), the panel eases to its new height over the theme's `motion` (200 ms, ease-out) instead of jumping: a centered dialog grows and shrinks from its middle, one docked at the bottom by drag to close from the stage's bottom. The panel clips its content while it changes, so nothing shows outside it, and only the panel lays out again in each frame, never the app behind it. Under reduced motion, and with `animated={false}` or a fixed `height`, it takes the new height at once. It is its own module: a dialog without it ships none of it (`dialogResize({ motion })` eases on another motion):

<tv-preview name="component/dialog/resize"></tv-preview>

```tsx
import { dialogResize } from "@tv-ui/component/dialog/resize";

const [details, setDetails] = createSignal(false);

<Dialog
  title="Download quality"
  resize={dialogResize()}
  trigger={(d) => <Button onPress={d.open}>Quality</Button>}
>
  <List orientation="vertical" gap={16}>
    <Switch
      label="Show details"
      pressed={details()}
      onPressedChange={setDetails}
    />
    {details() && <Text>High uses about 1.4 GB an hour.</Text>}
  </List>
</Dialog>;
```

### Drag to close

On a touch screen a dialog can work like a phone's bottom sheet. Give it `drag={dragToClose()}` from `@tv-ui/component/dialog/drag`: on a touch screen (a coarse main pointer, `(pointer: coarse)`) it docks at the bottom of the stage across its full width, slides up from it in 200 ms, and shows a slim pill at its top, in place of the top padding: two `spacing.xs` below the edge and half of one above the title, so the title sits right under it with the same space above the pill as between the pill and the title's letters. The pill scales with the theme's `spacing.xs` (`36×4` in compact desktop themes, `72×8` in 1080p/phone themes). The panel follows a finger that drags its top strip down; let go past `distance` (120 CSS pixels: `120` in compact desktop themes, `240` on a phone's 2× stage), or flick it down fast, and it slides down over 220 ms and closes (`reason` `"dismiss"`); let go sooner and it springs back over 250 ms. A tap or click on the pill closes it too, sliding down when animated. With a mouse (a fine pointer, `(any-pointer: fine)`) the dialog stays centered with the slim pill at its top: the mouse drags it down the same way, sliding downward while fading out as it closes. On a TV with only its remote nothing changes.

The preview passes `touch: true` so the touch look shows on any screen; drag the pill with the mouse or a finger. An app leaves `touch` out:

<tv-preview name="component/dialog/drag"></tv-preview>

```tsx
import { dragToClose } from "@tv-ui/component/dialog/drag";

<Dialog
  title="Continue on your phone?"
  description="Drag the pill down to close."
  drag={dragToClose()}
  trigger={(d) => <Button onPress={d.open}>Open</Button>}
  footer={<Close variant="primary">Continue</Close>}
/>;
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `touch` | `boolean` | `(pointer: coarse)` | Whether to dock with the pill. Read once. |
| `pointer` | `boolean` | `(any-pointer: fine)`, or `touch` | Whether to show the pill on the centered dialog, for the mouse. Read once. |
| `distance` | `number` | `30 × spacing.xs` (`120` desktop, `240` TV/phone) | How far down, in stage pixels, a drag closes it when let go. |
| `label` | `string` | `"Close"` | What the pill announces; **OK** on it closes. |
| `color` | `Color` | `colors.border` | The pill's color. |
| `focusColor` | `Color` | the focus fill | The pill's color while its strip has the focus. |
| `pill` | `{ width?: number; height?: number; radius?: number }` | `9 × spacing.xs` by `spacing.xs` (`36×4` desktop, `72×8` TV/phone); `radius` half the height, at most the theme's `radius.full` | The pill's size and corner radius in stage pixels: a theme with square corners (`radius.full` 0) gets a square pill. |
| `elastic` | `boolean` | `false` | The scrim fades with the panel as it is dragged down and comes back with it, and a docked panel gives a little upwards, as a phone's own sheets do. Without it the scrim stays until the dialog closes. |
| `onScrim` | `(left: number, motion: Motion) => void` | | With `elastic`: told how much of the scrim is left (1 to 0) as a drag changes it, for what an app dims itself. |

With a mouse and no touch screen (`touch: false, pointer: true` here, so it shows on any screen):

<tv-preview name="component/dialog/dragDesktop"></tv-preview>

### The title region

With the adapter's `pointerTarget` extension (`@tv-ui/adapter-solidtv/pointer-target` or `@tv-ui/adapter-viestack/pointer-target`), the title region (the header's box: icon, title and description) drags the dialog too, like the pill: the cursor is `grab` over it and `grabbing` while it drags, and the same distance or flick closes it. A tap there closes nothing (only the pill's tap does). The header's buttons and fields keep their own press and cursor: a press on the × is the ×'s. It is for the pointer only: a key never reaches it, and the focus does not stop there. Without the extension only the pill drags.

```tsx
import { pointerTarget } from "@tv-ui/adapter-solidtv/pointer-target";

const { render } = createRendererWith([overlay, pointerTarget]);
```

The drag is its own module: an app that does not import `@tv-ui/component/dialog/drag` ships none of it. Focus works as without it: it moves into the dialog's content (not the pill) when it opens, and back to the trigger as it starts closing, so nothing that is leaving keeps the focus. Under reduced motion the drag still follows the finger, but the dialog closes and springs back at once.

### Centered title

`titleAlign="center"` centers the title and description across the full header width, each line on its own, so a long description wraps into centered lines (when `closeButton` is shown without an `icon`, a matching spacer balances the × button on the title's left; the description runs under both). It pairs naturally with `drag={dragToClose()}`:

<tv-preview name="component/dialog/centeredTitle"></tv-preview>

```tsx
import { dragToClose } from "@tv-ui/component/dialog/drag";

<Dialog
  title="Display settings"
  description="Balanced across the full header width."
  titleAlign="center"
  drag={dragToClose()}
  trigger={(d) => <Button onPress={d.open}>Open</Button>}
  footer={<Close variant="primary">Done</Close>}
/>;
```

### Styling

Box props on the dialog style its panel: `color`, `radius`, `padding`, `border`:

<tv-preview name="component/dialog/styling"></tv-preview>

```tsx
const theme = useTheme();

<Dialog
  title="Now playing on your phone"
  color={theme.colors.secondary}
  radius={4}
  padding={64}
  trigger={(d) => <Button onPress={d.open}>Open</Button>}
/>;
```

## Props

Every [base Dialog](/base/dialog#props) prop is accepted (`open`, `defaultOpen`, `onOpenChange`, `trigger`, `closeOnBack`, `closeOnPressOutside`, `onBeforeClose`, `onClose`, `trap`, `width`, `height`, `x`, `y`, `top`, `margin`, `entrance`, `restoreFocus` and the panel's box props), with these additions and changes:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | | The heading, in the theme's `lg` type and title weight (`typography.weight.title`, 600 in the kit's themes, once the app loads that face); also announced. A long one wraps in the room the icon and the × leave, never under the ×. |
| `description` | `string` | | Text under the title, muted, over the panel's whole inner width (only the title makes room for the × button); also announced. |
| `titleAlign` | `"start" \| "center"` | `"start"` | Where the header's title and description sit; `"center"` centers them across the full header width. |
| `headerFade` | `HeaderFade` | | Fades a body that scrolls out a little below the header: `headerFade()` from `@tv-ui/component/dialog/header-fade` (see [A gap under the title](#a-gap-under-the-title)). Read once. |
| `icon` | `Element` | | Before the title. |
| `children` | `Element` | | The body. |
| `footer` | `Element` | | Buttons along the bottom, in a row the arrows move through. |
| `footerAlign` | `"start" \| "center" \| "end"` | `"end"` | Where the footer's buttons sit. |
| `closeButton` | `boolean` | `true` | A × button in the header. |
| `closeLabel` | `string` | `"Close"` | What the × button announces. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Width 640, 880 or 1200; `width` wins. |
| `bodyHeight` | `number` | the room the stage leaves | The body's height: longer content scrolls in it, its controls each brought into view, text alone as one focus stop. Without it the body is as tall as its content, at most the room the stage leaves. |
| `bodyLabel` | `string` | `title` | What the scrolling body announces on focus. |
| `scrim` | `boolean` | `true` | Dims the app behind it. |
| `animated` | `boolean` | `true` | `false`: no entrance or exit (and with `resize`, a new height at once). |
| `entrance` | `"scale" \| "fade" \| "slide" \| "none"` | `"scale"` | How it comes in; only a fade under reduced motion. |
| `drag` | `DialogDrag` | | Drag to close on a touch screen or with a mouse: `dragToClose()` from `@tv-ui/component/dialog/drag` (see [Drag to close](#drag-to-close)). Read once. |

`useOverlay()`, called inside the dialog, returns `{ close(reason?) }`: a button closes the dialog around it without a signal of its own.

## States

| State | Look |
| --- | --- |
| closed | Nothing drawn but the `trigger`. |
| opening | Fades in and grows from 96% (or slides) over the theme's `motion.duration`, the scrim fading in with it. With drag to close on a touch screen it slides up from the bottom instead; under reduced motion it only fades. |
| open | A panel filled `colors.surface`, 2px `colors.border` border, `radius.lg` corners, `spacing.lg` padding, over the app dimmed by `colors.overlay` (black at 80% unless the theme sets it; 70% in the desktop themes). |
| resizing | With `resize`, its content grew or shrank: the panel eases to the new height over `motion.duration`, clipping its content meanwhile. |
| closing | Runs its entrance in reverse; focus has already gone back, and it takes no key or press meanwhile. |
| dragged | With drag to close: follows the finger down, then closes or springs back. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **OK** / **Enter** | Presses the focused button, edits the focused field. |
| **Up** / **Down** | Moves between the header (×), the body and the footer; inside a list or a scrolling body, moves within it first. |
| **Left** / **Right** | Moves along the footer's buttons, and within the body. |
| **Back** / **Escape** | Closes the dialog (`reason` `"back"`), unless `closeOnBack` is `false` or `onBeforeClose` refuses. A field that is editing ends editing first. |

The arrows never leave the dialog (`trap`), and nothing behind it takes focus. When it closes, focus returns to the node that had it when it opened, usually the trigger; with nested dialogs, to the dialog below.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** marks the button under the pointer, inside the dialog only; a click focuses and presses it.
- **Click** presses a button; a field starts editing.
- **Click outside** the panel closes the dialog (`reason` `"outside"`), unless `closeOnPressOutside` is `false`. That click presses nothing behind it, and a right click on the dimmed area does nothing. The app behind takes no hover, no cursor and no press while a dialog is open, with or without a scrim, nor while it leaves; a dialog over a sheet closes alone (see [Base: Mouse and pointer](/base/dialog#mouse-and-pointer)).
- **Wheel**, the trackpad and **drag** scroll a scrolling body by pixels, and its scroll bar (the app's default bar) drags it. They reach only the dialog: the screen behind it never scrolls, and the wheel over the dimmed area scrolls nothing.

## Touch

A tap presses a button or edits a field, a tap on the dimmed area outside closes the dialog, and a swipe on a scrolling body scrolls it. With [drag to close](#drag-to-close), the dialog docks at the bottom with a pill: drag it down to close.

## Accessibility

Opening announces the title and the description, after what is being said (`urgent` speaks them at once), then the focused button announces itself: `"Sign out of this TV?, Your profiles and downloads stay on your account"`, `"Cancel, button"`. The × button announces `closeLabel`. A scrolling body announces `bodyLabel` when it takes focus. Everything behind the dialog is out of reach of focus and the pointer until it closes, and focus goes back where it was.

## Adapters

A dialog needs the adapter's `Overlay` (a layer above the app) and `FocusScope` (a part of the tree that keeps the arrows and catches Back). Both are optional in `HostAdapter`: without `Overlay` a dialog draws nothing, and without `FocusScope` it draws but the arrows can leave it and Back goes to the app; `@tv-ui/adapter-solidtv` ships them as opt-in modules:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay, focusScope]);
```

Add `hover` too, for components that react to the pointer passing over them (`onHover`). The [base Dialog](/base/dialog#adapters) page has the details.

## Theme tokens

`colors.surface`, `surfaceForeground`, `mutedForeground`, `border`, `ring`, `muted`, `overlay` (optional: the scrim; black at 80% without it); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.sm`, `lg`, `full`; `focus.ringWidth`, `scale`; `motion.duration`, `easing`. The buttons are [Button](/components/button)s, with its tokens.
