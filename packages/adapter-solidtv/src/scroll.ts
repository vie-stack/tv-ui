// The scroll extension: scroll bars for @solidtv/solid's Row and Column. It reads how far a list has
// scrolled (each frame it moves), moves it to an offset as its own focus scrolling would, and gives
// a bar the mouse (hover, press, drag) and the wheel without moving focus. Opt-in:
// `createRendererWith([scroll], options, target)`, from `@tv-ui/adapter-solidtv/scroll`.
import { createEffect, createSignal, getOwner, onCleanup, runWithOwner } from "solid-js";
import { Config, ElementNode, activeElement } from "@solidtv/solid";
import { smoothScrollAt, wheelAlong, wheelKind, wheelPixels } from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll, HostScrollBarInput, HostScrollMetrics, HostWheelEvent, PointerOptions, TargetFilter } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { clearCursor, holdCursor, wheelFirst } from "./cursor";
import { heldAt, inTopLayer } from "./layer";
import { listHooks } from "./list-hooks";
import { animationFrames, prefersReducedMotion } from "./motion";
import { reveal, restingOffset, settleFocus } from "./reveal";
import { absOf, axisOf, contentOf, isList, listView, orientationOf, restOf, scrolled, sizeOf, type ListNode } from "./view";
import { pressHooks } from "./press-hooks";

/** Wheel events this close together (in milliseconds) are one gesture. */
const GESTURE = 150;

export const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;
export { listView };

/**
 * Whether a list whose own box holds all its rows lies in another along its axis, with no box between the two that clips:
 * what cuts it is the outer list's end, so the pointer scrolls that one, never the inner under it.
 */
function carried(list: ElementNode, o: Orientation): boolean {
  const own = (list[sizeOf(o)] as number) || 0;
  if (list.children.some((c) => c instanceof ElementNode && ((c[axisOf(o)] as number) || 0) + ((c[sizeOf(o)] as number) || 0) > own + 0.5)) return false;
  for (let p = list.parent; p && !p.clipping; p = p.parent) if (isList(p) && orientationOf(p) === o) return true;
  return false;
}

/**
 * A list's metrics now: the animated position, against where it rests. The viewport is the part
 * that shows from where the list rests: to its clipping parent's end, else to the stage's. Past the
 * viewport, the content takes the space the remote leaves after the last child (`listView`'s
 * `trail`: the list's inset from the stage's start), so the wheel, a drag, a glide and the bar stop
 * with the last child against the view's end, its inset after it. A row ({@link rowView}) ends at
 * least as far after its last child as it starts before its first: its end gap is the row's padding on
 * both sides alike. A list the keys run on past its end (`scrollPastEnd`) ends there for the pointer
 * all the same; when the keys took it further, the pointer stops where it is.
 */
export function scrollMetrics(node: ElementNode, o: Orientation): HostScrollMetrics {
  const list = node as ListNode;
  const position = ((list.lng[axisOf(o)] as number | undefined) ?? (list[axisOf(o)] as number)) || 0;
  const row = o === "horizontal" ? rowView(list) : undefined;
  const view = row ?? listView(list, o);
  const viewport = Math.max(0, view.end - view.at);
  const past = listHooks.pastEnd?.(list) ?? 0;
  let content = contentOf(list, o) - past;
  if (content > viewport) content = row ? Math.max(content + row.trail, row.reach) : content + view.trail;
  const offset = restOf(list, o) - position;
  if (content > viewport && Math.abs(offset) < 0.5 && carried(list, o)) return { content: viewport, viewport, offset };
  // Never where the overscroll's rubber band holds it: each pull would move its end out.
  if (past > 0 && !listHooks.overscrolled?.(list)) content = Math.max(content, viewport + offset);
  return { content, viewport, offset };
}

/**
 * Where a row shows for the pointer, as `listView` gives it but cut by its nearest clipping ancestor
 * (as adapter-viestack cuts it), and `reach`: how far its content goes when it leaves after its last
 * child the space it leaves before its first, from where its view starts (that ancestor's start, else
 * the stage's) to its first child (the row's inset and its start padding). Without it a row with its
 * own width (whose box no longer holds its end padding) or in a clipping box (where it keeps no inset
 * after it) stopped with its last child flush against the view's end.
 */
