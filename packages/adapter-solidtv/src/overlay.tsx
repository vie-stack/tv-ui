/** @jsxImportSource @solidtv/solid */
// The overlay extension: content drawn above the whole app (menus, popovers), and where a node is
// on the stage. Opt-in: `createRendererWith([overlay], options, target)`.
import { onCleanup, runWithOwner, type Element } from "solid-js";
import { Config, ElementNode, insertNode } from "@solidtv/solid";
import type { HostAdapterExtension, HostLayout, OverlayProps } from "@tv-ui/base";
import { viewport } from "./viewport";
import { microtask } from "@tv-ui/core";
import { OVERLAY_Z, holdsScroll, isAbove, topLayerAt, topOf } from "./layer";
import { pressHooks } from "./press-hooks";

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/** Is the stage point (x, y) inside `node`'s drawn box? */
const inside = (node: ElementNode, x: number, y: number) => {
  const b = bounds(node);
  return x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;
};

/** Where `node` is on the stage, in stage pixels, as last laid out. */
export function bounds(node: unknown): HostLayout {
  const n = node as ElementNode;
  return { x: (n.lng.absX as number) || 0, y: (n.lng.absY as number) || 0, width: n.width || 0, height: n.height || 0 };
}

// The overlay layers on the stage now, and the layer a press went down on (`null`: the app's), read
// once per press. The click that ends it presses only in that layer (`pressHooks.click`): a dialog a
// press on its scrim closed lets the pointer through by the time the click comes (its panel inert, or
// gone), and that click must not press the app behind it.
const layers = new Set<ElementNode>();
let pressed: { e: Event; layer: ElementNode | null; at: number } | undefined;
// A click this long after its press (a press held a while) is still that press's.
const CLICK_AFTER = 10000;
const layerAt = (clientX: number, clientY: number) => {
  for (const l of layers) if (l.parent) return topLayerAt(topOf(l), clientX / ratio(), clientY / ratio());
  return null;
};
// Where the last tap ended, until its click: the mouse events a browser sends there after a tap are
// that tap's, not a press of their own.
let tapped: { x: number; y: number } | undefined;
const pressOf = (e: Event, clientX: number, clientY: number) =>
  pressed && (pressed.e === e || (tapped && Math.abs(clientX - tapped.x) < 2 && Math.abs(clientY - tapped.y) < 2))
    ? pressed
    : (pressed = { e, layer: layerAt(clientX, clientY), at: Date.now() });
const touchOf = (e: TouchEvent) => {
  const t = e.changedTouches[0];
  tapped = undefined;
  return t && pressOf(e, t.clientX, t.clientY);
};
let listening: unknown;
/** Hears every press from the first overlay on, for the page's life: one listener of each kind. */
function listenPresses(): void {
  if (typeof window === "undefined" || listening === window || typeof window.addEventListener !== "function") return;
  listening = window;
  window.addEventListener("mousedown", (e) => (e.button ?? 0) === 0 && pressOf(e, e.clientX, e.clientY), true);
  window.addEventListener("touchstart", touchOf, { capture: true, passive: true });
  window.addEventListener(
    "touchend",
    (e) => {
      const t = e.changedTouches[0];
      tapped = t && { x: t.clientX, y: t.clientY };
    },
    { capture: true, passive: true },
  );
  pressHooks.click = (clientX, clientY) => {
    const p = pressed;
    pressed = tapped = undefined;
    if (!p || Date.now() - p.at > CLICK_AFTER) return true;
    return !!p.layer?.parent === !!p.layer && layerAt(clientX, clientY) === p.layer;
  };
}

/**
 * Leaves an empty node where it is rendered, and puts its content on the app's top node instead, at
 * stage coordinates and on top of everything: drawn last, and hit first by the pointer. A press
 * elsewhere calls `onPressOutside`.
 */
export function Overlay(props: OverlayProps): Element {
  let anchor: ElementNode | undefined;
  let disposed = false;
  let release: (() => void) | undefined;
  const layer = (
    <view
      x={props.x ?? 0}
      y={props.y ?? 0}
      width={props.width ?? 0}
      height={props.height ?? 0}
      zIndex={OVERLAY_Z + (props.layer ?? 0)}
      // The pointer's hit test passes over a node that skips focus: an inert overlay lets presses through.
      skipFocus={!!props.inert}
    >
      {props.children}
    </view>
  ) as unknown as ElementNode;

  // Attached once the anchor is in the tree: up from it to the app's top node.
  const attach = (tries: number) => {
    if (disposed) return;
    const start = (props.anchor as ElementNode | undefined) ?? anchor;
    let top = start;
    while (top?.parent) top = top.parent;
    if (!top || top === start) {
      // Not in a tree yet.
      if (tries > 0) microtask(() => attach(tries - 1));
      return;
    }
    insertNode(top, layer);
    layers.add(layer);
    release = holdsScroll(layer, () => !!props.holdScroll);
    listenPresses();
    if (props.onMount) runWithOwner(null, () => props.onMount?.());
  };
  // An overlay anchored to a node already in the tree goes on at once: its content can take focus.
  if (props.anchor) attach(0);
  if (!layer.parent) microtask(() => attach(3));

  // A press outside its box, unless a layer above holds the point (a sheet behind a dialog's scrim
  // does not hear a press on that scrim): the layer in front holds the pointer.
  const outside = (p: { layer: ElementNode | null } | undefined, clientX: number, clientY: number) => {
    if (!p || !props.onPressOutside || !layer.parent || props.inert) return;
    if (inside(layer, clientX / ratio(), clientY / ratio()) || (p.layer && isAbove(p.layer, layer))) return;
    runWithOwner(null, () => props.onPressOutside?.());
  };
  // The main button's press (a right click on a scrim neither closes its dialog nor reaches the app),
  // and not the one a browser sends after a tap: its `touchstart` was the press.
  const onMouseDown = (e: MouseEvent) => {
    const p = (e.button ?? 0) === 0 ? pressOf(e, e.clientX, e.clientY) : undefined;
if (p?.e === e) outside(p, e.clientX, e.clientY);
  };
  const onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (t) outside(touchOf(e), t.clientX, t.clientY);
  };
  const listen = typeof window !== "undefined" && typeof window.addEventListener === "function";
  if (listen) {
    window.addEventListener("mousedown", onMouseDown, true);
    window.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
  }
  onCleanup(() => {
    disposed = true;
    layers.delete(layer);
    release?.();
    if (listen) {
      window.removeEventListener("mousedown", onMouseDown, true);
      window.removeEventListener("touchstart", onTouchStart, true);
    }
    const parent = layer.parent;
    if (parent) {
      parent.removeChild(layer);
      layer.destroy();
    }
  });
  return (<view ref={(n: ElementNode) => (anchor = n)} width={0} height={0} skipFocus />) as unknown as Element;
}

/** The overlay `node` lies in, or null for the app's own. */
export const layerOf = (node: unknown): ElementNode | null => {
  for (let n = node as ElementNode | undefined; n; n = n.parent) if (n.parent && !n.parent.parent && (n.zIndex ?? 0) >= OVERLAY_Z) return n;
  return null;
};

/** Adds `Overlay`, `bounds`, `layerOf` and `viewport`: what menus, an Input's menus and token previews draw with. */
export const overlay: HostAdapterExtension = (adapter) => ({ ...adapter, Overlay, bounds, layerOf, viewport });
