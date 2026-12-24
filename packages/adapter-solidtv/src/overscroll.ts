// Overscroll: a list the pointer pulls past its start or end (a finger's or a mouse's drag, a
// trackpad) goes on beyond it, held back as a rubber band, showing empty room there, and springs back
// when let go; a fling that runs into an end bounces past it a little and settles. The remote's keys
// never take a list past an end, and a key puts back at once a list that is. The arithmetic and the
// per-list state are core's (`createOverscroll`, `overscrollPointer`). Drag scrolling and the wheel
// (./drag-scroll, ./scroll) know nothing of it: this extension follows the same presses and wheels with
// listeners of its own, registered before theirs, and moves a list only past an end, where they hold it
// still. So an app without it carries none of its code, and theirs is the same.
// Opt-in: `createRendererWith([scroll, dragScroll, overscroll()], options, target)`, from
// `@tv-ui/adapter-solidtv/overscroll`. It applies `scroll` when missing.
import { createEffect, getOwner, onCleanup, runWithOwner } from "solid-js";
import { ElementNode, rootNode } from "@solidtv/solid";
import { microtask, type Orientation } from "@tv-ui/core";
import { createOverscroll, overscrollPointer } from "@tv-ui/core/overscroll";
import { canScroll, dragLock, eventTime, keepSample, maxScroll, samplesAlong, wheelAlong, wheelKind, wheelPixels, type PressSample } from "@tv-ui/core/scroll-bar";
import type { HostAdapterExtension, HostScroll, PointerOptions, TargetFilter } from "@tv-ui/base";
import { inTopLayer } from "./layer";
import { listHooks } from "./list-hooks";
import { pullHooks } from "./pull-hooks";
import { touchTurn } from "./fingers";
import { animationFrames, prefersReducedMotion } from "./motion";
import { barAt, inside, ratio, scroll, scrollListTo, scrollMetrics, shown } from "./scroll";
import { isList, orientationOf } from "./view";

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

/** A browser's mouse events after a touch come within this many ms (as drag scrolling counts them). */
const AFTER = 1000;
/** Wheel events this close together (in milliseconds) are one gesture (as the wheel counts them). */
const GESTURE = 150;

interface Area {
  node: ElementNode;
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
    const host = adapter.scroll!;
    const os = createOverscroll<ElementNode>({
      metrics: scrollMetrics,
      scrollTo: (node, o, offset) => host.scrollTo(node, o, offset, false),
      now: scrollListTo,
      frames: animationFrames,
      limit,
    });
    // Where it holds a list past an end, the list's metrics keep its own end (./scroll).
    listHooks.overscrolled = (list) => os.active(list);
    const on = (list: ElementNode, touch: boolean) => {
      const own = (list as { overscroll?: boolean }).overscroll;
      return own !== false && (own === true || all) && (input === "any" || touch) && !prefersReducedMotion();
    };
    // The lists a bar drags and those a bar's wheel scrolls, as drag scrolling and the wheel keep them.
    const dragBars = new Set<Area>();
    const wheelAreas = new Set<Area & { ctrl?: boolean }>();
    const drag: HostScroll["drag"] = host.drag && ((node, o, onDrag, opts) => {
      const area: Area = { node: node as ElementNode, o, snap: opts?.snap === true };
      dragBars.add(area);
      const off = host.drag!(node, o, onDrag, opts);
      return () => {
        dragBars.delete(area);
        off();
      };
    });
    const wheel: HostScroll["wheel"] = (node, o, onWheel, opts) => {
      const area = { node: node as ElementNode, o, ctrl: opts?.ctrl };
      wheelAreas.add(area);
      const off = host.wheel(node, o, onWheel, opts);
      return () => {
        wheelAreas.delete(area);
        off();
      };
    };

    /** The lists a drag at a stage point moves, innermost first: drag scrolling's own choice. */
    const dragAreasAt = (root: ElementNode, x: number, y: number): Area[] => {
      const size = (a: Area) => (a.node.parent!.width || 0) * (a.node.parent!.height || 0);
      const barred = [...dragBars].filter((a) => a.node.parent && shown(a.node) && inside(a.node.parent, x, y)).sort((a, b) => size(a) - size(b));
      const taken = new Set([...dragBars].map((a) => a.node));
      const own: Area[] = [];
      const visit = (node: ElementNode) => {
        if (node.alpha === 0 || node.hidden || (node.clipping && !inside(node, x, y))) return;
        for (const child of node.children) {
          if (!(child instanceof ElementNode)) continue;
          visit(child);
          if (!isList(child) || taken.has(child) || !inside(node, x, y)) continue;
          const o = orientationOf(child);
          const at = ((o === "vertical" ? child.lng.absX : child.lng.absY) as number) || 0;
          const across = (o === "vertical" ? x : y) - at;
          if (across >= 0 && across <= ((o === "vertical" ? child.width : child.height) || 0)) own.push({ node: child, o });
        }
      };
      visit(root);
      return [...barred, ...own].filter((a) => inTopLayer(a.node, x, y));
    };

