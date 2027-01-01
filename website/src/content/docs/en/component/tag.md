---
title: Tag
description: Short labels for categories and status, and chips to filter, open or remove.
group: Component
order: 64
---

`Tag` is a short label: a genre, a rating, `4K`, `Live`. As a control it becomes a chip the remote can reach: a filter that is selected or not, a tag that opens its category, or a tag the user removes. It is built on the base [Tag](/base/tag).

## Import

```tsx
import { Tag } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/tag/usage"></tv-preview>

```tsx
<Box direction="row" gap={16}>
  <Tag>Drama</Tag>
  <Tag tone="primary">4K</Tag>
  <Tag tone="danger">Live</Tag>
</Box>;
```

### Tones and outline

`tone` picks the color: `"secondary"` (the default), `"primary"`, `"danger"`, `"success"`, `"warning"` or `"info"`. `outline` draws a transparent tag with a border and text in the tone's color:

<tv-preview name="component/tag/variants"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Box direction="row" gap={16}>
    <Tag tone="primary">primary</Tag>
    <Tag tone="secondary">secondary</Tag>
    <Tag tone="danger">danger</Tag>
    <Tag tone="success">success</Tag>
    <Tag tone="warning">warning</Tag>
    <Tag tone="info">info</Tag>
  </Box>
  <Box direction="row" gap={16}>
    <Tag tone="primary" outline>
      primary
    </Tag>
    <Tag tone="secondary" outline>
      secondary
    </Tag>
    {/* … */}
  </Box>
</Box>;
```

### Sizes and shape

`size` is `"md"` (the default) or `"sm"`, from the theme's type scale. `pill` rounds the ends fully; `radius` sets any corner:

<tv-preview name="component/tag/sizes"></tv-preview>

```tsx
<Box direction="row" gap={16} align="center">
  <Tag size="sm">Small</Tag>
  <Tag>Medium</Tag>
  <Tag size="sm" pill tone="success">
    Small pill
  </Tag>
  <Tag pill tone="info">
    Pill
  </Tag>
  <Tag radius={0} tone="warning">
    Square
  </Tag>
</Box>;
```

### Icons

`icon` puts an [icon](/components/icon) before the text, in the text's color:

<tv-preview name="component/tag/icons"></tv-preview>

```tsx
<Box direction="row" gap={16}>
  <Tag icon={flame} tone="danger">
    Trending
  </Tag>
  <Tag icon={star} tone="warning">
    Top 10
  </Tag>
  <Tag icon={sparkles} tone="primary">
    New
  </Tag>
  <Tag icon={zap} outline tone="info">
    Fast
  </Tag>
</Box>;
```

### Details of a title

Tags carry the facts of a title on its details screen: year, rating, picture quality, genres:

<tv-preview name="component/tag/metadata"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Text>Highlands</Text>
  <Box direction="row" gap={12}>
    <Tag size="sm" outline>
      2026
    </Tag>
    <Tag size="sm" outline>
      TV-PG
    </Tag>
    <Tag size="sm" tone="primary">
      4K
    </Tag>
    <Tag size="sm" tone="primary">
      HDR
    </Tag>
    <Tag size="sm" tone="danger" icon={flame}>
      Trending
    </Tag>
  </Box>
  <Box direction="row" gap={12}>
    <Tag size="sm">Documentary</Tag>
    <Tag size="sm">Nature</Tag>
  </Box>
</Box>;
```

### Filters

With `pressed`, `defaultPressed` or `onPressedChange`, a tag is a filter chip: it takes focus, OK selects or clears it, and a selected one turns `colors.primary` with a check. Put the chips in a [List](/components/list) so the remote moves between them:

<tv-preview name="component/tag/filters"></tv-preview>

```tsx
const [on, setOn] = createSignal<string[]>(["Drama"]);
const set = (g: string, pressed: boolean) =>
  setOn((list) => (pressed ? [...list, g] : list.filter((x) => x !== g)));

<List autofocus gap={16}>
  <For each={["Drama", "Comedy", "Documentary", "Sci-fi", "Kids", "Sports"]}>
    {(g) => (
      <Tag pill pressed={on().includes(g)} onPressedChange={(p) => set(g, p)}>
        {g}
      </Tag>
    )}
  </For>
