// The drag-scroll extension: press and drag scrolls a list, with the mouse, a finger or a pen, as a
// carousel on a web page does: every list whose items reach past where it shows (a rail, a row of
// chips or tabs, a column), with a scroll bar or without one. The content follows the pointer 1:1,
// glides on after the release and slows down (or eases to the nearest item with a bar's `snap`), and
// stops at the ends. A list with a bar that asks for it (`drag`) moves through the bar's own wheel
// handler, so a drag, the wheel and the remote share one offset; one without moves through the
// `scroll` extension's `scrollTo`, which the keys and the reveal go on from. Opt-in, on top of `scroll`:
// `createRendererWith([scroll, dragScroll], options, target)`, from `@tv-ui/adapter-solidtv/drag-scroll`.
// Nothing runs until a pointer presses: no listener reacts to a remote key but to stop a glide.
import { createEffect, getOwner, onCleanup, runWithOwner } from "solid-js";
import { ElementNode, rootNode } from "@solidtv/solid";
import {
  canScroll,
  dragLock,
  dragOffset,
  eventTime, trackSample,
  inertia,
  glideStart,
  keepSample,
  releaseVelocity,
  samplesAlong,
  resample,
  snapScroll,
  INERTIA_TIME,
  TOUCH_INERTIA_TIME,
  type DragSample,
  type PressSample,
  type ScrollMetrics,
} from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll, PointerOptions, TargetFilter } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { cursorArea, holdCursor } from "./cursor";
import { touchTurn } from "./fingers";
import { inTopLayer } from "./layer";
import { animationFrames, prefersReducedMotion } from "./motion";
import { barAt, inside, ratio, scrollMetrics, shown } from "./scroll";
import { isList, orientationOf } from "./view";
import { pressHooks } from "./press-hooks";
import { pullHooks } from "./pull-hooks";
import { settleFocus } from "./reveal";

/** A browser's mouse events after a touch, and its click after a drag, come within this many ms. */
const AFTER = 1000;

interface Area {
  node: ElementNode;
  o: Orientation;
  onDrag: (delta: number, smooth: boolean) => boolean;
  snap: boolean;
}
const areas = new Set<Area>();
// The tree the pointer hit-tests (its `root` option, else the app's), and the scroll extension's `scrollTo`.
let root: ElementNode | undefined;
let scrollTo: HostScroll["scrollTo"] | undefined;

/**
 * A list with no bar that drags: it moves through `scrollTo`, at once while the pointer drags it and
 * eased for a snap. It counts the offset it asked for, so two moves in one frame both count.
 */
function ownArea(node: ElementNode, o: Orientation): Area {
  let to: number | undefined;
  return {
    node,
    o,
    snap: false,
    onDrag(delta, smooth) {
      const m = scrollMetrics(node, o);
      // A new drag, or a press that caught a glide: it starts where the list shows now.
      if (delta === 0) to = m.offset;
      const from = to ?? m.offset;
      const max = Math.max(0, m.content - m.viewport);
      if (max === 0) return false;
      const next = Math.min(max, Math.max(0, from + delta));
      if (delta !== 0 && Math.abs(next - from) < 0.01) return false;
      to = next;
      scrollTo?.(node, o, next, smooth);
      return true;
    },
  };
}

/**
 * The lists under a stage point that a drag can move, innermost first: those whose bar asks for it
 * (smallest viewport first), then every other list there, deepest first. A list is under the point
 * when its parent's box holds it along the list (the list itself moves as it scrolls) and its own box
 * across it; a clipping box the point is outside of hides what is in it.
 */
