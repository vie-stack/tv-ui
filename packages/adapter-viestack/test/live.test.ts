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
import { textSkeleton } from "../src/text-skeleton";
import { numberToColor, type Color } from "@tv-ui/core";

// The renderer looks once, as it loads, whether there are animation frames: the suite stubs its own later.
vi.hoisted(() => void (globalThis.requestAnimationFrame ??= (cb) => setTimeout(() => cb(performance.now()), 4) as unknown as number));

runLive("viestack", {
  text: true,
  alpha(near, width) {
    type Drawn = { parent: Drawn | null; children: Drawn[]; width: number; _alpha: number };
    let root = near as unknown as Drawn;
    while (root.parent) root = root.parent;
    let alpha: number | undefined;
    const visit = (node: Drawn) => {
      if (node !== root && node.width === width) alpha = (alpha ?? 1) * node._alpha;
      node.children?.forEach(visit);
    };
    visit(root);
    return alpha;
  },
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
  // Text waits for its turn: with the clock five seconds further at each look, a frame has time for one line.
  mountSlowText(ui, gl, theme, options) {
    let now = 1000;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => (now += 5000));
    const renderer = createRenderer({ canvas: gl.canvas, imageWorker: false });
    // The first frame draws all of its text.
    renderer.flush();
    const app = render(ui, renderer, { extensions: [motion, focusScope, overlay, textSkeleton(theme, options)] });
    return {
      dispose() {
        clock.mockRestore();
        app.dispose();
        renderer.destroy();
      },
      ready: () => clock.mockRestore(),
      bars() {
        // A quad is 4 vertices of 14 numbers: its corners first, then what it samples (nothing: a bar), its colors at 12.
        const f = gl.store;
        const bytes = new Uint8Array(f.buffer);
        const color = (at: number) => numberToColor(((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0);
        const out = [];
        for (let o = 0; o + 56 <= f.length; o += 56) {
          const [x, y, right, bottom] = [f[o]!, f[o + 1]!, f[o + 42]!, f[o + 43]!];
          if (right <= x || bottom <= y || f[o + 48] || !f[o + 8]) continue;
          out.push({ x, y, width: right - x, height: bottom - y, colors: [color(4 * (o + 12)), color(4 * (o + 14 + 12))] as [Color, Color] });
        }
        return out.sort((a, b) => a.y - b.y);
      },
    };
  },
});
