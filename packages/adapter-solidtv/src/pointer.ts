import { createEffect, createRoot, getOwner, onCleanup, runWithOwner } from "solid-js";
import { Config, activeElement, isFocused, rootNode, type ElementNode } from "@solidtv/solid";
import type { PointerOptions, TargetFilter } from "@tv-ui/base";
import { clearCursor, cursorArea, setCursor } from "./cursor";
import { clickableAt, focusNode, pressTarget, usePresses } from "./press";
import { pressHooks } from "./press-hooks";

const WHEEL_THROTTLE = 250;
const HOVER = "$hover";
const MODIFIER = /^(Shift|Control|Alt|Meta|CapsLock)$/;

function keyEvent(type: "keydown" | "keyup", key: string, keyCode: number): KeyboardEvent {
  const event = new KeyboardEvent(type, { key, keyCode, which: keyCode, bubbles: true } as KeyboardEventInit);
  // Old engines (webOS 3.x, Chrome 38) drop key and keyCode from the init dict.
  if (event.key !== key || event.keyCode !== keyCode) {
    Object.defineProperty(event, "key", { get: () => key });
    Object.defineProperty(event, "keyCode", { get: () => keyCode });
    Object.defineProperty(event, "which", { get: () => keyCode });
  }
  return event;
}

/**
 * The wheel and the trackpad as the arrow keys, throttled: the events within 250ms come to one key
 * press, 250ms after the first, along the axis and in the direction of the last.
 */
