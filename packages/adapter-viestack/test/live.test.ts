import { vi } from "vitest";
import { createRenderer } from "@js-stack/renderer";
import { runLive } from "../../../test/live";
import { render } from "../src";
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

// The renderer looks once, as it loads, whether there are animation frames: the suite stubs its own later.
vi.hoisted(() => void (globalThis.requestAnimationFrame ??= (cb) => setTimeout(() => cb(performance.now()), 4) as unknown as number));

runLive("viestack", {
  text: true,
  mount(ui, canvas, { motion: withMotion = true } = {}) {
    const renderer = createRenderer({ canvas, imageWorker: false });
    const app = render(ui, renderer, { extensions: [liveTexture, backdrop, liveViewport, ...(withMotion ? [motion] : []), reveal, overlay, focusScope, fixedFocus, scrollMargin, springScroll()] });
    return {
      dispose() {
        app.dispose();
        renderer.destroy();
      },
    };
  },
});
