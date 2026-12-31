// What both browser adapters' opt-in `virtualScrollMargin` extension shares: a VirtualList with
// `scrollMargin`. It is the adapter's own List, so the margins, the ends, the scroll range, `listState`
// and `restoreList` are a List's with nothing of their own here. Its children are one box per item, as
// long as the item; only the boxes near the view and the focus hold their item's content (`useRowWindow`).
// Focus given to a box without it (Back to a far row) lands on a stand-in, which has the content made and
// hands the focus on.
//
// A list of a few items (a page of two rows, a short row) makes them all at once and has no window until it
// grows: on a slow TV reading the window's code costs more than it saves there.
//
// On a slow TV making a row of cards takes longer than a held key leaves. So the first frame makes what
// shows, and after it a page makes the rows next to those, a few cards at a time so no frame waits long,
// until it holds `KEPT` of them, which stay: a held key among them makes nothing, as in a List. A key goes
// first, along a row too: until it rests only what the next one needs is made. Past those kept, contents
// are used again: one that leaves the window is given the item that comes into it (`item()` and `index()`
// change) and moves to its box. A list in it (a row's cards) then has other items: its boxes and cards are
// given those the same way, and go back to where that row was last. What shows is never left for later:
// only what is off the screen is made little by little. An item whose function reads `item()` once, as it
// is made, cannot be given another: its contents are made anew.
import { createContext, createEffect, createMemo, createRoot, createSignal, flush, getObserver, getOwner, omit, onCleanup, runWithOwner, untrack, useContext, type Accessor, type Element } from "solid-js";
import { SCROLL_LAG, globalScope, microtask } from "@tv-ui/core";
import { Box, Focusable, HostList, useActiveNode, useViewport } from "./components";
import { HostProvider, useHost } from "./context";
import { animationFrames } from "./dom";
import { keepLists } from "./keep-lists";
import { HELD_GAP, RELEASE_GAP } from "./key-hold";
import { useRowWindow } from "./row-window";
import type { HostAdapter, HostLayout, HostNode, ListProps, VirtualListProps } from "./types";

/** What {@link virtualScrollMarginAdapter} may need of an adapter. */
export interface VirtualScrollMarginPlatform {
  /** Called with each item's box as it is made. */
  box?(node: HostNode): void;
  /** Whether focus given to a box lands on a control in it. Default: the adapter's `hasFocusable`. */
  takesFocus?(node: HostNode): boolean;
  /**
   * Leaves a page's row far from the view out of what is drawn, or takes it back in; it keeps its place in the layout. For a
   * renderer that walks every node it may draw.
   */
  leaveOut?(node: HostNode, out: boolean): void;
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
  /** Reactive. */
  index(): number;
  /** Its place in the window; none in a small list. */
  place?: Place<T>;
  node?: HostNode;
  /** Its length as last laid out. */
  size: number;
  element: Element;
  /** The virtual lists in it: each reads where it rests again. */
  lists: Set<() => void>;
  /** The most cards a list in it has: the row to give a row that may be longer. */
  cards: number;
  /** What the lists in it are told, and wait under. */
  around: Around;
  /** Whether it is left out of what is drawn; undefined until that was looked at. */
  out?: boolean;
  dispose(): void;
}

/** What a list in an item's content knows of the list around it. */
interface Around {
  /** Whether the item shows, or the next key may reach it. Reactive. */
  shows(): boolean;
  /** Whether the page's first frame was drawn: what is made now is made ahead. */
  opened(): boolean;
  /** How many views of cards a row may have and still be made whole: 0 where the items of the list around are given others' contents. */
  keeps(): number;
  /** Whether the focus moves in the list around. Reactive. */
  moving(): boolean;
  /** How soon the keys may come to the item: the least is the first. */
  turn(): number;
  /** The most contents a list in any item of the list around needed at once, when items are given others' contents (else 0). Reactive. */
  widest(): number;
  widen(count: number): void;
  /** The least length of an item in any such list, once one is laid out: a new row's cards are as long, most likely. */
  sizes: { least: number };
  lists: Set<() => void>;
  /** Told by such a list how many cards it has. */
  holds(count: number): void;
  /** Keeps boxes the list has no item for now, out of sight in the content. */
  park(boxes: () => readonly Element[]): void;
}
const AroundContext = createContext<Around | null>(null);

/** Lists with no list in them, as a walk found them (a row of cards): a held key's reused rows are not walked to their last card. */
const plain = new WeakSet<HostNode>();

/** The vertical lists of this module. */
const columns = new WeakSet<HostNode>();

/** The boxes that hold a stand-in beside an item's content, and whose they are. */
const wraps = new WeakMap<HostNode, Place<any>>();
/** What hears that the focus is in an item's box, whichever list it is in. */
const holders = new WeakMap<HostNode, () => void>();
/** The lists of this module. */
const lists = new WeakSet<HostNode>();
/** What such a box shows: its item's content, once it has it. */
const inside = (node: HostNode): HostNode | undefined => {
  const place = wraps.get(node);
  return place?.ready ? place.content?.node : undefined;
};

/** Runs `use` as under another adapter. */
function withHost<R>(adapter: HostAdapter, use: () => R): R {
  let result: R;
  let inner: unknown = HostProvider({
    adapter,
    get children() {
      result = use();
      return null;
    },
  });
  while (typeof inner === "function") inner = (inner as () => unknown)();
  return result!;
}

