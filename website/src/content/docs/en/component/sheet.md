---
title: Sheet
description: A styled panel that slides in from an edge of the screen, for settings, filters and menus.
group: Component
order: 28
---

`Sheet` is a panel along one edge of the screen, the whole height (or width) of it, over a dimmed app: a drawer. Use it for content that goes with the screen behind it rather than replacing it: playback settings beside the video, filters for a grid, a navigation menu, help. It has a header with a title, a body and an optional footer, like a [Dialog](/components/dialog), and it is built on the base [Sheet](/base/sheet).

On a TV the remote stays in the sheet while it is open, **Back** closes it, and focus returns to the button that opened it.

## Import

```tsx
import { Sheet, useOverlay } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/sheet/usage"></tv-preview>

```tsx
<Sheet
  title="Playback settings"
  description="Applies to this TV only."
  trigger={(d) => <Button onPress={d.open}>Settings</Button>}
>
  <List orientation="vertical" gap={16}>
    <Switch label="Autoplay next episode" defaultPressed />
    <Switch label="Autoplay previews" />
    <Switch label="Skip intros" defaultPressed />
  </List>
</Sheet>;
```

### Placement

`side` is the edge it slides in from: `"right"` (the default), `"left"`, `"top"` or `"bottom"`:

<tv-preview name="component/sheet/placement"></tv-preview>

```tsx
<List gap={24}>
  {(["left", "right", "top", "bottom"] as const).map((side) => (
    <Sheet
      side={side}
      title={`From the ${side}`}
      trigger={(d) => <Button onPress={d.open}>{side}</Button>}
    >
      <Close variant="primary">Close</Close>
    </Sheet>
  ))}
</List>;
```

### Size

`size` is its width from the left or the right (640 by default) and its height from the top or the bottom (400):

<tv-preview name="component/sheet/size"></tv-preview>

```tsx
<List gap={24}>
  <Sheet
    size={480}
    title="Narrow"
    trigger={(d) => <Button onPress={d.open}>480</Button>}
  />
  <Sheet
    size={960}
    title="Wide"
    trigger={(d) => <Button onPress={d.open}>960</Button>}
  />
  <Sheet
    side="bottom"
    size={280}
    title="Short"
    trigger={(d) => <Button onPress={d.open}>Bottom 280</Button>}
  />
</List>;
```

### Filters

A footer holds the actions; the arrows go down from the last item to it:

<tv-preview name="component/sheet/filters"></tv-preview>

```tsx
const [genres, setGenres] = createSignal<string[]>([]);

<Sheet
  title="Filter"
  trigger={(d) => <Button onPress={d.open}>Filter</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Button onPress={() => applyFilter(genres())}>Apply</Button>
    </>
  }
>
  <List orientation="vertical" gap={8}>
    {["Drama", "Comedy", "Documentary", "Kids"].map((g) => (
      <Checkbox
        label={g}
        onPressedChange={(on) =>
          setGenres((list) => (on ? [...list, g] : list.filter((x) => x !== g)))
        }
      />
    ))}
  </List>
</Sheet>;
```

### Navigation menu

A sheet from the left makes a menu for a whole app. An item closes it with `useOverlay()`:

<tv-preview name="component/sheet/navigation"></tv-preview>

```tsx
function Item(props: { children: string }) {
  const sheet = useOverlay();
  return (
    <Button
      variant="ghost"
      width={480}
      onPress={() => (navigate(props.children), sheet.close())}
    >
      {props.children}
    </Button>
  );
}

<Sheet
  side="left"
  size={560}
  title="Menu"
  closeButton={false}
  trigger={(d) => <Button onPress={d.open}>Menu</Button>}
>
  <List orientation="vertical" gap={8}>
    {["Home", "Movies", "Series", "My list", "Settings"].map((p) => (
      <Item>{p}</Item>
    ))}
  </List>
</Sheet>;
```

### Long content

A sheet's body works as a dialog's: it never runs off the screen. Its body takes the room the stage leaves it, less the margins, the padding, the header and the footer; content taller than that scrolls inside the body while the title, the × and the buttons stay where they are, as a web page's modal does. While it scrolls, the content passes under the gap to the header and through the panel's padding to its bottom edge (or to the footer), and scrolled to an end, by the keys, the wheel, a drag or a fling alike, it rests just the padding in from it. You set nothing for it. With controls in the body (rows of settings, a list of choices), **Up** and **Down** keep their own order and the body scrolls each focused control into view, its ring whole. With text alone, the body becomes one focus stop that **Down** and **Up** scroll a step at a time, then hand on to the footer. The wheel and the trackpad scroll it by pixels, a mouse or a finger drags it and it glides on, and its scroll bar sits in the panel's padding at the right, never over the content (a TV shows a thin thumb there). A List in the body is scrolled by the body: give it no height of its own.

With `bodyHeight`, the body is always that tall and scrolls what is longer in the same way, here a text by **Up** and **Down**, the wheel and a drag:

<tv-preview name="component/sheet/help"></tv-preview>

```tsx
<Sheet
  title="Remote control help"
  bodyHeight={720}
  trigger={(d) => <Button onPress={d.open}>Help</Button>}