    /** Window listeners that follow the presses and wheels drag scrolling and the wheel take; returns the cleanup. */
    function listen(root: ElementNode, ignoreTarget?: TargetFilter): () => void {
      if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
      let quiet = false;
      const pointer = overscrollPointer<ElementNode>(os, {
        metrics: scrollMetrics,
        frames: animationFrames,
        // Drag scrolling starts its glide as it handles the same release, after this: a wheel stops it.
        stopGlide: () =>
          microtask(() => {
            if (typeof WheelEvent !== "function") return;
            quiet = true;
            window.dispatchEvent(new WheelEvent("wheel", { deltaX: 0, deltaY: 0 }));
            quiet = false;
          }),
      });
      // A press not yet a drag (client pixels), and whether it drags a list that bounces.
      let press: { x: number; y: number; touch?: number; moves: PressSample[]; under: Area[]; drags?: boolean } | undefined;
      let lastTouch = -Infinity;
      const down = (x: number, y: number, stamp: number, touch?: number) => {
        pointer.press();
        const under = touch === undefined && barAt(x / ratio(), y / ratio()) ? [] : dragAreasAt(root, x / ratio(), y / ratio());
        press = under.length > 0 ? { x, y, touch, moves: [{ time: eventTime(stamp, performance.now()), x: 0, y: 0 }], under } : undefined;
      };
      const move = (x: number, y: number, stamp: number) => {
        if (!press) return;
        const dx = (x - press.x) / ratio();
        const dy = (y - press.y) / ratio();
        const now = performance.now();
        const time = eventTime(stamp, now);
        if (press.drags === undefined) {
          // Drag scrolling's own choice, axis and list (./drag-scroll).
          keepSample(press.moves, { time, x: dx, y: dy });
          const { under } = press;
          const touch = press.touch !== undefined;
          const listOf = (o: Orientation) => under.find((a) => a.o === o && canScroll(scrollMetrics(a.node, a.o)));
          const axis = pullHooks.handedBack ? "vertical" : dragLock(touch ? x - press.x : dx, touch ? y - press.y : dy, touch, (o) => listOf(o) !== undefined);
          const area = axis && listOf(axis);
          if (!area) return;
          press.drags = !area.snap && on(area.node, press.touch !== undefined);
          if (!press.drags) return;
          pointer.start(area.node, area.o, touch, samplesAlong(press.moves, area.o));
          (press as { o?: Orientation }).o = area.o;
        }
        if (!press.drags) return;
        pointer.move((press as { o?: Orientation }).o === "vertical" ? dy : dx, time, now);
      };
      const up = (time?: number) => {
        press = undefined;
        pointer.end(time);
      };
      const touchOf = (e: TouchEvent, id: number) => {
        const list = e.changedTouches;
        for (let i = 0; i < (list?.length ?? 0); i++) if (list[i]!.identifier === id) return list[i];
        return undefined;
      };
      const onMouseDown = (e: MouseEvent) => {
        if (ignoreTarget?.(e.target)) return;
        if (e.defaultPrevented || (e.button !== undefined && e.button !== 0) || Date.now() - lastTouch < AFTER) return;
        down(e.clientX, e.clientY, e.timeStamp);
      };
      const onMouseMove = (e: MouseEvent) => {
        // A pull to refresh has the top of the page (./pull-to-refresh).
        if (pullHooks.take?.(e)) return;
        if (press?.touch === undefined) move(e.clientX, e.clientY, e.timeStamp);
      };
      const onMouseUp = (e: MouseEvent) => {
        if (press && press.touch === undefined) up(eventTime(e.timeStamp, performance.now()));
      };
      const onTouchStart = (e: TouchEvent) => {
        if (ignoreTarget?.(e.target)) return;
        lastTouch = Date.now();
        const t = touchTurn(e).at;
        // A finger before it drives no more.
        if (press) up(performance.now());
        if (t) down(t.clientX, t.clientY, e.timeStamp, t.identifier);
      };
      const onTouchMove = (e: TouchEvent) => {
        lastTouch = Date.now();
        if (pullHooks.take?.(e)) return;
        const { from } = touchTurn(e);
        if (from) {
          if (press) up(performance.now());
          down(from.clientX, from.clientY, e.timeStamp, from.identifier);
        }
        const t = press?.touch !== undefined ? touchOf(e, press.touch) : undefined;
        if (t) move(t.clientX, t.clientY, e.timeStamp);
      };
      const onTouchEnd = (e: TouchEvent) => {
        lastTouch = Date.now();
        touchTurn(e);
        const t = press?.touch !== undefined ? touchOf(e, press.touch) : undefined;
        if (!t) return;
        // Where it lifted is a move too, as drag scrolling's.
        if (e.type === "touchend" && (press!.drags || !e.defaultPrevented)) move(t.clientX, t.clientY, e.timeStamp);
        up(eventTime(e.timeStamp, performance.now()));
      };

      // The wheel: a gesture stays with the list that took it, as the wheel keeps it.
      let gesture: Area | undefined;
      let gestureEnd: ReturnType<typeof setTimeout> | undefined;
      const latch = (area: Area | undefined) => {
        gesture = area;
        clearTimeout(gestureEnd);
        if (area) gestureEnd = setTimeout(() => (gesture = undefined), GESTURE);
      };
      let point = [NaN, NaN];
      const onWheel = (e: WheelEvent) => {
        if (quiet || ignoreTarget?.(e.target) || e.ctrlKey) return;
        const px = e.pageX ?? e.clientX;
        const py = e.pageY ?? e.clientY;
        if (typeof px === "number" && typeof py === "number") point = [px / ratio(), py / ratio()];
        const [x, y] = point as [number, number];
        const notch = wheelKind(e) === "notch";
        const delta = (a: Area) => {
          const raw = wheelAlong(e, a.o);
          return raw === 0 ? 0 : wheelPixels(raw, e.deltaMode, scrollMetrics(a.node, a.o).viewport * ratio()) / ratio();
        };
        const size = (a: Area) => (a.node.parent!.width || 0) * (a.node.parent!.height || 0);
        const lists =
          gesture && wheelAreas.has(gesture)
            ? [gesture]
            : [...wheelAreas].filter((a) => a.node.parent && shown(a.node) && inside(a.node.parent, x, y) && inTopLayer(a.node, x, y)).sort((a, b) => size(a) - size(b));
        let atEnd: Area | undefined;
        for (const a of lists) {
          const d = delta(a);
          if (d === 0) continue;
          latch(a);
          // A list past an end takes the delta (back towards the end first); else the wheel scrolls it.
          if (os.active(a.node)) return void (on(a.node, false) && os.wheel(a.node, a.o, d, notch, false) && e.stopImmediatePropagation());
          const m = scrollMetrics(a.node, a.o);
          if ((d > 0 && m.offset < maxScroll(m) - 0.5) || (d < 0 && m.offset > 0.5)) return;
          atEnd ??= a;
        }
        // Every list there at its end: the innermost begins to be pulled.
        if (!atEnd) return latch(undefined);
        latch(atEnd);
        if (on(atEnd.node, false) && os.wheel(atEnd.node, atEnd.o, delta(atEnd), notch, true)) e.stopImmediatePropagation();
      };
      // A key puts every list back at its end at once: the keys never move a list past one.
      const onKey = () => os.settle();

      const listeners: [string, EventListener, AddEventListenerOptions][] = [
        ["mousedown", onMouseDown as EventListener, {}],
        ["mousemove", onMouseMove as EventListener, { passive: true }],
        ["mouseup", onMouseUp as EventListener, {}],
        ["touchstart", onTouchStart as EventListener, { passive: true }],
        ["touchmove", onTouchMove as EventListener, { passive: true }],
        ["touchend", onTouchEnd as EventListener, { passive: true }],
        ["touchcancel", onTouchEnd as EventListener, { passive: true }],
        ["wheel", onWheel as EventListener, { capture: true, passive: true }],
        ["keydown", onKey, { capture: true }],
      ];
      for (const [type, fn, opts] of listeners) window.addEventListener(type, fn, opts);
      return () => {
        // The app is going: its lists are not moved again.
        for (const [type, fn, opts] of listeners) window.removeEventListener(type, fn, opts);
        latch(undefined);
      };
    }

    return {
      ...adapter,
      scroll: { ...host, drag, wheel },
      usePointer(options: PointerOptions) {
        // Registered before drag scrolling's and the wheel's own, so these see each event first.
        const enabled = options.enabled ?? true;
        const start = () => listen((options.root as ElementNode | undefined) ?? rootNode, options.ignoreTarget);
        if (typeof enabled !== "function") {
          if (enabled && getOwner()) onCleanup(start());
          else if (enabled) start();
        } else {
          const owner = getOwner();
          createEffect(enabled, (yes) => (yes ? runWithOwner(owner, start) : undefined));
        }
        adapter.usePointer(options);
      },
    };
  };
}
