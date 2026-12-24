// Pull to refresh, as under adapter-solidtv: a box made a pull target (`pullTarget(node, target)`) takes
// a drag down that starts in it while every vertical list under the press inside it is at its start (a
// finger's, or a mouse's), so the page shows a refresh indicator instead of scrolling. A drag up, one
// sideways (a rail), or one from a list scrolled down scrolls as before. The pointer's part (a finger's
// moves once a frame) is core's (`pullPointer`). Drag scrolling and overscroll know nothing of it: this
// extension's pointer layer comes just before theirs and keeps the moves of a pull it took, so they never
// see one, and it takes the top of the page from overscroll whatever order the extensions come in.
// Opt-in: `render(app, renderer, { extensions: [scroll, dragScroll, pullToRefresh()] })`, from
// `@tv-ui/adapter-viestack/pull-to-refresh`.
import type { Node } from "@js-stack/renderer";
import { dragAxis, eventTime, isDrag, TOUCH_SLOP, VERTICAL_BIAS } from "@tv-ui/core/scroll-bar";
import { pullPointer } from "@tv-ui/core/pull-to-refresh";
import type { HostAdapterExtension, HostNode, HostPullTarget } from "@tv-ui/base";
import { call, internalOf, metas, shown } from "./kit";
import { areasAt } from "./scroll";

/** How the `pullToRefresh` extension takes pulls. */
export interface PullToRefreshOptions {
  /**
   * The pointers that pull: `"any"` (a finger, a pen, a mouse's drag) or `"touch"` (a finger or a pen
   * only, as a phone's own pages do). Default `"any"`.
   */
  input?: "any" | "touch";
}

/**
 * Turns on pull to refresh: `pullToRefresh()` for every pointer, `pullToRefresh({ input: "touch" })`
 * for a finger only. The `PullToRefresh` component (`@tv-ui/base/pull-to-refresh`) makes its box a pull
 * target; without the extension it never pulls.
 */
export function pullToRefresh(options: PullToRefreshOptions = {}): HostAdapterExtension {
  const touchOnly = options.input === "touch";
  return (adapter) => {
    const k = internalOf(adapter);
    const targets = new Map<Node, HostPullTarget>();
    const pointer = pullPointer((callback) => k.frames(callback));

    /** Whether every vertical list under a stage point inside `node` is at its start. */
    const atTop = (node: Node, x: number, y: number) => {
      const inside = (n: Node) => {
        const r = k.rect(n);
        return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
      };
      const visit = (n: Node): boolean => {
        if (n._hidden || n._alpha === 0 || (n._clip && !inside(n))) return true;
        const m = metas.get(n);
        if (m?.content && m.vertical && inside(n) && k.position(n) > 0.5) return false;
        return n.children.every(visit);
      };
      return visit(node);
    };

    // A press not yet a pull (page and stage pixels, the target under it), and the pull under way.
    let press: { cx: number; cy: number; x: number; y: number; touch: boolean; node: Node; decided?: boolean } | undefined;
    let pulling: { node: Node; scale: number; y: number; touch: boolean } | undefined;
    const finish = (canceled: boolean) => {
      const p = pulling;
      pulling = undefined;
      press = undefined;
      if (!p) return;
      if (!p.touch) k.cursor.hold();
      call(() => pointer.end(canceled));
    };
    k.addLayer({
      // Before a focusable's own press (the core's, 20), so a press one takes may still pull.
      order: 18.8,
      down(p) {
        finish(true);
        k.handedBack = false;
        if (p.button !== undefined && p.button !== 0) return;
        const touch = p.type !== "mouse";
        if (touchOnly && !touch) return;
        const node = areasAt(k, [...targets.keys()].map((n) => ({ node: n })), p.x, p.y)[0]?.node;
        press = node ? { cx: p.clientX, cy: p.clientY, x: p.x, y: p.y, touch, node } : undefined;
      },
      up(_p, canceled) {
        finish(canceled);
      },
    });
    k.addLayer({
      // Just before overscroll's (29.9) and drag scrolling's (30): a pull's moves are its own.
      order: 29.8,
      move(p) {
        if (pulling) {
          const now = performance.now();
          const at = (p.y - pulling.y) / pulling.scale;
          // Back above where it began: the pull ends, and the finger scrolls the page from here.
          if (at < 0) {
            finish(true);
            k.handedBack = true;
            return;
          }
          call(() => pointer.move(at, eventTime(p.time, now), now));
          return true;
        }
        const pr = press;
        if (!pr || pr.decided || (!pr.touch && !p.buttons)) return;
        const dx = p.x - pr.x;
        const dy = p.y - pr.y;
        // A finger's slop is counted in page pixels, as drag scrolling counts it.
        const moved = pr.touch ? isDrag(p.clientX - pr.cx, p.clientY - pr.cy, TOUCH_SLOP) : isDrag(dx, dy);
        if (!moved) return;
        pr.decided = true;
        const target = targets.get(pr.node);
        if (!target || dragAxis(dx, dy, pr.touch ? VERTICAL_BIAS : 1) !== "vertical" || dy <= 0 || !shown(pr.node) || !atTop(pr.node, pr.x, pr.y)) return;
        if (call(() => target.onPullStart(p.type)) !== true) return;
        // The press is a pull now: its release presses nothing.
        k.cancelClick();
        if (!pr.touch) k.cursor.hold("grabbing");
        const r = k.rect(pr.node);
        const scale = r.w && pr.node._w ? r.w / pr.node._w : 1;
        pulling = { node: pr.node, scale, y: pr.y, touch: pr.touch };
        pointer.start({ move: (at) => targets.get(pr.node)?.onPullMove(at), end: (canceled) => targets.get(pr.node)?.onPullEnd(canceled) }, pr.touch);
        const now = performance.now();
        call(() => pointer.move(dy / scale, eventTime(p.time, now), now));
        return true;
      },
    });
    return {
      ...adapter,
      pullTarget(node: HostNode, target: HostPullTarget) {
        targets.set(node as Node, target);
        return () => {
          if (pulling?.node === node || press?.node === node) finish(true);
          targets.delete(node as Node);
        };
      },
    };
  };
}
