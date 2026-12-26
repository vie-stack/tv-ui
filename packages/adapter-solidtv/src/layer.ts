// The overlay extension's layers, as the pointer's scrolling sees them: the wheel, a drag and a scroll
// bar reach only the lists of the topmost layer under the pointer (a dialog's panel, or its scrim,
// which holds none), never the app's lists behind it.
import type { ElementNode } from "@solidtv/solid";

/** Above any zIndex an app is likely to use: the zIndex of the overlay extension's layers. */
export const OVERLAY_Z = 100000;

const over = (node: ElementNode, x: number, y: number) => {
  const left = (node.lng.absX as number) || 0;
  const top = (node.lng.absY as number) || 0;
  return x >= left && x <= left + (node.width || 0) && y >= top && y <= top + (node.height || 0);
};

/** The app's top node, up from any node in it. */
export const topOf = (node: ElementNode): ElementNode => {
  let root = node;
  while (root.parent) root = root.parent;
  return root;
};

/**
 * The topmost overlay layer on `root` (the app's top node) whose box holds the stage point (x, y), or
 * `null` when none does (the point is the app's). A layer that lets presses through (`inert`, as
 * `skipFocus`: a closing panel) or that shows nothing is passed over.
 */
export function topLayerAt(root: ElementNode, x: number, y: number): ElementNode | null {
  let top: ElementNode | null = null;
  for (const child of root.children as ElementNode[]) {
    const z = child.zIndex ?? 0;
    if (z < OVERLAY_Z || child.skipFocus || child.alpha === 0 || !over(child, x, y)) continue;
    if (!top || z >= (top.zIndex ?? 0)) top = child;
  }
  return top;
}

// The layers that hold the scroll while they are open (`OverlayProps.holdScroll`: a menu), each with whether it does now.
const holders = new Map<ElementNode, () => boolean>();
/** Registers an overlay's layer as one that may hold the scroll; returns what forgets it. */
export const holdsScroll = (layer: ElementNode, holds: () => boolean) => {
  holders.set(layer, holds);
  return () => void holders.delete(layer);
};

/**
 * The layer that keeps the wheel and drags at the stage point (x, y) from the lists under it, in its box or
 * outside: the topmost open one that holds the scroll, unless a layer above it holds the point.
 */
export function heldAt(x: number, y: number): ElementNode | null {
  let held: ElementNode | null = null;
  for (const [layer, holds] of holders) if (layer.parent && !layer.skipFocus && holds() && (!held || isAbove(layer, held))) held = layer;
  if (!held) return null;
  const top = topLayerAt(topOf(held), x, y);
  return top && isAbove(top, held) ? null : held;
}

/** Whether layer `a` is drawn above layer `b` (both on the app's top node): a higher zIndex, or later. */
export function isAbove(a: ElementNode, b: ElementNode): boolean {
  const kids = a.parent?.children ?? [];
  return ((a.zIndex ?? 0) - (b.zIndex ?? 0) || kids.indexOf(a) - kids.indexOf(b)) > 0;
}

/**
 * Whether `node` is in the topmost overlay layer whose box holds the stage point (x, y); with no
 * layer there, any node is (the app's, or a layer's content drawn past its box). An open menu that holds
 * the scroll stands for every layer under it, wherever the point is (`heldAt`). A layer that lets
 * presses through (`inert`, as `skipFocus`: a closing dialog) is passed over.
 */
export function inTopLayer(node: ElementNode, x: number, y: number): boolean {
  let root = node;
  let own: ElementNode | undefined;
  while (root.parent) {
    if (!root.parent.parent && (root.zIndex ?? 0) >= OVERLAY_Z) own = root;
    root = root.parent;
  }
  const top = heldAt(x, y) ?? topLayerAt(root, x, y);
  return top ? own === top : true;
}
