// Spring scroll, as under adapter-viestack: the scroll a remote's key gives a list runs on a spring
// instead of the list's 250 ms transition. A held key sends the spring on with the speed it has, so the
// list glides instead of stopping and jumping per key on a slow TV; each frame moves it on at most
// `SPRING_SCROLL_MAX_STEP` ms (a long frame does not make it jump), and it stops on its target instead
// of passing it. A list that is sent on while it glides (it laid out again, its margins) keeps the same
// spring. The wheel, a drag, touch, a scroll bar, a click, Back and `useFocus` scroll as they always do.
// It runs through the reveal's `trailAtMost`, which every eased scroll of a list passes before it
// writes its target: the write starts the list's transition, and the spring takes the renderer node
// over from it before the frame, then steps it each frame toward the list's target until it rests. A
// write of anyone else to the renderer node (the wheel, a drag) ends it. Opt-in:
// `createRendererWith([springScroll({ settle: 700 })], options, target)`, from
// `@tv-ui/adapter-solidtv/spring-scroll`. It applies `reveal`. Without it, `springScroll` on a list is ignored.
import { createEffect, createRoot, runWithOwner } from "solid-js";
import { ElementNode, activeElement } from "@solidtv/solid";
import type { HostAdapterExtension } from "@tv-ui/base";
import { keepInMargin, paceSpringScroll, scrollMarginOf, springScrollChase, springScrollOf, stepSpringScroll, type ScrollMargin, type SpringScrollPace, type SpringScrollSettle, type SpringScrollSpring, type SpringScrollState, globalScope, microtask } from "@tv-ui/core";
import { listHooks } from "./list-hooks";
import { animationFrames, prefersReducedMotion } from "./motion";
import { restList, reveal } from "./reveal";
import { heldBy, isList, orientationOf, placeOf, restingMetrics } from "./view";

/** The app's spring scroll. */
export interface SpringScrollOptions {
  /** How long a key's step takes to come to rest: ms, or `"soft"` (700) or `"firm"` (400). Default `"soft"`. */
  settle?: SpringScrollSettle;
  /** Every list glides unless it says `springScroll={false}`. With false, only lists that say `springScroll`. Default true. */
  all?: boolean;
  /**
   * How far, in pixels, a held key's scroll may trail the focus: the spring stiffens as keys come
   * faster, so the list stays within this of its target and rests soon after the key is let go.
   * Default 400 (`SPRING_SCROLL_MAX_LAG`, about a row of a page); `Infinity` for no bound.
   */
  maxLag?: number;
}

type Lng = Record<"x" | "y", number> & { animateProp?: (name: string, value: number, settings: object) => { stop?(): unknown } | void };

interface Glide extends SpringScrollState {
  list: ElementNode;
  axis: "x" | "y";
  /** Where it goes. The node's own `x` and `y` read where it draws. */
  to: number;
  spring: SpringScrollSpring;
  /** What the glide last wrote to the renderer node: another value there is someone else's. */
  written: number;
  last: number;
}

// Settings that place a value at once: one object, so the renderer reuses its controller for it.
const AT_ONCE = { duration: 0 };

/**
 * Ends the ease `lng` runs along `axis` and holds it at `at`, for the spring to move on from. The
 * zero-length animation that ends it is stopped too: its first frame would write `at` over the spring's.
 */
function holdAt(lng: Lng, axis: "x" | "y", at: number): void {
  lng.animateProp?.(axis, at, AT_ONCE)?.stop?.();
  lng[axis] = at;
}

// A list whose child holds rows of its own (a grid in a page) keeps the focused row, not only the
// focused card, between its margins (`scrollMargin`, else its edges), as it keeps a row that is a child
// of its own: moving as little as it takes, so a key to a row below the view moves the page by that
// row's step (a row and its gap), as from rail to rail, and a key to a row already in full view (back up
// the grid, along a row) moves nothing. The reveal and the margins placed the list for the focused card;
// this moves it on from where they placed it, and a layout that follows (cards made as they come into
// view) leaves the focus where the key put it.
let last: ElementNode | undefined;
let hold: { list: ElementNode; at: number } | null = null;
// Where each vertical list around the focus rested when the key came: a grid's row is kept in the
// margins from there (the reveal may since have moved the page to show the whole grid).
const before = new Map<ElementNode, number>();

const inTree = (node: ElementNode) => {
  let n: ElementNode | undefined = node;
  while (n?.parent) n = n.parent;
  return !!n && (n as { lng?: unknown }).lng !== undefined && n !== node;
};

