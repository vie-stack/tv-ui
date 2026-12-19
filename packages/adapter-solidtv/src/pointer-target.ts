// The pointer-target extension: a box made a pointer-only target (`pointerTarget(node, target)`)
// takes the presses that land on it and on no focusable inside it, by mouse and by touch, with their
// moves and release, and the mouse shows its cursor over it (a dialog's title region that drags the
// dialog). It never takes the focus, a key or a click. Opt-in:
// `createRendererWith([pointerTarget], options, target)`, from `@tv-ui/adapter-solidtv/pointer-target`.
import { runWithOwner } from "solid-js";
import { Config, type ElementNode } from "@solidtv/solid";
import type { HostAdapterExtension, HostNode, HostPointerEvent, HostPointerTarget, HostPointerType } from "@tv-ui/base";
import { cursorArea } from "./cursor";
import { pointerExtension } from "./pointer-extension";
import { hitPath, modsOf, pressTarget } from "./press";

const targets = new WeakMap<ElementNode, HostPointerTarget>();
// Mouse events a browser sends after a touch belong to the touch.
const AFTER_TOUCH = 1000;
const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/**
 * The pointer-only target under a stage point: the innermost one on the way down to the point, when
 * no focusable lies between it and the point (a button in a title region keeps its press). Boxes
 * that reach past their parent's box are found too (`hitPath` with clipping: only a clip box cuts).
 */
function targetAt(root: ElementNode, x: number, y: number): ElementNode | undefined {
  const path = hitPath(root, x, y, true);
  for (let i = path.length - 1; i >= 0; i--) {
    const node = path[i]!;
    if (pressTarget(node) || node.onEnter || node.onMouseClick) return undefined;
    if (targets.has(node)) return node;
  }
  return undefined;
}

const listen = pointerExtension((root, options) => {
  let press: { node: ElementNode; target: HostPointerTarget; type: HostPointerType; touch?: number } | null = null;
  let lastTouch = -Infinity;
  let swallowClick = false;
  const event = (node: ElementNode, clientX: number, clientY: number, type: HostPointerType, e: MouseEvent | TouchEvent): HostPointerEvent => ({
    x: clientX / ratio() - ((node.lng.absX as number) || 0),
    y: clientY / ratio() - ((node.lng.absY as number) || 0),
    clicks: 1,
    pointerType: type,
    ...modsOf(e),
  });
  const begin = (clientX: number, clientY: number, type: HostPointerType, e: MouseEvent | TouchEvent, touch?: number): boolean => {
    if (options.ignoreTarget?.(e.target)) return false;
    const node = targetAt(root, clientX / ratio(), clientY / ratio());
    if (!node) return false;
    const target = targets.get(node)!;
    if (runWithOwner(null, () => target.onPointerDown(event(node, clientX, clientY, type, e))) !== true) return false;
    press = { node, target, type, touch };
    // Kept from the adapter's own press, hover and click handlers, which listen after this one.
    e.stopImmediatePropagation();
    return true;
  };
  const end = (clientX: number, clientY: number, e: MouseEvent | TouchEvent, canceled = false) => {
    const p = press!;
    press = null;
    e.stopImmediatePropagation();
    runWithOwner(null, () => p.target.onPointerUp?.({ ...event(p.node, clientX, clientY, p.type, e), ...(canceled ? { canceled } : {}) }));
  };
  const onMouseDown = (e: MouseEvent) => {
    if (Date.now() - lastTouch < AFTER_TOUCH || (e.button !== undefined && e.button !== 0)) return;
    if (begin(e.clientX, e.clientY, "mouse", e)) {
      swallowClick = true;
      // No text selection, and the canvas does not take focus from a text input.
      e.preventDefault();
    }
  };
  const onMouseMove = (e: MouseEvent) => {
    if (press?.type !== "mouse") return;
    e.stopImmediatePropagation();
    runWithOwner(null, () => press!.target.onPointerMove?.(event(press!.node, e.clientX, e.clientY, "mouse", e)));
  };
  const onMouseUp = (e: MouseEvent) => {
    if (press?.type === "mouse") end(e.clientX, e.clientY, e);
  };
  // The click after a press this took is no click on what lies under it.
  const onClick = (e: MouseEvent) => {
    if (!swallowClick) return;
    swallowClick = false;
    e.stopImmediatePropagation();
  };
  const touchOf = (e: TouchEvent, id?: number) => {
    const list = e.changedTouches;
    for (let i = 0; i < list.length; i++) if (id === undefined || list[i]!.identifier === id) return list[i]!;
    return undefined;
  };
  const onTouchStart = (e: TouchEvent) => {
    lastTouch = Date.now();
    if (press) return;
    const t = e.touches.length === 1 ? touchOf(e) : undefined;
    if (t) begin(t.clientX, t.clientY, "touch", e, t.identifier);
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = press?.type === "touch" ? touchOf(e, press.touch) : undefined;
    if (!t) return;
    e.stopImmediatePropagation();
    // The finger drags the box, not the page.
    if (e.cancelable) e.preventDefault();
    runWithOwner(null, () => press!.target.onPointerMove?.(event(press!.node, t.clientX, t.clientY, "touch", e)));
  };
  const onTouchEnd = (e: TouchEvent) => {
    lastTouch = Date.now();
    const t = press?.type === "touch" ? touchOf(e, press.touch) : undefined;
    if (t) end(t.clientX, t.clientY, e, e.type === "touchcancel");
  };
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
    ["touchend", onTouchEnd as EventListener, { capture: true }],
    ["touchcancel", onTouchEnd as EventListener, { capture: true }],
  ];
  for (const [type, fn, o] of on) window.addEventListener(type, fn, o);
  return () => {
    cursorArea.at = before;
    for (const [type, fn, o] of on) window.removeEventListener(type, fn, o);
  };
}, true);

/** The extension: the adapter's `pointerTarget`. */
export const pointerTarget: HostAdapterExtension = (adapter) => ({
  ...listen(adapter),
  pointerTarget(node: HostNode, target: HostPointerTarget) {
    targets.set(node as ElementNode, target);
    return () => void targets.delete(node as ElementNode);
  },
});
