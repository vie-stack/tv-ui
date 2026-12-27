---
title: Tabs
description: A styled tab bar in five variants and three sizes.
group: Component
order: 50
---

`Tabs` is a styled tab bar for a page's top navigation or a screen's sections: `underline` (a line under the selected tab), `pill`, `segmented` (a track the selected tab sits raised in), `outline`, `chip` (every tab a filled chip, for a row of filters over a list of results) or `nav` (the look of a menu bar's items, so a page's sections match the app's menu). The focused tab takes the theme's focus fill (or the ring outside it, with `focusStyle="ring"`; no scale), a badge is drawn as a small pill after the label, and a long label is cut short with an ellipsis. It is the [base Tabs](/base/tabs) with the theme's look, so the keys, the pointer and the announcements are the same.

## Import

```tsx
import { Tabs, type TabItem } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/tabs/usage"></tv-preview>

```tsx
const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
  { value: "kids", label: "Kids", disabled: true },
  { value: "live", label: "Live TV" },
];

<Tabs autofocus items={items} onValueChange={(v) => navigate(v)} />;
```

### Variants

<tv-preview name="component/tabs/variants"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Tabs items={items} variant="underline" />
  <Tabs items={items} variant="pill" />
  <Tabs items={items} variant="segmented" />
  <Tabs items={items} variant="outline" />
  <Tabs items={items} variant="chip" />
  <Tabs items={items} variant="nav" />
</List>;
```

### Sizes

<tv-preview name="component/tabs/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Tabs items={items} variant="pill" size="sm" />
  <Tabs items={items} variant="pill" size="md" />
  <Tabs items={items} variant="pill" size="lg" />
</List>;
```

### Badges and disabled tabs

A `badge` (a count, `"New"`) is drawn after the label and read after it. A disabled tab is dimmed and skipped by the arrows.

<tv-preview name="component/tabs/badges"></tv-preview>

```tsx
const items: TabItem[] = [
  { value: "all", label: "All" },
  { value: "downloads", label: "Downloads", badge: 3 },
  { value: "new", label: "New", badge: "12" },
  { value: "rented", label: "Rented", disabled: true },
];

<List orientation="vertical" gap={40}>
  <Tabs autofocus variant="pill" items={items} />
  <Tabs variant="segmented" items={items} />
</List>;
```

### Tabs with panels

Controlled, the selected tab drives the content under it. Down goes to the content; Up comes back to the selected tab.

<tv-preview name="component/tabs/panels"></tv-preview>

```tsx
const [value, setValue] = createSignal("movies");

<List orientation="vertical" gap={48}>
  <Tabs autofocus items={items} value={value()} onValueChange={setValue} />
  <Row category={value()} />
</List>;
```

### Selection follows focus

`activation="automatic"` selects the tab focus rests on, after `activationDelay`: the content changes while the user browses the tabs, without pressing OK.

<tv-preview name="component/tabs/automatic"></tv-preview>

```tsx
<Tabs
  autofocus
  variant="segmented"
  items={items}
  activation="automatic"
  activationDelay={300}
  value={value()}
  onValueChange={setValue}
/>;
```

### Long labels and many tabs

`maxTabWidth` cuts a long label short with an ellipsis; the whole label is still announced. A bar wider than its space scrolls when focus reaches its edge.

<tv-preview name="component/tabs/scrolling"></tv-preview>

```tsx
<Tabs
  autofocus
  maxTabWidth={260}
  items={categories.map((label) => ({ value: label, label }))}
/>;
```

### Buttons before and after

`prefix` and `suffix` are focus stops in the same row:

<tv-preview name="component/tabs/prefixSuffix"></tv-preview>

```tsx
<Tabs
  autofocus
  items={items}
  prefix={<Button variant="ghost">Back</Button>}
  suffix={<Button variant="secondary">Search</Button>}
/>;
```

### Sliding indicator

By default the selected look switches from one tab to the next at once. To make it slide instead, pass `indicator={tabsIndicator()}` from `@tv-ui/component/tabs/indicator`: the selected tab's look (the `pill`'s fill, the `segmented` tab's raised fill, the `underline`'s line, the `outline`'s frame) is drawn once, behind the tabs, and moves with its width to the new tab over the theme's `motion` (200 ms, ease-out), so the eye follows the selection. It moves one box by its place and size; nothing around it is laid out again. The focus look stays the tab's own (its fill, or its ring outside it) and nothing scales. The first place shows at once, and under reduced motion every move does. A label turns to the selected ink when the fill covers half of it, and the old one turns back when the fill leaves half of it, so no label shows its selected ink off the fill while it slides. In a bar that scrolls its tabs (give it a `width` and `clip`) the indicator scrolls with them, and a tab selected out of view is scrolled into view as the indicator slides there. It is opt-in: a bar without it ships none of its code.

<tv-preview name="component/tabs/sliding"></tv-preview>

```tsx
import { tabsIndicator } from "@tv-ui/component/tabs/indicator";

