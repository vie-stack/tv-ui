---
title: Select
description: "One option out of a list: an unstyled field that opens a menu over the screen."
group: Base
order: 19
---

`Select` is an unstyled select: a focusable field that shows the chosen option, and a menu of options that **OK**, a click or a tap opens in the adapter's overlay. In the menu the D-pad moves, **OK** chooses, and **Back** closes it; focus goes back to the field. The field's look comes from `style`, the menu's from `look`, and `renderValue` and `renderItem` draw their content your own way. The options, search, type-ahead and the announcements come from `@tv-ui/core` (`flattenSelect`, `filterSelect`, `typeahead`, `selectLabel`), which has no Solid in it.

## Import

```tsx
import { Select } from "@tv-ui/base";
```

The menu needs the adapter's overlay. With `@tv-ui/adapter-solidtv`:

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";

const { render } = createRendererWith([overlay]);
```

## Usage

`items` lists the options: strings, `{ value, label, description?, disabled? }`, or `{ group, options }`. Without a `style` the field is a dark box that turns blue with focus:

<tv-preview name="base/select/usage"></tv-preview>

```tsx
<Select
  label="Quality"
  items={["Auto", "1080p", "720p", "480p"]}
  defaultValue="Auto"
  width={360}
  height={64}
  look={{ fontSize: 30 }}
/>;
```

### Search

`search` takes a function that draws the menu's search field. `selectSearch()` from `@tv-ui/base/select/search` draws a base [Input](/base/input); the module is opt-in, so a select without search carries no text field:

<tv-preview name="base/select/search"></tv-preview>

```tsx
import { selectSearch } from "@tv-ui/base/select/search";

<Select
  label="Country"
  placeholder="Choose a country"
  items={countries}
  search={selectSearch()}
  width={420}
  maxVisible={5}
