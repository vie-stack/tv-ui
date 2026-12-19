// The pointer-target extension: a box made a pointer-only target (`pointerTarget(node, target)`)
// takes the presses that land on it and on no focusable inside it, by mouse and by touch, with their
// moves and release, and the mouse shows its cursor over it (a dialog's title region that drags the
// dialog). It never takes the focus, a key or a click. As under adapter-solidtv. Opt-in:
// `render(app, renderer, { extensions: [pointerTarget] })`, from `@tv-ui/adapter-viestack/pointer-target`.
import type { HostAdapterExtension, HostNode, HostPointerTarget } from "@tv-ui/base";
import type { Node } from "@js-stack/renderer";
import { call, internalOf, type StagePoint } from "./kit";

export const pointerTarget: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const targets = new Map<Node, HostPointerTarget>();
  // The overlay a node is in (its child of the overlay root), or the app.
  const layerOf = (node: Node) => {
    let n: Node = node;
    while (n.parent && n.parent !== k.overlayRoot) n = n.parent;
    return n.parent ? k.overlayRoot.children.indexOf(n) : -1;
  };
  const shows = (node: Node) => {
    for (let n: Node | null = node; n; n = n.parent) if (n._hidden || n._alpha === 0) return false;
    return true;
  };
  const inside = (node: Node, x: number, y: number) => {
    const r = k.rect(node);
    return x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h;
  };
  /**
   * The target under a stage point: none where a focusable is (a button in a title region keeps its
   * press, and a finger's press within reach of one) or where an overlay above the target's covers the point; of several, the one in the
   * topmost overlay, then the innermost.
   */
  const targetAt = (x: number, y: number): Node | undefined => {
    // A finger's press beside a button (./touch) is the button's too.
    if (k.pressableAt(x, y) || k.near?.()) return undefined;
    let best: Node | undefined;
    let bestLayer = -2;
    let bestDepth = -1;
    for (const node of targets.keys()) {
      if (!shows(node) || !inside(node, x, y)) continue;
      const layer = layerOf(node);
      let depth = 0;
      for (let n = node.parent; n; n = n.parent) depth++;
      if (layer > bestLayer || (layer === bestLayer && depth > bestDepth)) [best, bestLayer, bestDepth] = [node, layer, depth];
    }
    if (!best) return undefined;
    const overlays = k.overlayRoot.children;
    for (let i = overlays.length - 1; i > bestLayer; i--) if (inside(overlays[i]!, x, y)) return undefined;
    return best;
  };
  let press: { node: Node; target: HostPointerTarget } | null = null;
  k.addLayer({
    // Before the focusables' own presses and the click (20), after a press outside an overlay (5).
    order: 15,
    down(p: StagePoint) {
      const node = targetAt(p.x, p.y);
      if (!node) return;
      const target = targets.get(node)!;
      if (call(() => target.onPointerDown(k.eventAt(node, p, 1))) !== true) return;
      press = { node, target };
      return true;
    },
    move(p: StagePoint) {
      if (!press) return;
      const { node, target } = press;
      call(() => target.onPointerMove?.(k.eventAt(node, p, 1)));
      return true;
    },
    up(p: StagePoint, canceled: boolean) {
      const t = press;
      if (!t) return;
      press = null;
      call(() => t.target.onPointerUp?.({ ...k.eventAt(t.node, p, 1), ...(canceled ? { canceled: true } : {}) }));
      return true;
    },
  });
  // Hover's cursor over a point no pressable covers: the target's, else what was there before.
  const previous = k.cursor.area;
  k.cursor.area = (x, y) => {
    const node = targetAt(x, y);
    return (node && targets.get(node)!.cursor) || (previous?.(x, y) ?? "");
  };
  return {
    ...adapter,
    pointerTarget(node: HostNode, target: HostPointerTarget) {
      targets.set(node as Node, target);
      return () => void targets.delete(node as Node);
    },
  };
};
