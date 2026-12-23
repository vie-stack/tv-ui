// The page-place extension: where a node shows on the page, in CSS pixels, followed frame by frame
// (`pagePlace(node, callback)`), so a DOM element laid over the canvas (an ad slot, a web embed) stays on
// it while lists scroll, glide and ease, cut by the clipping boxes around it and hidden under an overlay
// layer above it, as under adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [pagePlace] })`,
// from `@tv-ui/adapter-viestack/page-place`. The shared part is `pagePlaceAdapter` in @tv-ui/base.
import type { Node } from "@js-stack/renderer";
import { intersectRect, pagePlaceAdapter, type HostAdapterExtension, type HostLayout } from "@tv-ui/base";
import { internalOf } from "./kit";

export const pagePlace: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const rect = (node: Node): HostLayout => {
    const r = k.rect(node);
    return { x: r.x, y: r.y, width: r.w, height: r.h };
  };
  // The overlay a node is in (its child of the overlay root), or -1 for the app's.
  const layerOf = (node: Node) => {
    let n: Node = node;
    while (n.parent && n.parent !== k.overlayRoot) n = n.parent;
    return n.parent ? k.overlayRoot.children.indexOf(n) : -1;
  };
  return pagePlaceAdapter(adapter, {
    rect: (node) => rect(node as Node),
    area(node) {
      const n = node as Node;
      let shown: HostLayout | null = { x: 0, y: 0, width: k.stage.width, height: k.stage.height };
      let top: Node = n;
      for (let p: Node | null = n; p; p = p.parent) {
        if (p._hidden || p._alpha === 0) return null;
        if (p !== n && p._clip && shown) shown = intersectRect(shown, rect(p));
        top = p;
      }
      // Off the stage's tree (not mounted yet, or taken off): it shows nothing.
      return top === k.stage.root ? shown : null;
    },
    covered(node, r) {
      const overlays = k.overlayRoot.children;
      for (let i = overlays.length - 1; i > layerOf(node as Node); i--) {
        const layer = overlays[i]!;
        if (!layer._hidden && layer._alpha !== 0 && intersectRect(rect(layer), r)) return true;
      }
      return false;
    },
    stage: () => ({ x: 0, y: 0, width: k.stage.width, height: k.stage.height }),
    toPage(r) {
      const { width, height, canvas } = k.stage;
      const box = canvas?.getBoundingClientRect?.();
      const sx = (box?.width || width) / width;
      const sy = (box?.height || height) / height;
      return { x: (box?.left ?? 0) + r.x * sx, y: (box?.top ?? 0) + r.y * sy, width: r.width * sx, height: r.height * sy };
    },
  });
};
