---
title: Item Window
description: Makes only the rows near the view in a long list whose rows the app draws itself.
group: Block
order: 42.5
---

`useItemWindow` gives a list of the app's own rows what [ContentRail](/blocks/rail#long-rails) and [CardGrid](/blocks/grid) do for their cards: only the rows near the view and the focus are made. Use it for a long list that is not made of plain cards, such as a season's episodes with their text beside the picture, reviews or chapters.

## Import

```tsx
import { useItemWindow } from "@tv-ui/block/item-window";
```

It is a module of its own, and not in the package root: an app that does not import it ships none of it.

## Usage

<tv-preview name="block/item-window/usage"></tv-preview>

```tsx
function Chapters(props: { chapters: Chapter[] }) {
  const row = useItemWindow<Chapter>({
    count: () => props.chapters.length,
    width: () => 900,
    height: () => 88,
    render: (chapter, index, focus) => (
      <Focusable
        width={900}
        height={88}
        label={chapter().title}
        onPress={() => play(index())}
        {...focus}
      >
        <Text>{chapter().title}</Text>
      </Focusable>
    ),
  });
  return (
    <List orientation="vertical" autofocus>
      <For each={props.chapters} keyed={(chapter) => chapter.id}>
        {row}
      </For>
    </List>
  );
}
```

Call it once, where the list is made. It returns the function that draws an item in its place, for a `For` keyed by id.

- Give `focus` to the item's focusable. An item with its own `onFocusChange` calls `focus.onFocusChange` from it.
- Read `item()` and `index()` where they draw, never once at setup: a row that leaves the view is given the item of one coming into it.
- Every item has the same size.

### In a rail

A `ContentRail` with `renderItem` makes every item, since it does not know their width. Draw them through the window instead:

```tsx
const card = useItemWindow<Review>({
  orientation: "horizontal",
  count: () => reviews().length,
  width: () => 600,
  height: () => 300,
  render: (review, _index, focus) => (
    <ReviewCard review={review()} {...focus} />
  ),
});

<ContentRail
  items={reviews()}
  height={300}
  renderItem={(item, index) => card(() => reviews()[index()] ?? item, index)}
/>;
```

The rail calls `renderItem` once per `id`, so read the item from the list by its index to follow new content.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `() => number` | required | How many items the list holds. |
| `width`, `height` | `() => number` | required | Each item's size, in stage pixels. |
| `render` | `(item: Accessor<T>, index: Accessor<number>, focus: ItemWindowFocus) => Element` | required | Draws an item: one focusable, which takes `focus`. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | The list's direction. Read once. |
| `buffer` | `() => number` | one item's length | How far past the view items are made, in stage pixels. |

## How it works

- **Every item keeps a box of its size**, so the list, the page around it and a scroll bar measure all of them.
- **A held key makes no row.** The rows that left the view are used again for those coming into it, and the rows next to the focus are always there.
- **The wheel, a drag and a swipe** make the rows at once, so a fast glide shows no empty row.
- **Focus given to a row that is not made** (going back to a screen that remembered it) makes the row and lands on it.

The list may scroll by itself or inside a page that scrolls. It needs the adapter's `view` and `onScroll` ([Host components](/base/host)), which the `reveal` extension adds and `@tv-ui/app`'s starts turn on. Without them every item is made.