</List>;
```

The selected state uses the names of [Toggle](/base/toggle) (`pressed`), like every two-state control of the kit.

### Removable

With `onRemove`, a tag ends in a × and the user removes it: OK or a click (when it is neither a filter nor pressable), or Delete or Backspace on a keyboard. Remove it from your list in the callback:

<tv-preview name="component/tag/removable"></tv-preview>

```tsx
const [people, setPeople] = createSignal(["Ada", "Grace", "Alan", "Linus"]);

<List autofocus gap={16}>
  <For each={people()}>
    {(name) => (
      <Tag
        pill
        onRemove={() => setPeople((list) => list.filter((n) => n !== name))}
      >
        {name}
      </Tag>
    )}
  </For>
</List>;
```

### Pressable and disabled

With `onPress`, OK or a click opens what the tag names, such as its category. A disabled tag is dimmed and skipped:

<tv-preview name="component/tag/pressable"></tv-preview>

```tsx
<List autofocus gap={16}>
  <Tag onPress={() => openGenre("Action")}>Action</Tag>
  <Tag onPress={() => openGenre("Thriller")}>Thriller</Tag>
  <Tag onPress={() => openGenre("Romance")}>Romance</Tag>
  <Tag onPress={() => {}} disabled>
    Unavailable
  </Tag>
</List>;
```

## Props

Every [base Tag](/base/tag) prop except `children`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | required | The text. Also announced, unless `label` is set. |
| `tone` | `Tone` | `"secondary"` | The color. |
| `outline` | `boolean` | `false` | Transparent, with a border in the tone's color. |
| `size` | `"sm" \| "md"` | `"md"` | From the theme's type scale. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How focus shows: `"fill"` turns the tag to `colors.focus` with its text in `colors.focusForeground`; `"ring"` draws the `focus.ringWidth` ring in `colors.ring` outside it, against its edge (`focus.ringOffset` away when the theme sets one). |
| `pill` | `boolean` | `false` | Fully rounded ends. |
| `radius` | `number` | `radius.sm` | Any corner radius. |
| `icon` | `IconData` | | An icon before the text. |
| `pressed` | `boolean` | | Controlled selection: a filter chip. |
| `defaultPressed` | `boolean` | | Initial selection when uncontrolled: a filter chip. |
| `onPressedChange` | `(pressed: boolean) => void` | | The next selection, on OK or a click. |
| `onPress` | `() => void` | | OK or a click. |
| `onRemove` | `() => void` | | Delete or Backspace; OK or a click when nothing else is. A × shows. |
| `interactive` | `boolean` | from the props above | Forces the tag to be a control, or not. Read once. |
| `disabled` | `boolean` | `false` | 40% opacity, skipped by navigation and the pointer. |
| `label` | `string` | the text | What is announced. |

## States

| State | Look |
| --- | --- |
| idle | The tone's fill, or transparent with its border (`outline`). |
| `$focus` (a control) | `colors.focus` fill, text in `colors.focusForeground`; with `focusStyle="ring"`, the `focus.ringWidth` ring in `colors.ring` outside the tag. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| selected (`$pressed`) | `colors.primary` with a check before the text. |
| `$disabled` | 40% opacity. |

## Focus and remote keys

A plain tag takes no focus. A control:

| Key | Action |
| --- | --- |
| **OK** / Enter | A filter: selects or clears it. Pressable: `onPress`. Only removable: removes it. |
| **Delete** / **Backspace** | Removable: removes it. |
| **Left** / **Right** | In a horizontal [List](/components/list): the next tag. |

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hover marks a tag that is a control, and a click or a tap focuses it and does what OK does. A disabled tag ignores both; a plain tag takes no pointer input.

## Accessibility

A control announces its text (or `label`) and its state: `"Drama, selected"`, `"Drama, not selected"`, `"Ada, removable"`. A plain tag is not announced: put what it says in the label of the control it describes (`"Highlands, 2026, 4K"`).

## Adapters

Works on every adapter. The check and the × are [icons](/components/icon), drawn with the adapter's image module; without it they leave an empty space.

## Theme tokens

`colors.secondary`, `secondaryForeground`, `primary`, `primaryForeground`, `destructive`, `destructiveForeground`, `foreground`, `border`, `ring`, and `success`, `warning`, `info` when the theme has them; `typography.fontFamily`, `sm`, `md`; `spacing.xs`, `sm`, `md`; `radius.sm`, `full`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
