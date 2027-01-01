// The touch extension: a finger on a phone or a tablet works the app as it works a native app. A tap
// presses what it lands on, or the control nearest it within reach (`TOUCH_REACH`), and shows no hover
// look; a finger that moves past the slop before it lifts is a swipe, which presses nothing; every
// gesture on the canvas is the app's (no page pan, no pinch or double-tap zoom, no pull to refresh);
// and with `scroll` and `dragScroll`, a swipe scrolls the list under it and glides on (see ./drag-scroll). Opt-in, after them:
// `createRendererWith([scroll, dragScroll, touch], options, target)`, from
// `@tv-ui/adapter-solidtv/touch`. Nothing runs until a finger touches the screen.
import { createEffect, getOwner, onCleanup, runWithOwner } from "solid-js";
import { Config, ElementNode, rootNode } from "@solidtv/solid";
import type { HostAdapterExtension, PointerOptions } from "@tv-ui/base";
import { createPressTiming, microtask, nearestWithin, PRESS_FADE, pressStyle, TOUCH_REACH, type ReachBox } from "@tv-ui/core";
import { isDrag, TOUCH_SLOP } from "@tv-ui/core/scroll-bar";
import { isAbove, OVERLAY_Z, topLayerAt } from "./layer";
import { clickableAt, hitPath, pressTarget } from "./press";
import { pressHooks } from "./press-hooks";

/** A browser's mouse events after a touch come within this many ms of it. */
const AFTER = 1000;

/** The mouse events a browser sends after a tap. All but the click are dropped. */
const COMPAT = ["mousemove", "mouseover", "mouseout", "mousedown", "mouseup"] as const;

type Styled = { tagName?: string; style?: { touchAction?: string } };

/** Every gesture on a canvas is the app's: no pan, no pinch zoom, no double-tap zoom. */
function lock(el: unknown): void {
  const canvas = el as Styled | null;
  if (canvas?.tagName === "CANVAS" && canvas.style && canvas.style.touchAction !== "none") canvas.style.touchAction = "none";
}
const lockAll = () => {
  if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") document.querySelectorAll("canvas").forEach(lock);
};

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

type Near = { node: ElementNode; box: ReachBox };

/**
 * The pressable node nearest the stage point (x, y) within reach, its box cut by its clipping
 * parents: undefined when none is in reach, null when the nearest is a disabled control (a tap on
 * one, or nearer one than any other, presses nothing). The overlay layers are asked topmost first,
 * down to the first whose box holds the point (a dialog's scrim, which holds none, ends it there): a
 * layer's content may reach past its own box (a docked panel's). With no layer holding the point, the
 * app is asked last.
 */
function nearest(root: ElementNode, x: number, y: number): Near | null | undefined {
  const reach = TOUCH_REACH / ratio();
  const within = (scope: ElementNode, app: boolean): Near | null | undefined => {
    const found: Near[] = [];
    const visit = (node: unknown, clip: ReachBox | null) => {
      if (!(node instanceof ElementNode) || node.alpha === 0) return;
      const target = pressTarget(node);
      // A disabled control (`skipFocus`) is a place a tap stops at; any other skipped node is passed over.
      if (node.skipFocus && !target?.props.disabled) return;
      // In the app, the overlay layers are not the app's.
      if (app && node.parent === root && (node.zIndex ?? 0) >= OVERLAY_Z) return;
      let box: ReachBox = { x: (node.lng.absX as number) || 0, y: (node.lng.absY as number) || 0, width: node.width || 0, height: node.height || 0 };
      if (clip) {
        const x0 = Math.max(box.x, clip.x);
        const y0 = Math.max(box.y, clip.y);
        box = { x: x0, y: y0, width: Math.min(box.x + box.width, clip.x + clip.width) - x0, height: Math.min(box.y + box.height, clip.y + clip.height) - y0 };
      }
      if (box.width < 0 || box.height < 0) return;
      if (target || node.onEnter || node.onMouseClick) found.push({ node, box });
      if (!node.skipFocus) for (const child of node.children) visit(child, node.clipping ? box : clip);
    };
    visit(scope, null);
    const i = nearestWithin(
      found.map((f) => f.box),
      x,
      y,
      reach,
    );
    return i < 0 ? undefined : pressTarget(found[i]!.node)?.props.disabled ? null : found[i];
  };
  const top = topLayerAt(root, x, y);
  const layers = (root.children as ElementNode[]).filter((n) => (n.zIndex ?? 0) >= OVERLAY_Z && !n.skipFocus && n.alpha !== 0);
  layers.sort((a, b) => (isAbove(a, b) ? -1 : 1));
  for (const layer of layers) {
    const near = within(layer, false);
    if (near !== undefined) return near;
    if (layer === top) return undefined;
  }
  return top ? undefined : within(root, true);
}