/** Contents kept on top of the most a list needed at once, for focus given to far items. */
const SPARE = 2;
/** How many items of a vertical list (a page's rows) keep their contents: more than a home screen has, and few of a long list. */
const KEPT = 48;
/** How many rows of a page the first frame makes: a key held from it on finds those it comes to first there, and draws. */
const START = 12;
/** How many cards a row of such a page has made, and any other row once the focus rests in it: a key held along it then only scrolls, as in a List. */
const ALONG = 32;
/** How long lists make contents in one go, in ms: no other is begun after it. About a frame, since a key may come soon. */
const WORK = 16;
/** The same while no key came for `LONG` ms, or none yet: a page just shown is whole sooner. */
const FIRST = 50;
const LONG = 3000;
/** How long after a key the making goes on, in ms: longer than a slow remote's time between two repeats. */
const PAUSE = 350;
/** The same for what the keys do not come to soon, while presses follow one another: their frames are for the scroll. */
const REST = 1200;
/** How many rows ahead of the focus are soon needed. */
const SOON = 4;
/** How many cards of a row that does not show yet are made, or given their items, at a time. */
const GIVES = 3;
/** How many rows before and after those that show are drawn: a held key's scroll trails its focus by fewer. */
const DRAWN = 2;
/** How many rows are left out of the drawing in a frame, at rest. */
const OUTS = 3;
/** How long a held key waits for the next row at most, in ms. */
const WAIT = 2000;
/**
 * Presses of one key that follow one another faster than this, in ms, are a held key's from the fifth on (`RUNS` before it):
 * some remotes let the key go before each repeat, and no finger presses that fast for long.
 */
const RUN = 150;
const RUNS = 4;
/** No boxes. */
const NONE: readonly Element[] = [];
/** A turn after every row's. */
const LAST = 1e6;

/** A list with something to make ahead. */
interface Waiter {
  /** The item's content it is in; none for a page. */
  around: Around | null;
  /** How soon the keys may come to it: the least goes first. */
  turn(): number;
  moving(): boolean;
  /** Whether it waits for what the next key needs. */
  now(): boolean;
  /** Whether it waits for what a few more keys may need. */
  soon(): boolean;
  make(): void;
  frames: NonNullable<HostAdapter["frames"]>;
}
const waiters = new Set<Waiter>();
let cancel: (() => void) | undefined;
/** Whether the focus moved in the last moments, in any of these lists: Right held along a row stops the page's making too. */
let busy: ReturnType<typeof setTimeout> | undefined;
/** The same, for longer: more presses may follow. */
let resting: ReturnType<typeof setTimeout> | undefined;
/** When it last did. */
let touched = -Infinity;
/** Whether a held key waits for a row: it is made then, a slice a frame, with no pause between. */
let wanting = false;
const touch = () => {
  wanting = false;
  touched = performance.now();
  clearTimeout(busy ?? resting);
  // One timer after the other: a held key sets one a press.
  busy = setTimeout(() => {
    busy = undefined;
    resting = setTimeout(() => {
      resting = undefined;
      next();
    }, REST - PAUSE);
    next();
  }, PAUSE);
};
const stirs = () => busy !== undefined || untrack(() => [...waiters].some((waiter) => waiter.moving()));
/** The lists whose turn may come: while the focus moves, only those that wait for what the next key needs, and for a while after it what the next few do. */
const due = (): Waiter[] => {
  const all = [...waiters];
  if (stirs()) return all.filter((waiter) => waiter.now());
  return resting !== undefined ? all.filter((waiter) => waiter.soon()) : all;
};
/**
 * Has the lists that wait make a content each in turn, those the keys may come to first before the others. A held key
 * goes first: the rest waits until it rests. `took`: how long the last go was.
 */
function next(took = 0): void {
  if (cancel || !due().length) return;
  const go = () => {
    cancel = undefined;
    const from = performance.now();
    let spent = 0;
    do {
      let first: Waiter | undefined;
      let least = Infinity;
      for (const waiter of due()) {
        const turn = untrack(waiter.turn);
        if (!first || turn < least) [first, least] = [waiter, turn];
      }
      if (!first) return;
      waiters.delete(first);
      first.make();
      flush();
      spent = performance.now() - from;
    } while (spent < (from - touched > LONG ? FIRST : WORK) && !stirs());
    next(spent);
  };
  const [waiter] = due();
  const stop = waiter!.frames(() => {
    stop();
    // A key waits for it: one slice in each frame, since a browser may hold a task back for many frames while a key comes.
    if (wanting) return go();
    // After that frame, in a task of its own: made in the frame, one after the other, a browser on a slow TV hands over no key
    // until all is made, seconds later. While the focus moves, as long after it as the last go took: the frames get their half,
    // and where keys leave no time to draw, none of it goes to a row that may never show.
    const timer = setTimeout(go, stirs() ? took : 0);
    cancel = () => clearTimeout(timer);
  });
  cancel = stop;
}

/** Takes a list out of those that wait, and ends the wait with the last one. */
function leave(waiter: Waiter): void {
  waiters.delete(waiter);
  if (waiters.size) return;
  cancel?.();
  cancel = undefined;
}

type MarginListProps<T> = VirtualListProps<T> & { platform: VirtualScrollMarginPlatform & Pick<HostAdapter, "parentNode"> };

/** What a list and its contents share. */
interface Shared<T> {
  owner: ReturnType<typeof getOwner>;
  vertical: boolean;
  /** Whether contents are made anew for each item: `reuse={false}`, or `children` read an item once. */
  once: boolean;
  /** See `Around.sizes`. */
  sizes: { least: number };
  list?: HostNode;
  made?: Window<T>;
  /** The window over the items (`made`); none while the list is small. Reactive. */
  window(): Window<T> | undefined;
}

/** The window over a list's items, as its contents and its list ask it. */
interface Window<T> {
  elements(): Element;
  hold(index: number): void;
  shows(content: Content<T>): boolean;
  sized(content: Content<T>): void;
  opened(): boolean;
  moving(): boolean;
  turn(content: Content<T>): number;
  keeps(): number;
  widest(): number;
  widen(count: number): void;
}