>
  <Box direction="column" gap={24}>
    {keys.map(([key, text]) => (
      <Box direction="column" gap={4}>
        <Text>{key}</Text>
        <Text width={540}>{text}</Text>
      </Box>
    ))}
  </Box>
</Sheet>;
```

### A form

<tv-preview name="component/sheet/form"></tv-preview>

```tsx
<Sheet
  size={760}
  title="Add a profile"
  trigger={(d) => <Button onPress={d.open}>Add profile</Button>}
  footer={
    <>
      <Close>Cancel</Close>
      <Close variant="primary">Add</Close>
    </>
  }
>
  <List orientation="vertical" gap={24}>
    <Input label="Name" placeholder="Who is watching?" width={680} />
    <Switch label="Kids profile" />
  </List>
</Sheet>;
```

### Options

`scrim={false}` leaves the app undimmed (it still takes no pointer), `closeOnPressOutside={false}` ignores a press outside, `animated={false}` shows it without sliding:

<tv-preview name="component/sheet/options"></tv-preview>

```tsx
<List gap={24}>
  <Sheet
    scrim={false}
    title="No scrim"
    trigger={(d) => <Button onPress={d.open}>No scrim</Button>}
  />
  <Sheet
    closeOnPressOutside={false}
    title="Outside press ignored"
    trigger={(d) => <Button onPress={d.open}>Keep on outside press</Button>}
  />
  <Sheet
    animated={false}
    title="No slide"
    trigger={(d) => <Button onPress={d.open}>No animation</Button>}
  />
</List>;
```

### Motion

From a side it comes in over 300 ms on `[0.05, 0.7, 0.1, 1]`, fast at first and slowing into place, and out over 200 ms on `[0.3, 0, 0.8, 0.15]`, slow at first and speeding off its edge. Its scrim (`colors.sheetOverlay`, black at 60% unless the theme sets it, lighter than a dialog's so the app beside it still reads) fades over 200 ms `"ease-in-out"` each way. Only `x` or `y` and the scrim's opacity move, which an old TV draws without laying anything out. A theme can set its own in `motion.sheet` (the desktop themes: 250 ms `"ease-out"` both ways); `animated={false}` shows it at once, and under reduced motion it only fades. Docked at the bottom by drag to close, it moves as a dialog does (below). The first button uses the default motion, the second a theme whose `motion.sheet` slides evenly both ways:

<tv-preview name="component/sheet/motion"></tv-preview>

```tsx
const even = { duration: 300, easing: "ease-out" } as const;

<List gap={24}>
  <Sheet
    side="left"
    title="Default motion"
    trigger={(d) => <Button onPress={d.open}>Default</Button>}
  />
  <ThemeProvider
    theme={{
      ...darkTheme,
      motion: { ...darkTheme.motion, sheet: { enter: even, exit: even } },
    }}
  >
    <Sheet
      side="left"
      title="Even"
      trigger={(d) => <Button onPress={d.open}>Even</Button>}
    />
  </ThemeProvider>
  <Sheet
    side="left"
    animated={false}
    title="None"
    trigger={(d) => <Button onPress={d.open}>None</Button>}
  />
</List>;
```

### Drag to close

`drag={dragToClose()}`, from `@tv-ui/component/dialog/drag`, turns a sheet into a bottom sheet on a touch screen (a coarse main pointer) or with a mouse (a fine pointer), whatever its `side`: it slides up from the bottom across the full width in 200 ms (the theme's `motion`, not the 300 ms of a side sheet) with a pill at its top, follows a finger or the mouse that drags the pill down, and closes when let go far enough down or flicked down fast; otherwise it springs back. On a TV with only its remote it stays on its side. The options are the [Dialog's](/components/dialog#drag-to-close). With the adapter's `pointerTarget` extension the title region drags it too ([The title region](/components/dialog#the-title-region)). The preview passes `touch: true` so the touch look shows on any screen:

<tv-preview name="component/sheet/drag"></tv-preview>

```tsx
import { dragToClose } from "@tv-ui/component/dialog/drag";

<Sheet
  title="Audio and subtitles"
  drag={dragToClose()}
  trigger={(d) => <Button onPress={d.open}>Audio</Button>}