<Tabs items={items} variant="pill" indicator={tabsIndicator()} />;
```

`tabsIndicator({ color, radius, border, place, motion })` overrides the variant's look. A bar that scrolls its tabs takes the indicator too:

```tsx
<Tabs
  variant="pill"
  width={900}
  clip
  items={categories}
  indicator={tabsIndicator()}
/>;
```

A tab selected out of view (a `value` the app sets, a phone's panel swiped) scrolls into view with the adapter's `scroll` extension, on in `@tv-ui/app`'s starts; the focus stays where it is. A `tab` render prop draws its label's selected ink from `state().covered`, which follows the indicator, not from `state().selected`.

## Props

Every [base Tabs](/base/tabs#props) prop except `tabStyle`, `fontFamily`, `fontSize`, `textColor` and `selectedTextColor` is accepted (`items`, `value`, `defaultValue`, `onValueChange`, `activation`, `activationDelay`, `disabled`, `tab`, `prefix`, `suffix`, `orientation`, `words`, …), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"underline" \| "pill" \| "segmented" \| "outline" \| "chip" \| "nav"` | `"underline"` | The look of the bar and the selected tab. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | The type scale and padding. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How focus shows: `"fill"` turns the tab to `colors.focus` with its text in `colors.focusForeground`; `"ring"` draws the `focus.ringWidth` ring in `colors.ring` outside it, against its edge (`focus.ringOffset` away when the theme sets one). |
| `maxTabWidth` | `number` | | A tab's widest; a longer label is cut short with an ellipsis. |
| `indicator` | `TabsIndicatorFeature` | | `tabsIndicator()` from `@tv-ui/component/tabs/indicator`: the selected look slides from tab to tab instead of jumping (see [Sliding indicator](#sliding-indicator)). Read once. |
| `pressFill` | `boolean` | `true` | With a sliding indicator, `false` leaves a finger's press to the indicator's slide: the tab shows no press fill. Without an indicator the fill always shows. |

## States

| State | Look |
| --- | --- |
| idle | Text in `colors.mutedForeground`. |
| selected | `underline`: text in `colors.foreground` and a 4 px `colors.primary` line under it. `pill`: a `colors.primary` fill with `primaryForeground` text. `segmented`: raised on `colors.background` in a `colors.secondary` track. `outline`: a 2 px `colors.border` frame. `chip`: a `colors.primary` fill with `primaryForeground` text, where an idle chip has `colors.secondary` with `secondaryForeground` text; both with `radius.full` corners. `nav`: as a menu bar's item ([TopNav](/blocks/top-nav)): a `colors.secondary` fill with `colors.foreground` text, where an idle tab is clear with `mutedForeground` text; `radius.md` corners and `spacing.xs` between tabs. |
| `$focus` | `colors.focus` fill, text in `colors.focusForeground`; with `focusStyle="ring"`, the `focus.ringWidth` ring in `colors.ring` outside the tab and nothing else, so a focused tab never looks like the selected one. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| `$disabled` | 40% opacity. |

The fill fades over `motion.duration`. With `indicator`, the selected look slides to the new tab over `motion.duration` instead.

A badge is a small pill after the label: `colors.secondary` with `secondaryForeground` text, `primaryForeground` with `primary` text on a selected `pill` or `chip` tab, `colors.background` with `foreground` text on an idle `chip`, `colors.background` with `foreground` text on an idle tab of the `segmented` track and on a selected `nav` tab, so it never takes the fill it sits on.

## Focus and remote keys

- **Left** / **Right** move between enabled tabs (Up / Down when vertical); **Home** and **End** jump to the ends.
- **OK** selects the focused tab, unless `activation="automatic"` already did.
- Focus comes into the bar on the selected tab.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused tab's fill and text is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, **hover** marks a tab, a **click** focuses and selects it and the **wheel** moves along the bar. A disabled tab ignores them.

## Touch

A **tap** selects the tab.

## Accessibility

A tab announces `"Movies, tab, 2 of 5, selected"`, with its badge after the label: `"Downloads, 3, tab, 2 of 4"`. A cut-short label is announced whole. `words` translates the announcement.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) and theme tokens, and measures labels with `measureText`. Under `@tv-ui/adapter-solidtv`, the rounded corners draw through @solidtv/solid's default shaders (`registerDefaultShaders`).

## Theme tokens

`colors.foreground`, `mutedForeground`, `primary`, `primaryForeground`, `secondary`, `secondaryForeground`, `background`, `surface`, `border`, `ring`; `typography.fontFamily`, `sm` (badges), `sm`, `md`, `lg` (by `size`); `spacing.xs`, `sm`, `md`, `lg`; `radius.md`, `lg`, `full`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
