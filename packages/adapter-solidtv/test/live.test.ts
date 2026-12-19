import { Config } from "@solidtv/solid";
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

runLive("solidtv", {
  // The font is an MSDF atlas this test has none of.
  text: false,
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
});
