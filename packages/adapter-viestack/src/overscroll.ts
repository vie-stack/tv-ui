// Overscroll, as under adapter-solidtv: a list the pointer pulls past its start or end (a finger's or a
// mouse's drag, a trackpad) goes on beyond it, held back as a rubber band, showing empty room there, and
// springs back when let go; a fling that runs into an end bounces past it a little and settles. The
// remote's keys never take a list past an end, and a key puts back at once a list that is. The
// arithmetic and the per-list state are core's (`createOverscroll`, `overscrollPointer`). Drag scrolling
// and the wheel (./drag-scroll, ./scroll) know nothing of it: this extension follows the same presses and
// wheels from pointer layers of its own, each just before theirs, and moves a list only past an end,
// where they hold it still. So an app without it carries none of its code, and theirs is the same.
// Opt-in: `render(app, renderer, { extensions: [scroll, dragScroll, overscroll()] })`, from
// `@tv-ui/adapter-viestack/overscroll`. It applies `scroll` when missing.
import type { Node } from "@js-stack/renderer";
import { microtask, type Orientation } from "@tv-ui/core";
import { createOverscroll, overscrollPointer } from "@tv-ui/core/overscroll";
import { canScroll, dragLock, eventTime, keepSample, maxScroll, samplesAlong, wheelAlong, wheelKind, wheelPixels, type PressSample } from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll } from "@tv-ui/base";
import { internalOf, metas, shown, type WheelLike } from "./kit";
import { areasAt, layerAt, scroll, scrollMetrics, stageRatio } from "./scroll";

/** How the `overscroll` extension bounces lists. */
export interface OverscrollOptions {
  /** Every list bounces unless it says `overscroll={false}`. With false, only lists that say `overscroll`. Default true. */
  all?: boolean;
  /**
   * The pointers that pull a list past its ends: `"any"` (a finger, a pen, a mouse's drag, a trackpad)
   * or `"touch"` (a finger or a pen only, as a phone's own lists do; a mouse and the wheel stop at the
   * ends). Default `"any"`.
   */
  input?: "any" | "touch";
  /** The most a list goes past its end, as a share of its view. Default `OVERSCROLL_LIMIT` (0.25). */
  limit?: number;
}

/** Wheel events this close together (in milliseconds) are one gesture (as the wheel counts them). */
const GESTURE = 150;

interface Area {
  node: Node;
  o: Orientation;
  snap?: boolean;
}

/**
 * Turns on overscroll: `overscroll()` for every list, `overscroll({ input: "touch" })` for a finger only,
 * `overscroll({ all: false })` for only the lists that ask (`<List overscroll>`). A list's own
 * `overscroll={false}` keeps it from bouncing. It needs `dragScroll` for drags; the wheel needs `scroll`.
 */
