import description from "../../app/fonts/Geist-Regular.json";
import { vi } from "vitest";
import { Config, ElementNode, type NodeProps } from "@solidtv/solid";
import { useFocusManager, type KeyEventTarget } from "@solidtv/solid/primitives";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { runLive } from "../../../test/live";
import { createRendererWith } from "../src";
import { liveTexture } from "../src/live-texture";
import { backdrop } from "../src/backdrop";
import { liveViewport } from "../src/live-viewport";
import { motion } from "../src/motion";
import { focusScope } from "../src/focus-scope";
import { fixedFocus } from "../src/fixed-focus";
import { overlay } from "../src/overlay";
import { reveal } from "../src/reveal";
import { scrollMargin } from "../src/scroll-margin";
import { springScroll } from "../src/spring-scroll";
import { textSkeleton } from "../src/text-skeleton";
import { numberToColor, type Color } from "@tv-ui/core";

runLive("solidtv", {
  // The font is an MSDF atlas this test has none of.
  text: false,
  alpha(near, width) {
    type Drawn = { parent?: Drawn; children?: Drawn[]; width?: number; lng?: { alpha?: number } };
    let root = near as unknown as Drawn;
    while (root.parent) root = root.parent;
    let alpha: number | undefined;
    const visit = (node: Drawn) => {
      if (node !== root && node.width === width) alpha = (alpha ?? 1) * (node.lng?.alpha ?? 1);
      node.children?.forEach(visit);
    };
    visit(root);
    return alpha;
  },
  mount(ui, canvas, { motion: withMotion = true } = {}) {
    const options = { canvas, appWidth: 1920, appHeight: 1080, deviceLogicalPixelRatio: 1, devicePhysicalPixelRatio: 1, numImageWorkers: 0 };
    Config.rendererOptions = options;
    const { render, renderer } = createRendererWith([liveTexture, backdrop, liveViewport, ...(withMotion ? [motion] : []), reveal, overlay, focusScope, fixedFocus, scrollMargin, springScroll()], options, { appendChild() {} } as unknown as HTMLElement);
    registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);
    const dispose = render(() => {
      useFocusManager(undefined, document as unknown as KeyEventTarget);
      return ui();
    }) as unknown as { dispose?: () => void } | (() => void);
    return {
      dispose() {
        if (typeof dispose === "function") dispose();
        else dispose?.dispose?.();
        (renderer as unknown as { destroy?(): void }).destroy?.();
      },
    };
  },
  // Text waits for its font: the kit's own atlas description arrives, then its picture (which nothing decodes here).
  mountSlowText(ui, gl, theme, extension) {
    const options = { canvas: gl.canvas, appWidth: 1920, appHeight: 1080, deviceLogicalPixelRatio: 1, devicePhysicalPixelRatio: 1, numImageWorkers: 0 };
    Config.rendererOptions = options;
    const family = Config.fontSettings.fontFamily;
    Config.fontSettings.fontFamily = "Late";
    const { render, renderer } = createRendererWith([motion, focusScope, overlay, textSkeleton(theme, extension)], options, { appendChild() {} } as unknown as HTMLElement);
    registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);
    let root!: ElementNode;
    const dispose = render(() => {
      useFocusManager(undefined, document as unknown as KeyEventTarget);
      return (root = ui() as unknown as ElementNode) as never;
    }) as unknown as { dispose?: () => void } | (() => void);
    const fonts = (renderer as unknown as { fonts: { fetch: unknown; load(o: object): void; get(name: string): { font: unknown; ready: boolean }; changed(font: object): void } }).fonts;
    return {
      dispose() {
        Config.fontSettings.fontFamily = family;
        if (typeof dispose === "function") dispose();
        else dispose?.dispose?.();
        (renderer as unknown as { destroy?(): void }).destroy?.();
      },
      async ready() {
        fonts.fetch = async () => description;
        fonts.load({ fontFamily: "Late", atlasUrl: "atlas.png", atlasDataUrl: "atlas.json" });
        await vi.waitFor(() => {
          if (!fonts.get("Late").font) throw new Error("no description yet");
        });
        const font = fonts.get("Late");
        font.ready = true;
        fonts.changed(font);
      },
      bars() {
        const out: { x: number; y: number; width: number; height: number; colors: [Color, Color] }[] = [];
        const visit = (node: ElementNode, x: number, y: number) => {
          const [left, top] = [x + (node.x ?? 0), y + (node.y ?? 0)];
          const n = node as ElementNode & NodeProps & { colorLeft?: number; colorRight?: number };
          if (n.colorLeft !== undefined && node.height === 20) out.push({ x: left, y: top, width: node.width, height: node.height, colors: [numberToColor(n.colorLeft), numberToColor(n.colorRight!)] });
          for (const child of node.children) if (child instanceof ElementNode) visit(child, left, top);
        };
        visit(root, 0, 0);
        return out.sort((a, b) => a.y - b.y);
      },
    };
  },
});