/** Whether a press at the stage point (x, y) lands on a pressable node, as the pointer's click finds one. */
function landsOn(root: ElementNode, x: number, y: number, respectClipping: boolean): boolean {
  return hitPath(root, x, y, respectClipping).some((n) => n.onEnter || n.onMouseClick);
}

const ACTIVE = "$active";
// The keys a press look sets, eased back over PRESS_FADE as it goes. One settings object, so a write
// during the fade (the focus look coming on) retargets the same animation instead of racing it.
const FADE = { duration: PRESS_FADE, easing: "ease-out" };
const FADING = { color: FADE, alpha: FADE };

type Eased = ElementNode & { transition?: unknown };

/** Takes `$active` off `node` with its look eased out: on it and on the boxes it forwards its states to. */
function fadeOut(node: ElementNode): void {
  const kept: [Eased, unknown, unknown][] = [];
  const ease = (n: ElementNode) => {
    const e = n as Eased;
    const own = e.transition;
    // `true` eases every key already.
    const fading = own === true ? own : own ? { ...(own as object), ...FADING } : FADING;
    kept.push([e, own, fading]);
    e.transition = fading;
    if (n.forwardStates) for (const child of n.children as ElementNode[]) ease(child);
  };
  ease(node);
  node.states.remove(ACTIVE);
  // The node's own transitions come back once the fade is done, unless the app set new ones meanwhile.
  setTimeout(() => {
    for (const [n, own, fading] of kept) if (n.transition === fading) n.transition = own as never;
  }, PRESS_FADE);
}

