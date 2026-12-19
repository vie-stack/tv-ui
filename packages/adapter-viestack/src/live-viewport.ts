// Opt-in live resize: `render(app, renderer, { extensions: [liveViewport] })`, from
// `@tv-ui/adapter-viestack/live-viewport`. `setViewport` gives the stage another size, scale or pixel
// ratio with no page reload, and `viewport()` follows it. `createViewport` (`@tv-ui/app/viewport`)
// calls it as the window changes; a TV app pays nothing for it.
import { resize } from "@js-stack/renderer/resize";
import type { Node, Renderer } from "@js-stack/renderer";
import { createSignal } from "solid-js";
import type { HostAdapterExtension, ViewportScale } from "@tv-ui/base";
import { call, internalOf, metas } from "./kit";

/** Adds `setViewport(width, height, scale)`, which resizes the stage at run time, and a `viewport()` that follows it. */
export const liveViewport: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const [size, setSize] = createSignal<{ width: number; height: number } | null>(null, { ownedWrite: true });
  // Subscribes callers on the very first `viewport()` read before any `setViewport()` call.
  k.viewport = () => size() ?? { width: k.stage.width, height: k.stage.height };
  return {
    ...adapter,
    viewport: () => k.viewport(),
    setViewport(width: number, height: number, scale: ViewportScale = {}) {
      // The adapter also takes a stage that is no renderer (headless, for tests): nothing to resize there.
      const stage = k.stage as unknown as Renderer;
      const { canvas } = stage;
      if (stage.root.owner && "redraw" in stage.root.owner) {
        // CSS pixels per stage pixel, as the canvas shows now unless the call says.
        const ratio = scale.ratio ?? (parseFloat(canvas.style?.width) / stage.width || 1);
        const pixelRatio = scale.pixelRatio ?? stage.ratio / ratio;
        resize(stage, width, height, ratio * pixelRatio);
        if (canvas.style) Object.assign(canvas.style, { width: `${width * ratio}px`, height: `${height * ratio}px` });
      }
      call(() => setSize({ width, height }));
      k.flushLayout();
      // An SVG drawn for the old ratio is drawn again (its file is loaded already).
      k.hooks.ratio?.();
      // A list that kept its own size may show more or less of itself (a page that grew around a grid):
      // each is as if laid out again, for the rows it makes and where it rests.
      const visit = (node: Node): void => {
        if (metas.get(node)?.content) k.hooks.laidOut?.(node);
        node.children.forEach(visit);
      };
      visit(k.stage.root);
    },
  };
};