function areasAt(x: number, y: number): Area[] {
  const size = (a: Area) => (a.node.parent!.width || 0) * (a.node.parent!.height || 0);
  const barred = [...areas].filter((a) => a.node.parent && shown(a.node) && inside(a.node.parent, x, y)).sort((a, b) => size(a) - size(b));
  const own: Area[] = [];
  const taken = new Set([...areas].map((a) => a.node));
  const visit = (node: ElementNode) => {
    if (node.alpha === 0 || node.hidden || (node.clipping && !inside(node, x, y))) return;
    for (const child of node.children) {
      if (!(child instanceof ElementNode)) continue;
      visit(child);
      if (!isList(child) || taken.has(child) || !inside(node, x, y)) continue;
      const o = orientationOf(child);
      const at = ((o === "vertical" ? child.lng.absX : child.lng.absY) as number) || 0;
      const across = (o === "vertical" ? x : y) - at;
      if (across >= 0 && across <= ((o === "vertical" ? child.width : child.height) || 0)) own.push(ownArea(child, o));
    }
  };
  if (root && scrollTo) visit(root);
  // Only the topmost layer's lists: a dialog's, or none over its scrim, never the app's behind it.
  return [...barred, ...own].filter((a) => inTopLayer(a.node, x, y));
}

/** The cursor over a stage point no pressable covers: `grab` over a list that drags and can scroll. */
const grabAt = (x: number, y: number) => (areasAt(x, y).some((a) => canScroll(scrollMetrics(a.node, a.o))) ? "grab" : "");

/** The items' starts along the list, in content coordinates, for `snap`. */
const startsOf = (node: ElementNode, o: Orientation) =>
  node.children.filter((c): c is ElementNode => c instanceof ElementNode).map((c) => ((o === "vertical" ? c.y : c.x) as number) || 0);

