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
  dragAxis,
  dragOffset,
  eventTime, trackSample,
  inertia,
  isDrag,
  releaseVelocity,
  resample,
  snapScroll,
  INERTIA_TIME,
  TOUCH_INERTIA_TIME,
  TOUCH_SLOP,
  type DragSample,
  type ScrollMetrics,
} from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll } from "@tv-ui/base";
import type { Orientation, OverscrollBounce } from "@tv-ui/core";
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

  // A press not yet a drag: where it began (page and stage pixels), and whether it caught a glide.
  let press: { cx: number; cy: number; x: number; y: number; touch: boolean; caught: boolean } | undefined;
  // Where a press a focusable took began: a move the focusable does not keep comes here, and drags.
  let begun: { cx: number; cy: number; x: number; y: number; touch: boolean } | undefined;
  // The drag: its area, the metrics at its start, the offset it last asked for, the pointer's samples,
  // the glide's time constant, and the frames that move it while the pointer moves.
  // With the `overscroll` extension, its part in a drag that bounces past the list's ends (`bounce`), and
  // the pull the list showed when the drag took it over past one (`shift`, in pointer pixels).
  let drag:
    | { area: Area; start: ScrollMetrics; sent: number; samples: DragSample[]; track: DragSample[]; tau: number; follow?: () => void; bounce?: OverscrollBounce; shift: number }
    | undefined;
  let stopGlide: (() => void) | undefined;
  const glide = () => {
    stopGlide?.();
    stopGlide = undefined;
  };

  /**
   * Moves the list a finger drags once a frame to where the finger was a sample interval ago
   * (`resample`), never on its own events: a phone's browser sends its touches on no frame's beat, so a
   * list moved on each one moves unevenly (0, 2, 1 steps a frame while the finger moves 1). It stops once the list is where the newest sample says.
   */
  const follow = (d: NonNullable<typeof drag>) => (time: number) => {
    const at = resample(d.track, time)!;
    moveTo(d, at);
    if (at === d.track[d.track.length - 1]!.at) stopFollow(d);
  };
  /**
   * Puts the list where a pointer `at` pixels from where the drag began puts it. Past an end, with the
   * `overscroll` extension, the list goes on beyond it, held back as a rubber band; back inside, it goes
   * on from where it shows.
   */
  const moveTo = (d: NonNullable<typeof drag>, at: number) => {
    const next = dragOffset(d.start, at - d.shift);
    d.bounce?.move(next, d.start.offset - at + d.shift - next);
    if (next !== d.sent && call(() => d.area.onDrag(next - d.sent, false)) === true) d.sent = next;
  };
  const stopFollow = (d: NonNullable<typeof drag>) => {
    d.follow?.();
    d.follow = undefined;
  };

  /** Ends the press at `time` (the release's, on the frames' clock); returns whether it was a drag. */
  const up = (time = performance.now()): boolean => {
    const p = press;
    const d = drag;
    press = undefined;
    drag = undefined;
    if (!d) return p?.caught ?? false;
    stopFollow(d);
    if (!p?.touch) k.cursor.hold();
    const lastAt = d.samples[d.samples.length - 1]?.at ?? 0;
    // The release is a sample too: a pointer that rested before it let go flings nothing.
    d.samples.push({ time, at: lastAt });
    // The pointer moved one way, the content the other.
    const velocity = -releaseVelocity(d.samples);
    const { area, tau } = d;
    // Let go past an end: the list springs back to it.
    if (d.bounce) {
      moveTo(d, lastAt);
      if (d.bounce.release(velocity)) return true;
    }
    // A finger that rested: the list goes where it let go (the frames follow it a moment behind).
    if (velocity === 0 && !area.snap) {
      const rest = dragOffset(d.start, lastAt - d.shift);
      if (rest !== d.sent && call(() => area.onDrag(rest - d.sent, false)) === true) d.sent = rest;
    }
    if (area.snap) {
      const target = snapScroll({ ...d.start, offset: d.sent }, startsOf(area), velocity, tau);
      if (Math.abs(target - d.sent) >= 0.5) call(() => area.onDrag(target - d.sent, true));
    } else if (velocity !== 0 && !k.reduced()) {
      // It slows down and comes to rest on a whole pixel, its speed falling smoothly to 0.
      // A finger's list may still be a sample behind it: the glide makes that up as it goes.
      const from = dragOffset(d.start, lastAt - d.shift);
      const path = inertia(velocity, from, tau, from - d.sent);
      let start: number | undefined;
      let travelled = 0;
      stopGlide = k.frames((time) => {
        start ??= time - 16;
        const elapsed = time - start;
        const at = path.at(elapsed);
        const delta = at - travelled;
        travelled = at;
        // At an end, or at rest: it stops there (with `overscroll`, bouncing past the end at its speed, a frame's step).
        if (delta !== 0 && call(() => area.onDrag(delta, false)) !== true) {
          d.bounce?.bounce(delta / 16);
          glide();
        } else if (elapsed >= path.duration) glide();
      });
    }
    return true;
  };

  k.addLayer({
    // Before a focusable's own press (the core's, 20): only where each press begins.
    order: 19,
    down(p) {
      begun = { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse" };
    },
    up() {
      begun = undefined;
    },
  });
  k.addLayer({
    // After the scroll bars and a field's own presses (`onPointerDown`), before the click.
    order: 30,
    down(p) {
      const caught = stopGlide !== undefined;
      glide();
      const under = dragAreasAt(p.x, p.y);
      // A press that caught a glide stops any frame still queued on those lists at once too.
      if (caught) for (const a of under) call(() => a.onDrag(0, false));
      press = under.length > 0 ? { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", caught } : undefined;
      // A press that caught a glide only stops it: it presses nothing.
      if (press?.caught) k.cancelClick();
    },
    move(p) {
      // A press a focusable took and let go of (its move not kept): it drags from where it began.
      if (!press && begun && (p.buttons || p.type !== "mouse") && dragAreasAt(begun.x, begun.y).length > 0) press = { ...begun, caught: false };
      begun = undefined;
      if (!press) return;
      const dx = p.x - press.x;
      const dy = p.y - press.y;
      if (!drag) {
        // A finger's slop is counted in page pixels: a tap that jitters still presses.
        const moved = press.touch ? isDrag(p.clientX - press.cx, p.clientY - press.cy, TOUCH_SLOP) : isDrag(dx, dy);
        if (!moved) return press.caught;
        const axis = dragAxis(dx, dy);
        const area = dragAreasAt(press.x, press.y).find((a) => a.o === axis && canScroll(metricsOf(a)));
        if (!area) {
          press = undefined;
          return false;
        }
        // Cancel any wheel ease or snap still in flight so the drag starts where the list shows now.
        call(() => area.onDrag(0, false));
        const start = metricsOf(area);
        drag = { area, start, sent: start.offset, samples: [], track: [], tau: press.touch ? TOUCH_INERTIA_TIME : INERTIA_TIME, shift: 0 };
        // With `overscroll`, the list bounces past its ends (and a drag takes over one past an end from where it shows).
        drag.bounce = k.overscroll?.drag(drag, press.touch);
        // The press is a drag now: its release clicks nothing.
        k.cancelClick();
        // A finger has no cursor: only a mouse or a pen shows `grabbing`.
        if (!press.touch) k.cursor.hold("grabbing");
      }
      const along = drag.area.o === "vertical" ? dy : dx;
      // When the finger was there (the event's own time, on the frames' clock): touches a phone hands
      // over together after a long frame keep their own times, for `resample` and the fling's speed.
      const time = eventTime(p.time, performance.now());
      drag.samples.push({ time, at: along });
      if (drag.samples.length > 32) drag.samples.shift();
      trackSample(drag.track, time, along, performance.now());
      // A finger's list moves on the frames, to where the finger was then; a mouse's at once (its
      // moves come on the frames' beat).
      if (press.touch) drag.follow ??= k.frames(follow(drag));
      else moveTo(drag, along);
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