function useWheel(ignoreTarget?: TargetFilter): void {
  let last: WheelEvent | undefined;
  let pending: ReturnType<typeof setTimeout> | undefined;
  let release: ReturnType<typeof setTimeout> | undefined;
  const step = () => {
    pending = undefined;
    const e = last!;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const delta = sideways ? e.deltaX : e.deltaY;
    if (delta === 0) return;
    const [key, code] = sideways ? (delta < 0 ? ["ArrowLeft", 37] : ["ArrowRight", 39]) : delta < 0 ? ["ArrowUp", 38] : ["ArrowDown", 40];
    document.body.dispatchEvent(keyEvent("keydown", key as string, code as number));
    clearTimeout(release);
    release = setTimeout(() => document.body.dispatchEvent(keyEvent("keyup", key as string, code as number)), WHEEL_THROTTLE);
  };
  const onWheel = (e: WheelEvent) => {
    if (ignoreTarget?.(e.target)) return;
    last = e;
    pending ??= setTimeout(step, WHEEL_THROTTLE);
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  onCleanup(() => {
    clearTimeout(pending);
    clearTimeout(release);
    window.removeEventListener("wheel", onWheel);
  });
}

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/** The innermost node under a client point that a click presses (./press). */
const pressableAt = (root: ElementNode, clientX: number, clientY: number, respectClipping: boolean) => clickableAt(root, clientX / ratio(), clientY / ratio(), respectClipping);

/**
 * Hover and click. The node under the mouse takes the `$hover` state unless it shows its focus
 * look (a focused node whose look the pointer hides, `focusVisible`, looks like any control and takes it), at most once per `throttle` ms; it never takes the focus, and a real key clears it. The
 * same tick sets the canvas's cursor (./cursor): `pointer` over that node, an extension's (`grab`)
 * or the page's own elsewhere; a real key gives the page's own back. A click focuses the node under it and presses it: its `onMouseClick` (a kit Focusable's presses at
 * once), else a synthetic Enter.
 */
function useHoverAndClick(root: ElementNode, throttle: number, respectClipping: boolean, ignoreTarget?: TargetFilter): void {
  const owner = getOwner();
  let hovered: ElementNode | undefined;
  let point: [number, number] | undefined;
  // The element under the mouse (the canvas), for its cursor.
  let over: unknown;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let moved = false;
  const set = (node: ElementNode | undefined) => {
    if (hovered && hovered !== node) hovered.states.remove(HOVER);
    hovered = node;
    // The node that holds the focus shows its focus look alone while that look shows.
    if (node && !holds(node) && !node.states.has(HOVER)) node.states.add(HOVER);
  };
  // Whether a node shows its focus look: it holds the focus and the focus-visible extension has not
  // taken the look off while the pointer is in use. A focused node without it looks like any control,
  // so the pointer over it gives it the hover look as any other.
  const holds = (node: ElementNode) => (isFocused(node) || node === activeElement()) && node.states.has(Config.focusStateKey);
  // Focus that comes to the hovered node (a click, a key, useFocus) takes its hover look off while its
  // focus look shows; the next move over it once the focus has gone gives it back. Read once the
  // focus-visible extension has had its turn (it hides the look of focus the pointer gives).
  createEffect(activeElement, (node) => {
    if (node && node === hovered)
      void Promise.resolve().then(() => {
        if (node === hovered) set(node);
        if (node === hovered && holds(node) && node.states.has(HOVER)) node.states.remove(HOVER);
      });
  });
  const leave = () => {
    set(undefined);
    clearCursor();
  };
  const hover = () => {
    if (!point) return;
    const node = pressableAt(root, point[0], point[1], respectClipping);
    set(node);
    const nodeCursor = node ? pressTarget(node)?.props.cursor : undefined;
    setCursor(over, node ? (nodeCursor ?? "pointer") : (cursorArea.at?.(point[0] / ratio(), point[1] / ratio()) ?? ""));
  };
  const tick = () => {
    timer = undefined;
    if (!moved) return;
    moved = false;
    hover();
    timer = setTimeout(tick, throttle);
  };
  const onMove = (e: MouseEvent) => {
    if (ignoreTarget?.(e.target)) {
      leave();
      return;
    }
    point = [e.clientX, e.clientY];
    over = e.target;
    if (timer !== undefined) return void (moved = true);
    hover();
    timer = setTimeout(tick, throttle);
  };
  const onOut = (e: MouseEvent) => {
    // The pointer left the page.
    if (!e.relatedTarget) leave();
  };
  const onKey = (e: KeyboardEvent) => {
    if (ignoreTarget?.(e.target) || MODIFIER.test(e.key)) return;
    // A real key goes back to the remote: the hover look goes with the pointer (the wheel's arrows are synthetic).
    if (e.isTrusted !== false) leave();
  };
  const onClick = (e: MouseEvent) => {
    const { from } = pressHooks;
    pressHooks.from = undefined;
    if (ignoreTarget?.(e.target) || pressHooks.click?.(e.clientX, e.clientY) === false) return;
    const node = pressableAt(root, e.clientX, e.clientY, respectClipping);
    // One that slipped from one control onto another presses neither.
    if (!node || (from !== undefined && from !== node)) return;
    runWithOwner(owner, () => {
      focusNode(node);
      if (typeof node.onMouseClick === "function") return void node.onMouseClick(e, node);
      setTimeout(() => {
        document.dispatchEvent(keyEvent("keydown", "Enter", 13));
        setTimeout(() => document.body.dispatchEvent(keyEvent("keyup", "Enter", 13)), 1);
      }, 1);
    });
  };
  const listeners: [string, EventListener, AddEventListenerOptions | boolean][] = [
    ["mousemove", onMove as EventListener, { passive: true }],
    ["mouseout", onOut as EventListener, true],
    ["click", onClick as EventListener, false],
  ];
  for (const [type, fn, opts] of listeners) window.addEventListener(type, fn, opts);
  document.addEventListener("keydown", onKey as EventListener, true);
  onCleanup(() => {
    clearTimeout(timer);
    leave();
    for (const [type, fn, opts] of listeners) window.removeEventListener(type, fn, opts);
    document.removeEventListener("keydown", onKey as EventListener, true);
  });
}

function start(options: PointerOptions): () => void {
  return createRoot((dispose) => {
    const root = (options.root as ElementNode | undefined) ?? rootNode;
    const respectClipping = options.respectClipping ?? false;
    // First, so a press a field takes is the field's before the click below sees it.
    usePresses(root, respectClipping, options.ignoreTarget);
    useHoverAndClick(root, options.throttle ?? 100, respectClipping, options.ignoreTarget);
    useWheel(options.ignoreTarget);
    return dispose;
  });
}

/**
 * The adapter's pointer: hover shows `$hover` on the node under the mouse and never moves focus
 * (with the `pointer` cursor over what a click presses, the page's own elsewhere), a
 * click focuses and presses, the wheel sends the arrows, and presses and drags by mouse and touch
 * go to a Focusable with `onPointerDown` (see ./press). Key focus and hover stay apart: the next
 * arrow moves on from the focus, wherever the mouse is. Apps call the kit's
 * `usePointer`, which lands here; it needs `useFocusManager` running.
 */
export function usePointer(options: PointerOptions = {}): void {
  const enabled = options.enabled ?? true;
  if (typeof enabled !== "function") {
    if (enabled) onCleanup(start(options));
    return;
  }
  // The effect phase has no owner; start under the caller's so the pointer's handlers run in it.
  const owner = getOwner();
  createEffect(enabled, (on) => (on ? runWithOwner(owner, () => start(options)) : undefined));
}
