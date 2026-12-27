---
title: Switch
description: A styled on and off switch.
group: Component
order: 22
---

`Switch` is a labelled on/off control for settings screens: the label, then a pill-shaped track whose knob slides right when the switch is on. It is built on the base [`createToggle`](/base/toggle) and [Button](/base/button).

## Import

```tsx
import { Switch } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/switch/usage"></tv-preview>

```tsx
<Switch
  label="Autoplay next episode"
  defaultPressed
  onPressedChange={(on) => settings.setAutoplay(on)}
/>;
```

Controlled:

<tv-preview name="component/switch/controlled"></tv-preview>

```tsx
const [subtitles, setSubtitles] = createSignal(false);

<Switch
  label="Subtitles"
  pressed={subtitles()}
  onPressedChange={setSubtitles}
/>;
```

A settings column:

<tv-preview name="component/switch/settings"></tv-preview>

```tsx
<List orientation="vertical" autofocus>
  <Switch label="Autoplay" defaultPressed />
  <Switch label="Subtitles" />
  <Switch label="Audio description" disabled />
</List>;
```

A `description` is a muted line under the label; in a switch with a `width` it wraps to two lines beside the track:

<tv-preview name="component/switch/descriptions"></tv-preview>

```tsx
<List orientation="vertical" autofocus>
  <Switch
    label="Audio description"
    description="A voice tells what happens"
    width={560}
    justify="space-between"
  />
  <Switch
    label="Data saver"
    description="Smaller pictures"
    width={560}
    justify="space-between"
  />
</List>;
```

## Props

Every [base Button](/base/button) prop except `children`, `onPress` and `label` is accepted, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Text beside the track, also announced with the state. With a `width` it takes the room the track leaves, so the track stands at the row's end, and wraps to two lines, then is cut. |
| `description` | `string` | | A muted line under the label, also announced. With a `width` it wraps to two lines in the room the track leaves, then is cut. |
| `icon` | `(size: number) => Element` | | Draws an icon or a small picture before the label, `size` high and wide (`md.lineHeight`). Not announced. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How focus shows: `"fill"` turns the row to `colors.focus` with its label in `colors.focusForeground`; `"ring"` draws the `focus.ringWidth` ring in `colors.ring` outside it, against its edge (`focus.ringOffset` away when the theme sets one). |
| `pressed` | `boolean` | | Controlled state: on when true. |
| `defaultPressed` | `boolean` | `false` | Initial state when uncontrolled. |
| `onPressedChange` | `(pressed: boolean) => void` | | Called with the next state on every press. |
| `disabled` | `boolean` | `false` | 40% opacity, ignores Enter, hover and click, skipped by navigation. |

## States

| State | Look |
| --- | --- |
| off | Track `colors.muted`, knob `colors.mutedForeground` on the left. |
| on (`$pressed`) | Track `colors.primary`, knob `colors.primaryForeground` on the right. The knob slides and the track color fades over `motion.duration`. |
| `$focus` | The row gets the `colors.focus` fill, its label in `colors.focusForeground`; with `focusStyle="ring"`, a `colors.surface` fill and the `focus.ringWidth` ring in `colors.ring` outside the row. |
| `$disabled` | 40% opacity. |

## Focus and remote keys

- **Enter** flips the switch and calls `onPressedChange`.
- Use a vertical [List](/components/list) to move between switches with Up and Down.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** tints only the switch track (leaving the label row transparent); the focus stays where it is.
- **Click** flips it and calls `onPressedChange`, the same path as Enter.
- **Disabled:** a disabled switch ignores hover and click.
- **Turning it off:** the pointer is off until the app calls [`usePointer`](/base/pointer); `usePointer({ enabled: false })` or an `enabled` accessor turns it off app-wide. There is no per-component switch: only a disabled component is out of the pointer's reach.

## Accessibility

On focus the announcer reads the label and the state, for example `"Autoplay, on"` or `"Autoplay, off"`. With a `description`, it comes last: `"Audio description, off, A voice tells what happens"`.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) and theme tokens. Under `@tv-ui/adapter-solidtv`, the rounded corners and border draw through @solidtv/solid's default shaders, which the app registers at startup (`registerDefaultShaders`).

## Theme tokens

`colors.foreground`, `primary`, `primaryForeground`, `muted`, `mutedForeground`, `surface`, `ring`; `typography.fontFamily`, `sm` (description), `md` (the track height is `md.lineHeight`, its width twice that); `spacing.xs`, `sm`, `md`; `radius.md`, `full`; `focus.ringWidth`; `motion.duration`, `motion.easing`.
