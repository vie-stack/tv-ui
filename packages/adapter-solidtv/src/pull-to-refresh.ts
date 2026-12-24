// Pull to refresh: a box made a pull target (`pullTarget(node, target)`) takes a drag down that starts in
// it while every vertical list under the press inside it is at its start (a finger's, or a mouse's), so
// the page shows a refresh indicator instead of scrolling. A drag up, one sideways (a rail), or one from a
// list scrolled down scrolls as before. The pointer's part (a finger's moves once a frame) is core's
// (`pullPointer`). Drag scrolling and overscroll know nothing of it: its window listeners run in the
// capture phase, after the pointer's own presses and the touch extension's (registered before it), and
// keep a pull's moves from the bubble phase, where drag scrolling and overscroll listen, so they never see
// one; overscroll asks it first (./pull-hooks), so it takes the top of the page whatever order the
// extensions come in.
// Opt-in: `createRendererWith([scroll, dragScroll, pullToRefresh()], options, target)`, from
// `@tv-ui/adapter-solidtv/pull-to-refresh`.
import { runWithOwner } from "solid-js";
import { ElementNode } from "@solidtv/solid";
import { dragAxis, eventTime, isDrag, TOUCH_SLOP, VERTICAL_BIAS } from "@tv-ui/core/scroll-bar";
import { pullPointer } from "@tv-ui/core/pull-to-refresh";
import type { HostAdapterExtension, HostNode, HostPointerType, HostPullTarget } from "@tv-ui/base";
import { holdCursor } from "./cursor";
import { touchTurn } from "./fingers";
import { inTopLayer } from "./layer";
import { animationFrames } from "./motion";
import { pointerExtension } from "./pointer-extension";
import { pressHooks } from "./press-hooks";
import { pullHooks } from "./pull-hooks";
import { barAt, inside, ratio, scrollMetrics, shown } from "./scroll";
import { isList, orientationOf } from "./view";

/** How the `pullToRefresh` extension takes pulls. */
export interface PullToRefreshOptions {
  /**
   * The pointers that pull: `"any"` (a finger, a pen, a mouse's drag) or `"touch"` (a finger or a pen
   * only, as a phone's own pages do). Default `"any"`.
   */
  input?: "any" | "touch";
}

/** A browser's mouse events after a touch come within this many ms. */
const AFTER = 1000;

const call = <T>(fn: () => T) => runWithOwner(null, fn) as T;

/** Whether every vertical list under a stage point inside `node` is at its start. */
function atTop(node: ElementNode, x: number, y: number): boolean {
  if (node.alpha === 0 || node.hidden || (node.clipping && !inside(node, x, y))) return true;
  for (const child of node.children) {
    if (!(child instanceof ElementNode)) continue;
    // A list moves its own box as it scrolls: its column is under the point when its parent holds it.
    if (isList(child) && orientationOf(child) === "vertical" && inside(node, x, y)) {
      const left = (child.lng.absX as number) || 0;
      if (x >= left && x <= left + (child.width || 0) && scrollMetrics(child, "vertical").offset > 0.5) return false;
    }
    if (!atTop(child, x, y)) return false;
  }
  return true;
}

/**
 * Turns on pull to refresh: `pullToRefresh()` for every pointer, `pullToRefresh({ input: "touch" })`
 * for a finger only. The `PullToRefresh` component (`@tv-ui/base/pull-to-refresh`) makes its box a pull
 * target; without the extension it never pulls.
 */