/** Window listeners for the drag; returns the cleanup. */
function listen(from: ElementNode, ignoreTarget?: TargetFilter): () => void {
  root = from;
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  // A press not yet a drag: where it began (client pixels), its samples from there, whether it caught a glide, and the lists there.
  let press: { x: number; y: number; touch?: number; moves: PressSample[]; caught: boolean; under: Area[]; el: unknown } | undefined;
  // The drag: its area, the metrics at its start, the offset it last asked for, its samples, the
  // glide's time constant, and the frames that move it while the pointer moves.
  type Drag = { area: Area; start: ScrollMetrics; sent: number; samples: DragSample[]; track: DragSample[]; tau: number; follow?: () => void; frame?: number };
  let drag: Drag | undefined;
  // The glide under way (one at a time) and its list, and the list whose glide the press now down stopped.
  let stopGlide: (() => void) | undefined;
  let gliding: ElementNode | undefined;
  let stopped: ElementNode | undefined;
  let suppressClick = 0;
  let lastTouch = -Infinity;

  const call = <T>(fn: () => T) => runWithOwner(null, fn) as T;
  const glide = () => {
    stopGlide?.();
    stopGlide = gliding = undefined;
  };
  /**
   * Every press stops the glide, whatever takes the press then (a hero's swipe surface, a slider, a dialog's
   * title): one left running would move its list under the next swipe, and no later press could stop it.
   */
  const catchGlide = () => {
    stopped = gliding;
    glide();
    // Nor does a list that lays out bring a focus given just before (Back's) into view under it (./reveal).
    settleFocus();
  };

  function down(x: number, y: number, el: unknown, time: number, touch?: number): void {
    // Another finger's press ended just now, and glides.
    if (gliding) catchGlide();
    // The mouse's press on a scroll bar is the bar's (its thumb drags the other way); a finger's scrolls the
    // list: the bar is as thin as an edge a thumb swipes along.
    const under = touch === undefined && barAt(x / ratio(), y / ratio()) ? [] : areasAt(x / ratio(), y / ratio());
    // A press on a list that glided caught it; one elsewhere is a press as any other.
    const caught = under.some((a) => a.node === stopped);
    // It stops any frame still queued on those lists at once too.
    if (caught) for (const a of under) call(() => a.onDrag(0, false));
    press = under.length > 0 ? { x, y, touch, moves: [{ time, x: 0, y: 0 }], caught, under, el } : undefined;
    // A press that caught a glide only stops it: nothing under it shows pressed.
    if (press?.caught) pressHooks.cancel?.();
  }

  /**
   * Follows a move made at `time` (the event's own, on the frames' clock: core's `eventTime`); returns
   * whether the drag took it.
   */
  function move(x: number, y: number, time: number): boolean {
    if (!press) return false;
    const dx = (x - press.x) / ratio();
    const dy = (y - press.y) / ratio();
    if (!drag) {
      keepSample(press.moves, { time, x: dx, y: dy });
      const { under } = press;
      const touch = press.touch !== undefined;
      const listOf = (o: Orientation) => under.find((a) => a.o === o && canScroll(scrollMetrics(a.node, a.o)));
      // A finger's slop is counted in CSS pixels: a tap that jitters still presses. A press whose axis is
      // not told yet, or has no list, waits: it may still scroll the other way.
      const axis = pullHooks.handedBack ? "vertical" : dragLock(touch ? x - press.x : dx, touch ? y - press.y : dy, touch, (o) => listOf(o) !== undefined);
      const area = axis && listOf(axis);
      if (!area) return press.caught;
      // Cancel any wheel ease or snap still in flight so the drag starts where the list shows now.
      call(() => area.onDrag(0, false));
      const start = scrollMetrics(area.node, area.o);
      // A finger's fling glides on as a phone's own scrolling does; a mouse's stops sooner.
      drag = { area, start, sent: start.offset, samples: samplesAlong(press.moves, area.o), track: [], tau: press.touch === undefined ? INERTIA_TIME : TOUCH_INERTIA_TIME };
      // The press is a drag now: it presses nothing, and its `$active` look goes.
      pressHooks.cancel?.();
      // A finger has no cursor: only a mouse or a pen shows `grabbing`.
      if (press.touch === undefined) holdCursor(press.el, "grabbing");
    }
    const along = drag.area.o === "vertical" ? dy : dx;
    // When the finger was there: touches a phone hands over together after a long frame keep their
    // own times, for `resample` and the fling's speed.
    keepSample(drag.samples, { time, at: along });
    trackSample(drag.track, time, along, performance.now());
    // The list moves on the frames, to where the pointer was then: a finger's touches, and a mouse's
    // moves too, come on no frame's beat in every browser (two in one frame, none in the next).
    drag.follow ??= animationFrames(follow(drag));
    return true;
  }

  /**
   * Moves the list a finger or the mouse drags once a frame to where the pointer was a sample interval
   * ago (`resample`), never on its own events: a phone's browser sends its touches, and a desktop's
   * browser may send the mouse's moves, on no frame's beat, so a list moved on each one moves unevenly
   * (0, 2, 1 steps a frame while the pointer moves 1), and a frame where it stood still between two
   * that moved shows it shake. It stops once the list is where the newest sample says.
   */
  const follow = (d: Drag) => (time: number) => {
    d.frame = time;
    const at = resample(d.track, time)!;
    const next = dragOffset(d.start, at);
    const delta = next - d.sent;
    if (delta !== 0 && call(() => d.area.onDrag(delta, false)) === true) d.sent = next;
    if (at === d.track[d.track.length - 1]!.at) stopFollow(d);
  };
  const stopFollow = (d: Drag) => {
    d.follow?.();
    d.follow = undefined;
  };

  /** Ends the press; returns whether it was a drag (or caught a glide), so it presses nothing. */
  function up(released = performance.now()): boolean {
    const p = press;
    const d = drag;
    press = undefined;
    drag = undefined;
    if (!d) return p?.caught ?? false;
    stopFollow(d);
    if (p?.touch === undefined) holdCursor(p?.el);
    // The release is a sample too: a pointer that rested before it let go flings nothing.
    const lastAt = d.samples[d.samples.length - 1]?.at ?? 0;
    d.samples.push({ time: released, at: lastAt });
    // The pointer moved one way, the content the other.
    const velocity = -releaseVelocity(d.samples);
    const { area, tau } = d;
    // A pointer that rested: the list goes where it let go (the frames follow it a moment behind).
    if (velocity === 0 && !area.snap) {
      const rest = dragOffset(d.start, lastAt);
      if (rest !== d.sent && call(() => area.onDrag(rest - d.sent, false)) === true) d.sent = rest;
    }
    if (area.snap) {
      // From where the pointer let go: the frames follow it a moment behind.
      const target = snapScroll({ ...d.start, offset: dragOffset(d.start, lastAt) }, startsOf(area.node, area.o), velocity, tau);
      if (Math.abs(target - d.sent) >= 0.5) call(() => area.onDrag(target - d.sent, true));
    } else if (velocity !== 0 && !prefersReducedMotion()) {
      // It slows down and comes to rest on a whole pixel, its speed falling smoothly to 0.
      // A finger's list may still be a sample behind it: the glide makes that up as it goes.
      const from = dragOffset(d.start, lastAt);
      const path = inertia(velocity, from, tau, from - d.sent);
      let start: number | undefined;
      let travelled = 0;
      glide();
      gliding = area.node;
      stopGlide = animationFrames((time) => {
        start ??= glideStart(time, d.frame ?? released);
        const elapsed = time - start;
        const at = path.at(elapsed);
        const delta = at - travelled;
        travelled = at;
        // At an end, or at rest: it stops there.
        if ((delta !== 0 && call(() => area.onDrag(delta, false)) !== true) || elapsed >= path.duration) glide();
      });
    }
    return true;
  }

  const touchOf = (e: TouchEvent, id: number) => {
    const list = e.changedTouches;
    for (let i = 0; i < (list?.length ?? 0); i++) if (list[i]!.identifier === id) return list[i];
    return undefined;
  };
  const stop = (e: Event) => e.stopImmediatePropagation();

  const onMouseDown = (e: MouseEvent) => {
    if (ignoreTarget?.(e.target)) return;
    // Not a field's press (it kept the page from it), a scroll bar's, or the mouse a touch sends.
    if (e.defaultPrevented || (e.button !== undefined && e.button !== 0) || Date.now() - lastTouch < AFTER) return;
    down(e.clientX, e.clientY, e.target, eventTime(e.timeStamp, performance.now()));
  };
  const onMouseMove = (e: MouseEvent) => {
    if (press?.touch !== undefined) return;
    // While it drags, hover neither moves focus nor marks what passes under it.
    if (move(e.clientX, e.clientY, eventTime(e.timeStamp, performance.now()))) stop(e);
  };
  const onMouseUp = (e: MouseEvent) => {
    if (!press || press.touch !== undefined) return;
    if (up(eventTime(e.timeStamp, performance.now()))) {
      suppressClick = Date.now() + AFTER;
      stop(e);
    }
  };
  // The click after a drag presses nothing.
  const onClick = (e: MouseEvent) => {
    if (Date.now() >= suppressClick) return;
    suppressClick = 0;
    stop(e);
  };
  const onTouchStart = (e: TouchEvent) => {
    if (ignoreTarget?.(e.target)) return;
    lastTouch = Date.now();
    const t = touchTurn(e).at;
    // A finger before it (still down, or whose lift never came here) drives no more.
    if (press) up();
    if (t) down(t.clientX, t.clientY, e.target, eventTime(e.timeStamp, performance.now()), t.identifier);
  };
  const onTouchMove = (e: TouchEvent) => {
    lastTouch = Date.now();
    const { from } = touchTurn(e);
    if (from) {
      if (press) up();
      down(from.clientX, from.clientY, e.target, eventTime(e.timeStamp, performance.now()), from.identifier);
    }
    const t = press?.touch !== undefined ? touchOf(e, press.touch) : undefined;
    if (!t) return;
    // Over a list that drags, the finger is the app's: the page does not pan meanwhile.
    if (e.cancelable) e.preventDefault();
    if (move(t.clientX, t.clientY, eventTime(e.timeStamp, performance.now()))) stop(e);
  };
  const onTouchEnd = (e: TouchEvent) => {
    lastTouch = Date.now();
    touchTurn(e);
    const t = press?.touch !== undefined ? touchOf(e, press.touch) : undefined;
    if (!t) return;
    // Where it lifted is a move too: a flick's last (or only) one may come with the lift. Not of a press
    // a control or a pull kept (its lift is prevented).
    if (e.type === "touchend" && (drag || !e.defaultPrevented)) move(t.clientX, t.clientY, eventTime(e.timeStamp, performance.now()));
    if (!up(eventTime(e.timeStamp, performance.now()))) return;
    // No mouse events and no click after a drag.
    if (e.cancelable) e.preventDefault();
    stop(e);
  };
  // A wheel or a key takes over from a glide.
  const onOther = () => glide();

  // Bubble phase, so what the page's fields and the scroll bars take in the capture phase never
  // reaches the drag; registered before the pointer's own, so the drag is first among the rest.
  const active = { passive: false };
  const listeners: [string, EventListener, AddEventListenerOptions][] = [
    // Before anything that keeps the press from the rest.
    ["mousedown", catchGlide, { capture: true }],
    ["touchstart", catchGlide, { capture: true, passive: true }],
    ["mousedown", onMouseDown as EventListener, {}],
    ["mousemove", onMouseMove as EventListener, {}],
    ["mouseup", onMouseUp as EventListener, {}],
    ["click", onClick as EventListener, {}],
    ["touchstart", onTouchStart as EventListener, { passive: true }],
    ["touchmove", onTouchMove as EventListener, active],
    ["touchend", onTouchEnd as EventListener, active],
    ["touchcancel", onTouchEnd as EventListener, active],
    ["wheel", onOther, { capture: true, passive: true }],
    ["keydown", onOther, { capture: true }],
  ];
  for (const [type, fn, options] of listeners) window.addEventListener(type, fn, options);
  cursorArea.at = grabAt;
  return () => {
    cursorArea.at = undefined;
    root = undefined;
    for (const [type, fn, options] of listeners) window.removeEventListener(type, fn, options);
    if (press) up();
    glide();
  };
}