/** Window listeners for the finger; returns the cleanup. */
function listen(options: PointerOptions): () => void {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return () => {};
  let lastTouch = -Infinity;
  // Where the finger down now touched, until it moves past the slop (a swipe) or lifts.
  let finger: { x: number; y: number; swiped: boolean } | undefined;
  // A finger's press shows `$active` on the node it is on a moment after it comes down (core's
  // `createPressTiming`), until it lifts, is cancelled, or a drag, a swipe or a scroll bar takes it
  // (`pressHooks.cancel`); then it eases out.
  const look = createPressTiming<ElementNode>(
    (node) => {
      if (!node.states.has(ACTIVE)) node.states.add(ACTIVE);
    },
    (node) => {
      if (node.states.has(ACTIVE)) fadeOut(node);
    },
  );
  pressHooks.cancel = look.cancel;
  const onTouch = (e: TouchEvent) => {
    lastTouch = Date.now();
    lock(e.target);
    const t = e.changedTouches?.[0];
    if (e.type === "touchcancel") return look.cancel();
    if (e.type === "touchstart") {
      finger = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY, swiped: false } : undefined;
      const r = ratio();
      const node = finger && !options.ignoreTarget?.(e.target) ? clickableAt((options.root as ElementNode | undefined) ?? rootNode, finger.x / r, finger.y / r, options.respectClipping ?? false) : undefined;
      look.down(node?.states.has("$disabled") ? undefined : node, true);
    } else if (e.type === "touchmove") {
      if (finger && !finger.swiped && t && isDrag(t.clientX - finger.x, t.clientY - finger.y, TOUCH_SLOP)) {
        finger.swiped = true;
        // A swipe presses nothing: its `$active` look goes.
        pressHooks.cancel?.();
      }
    } else {
      const tap = finger;
      finger = undefined;
      if (!e.touches?.length) look.up();
      // A swipe is no tap, whether or not a list scrolled under it: no click after it.
      if (!tap || tap.swiped) {
        pressHooks.from = undefined;
        if (tap && e.cancelable) e.preventDefault();
        return;
      }
      // A tap beside a control, within reach, presses it: the browser's click (which would land on
      // nothing) is kept, and a click comes at the control's middle instead. One on a disabled control
      // or on a pressable node keeps the browser's own click.
      if (!t || e.type !== "touchend") return;
      const r = ratio();
      const x = t.clientX / r;
      const y = t.clientY / r;
      const node = (options.root as ElementNode | undefined) ?? rootNode;
      if (landsOn(node, x, y, options.respectClipping ?? false)) return;
      const near = nearest(node, x, y);
      if (!near) return;
      if (e.cancelable) e.preventDefault();
      // The tap's click, at its own point, ends its press (the overlay extension: in the layer it went
      // down on). One that would press nothing there presses nothing beside it either.
      if (pressHooks.click?.(t.clientX, t.clientY) === false) return;
      // This click is the control's, though the finger came down beside it.
      pressHooks.from = undefined;
      const clientX = (near.box.x + near.box.width / 2) * r;
      const clientY = (near.box.y + near.box.height / 2) * r;
      const init = { bubbles: true, cancelable: true, clientX, clientY };
      const click = typeof MouseEvent === "function" ? new MouseEvent("click", init) : Object.assign(new Event("click", init), { clientX, clientY, button: 0 });
      (e.target && typeof (e.target as EventTarget).dispatchEvent === "function" ? (e.target as EventTarget) : window).dispatchEvent(click);
    }
  };
  // The mouse a browser makes up after a tap is not a mouse: it neither hovers, nor marks a node, nor
  // shows a scroll bar. Its click still reaches the pointer, which presses what the tap landed on.
  const onCompat = (e: MouseEvent) => {
    const fired = (e as { sourceCapabilities?: { firesTouchEvents?: boolean } | null }).sourceCapabilities?.firesTouchEvents;
    if (fired === true || Date.now() - lastTouch < AFTER) e.stopImmediatePropagation();
  };
  // Safari's own pinch, which `touch-action` does not always stop.
  const onGesture = (e: Event) => e.preventDefault();
  // The window losing focus ends a press (an element's blur reaches this capture listener too: not those).
  const onBlur = (e: Event) => void (e.target === window && look.cancel());

  // Capture, and registered before the other pointer listeners, so a made-up mouse event reaches none of them.
  const capture = { capture: true, passive: true };
  const listeners: [string, EventListener, AddEventListenerOptions][] = [
    ["touchstart", onTouch as EventListener, capture],
    ["touchmove", onTouch as EventListener, capture],
    ["touchend", onTouch as EventListener, { capture: true, passive: false }],
    ["touchcancel", onTouch as EventListener, capture],
    ["blur", onBlur, capture],
    ...COMPAT.map((type): [string, EventListener, AddEventListenerOptions] => [type, onCompat as EventListener, capture]),
    ["gesturestart", onGesture, { capture: true, passive: false }],
    ["gesturechange", onGesture, { capture: true, passive: false }],
  ];
  for (const [type, fn, options] of listeners) window.addEventListener(type, fn, options);
  return () => {
    look.cancel();
    if (pressHooks.cancel === look.cancel) pressHooks.cancel = undefined;
    for (const [type, fn, options] of listeners) window.removeEventListener(type, fn, options);
  };
}

/**
 * Makes a finger work the app as it works a native app, while `usePointer` is on: a tap presses the
 * node under it (the pointer's click), or when it lands on none the pressable node nearest it within
 * `TOUCH_REACH` CSS pixels, a finger that moves more than `TOUCH_SLOP` CSS pixels presses nothing,
 * and the mouse events the browser sends after a tap are dropped,
 * so a touch never shows the hover look; the canvas takes every gesture (`touch-action: none`: no
 * page pan, no pinch or double-tap zoom). Apply it after `scroll` and `dragScroll`, whose scroll bars
 * with `drag` then scroll under a swipe: the axis the finger moved most along, the innermost list
 * that scrolls that way, a glide after the release that stops at the ends. Nothing runs on a TV
 * until something touches its screen.
 */
export const touch: HostAdapterExtension = (adapter) => ({
  ...adapter,
  pressLook: pressStyle,
  usePointer(options: PointerOptions) {
    const enabled = options.enabled ?? true;
    if (typeof enabled !== "function") {
      if (enabled) onCleanup(listen(options));
    } else {
      const owner = getOwner();
      createEffect(enabled, (on) => (on ? runWithOwner(owner, () => listen(options)) : undefined));
    }
    adapter.usePointer(options);
    // After the pointer's own canvas style (`manipulation`, which still lets the page pan and zoom).
    microtask(lockAll);
  },
});
