// The gestures extension: a box made a gesture target (`gestureTarget(node, target)`) takes every
// pointer that presses it where no focusable inside it is, by mouse and by touch, a second finger
// included (a pinch: the canvas's pointer events, told apart by their `pointerId`), with their moves
// and releases, and the wheel over it (a trackpad's pinch comes with Ctrl). It never takes the focus,
// a key or a click. As under adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [gestures] })`,
// from `@tv-ui/adapter-viestack/gestures`.
import type { HostAdapterExtension, HostGesturePointer, HostGestureTarget, HostNode } from "@tv-ui/base";
import type { Node } from "@js-stack/renderer";
import { call, internalOf, onPointer, type StagePoint } from "./kit";

/** The mouse's pointer id when the event has none. */
const MOUSE = -1;

export const gestures: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const targets = new Map<Node, HostGestureTarget>();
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
  const within = (node: Node | null, outer: Node) => {
    for (let n = node; n; n = n.parent) if (n === outer) return true;
    return false;
  };
  /**
   * The target under a stage point: of several, the one in the topmost overlay, then the innermost;
   * none where a focusable is that does not hold the target (its close button keeps its press) or
   * where an overlay above the target's covers the point.
   */
  const targetAt = (x: number, y: number): Node | undefined => {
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
    // A focusable over the point keeps its press (a close button inside the target or drawn above it),
    // and so does one a finger lands beside (./touch); a focusable around the target does not.
    const pressable = k.pressableAt(x, y) ?? k.near?.() ?? null;
    if (pressable && !within(best, pressable)) return undefined;
    return best;
  };
  // The target holding a press, and the pointers it took.
  let held: { node: Node; target: HostGestureTarget; ids: Set<number> } | null = null;
  k.holds = (id) => held?.ids.has(id) === true;
  const pointer = (node: Node, p: StagePoint): HostGesturePointer => {
    const r = k.rect(node);
    const s = r.w && node._w ? r.w / node._w : 1;
    return { id: p.id ?? MOUSE, x: (p.x - r.x) / s, y: (p.y - r.y) / s, pointerType: p.type };
  };
  k.addLayer({
    // After a press outside an overlay (5) and ./touch's watch (0), before the pointer target (15),
    // the focusables' own presses and the click (20) and the drag (19).
    order: 10,
    multi: true,
    down(p) {
      // A finger on a bare screen (the browser calls it primary): those the target still holds lifted
      // where the page never heard it, and would keep every press after.
      if (held && p.primary && p.type !== "mouse") {
        const lost = held;
        held = null;
        lost.ids.forEach((id) => call(() => lost.target.onUp?.(pointer(lost.node, { ...p, id }), true)));
      }
      let h = held;
      if (!h) {
        if (p.button !== undefined && p.button !== 0) return;
        const node = targetAt(p.x, p.y);
        if (!node) return;
        h = { node, target: targets.get(node)!, ids: new Set() };
      }
      const hh = h;
      if (call(() => hh.target.onDown(pointer(hh.node, p))) !== true) return;
      hh.ids.add(p.id ?? MOUSE);
      held = hh;
      // A press the target took presses nothing: what the touch extension watched is no tap.
      k.cancelClick();
      return true;
    },
    move(p) {
      const h = held;
      if (!h?.ids.has(p.id ?? MOUSE)) return;
      call(() => h.target.onMove?.(pointer(h.node, p)));
      return true;
    },
    up(p, canceled) {
      const h = held;
      if (!h?.ids.has(p.id ?? MOUSE)) return;
      h.ids.delete(p.id ?? MOUSE);
      if (h.ids.size === 0) held = null;
      call(() => h.target.onUp?.(pointer(h.node, p), canceled));
      return true;
    },
  });
  k.addLayer({
    // The wheel over a target, before the lists' wheel (./scroll, 10): the target lies over the lists under it (a
    // feed in a page that scrolls), and a list at its end would take the wheel and do nothing with it.
    order: 9.95,
    wheel(p, e) {
      const node = held?.node ?? targetAt(p.x, p.y);
      const target = node && targets.get(node);
      if (!node || !target?.onWheel) return;
      const at = pointer(node, p);
      const event = {
        x: at.x,
        y: at.y,
        deltaX: e.deltaX,
        deltaY: e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY,
        ctrl: !!e.ctrlKey,
        alt: !!e.altKey,
        meta: !!e.metaKey,
        shift: !!e.shiftKey,
      };
      return call(() => target.onWheel!(event)) === true;
    },
  });
  // Hover's cursor over a point no pressable covers: the target's, else what was there before.
  const previous = k.cursor.area;
  k.cursor.area = (x, y) => {
    const node = targetAt(x, y);
    return (node && targets.get(node)!.cursor) || (previous?.(x, y) ?? "");
  };
  onPointer(k, () => {
    const canvas = k.stage.canvas as (HTMLCanvasElement & { style?: { touchAction?: string } }) | undefined;
    if (typeof window === "undefined" || typeof window.addEventListener !== "function" || !canvas) return;
    // The canvas's wheel listener is passive: a trackpad's pinch over a target must not zoom the page.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey || !e.cancelable) return;
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) * k.stage.width) / (r.width || k.stage.width);
      const y = ((e.clientY - r.top) * k.stage.height) / (r.height || k.stage.height);
      if (targetAt(x, y)) e.preventDefault();
    };
    // A second finger on the canvas pinches the target, not the page.
    const style = canvas.style;
    const before = style?.touchAction;
    if (style) style.touchAction = "none";
    const options = { capture: true, passive: false };
    window.addEventListener("wheel", onWheel as EventListener, options);
    return () => {
      if (style && before !== undefined) style.touchAction = before;
      window.removeEventListener("wheel", onWheel as EventListener, options);
    };
  });
  return {
    ...adapter,
    gestureTarget(node: HostNode, target: HostGestureTarget) {
      targets.set(node as Node, target);
      return () => {
        targets.delete(node as Node);
        if (held?.node === node) held = null;
      };
    },
  };
};
