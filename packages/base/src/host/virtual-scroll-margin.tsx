// What both browser adapters' opt-in `virtualScrollMargin` extension shares: a VirtualList with
// `scrollMargin`. It is the adapter's own List, so the margins, the ends, the scroll range, `listState`
// and `restoreList` are a List's with nothing of their own here. Its children are one box per item, as
// long as the item; only the boxes near the view and the focus hold their item's content (`useRowWindow`).
// Focus given to a box without it (Back to a far row) lands on a stand-in, which has the content made and
// hands the focus on.
//
// On a slow TV making a row of cards takes longer than a held key leaves, so contents are used again: one
// that leaves the window is given the item that comes into it (`item()` and `index()` change) and moves to
// its box. A list in it (a row's cards) then has other items: its boxes and cards are given those the same
// way, and go back to where that row was last. Contents beyond those that show are made while the remote
// rests, one a frame. An item whose function reads `item()` once, as it is made, cannot be given another:
// its contents are made anew, those that show first.
import { Show, createContext, createEffect, createMemo, createRoot, createSignal, getObserver, getOwner, omit, onCleanup, runWithOwner, untrack, useContext, type Accessor, type Element } from "solid-js";
import { SCROLL_LAG, microtask } from "@tv-ui/core";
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

/** One item's box in the list. It may be given another item, when the list's items change. */
interface Place<T> {
  item: T;
  /** Its place in the list, -1 while the list has no item for it. Handlers and the window read it. */
  at: number;
  setAt(index: number): void;
  /** Its length along the list. */
  length: Accessor<number>;
  setLength(size: number): void;
  hasLength(): boolean;
  /** The content its box shows. */
  content?: Content<T>;
  show(content: Content<T> | undefined): void;
  /** Whether that content shows this place's item: else the stand-in takes the focus. */
  ready: boolean;
  setReady(ready: boolean): void;
  box?: HostNode;
  standIn?: HostNode;
  element: Element;
  /** Where the lists of an item's content were as it left the box. */
  kept?: { item: T; restore: ReturnType<typeof keepLists> };
  dispose(): void;
}

/** What `children` made for one item, and then for others. */
interface Content<T> {
  item: T;
  at: number;
  give(item: T, index: number): void;
  place: Place<T>;
  node?: HostNode;
  /** Its length as last laid out. */
  size: number;
  element: Element;
  /** The virtual lists in it: each reads where it rests again. */
  lists: Set<() => void>;
  dispose(): void;
}

/** What a list in an item's content knows of the list around it. */
interface Around {
  /** Whether the item shows, or the next key may reach it. Reactive. */
  shows(): boolean;
  /** Whether the focus moves in the list around, and whether all rests. Reactive. */
  moving(): boolean;
  resting(): boolean;
  /** How many lists are around the ones in the content. */
  depth: number;
  lists: Set<() => void>;
  /** Keeps boxes the list has no item for now, out of sight in the content. */
  park(boxes: () => readonly Element[]): void;
}
const AroundContext = createContext<Around | null>(null);

/** Lists with no list in them, as a walk found them (a row of cards): a held key's reused rows are not walked to their last card. */
const plain = new WeakSet<HostNode>();

/** Contents kept on top of the most a list needed at once, for focus given to far items. */
const SPARE = 2;
/** What making the contents a key brings may take, in ms, before they come one by one: two frames. */
const SLOW = 33;
/** Between two contents made one by one: a frame at least, and as long as one takes at rest, this many times that while the focus moves, so the frames go on. */
const STEP = 16;
const SHARE = 2;
/** How many cards of a row that comes next are given their items at a time, a frame between: a held key leaves some room in each. */
const GIVES = 3;

/** How long making a content takes here, in ms (a running average): a page's row, then a row's card. */
const costs: number[] = [];
/** A list that waits to make a content: `now` while it shows, `later` once the remote rests. */
interface Waiter {
  now(): boolean;
  later(): boolean;
  cost(): number;
  make(): void;
}
const waiters = new Set<Waiter>();
let timer: ReturnType<typeof setTimeout> | undefined;
/** Has the lists that wait make a content each in turn, those that show first. */
function next(): void {
  if (timer !== undefined) return;
  const pick = () => [...waiters].find((w) => w.now()) ?? [...waiters].find((w) => w.later());
  const first = untrack(pick);
  if (!first) return;
  timer = setTimeout(
    () => {
      timer = undefined;
      const waiter = untrack(pick);
      if (waiter) {
        waiters.delete(waiter);
        waiter.make();
      }
      next();
    },
    Math.max(STEP, first.cost() * (untrack(first.later) ? 1 : SHARE)),
  );
}

