// The gestures extension: a box made a gesture target (`gestureTarget(node, target)`) takes every
// pointer that presses it where no focusable inside it is, by mouse and by touch, a second finger
// included (a pinch), with their moves and releases, and the wheel over it (a trackpad's pinch comes
// with Ctrl). While it holds a finger, the page does not scroll or zoom under it. It never takes the
// focus, a key or a click. Opt-in: `createRendererWith([gestures], options, target)`, from
// `@tv-ui/adapter-solidtv/gestures`.
import { runWithOwner } from "solid-js";
import { Config, type ElementNode } from "@solidtv/solid";
import type { HostAdapterExtension, HostGesturePointer, HostGestureTarget, HostNode, HostPointerType } from "@tv-ui/base";
import { cursorArea, wheelFirst } from "./cursor";
import { pointerExtension } from "./pointer-extension";
import { hitPath, pressTarget } from "./press";

const targets = new WeakMap<ElementNode, HostGestureTarget>();
// Mouse events a browser sends after a touch belong to the touch.
const AFTER_TOUCH = 1000;
/** The mouse's pointer id: a finger's are the browser's touch identifiers. */
const MOUSE = -1;
const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/** The gesture target under a stage point: the innermost on the way down to it with no focusable between it and the point. */
function targetAt(root: ElementNode, x: number, y: number): ElementNode | undefined {
  const path = hitPath(root, x, y, true);
  for (let i = path.length - 1; i >= 0; i--) {
    const node = path[i]!;
    if (pressTarget(node) || node.onEnter || node.onMouseClick) return undefined;
    if (targets.has(node)) return node;
  }
  return undefined;
}

interface TouchLike {
  identifier: number;
  clientX: number;
  clientY: number;
}

