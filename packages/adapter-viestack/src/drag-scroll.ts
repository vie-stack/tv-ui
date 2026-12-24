// The drag-scroll extension: press and drag scrolls a list, with the mouse, a finger or a pen, as a
// carousel on a web page does, as under adapter-solidtv: every list whose items reach past where it
// shows (a rail, a row of chips or tabs, a column), with a scroll bar or without one. The content
// follows the pointer 1:1, glides on after the release and slows down (or eases to the nearest item
// with a bar's `snap`), and stops at the ends. A list with a bar that asks for it (`drag`) moves
// through the bar's own wheel handler, so a drag, the wheel and the remote share one offset; one
// without moves through the `scroll` extension's `scrollTo`, which the keys and the reveal go on from. Opt-in, on top of `scroll`:
// `render(app, renderer, { extensions: [scroll, dragScroll] })`, from `@tv-ui/adapter-viestack/drag-scroll`.
// Nothing runs until a pointer presses: no key does more than stop a glide.
import type { Node } from "@js-stack/renderer";
import {
  canScroll,
  dragLock,
  dragOffset,
  eventTime,
  glideStart,
  keepSample,
  samplesAlong,
  trackSample,
  inertia,
  releaseVelocity,
  resample,
  snapScroll,
  INERTIA_TIME,
  TOUCH_INERTIA_TIME,
  type DragSample,
  type PressSample,
  type ScrollMetrics,
} from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { call, internalOf, metas, shown, startOf } from "./kit";
import { areasAt, layerAt, scrollMetrics } from "./scroll";

interface Area {
  node: Node;
  o: Orientation;
  onDrag: (delta: number, smooth: boolean) => boolean;
  snap: boolean;
}

/**
 * Adds press-and-drag scrolling to `scroll` (apply it after `scroll`): the mouse, a finger or a pen
 * drags any list whose items reach past where it shows (a rail, a row of chips or tabs, a column), and
 * a scroll bar with `drag` drags its list through the bar. A press that moves more than 6 pixels (a finger: 10
 * page pixels) is a drag: it presses nothing, moves no focus and shows the `grabbing` cursor; one that
 * does not still clicks. Between the items of a list that drags, the cursor is `grab`. The release
 * glides on (none while motion is reduced) or snaps, and the wheel and the remote go on from there.
 */