function rowView(list: ElementNode): { at: number; end: number; trail: number; reach: number } {
  const view = listView(list, "horizontal") as { at: number; end: number; trail: number; reach: number };
  let clip = list.parent;
  while (clip && !clip.clipping) clip = clip.parent;
  const from = clip ? absOf(clip, "horizontal") : 0;
  if (clip && clip !== list.parent) {
    view.end = Math.min(view.end, from + ((clip.width as number) || 0));
    view.trail = 0;
  }
  const kids = list.children as ElementNode[];
  let last = 0;
  for (let i = 0; i < kids.length; i++) last = Math.max(last, ((kids[i]!.x as number) || 0) + ((kids[i]!.width as number) || 0));
  view.reach = last + Math.max(0, view.at - from) + (((kids[0]?.x as number) || 0));
  return view;
}

// Settings that place a value at once: one object, so the renderer reuses its controller for it.
const AT_ONCE = { duration: 0 };

/**
 * Puts a list at `position` this frame. Not through the node's setter: once the remote has moved the
 * list, @solidtv/solid's navigation leaves its key transition (`transitionUp`, `transitionDown`) on
 * it, and the setter would start that animation again on every frame of a pointer scroll. The
 * zero-length animation also stops a key move still on its way, so the two never pull at the list.
 */
function place(list: ListNode, axis: "x" | "y", position: number): void {
  const lng = list.lng as { animateProp?: (name: string, value: number, settings: object) => unknown } & Record<string, unknown>;
  lng.animateProp?.(axis, position, AT_ONCE);
  lng[axis] = position;
}

/**
 * Moves a list to `offset`, at once. Before its first move, it records what @solidtv/solid's own scrolling
 * records on its first scroll (from the list at rest), so the remote scrolls on from here and can
 * still scroll back to the start.
 */
export function scrollListTo(node: ElementNode, o: Orientation, offset: number): void {
  const list = node as ListNode;
  const axis = axisOf(o);
  const rest = restOf(list, o);
  if (list._initialPosition === undefined) list._initialPosition = rest;
  if (list.offset === undefined) list.offset = rest;
  if (list._screenOffset === undefined) {
    list._screenOffset = absOf(list, o) - ((list.lng[axis] as number) ?? 0);
  }
  const position = rest - offset;
  list._targetPosition = position;
  place(list, axis, position);
  scrolled(list);
}

// One frame loop, running while a list is watched or moving: it moves the lists first (the last
// offset asked for in the frame wins, so a burst of wheel events costs one move), then reads them.
interface Watch {
  node: ElementNode;
  o: Orientation;
  onChange: (m: HostScrollMetrics) => void;
  last?: HostScrollMetrics;
}
interface Motion {
  o: Orientation;
  to: number;
  /** Eased from `from`, starting at the first frame (`start`), or at once. */
  smooth: boolean;
  from: number;
  start?: number;
}
const watches = new Set<Watch>();
const motions = new Map<ElementNode, Motion>();
let stopFrames: (() => void) | undefined;
const changed = (a: HostScrollMetrics | undefined, b: HostScrollMetrics) =>
  !a || Math.abs(a.content - b.content) >= 0.5 || Math.abs(a.viewport - b.viewport) >= 0.5 || Math.abs(a.offset - b.offset) >= 0.5;

function check(w: Watch): void {
  const next = scrollMetrics(w.node, w.o);
  if (!changed(w.last, next)) return;
  w.last = next;
  runWithOwner(null, () => w.onChange(next));
}

function frame(time: number): void {
  for (const [node, m] of motions) {
    // Started a frame ago: the first frame already moves.
    m.start ??= time - 16;
    const value = m.smooth ? smoothScrollAt(m.from, m.to, time - m.start) : m.to;
    scrollListTo(node, m.o, value);
    if (value === m.to) motions.delete(node);
  }
  watches.forEach(check);
  idle();
}
const run = () => void (stopFrames ??= animationFrames(frame));
/** Stops the loop once nothing is watched or moving. */
function idle(): void {
  if (watches.size > 0 || motions.size > 0) return;
  stopFrames?.();
  stopFrames = undefined;
}

function watch(node: unknown, o: Orientation, onChange: (m: HostScrollMetrics) => void): () => void {
  const w: Watch = { node: node as ElementNode, o, onChange };
  watches.add(w);
  check(w);
  run();
  return () => {
    watches.delete(w);
    // A list that goes away stops moving.
    if (![...watches].some((other) => other.node === w.node)) motions.delete(w.node);
    idle();
  };
}

// Lists the pointer scrolled since the last remote key: the key brings their focused item back in view.
const moved = new Set<ElementNode>();

