// Rows (a grid's, a virtual list's items, or a rail's cards) created only near the view: a long grid keeps one empty box per row, as tall
// as the row, so the scroller's length (and a scroll bar's thumb) is the whole grid's, and fills only the
// rows that show, a row's height above and below them, and the rows next to the focus. A rail does the
// same along its row: one box per card, as wide as the card. Where the rows show comes from
// the adapter (`view`, heard again through `onScroll` after a key's scroll, a reveal, a pointer's
// scroll frame or a layout): nothing runs per frame for it. An adapter without them gets every row.
import { createSignal, onCleanup, untrack } from "solid-js";
import { SCROLL_LAG, type Orientation } from "@tv-ui/core";
import { useViewport } from "./components";
import { useHost } from "./context";
import type { HostNode } from "./types";

export interface RowWindow {
  /** Whether rows are created only near the view (the adapter gives `view` and `onScroll`). */
  readonly windowed: boolean;
  /** Whether row `r` is created now. Reactive. */
  near(r: number): boolean;
  /**
   * The ref of row `r`'s box: `r` is its place, or a function giving it when it moves (a card keyed by
   * id, with items put in front). Call it during the row's setup: the box is forgotten with the row.
   */
  place(r: number | (() => number)): (node: HostNode) => void;
  /**
   * Whether row `r` must be whole now: it shows, or the next key can reach it. Another row that is
   * near may be made little by little. Reactive.
   */
  shows(r: number): boolean;
  /** Whether the rows were made a while ago and the focus has not moved in the last moments. Reactive. */
  resting(): boolean;
  /** Whether the focus moved in the last moments, in rows made a while ago (not as the focus is given back on a screen just shown). Reactive. */
  moving(): boolean;
  /** How many rows show now. Reactive. */
  showing(): number;
  /** Row `r` holds the focus: it and the rows next to it are created. */
  focus(r: number): void;
  /**
   * A row that is not created took the focus (its stand-in did, say focus given back to a far row):
   * create it, and give the focus to its row once made (`takesFocus`).
   */
  enter(r: number): void;
  /** Whether row `r` was created to take the focus (read once, as it is made), and forgets it. */
  takesFocus(r: number): boolean;
  /** Whether row `r` is to take the focus once made (`enter`), without forgetting it. */
  wants(r: number): boolean;
}

/** How long after the last scroll or focus change the rows out of view are made or dropped. */
const SETTLE = 350;

type Range = readonly [number, number];
const within = (r: number, [lo, hi]: Range) => r >= lo && r <= hi;

/**
 * The rows of a grid to create: those that show, the focused one, those within `buffer()` pixels of
 * the view and the rows next to the focus, so an arrow lands on a row that exists and the next rows
 * are there before they show. While the focus moves (a remote key, whose scroll follows it), the rows
 * out of view are made and dropped only once it has settled, so the frames of the key's scroll stay
 * free; until then every row that showed at the last SCROLL_LAG + 1 places the scroll was sent to
 * stays made (the adapters keep a held key's scroll within SCROLL_LAG steps of its target), so it never
 * shows an empty place where a row was dropped; any other scroll (a wheel, a drag, a swipe and its
 * glide) makes them at once, so a fast glide never shows an empty row. Reading where the rows show
 * costs a few `view` calls (the rows follow one another: a binary search), and none when the rows
 * show where they did (another list scrolled). `sizeOf(r)` is row `r`'s box length along `orientation` (`vertical`, a
 * grid's rows, by default; `horizontal` for a rail's cards).
 */