const listen = pointerExtension((root, options) => {
  // The target holding a press, and the pointers it took.
  let held: { node: ElementNode; target: HostGestureTarget; ids: Set<number> } | null = null;
  let lastTouch = -Infinity;
  let swallowClick = false;
  const point = (node: ElementNode, id: number, clientX: number, clientY: number, pointerType: HostPointerType): HostGesturePointer => ({
    id,
    x: clientX / ratio() - ((node.lng.absX as number) || 0),
    y: clientY / ratio() - ((node.lng.absY as number) || 0),
    pointerType,
  });
  /** A pointer goes down: to the target holding a press, else to the one under it. Returns whether it was taken. */
  const down = (id: number, clientX: number, clientY: number, type: HostPointerType, e: Event): boolean => {
    if (options.ignoreTarget?.(e.target)) return false;
    let h = held;
    if (!h) {
      const node = targetAt(root, clientX / ratio(), clientY / ratio());
      if (!node) return false;
      h = { node, target: targets.get(node)!, ids: new Set() };
    }
    const hh = h;
    if (runWithOwner(null, () => hh.target.onDown(point(hh.node, id, clientX, clientY, type))) !== true) return false;
    hh.ids.add(id);
    held = hh;
    return true;
  };
  const move = (id: number, clientX: number, clientY: number, type: HostPointerType): boolean => {
    const h = held;
    if (!h?.ids.has(id)) return false;
    runWithOwner(null, () => h.target.onMove?.(point(h.node, id, clientX, clientY, type)));
    return true;
  };
  const up = (id: number, clientX: number, clientY: number, type: HostPointerType, canceled: boolean): boolean => {
    const h = held;
    if (!h?.ids.has(id)) return false;
    h.ids.delete(id);
    if (h.ids.size === 0) held = null;
    runWithOwner(null, () => h.target.onUp?.(point(h.node, id, clientX, clientY, type), canceled));
    return true;
  };
  const onMouseDown = (e: MouseEvent) => {
    if (Date.now() - lastTouch < AFTER_TOUCH || (e.button !== undefined && e.button !== 0)) return;
    if (!down(MOUSE, e.clientX, e.clientY, "mouse", e)) return;
    swallowClick = true;
    // Kept from the adapter's own press, hover and click handlers, which listen after this one; no
    // text selection, and the canvas does not take focus from a text input.
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const onMouseMove = (e: MouseEvent) => {
    if (move(MOUSE, e.clientX, e.clientY, "mouse")) e.stopImmediatePropagation();
  };
  const onMouseUp = (e: MouseEvent) => {
    if (up(MOUSE, e.clientX, e.clientY, "mouse", false)) e.stopImmediatePropagation();
  };
  // The click after a press this took is no click on what lies under it.
  const onClick = (e: MouseEvent) => {
    if (!swallowClick) return;
    swallowClick = false;
    e.stopImmediatePropagation();
  };
  const each = (e: TouchEvent, fn: (t: TouchLike) => boolean): boolean => {
    const list = e.changedTouches as ArrayLike<TouchLike>;
    let any = false;
    for (let i = 0; i < list.length; i++) if (fn(list[i]!)) any = true;
    return any;
  };
  const onTouchStart = (e: TouchEvent) => {
    lastTouch = Date.now();
    // Fingers the target holds that are on the screen no more lifted where the page never heard them: they would
    // keep every press after.
    const on = Array.from((e.touches ?? []) as ArrayLike<TouchLike>, (t) => t.identifier);
    if (e.touches) for (const id of Array.from(held?.ids ?? [])) if (id !== MOUSE && !on.includes(id)) up(id, 0, 0, "touch", true);
    if (each(e, (t) => down(t.identifier, t.clientX, t.clientY, "touch", e))) e.stopImmediatePropagation();
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!each(e, (t) => move(t.identifier, t.clientX, t.clientY, "touch"))) return;
    e.stopImmediatePropagation();
    // The fingers move the picture, not the page: no scroll, no page zoom.
    if (e.cancelable) e.preventDefault();
  };
  const onTouchEnd = (e: TouchEvent) => {
    lastTouch = Date.now();
    const canceled = e.type === "touchcancel";
    if (!each(e, (t) => up(t.identifier, t.clientX, t.clientY, "touch", canceled))) return;
    e.stopImmediatePropagation();
    // No mouse events made up after the tap: they would press what lies under it.
    if (e.cancelable && !canceled) e.preventDefault();
  };
  // Safari's own pinch events: no page zoom while a target holds the fingers.
  const onGesture = (e: Event) => {
    if (held && e.cancelable) e.preventDefault();
  };
  // The wheel events a target took already, through ./scroll's `wheelFirst`, are not taken twice.
  const taken = new WeakSet<WheelEvent>();
  const takeWheel = (e: WheelEvent): boolean => {
    if (taken.has(e)) return true;
    if (options.ignoreTarget?.(e.target)) return false;
    const x = e.clientX / ratio();
    const y = e.clientY / ratio();
    const node = held?.node ?? targetAt(root, x, y);
    const target = node && targets.get(node);
    if (!node || !target?.onWheel) return false;
    const event = {
      x: x - ((node.lng.absX as number) || 0),
      y: y - ((node.lng.absY as number) || 0),
      deltaX: e.deltaX,
      deltaY: e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY,
      ctrl: !!e.ctrlKey,
      alt: !!e.altKey,
      meta: !!e.metaKey,
      shift: !!e.shiftKey,
    };
    if (runWithOwner(null, () => target.onWheel!(event)) !== true) return false;
    taken.add(e);
    if (e.cancelable) e.preventDefault();
    return true;
  };
  const onWheel = (e: WheelEvent) => {
    if (takeWheel(e)) e.stopImmediatePropagation();
  };
  const wheelBefore = wheelFirst.take;
  wheelFirst.take = (e) => takeWheel(e) || (wheelBefore?.(e) ?? false);
  // Hover's cursor over a point no pressable covers: the target's, else what was there before.
  const before = cursorArea.at;
  cursorArea.at = (x, y) => {
    const node = targetAt(root, x, y);
    return (node && targets.get(node)!.cursor) || before?.(x, y) || "";
  };
  const on: [string, EventListener, AddEventListenerOptions][] = [
    ["mousedown", onMouseDown as EventListener, { capture: true }],
    ["mousemove", onMouseMove as EventListener, { capture: true }],
    ["mouseup", onMouseUp as EventListener, { capture: true }],
    ["click", onClick as EventListener, { capture: true }],
    ["touchstart", onTouchStart as EventListener, { capture: true, passive: true }],
    ["touchmove", onTouchMove as EventListener, { capture: true, passive: false }],
    ["touchend", onTouchEnd as EventListener, { capture: true, passive: false }],
    ["touchcancel", onTouchEnd as EventListener, { capture: true }],
    ["gesturestart", onGesture, { capture: true, passive: false }],
    ["gesturechange", onGesture, { capture: true, passive: false }],
    ["wheel", onWheel as EventListener, { capture: true, passive: false }],
  ];
  for (const [type, fn, o] of on) window.addEventListener(type, fn, o);
  return () => {
    cursorArea.at = before;
    wheelFirst.take = wheelBefore;
    held = null;
    for (const [type, fn, o] of on) window.removeEventListener(type, fn, o);
  };
}, true);

/** The extension: the adapter's `gestureTarget`. */
export const gestures: HostAdapterExtension = (adapter) => ({
  ...listen(adapter),
  gestureTarget(node: HostNode, target: HostGestureTarget) {
    targets.set(node as ElementNode, target);
    return () => void targets.delete(node as ElementNode);
  },
});