export const dragScroll: HostAdapterExtension = (adapter) => {
  if (!adapter.scroll) return adapter;
  const k = internalOf(adapter);
  const areas = new Set<Area>();
  const metricsOf = (a: Area) => scrollMetrics(k, a.node);
  const scrollTo = adapter.scroll.scrollTo;

  /**
   * A list with no bar that drags: it moves through `scrollTo`, at once while the pointer drags it.
   * It counts the offset it asked for, so two moves in one frame both count.
   */
  const ownArea = (node: Node, o: Orientation): Area => {
    let to: number | undefined;
    return {
      node,
      o,
      snap: false,
      onDrag(delta, smooth) {
        const m = scrollMetrics(k, node);
        const max = Math.max(0, m.content - m.viewport);
        if (max === 0) return false;
        // A new drag, or a press that caught a glide: it starts where the list shows now.
        if (delta === 0) to = m.offset;
        const from = to ?? m.offset;
        const next = Math.min(max, Math.max(0, from + delta));
        if (delta !== 0 && Math.abs(next - from) < 0.01) return false;
        to = next;
        scrollTo(node, o, next, smooth);
        return true;
      },
    };
  };

  /**
   * The lists under a stage point that a drag can move, innermost first: those whose bar asks for it
   * (smallest first), then every other list whose box holds the point, deepest first (a virtual list
   * makes its items near the focus only, and drags only with a bar). The topmost overlay over the
   * point keeps it from the app; a clipping box the point is outside of hides what is in it.
   */
  const dragAreasAt = (x: number, y: number): Area[] => {
    const barred = areasAt(k, areas, x, y);
    const taken = new Set([...areas].map((a) => a.node));
    const own: Area[] = [];
    const inside = (n: Node) => {
      const r = k.rect(n);
      return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    };
    const visit = (n: Node) => {
      if (n._hidden || n._alpha === 0 || (n._clip && !inside(n))) return;
      for (const child of n.children) visit(child);
      const m = metas.get(n);
      if (m?.content && !m.virtual && !taken.has(n) && shown(n) && inside(n)) own.push(ownArea(n, m.vertical ? "vertical" : "horizontal"));
    };
    visit(layerAt(k, x, y));
    return [...barred, ...own];
  };
  /** The items' starts along the list, in content coordinates, for `snap`. */
  const startsOf = (a: Area) => (metas.get(a.node)?.content?.children ?? []).map((c) => startOf(c, a.o === "vertical"));

  // A press not yet a drag: where it began (page and stage pixels), its samples from there, whether it caught a glide, and the
  // lists there.
  let press: { cx: number; cy: number; x: number; y: number; touch: boolean; moves: PressSample[]; caught: boolean; under: Area[] } | undefined;
  // Where a press a focusable took began: a move the focusable does not keep comes here, and drags.
  let begun: { cx: number; cy: number; x: number; y: number; touch: boolean; moves: PressSample[] } | undefined;
  // The drag: its area, the metrics at its start, the offset it last asked for, the pointer's samples,
  // the glide's time constant, and the frames that move it while the pointer moves.
  let drag: { area: Area; start: ScrollMetrics; sent: number; samples: DragSample[]; track: DragSample[]; tau: number; follow?: () => void; frame?: number } | undefined;
  // The glide under way (one at a time) and its list, and the list whose glide the press now down stopped.
  let stopGlide: (() => void) | undefined;
  let gliding: Node | undefined;
  let stopped: Node | undefined;
  const glide = () => {
    stopGlide?.();
    stopGlide = gliding = undefined;
  };
  // A finger that drags the lists drags them from their scroll bars too (./scroll): the bar is as thin as an edge a
  // thumb swipes along, and its own drag goes the other way.
  k.fingerDrags = true;

  /**
   * Moves the list a finger or the mouse drags once a frame to where the pointer was a sample interval
   * ago (`resample`), never on its own events: a phone's browser sends its touches, and a desktop's
   * browser may send the mouse's moves, on no frame's beat, so a list moved on each one moves unevenly
   * (0, 2, 1 steps a frame while the pointer moves 1), and a frame where it stood still between two
   * that moved shows it shake. It stops once the list is where the newest sample says.
   */
  const follow = (d: NonNullable<typeof drag>) => (time: number) => {
    d.frame = time;
    const at = resample(d.track, time)!;
    const next = dragOffset(d.start, at);
    const delta = next - d.sent;
    if (delta !== 0 && call(() => d.area.onDrag(delta, false)) === true) d.sent = next;
    if (at === d.track[d.track.length - 1]!.at) stopFollow(d);
  };
  const stopFollow = (d: NonNullable<typeof drag>) => {
    d.follow?.();
    d.follow = undefined;
  };

  /** Ends the press at `released` (the release's, on the frames' clock); returns whether it was a drag. */
  const up = (released = performance.now()): boolean => {
    const p = press;
    const d = drag;
    press = undefined;
    drag = undefined;
    if (!d) return p?.caught ?? false;
    stopFollow(d);
    if (!p?.touch) k.cursor.hold();
    const lastAt = d.samples[d.samples.length - 1]?.at ?? 0;
    // The release is a sample too: a pointer that rested before it let go flings nothing.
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
      const target = snapScroll({ ...d.start, offset: dragOffset(d.start, lastAt) }, startsOf(area), velocity, tau);
      if (Math.abs(target - d.sent) >= 0.5) call(() => area.onDrag(target - d.sent, true));
    } else if (velocity !== 0 && !k.reduced()) {
      // It slows down and comes to rest on a whole pixel, its speed falling smoothly to 0.
      // A finger's list may still be a sample behind it: the glide makes that up as it goes.
      const from = dragOffset(d.start, lastAt);
      const path = inertia(velocity, from, tau, from - d.sent);
      let start: number | undefined;
      let travelled = 0;
      glide();
      gliding = area.node;
      stopGlide = k.frames((time) => {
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
  };

  k.addLayer({
    // Every press stops the glide, whatever takes the press then (a hero's swipe surface, a slider, a dialog's
    // title): one left running would move its list under the next swipe, and no later press could stop it.
    order: 1,
    down() {
      stopped = gliding;
      glide();
      // Nor does a list that lays out bring a focus given just before (Back's) into view under it (./reveal).
      k.settle?.();
    },
  });
  k.addLayer({
    // Before a focusable's own press (the core's, 20): only where each press begins.
    order: 19,
    down(p) {
      begun = { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", moves: [{ time: eventTime(p.time, performance.now()), x: 0, y: 0 }] };
    },
    up() {
      begun = undefined;
    },
  });
  k.addLayer({
    // After the scroll bars and a field's own presses (`onPointerDown`), before the click.
    order: 30,
    down(p) {
      const under = dragAreasAt(p.x, p.y);
      // A press on a list that glided caught it; one elsewhere is a press as any other.
      const caught = under.some((a) => a.node === stopped);
      // It stops any frame still queued on those lists at once too.
      if (caught) for (const a of under) call(() => a.onDrag(0, false));
      press = under.length > 0 ? { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", moves: begun?.moves ?? [{ time: eventTime(p.time, performance.now()), x: 0, y: 0 }], caught, under } : undefined;
      // A press that caught a glide only stops it: it presses nothing.
      if (press?.caught) k.cancelClick();
    },
    move(p) {
      // A press a focusable took and let go of (its move not kept): it drags from where it began.
      if (!press && begun && (p.buttons || p.type !== "mouse")) {
        const under = dragAreasAt(begun.x, begun.y);
        if (under.length > 0) press = { ...begun, caught: false, under };
      }
      begun = undefined;
      if (!press) return;
      const dx = p.x - press.x;
      const dy = p.y - press.y;
      // When the finger was there (the event's own time, on the frames' clock): touches a phone hands
      // over together after a long frame keep their own times, for `resample` and the fling's speed.
      const time = eventTime(p.time, performance.now());
      if (!drag) keepSample(press.moves, { time, x: dx, y: dy });
      if (!drag) {
        const { touch, under } = press;
        const listOf = (o: Orientation) => under.find((a) => a.o === o && canScroll(metricsOf(a)));
        // A finger's slop is counted in page pixels: a tap that jitters still presses. A press whose axis
        // is not told yet, or has no list, waits: it may still scroll the other way.
        const axis = k.handedBack ? "vertical" : dragLock(touch ? p.clientX - press.cx : dx, touch ? p.clientY - press.cy : dy, touch, (o) => listOf(o) !== undefined);
        const area = axis && listOf(axis);
        if (!area) return press.caught;
        // Cancel any wheel ease or snap still in flight so the drag starts where the list shows now.
        call(() => area.onDrag(0, false));
        const start = metricsOf(area);
        drag = { area, start, sent: start.offset, samples: samplesAlong(press.moves, area.o), track: [], tau: press.touch ? TOUCH_INERTIA_TIME : INERTIA_TIME };
        // The press is a drag now: its release clicks nothing.
        k.cancelClick();
        // A finger has no cursor: only a mouse or a pen shows `grabbing`.
        if (!press.touch) k.cursor.hold("grabbing");
      }
      const along = drag.area.o === "vertical" ? dy : dx;
      keepSample(drag.samples, { time, at: along });
      trackSample(drag.track, time, along, performance.now());
      // The list moves on the frames, to where the pointer was then: a finger's touches, and a mouse's
      // moves too, come on no frame's beat in every browser (two in one frame, none in the next), and
      // the renderer puts a layer that stood still for a frame on whole pixels: moved on each event,
      // the list shook.
      drag.follow ??= k.frames(follow(drag));
      return true;
    },
    up(p) {
      if (!press) return;
      return up(eventTime(p.time, performance.now()));
    },
    wheel() {
      // A wheel takes over from a glide.
      glide();
    },
  });
  // A key takes over from a glide.
  k.addKeyLayer(glide);
  // Between the items of a list that drags and can scroll, the cursor is `grab`.
  const previous = k.cursor.area;
  k.cursor.area = (x, y) => (dragAreasAt(x, y).some((a) => canScroll(metricsOf(a))) ? "grab" : (previous?.(x, y) ?? ""));

  const dragArea: NonNullable<HostScroll["drag"]> = (node, o, onDrag, options) => {
    const area: Area = { node: node as Node, o, onDrag, snap: options?.snap === true };
    areas.add(area);
    return () => void areas.delete(area);
  };
  return { ...adapter, scroll: { ...adapter.scroll, drag: dragArea } };
};
