// A popup beside a node (a menu under its field, a bubble over its button) stays beside it: the node's
// place on the stage is read once a frame while the popup is open, so a list that scrolls, a stage that
// resizes or content that grows above it takes the popup along. Imported by the popups alone.
import { createSignal, onCleanup, untrack, type Accessor } from "solid-js";
import { animationFrames } from "./dom";
import { focusPath, stillShown } from "./focus-fallback";
import type { HostAdapter, HostLayout, HostNode } from "./types";

const same = (a: HostLayout | null, b: HostLayout | null) =>
  a === b || (!!a && !!b && Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01 && Math.abs(a.width - b.width) < 0.01 && Math.abs(a.height - b.height) < 0.01);

/**
 * Where `node` is on the stage, followed frame by frame until the owner goes: call it as the popup is made.
 * A node taken off the stage or hidden keeps its last place. `onGone` is called once the node, shown before,
 * is out of view (scrolled out of its clipping box, or off the stage), where the adapter has `view`. `null`
 * without a node, or where the adapter has no `bounds`.
 */
export function followNode(host: HostAdapter, node: HostNode | null | undefined, onGone?: () => void): Accessor<HostLayout | null> {
  const read = () => (node ? (host.bounds?.(node) ?? null) : null);
  const [place, setPlace] = createSignal<HostLayout | null>(untrack(read), { equals: same, ownedWrite: true });
  if (!node || !host.bounds) return place;
  const path = untrack(() => focusPath(host, node));
  const root = path.nodes[path.nodes.length - 1]!;
  const inView = () => {
    const at = place();
    const shows = (o: "horizontal" | "vertical", size: number) => {
      const v = host.view!(node, o);
      return Math.min(v.end, size) > Math.max(v.start, 0);
    };
    return !host.view || !at || (shows("horizontal", at.width) && shows("vertical", at.height));
  };
  let shown = false;
  onCleanup(
    (host.frames ?? animationFrames)(() =>
      untrack(() => {
        if (!stillShown(host, node, root)) return;
        setPlace(read());
        if (!onGone) return;
        const now = inView();
        if (shown && !now) onGone();
        shown = now;
      }),
    ),
  );
  return place;
}

/** How far `node` moved on the stage since the call, followed as {@link followNode} does: what a popup placed at a point of it adds. */
export function followDrift(host: HostAdapter, node: HostNode | null | undefined): Accessor<{ x: number; y: number }> {
  const place = followNode(host, node);
  const from = untrack(place);
  return () => {
    const at = place();
    return from && at ? { x: at.x - from.x, y: at.y - from.y } : { x: 0, y: 0 };
  };
}