/** Takes a list out of those that wait, and ends the wait with the last one. */
function leave(waiter: Waiter): void {
  waiters.delete(waiter);
  if (waiters.size) return;
  clearTimeout(timer);
  timer = undefined;
}

function MarginList<T>(props: VirtualListProps<T> & { platform: VirtualScrollMarginPlatform }): Element {
  const host = useHost();
  const viewport = useViewport();
  const active = useActiveNode();
  const owner = getOwner();
  const around = useContext(AroundContext);
  const depth = around ? around.depth : 0;
  const cost = () => costs[depth] ?? 0;
  const vertical = untrack(() => props.orientation === "vertical");
  const direction = vertical ? "column" : "row";
  const lengthOf = (box: Partial<HostLayout>) => (vertical ? box.height : box.width) ?? 0;
  const items = () => (props.each || []) as readonly T[];
  // An item not made yet is as long as the first one made; before that, its share of the view.
  const [common, setCommon] = createSignal(0, { ownedWrite: true });
  const guess = () => common() || (lengthOf(props as Partial<HostLayout>) || lengthOf(viewport())) / Math.max(1, props.displaySize);
  const boxes = new Map<HostNode, Place<T>>();
  // The items' places as last made, by index: read by handlers, never tracked.
  let all: Place<T>[] = [];
  // The item that holds the focus, or held it last: made whatever shows, also when items come before it.
  const [held, setHeld] = createSignal<Place<T> | undefined>(undefined, { ownedWrite: true });
  // Whether contents are made anew for each item: `reuse={false}`, or `children` read an item once.
  let once = untrack(() => props.reuse) === false;
  const near = useRowWindow({
    count: () => items().length,
    sizeOf: (i) => untrack(() => all[i]?.length()) ?? guess(),
    // None before the first items are laid out: the first frame waits for no item that does not show.
    buffer: () => (props.bufferSize ?? 2) * common(),
    orientation: vertical ? "vertical" : "horizontal",
    first: untrack(() => props.selected),
    get reused() {
      return !once;
    },
  });
  // Memos: a key moves the page's window, and every row in it asks; few hear another answer.
  const moving = createMemo(() => near.moving() || !!around?.moving());
  const resting = createMemo(() => near.resting() && (!around || around.resting()));
  const inView = () => !around || around.shows();
  const takesFocus = (node: HostNode) => (props.platform.takesFocus ?? host.hasFocusable ?? (() => true))(node);
  // Which way the focus last moved: it goes on that way past an item that turns out to take none.
  let step = 1;
  const hold = (place: Place<T> | undefined) => {
    if (!place) return;
    const from = untrack(held);
    if (from && from !== place) step = place.at < from.at ? -1 : 1;
    setHeld(place);
    near.focus(place.at);
  };
  const root = <R,>(make: (dispose: () => void) => R): R => runWithOwner(owner, () => createRoot((dispose) => untrack(() => make(dispose))));

  const makePlace = (item: T, i: number): Place<T> =>
    root((dispose) => {
      const [at, setAt] = createSignal(i, { ownedWrite: true });
      const [own, setOwn] = createSignal(0, { ownedWrite: true });
      const [content, setContent] = createSignal<Content<T> | undefined>(undefined, { ownedWrite: true });
      const [ready, setReady] = createSignal(false, { ownedWrite: true });
      const length = () => own() || guess();
      const self: Place<T> = { item, at: i, setAt, length, setLength: setOwn, hasLength: () => untrack(own) > 0, show: (c) => setContent(() => c), ready: false, setReady, element: undefined, dispose };
      const windowed = near.place(at);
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
          <Focusable
            ref={(node: HostNode) => (self.standIn = node)}
            width={0}
            height={0}
            alpha={0}
            disabled={ready()}
            onFocusChange={(on) => {
              if (!on) return;
              hold(self);
              // An adapter may tell the list's new selection, which makes the item, before the focus itself.
              if (self.ready) microtask(() => land(self));
              else near.enter(self.at);
            }}
          />
          {content()?.element}
        </Box>
      );
      onCleanup(() => self.box && boxes.delete(self.box));
      return self;
    });

  const makeContent = (place: Place<T>): Content<T> => {
    const from = performance.now();
    const made = root((dispose) => {
      const [item, setItem] = createSignal<{ item: T }>({ item: place.item }, { ownedWrite: true });
      const [index, setIndex] = createSignal(place.at, { ownedWrite: true });
      const self: Content<T> = {
        item: place.item,
        at: place.at,
        give(it, i) {
          if (it !== self.item) setItem({ item: (self.item = it) });
          if (i !== self.at) setIndex((self.at = i));
        },
        place,
        size: 0,
        element: undefined,
        lists: new Set(),
        dispose,
      };
      // Read as something is made, with nothing to run again when it changes: these contents cannot be given another item.
      const read = () => {
        if (!once && getOwner() && !getObserver() && untrack(() => props.reuse) === undefined) once = true;
      };
      const [parks, setParks] = createSignal<readonly (() => readonly Element[])[]>([], { ownedWrite: true });
      const parking = createMemo<boolean>((was) => was || parks().some((boxes) => boxes().length > 0));
      const context: Around = {
        shows: createMemo(() => inView() && near.shows(index())),
        moving,
        resting,
        depth: depth + 1,
        lists: self.lists,
        park: (boxes) => setParks((other) => [...other, boxes]),
      };
      self.element = (
        <Box
          ref={(node: HostNode) => (self.node = node)}
          direction={direction}
          onLayout={(box) => {
            const size = lengthOf(box);
            if (size <= 0) return;
            self.size = size;
            if (!untrack(common)) setCommon(size);
            self.place.setLength(size);
            // The lists in it have their length now.
            if (self.place.kept?.item === self.item) back(self);
            self.place.kept = undefined;
          }}
        >
          <AroundContext value={context}>
            {untrack(() =>
              props.children(
                () => (read(), item().item),
                () => (read(), index()),
              ),
            )}
          </AroundContext>
          {/* Disabled, so no focus, key or pointer finds what it holds. */}
          <Show when={parking()}>
            <Focusable disabled width={0} height={0} alpha={0} clip>
              {parks().map((boxes) => boxes())}
            </Focusable>
          </Show>
        </Box>
      );
      return self;
    });
    const took = performance.now() - from;
    costs[depth] = cost() ? cost() * 0.7 + took * 0.3 : took;
    return made;
  };

  const contains = (outer: HostNode, node: HostNode | null) => {
    for (let n = node; n; n = host.parentNode?.(n) ?? null) if (n === outer) return true;
    return false;
  };
  /** Puts the lists in a content where its item's were, unless the focus is there already. */
  const back = (content: Content<T>) => {
    if (content.node && !contains(content.node, untrack(active))) content.place.kept?.restore?.(content.node);
  };
  /** Hands the focus a stand-in holds on to its item. */
  const land = (place: Place<T>) => {
    const node = place.content?.node;
    if (!node || untrack(active) !== (place.standIn ?? null)) return;
    if (takesFocus(node)) return host.focus(node, { instant: true });
    // It takes no focus (a disabled item, an empty row): on to the next one, as the arrows go.
    for (let i = place.at + step; all[i]; i += step) if (all[i]!.box && takesFocus(all[i]!.box!)) return host.focus(all[i]!.box!, { instant: true });
  };

  // The boxes the list has no item for now, kept for when it has more again (in a content that is reused).
  let spare: Place<T>[] = [];
  const [parked, setParked] = createSignal<readonly Element[]>([], { ownedWrite: true });
  // The items' places. An item keeps its place, wherever it moves; a new item takes the place of one that
  // went, at its index when it can: a row given another row's cards keeps its boxes.
  const places = createMemo<readonly Place<T>[]>(() => {
    const now = items();
    const was = all;
    const list: Place<T>[] = Array.from({ length: now.length });
    const free = new Set(was);
    const open: number[] = [];
    now.forEach((item, i) => {
      if (was[i] && was[i]!.item === item) free.delete((list[i] = was[i]!));
      else open.push(i);
    });
    if (open.length && free.size) {
      const by = new Map<T, Place<T>[]>();
      for (const place of free) by.set(place.item, [...(by.get(place.item) ?? []), place]);
      for (const i of open) {
        const place = by.get(now[i]!)?.shift();
        if (place) free.delete((list[i] = place));
      }
    }
    const last = untrack(held);
    const focused = last?.box && contains(last.box, untrack(active)) ? last : undefined;
    for (const i of open) if (!list[i] && free.delete(was[i]!)) list[i] = was[i]!;
    // The focused item's place never goes to an item elsewhere: the focus would jump there with it.
    const others = [...free].filter((place) => place !== focused).concat(spare);
    for (const i of open) list[i] ??= others.shift() ?? makePlace(now[i]!, i);
    const keep = around && !once ? others : [];
    const gone = focused && free.has(focused) ? [focused] : [];
    if (!keep.length) gone.push(...others);
    for (const place of gone) {
      place.dispose();
      place.content?.dispose();
    }
    for (const place of keep) if (place.at !== -1) place.setAt((place.at = -1));
    list.forEach((place, i) => {
      place.item = now[i]!;
      if (place.at !== i) place.setAt((place.at = i));
    });
    if (spare.length || keep.length) setParked(keep.map((place) => place.element));
    spare = keep;
    return (all = list);
  });
  around?.park(parked);

  // Contents given another item since the last effect: their lists still are where the last one's were.
  const given = new Set<Content<T>>();
  const give = (content: Content<T>, place: Place<T>) => {
    if (content.item !== place.item && content.node && !given.has(content)) {
      if (content.place !== place) content.place.kept = { item: content.item, restore: keepLists(host, content.node, plain) };
      given.add(content);
    }
    content.place = place;
    content.give(place.item, place.at);
  };
  // The most contents needed at once, and those held for the next keys.
  let most = 0;
  let reserved = 0;
  // Contents that may be made one by one: `turns` counts those asked for, `taken` those made.
  const [turns, setTurns] = createSignal(0, { ownedWrite: true });
  let taken = 0;
  let waits = false;
  // Whether what waits only takes another item, in a row that does not show yet.
  let gives = false;
  // Which place has which content. Those near the view and the focus have their own item's; the others
  // keep what they had until a place needs one, the farthest first.
  const contents = createMemo<ReadonlyMap<Place<T>, Content<T>>>((was) => {
    const list = places();
    const focus = held();
    const next = new Map<Place<T>, Content<T>>();
    const wanted: Place<T>[] = [];
    let [lo, hi] = [Infinity, -Infinity];
    list.forEach((place, i) => {
      if (place !== focus && !near.near(i)) return;
      // While the page around moves, a row makes none ahead: its cards out of view wait for the rest.
      if (place !== focus && around?.moving() && !near.moving() && !near.shows(i)) return;
      wanted.push(place);
      lo = Math.min(lo, i);
      hi = Math.max(hi, i);
    });
    const isNear = new Set(wanted);
    for (const [place, content] of was ?? []) {
      // Its box went, and the content with it; or it is one item's alone, and that is not near or is another now.
      if (all[place.at] !== place && !spare.includes(place)) continue;
      if (once && (!isNear.has(place) || content.item !== place.item)) {
        if (content.item === place.item && content.node) place.kept = { item: place.item, restore: keepLists(host, content.node) };
        content.dispose();
      } else next.set(place, content);
    }
    // While a key is held, the row after those is given its item in the frames before the key that shows it.
    const ahead = !once && vertical && moving() ? list[step > 0 ? hi + 1 : lo - 1] : undefined;
    const away = (place: Place<T>) => (place.at < 0 ? Infinity : place.at < lo ? lo - place.at : place.at - hi);
    const free = [...next.keys()].filter((place) => !isNear.has(place) && place !== ahead).sort((a, b) => away(b) - away(a) || 0);
    let missing = wanted.filter((place) => !next.has(place));
    // The focused item first, then those that show.
    const rank = (place: Place<T>) => (place === focus || near.wants(place.at) ? 0 : near.shows(place.at) ? 1 : 2);
    missing.sort((a, b) => rank(a) - rank(b) || a.at - b.at);
    const slow = moving() && cost() * (missing.length - free.length) > SLOW;
    const shows = inView();
    let allowed = turns() - taken;
    const make = (place: Place<T>, now: boolean) => {
      if (!now && allowed <= 0) return void (waits = true);
      if (!now) allowed--;
      next.set(place, makeContent(place));
    };
    waits = gives = false;
    for (const place of missing) {
      const from = once ? undefined : free.shift();
      if (from) {
        next.set(place, next.get(from)!);
        next.delete(from);
      } else make(place, rank(place) === 0 || (shows && !slow && rank(place) === 1));
    }
    most = Math.max(most, wanted.length);
    if (ahead && next.get(ahead)?.item !== ahead.item && (next.has(ahead) || free.length)) {
      if (allowed > 0) {
        if (!next.has(ahead)) {
          const from = free.shift()!;
          next.set(ahead, next.get(from)!);
          next.delete(from);
        }
        allowed--;
        isNear.add(ahead);
      } else waits = gives = true;
    }
    // The cards of such a row, a few at a time; all that are left once it shows.
    let left = around && !shows && moving() ? allowed * GIVES : Infinity;
    // A held key goes through the items that show, those it leaves behind and the next one: the list of
    // rows holds as many contents once the remote rests, so the key makes none.
    if (!once && vertical && resting()) {
      reserved = Math.max(reserved, near.showing() + 2 * SCROLL_LAG + 1);
      for (let i = hi + 1; i < list.length && next.size < reserved && !waits; i++) if (!next.has(list[i]!)) make(list[i]!, false);
      for (let i = lo - 1; i >= 0 && next.size < reserved && !waits; i--) if (!next.has(list[i]!)) make(list[i]!, false);
    }
    // What was allowed and not used is no more.
    taken = turns();
    while (free.length && next.size > Math.max(most + SPARE, reserved)) {
      const place = free.shift()!;
      next.get(place)!.dispose();
      next.delete(place);
    }
    for (const [place, content] of next) {
      if (content.item === place.item) give(content, place);
      else if (isNear.has(place)) {
        if (left-- > 0) give(content, place);
        else waits = gives = true;
      }
      content.place = place;
    }
    for (const place of [...list, ...spare]) {
      const content = next.get(place);
      if (content !== place.content) place.show((place.content = content));
      const ready = !!content && content.item === place.item;
      if (ready !== place.ready) place.setReady((place.ready = ready));
    }
    return next;
  });

  const waiter: Waiter = {
    now: () => moving() && (gives || inView()),
    later: resting,
    cost: () => (gives ? 0 : cost()),
    make: () => setTurns((n) => n + 1),
  };
  onCleanup(() => {
    leave(waiter);
  });
  createEffect(
    () => [contents(), moving(), resting()] as const,
    () => {
      for (const content of given) {
        const { node, place } = content;
        if (!node) continue;
        if (!place.hasLength() && content.size) place.setLength(content.size);
        // The lists in it start over, or go back to where they were with this item.
        if (!contains(node, untrack(active))) {
          startOver(node);
          if (place.kept?.item === content.item) place.kept.restore?.(node);
        }
        for (const read of content.lists) read();
      }
      given.clear();
      for (const place of all) {
        if (!place.content || !near.wants(place.at)) continue;
        near.takesFocus(place.at);
        back(place.content);
        land(place);
        break;
      }
      if (!waits) return leave(waiter);
      waiters.add(waiter);
      next();
    },
  );
  const startOver = (node: HostNode) => {
    const state = host.listState?.(node);
    if (state && (state.offset || state.selected)) host.restoreList?.(node, { offset: 0, selected: 0 });
    if (!plain.has(node)) for (const child of host.childNodes?.(node) ?? []) startOver(child);
  };

  // The focus may come to the item the list remembers, which is no change of its selection.
  createEffect(active, (node) => {
    for (let n = node; n; n = host.parentNode?.(n) ?? null) if (boxes.has(n)) return hold(boxes.get(n));
  });
  // Items put in front of the focused one, or taken out: the window goes along with it.
  createEffect(places, () => {
    const now = untrack(held);
    if (now && all[now.at] === now) near.focus(now.at);
    else if (now) setHeld(undefined);
  });

  let list: HostNode | undefined;
  if (around) {
    // The content around was given another item, and this list its items and its place.
    const read = () => {
      const selected = (list && host.listState?.(list)?.selected) ?? 0;
      setHeld(all[selected]);
      near.focus(selected);
    };
    around.lists.add(read);
    onCleanup(() => around.lists.delete(read));
  }
  const rest = omit(props, "each", "children", "displaySize", "bufferSize", "scrollIndex", "reuse", "onEndReached", "onEndReachedThreshold", "onSelectedChange", "platform", "ref") as ListProps;
  return (
    <HostList
      {...rest}
      ref={(node: HostNode) => {
        list = node;
        if (typeof props.ref === "function") (props.ref as (node: HostNode) => void)(node);
      }}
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