export function pullToRefresh(options: PullToRefreshOptions = {}): HostAdapterExtension {
  const touchOnly = options.input === "touch";
  const targets = new Map<ElementNode, HostPullTarget>();
  /** The innermost target under a stage point, in the topmost layer there. */
  const targetAt = (x: number, y: number) => {
    let best: ElementNode | undefined;
    for (const node of targets.keys()) {
      if (!shown(node) || !inside(node, x, y) || !inTopLayer(node, x, y)) continue;
      if (!best || (node.width || 0) * (node.height || 0) < (best.width || 0) * (best.height || 0)) best = node;
    }
    return best;
  };
  // Registered before the pointer's own and drag scrolling's, so these hear each event first.
  const listen = pointerExtension((_root, pointerOptions) => {
    const pointer = pullPointer(animationFrames);
    // A press not yet a pull (client pixels, the target under it), and the pull under way.
    let press: { x: number; y: number; touch?: number; node: ElementNode; el: unknown; decided?: boolean } | undefined;
    let pulling: { node: ElementNode; y: number; touch?: number; el: unknown } | undefined;
    let lastTouch = -Infinity;
    let swallowClick = false;
    const finish = (canceled: boolean) => {
      const p = pulling;
      pulling = undefined;
      press = undefined;
      if (!p) return;
      if (p.touch === undefined) {
        holdCursor(p.el);
        swallowClick = true;
      }
      call(() => pointer.end(canceled));
    };
    const down = (x: number, y: number, el: unknown, touch?: number) => {
      finish(true);
      pullHooks.handedBack = false;
      if (pointerOptions.ignoreTarget?.(el as EventTarget)) return;
      if (touchOnly && touch === undefined) return;
      const sx = x / ratio();
      const sy = y / ratio();
      // The mouse's press on a scroll bar is the bar's (a finger's scrolls the list: ./drag-scroll).
      const node = touch === undefined && barAt(sx, sy) ? undefined : targetAt(sx, sy);
      press = node ? { x, y, touch, node, el } : undefined;
    };
    /** Follows a move; returns whether a pull has it. */
    const move = (x: number, y: number, time: number): boolean => {
      if (pulling) {
        const at = (y - pulling.y) / ratio();
        // Back above where it began: the pull ends, and the finger scrolls the page from here.
        if (at < 0) {
          finish(true);
          pullHooks.handedBack = true;
          return false;
        }
        const now = performance.now();
        call(() => pointer.move(at, eventTime(time, now), now));
        return true;
      }
      const pr = press;
      if (!pr || pr.decided) return false;
      const dx = (x - pr.x) / ratio();
      const dy = (y - pr.y) / ratio();
      // A finger's slop is counted in page pixels, as drag scrolling counts it.
      const moved = pr.touch === undefined ? isDrag(dx, dy) : isDrag(x - pr.x, y - pr.y, TOUCH_SLOP);
      if (!moved) return false;
      pr.decided = true;
      const target = targets.get(pr.node);
      const type: HostPointerType = pr.touch === undefined ? "mouse" : "touch";
      if (!target || dragAxis(dx, dy, pr.touch === undefined ? 1 : VERTICAL_BIAS) !== "vertical" || dy <= 0 || !atTop(pr.node, pr.x / ratio(), pr.y / ratio())) return false;
      if (call(() => target.onPullStart(type)) !== true) return false;
      // The press is a pull now: it presses nothing, and its `$active` look goes.
      pressHooks.cancel?.();
      if (pr.touch === undefined) holdCursor(pr.el, "grabbing");
      pulling = { node: pr.node, y: pr.y, touch: pr.touch, el: pr.el };
      const node = pr.node;
      pointer.start({ move: (at) => targets.get(node)?.onPullMove(at), end: (canceled) => targets.get(node)?.onPullEnd(canceled) }, pr.touch !== undefined);
      const now = performance.now();
      call(() => pointer.move(dy, eventTime(time, now), now));
      return true;
    };
    const touchOf = (e: TouchEvent, id: number) => {
      const list = e.changedTouches;
      for (let i = 0; i < (list?.length ?? 0); i++) if (list[i]!.identifier === id) return list[i];
      return undefined;
    };
    // Kept from the bubble phase (drag scrolling, overscroll, hover): a pull's moves are its own.
    const stop = (e: Event) => e.stopImmediatePropagation();

    const onMouseDown = (e: MouseEvent) => {
      if ((e.button !== undefined && e.button !== 0) || Date.now() - lastTouch < AFTER) return;
      swallowClick = false;
      down(e.clientX, e.clientY, e.target);
    };
    // The last move followed, and whether a pull had it: overscroll may ask about it first (./pull-hooks).
    let seen: Event | undefined;
    let had = false;
    const take = (e: MouseEvent | TouchEvent): boolean => {
      if (e === seen) return had;
      seen = e;
      had = false;
      if (e.type === "mousemove") {
        const m = e as MouseEvent;
        if (press?.touch === undefined && pulling?.touch === undefined) had = move(m.clientX, m.clientY, m.timeStamp);
        return had;
      }
      lastTouch = Date.now();
      const { from } = touchTurn(e as TouchEvent);
      if (from) down(from.clientX, from.clientY, e.target, from.identifier);
      const id = (pulling ?? press)?.touch;
      const t = id !== undefined ? touchOf(e as TouchEvent, id) : undefined;
      if (!t || !move(t.clientX, t.clientY, e.timeStamp)) return false;
      // The finger pulls the page, not the browser's.
      if (e.cancelable) e.preventDefault();
      return (had = true);
    };
    pullHooks.take = take;
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (take(e)) stop(e);
    };
    const onMouseUp = () => {
      if (pulling?.touch === undefined) finish(false);
      else if (press?.touch === undefined) press = undefined;
    };
    // The click after a pull presses nothing.
    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      stop(e);
    };
    const onTouchStart = (e: TouchEvent) => {
      lastTouch = Date.now();
      const t = touchTurn(e).at;
      if (t) down(t.clientX, t.clientY, e.target, t.identifier);
    };
    const onTouchEnd = (e: TouchEvent) => {
      lastTouch = Date.now();
      touchTurn(e);
      const id = (pulling ?? press)?.touch;
      if (id === undefined || !touchOf(e, id)) return;
      const was = pulling;
      finish(e.type === "touchcancel");
      // No mouse events and no click after a pull.
      if (was && e.cancelable && e.type === "touchend") e.preventDefault();
    };
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
    const capture = { capture: true };
    const active = { capture: true, passive: false };
    const listeners: [string, EventListener, AddEventListenerOptions][] = [
      ["mousedown", onMouseDown as EventListener, capture],
      ["mousemove", onMove as EventListener, capture],
      ["mouseup", onMouseUp as EventListener, capture],
      ["click", onClick as EventListener, capture],
      ["touchstart", onTouchStart as EventListener, { capture: true, passive: true }],
      ["touchmove", onMove as EventListener, active],
      ["touchend", onTouchEnd as EventListener, active],
      ["touchcancel", onTouchEnd as EventListener, active],
    ];
    for (const [type, fn, o] of listeners) window.addEventListener(type, fn, o);
    return () => {
      finish(true);
      if (pullHooks.take === take) pullHooks.take = undefined;
      for (const [type, fn, o] of listeners) window.removeEventListener(type, fn, o);
    };
  }, true);

  return (adapter) => ({
    ...listen(adapter),
    pullTarget(node: HostNode, target: HostPullTarget) {
      targets.set(node as ElementNode, target);
      return () => {
        if (targets.get(node as ElementNode) === target) targets.delete(node as ElementNode);
      };
    },
  });
}