const lengthIn = (vertical: boolean, box: Partial<HostLayout>) => (vertical ? box.height : box.width) ?? 0;
/** How many rows a page's first frame makes: more where the app asks for a longer buffer. */
const firstRows = (props: VirtualListProps<any>) => Math.max(START, props.displaySize + (props.bufferSize ?? 2));
const itemsOf = <T,>(props: VirtualListProps<T>) => (props.each || []) as readonly T[];

/** Has `children` make an item's content, in a box of its own. */
function makeContent<T>(props: MarginListProps<T>, shared: Shared<T>, first: T, at: number, place?: Place<T>): Content<T> {
  return runWithOwner(shared.owner, () =>
    createRoot((dispose) =>
      untrack(() => {
        const owner = getOwner();
        const around = useContext(AroundContext);
        const { vertical } = shared;
        const [item, setItem] = createSignal<{ item: T }>({ item: first }, { ownedWrite: true });
        const [index, setIndex] = createSignal(at, { ownedWrite: true });
        const self: Content<T> = {
          item: first,
          at,
          give(it, i) {
            if (it !== self.item) setItem({ item: (self.item = it) });
            if (i !== self.at) setIndex((self.at = i));
          },
          index,
          place,
          size: 0,
          element: undefined,
          lists: new Set(),
          cards: 0,
          around: undefined as unknown as Around,
          dispose,
        };
        // Read as something is made, with nothing to run again when it changes: these contents cannot be given another item.
        const read = () => {
          if (!shared.once && getOwner() && !getObserver() && untrack(() => props.reuse) === undefined) shared.once = true;
        };
        // Each key's scroll asks it of every row that waits; few hear another answer.
        let shows: (() => boolean) | undefined;
        const of = shared.window;
        const context: Around = (self.around = {
          shows: () => (shows ??= runWithOwner(owner, () => createMemo(() => of()?.shows(self) ?? true)))(),
          opened: () => of()?.opened() ?? true,
          keeps: () => of()?.keeps() ?? 3,
          moving: () => of()?.moving() ?? false,
          turn: () => of()?.turn(self) ?? 0,
          widest: () => of()?.widest() ?? 0,
          widen: (count) => of()?.widen(count),
          sizes: shared.sizes,
          lists: self.lists,
          holds: (count) => void (self.cards = Math.max(self.cards, count)),
          park: (boxes) => void setParks((other) => [...other, boxes]),
        });
        const [parks, setParks] = createSignal<readonly (() => readonly Element[])[]>([], { ownedWrite: true });
        // Disabled, so no focus, key or pointer finds what it holds. There as soon as a list may need it: boxes that
        // left their list before it was made would be off the stage meanwhile, where a renderer frees them.
        const holding = createMemo(() => parks().length > 0);
        self.element = (
          <Box
            ref={(node: HostNode) => (self.node = node)}
            direction={vertical ? "column" : "row"}
            onLayout={(box) => {
              const size = lengthIn(vertical, box);
              if (size <= 0) return;
              self.size = size;
              if (around) around.sizes.least = Math.min(around.sizes.least, size);
              untrack(of)?.sized(self);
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
            {holding() && (
              <Focusable disabled width={0} height={0} alpha={0} clip>
                {parks().map((boxes) => boxes())}
              </Focusable>
            )}
          </Box>
        );
        return self;
      }),
    ),
  );
}

/**
 * A small list makes all its items at once, as a List: the window, whose code a slow TV first has to read, would cost
 * more than the few items it leaves out. When its items change it takes the window, which goes on with the
 * contents made, on the stage where they are. A list in one that has a window has one too.
 */
function MarginList<T>(props: MarginListProps<T>): Element {
  const around = useContext(AroundContext);
  const owner = getOwner();
  const host = useHost();
  const vertical = untrack(() => props.orientation === "vertical");
  const [windowed, setWindowed] = createSignal<Window<T> | undefined>(undefined, { ownedWrite: true });
  const shared: Shared<T> = { owner, vertical, once: untrack(() => props.reuse) === false, sizes: { least: Infinity }, window: () => windowed() ?? shared.made };
  // A page's rows cost more to make ahead than a row's cards.
  const small = untrack(() =>
    around ? (vertical ? 0 : around.keeps() * props.displaySize) : vertical ? firstRows(props) : 2 * props.displaySize,
  );
  // The focus may come to the item a list remembers, which is no change of its selection. One walk up from it tells every list
  // around it: with one each, a key in one row had every row of the page look.
  if (!around)
    createEffect(useActiveNode(), (node) => {
      for (let n = node; n; n = props.platform.parentNode?.(n) ?? null) holders.get(n)?.();
    });
  // A page that goes ends its pause, and lets the next one make its own.
  if (!around)
    onCleanup(() => {
      clearTimeout(busy);
      clearTimeout(resting);
      busy = resting = undefined;
      microtask(() => next());
    });
  // The contents made, those past the list's end for when it is given a longer row's items: out of sight.
  let made: Content<T>[] = [];
  let count = 0;
  let at: number | undefined;
  let parked: Accessor<readonly Element[]> = () => NONE;
  const parks = small > 0 && !!around;
  if (parks) around.park(() => parked());
  const look = around ? undefined : drawnNear(props, shared, host, { count: () => (shared.made ? 0 : count), box: (i) => made[i]!.node, content: (i) => made[i] });
  const elements = createMemo<Element>(() => {
    if (!shared.made) {
      const items = itemsOf(props);
      const shown = made.slice(0, count);
      const same = items.length === count && shown.every((content, i) => content.item === items[i]);
      // Other items altogether (a row given another row's) go to the contents there are, by place.
      if (same || (items.length <= small && !(count && shared.once) && !shown.some((content) => items.includes(content.item)))) {
        if (!same)
          untrack(() => {
            count = items.length;
            if (!parks) for (const content of made.splice(count)) content.dispose();
            items.forEach((item, i) => (made[i] ? made[i].give(item, i) : made.push(makeContent(props, shared, item, i))));
            around?.holds(made.length);
          });
        return made.slice(0, count).map((content) => content.element);
      }
      for (const content of made.splice(count)) content.dispose();
      const window = runWithOwner(owner, () => untrack(() => windowOf(props, shared, made)));
      // What a small list made asks it from now on.
      if (made.length) setWindowed(() => window);
    }
    return shared.made!.elements();
  });
  // Out of the same change as the list's own: a box that left the list and came here an update later would be freed.
  if (parks) parked = createMemo(() => (elements(), made.length > count ? made.slice(count).map((content) => content.element) : NONE));
  if (look) createEffect(elements, look);
  const rest = omit(props, "each", "children", "displaySize", "bufferSize", "scrollIndex", "reuse", "onEndReached", "onEndReachedThreshold", "onSelectedChange", "platform", "ref") as ListProps;
  return (
    <HostList
      {...rest}
      ref={(node: HostNode) => {
        shared.list = node;
        lists.add(node);
        if (vertical) columns.add(node);
        if (typeof props.ref === "function") (props.ref as (node: HostNode) => void)(node);
      }}
      onSelectedChange={(index) => {
        if (shared.made) shared.made.hold(index);
        else if (at !== undefined && at !== index) touch();
        at = index;
        props.onSelectedChange?.(index);
        if (untrack(() => itemsOf(props)).length - 1 - index <= (props.onEndReachedThreshold ?? 0)) props.onEndReached?.();
      }}
    >
      {elements()}
    </HostList>
  );
}

/** A page's rows, by index. */
interface Rows<T> {
  count(): number;
  box(i: number): HostNode | undefined;
  content(i: number): Content<T> | undefined;
}

/**
 * Leaves a page's rows far from the view out of what is drawn, where the adapter can (`leaveOut`): they stay made, and a
 * renderer that walks every node it may draw does not walk them. One made ahead is left out from the start, one that showed
 * once the page rests, a few a frame. They are back as the scroll is sent to them, with those it passes on its way. Returns
 * what looks again, as rows are made; nothing where no row is ever left out.
 */
function drawnNear<T>(props: MarginListProps<T>, shared: Shared<T>, host: HostAdapter, rows: Rows<T>): (() => void) | undefined {
  const { leaveOut } = props.platform;
  if (!leaveOut || !shared.vertical || !host.view || !host.onScroll) return undefined;
  // The rows drawn now, those passed since the page last rested among them.
  let [from, to] = [0, -1];
  let resting: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;
  const end = () => {
    clearTimeout(resting);
    stop = void stop?.();
  };
  onCleanup(end);
  const set = (i: number, out: boolean) => {
    const content = rows.content(i);
    if (!content?.node) return;
    if (!!content.out !== out) leaveOut(content.node, out);
    content.out = out;
  };
  const look = () => {
    const count = rows.count();
    const view = (i: number) => {
      const box = rows.box(i);
      return box && host.view!(box, "vertical");
    };
    const [first, last] = [count > 1 && view(0), count > 1 && view(count - 1)];
    // Not laid out yet: every row is at the start.
    if (!first || !last || first.start === last.start) return;
    // The rows follow one another: the first of them for which `past` holds.
    const find = (past: (view: { start: number; end: number }) => boolean) => {
      let [a, b] = [0, count];
      while (a < b) {
        const m = (a + b) >> 1;
        const v = view(m);
        if (!v || past(v)) b = m;
        else a = m + 1;
      }
      return a;
    };
    // How far a row's start is before the view's grows less from row to row, as does how far it reaches in before the view's end.
    const lo = Math.max(0, find((v) => v.start <= 0) - 1 - DRAWN);
    const hi = Math.min(count - 1, find((v) => v.end <= 0) - 1 + DRAWN);
    if (to < from) [from, to] = [lo, hi];
    [from, to] = [Math.min(from, lo), Math.min(count - 1, Math.max(to, hi))];
    let far = false;
    for (let i = 0; i < count; i++) {
      if (i >= from && i <= to) set(i, false);
      else if (rows.content(i)?.out === undefined) set(i, true);
      far ||= (i < lo || i > hi) && rows.content(i)?.out === false;
    }
    end();
    if (!far) return;
    resting = setTimeout(() => {
      [from, to] = [lo, hi];
      stop = (host.frames ?? animationFrames)(() => {
        let left = OUTS;
        for (let i = 0; i < rows.count() && left; i++)
          if ((i < from || i > to) && rows.content(i)?.out === false) {
            set(i, true);
            left--;
          }
        if (left) stop = void stop?.();
      });
    }, REST);
  };
  onCleanup(host.onScroll((lists) => void ((!lists || (shared.list && lists.includes(shared.list))) && look())));
  return look;
}

/** The window over a list's items: it goes on with the contents `made` by a small list that grew. */
function windowOf<T>(props: MarginListProps<T>, shared: Shared<T>, made: readonly Content<T>[]): Window<T> {
  const host = useHost();
  const viewport = useViewport();
  const active = useActiveNode();
  const { owner, vertical } = shared;
  const around = useContext(AroundContext);
  const direction = vertical ? "column" : "row";
  const lengthOf = (box: Partial<HostLayout>) => lengthIn(vertical, box);
  const items = () => itemsOf(props);
  // An item not made yet is as long as the first one made; before that, its share of the view.
  const [common, setCommon] = createSignal(0, { ownedWrite: true });
  // Once two differ, a list measures them all, so its end is where a List's is, for the wheel too.
  const [varied, setVaried] = createSignal(false, { ownedWrite: true });
  // A new row's from the other rows' cards: with too few made for its first frame, places would be empty in it.
  const hint = around && around.sizes.least < Infinity ? around.sizes.least : 0;
  const guess = () => common() || hint || (lengthOf(props as Partial<HostLayout>) || lengthOf(viewport())) / Math.max(1, props.displaySize);
  const boxes = new Map<HostNode, Place<T>>();
  // The items' places as last made, by index: read by handlers, never tracked.
  let all: Place<T>[] = [];
  // The item that holds the focus, or held it last: made whatever shows, also when items come before it.
  const [held, setHeld] = createSignal<Place<T> | undefined>(undefined, { ownedWrite: true });
  const options: Parameters<typeof useRowWindow>[0] = {
    count: () => items().length,
    sizeOf: (i) => untrack(() => all[i]?.length()) ?? guess(),
    // None before the first items are laid out: the first frame waits for no item that does not show.
    buffer: () => (props.bufferSize ?? 2) * common(),
    orientation: vertical ? "vertical" : "horizontal",
    first: untrack(() => (shared.list && host.listState?.(shared.list)?.selected) ?? props.selected),
    get reused() {
      return !shared.once;
    },
  };
  // Whether every item has its content (a page of few rows, once made): where they show changes nothing then, and is not read.
  let whole = false;
  let unread: (() => void) | undefined;
  const listen: HostAdapter["onScroll"] = (heard) =>
    host.onScroll!((scrolled) => {
      // Up and Down scroll the page around every row, which moves no card along its row: a row hears of its own list alone.
      const lists = around && !vertical ? scrolled?.filter((list) => !columns.has(list)) : scrolled;
      if (lists && !lists.length) return;
      // A row still being made is told when it comes to show.
      if (whole && !waiters.size) unread = () => heard(lists);
      else heard(lists);
    });
  const near = host.onScroll ? withHost({ ...host, onScroll: listen }, () => useRowWindow(options)) : useRowWindow(options);
  // The focus moved in the last moments, also in a page just shown, where the window does not count it.
  const [pressed, setPressed] = createSignal(false, { ownedWrite: true });
  let released: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(released));
  // Memos: a key moves the page's window, and every row in it asks; few hear another answer.
  const moving = createMemo(() => near.moving() || pressed() || !!around?.moving());
  const paused = () => !!around?.moving();
  // Nothing is made ahead before the first frame is drawn.
  const [opened, setOpened] = createSignal(!!around?.opened(), { ownedWrite: true });
  let opening: ReturnType<typeof setTimeout> | undefined;
  const waitFrames = (count: number, then: () => void) => {
    const stop = (host.frames ?? animationFrames)(() => {
      if (count-- > 0) return;
      stop();
      then();
    });
    return stop;
  };
  if (!untrack(opened)) onCleanup(waitFrames(1, () => (opening = setTimeout(() => setOpened(true)))));
  onCleanup(() => clearTimeout(opening));
  // How far an item is from the focus, those the focus moves away from after all others.
  const turnOf = (i: number) => {
    const ahead = (i - (untrack(held)?.at ?? 0)) * step;
    return ahead < 0 ? items().length - ahead : ahead;
  };
  // Items are given others' contents only where there are more of them than keep their own.
  const [widest, setWidest] = createSignal(0, { ownedWrite: true });
  const shares = createMemo(() => !shared.once && items().length > KEPT);
  const inView = () => !around || around.shows();
  const takesFocus = (node: HostNode) => (props.platform.takesFocus ?? host.hasFocusable ?? (() => true))(node);
  // Which way the focus last moved: it goes on that way past an item that turns out to take none.
  let step = 1;
  const hold = (place: Place<T> | undefined) => {
    if (!place) return;
    const from = untrack(held);
    // A row with all its cards has nothing to make, whatever a key does in it: its window hears where the focus is once that changes.
    const still = whole && !!around;
    if (from && from !== place) {
      touch();
      step = place.at < from.at ? -1 : 1;
      if (!still) {
        setPressed(true);
        clearTimeout(released);
        released = setTimeout(() => setPressed(false), PAUSE);
      }
    }
    if (from !== place) setHeld(place);
    if (!still) near.focus(place.at);
  };
  const root = <R,>(make: (dispose: () => void) => R): R => runWithOwner(owner, () => createRoot((dispose) => untrack(() => make(dispose))));

  const makePlace = (item: T, i: number, had?: Content<T>): Place<T> =>
    root((dispose) => {
      const [at, setAt] = createSignal(i, { ownedWrite: true });
      const [own, setOwn] = createSignal(had?.size ?? 0, { ownedWrite: true });
      const [content, setContent] = createSignal<Content<T> | undefined>(had, { ownedWrite: true });
      const [ready, setReady] = createSignal(!!had, { ownedWrite: true });
      const length = () => own() || guess();
      const self: Place<T> = { item, at: i, setAt, length, setLength: setOwn, hasLength: () => untrack(own) > 0, content: had, show: (c) => setContent(() => c), ready: !!had, setReady, element: undefined, dispose };
      /** The ref of the place's box. */
      const boxed = (wrapped = false) => {
        const windowed = near.place(at);
        let box: HostNode | undefined;
        onCleanup(() => box && boxes.get(box) === self && boxes.delete(box));
        return (node: HostNode) => {
          boxes.set((self.box = box = node), self);
          holders.set(node, () => boxes.get(node) === self && hold(self));
          if (wrapped) wraps.set(node, self);
          windowed(node);
          props.platform.box?.(node);
        };
      };
      const wrapped = (enter = boxed(true)) => (
        <Box
          ref={(node: HostNode) => enter(node)}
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
      // An item made with its place is its own box, one node more than in a List, until its contents go to another
      // item: then the place gets a box that stays, with a stand-in.
      const mine = getOwner();
      let first: Content<T> | undefined;
      let box: Element | undefined;
      self.element = createMemo(
        () => {
          if (box) return box;
          content();
          // The signal has what was shown a flush ago.
          const now = self.content;
          if (!now?.node || (first && first !== now)) return (box = runWithOwner(mine, () => untrack(() => wrapped())));
          if (!first) boxed()((first = now).node!);
          return now.element;
        },
        { lazy: true },
      ) as unknown as Element;
      return self;
    });

  const contentFor = (place: Place<T>): Content<T> => makeContent(props, shared, place.item, place.at, place);
  const sized = (content: Content<T>) => {
    const { size } = content;
    if (!untrack(common)) setCommon(size);
    else if (Math.abs(size - untrack(common)) > 0.5) setVaried(true);
    const place = content.place!;
    place.setLength(size);
    // The lists in it have their length now.
    if (place.kept?.item === content.item) back(content);
    place.kept = undefined;
  };

  // The items' boxes among them, which the adapter's own `parentNode` leaves out.
  const parentOf = (node: HostNode): HostNode | null => props.platform.parentNode?.(node) ?? null;
  const contains = (outer: HostNode, node: HostNode | null) => {
    for (let n = node; n; n = parentOf(n)) if (n === outer) return true;
    return false;
  };
  /** Puts the lists in a content where its item's were, unless the focus is there already. */
  const back = (content: Content<T>) => {
    if (content.node && !contains(content.node, untrack(active))) content.place!.kept?.restore?.(content.node);
  };
  /** Hands the focus a stand-in holds on to its item. */
  const land = (place: Place<T>) => {
    const node = place.content?.node;
    if (!node || untrack(active) !== (place.standIn ?? null)) return;
    if (takesFocus(node)) return host.focus(node, { instant: true });
    // It takes no focus (a disabled item, an empty row): on to the next one, as the arrows go.
    for (let i = place.at + step; all[i]; i += step) if (all[i]!.box && takesFocus(all[i]!.box!)) return host.focus(all[i]!.box!, { instant: true });
  };

  all = made.map((content, i) => (content.place = makePlace(content.item, i, content)));
  for (const content of made) if (content.size) sized(content);
  if (made.length) setHeld(all[options.first ?? 0]);
  // The boxes the list has no item for now, kept for when it has more again (in a content that is reused).
  let spare: Place<T>[] = [];
  let parked: Accessor<readonly Element[]> = () => NONE;
  const [spares, setSpares] = createSignal(0, { ownedWrite: true });
  around?.park(() => parked());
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
    // In the change that gives a small list its window, `held` and the boxes are not set yet.
    const last = untrack(held) ?? was[options.first ?? 0];
    const holder = last?.box ?? last?.content?.node;
    const focused = holder && contains(holder, untrack(active)) ? last : undefined;
    for (const i of open) if (!list[i] && free.delete(was[i]!)) list[i] = was[i]!;
    // The focused item's place never goes to an item elsewhere: the focus would jump there with it.
    const others = [...free].filter((place) => place !== focused).concat(spare);
    for (const i of open) list[i] ??= others.shift() ?? makePlace(now[i]!, i);
    const keep = around && !shared.once ? others : [];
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
    spare = keep;
    return (all = list);
  });
  // Out of the same change as the list's own boxes: one that left the list and came here an update later would be off
  // the stage meanwhile, where a renderer frees it.
  if (around) parked = createMemo(() => (places(), spares(), spare.length ? spare.map((place) => place.element) : NONE));

  // Told before the first contents are made: the lists in them ask it.
  shared.made = {
    elements: () => places().map((place) => place.element) as unknown as Element,
    hold: (index) => hold(all[index]),
    shows: (content) => inView() && near.shows(content.index()),
    sized,
    opened: () => untrack(opened),
    moving,
    turn: (content) => turnOf(content.at),
    keeps: () => (untrack(shares) ? 0 : 3),
    widest: () => (shares() ? widest() : 0),
    widen: (count) => void (count > untrack(widest) && setWidest(count)),
  };

  // Contents given another item since the last effect: their lists still are where the last one's were.
  const given = new Set<Content<T>>();
  const give = (content: Content<T>, place: Place<T>) => {
    if (content.item !== place.item && content.node && !given.has(content)) {
      if (content.place !== place) content.place!.kept = { item: content.item, restore: keepLists(host, content.node, plain) };
      given.add(content);
    }
    content.place = place;
    content.give(place.item, place.at);
  };
  // The most contents needed at once, and those held for the next keys (or for another item's longer list).
  let most = 0;
  let reserved = 0;
  // Contents that wait for their turn: `turns` counts those asked for, `taken` those made.
  const [turns, setTurns] = createSignal(0, { ownedWrite: true });
  let taken = 0;
  let waits = false;
  // The items given a content for their length alone, once each (an empty one tells none).
  const measured = new WeakSet<Place<T>>();
  let measuring: (() => void) | undefined;
  onCleanup(() => measuring?.());
  // Whether what waits is a row that does not show yet, but may at the next key.
  let gives = false;
  // Which place has which content. Those near the view and the focus have their own item's; the others
  // keep what they had until a place needs one, the farthest first.
  const contents = createMemo<ReadonlyMap<Place<T>, Content<T>>>((was = new Map(made.map((content) => [content.place!, content]))) => {
    const list = places();
    // Every item has its content (a page of few rows): no key changes that, so none is listened to.
    whole = !shared.once && (!around || around.keeps() > 0) && list.every((place) => was.get(place)?.item === place.item);
    if (whole) {
      waits = false;
      return was;
    }
    const focus = held();
    const next = new Map<Place<T>, Content<T>>();
    const wanted: Place<T>[] = [];
    let [lo, hi] = [Infinity, -Infinity];
    // Whether something waits for the page around to rest: only such a row hears that it does, or a held key's first press would have every row look again.
    let later = false;
    list.forEach((place, i) => {
      if (place !== focus && !near.near(i)) return;
      // While the page around moves, a row makes none ahead: its cards out of view wait for the rest.
      if (place !== focus && untrack(paused) && !near.moving() && !near.shows(i)) return void (later ||= was.get(place)?.item !== place.item);
      wanted.push(place);
      lo = Math.min(lo, i);
      hi = Math.max(hi, i);
    });
    const isNear = new Set(wanted);
    for (const [place, content] of was) {
      // Its box went, and the content with it; or it is one item's alone, and that is not near or is another now.
      if (all[place.at] !== place && !spare.includes(place)) continue;
      if (shared.once && (!isNear.has(place) || content.item !== place.item)) {
        if (content.item === place.item && content.node) place.kept = { item: place.item, restore: keepLists(host, content.node) };
        content.dispose();
      } else next.set(place, content);
    }
    // While a key is held, the row after those is given its item in the frames before the key that shows it.
    const ahead = !shared.once && vertical && moving() ? list[step > 0 ? hi + 1 : lo - 1] : undefined;
    const away = (place: Place<T>) => (place.at < 0 ? Infinity : place.at < lo ? lo - place.at : place.at - hi);
    const free = [...next.keys()].filter((place) => !isNear.has(place) && place !== ahead).sort((a, b) => (vertical ? next.get(b)!.cards - next.get(a)!.cards : 0) || away(b) - away(a) || 0);
    let missing = wanted.filter((place) => !next.has(place));
    // The focused item first, then those that show.
    const rank = (place: Place<T>) => (place === focus || near.wants(place.at) ? 0 : near.shows(place.at) ? 1 : 2);
    missing.sort((a, b) => rank(a) - rank(b) || a.at - b.at);
    let allowed = turns() - taken;
    const make = (place: Place<T>, now: boolean) => {
      if (!now && allowed <= 0) return void (waits = true);
      if (!now) allowed--;
      next.set(place, contentFor(place));
    };
    // The cards of a row out of view, a few at a time.
    let few = allowed * GIVES;
    waits = gives = false;
    const ready = opened();
    // What a held key goes through, those it leaves behind and the next one; at rest, all the list keeps.
    const least = !shared.once && vertical && ready ? near.showing() + 2 * SCROLL_LAG + 1 : 0;
    if (least) reserved = Math.max(reserved, least, moving() ? 0 : KEPT);
    const full = () => next.size >= Math.min(vertical && moving() ? least : reserved, list.length);
    for (const place of missing) {
      // Nothing is used again while the list has not made what it needs.
      const from = shared.once || !(full() || (vertical && moving())) ? undefined : free.shift();
      if (from) {
        next.set(place, next.get(from)!);
        next.delete(from);
      } else if (rank(place) > 1) make(place, false);
      else if (!around || near.wants(place.at) || !ready || inView() || few-- > 0) make(place, true);
      else waits = gives = true;
    }
    most = Math.max(most, wanted.length);
    // Rows for a key held at once, made in the start, which no key waits for: under the key they would take its frames.
    if (!ready && !around && vertical && !shared.once) {
      reserved = Math.min(untrack(() => firstRows(props)), list.length);
      for (let i = Math.max(0, lo); list[i] && next.size < reserved; i++) if (!next.has(list[i]!)) make(list[i]!, true);
    }
    if (ahead && next.get(ahead)?.item !== ahead.item && (next.has(ahead) || free.length || !full())) {
      if (allowed > 0) {
        allowed--;
        if (!next.has(ahead)) {
          const from = full() || moving() ? free.shift() : undefined;
          next.set(ahead, from ? next.get(from)! : contentFor(ahead));
          if (from) next.delete(from);
        }
        isNear.add(ahead);
      } else waits = gives = true;
    }
    // The cards of such a row, a few at a time; all that are left once it shows.
    const gets = () => [...next].some(([place, content]) => content.item !== place.item && isNear.has(place));
    let left = around && gets() && !inView() && moving() ? allowed * GIVES : Infinity;
    // The items next to those, the way the focus goes first, while no key needs the frames.
    // A row of a page whose rows keep their contents is made whole before the focus comes to it: a key held along it then
    // makes and asks nothing, as in a List.
    const rested = !vertical && (around ? around.keeps() > 0 : !!focus);
    if (rested && !shared.once && ready && !moving() && (around || contains(shared.list!, active()))) reserved = Math.min(ALONG, list.length);
    if (!shared.once && (vertical || rested) && ready && !moving()) {
      const fill = (i: number, by: number) => {
        for (; list[i] && !full() && !waits; i += by) if (!next.has(list[i]!)) make(list[i]!, false);
      };
      if (step > 0) fill(hi + 1, 1);
      fill(lo - 1, -1);
      fill(hi + 1, 1);
    }
    // Then the farthest content goes through the items never made, two frames each, for their lengths.
    if (!shared.once && vertical && ready && varied() && !moving() && !waits) {
      const blank = list.find((place) => !place.hasLength() && !next.has(place) && !measured.has(place));
      const from = blank && free.shift();
      if (from) {
        measured.add(blank);
        next.set(blank, next.get(from)!);
        next.delete(from);
        isNear.add(blank);
        measuring?.();
        measuring = waitFrames(1, () => setTurns((n) => n + 1));
      }
    }
    // A short row may be given a longer one: it has as many cards as any row shows, those it has no item for parked.
    if (around && !shared.once && list.length) {
      around.widen(wanted.length);
      around.holds(next.size);
      reserved = Math.max(around.widest(), rested ? reserved : 0);
      if (next.size < reserved && untrack(moving)) later = true;
      while (next.size < reserved && !waits && !later) {
        if (allowed <= 0) waits = true;
        else {
          allowed--;
          const place = makePlace(list[0]!.item, -1);
          next.set(place, contentFor(place));
          spare = [...spare, place];
          setSpares((n) => n + 1);
        }
      }
    }
    if (later) moving();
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
      const whole = !!content && content.item === place.item;
      if (whole !== place.ready) place.setReady((place.ready = whole));
    }
    return next;
  });

  if (!around) {
    const look = drawnNear(props, shared, host, { count: () => all.length, box: (i) => all[i]!.box ?? all[i]!.content?.node, content: (i) => all[i]!.content });
    if (look) createEffect(contents, look);
  }

  // A held key goes on to the next row once that has the cards it will show: until then its repeats are not heard, and the row
  // is made a few cards a frame. Else each repeat would have whole rows made in one go, the next ones come meanwhile, and the
  // frame after them make as many again. A press alone is always heard.
  if (!around && vertical && host.view) {
    let id = "";
    let [at, run, heard] = [0, 0, 0];
    let up = true;
    /** Whether an item has all it shows. */
    const complete = (place: Place<T>) => place.ready && ![...waiters].some((w) => w.around === place.content!.around && w.now());
    const onKey = (e: KeyboardEvent) => {
      // When it was pressed, not when it is heard: presses that came during a long frame are all heard after it.
      const time = e.timeStamp || performance.now();
      const same = e.key === id;
      if (e.type === "keyup") {
        if (same) [up, at] = [true, time];
        return;
      }
      run = same && time - at < (up ? RUN : HELD_GAP) ? run + 1 : 0;
      const repeats = e.repeat || (same && time - at < (up ? RELEASE_GAP : HELD_GAP)) || run >= RUNS;
      [id, up, at] = [e.key, false, time];
      const now = performance.now();
      const by = id === "ArrowDown" ? 1 : id === "ArrowUp" ? -1 : 0;
      const from = untrack(held);
      if (repeats && by === step && from && !shared.once && now - heard < WAIT && contains(shared.list!, untrack(active))) {
        let i = from.at + by;
        while (all[i] && untrack(() => near.shows(i)) && complete(all[i]!)) i += by;
        if (all[i] && !complete(all[i]!)) {
          wanting = true;
          e.preventDefault();
          return e.stopImmediatePropagation();
        }
      }
      heard = now;
    };
    for (const type of ["keydown", "keyup"]) {
      globalScope.addEventListener?.(type, onKey as EventListener, true);
      onCleanup(() => globalScope.removeEventListener?.(type, onKey as EventListener, true));
    }
  }

  const waiter: Waiter = {
    around,
    // A row is made whole before the next; the cards out of view along it wait for every row.
    turn: () => (around ? around.turn() + (gives ? 0 : LAST) : gives ? 0 : turnOf(all.length)),
    moving,
    now: () => gives,
    soon: () => {
      if (gives || around) return gives;
      const at = untrack(held)?.at ?? 0;
      for (let i = at; all[i] && Math.abs(i - at) <= SOON; i += step) if (!all[i]!.ready) return true;
      return false;
    },
    frames: host.frames ?? animationFrames,
    make() {
      setTurns((n) => n + 1);
    },
  };
  onCleanup(() => leave(waiter));
  createEffect(
    contents,
    () => {
      for (const content of given) {
        const { node, place } = content;
        if (!node || !place) continue;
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
      if (!waits || !untrack(opened)) return leave(waiter);
      waiters.add(waiter);
      next();
    },
  );
  const startOver = (node: HostNode) => {
    const state = host.listState?.(node);
    if (state && (state.offset || state.selected)) host.restoreList?.(node, { offset: 0, selected: 0 });
    if (!plain.has(node)) for (const child of host.childNodes?.(node) ?? []) startOver(child);
  };

  if (!around) createEffect(moving, (on) => void (on || next()));
  // Items put in front of the focused one, or taken out: the window goes along with it.
  createEffect(places, () => {
    if (!whole) unread = void unread?.();
    const now = untrack(held);
    if (now && all[now.at] === now) near.focus(now.at);
    else if (now) setHeld(undefined);
  });

  if (around) {
    // The content around was given another item, and this list its items and its place.
    const read = () => {
      const selected = (shared.list && host.listState?.(shared.list)?.selected) ?? 0;
      setHeld(all[selected]);
      near.focus(selected);
    };
    around.lists.add(read);
    onCleanup(() => around.lists.delete(read));
  }
  return shared.made!;
}

