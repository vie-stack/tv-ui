// What both browser adapters' opt-in `virtualScrollMargin` extension shares: a VirtualList with
// `scrollMargin`. It is the adapter's own List, so the margins, the ends, the scroll range, `listState`
// and `restoreList` are a List's with nothing of their own here. Its children are one empty box per
// item, as long as the item; only the boxes near the view and the focus are filled (`useRowWindow`).
// Focus given to an empty box (Back to a far row) lands on a stand-in, which makes the item and hands
// the focus on. An item that is dropped keeps the places of the lists in it, for when it is made again.
import { Show, createEffect, createMemo, createSignal, mapArray, omit, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import { microtask } from "@tv-ui/core";
import { Box, Focusable, HostList, useActiveNode, useViewport } from "./components";
import { useHost } from "./context";
import { keepLists } from "./keep-lists";
import { useRowWindow } from "./row-window";
import type { HostAdapter, HostLayout, HostNode, ListProps, VirtualListProps } from "./types";

/** What {@link virtualScrollMarginAdapter} may need of an adapter. */
export interface VirtualScrollMarginPlatform {
  /** Called with each item's box as it is made. */
  box?(node: HostNode): void;
  /** Whether focus given to a box lands on a control in it. Default: the adapter's `hasFocusable`. */
  takesFocus?(node: HostNode): boolean;
}

/** One item's place in the list. */
interface Place {
  index: Accessor<number>;
  /** The box's length along the list. */
  length: Accessor<number>;
  box?: HostNode;
  element: Element;
}

function MarginList<T>(props: VirtualListProps<T> & { platform: VirtualScrollMarginPlatform }): Element {
  const host = useHost();
  const viewport = useViewport();
  const active = useActiveNode();
  const vertical = untrack(() => props.orientation === "vertical");
  const direction = vertical ? "column" : "row";
  const lengthOf = (box: Partial<HostLayout>) => (vertical ? box.height : box.width) ?? 0;
  const items = () => (props.each || []) as readonly T[];
  // An item not made yet is as long as the first one made; before that, its share of the view.
  const [common, setCommon] = createSignal(0, { ownedWrite: true });
  const guess = () => common() || (lengthOf(props as Partial<HostLayout>) || lengthOf(viewport())) / Math.max(1, props.displaySize);
  const boxes = new Map<HostNode, Place>();
  // The items' places as last made, by index: read by handlers, never tracked.
  let all: readonly Place[] = [];
  // The item that holds the focus, or held it last: made whatever shows, also when items come before it.
  const [held, setHeld] = createSignal<Place | undefined>(undefined, { ownedWrite: true });
  const near = useRowWindow({
    count: () => items().length,
    sizeOf: (i) => untrack(() => all[i]?.length()) ?? guess(),
    buffer: () => (props.bufferSize ?? 2) * guess(),
    orientation: vertical ? "vertical" : "horizontal",
    first: untrack(() => props.selected),
  });
  const takesFocus = (node: HostNode) => (props.platform.takesFocus ?? host.hasFocusable ?? (() => true))(node);
  // Which way the focus last moved: it goes on that way past an item that turns out to take none.
  let step = 1;
  const hold = (place: Place | undefined) => {
    if (!place) return;
    const i = untrack(place.index);
    const from = untrack(held);
    if (from && from !== place) step = i < untrack(from.index) ? -1 : 1;
    setHeld(place);
    near.focus(i);
  };

  const place = (item: T, index: Accessor<number>): Place => {
    const [own, setOwn] = createSignal(0, { ownedWrite: true });
    const length = () => own() || guess();
    const self: Place = { index, length, element: undefined };
    const made = createMemo(() => held() === self || near.near(index()));
    const windowed = near.place(index);
    let standIn: HostNode | undefined;
    let restore: ReturnType<typeof keepLists>;
    // Hands the focus the stand-in holds on to the item, once that is made.
    let land: (() => void) | undefined;
    const fill = () => {
      let node: HostNode | undefined;
      const back = () => restore && node && !contains(node, untrack(active)) && restore(node);
      // Dropped as it leaves the window (not with the whole list): its lists' places are kept.
      onCleanup(() => {
        land = undefined;
        if (node && !untrack(made)) restore = keepLists(host, node);
      });
      createEffect(
        () => {},
        () => {
          back();
          land = () => {
            if (!node || untrack(active) !== (standIn ?? null)) return;
            if (takesFocus(node)) return host.focus(node, { instant: true });
            // It takes no focus (a disabled item, an empty row): on to the next one, as the arrows go.
            for (let i = untrack(index) + step; all[i]; i += step) if (all[i]!.box && takesFocus(all[i]!.box!)) return host.focus(all[i]!.box!, { instant: true });
          };
          if (near.takesFocus(untrack(index))) land();
        },
      );
      return (
        <Box
          ref={(n: HostNode) => (node = n)}
          direction={direction}
          onLayout={(box) => {
            const size = lengthOf(box);
            if (size <= 0) return;
            if (!untrack(common)) setCommon(size);
            if (size !== untrack(own)) setOwn(size);
            back();
            restore = undefined;
          }}
        >
          {untrack(() => props.children(() => item, index))}
        </Box>
      );
    };
    self.element = (
      <Box
        ref={(node: HostNode) => {
          self.box = node;
          boxes.set(node, self);
          windowed(node);
          props.platform.box?.(node);
        }}
        direction={direction}
        width={vertical ? undefined : length()}
        height={vertical ? length() : undefined}
      >
        <Show when={made()}>{fill()}</Show>
        <Focusable
          ref={(node: HostNode) => (standIn = node)}
          width={0}
          height={0}
          alpha={0}
          disabled={made()}
          onFocusChange={(on) => {
            if (!on) return;
            hold(self);
            // An adapter may tell the list's new selection, which makes the item, before the focus itself.
            if (land) microtask(() => land?.());
            else near.enter(untrack(index));
          }}
        />
      </Box>
    );
    onCleanup(() => self.box && boxes.delete(self.box));
    return self;
  };

  const contains = (outer: HostNode, node: HostNode | null) => {
    for (let n = node; n; n = host.parentNode?.(n) ?? null) if (n === outer) return true;
    return false;
  };
  const mapped = mapArray(items, place);
  const places = createMemo(() => (all = mapped()));
  // The focus may come to the item the list remembers, which is no change of its selection.
  createEffect(active, (node) => {
    for (let n = node; n; n = host.parentNode?.(n) ?? null) if (boxes.has(n)) return hold(boxes.get(n));
  });
  // Items put in front of the focused one, or taken out: the window goes along with it.
  createEffect(places, () => {
    const now = untrack(held);
    if (now && all.includes(now)) near.focus(untrack(now.index));
    else if (now) setHeld(undefined);
  });

  const rest = omit(props, "each", "children", "displaySize", "bufferSize", "scrollIndex", "onEndReached", "onEndReachedThreshold", "onSelectedChange", "platform") as ListProps;
  return (
    <HostList
      {...rest}
      onSelectedChange={(index) => {
        hold(all[index]);
        props.onSelectedChange?.(index);
        if (untrack(items).length - 1 - index <= (props.onEndReachedThreshold ?? 0)) props.onEndReached?.();
      }}
    >
      {places().map((p) => p.element)}
    </HostList>
  );
}

/**
 * Gives an adapter's `VirtualList` its `scrollMargin`, for the adapter's `virtualScrollMargin`
 * extension: a list that has one keeps its focused item where the same `List` would, and makes only the
 * items near the view; a list without one is the adapter's own, unchanged. The adapter must have
 * `scrollMargin` on `List` already, and `view` and `onScroll` (its `reveal`).
 */
export function virtualScrollMarginAdapter(adapter: HostAdapter, platform: VirtualScrollMarginPlatform = {}): HostAdapter {
  const plain = adapter.VirtualList;
  return {
    ...adapter,
    VirtualList: <T,>(props: VirtualListProps<T>): Element =>
      untrack(() => props.scrollMargin) === undefined ? plain(props) : <MarginList {...props} platform={platform} />,
  };
}
