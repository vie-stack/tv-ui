---
title: ProfilePicker
description: The "Who's watching?" screen.
group: Block
order: 52
---

`ProfilePicker` is the screen an app opens with when an account has several viewers: a heading over a row of round avatars with names, and an optional Add tile. An avatar shows the profile's picture, or its initials on its color.

## Import

```tsx
import { ProfilePicker, initials } from "@tv-ui/block/profile-picker";
```

## Usage

<tv-preview name="block/profile-picker/usage"></tv-preview>

```tsx
<ProfilePicker
  selected={lastProfileId}
  profiles={[
    { id: "alex", name: "Alex", color: "#2563ebff" },
    { id: "sam", name: "Sam Rivera", color: "#16a34aff" },
    { id: "kids", name: "Kids", note: "Kids profile" },
  ]}
  onSelect={(profile) => signIn(profile)}
  onAdd={() => navigate("/profiles/new")}
/>;
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `profiles` | `readonly Profile[]` | required | `{ id, name, image?, color?, note? }` per profile. |
| `onSelect` | `(profile: Profile) => void` | required | Enter on a profile. |
| `title` | `string` | `"Who's watching?"` | Heading. |
| `onAdd` | `() => void` | | Shows an Add tile after the profiles. |
| `addLabel` | `string` | `"Add profile"` | |
| `selected` | `Profile["id"]` | the first | The profile that takes focus first. |
| `avatarSize` | `number` | `200` | On a stage too narrow for the row (a phone held upright), the avatars shrink and the gaps narrow so the row fits. |
| `width` | `number` | the stage's width | `useViewport()`: 1920 on a TV, the window's on a desktop app that grows its stage. |
| `height` | `number` | the stage's height | `useViewport()`: 1080 on a TV. |

`initials(name)` gives up to two initials: `"Sam Rivera"` is `"SR"`.

## States

| State | Look |
| --- | --- |
| `$focus` | The avatar draws the ring, around it with no gap (`imageRing`). No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| No image | Initials on `color` (default `colors.secondary`). |

## Focus and remote keys

- The screen starts on `selected` (or the first profile).
- **Left / Right** move between profiles and the Add tile; **Enter** picks.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a profile dims its avatar a step and a click or a tap on its avatar or its name focuses it and calls `onSelect` (or `onAdd` on the add tile). The tile is one focusable, the ring around the avatar only; the mouse over it turns the name the theme's link color (`linkHoverColor`: `colors.linkHover`, else `colors.ring`), a finger and the remote's focus never.

## Accessibility

Each avatar announces the name and its note: "Kids, Kids profile".

## Theme tokens

`colors.secondary`, `muted` (Add tile), `foreground`, `mutedForeground`, `ring`; `typography.lg` (×1.6 for the heading and initials), `md`, `sm`; `spacing.sm`, `md`, `lg`, `xl`; `radius.full`; `focus.scale`, `focus.ringWidth`; `motion`.
