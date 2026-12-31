// The scroll extension: scroll bars for the kit's lists, as under adapter-solidtv. It reads how far a
// list has scrolled (each frame it moves), moves it to an offset as its own focus scrolling would,
// and gives a bar the pointer (hover, press, drag) and the wheel without moving focus. After the
// pointer scrolled a list, the next remote key brings the focused item back into view first (OK
// presses nothing it does not show), or, with `nearestVisible` (./focus-entry), focuses what shows.
// Opt-in: `render(app, renderer, { extensions: [scroll] })`, from `@tv-ui/adapter-viestack/scroll`.
// It applies `reveal` (./reveal) first.
import { createSignal } from "solid-js";
import type { Node } from "@js-stack/renderer";
import { smoothScrollAt, wheelAlong, wheelKind, wheelPixels } from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll, HostScrollBarInput, HostScrollMetrics, HostWheelEvent } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { call, internalOf, metas, shown, type ListGeometry, type StagePoint, type VieStackInternal, type WheelLike } from "./kit";
import { reveal } from "./reveal";

/** Wheel events this close together (in milliseconds) are one gesture. */
const GESTURE = 150;

/**
 * A list's metrics now: the position it shows (mid-animation too), against the part that shows. Cut
 * by the stage, the content takes the space the remote leaves after the last child (the list's inset
 * from the stage's start), so the wheel, a drag, a glide and the bar stop with the last child against
 * the view's end, its inset after it. A row ends at least as far after its last child as it starts
 * before its first ({@link rowReach}): its end gap is the row's padding on both sides alike. A list
 * the keys run on past its end (`scrollPastEnd`) ends there for the pointer all the same; when the
 * keys took it further, the pointer stops where it is.
 */
export function scrollMetrics(k: VieStackInternal, list: Node): HostScrollMetrics {
  const g = (k.ownGeometry ?? k.geometry)(list);
  const offset = k.position(list);
  if (carried(list, g.length) && Math.abs(offset) < 0.5) return { content: g.length, viewport: g.length, offset };
  const viewport = g.cut ? g.end - g.origin : g.view;
  let content = g.cut ? g.length + g.trail : Math.max(g.length, g.view);
  if (g.length > viewport) content = Math.max(content, rowReach(list, g));
  // A list the keys ran on past its end (`scrollPastEnd`) ends where they left it for the pointer, so it
  // goes back toward the start but no further on. Only such a list, and never where the overscroll's
  // rubber band holds it: that is no place the keys took it, and each pull would move its end out.
  if (k.ownGeometry && offset > g.max && !k.overscrolled?.(list) && k.geometry(list).max > g.max) content = Math.max(content, viewport + offset);
  return { content, viewport, offset };
}

/**
 * Whether a list whose own box holds all its rows lies in another along its axis, with no box between the two that clips:
 * what cuts it is the outer list's end, so the pointer scrolls that one, never the inner under it.
 */
function carried(list: Node, length: number): boolean {
  const v = metas.get(list)?.vertical;
  if (length > (v ? list._h : list._w) + 0.5) return false;
  for (let p = list.parent; p && !p._clip; p = p.parent) {
    const m = metas.get(p);
    if (m?.content && m.vertical === v) return true;
  }
  return false;
}

/**
 * How far a row's content reaches for the pointer when it leaves after its last child the space it
 * leaves before its first: its last child's end, then its first child's start (its start padding)
 * and, when its view is cut, its inset from where that view starts (its clipping ancestor's start,
 * else the stage's). In a clipping box a row keeps no inset after it, and its own end padding may be
 * less than its start: without this its last child stopped flush against the view's end. A column's
 * is its length.
 */
function rowReach(list: Node, g: ListGeometry): number {
  const content = metas.get(list)?.content;
  if (!content || metas.get(list)!.vertical || !content.children.length) return g.length;
  let clip = list.parent;
  while (clip && !clip._clip) clip = clip.parent;
  const from = clip?.parent ? g.end - clip._w : 0;
  return g.length - content._padding[1] + g.start + (g.cut ? g.origin - from : 0);
}