/**
 * Gives an adapter's `VirtualList` its `scrollMargin`, for the adapter's `virtualScrollMargin`
 * extension: a list that has one keeps its focused item where the same `List` would, and makes only the
 * items near the view; a list without one is the adapter's own, unchanged. The adapter must have
 * `scrollMargin` on `List` already, and `view` and `onScroll` (its `reveal`).
 */
export function virtualScrollMarginAdapter(adapter: HostAdapter, platform: VirtualScrollMarginPlatform = {}): HostAdapter {
  const plain = adapter.VirtualList;
  const { parentNode, childNodes } = adapter;
  const own = { ...platform, parentNode };
  return {
    ...adapter,
    // The box around an item's content shows in no tree: whether an item has one depends on how it was made, and the way
    // to a card, which the focus memory keeps, must lead to it again on Back.
    ...(parentNode && {
      parentNode(node: HostNode) {
        const parent = parentNode(node);
        return parent && inside(parent) === node ? parentNode(parent) : parent;
      },
    }),
    ...(childNodes && {
      childNodes(node: HostNode) {
        const nodes = childNodes(node);
        return lists.has(node) ? nodes.map((child) => inside(child) ?? child) : nodes;
      },
    }),
    VirtualList: <T,>(props: VirtualListProps<T>): Element =>
      untrack(() => props.scrollMargin) === undefined ? plain(props) : <MarginList {...props} platform={own} />,
  };
}