/>;
```

A field of your own gets `SelectSearchProps`: the `value` and `onValueChange` of the query, its `placeholder`, `width`, `height`, the menu's `look`, and `onKey(event, editing)`, the menu's keys, to call first from the field's key handler. `menuKeys(props)` from the same module is that handler as an [Input extension](/base/input#extensions).

### Styled field and menu

`style` is the field's look, with `$focus` and `$disabled` states, like any focusable's. `look` is the menu's: its fill, the focused option's color, the radius, the row height:

<tv-preview name="base/select/styled"></tv-preview>

```tsx
<Select
  label="Speed"
  items={["0.5x", "1x", "1.5x", "2x"]}
  defaultValue="1x"
  width={300}
  height={64}
  style={{
    color: "#262626ff",
    radius: 12,
    padding: [0, 24],
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
  look={{
    fontSize: 28,
    menuColor: "#171717ff",
    focusColor: "#a855f7ff",
    radius: 20,
    itemHeight: 60,
  }}
/>;
```

### Your own content

`renderValue(option)` draws the field's content (`option` is `null` while nothing is chosen) and `renderItem(option, state)` each option's, with `state.focused` and `state.selected`. `chevron={false}` drops the field's chevron:

<tv-preview name="base/select/custom"></tv-preview>

```tsx
<Select
  label="Rating"
  items={["G", "PG", "PG-13", "R"].map((r) => ({ value: r, label: r }))}
  defaultValue="PG"
  width={300}
  height={64}
  chevron={false}
  renderValue={(option) => (
    <Box direction="row" gap={12} align="center">
      <Text fontSize={22} color="#a3a3a3ff">
        Max
      </Text>
      <Text fontSize={30}>{option?.label ?? "-"}</Text>
    </Box>
  )}
  renderItem={(option, state) => (
    <Box direction="row" gap={12} align="center">
      <Box
        width={10}
        height={10}
        radius={5}
        color={state.selected ? "#22c55eff" : "#00000000"}
      />
      <Text fontSize={28} color={state.focused ? "#ffffffff" : "#d4d4d4ff"}>
        {option.label}
      </Text>
    </Box>
  )}
/>;
```

## Props

Every [Focusable](/base/host#focusable) prop except `children`, `onPress`, `onKeyDown` and `label` is accepted (`width`, `height`, `disabled`, `autofocus`, `onFocusChange`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `SelectItem<V>[]` | required | Strings, options `{ value, label, description?, disabled? }`, or groups `{ group, options }`. |
| `value` | `V \| null` | | Controlled value. `null` selects none. |
| `defaultValue` | `V \| null` | | Initial value when uncontrolled. |
| `onValueChange` | `(value: V \| null, option: SelectOption<V> \| null) => void` | | Called with the option chosen, or `null` when cleared. |
| `open` | `boolean` | | Controlled open state. |
| `onOpenChange` | `(open: boolean) => void` | | Called when the menu opens or closes. |
| `placeholder` | `string` | | Shown, and announced, while nothing is selected. |
| `label` | `string` | | Announced before the value. |
| `clearable` | `boolean \| string` | `false` | An option at the top of the menu that clears the value; a string is its label (default: the placeholder, else `"None"`). |
| `search` | `SelectSearch` | | Draws a search field at the top of the menu. |
| `searchPlaceholder` | `string` | `"Search"` | The search field's placeholder. |
| `match` | `(option, query) => boolean` | | Whether an option matches a search. Default: its label or description contains the query, case and accents ignored. |
| `emptyText` | `string` | `"No results"` | Shown when a search finds nothing. |
| `menuWidth` | `number` | the field's | The menu's width. |
| `maxVisible` | `number` | `6` | Options shown at once; the rest scroll (keys, wheel, scroll bar, drag, swipe: see below). `6.5` shows half of the next one too, a sign that there are more where the scroll bar shows only while it scrolls (a phone). |
| `scrollBar` | `ScrollBarFeature` | the app's | The scroll bar beside the options while there are more than `maxVisible`: `scrollBar()` from `@tv-ui/component/scroll-bar`. Default the `bar` of the nearest `ScrollBarProvider` (none on a TV). It is drawn in the menu's padding at its right edge, inside the border, never over an option. |
| `placement` | `"auto" \| "below" \| "above"` | `"auto"` | Where the menu opens: `auto` opens below, or above when there is no room below. With too little room on both sides it takes the larger one and is made shorter; its options scroll. |
| `stageHeight` | `number` | the stage's | The height the menu has to fit in. |
| `equals` | `(a: V, b: V) => boolean` | `Object.is` | Compares values. |
| `renderValue` | `(option: SelectOption<V> \| null) => Element` | | Draws the field's content. Default: the label, or the placeholder. |
| `renderItem` | `(option: SelectOption<V>, state: SelectItemState) => Element` | | Draws an option inside its row. Default: the label, the description and a dot when selected. |
| `style` | `BoxStyleSheet` | | The field's look. Default: a dark fill that turns `focusColor` with focus. |
| `look` | `SelectLook` | | The menu's look, below. |
| `chevron` | `boolean` | `true` | A chevron at the field's end: the `chevronDown` vector icon, centered both ways (the drawn `Chevron` when the adapter has no images). |
| `width`, `height` | `number` | `400`, `itemHeight` | The field's size. |
| `labelPress` | `(handlers: SelectLabelPress) => void` | | Gets `onPointerDown` and `onPress`: spread them on a `Focusable` of your own (the field's label) and a click or a tap on it opens or closes the menu as one on the field does. Read once. |

`SelectLook`: `fontFamily`, `fontSize` (26), `textColor`, `mutedColor` (placeholder, headings, descriptions), `menuColor`, `focusColor`, `focusTextColor`, `checkColor`, `border`, `radius` (12), `padding` (8), `itemHeight` (`fontSize * 2`), `itemPadding` (20), `offset` (8, between the field and the menu). The field takes the same inset, so its text starts where the options' text does and its chevron ends as far from the edge as the text starts, over the end of the chosen option's mark.

A value or an option too long for its box keeps to one line, cut with an ellipsis (`maxLines={1}`): the field's value before the chevron, an option's label and description before the selected mark. The field and the option still announce the whole label. A `renderValue` or `renderItem` of your own sizes its text itself.

`Chevron` is the field's chevron as a component (`color`, `size`), for a `renderValue` of your own.

## States

| State | When |
| --- | --- |
| `$focus` | The field has focus. |
| `$disabled` | The select is disabled: it takes no focus and does not open. |

## Focus and remote keys

- **Enter** / OK on the field opens the menu, with focus on the selected option (the first enabled one, when none is), shown in the list at once: a long menu opens scrolled to it, with no scroll animation.
- A letter typed with a keyboard on the field chooses the next option that starts with it, without opening the menu; letters typed close together (within 0.8 s) make one prefix, and one letter repeated steps through the options that start with it.
- In the menu, **Up** and **Down** move between options, skipping disabled ones; the list scrolls to keep focus in view. At the ends, and on **Left** and **Right**, the keys stay in the menu.
- **Enter** / OK chooses the focused option. Letters jump the same way as on the field, or with `search`, type into the search.
- **Back** / **Escape** closes the menu without a change. Focus goes back to the field when the menu closes.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused option's `focusColor` and `focusTextColor` (and `focused` in `renderItem`) is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, a click or a tap on the field opens the menu, and another closes it again, as a web page's select does (the press outside the menu that comes with it never opens it again); focus goes back to the field. Hovering an option marks it, a click or a tap chooses it, and a press anywhere else outside the menu closes it.

A menu with more options than `maxVisible` scrolls as a web page's select list does. With the adapter's `scroll` extension the wheel and the trackpad scroll the options by pixels while the pointer is over them (never the page behind the menu, even at their ends, and the focus stays where it is), and the scroll bar (`scrollBar`, else the app's) drags them; with no bar the wheel still scrolls them. With `dragScroll` a mouse's drag or a finger's swipe moves them and glides on, choosing nothing. The next arrow goes on from the focused option and brings it back into view.

The open menu stays against its field: if the field moves (the stage resizes or turns, the content around it changes) the menu goes with it in the same frame, and it closes once the field is out of view. Nothing behind it scrolls while it is open: neither the wheel beside the menu nor a finger's swipe past its end, nor the focus going to the chosen option.

## Accessibility

The field announces `selectLabel`: `"<label>, pop-up button, <value>"`, the placeholder while nothing is chosen, then `"expanded"` while open and `"dimmed"` when disabled. Each option announces `selectOptionLabel`: its group's heading (on the first option of a group), its label, its description, `"selected"`, `"dimmed"` and its place, `"3 of 10"`. A letter typed on the closed field announces the option it chose.

## Adapters

Needs the adapter's `Overlay` and `bounds`, which are optional in the [host contract](/base/host): the menu is placed under the field from its bounds on the stage. Without them the menu does not open, and a warning is logged. The test adapter has both.

## Theme tokens

None.