/** Keeps the focused row of a grid in a gliding list between the list's margins. */
function follow(node: ElementNode, from: ElementNode): void {
  if (activeElement() !== node || !inTree(from)) return;
  let row: ElementNode | undefined;
  let inner: ElementNode | undefined;
  for (let child = node, list = node.parent; list; child = list, list = list.parent) {
    if (!isList(list) || orientationOf(list) !== "vertical") continue;
    if (!row) {
      row = child;
      inner = list;
      continue;
    }
    // A list that scrolls itself is one row of this one: the margins placed it, whole.
    if (!springOf(list) || !heldBy(inner!, list, "vertical")) return;
    // The list's margins, read here: the margins' own module is not needed.
    const { start, end, center } = scrollMarginOf((list as { scrollMargin?: number | ScrollMargin }).scrollMargin);
    // A centred list centres the grid's row itself (the margins' extension).
    if (center) return;
    const m = restingMetrics(list, "vertical");
    const at = placeOf(row, "vertical") - placeOf(list, "vertical");
    const next = keepInMargin(before.get(list) ?? m.offset, at, (row.height as number) || 0, m.viewport, Math.max(0, m.content - m.viewport), start, end);
    if (Math.abs(next - m.offset) >= 0.5) restList(list, "vertical", next);
    hold = { list, at: placeOf(node, "vertical") };
    return;
  }
}

/** Puts the focus back where the key left it, once the reveal or the margins moved the list. */
function keepHeld(): void {
  if (!hold || !last || activeElement() !== last) return;
  const m = restingMetrics(hold.list, "vertical");
  const next = Math.min(Math.max(0, m.content - m.viewport), Math.max(0, m.offset + placeOf(last, "vertical") - hold.at));
  if (Math.abs(next - m.offset) >= 0.5) restList(hold.list, "vertical", next);
}

let watching = false;
/** Follows the focus, once for the app: the first List calls it. */
function watchFocus(): void {
  if (watching) return;
  watching = true;
  // Under no owner: the root outlives the screen whose first List made it.
  runWithOwner(null, () =>
    createRoot(() =>
      createEffect(activeElement, (focused) => {
        const node = focused instanceof ElementNode ? focused : undefined;
        const from = last;
        if (node && node === from && hold) return keepHeld();
        hold = null;
        last = node;
        // Once the margins and the reveal placed the lists for this focus.
        if (node && from && key) microtask(() => follow(node, from));
      }),
    ),
  );
}

/**
 * Turns on the spring scroll for the remote's keys: `springScroll()` for every list at the default
 * settle time, `springScroll({ settle: 450 })` for a firmer glide, `springScroll({ all: false })` for
 * only the lists that ask (`<List springScroll>`). A list's own `springScroll` overrides the app's.
 */
// Whether a real remote key (not the wheel's arrows, which are not trusted) moves the focus now: until
// the task it came in, and what it queued, is done.
let key = false;
// Counts the keys: one key may send a list on twice (the reveal, then its margins).
let keys = 0;
const counted = new WeakMap<ElementNode, number>();
let clear: ReturnType<typeof setTimeout> | undefined;
const heard = new WeakSet<EventTarget>();
const onKey = (e: Event) => {
  if (e.isTrusted === false) return;
  keys++;
  if (!key) {
    before.clear();
    for (let list = last?.parent; list; list = list.parent) if (isList(list) && orientationOf(list) === "vertical") before.set(list, restingMetrics(list, "vertical").offset);
  }
  key = true;
  clearTimeout(clear);
  clear = setTimeout(() => (key = false), 0);
};
/** Hears the window's keys, before the focus manager does (again for a window made since). */
function listen(): void {
  const target = (globalScope as { window?: EventTarget }).window;
  if (!target || heard.has(target)) return;
  heard.add(target);
  target.addEventListener("keydown", onKey, true);
}

// The app's settings, the latest applied.
let app: SpringScrollSpring = springScrollOf();
let all = true;
let maxLag: number | undefined;
// How fast keys move each list's target.
const paces = new WeakMap<ElementNode, SpringScrollPace>();
// The device's recent frame interval, kept from glide to glide: a new glide starts with it.
let devicePace = 0;
const glides = new Map<ElementNode, Glide>();
let stop: (() => void) | undefined;