/** Moves a list to `offset` on the next frame: eased with `smooth` (unless motion is reduced), else at once. */
function moveList(node: ElementNode, o: Orientation, offset: number, smooth = false): void {
  settleFocus();
  // A new target mid-ease eases on from where the list is now.
  motions.set(node, { o, to: offset, smooth: smooth && !prefersReducedMotion(), from: scrollMetrics(node, o).offset });
  moved.add(node);
  run();
}

// Whether the pointer is in use: made outside any component, as it outlives them.
let pointerSignal: ReturnType<typeof createSignal<boolean>> | undefined;
const pointer = () => (pointerSignal ??= runWithOwner(null, () => createSignal(false))!);

export interface Bar {
  node: ElementNode;
  o: Orientation;
  input: HostScrollBarInput;
  over: boolean;
}
interface WheelArea {
  node: ElementNode;
  o: Orientation;
  onWheel: (delta: number, smooth: boolean, event?: HostWheelEvent) => boolean;
  ctrl?: boolean;
}
const bars = new Set<Bar>();
const areas = new Set<WheelArea>();

/** Drawn: neither it nor a parent is transparent. */
export function shown(node: ElementNode | undefined): boolean {
  for (let n = node; n; n = n.parent) if (n.alpha === 0 || n.hidden) return false;
  return true;
}

/** Whether a stage point lies in a node's box. */
export const inside = (node: ElementNode, x: number, y: number) => {
  const left = (node.lng.absX as number) || 0;
  const top = (node.lng.absY as number) || 0;
  return x >= left && x <= left + (node.width || 0) && y >= top && y <= top + (node.height || 0);
};

/** The scroll bar under a stage point, in the topmost layer there; drag scrolling leaves a press on it to the bar. */
export function barAt(x: number, y: number): Bar | undefined {
  for (const bar of bars) if (shown(bar.node) && inside(bar.node, x, y) && inTopLayer(bar.node, x, y)) return bar;
  return undefined;
}

const along = (bar: Bar, x: number, y: number) => (bar.o === "vertical" ? y - absOf(bar.node, "vertical") : x - absOf(bar.node, "horizontal"));

// The pointer's last stage point, for an event that carries none.
let last = [NaN, NaN] as const;

/** The stage point of a mouse or wheel event: page coordinates over the stage's scale, as useMouse reads them. */
function stagePoint(e: MouseEvent): readonly [number, number] {
  const x = e.pageX ?? e.clientX;
  const y = e.pageY ?? e.clientY;
  if (typeof x === "number" && typeof y === "number") last = [x / ratio(), y / ratio()] as const;
  return last;
}