/** The stage pixels in one page (CSS) pixel: a wheel's delta comes in page pixels. */
export const stageRatio = (k: VieStackInternal) => {
  const r = k.stage.canvas?.getBoundingClientRect?.();
  return r && r.width ? k.stage.width / r.width : 1;
};

interface Watch {
  node: Node;
  onChange: (m: HostScrollMetrics) => void;
  last?: HostScrollMetrics;
}
interface Motion {
  to: number;
  smooth: boolean;
  from: number;
  start?: number;
}
interface Bar {
  node: Node;
  o: Orientation;
  input: HostScrollBarInput;
  over: boolean;
}
export interface WheelArea {
  node: Node;
  o: Orientation;
  onWheel: (delta: number, smooth: boolean, event?: HostWheelEvent) => boolean;
  ctrl?: boolean;
}

const changed = (a: HostScrollMetrics | undefined, b: HostScrollMetrics) =>
  !a || Math.abs(a.content - b.content) >= 0.5 || Math.abs(a.viewport - b.viewport) >= 0.5 || Math.abs(a.offset - b.offset) >= 0.5;

/**
 * The layer a stage point is over: the topmost overlay whose box holds it (one that lets presses
 * through passed over) or that holds the scroll (`holdScroll`), else the app. The wheel, a drag and a scroll bar reach only its lists.
 */