const contains = (outer: ElementNode, node: ElementNode) => {
  for (let n: ElementNode | undefined = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

const springOf = (list: ElementNode): SpringScrollSpring | null => {
  const own = (list as { springScroll?: boolean | SpringScrollSettle }).springScroll;
  if (own === undefined || own === true) return own || all ? app : null;
  return own === false ? null : springScrollOf(own);
};

function frame(time: number): void {
  for (const g of glides.values()) {
    const lng = g.list.lng as unknown as Lng | undefined;
    // Someone else moved it (the wheel, a drag, a place at once): the glide ends there.
    if (!lng || Math.abs(lng[g.axis] - g.written) > 0.01) {
      glides.delete(g.list);
      continue;
    }
    const done = stepSpringScroll(g, g.to, g.spring, g.last < 0 ? 16 : time - g.last);
    g.last = time;
    devicePace = g.pace ?? devicePace;
    lng[g.axis] = g.written = g.at;
    if (done) glides.delete(g.list);
  }
  if (!glides.size) {
    stop?.();
    stop = undefined;
  }
}

function scrolling(list: ElementNode, axis: "x" | "y", next: number): boolean {
  const lng = list.lng as unknown as Lng;
  const running = glides.get(list);
  if (!(key || running) || prefersReducedMotion()) return false;
  const own = springOf(list);
  if (!own) return false;
  // A key's target sets the pace; the spring stiffens with it, so a held key never leaves it far behind.
  let pace = paces.get(list);
  if (key) {
    paces.set(list, (pace = paceSpringScroll(pace, next, performance.now(), counted.get(list) === keys)));
    counted.set(list, keys);
  }
  const spring = springScrollChase(own, pace?.speed ?? 0, maxLag);
  const glide: Glide = running ?? { list, axis, to: next, spring, at: 0, velocity: 0, written: 0, last: -1, pace: devicePace };
  // Sent on while it glides: on from where the glide drew it, with its speed.
  glide.at = glide.written = lng[axis];
  glide.to = next;
  glide.spring = spring;
  glides.set(list, glide);
  // The write that follows starts the list's transition: once it is made, hold the node where it draws
  // (a zero-length animation also ends the transition) for the spring to move on from.
  microtask(() => {
    if (glides.get(list) !== glide) return;
    holdAt(lng, axis, (glide.written = glide.at));
  });
  stop ??= animationFrames(frame);
  return true;
}

/** A focus mask in a gliding page goes to its new place on the page's spring (./mask-slide). */
function glideWith(node: ElementNode, axis: "x" | "y", to: number, like?: ElementNode): boolean {
  const page = like && glides.get(like);
  if (!page || page.axis !== axis) {
    glides.delete(node);
    return false;
  }
  const lng = node.lng as unknown as Lng;
  const at = lng[axis];
  // Ends an ease of its own, where it draws.
  holdAt(lng, axis, at);
  const own = glides.get(node);
  glides.set(node, { list: node, axis, to, spring: page.spring, at, velocity: own?.velocity ?? 0, written: at, last: page.last, pace: page.pace });
  return true;
}

/**
 * Turns on the spring scroll for the remote's keys: `springScroll()` for every list at the default
 * settle time, `springScroll({ settle: 450 })` for a firmer glide, `springScroll({ all: false })` for
 * only the lists that ask (`<List springScroll>`). A list's own `springScroll` overrides the app's.
 */
export function springScroll(options: SpringScrollOptions = {}): HostAdapterExtension {
  return (base) => {
    const adapter = reveal(base);
    app = springScrollOf(options.settle);
    all = options.all !== false;
    maxLag = options.maxLag;
    if (listHooks.scrolling !== scrolling) {
      const { made, laidOut, selected, held } = listHooks;
      // A vertical list inside a gliding one whose own box holds all its rows (a grid in a page, as
      // tall as its rows) does not scroll itself, even where the stage cuts it: the page scrolls it,
      // row by row. One in a clip box shorter than its rows scrolls itself there. The host sets its
      // scrolling again on each key: it is turned off just before it runs.
      const own = (list: ElementNode) => {
        if (orientationOf(list) !== "vertical") return false;
        for (let p = list.parent; p; p = p.parent) if (isList(p) && orientationOf(p) === "vertical" && springOf(p)) return heldBy(list, p, "vertical");
        return false;
      };
      listHooks.held = (list) => !!held?.(list) || own(list);
      listHooks.selected = (list) => {
        selected?.(list);
        if (list.scroll !== "none" && own(list)) list.scroll = "none";
      };
      listHooks.made = () => {
        made?.();
        listen();
        watchFocus();
      };
      listHooks.laidOut = (list) => {
        laidOut?.(list);
        // A list in it or around it laid out (the reveal may have sent it back to show the whole child).
        if (hold && last && (contains(list, hold.list) || contains(hold.list, list))) keepHeld();
      };
    }
    listHooks.scrolling = scrolling;
    listHooks.glide = glideWith;
    listen();
    return adapter;
  };
}
