// Presses and drags for the solidtv adapter. The pointer's click handler (./pointer) only sees
// clicks; a text field needs the press itself, the moves after it and the release, by mouse and by
// touch. This layer hit-tests a press, hands it to the kit Focusable under it (its onPointerDown),
// and when that takes it, follows the press until it ends (onPointerMove, onPointerUp), keeping it
// from the hover and click handlers meanwhile: hover does not mark other nodes during a drag, and
// the click that ends it is not a second press.
import { onCleanup, runWithOwner } from "solid-js";
import { Config, ElementNode, isFocused } from "@solidtv/solid";
import type { FocusableProps, HostPointerEvent, HostPointerType, HostPointerUpEvent, TargetFilter } from "@tv-ui/base";
import { listHooks } from "./list-hooks";
import { pressHooks } from "./press-hooks";

/** What a kit Focusable hangs on its node for this layer. */
export interface PressTarget {
  /** Whether it takes presses now: it has an `onPointerDown` and is enabled. */
  enabled(): boolean;
  down(event: HostPointerEvent): boolean;
  move(event: HostPointerEvent): boolean;
  up(event: HostPointerUpEvent): void;
  /** The Focusable's props: the pointer extensions (./right-click, ./hover) call their handlers. */
  props: FocusableProps;
}

const targets = new WeakMap<ElementNode, PressTarget>();
// Nodes this layer offered a press to: their click is then not offered again as a press.
const offered = new WeakMap<ElementNode, number>();

export function setPressTarget(node: ElementNode, target: PressTarget): void {
  targets.set(node, target);
}

export const pressTarget = (node: ElementNode) => targets.get(node);

/**
 * Gives `node` the focus from the pointer: each list around it first selects the child that holds
 * it, so the next arrow moves on from there (focus set from outside does not move a list's `selected`).
 */
export function focusNode(node: ElementNode): void {
  if (isFocused(node)) return;
  for (let child = node, list = node.parent; list; child = list, list = list.parent) {
    if (list.selected !== undefined) list.selected = list.children.indexOf(child);
  }
  listHooks.pointerFocus?.(node);
  node.setFocus();
}

/** Whether this layer already offered the press behind a click on `node` (and forgets it). */
export function takeOffered(node: ElementNode): boolean {
  const at = offered.get(node);
  offered.delete(node);
  return at !== undefined && Date.now() - at < 2000;
}

// Mouse events a browser sends after a touch, for pages that only know the mouse.
const COMPAT_MOUSE = 1000;
// A tap this soon after the last, and this close to it (in CSS pixels), counts as a double tap.
const MULTI_TAP = 400;
const MULTI_TAP_DISTANCE = 30;

const hit = (node: ElementNode, x: number, y: number) => {
  const left = (node.lng.absX as number) || 0;
  const top = (node.lng.absY as number) || 0;
  return x >= left && x <= left + (node.width || 0) && y >= top && y <= top + (node.height || 0);
};
/**
 * Whether the point is in `node`, or, for a list, in one of its children: a list moves its own box as
 * it scrolls (@solidtv/solid's scrolling), so a scrolled row's last items show past its box.
 */
const reaches = (node: ElementNode, x: number, y: number): boolean =>
  hit(node, x, y) || ((node as { scrollToIndex?: unknown }).scrollToIndex !== undefined && node.children.some((c) => visible(c) && hit(c, x, y)));
const visible = (node: unknown): node is ElementNode => node instanceof ElementNode && node.alpha !== 0 && !node.skipFocus;

/** The nodes under a stage point, outermost first, choosing the topmost child as useMouse does. */
export function hitPath(root: ElementNode, x: number, y: number, respectClipping: boolean): ElementNode[] {
  const path: ElementNode[] = [];
  if (respectClipping) {
    const visit = (node: unknown): boolean => {
      if (!visible(node)) return false;
      const isHit = hit(node, x, y);
      if (!isHit && node.clipping) return false;
      if (isHit) path.push(node);
      const kids = node.children;
      const order = kids.map((_, i) => i).reverse();
      order.sort((a, b) => ((kids[b] as ElementNode).zIndex ?? -1) - ((kids[a] as ElementNode).zIndex ?? -1) || b - a);
      for (const i of order) if (visit(kids[i])) return true;
      return isHit;
    };
    visit(root);
    return path;
  }
  let current: ElementNode | undefined = root;
  while (current && visible(current) && (current === root || reaches(current, x, y))) {
    path.push(current);
    let best: ElementNode | undefined;
    let bestZ = -Infinity;
    for (const child of current.children) {
      if (!visible(child) || !reaches(child, x, y)) continue;
      const z = child.zIndex ?? -1;
      if (z >= bestZ) {
        bestZ = z;
        best = child;
      }
    }
    current = best;
  }
  return path;
}