export function layerAt(k: VieStackInternal, x: number, y: number): Node {
  const overlays = k.overlayRoot.children;
  for (let i = overlays.length - 1; i >= 0; i--) {
    const o = overlays[i]!;
    if (metas.get(o)?.props.inert) continue;
    const r = k.rect(o);
    // One that holds the scroll (an open menu) keeps the pointer from every list under it, outside its box too.
    if (metas.get(o)?.props.holdScroll || (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) return o;
  }
  return k.app;
}

/** Whether `node` is `layer` or inside it. */
export function within(node: Node, layer: Node): boolean {
  for (let n: Node | null = node; n; n = n.parent) if (n === layer) return true;
  return false;
}

/**
 * The lists under a stage point that take the wheel or a drag, innermost (smallest) first, in the
 * topmost layer there (`layerAt`: a dialog's lists, or none over its scrim, never the app's behind it).
 */
export function areasAt<A extends { node: Node }>(k: VieStackInternal, areas: Iterable<A>, x: number, y: number): A[] {
  const size = (a: A) => a.node._w * a.node._h;
  const layer = layerAt(k, x, y);
  return [...areas]
    .filter((a) => {
      if (!a.node.parent || !shown(a.node) || !within(a.node, layer)) return false;
      const r = k.rect(a.node);
      return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    })
    .sort((a, b) => size(a) - size(b));
}

/**
 * Adds `scroll`: scroll bars read and move lists, and, while the pointer is on, get the mouse and the
 * wheel ahead of it (so hovering or pressing a bar does not move focus, and the wheel over a list with
 * a bar scrolls it instead of stepping its focus). It applies `reveal` first.
 */
export const scroll: HostAdapterExtension = (base) => {
  const adapter = reveal(base);
  const k = internalOf(adapter);
  if (adapter.scroll) return adapter;
  const [pointerOn, setPointerOn] = createSignal(false, { ownedWrite: true });

  const watches = new Set<Watch>();
  const motions = new Map<Node, Motion>();
  // Lists the pointer scrolled since the last remote key: the key brings their focused item back in view.
  const moved = new Set<Node>();
  let stopFrames: (() => void) | undefined;

  const check = (w: Watch) => {
    const next = scrollMetrics(k, w.node);
    if (!changed(w.last, next)) return;
    w.last = next;
    call(() => w.onChange(next));
  };
  // One frame loop, running while a list is watched or moving: it moves the lists first (the last
  // offset asked for in the frame wins, so a burst of wheel events costs one move), then reads them.
  const frame = (time: number) => {
    for (const [node, m] of motions) {
      m.start ??= time - 16;
      const value = m.smooth ? smoothScrollAt(m.from, m.to, time - m.start) : m.to;
      k.setOffset(node, value);
      if (value === m.to) motions.delete(node);
    }
    watches.forEach(check);
    if (watches.size === 0 && motions.size === 0) {
      stopFrames?.();
      stopFrames = undefined;
    }
  };
  const run = () => void (stopFrames ??= k.frames(frame));

  /** Moves a list to `offset` on the next frame: eased with `smooth` (unless motion is reduced), else at once. */
  const moveList = (node: Node, offset: number, smooth = false) => {
    k.settle?.();
    motions.set(node, { to: offset, smooth: smooth && !k.reduced(), from: scrollMetrics(k, node).offset });
    moved.add(node);
    run();
  };

  /**
   * Brings the focused node back into view in each list the pointer scrolled that holds it, eased, to
   * where its keys would rest it, and forgets those lists. Returns whether any had to move.
   */
  const revealFocus = (): boolean => {
    let revealed = false;
    const focused = k.focused();
    let child = focused;
    for (let list = child && k.kitParent(child); child && list; child = list, list = k.kitParent(list)) {
      if (!moved.has(list) || !metas.get(list)?.content) continue;
      const next = k.restingOffset(list, child);
      if (next === null) continue;
      moveList(list, next, true);
      revealed = true;
    }
    moved.clear();
    return revealed;
  };

  const bars = new Set<Bar>();
  const areas = new Set<WheelArea>();
  let press: Bar | undefined;
  // Whether a bar holds the `pointer` cursor: the mouse is over it.
  let pointing = false;
  const point = (on: boolean) => {
    if (on || pointing) k.cursor.hold(on ? "pointer" : undefined);
    pointing = on;
  };
  const barAt = (x: number, y: number) => {
    const layer = layerAt(k, x, y);
    for (const bar of bars) {
      if (!shown(bar.node) || !within(bar.node, layer)) continue;
      const r = k.rect(bar.node);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return bar;
    }
    return undefined;
  };
  const along = (bar: Bar, p: StagePoint) => {
    const r = k.rect(bar.node);
    return bar.o === "vertical" ? p.y - r.y : p.x - r.x;
  };
  const leaveBars = () => {
    pointing = false;
    for (const bar of bars) {
      if (!bar.over) continue;
      bar.over = false;
      call(() => bar.input.hover(false));
    }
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
  const usePointerMode = (p: StagePoint) => {
    if (p.type === "mouse") setPointerOn(true);
  };

  k.addLayer({
    order: 10,
    down(p) {
      usePointerMode(p);
      // A finger's press on a bar scrolls the list, where fingers drag lists (./drag-scroll).
      const bar = p.type === "touch" && k.fingerDrags ? undefined : barAt(p.x, p.y);
      if (!bar) return;
      if (call(() => bar.input.down(along(bar, p))) !== true) return;
      press = bar;
      k.cancelClick();
      return true;
    },
    move(p) {
      usePointerMode(p);
      if (press) {
        const b = press;
        call(() => b.input.move(along(b, p)));
        return true;
      }
      const hit = p.buttons || p.type !== "mouse" ? undefined : barAt(p.x, p.y);
      for (const bar of bars) {
        const over = bar === hit;
        if (bar.over === over) continue;
        bar.over = over;
        call(() => bar.input.hover(over));
      }
      // Over a bar, the cursor is `pointer` and hover does not mark what is under it.
      point(!!hit);
      return !!hit;
    },
    up() {
      if (!press) return;
      const b = press;
      press = undefined;
      call(() => b.input.up());
      return true;
    },
    leave: leaveBars,
    wheel(p, e) {
      setPointerOn(true);
      const w = e as WheelLike;
      const ctrl = !!w.ctrlKey;
      const wheelEvent: HostWheelEvent = {
        x: p.x,
        y: p.y,
        deltaX: w.deltaX,
        deltaY: w.deltaY,
        ctrl,
        alt: !!w.altKey,
        meta: !!w.metaKey,
        shift: !!w.shiftKey,
      };
      // Read field by field: a DOM event's fields are getters on its prototype, which a spread drops.
      const input = {
        deltaX: w.deltaX,
        deltaY: w.deltaY,
        deltaMode: w.deltaMode ?? 0,
        shiftKey: w.shiftKey,
        wheelDeltaX: w.wheelDeltaX,
        wheelDeltaY: w.wheelDeltaY,
      };
      const smooth = wheelKind(input) === "notch";
      const ratio = stageRatio(k);
      const delta = (area: WheelArea) => {
        const raw = wheelAlong(input, area.o);
        return raw === 0 ? 0 : wheelPixels(raw, input.deltaMode, scrollMetrics(k, area.node).viewport / ratio) * ratio;
      };
      const layer = layerAt(k, p.x, p.y);
      const held = !!metas.get(layer)?.props.holdScroll;
      // A gesture under way when a menu opened over its list ends there (a trackpad's momentum).
      if (!ctrl && gesture && areas.has(gesture) && (!held || within(gesture.node, layer))) {
        const area = gesture;
        latch(area);
        const d = delta(area);
        if (d !== 0) call(() => area.onWheel(d, smooth, wheelEvent));
        return true;
      }
      latch(undefined);
      let alongAny = false;
      for (const area of areasAt(k, areas, p.x, p.y)) {
        if (ctrl && !area.ctrl) continue;
        const d = delta(area);
        if (d === 0 && !ctrl) continue;
        alongAny = true;
        if (call(() => area.onWheel(d, smooth, wheelEvent)) === true) {
          if (!ctrl) latch(area);
          return true;
        }
      }
      // Over lists that scroll this way but are all at their end: the wheel does nothing (it does not
      // step their focus either).
      // Nor beside an open menu that holds the scroll.
      if (ctrl) return false;
      const r = k.rect(layer);
      return alongAny || (held && !(p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h));
    },
  });

  k.addKeyLayer((e) => {
    setPointerOn(false);
    // The cursor goes back to the page's own (an app hides it in key mode), even when the key stops here.
    k.cursor.clear();
    if (moved.size === 0) return;
    // A key stops what the pointer set moving (a wheel's ease, a drag's glide): the keys move the lists now.
    motions.clear();
    for (const node of moved) if (!node.parent) moved.delete(node);
    // Back from the pointer. An arrow goes on from the focused item as if it still showed (the item it
    // moves to is brought into view); with `nearestVisible`, the first key focuses what shows instead.
    // An arrow that moves nothing, OK or another key brings the focused item back into view first;
    // OK does nothing more, so what it presses is what shows.
    if (k.keyEntry?.(moved, e)) {
      moved.clear();
      return true;
    }
    if (e.key.startsWith("Arrow")) {
      const from = k.focused();
      const lists = new Set(moved);
      moved.clear();
      setTimeout(() => {
        if (k.focused() !== from) return;
        lists.forEach((list) => moved.add(list));
        revealFocus();
      });
      return;
    }
    if (revealFocus() && e.key === "Enter") {
      e.preventDefault?.();
      return true;
    }
  });

  const hostScroll: HostScroll = {
    watch(node, _o, onChange) {
      const w: Watch = { node: node as Node, onChange };
      watches.add(w);
      check(w);
      run();
      return () => {
        watches.delete(w);
        if (![...watches].some((other) => other.node === w.node)) motions.delete(w.node);
      };
    },
    scrollTo: (node, _o, offset, smooth) => moveList(node as Node, offset, smooth),
    wheel(node, o, onWheel, options) {
      const area: WheelArea = { node: node as Node, o, onWheel, ctrl: options?.ctrl };
      areas.add(area);
      return () => void areas.delete(area);
    },
    bar(node, o, input) {
      const bar: Bar = { node: node as Node, o, input, over: false };
      bars.add(bar);
      return () => {
        bars.delete(bar);
        if (press === bar) press = undefined;
      };
    },
    pointerActive: () => pointerOn(),
  };
  return { ...adapter, scroll: hostScroll };
};