const drag: NonNullable<HostScroll["drag"]> = (node, o, onDrag, options) => {
  const area: Area = { node: node as ElementNode, o, onDrag, snap: options?.snap === true };
  areas.add(area);
  return () => void areas.delete(area);
};

/**
 * Adds press-and-drag scrolling to `scroll` (apply it after `scroll`): while `usePointer` is on, the
 * mouse, a finger or a pen drags any list whose items reach past where it shows (a rail, a row of
 * chips or tabs, a column), and a scroll bar with `drag` drags its list through the bar. A press that
 * moves more than 6 pixels (a finger: 10 page pixels) is a drag: it presses nothing, moves no focus
 * and shows the `grabbing` cursor; one that does not still clicks. Between the items of a list that
 * drags, the cursor is `grab`. The release glides on (none while motion is reduced) or snaps, and the
 * wheel and the remote go on from where the drag left the list.
 */
export const dragScroll: HostAdapterExtension = (adapter) => {
  scrollTo = adapter.scroll?.scrollTo;
  return {
    ...adapter,
    scroll: adapter.scroll && { ...adapter.scroll, drag },
    usePointer(options: PointerOptions) {
      const enabled = options.enabled ?? true;
      const start = () => listen((options.root as ElementNode | undefined) ?? rootNode, options.ignoreTarget);
      if (typeof enabled !== "function") {
        if (enabled) onCleanup(start());
      } else {
        const owner = getOwner();
        createEffect(enabled, (on) => (on ? runWithOwner(owner, start) : undefined));
      }
      adapter.usePointer(options);
    },
  };
};