>
  <List orientation="vertical" gap={16}>
    <Switch label="Subtitles" defaultPressed />
    <Switch label="Audio description" />
  </List>
</Sheet>;
```

## Props

Every [base Sheet](/base/sheet#props) prop is accepted (`side`, `size`, `open`, `defaultOpen`, `onOpenChange`, `trigger`, `closeOnBack`, `closeOnPressOutside`, `onBeforeClose`, `onClose`, `trap`, `restoreFocus` and the panel's box props), with these additions:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `"left" \| "right" \| "top" \| "bottom"` | `"right"` | The edge it slides in from. |
| `size` | `number` | `640`, `400` | Width (left, right) or height (top, bottom). |
| `title` | `string` | | The heading; also announced. In the theme's title weight (`typography.weight.title`, 600 in the kit's themes, once the app loads that face). |
| `description` | `string` | | Text under the title, over the panel's whole inner width (only the title makes room for the × button); also announced. |
| `titleAlign` | `"start" \| "center"` | `"start"` | Where the header's title and description sit; `"center"` centers them across the full header width. |
| `headerFade` | `HeaderFade` | | Fades a body that scrolls out a little below the header: `headerFade()` from `@tv-ui/component/dialog/header-fade` (see [A gap under the title](/components/dialog#a-gap-under-the-title)). Read once. |
| `icon` | `Element` | | Before the title. |
| `children` | `Element` | | The body. |
| `footer` | `Element` | | Buttons along the bottom. |
| `footerAlign` | `"start" \| "center" \| "end"` | `"end"` | Where the footer's buttons sit. |
| `closeButton` | `boolean` | `true` | A × button in the header. |
| `closeLabel` | `string` | `"Close"` | What the × button announces. |
| `bodyHeight` | `number` | the room the stage leaves | The body's height: longer content scrolls in it, its controls each brought into view, text alone as one focus stop. Without it the body is as tall as its content, at most the room the stage leaves. |
| `bodyLabel` | `string` | `title` | What the scrolling body announces. |
| `scrim` | `boolean` | `true` | Dims the app behind it. |
| `animated` | `boolean` | `true` | `false`: no slide. |
| `drag` | `DialogDrag` | | Drag to close on a touch screen or with a mouse: `dragToClose()` from `@tv-ui/component/dialog/drag` (see [Drag to close](#drag-to-close)). Read once. |

## States

| State | Look |
| --- | --- |
| opening | Slides in from its edge over 300 ms, slowing into place (or on the theme's `motion.sheet.enter`), the scrim fading in. Under reduced motion it only fades. |
| open | A panel filled `colors.surface`, with a 2px `colors.border` edge, `spacing.lg` padding, over the app dimmed by `colors.sheetOverlay` (else `colors.overlay`; docked at the bottom, `colors.overlay`). |
| closing | Slides out over 200 ms, speeding off its edge (or on `motion.sheet.exit`), the scrim fading out; focus has already gone back, and it takes no key or press meanwhile. |
| dragged | With drag to close: follows the finger down, then closes or springs back. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **OK** / **Enter** | Presses the focused item. |
| **Up** / **Down** | Moves through the header, the body and the footer. |
| **Left** / **Right** | Moves within a row (the footer), never out of the sheet. |
| **Back** / **Escape** | Closes it, unless `closeOnBack` is `false` or `onBeforeClose` refuses. |

When it opens, focus goes to its first item; when it closes, back to the trigger.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks what is under the pointer inside the sheet, a click focuses and presses, the wheel, the trackpad, a drag and its scroll bar scroll a scrolling body (never the app behind the sheet), and a click on the dimmed app closes it (unless `closeOnPressOutside` is `false`) and presses nothing there. The app takes no hover, no cursor, no right click and no press while it is open or leaving; a dialog opened over the sheet closes alone on a click on its own scrim.

## Touch

A tap presses, a tap outside closes, a swipe scrolls a scrolling body. With [drag to close](#drag-to-close), the sheet is a bottom sheet with a pill: drag it down to close.

## Accessibility

Opening announces the title and the description, then the focused item announces itself. The rest of the app is out of reach until it closes.

## Adapters

Like [Dialog](/components/dialog#adapters): `Overlay` and `FocusScope`, the `overlay` and `focusScope` modules of `@tv-ui/adapter-solidtv`.

## Theme tokens

`colors.surface`, `surfaceForeground`, `mutedForeground`, `border`, `ring`, `muted`, `overlay`, `sheetOverlay` (optional); `typography.fontFamily`, `sm`, `md`, `lg`; `spacing.xs`, `sm`, `md`, `lg`; `radius.sm`, `full`; `focus.ringWidth`, `scale`; `motion.duration`, `easing`, `sheet` (optional).