/**
 * The kit Focusable a press at a stage point goes to: the innermost focusable under it, if it takes
 * presses. A button inside a field keeps its press from the field.
 */
function targetAt(root: ElementNode, x: number, y: number, respectClipping: boolean): ElementNode | undefined {
  const path = hitPath(root, x, y, respectClipping);
  for (let i = path.length - 1; i >= 0; i--) {
    const node = path[i]!;
    const target = targets.get(node);
    if (target) return target.enabled() ? node : undefined;
    if (node.onEnter || node.onMouseClick) return undefined;
  }
  return undefined;
}

/** The innermost node under a stage point that a click presses: a kit Focusable, or an app's node with `onEnter` or `onMouseClick`. */
export function clickableAt(root: ElementNode, x: number, y: number, respectClipping: boolean): ElementNode | undefined {
  const path = hitPath(root, x, y, respectClipping);
  for (let i = path.length - 1; i >= 0; i--) if (path[i]!.onEnter || path[i]!.onMouseClick) return path[i];
  return undefined;
}

const styled = new WeakSet<object>();
/**
 * The app's canvas takes touches as the app's: no double-tap zoom, no long-press callout or page
 * text selection. Panning and pinching still reach the page.
 */
function styleCanvas(el: unknown): void {
  const canvas = el as { tagName?: string; style?: Record<string, string> } | null;
  if (!canvas || canvas.tagName !== "CANVAS" || !canvas.style || styled.has(canvas)) return;
  styled.add(canvas);
  Object.assign(canvas.style, {
    touchAction: "manipulation",
    userSelect: "none",
    webkitUserSelect: "none",
    webkitTouchCallout: "none",
    webkitTapHighlightColor: "transparent",
  });
}

/** The keys and buttons held during a mouse or a touch event, as a {@link HostPointerEvent} has them. */
export const modsOf = (e: MouseEvent | TouchEvent) => ({
  shift: !!e.shiftKey,
  ctrl: !!e.ctrlKey,
  alt: !!e.altKey,
  meta: !!e.metaKey,
  // A finger is the primary button.
  button: (e as MouseEvent).button ?? 0,
  buttons: (e as MouseEvent).buttons ?? 1,
});

interface TouchLike {
  identifier: number;
  clientX: number;
  clientY: number;
}

/**
 * Listens for presses on the window, ahead of the pointer's click handler (capture phase, and registered first), for
 * the subtree of `root`. Call it under an owner; it stops with it.
 */
