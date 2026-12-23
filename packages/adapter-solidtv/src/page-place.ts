// The page-place extension: where a node shows on the page, in CSS pixels, followed frame by frame
// (`pagePlace(node, callback)`), so a DOM element laid over the canvas (an ad slot, a web embed) stays on
// it while lists scroll, glide and ease, cut by the clipping boxes around it and hidden under an overlay
// layer above it. Opt-in: `createRendererWith([pagePlace], options, target)`, from
// `@tv-ui/adapter-solidtv/page-place`. The shared part is `pagePlaceAdapter` in @tv-ui/base.
import { Config, type ElementNode } from "@solidtv/solid";
import { intersectRect, pagePlaceAdapter, type HostAdapterExtension, type HostLayout } from "@tv-ui/base";
import { globalScope } from "@tv-ui/core";
import { OVERLAY_Z, isAbove, topOf } from "./layer";
import { viewport } from "./viewport";

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;
const canvas = () => globalScope.document?.querySelector?.("canvas") as HTMLCanvasElement | null | undefined;

/** Where a node is drawn on the stage now: the renderer's absolute place, a list's own scroll included. */
const rect = (n: ElementNode): HostLayout => ({
  x: (n.lng?.absX as number) || 0,
  y: (n.lng?.absY as number) || 0,
  width: n.width || 0,
  height: n.height || 0,
});

/** The stage cut by each clipping box around `node`; null when it or a box around it draws nothing. */
function area(node: unknown): HostLayout | null {
  const n = node as ElementNode;
  if (!n.lng) return null;
  const size = viewport();
  let shown: HostLayout | null = { x: 0, y: 0, width: size.width, height: size.height };
  for (let p: ElementNode | undefined = n; p; p = p.parent) {
    if (p.alpha === 0 || (p as { hidden?: boolean }).hidden) return null;
    if (p !== n && p.clipping && shown) shown = intersectRect(shown, rect(p));
  }
  return shown;
}

/** Whether an overlay layer above the node's own (the app's, or a lower layer) overlaps `r`. */
function covered(node: unknown, r: HostLayout): boolean {
  const n = node as ElementNode;
  const root = topOf(n);
  let own: ElementNode | undefined;
  for (let p: ElementNode | undefined = n; p && p.parent; p = p.parent) if (p.parent === root) own = p;
  for (const layer of root.children as ElementNode[]) {
    if (layer === own || (layer.zIndex ?? 0) < OVERLAY_Z || layer.alpha === 0) continue;
    if (own && (own.zIndex ?? 0) >= OVERLAY_Z && !isAbove(layer, own)) continue;
    if (intersectRect(rect(layer), r)) return true;
  }
  return false;
}

export const pagePlace: HostAdapterExtension = (adapter) =>
  pagePlaceAdapter(adapter, {
    rect: (node) => rect(node as ElementNode),
    area,
    covered,
    stage: () => ({ x: 0, y: 0, ...viewport() }),
    toPage(r) {
      const k = ratio();
      const box = canvas()?.getBoundingClientRect?.();
      return { x: (box?.left ?? 0) + r.x * k, y: (box?.top ?? 0) + r.y * k, width: r.width * k, height: r.height * k };
    },
  });
