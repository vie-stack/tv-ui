// The windowing of ContentRail and CardGrid for a List that draws its own rows (episodes with their text
// beside the still, reviews): its own subpath, so an app that does not use it carries none of it.
import { untrack, type Accessor, type Element } from "solid-js";
import { Box, Focusable, type FocusableProps } from "@tv-ui/component";
import type { Orientation } from "@tv-ui/core";
import { useRecycler } from "../shared/recycle";
import { useRowWindow } from "../shared/row-window";

/** What the drawn item hands its focusable: spread it there (chain your own `onFocusChange`). */
export type ItemWindowFocus = Pick<FocusableProps, "autofocus" | "onFocusChange">;

export interface ItemWindowOptions<T> {
  /** How many items the list holds. Reactive. */
  count: () => number;
  /** The list's direction. Default `vertical`. Read once. */
  orientation?: Orientation;
  /** Each item's box, all of one size, in stage pixels. Reactive. */
  width: () => number;
  height: () => number;
  /** How far past the view items are made, in stage pixels. Default one item's length. */
  buffer?: () => number;
  /**
   * Draws an item: one focusable that takes `focus`. It is given another item when its own leaves the view,
   * so read `item()` and `index()` where they draw, never once at setup.
   */
  render: (item: Accessor<T>, index: Accessor<number>, focus: ItemWindowFocus) => Element;
}

/**
 * Makes only the items of a `List` near its view and its focus. Call it once where the list is made, and
 * draw each item with the function it returns: in a `For` keyed by id, or as a `ContentRail`'s
 * `renderItem`. Every item keeps a box of its size, so the list, its page and a scroll bar measure all of
 * them; an item that leaves the view is used again for one coming into it, so a held key makes none, and
 * focus given to one that is not made (Back) makes it and lands on it. Under an adapter without `view` and
 * `onScroll` (the `reveal` extension) every item is made.
 *
 * ```tsx
 * const row = useItemWindow<Episode>({
 *   count: () => episodes().length,
 *   width: () => 1200,
 *   height: () => 200,
 *   render: (episode, _index, focus) => <EpisodeRow episode={episode()} {...focus} />,
 * });
 * <List orientation="vertical"><For each={episodes()} keyed={(e) => e.id}>{row}</For></List>
 * ```
 */
export function useItemWindow<T>(options: ItemWindowOptions<T>): (item: Accessor<T>, index: Accessor<number>) => Element {
  const orientation = untrack(() => options.orientation) ?? "vertical";
  const length = () => (orientation === "vertical" ? options.height() : options.width());
  const items = useRowWindow({ orientation, count: () => options.count(), sizeOf: length, buffer: () => options.buffer?.() ?? length(), reused: true });
  const draw = (item: Accessor<T>, index: Accessor<number>, autofocus?: boolean) =>
    options.render(item, index, { autofocus, onFocusChange: (focused) => focused && items.focus(untrack(index)) });
  if (!items.windowed) return (item, index) => draw(item, index);
  const recycler = useRecycler<{ item: Accessor<T>; index: Accessor<number> }>(items, (slot, autofocus) => draw(() => slot().item(), () => slot().index(), autofocus));
  return (item, index) => {
    const place = items.place(index);
    const made = recycler.slot({ item, index });
    return (
      <Box ref={place} width={options.width()} height={options.height()}>
        {/* Takes focus given to an item that is not made, makes it and hands the focus on. Draws nothing. */}
        <Focusable width={0} height={0} alpha={0} disabled={made.made()} onFocusChange={(focused) => focused && items.enter(untrack(index))} />
        {made.node()}
      </Box>
    );
  };
}