export function usePresses(root: ElementNode, respectClipping: boolean, ignoreTarget?: TargetFilter): void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  // `event` is the last the press had: its keys and buttons.
  let press: { node: ElementNode; target: PressTarget; type: HostPointerType; touch?: number; clicks: number; event: MouseEvent | TouchEvent; x: number; y: number } | null =
    null;
  let lastTouch = -Infinity;
  let suppressClick = 0;
  let lastTap = { time: -Infinity, x: 0, y: 0, clicks: 0 };

  const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;
  const local = (node: ElementNode, clientX: number, clientY: number) => ({
    x: clientX / ratio() - ((node.lng.absX as number) || 0),
    y: clientY / ratio() - ((node.lng.absY as number) || 0),
  });
  const event = (clientX: number, clientY: number, e = press!.event): HostPointerEvent => {
    const p = press!;
    p.event = e;
    return { ...local(p.node, clientX, clientY), scale: 1 / ratio(), clicks: p.clicks, pointerType: p.type, ...modsOf(e) };
  };

  function begin(clientX: number, clientY: number, type: HostPointerType, clicks: number, e: MouseEvent | TouchEvent, touch?: number): boolean {
    const x = clientX / ratio();
    const y = clientY / ratio();
    pressHooks.from = clickableAt(root, x, y, respectClipping) ?? null;
    const node = targetAt(root, x, y, respectClipping);
    if (!node) return false;
    const target = targets.get(node)!;
    focusNode(node);
    offered.set(node, Date.now());
    press = { node, target, type, touch, clicks, event: e, x: clientX, y: clientY };
    const taken = runWithOwner(null, () => target.down(event(clientX, clientY))) === true;
    if (!taken) press = null;
    return taken;
  }

  function end(clientX: number, clientY: number, canceled: boolean, e?: MouseEvent | TouchEvent): void {
    const p = press;
    if (!p) return;
    const up: HostPointerUpEvent = { ...event(clientX, clientY, e), ...(canceled ? { canceled } : {}) };
    press = null;
    // The click the browser sends after this release was this press: the click handler must not press again.
    suppressClick = Date.now() + COMPAT_MOUSE;
    runWithOwner(null, () => p.target.up(up));
  }

  const recentTouch = () => Date.now() - lastTouch < COMPAT_MOUSE;

  const onMouseDown = (e: MouseEvent) => {
    if (ignoreTarget?.(e.target)) return void (pressHooks.from = null);
    styleCanvas(e.target);
    if (recentTouch() || (e.button !== undefined && e.button !== 0)) return;
    // A new press: the click after it is its own, not the last press's.
    suppressClick = 0;
    if (press) end(press.x, press.y, true);
    const clicks = Math.max(1, Math.min(3, e.detail || 1));
    // Kept from the page: no text selection, and the canvas does not take focus from a text input.
    if (begin(e.clientX, e.clientY, "mouse", clicks, e)) e.preventDefault();
  };
  const onMouseMove = (e: MouseEvent) => {
    if (press?.type !== "mouse") return;
    runWithOwner(null, () => press!.target.move(event(e.clientX, e.clientY, e)));
    // While a press is held, hover does not mark other nodes.
    e.stopImmediatePropagation();
  };
  const onMouseUp = (e: MouseEvent) => {
    if (press?.type === "mouse") end(e.clientX, e.clientY, false, e);
  };

  const find = (list: ArrayLike<TouchLike> | undefined, id: number | undefined) => {
    if (!list) return undefined;
    for (let i = 0; i < list.length; i++) if (list[i]!.identifier === id) return list[i];
    return undefined;
  };
  const onTouchStart = (e: TouchEvent) => {
    if (ignoreTarget?.(e.target)) return;
    lastTouch = Date.now();
    styleCanvas(e.target);
    if (e.touches.length > 1) {
      // A second finger: a pinch, the page's.
      if (press) end(press.x, press.y, true);
      return;
    }
    const touch = e.changedTouches[0] as TouchLike | undefined;
    if (!touch) return;
    // A new tap: the click after it is its own, not the last press's.
    suppressClick = 0;
    const now = Date.now();
    const near = Math.hypot(touch.clientX - lastTap.x, touch.clientY - lastTap.y) <= MULTI_TAP_DISTANCE;
    const clicks = now - lastTap.time <= MULTI_TAP && near ? Math.min(3, lastTap.clicks + 1) : 1;
    lastTap = { time: now, x: touch.clientX, y: touch.clientY, clicks };
    begin(touch.clientX, touch.clientY, "touch", clicks, e, touch.identifier);
  };
  const onTouchMove = (e: TouchEvent) => {
    lastTouch = Date.now();
    if (press?.type !== "touch") return;
    const touch = find(e.changedTouches as ArrayLike<TouchLike>, press.touch);
    if (!touch) return;
    press.x = touch.clientX;
    press.y = touch.clientY;
    const kept = runWithOwner(null, () => press!.target.move(event(touch.clientX, touch.clientY))) === true;
    if (!kept) return;
    // The field drags a selection: the page does not scroll, and hover does not mark other nodes.
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  };
  const onTouchEnd = (e: TouchEvent) => {
    lastTouch = Date.now();
    if (press?.type !== "touch") return;
    const touch = find(e.changedTouches as ArrayLike<TouchLike>, press.touch);
    if (!touch) return;
    lastTap.time = Date.now();
    end(touch.clientX, touch.clientY, e.type === "touchcancel", e);
    // No mouse events and no click after it: the press was the field's. The field opened its text
    // input in the handler above, inside the tap, which is when a phone shows its keyboard.
    if (e.type === "touchend" && e.cancelable) e.preventDefault();
  };
  const onClick = (e: MouseEvent) => {
    if (Date.now() >= suppressClick) return;
    suppressClick = 0;
    e.stopImmediatePropagation();
  };
  // A long press on a phone opens the page's context menu: not while the app holds the touch.
  const onContextMenu = (e: Event) => {
    if (press?.type === "touch" || recentTouch()) e.preventDefault();
  };
  // The window losing focus ends a press (an element's blur reaches this capture listener too: not those).
  const onBlur = (e: Event) => {
    if (e.target !== window) return;
    if (press) end(press.x, press.y, true);
  };

  const capture = { capture: true };
  const active = { capture: true, passive: false };
  const listeners: [string, EventListener, AddEventListenerOptions][] = [
    ["mousedown", onMouseDown as EventListener, capture],
    ["mousemove", onMouseMove as EventListener, capture],
    ["mouseup", onMouseUp as EventListener, capture],
    ["touchstart", onTouchStart as EventListener, active],
    ["touchmove", onTouchMove as EventListener, active],
    ["touchend", onTouchEnd as EventListener, active],
    ["touchcancel", onTouchEnd as EventListener, active],
    ["click", onClick as EventListener, capture],
    ["contextmenu", onContextMenu, capture],
    ["blur", onBlur, capture],
  ];
  for (const [type, fn, options] of listeners) window.addEventListener(type, fn, options);
  if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") document.querySelectorAll("canvas").forEach(styleCanvas);
  onCleanup(() => {
    pressHooks.cancel = pressHooks.from = undefined;
    for (const [type, fn, options] of listeners) window.removeEventListener(type, fn, options);
  });
}