/** Window listeners for bars, the wheel and the input mode, ahead of the pointer's own; returns the cleanup. */
function listen(ignoreTarget?: TargetFilter): () => void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  const [, setPointer] = pointer();
  const usePointerMode = () => runWithOwner(null, () => setPointer(true));
  let press: Bar | undefined;
  let suppressClick = 0;
  // Whether a bar holds the `pointer` cursor: the mouse is over it.
  let pointing = false;
  const point = (target: unknown, on: boolean) => {
    if (on || pointing) holdCursor(target, on ? "pointer" : undefined);
    pointing = on;
  };

  const call = (fn: () => void) => runWithOwner(null, fn);

  const onMove = (e: MouseEvent) => {
    if (ignoreTarget?.(e.target)) return;
    usePointerMode();
    const [x, y] = stagePoint(e);
    if (press) {
      const p = press;
      call(() => p.input.move(along(p, x, y)));
      e.stopImmediatePropagation();
      return;
    }
    const hit = e.buttons ? undefined : barAt(x, y);
    for (const bar of bars) {
      const over = bar === hit;
      if (bar.over !== over) {
        bar.over = over;
        call(() => bar.input.hover(over));
      }
    }
    // Over a bar, the cursor is `pointer` and hover does not mark what is under it.
    point(e.target, !!hit);
    if (hit) e.stopImmediatePropagation();
  };
  const onDown = (e: MouseEvent) => {
    if (ignoreTarget?.(e.target)) return;
    usePointerMode();
    if (e.button !== undefined && e.button !== 0) return;
    const [x, y] = stagePoint(e);
    const bar = barAt(x, y);
    if (!bar) return;
    const taken = runWithOwner(null, () => bar.input.down(along(bar, x, y))) === true;
    if (!taken) return;
    press = bar;
    // The bar's press presses nothing: no `$active` look on what lies under it.
    pressHooks.cancel?.();
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const onUp = (e: MouseEvent) => {
    if (!press) return;
    const p = press;
    press = undefined;
    suppressClick = Date.now() + 1000;
    call(() => p.input.up());
    e.stopImmediatePropagation();
  };
  // The click after a press on a bar is the bar's: nothing under it is pressed.
  const onClick = (e: MouseEvent) => {
    if (Date.now() >= suppressClick) return;
    suppressClick = 0;
    e.stopImmediatePropagation();
  };
  // A gesture (a trackpad swipe and its momentum, a spin of the wheel) stays with the list that took
  // its first event: at that list's end it stops there, and the next gesture goes on to the list around it.
  let gesture: WheelArea | undefined;
  let gestureEnd: ReturnType<typeof setTimeout> | undefined;
  const latch = (area: WheelArea | undefined) => {
    gesture = area;
    clearTimeout(gestureEnd);
    if (area) gestureEnd = setTimeout(() => (gesture = undefined), GESTURE);
  };
  const onWheel = (e: WheelEvent) => {
    if (ignoreTarget?.(e.target)) return;
    // A gesture target under the pointer takes the wheel before the lists under it (./gestures).
    if (wheelFirst.take?.(e)) {
      e.stopImmediatePropagation();
      return;
    }
    usePointerMode();
    const ctrl = !!e.ctrlKey;
    const [x, y] = stagePoint(e);
    const wheelEvent: HostWheelEvent = {
      x,
      y,
      deltaX: e.deltaX,
      deltaY: e.deltaY,
      ctrl,
      alt: !!e.altKey,
      meta: !!e.metaKey,
      shift: !!e.shiftKey,
    };
    const smooth = wheelKind(e) === "notch";
    const delta = (area: WheelArea) => {
      const raw = wheelAlong(e, area.o);
      return raw === 0 ? 0 : wheelPixels(raw, e.deltaMode, scrollMetrics(area.node, area.o).viewport * ratio()) / ratio();
    };
    const held = heldAt(x, y);
    // A gesture under way when a menu opened over its list ends there (a trackpad's momentum).
    if (!ctrl && gesture && areas.has(gesture) && (!held || inTopLayer(gesture.node, x, y))) {
      const area = gesture;
      latch(area);
      const d = delta(area);
      if (d !== 0) runWithOwner(null, () => area.onWheel(d, smooth, wheelEvent));
      e.stopImmediatePropagation();
      return;
    }
    latch(undefined);
    // Innermost first: the smallest viewport under the pointer, in the topmost layer there (a dialog's
    // lists, or none over its scrim: never the app's behind it).
    const under = [...areas]
      .filter((a) => (!ctrl || a.ctrl) && a.node.parent && shown(a.node) && inside(a.node.parent, x, y) && inTopLayer(a.node, x, y))
      .sort((a, b) => (a.node.parent!.width || 0) * (a.node.parent!.height || 0) - (b.node.parent!.width || 0) * (b.node.parent!.height || 0));
    let along = false;
    for (const area of under) {
      const d = delta(area);
      if (d === 0 && !ctrl) continue;
      along = true;
      if (runWithOwner(null, () => area.onWheel(d, smooth, wheelEvent)) === true) {
        if (!ctrl) latch(area);
        e.stopImmediatePropagation();
        return;
      }
    }
    // Over lists that scroll this way but are all at their end: the wheel does nothing (it does not
    // step their focus either).
    // Nor beside an open menu that holds the scroll.
    if (!ctrl && (along || (held && !inside(held, x, y)))) e.stopImmediatePropagation();
  };
  const onKey = (e: KeyboardEvent) => {
    if (ignoreTarget?.(e.target)) return;
    // A real key: the wheel's synthetic arrows keep the pointer mode.
    if (e.isTrusted === false) return;
    runWithOwner(null, () => setPointer(false));
    // The cursor goes back to the page's own (an app hides it in key mode), even when the key stops here.
    clearCursor();
    if (moved.size === 0) return;
    // A key stops what the pointer set moving (a wheel's ease, a drag's glide): the keys move the lists now.
    motions.clear();
    for (const node of moved) if (!node.parent) moved.delete(node);
    // Back from the pointer. An arrow goes on from the focused item as if it still showed: the item it
    // moves to is brought into view by the reveal (./reveal), and in a list the pointer scrolled that
    // it enters, it lands on the remembered item (or, with `nearestVisible`, on what shows). With
    // `nearestVisible`, an arrow from a row the pointer scrolled out of view focuses the nearest row
    // that shows instead, and an arrow along a list that ran the focused item out of view the nearest
    // item that shows; either goes no further. An arrow that moves nothing (an edge), OK or another
    // key brings the focused item back into view first; OK does nothing more, so what it presses is
    // what shows. A key taken here stops before the focus manager (on the document) but still reaches
    // the window's other listeners, so `focusVisible` shows the ring again in the same press.
    if (keyEntry?.(moved, e)) return moved.clear();
    if (e.key.startsWith("Arrow")) {
      const from = activeElement();
      const lists = new Set(moved);
      moved.clear();
      setTimeout(() => {
        if (activeElement() !== from) return;
        lists.forEach((list) => moved.add(list));
        revealFocus();
      });
      return;
    }
    if (revealFocus() && e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  const onLeave = (e: MouseEvent) => {
    if (e.relatedTarget) return;
    pointing = false;
    for (const bar of bars) {
      if (!bar.over) continue;
      bar.over = false;
      call(() => bar.input.hover(false));
    }
  };

  const capture = { capture: true };
  const listeners: [string, EventListener, AddEventListenerOptions][] = [
    ["mousemove", onMove as EventListener, { capture: true, passive: true }],
    ["mousedown", onDown as EventListener, capture],
    ["mouseup", onUp as EventListener, capture],
    ["click", onClick as EventListener, capture],
    ["wheel", onWheel as EventListener, { capture: true, passive: true }],
    ["keydown", onKey as EventListener, capture],
    ["mouseout", onLeave as EventListener, capture],
  ];
  for (const [type, fn, options] of listeners) window.addEventListener(type, fn, options);
  return () => {
    for (const [type, fn, options] of listeners) window.removeEventListener(type, fn, options);
    if (press) call(() => press?.input.up());
    press = undefined;
    latch(undefined);
  };
}

/**
 * Brings the focused node back into view in each list the pointer scrolled that holds it, eased, to
 * where the keys would rest it (see `restingOffset` in ./reveal), and forgets the lists the pointer
 * scrolled: focus that later enters one of them by a key is brought into view by the reveal
 * (./reveal). Returns whether any list had to move. The extension calls it on the first remote key
 * after the pointer scrolled.
 */
export function revealFocus(): boolean {
  let revealed = false;
  let child = activeElement() as ElementNode | undefined;
  for (let list = child?.parent; child && list; child = list, list = list.parent) {
    if (!moved.has(list)) continue;
    const o = orientationOf(list);
    const next = restingOffset(list, child, o);
    if (next === null) continue;
    moveList(list, o, next, true);
    revealed = true;
  }
  moved.clear();
  return revealed;
}

/**
 * What the first remote key after the pointer scrolled does first, given the lists the pointer
 * scrolled and the key: picks the child each of them gives a key that enters it, and returns `true`
 * when it took the key (it focused something else, and the key goes no further). Set by the
 * `nearestVisible` extension (./focus-entry).
 */
let keyEntry: ((moved: Set<ElementNode>, e: KeyboardEvent) => boolean | void) | undefined;
export const setKeyEntry = (entry: typeof keyEntry) => void (keyEntry = entry);

const hostScroll: HostScroll = {
  watch,
  scrollTo: (node, o, offset, smooth) => moveList(node as ElementNode, o, offset, smooth),
  wheel(node, o, onWheel, options) {
    const area: WheelArea = { node: node as ElementNode, o, onWheel, ctrl: options?.ctrl };
    areas.add(area);
    return () => void areas.delete(area);
  },
  bar(node, o, input) {
    const bar: Bar = { node: node as ElementNode, o, input, over: false };
    bars.add(bar);
    return () => void bars.delete(bar);
  },
  pointerActive: () => pointer()[0](),
};

/**
 * Adds `scroll`: scroll bars read and move Rows and Columns, and, while `usePointer` is on, get the
 * mouse and the wheel ahead of it (so hovering or pressing a bar does not move focus, and the wheel
 * over a list with a bar scrolls it instead of stepping its focus). It applies `reveal` first, which
 * brings the focus back into view after the pointer scrolled it away.
 */
export const scroll: HostAdapterExtension = (base) => {
  const adapter = reveal(base);
  return {
    ...adapter,
    scroll: hostScroll,
    usePointer(options: PointerOptions) {
      const enabled = options.enabled ?? true;
      if (typeof enabled !== "function") {
        if (enabled) onCleanup(listen(options.ignoreTarget));
      } else {
        const owner = getOwner();
        createEffect(enabled, (on) => (on ? runWithOwner(owner, () => listen(options.ignoreTarget)) : undefined));
      }
      // After ours: the pointer's own listeners hear what the bars leave.
      adapter.usePointer(options);
    },
  };
};