export function overscroll(options: OverscrollOptions = {}): HostAdapterExtension {
  const { all = true, input = "any", limit } = options;
  return (base) => {
    const adapter = base.scroll ? base : scroll(base);
    const host = adapter.scroll;
    if (!host) return adapter;
    const k = internalOf(adapter);
    const os = createOverscroll<Node>({
      metrics: (node) => scrollMetrics(k, node),
      scrollTo: (node, o, offset) => host.scrollTo(node, o, offset, false),
      now: (node, _o, offset) => k.setOffset(node, offset),
      frames: (callback) => k.frames(callback),
      limit,
    });
    // Where it holds a list past an end, the list's metrics keep its own end (./scroll).
    k.overscrolled = (list) => os.active(list);
    const on = (list: Node, touch: boolean) => {
      const own = metas.get(list)?.props.overscroll as boolean | undefined;
      return own !== false && (own === true || all) && (input === "any" || touch) && !k.reduced();
    };

    // Drag scrolling starts its glide as it handles the same release, after this: for that one release
    // it reads the motion as reduced, and glides not.
    let quiet = false;
    const reduced = k.reduced;
    k.reduced = () => quiet || reduced();
    const pointer = overscrollPointer<Node>(os, {
      metrics: (node) => scrollMetrics(k, node),
      frames: (callback) => k.frames(callback),
      stopGlide() {
        quiet = true;
        microtask(() => (quiet = false));
      },
    });

    // The lists a bar drags and those a bar's wheel scrolls, as drag scrolling and the wheel keep them.
    const dragBars = new Set<Area>();
    const wheelAreas = new Set<Area & { ctrl?: boolean }>();
    const drag: HostScroll["drag"] = host.drag && ((node, o, onDrag, opts) => {
      const area: Area = { node: node as Node, o, snap: opts?.snap === true };
      dragBars.add(area);
      const off = host.drag!(node, o, onDrag, opts);
      return () => {
        dragBars.delete(area);
        off();
      };
    });
    const wheel: HostScroll["wheel"] = (node, o, onWheel, opts) => {
      const area = { node: node as Node, o, ctrl: opts?.ctrl };
      wheelAreas.add(area);
      const off = host.wheel(node, o, onWheel, opts);
      return () => {
        wheelAreas.delete(area);
        off();
      };
    };

    /** The lists a drag at a stage point moves, innermost first: drag scrolling's own choice. */
    const dragAreasAt = (x: number, y: number): Area[] => {
      const barred = areasAt(k, dragBars, x, y);
      const taken = new Set([...dragBars].map((a) => a.node));
      const own: Area[] = [];
      const inside = (n: Node) => {
        const r = k.rect(n);
        return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
      };
      const visit = (n: Node) => {
        if (n._hidden || n._alpha === 0 || (n._clip && !inside(n))) return;
        for (const child of n.children) visit(child);
        const m = metas.get(n);
        if (m?.content && !m.virtual && !taken.has(n) && shown(n) && inside(n)) own.push({ node: n, o: m.vertical ? "vertical" : "horizontal" });
      };
      visit(layerAt(k, x, y));
      return [...barred, ...own];
    };

    // A press not yet a drag (page and stage pixels), and the list it drags when that one bounces.
    type Press = { cx: number; cy: number; x: number; y: number; touch: boolean; moves: PressSample[]; under?: Area[]; drags?: Area | false };
    let press: Press | undefined;
    // Where a press a focusable took began: a move the focusable does not keep comes to drag scrolling.
    let begun: Press | undefined;
    k.addLayer({
      // As drag scrolling's, before a focusable's own press (the core's, 20).
      order: 18.9,
      down(p) {
        begun = { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", moves: [{ time: eventTime(p.time, performance.now()), x: 0, y: 0 }] };
        pointer.press();
      },
      // Every release, before drag scrolling's (which a focusable's own press may keep from it).
      up(p) {
        begun = press = undefined;
        pointer.end(eventTime(p.time, performance.now()));
      },
    });
    k.addLayer({
      // Just before drag scrolling's (30), so a list past an end is placed before it moves the list.
      order: 29.9,
      down(p) {
        const under = dragAreasAt(p.x, p.y);
        press = under.length > 0 ? { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch: p.type !== "mouse", moves: begun?.moves ?? [{ time: eventTime(p.time, performance.now()), x: 0, y: 0 }], under } : undefined;
      },
      move(p) {
        if (!press && begun && (p.buttons || p.type !== "mouse")) {
          const under = dragAreasAt(begun.x, begun.y);
          if (under.length > 0) press = { ...begun, under };
        }
        begun = undefined;
        if (!press) return;
        const dx = p.x - press.x;
        const dy = p.y - press.y;
        const now = performance.now();
        const time = eventTime(p.time, now);
        if (press.drags === undefined) {
          keepSample(press.moves, { time, x: dx, y: dy });
          // Drag scrolling's own choice, axis and list (./drag-scroll).
          const { touch, under } = press;
          const listOf = (o: Orientation) => under!.find((a) => a.o === o && canScroll(scrollMetrics(k, a.node)));
          const axis = k.handedBack ? "vertical" : dragLock(touch ? p.clientX - press.cx : dx, touch ? p.clientY - press.cy : dy, touch, (o) => listOf(o) !== undefined);
          const area = axis && listOf(axis);
          if (!area) return;
          press.drags = !area.snap && on(area.node, press.touch) && area;
          if (!press.drags) return;
          pointer.start(press.drags.node, press.drags.o, press.touch, samplesAlong(press.moves, press.drags.o));
        }
        if (!press.drags) return;
        pointer.move(press.drags.o === "vertical" ? dy : dx, time, now);
      },
    });

    // The wheel: a gesture stays with the list that took it, as the wheel keeps it.
    let gesture: Area | undefined;
    let gestureEnd: ReturnType<typeof setTimeout> | undefined;
    const latch = (area: Area | undefined) => {
      gesture = area;
      clearTimeout(gestureEnd);
      if (area) gestureEnd = setTimeout(() => (gesture = undefined), GESTURE);
    };
    k.addLayer({
      // Just before the wheel's (10): a list past an end takes the delta first.
      order: 9.9,
      wheel(p, e) {
        const w = e as WheelLike;
        if (w.ctrlKey) return;
        // Read field by field: a DOM event's fields are getters on its prototype, which a spread drops.
        const wheelInput = { deltaX: w.deltaX, deltaY: w.deltaY, deltaMode: w.deltaMode ?? 0, shiftKey: w.shiftKey, wheelDeltaX: w.wheelDeltaX, wheelDeltaY: w.wheelDeltaY };
        const notch = wheelKind(wheelInput) === "notch";
        const ratio = stageRatio(k);
        const delta = (a: Area) => {
          const raw = wheelAlong(wheelInput, a.o);
          return raw === 0 ? 0 : wheelPixels(raw, wheelInput.deltaMode, scrollMetrics(k, a.node).viewport / ratio) * ratio;
        };
        const lists = gesture && wheelAreas.has(gesture) ? [gesture] : areasAt(k, wheelAreas, p.x, p.y);
        let atEnd: Area | undefined;
        for (const a of lists) {
          const d = delta(a);
          if (d === 0) continue;
          latch(a);
          // A list past an end takes the delta (back towards the end first); else the wheel scrolls it.
          if (os.active(a.node)) return on(a.node, false) && os.wheel(a.node, a.o, d, notch, false);
          const m = scrollMetrics(k, a.node);
          if ((d > 0 && m.offset < maxScroll(m) - 0.5) || (d < 0 && m.offset > 0.5)) return;
          atEnd ??= a;
        }
        // Every list there at its end: the innermost begins to be pulled.
        if (!atEnd) return latch(undefined);
        latch(atEnd);
        return on(atEnd.node, false) && os.wheel(atEnd.node, atEnd.o, delta(atEnd), notch, true);
      },
    });
    // A key puts every list back at its end at once: the keys never move a list past one.
    k.addKeyLayer(() => void os.settle());
    return { ...adapter, scroll: { ...host, drag, wheel } };
  };
}