export function useRowWindow(options: {
  count: () => number;
  sizeOf: (r: number) => number;
  buffer: () => number;
  orientation?: Orientation;
  /** The row that takes the focus first: the first rows made start there. Read once. Default 0. */
  first?: number;
  /**
   * The rows are reused (`useRecycler`): a row the window no longer wants keeps its content until a
   * row coming into view takes it, so nothing is dropped while the focus moves, and only the rows
   * that may show then (the focused one, those shown at the last places the scroll was sent to) are
   * wanted. The others are what the next rows are made from.
   */
  reused?: boolean;
}): RowWindow {
  const host = useHost();
  const windowed = !!(host.view && host.onScroll);
  const o = options.orientation ?? "vertical";
  const slots = new Map<HostNode, () => number>();
  const first = options.first ?? 0;
  const [focused, setFocused] = createSignal(first);
  // Before the first reading, the rows that fill the stage from its start, with the buffer.
  const viewport = useViewport();
  const guess: Range = [first, first + untrack(() => Math.ceil(((o === "vertical" ? viewport().height : viewport().width) + options.buffer()) / Math.max(1, options.sizeOf(1))))];
  // The rows that show, and those within the buffer of the view.
  const [shown, setShown] = createSignal<Range>(guess);
  const [buffered, setBuffered] = createSignal<Range>(guess);
  // What was wanted when the focus last settled: the buffered rows and the focus.
  const [settled, setSettled] = createSignal<{ rows: Range; focus: number }>({ rows: guess, focus: first });
  // The focus moved in the last moments: the rows out of view wait for it to settle.
  const [moving, setMoving] = createSignal(false);
  // The rows shown at the last places the scroll was sent to while the focus moves. A held key sends
  // the scroll on before it gets there, but the adapters keep it within SCROLL_LAG steps of where it
  // was sent (`catchUp`): it draws somewhere between the last SCROLL_LAG + 1 places, so the rows shown
  // at them stay made, and the rows it left behind are free for the ones ahead.
  const [passed, setPassed] = createSignal<readonly Range[]>([]);
  let wanted = -1;
  let entered = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      setSettled({ rows: untrack(buffered), focus: untrack(focused) });
      setMoving(false);
      setPassed([]);
    }, SETTLE);
  };
  const moved = () => {
    if (!untrack(moving)) setMoving(true);
    settle();
  };
  // Nothing is made ahead while a screen is being shown (Back gives its focus and scroll back then).
  const [started, setStarted] = createSignal(false);
  const starter = setTimeout(() => setStarted(true), SETTLE);
  onCleanup(() => (clearTimeout(timer), clearTimeout(starter)));

  // What the last reading saw: the same first and last places, count and buffer read the same rows again.
  let seen = "";
  // The rows' boxes by place, built again only when a box comes or goes or a row moves.
  let nodes: (HostNode | undefined)[] = [];
  let stale = true;
  // The lists around a rail's boxes: along its row, only their scroll or layout moves its cards.
  let around: Set<HostNode> | undefined;
  const measure = (lists?: readonly HostNode[]) => {
    const count = options.count();
    if (!count) return;
    if (stale || nodes.length !== count || slots.get(nodes[0]!)?.() !== 0 || slots.get(nodes[count - 1]!)?.() !== count - 1) {
      stale = true;
      nodes = Array.from({ length: count });
      for (const [node, at] of slots) {
        const r = at();
        if (r >= 0 && r < count) nodes[r] = node;
      }
      // A row with no box yet (a page being added) is read at the next scroll or layout.
      for (const node of nodes) if (!node) return;
      stale = false;
      around = undefined;
    }
    // Another rail scrolled (a held Left or Right): this one reads nothing. Up and Down scroll the page
    // around every rail, so each reads its cards again.
    if (lists && o === "horizontal" && host.parentNode) {
      if (!around) {
        around = new Set();
        for (let n = host.parentNode(nodes[0]!); n; n = host.parentNode(n)) around.add(n);
      }
      if (!lists.some((list) => around!.has(list))) return;
    }
    const view = (r: number) => host.view!(nodes[r]!, o);
    // Cheap first: the first and last rows show where they did (another list scrolled), nothing changed.
    const v0 = view(0);
    const vn = view(count - 1);
    // Not laid out yet: the rows all sit at the start.
    if (count > 1 && vn.start === v0.start) return;
    const buffer = options.buffer();
    const key = `${count} ${buffer} ${v0.start} ${v0.end} ${vn.start}`;
    if (key === seen) return;
    seen = key;
    // Rows follow one another, so where each shows only goes down with `r`: the first row whose end
    // comes past `edge` of the view's start, and the last whose start comes before `edge` past its end.
    const firstPast = (edge: number) => {
      let [a, b] = [0, count];
      while (a < b) {
        const m = (a + b) >> 1;
        if (view(m).start < options.sizeOf(m) + edge) b = m;
        else a = m + 1;
      }
      return a;
    };
    const lastBefore = (edge: number) => {
      let [a, b] = [-1, count - 1];
      while (a < b) {
        const m = (a + b + 1) >> 1;
        if (view(m).end > -edge) a = m;
        else b = m - 1;
      }
      return a;
    };
    /** The rows within `edge` of the view; none is a range that holds no row. */
    const rows = (edge: number): Range => {
      const [a, b] = [firstPast(edge), lastBefore(edge)];
      return a > b ? [-1, -2] : [a, b];
    };
    const [ahead, now] = [rows(buffer), rows(0)];
    const same = (a: Range, b: Range) => a[0] === b[0] && a[1] === b[1];
    const was = untrack(shown);
    if (!same(was, now)) {
      setShown(now);
      // The places the scroll was sent to last, the one it left first among them.
      if (untrack(moving)) setPassed((ranges) => [now, ...(ranges.length ? ranges : [was])].slice(0, SCROLL_LAG + 1));
    }
    if (!same(untrack(buffered), ahead)) {
      setBuffered(ahead);
      // At rest the buffer is what is wanted: a later key starts from it, not from an older one.
      if (!untrack(moving)) setSettled({ rows: ahead, focus: untrack(focused) });
    }
  };
  if (windowed) onCleanup(host.onScroll!(measure));

  return {
    windowed,
    near: (r) => {
      if (!windowed) return true;
      const f = focused();
      if (r === f || within(r, shown())) return true;
      const beside = Math.abs(r - f) <= 1;
      if (!moving() && (within(r, buffered()) || beside)) return true;
      // A grid's next row is there for the next key even where the view shows one row.
      if (options.reused && o === "vertical" && beside) return true;
      if (options.reused) return passed().some((range) => within(r, range));
      const later = settled();
      return within(r, later.rows) || Math.abs(r - later.focus) <= 1 || passed().some((range) => within(r, range));
    },
    shows: (r) => !windowed || within(r, shown()) || Math.abs(r - focused()) <= 1,
    resting: () => !moving() && started(),
    moving: () => moving() && started(),
    showing: () => shown()[1] - shown()[0] + 1,
    place: (r) => {
      const at = typeof r === "number" ? () => r : r;
      let box: HostNode | undefined;
      onCleanup(() => {
        if (box) slots.delete(box);
        stale = true;
      });
      return (node) => {
        slots.set((box = node), at);
        stale = true;
      };
    },
    focus: (r) => {
      // The focus coming into rows made a while ago is a move too, more keys likely follow; not as a
      // screen just shown gets its focus.
      if (untrack(focused) === r && (entered || !untrack(started))) return;
      entered = true;
      setFocused(r);
      moved();
    },
    enter: (r) => {
      wanted = r;
      setFocused(r);
      moved();
    },
    takesFocus: (r) => {
      if (wanted !== r) return false;
      wanted = -1;
      return true;
    },
    wants: (r) => wanted === r,
  };
}
