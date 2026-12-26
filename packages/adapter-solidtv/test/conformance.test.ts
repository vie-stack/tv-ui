import { vi } from "vitest";
import { flush } from "solid-js";
import { Config, activeElement, ElementNode } from "@solidtv/solid";
import { extendAdapter } from "@tv-ui/base";
import { numberToColor, type Color } from "@tv-ui/core";
import { runConformance, type ProbeNode, type ProbeStyleKey } from "../../../test/conformance";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { overlay } from "../src/overlay";
import { focusScope } from "../src/focus-scope";
import { rightClick } from "../src/right-click";
import { hover } from "../src/hover";
import { clipboard } from "../src/clipboard";
import { image } from "../src/image";
import { motion } from "../src/motion";
import { reveal } from "../src/reveal";
import { liveTexture } from "../src/live-texture";
import { desktop } from "../src/desktop";
import { liveViewport } from "../src/live-viewport";
import { solidTVRendererOptions } from "@tv-ui/app/solidtv";
import { stage } from "@tv-ui/app";
import appFont from "../../app/fonts/Geist-Regular.json";

// Every extension: the suite covers the whole contract.
const adapter = extendAdapter(solidtv, overlay, focusScope, rightClick, hover, clipboard, image, motion, reveal, liveViewport, liveTexture, desktop);
const OVERLAY_Z = 100000;

const FIELD: Record<ProbeStyleKey, string> = {
  x: "x",
  y: "y",
  width: "width",
  height: "height",
  gap: "gap",
  color: "color",
  radius: "borderRadius",
  alpha: "alpha",
  scale: "scale",
  border: "border",
  rotation: "rotation",
  clip: "clipping",
};

const color = (value: unknown) => (typeof value === "number" || typeof value === "string" ? numberToColor(value as number | Color) : value);

const probeNode = (el: ElementNode): ProbeNode & { el: ElementNode } => ({
  el,
  children: () => el.children.filter((c): c is ElementNode => c instanceof ElementNode).map(probeNode),
  text: () => el.text ?? el.children.map((c) => (c as { text?: string }).text ?? "").join(""),
  style: (key) => {
    const value = (el as unknown as Record<string, unknown>)[FIELD[key]];
    if (key === "color") return color(value);
    if (key === "border" && value && typeof value === "object") {
      // The adapter hands the renderer `align` (0 inside, 1 outside) and `gap`: read back as the kit's `offset`.
      const b = value as { width: number; color: unknown; align?: number; gap?: number };
      return b.align === 1 ? { width: b.width, color: color(b.color), offset: b.gap ?? 0 } : { width: b.width, color: color(b.color) };
    }
    return value;
  },
  label: () => el.announce as string | undefined,
  has: (state) => el.states.has(state),
  image: () => {
    if (!("src" in el) || el.src === undefined) return null;
    const mode = (el.textureOptions as { resizeMode?: { type: "contain" | "cover" } } | undefined)?.resizeMode?.type;
    return { src: (el.src as string | null) ?? undefined, fit: mode ?? "fill", tint: color(el.color) as string, svg: el.imageType === "svg" };
  },
  // The renderer draws a node with a texture only once it is uploaded, multiplied by its color (a
  // tint), and paints its \`placeholderColor\` until then when it has one; a plain node is its color.
  fill: () => (String(color((el.src ? el.placeholderColor : el.color) ?? 0)) as string).toLowerCase(),
  // The family the renderer is given: @solidtv/renderer knows a face by its name alone.
  face: () => String(el.fontFamily),
  // A gradient is the renderer's corner colors: the top and bottom ones, or the left and right ones.
  gradient: () => {
    const n = el as unknown as Record<string, unknown>;
    const vertical = n.colorBottom !== undefined;
    if (!vertical && n.colorRight === undefined) return null;
    const lower = (v: unknown) => String(color(v ?? 0)).toLowerCase();
    return vertical
      ? { from: lower(n.colorTop), to: lower(n.colorBottom), direction: "vertical" }
      : { from: lower(n.colorLeft), to: lower(n.colorRight), direction: "horizontal" };
  },
});

/** @solidtv/solid's own layout of `node`, its children first, so a line has its children's sizes. */
const arrange = (node: ElementNode): void => {
  for (const c of node.children) if (c instanceof ElementNode) arrange(c);
  if (node.display !== "flex") return;
  // As the renderer's first draw of a node: a row with no height of its own takes its tallest child's.
  if (!node.height) (node as unknown as { _calcHeight?: boolean })._calcHeight = true;
  node.updateLayout();
};

// The renderer's texture events, as a node with `onEvent` hears them once its image settles.
const emit = (node: unknown, name: "loaded" | "failed", payload: object) => {
  const el = (node as { el: ElementNode }).el;
  const handler = (el.onEvent as Record<string, Function> | undefined)?.[name];
  handler?.call(el, el, payload);
  flush();
};

const CODES: Record<string, number> = { Enter: 13, Escape: 27, Backspace: 8, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
const KEYS = { enter: ["Enter", 13], left: ["ArrowLeft", 37], up: ["ArrowUp", 38], right: ["ArrowRight", 39], down: ["ArrowDown", 40] } as const;

runConformance("solidtv", {
  async mount(ui) {
    // The async Clipboard API, as a browser on a secure page has it.
    let clip = "";
    vi.stubGlobal("navigator", { clipboard: { writeText: async (t: string) => void (clip = t), readText: async () => clip } });
    // Animation frames, as a browser has them: every 16 ms of the harness's fake timers, with that time.
    let frameTime = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
    vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
    const pointer = mountWithPointer(ui, {}, adapter);
    // Every transition @solidtv/solid starts, as the harness's renderer nodes have no animateProp.
    const animate = vi.spyOn(ElementNode.prototype, "animate");
    const animations = Config.animationsEnabled;
    const abs = (node: unknown, x: number, y: number) => {
      const el = (node as ReturnType<typeof probeNode>).el;
      return [(el.lng.absX ?? 0) + x, (el.lng.absY ?? 0) + y] as const;
    };
    let pressed: { el: ElementNode; type: string } | undefined;
    return {
      root: probeNode(pointer.root),
      focused: () => activeElement()?.announce as string | undefined,
      key: (key) => {
        const [name, code] = KEYS[key];
        return pointer.key(name, code);
      },
      keyDown: (name) => pointer.key(name, CODES[name] ?? name.toUpperCase().charCodeAt(0)),
      click: async (node, x, y) => {
        const el = (node as ReturnType<typeof probeNode>).el;
        const at = [(el.lng.absX ?? 0) + x, (el.lng.absY ?? 0) + y] as const;
        await pointer.move(...at);
        await pointer.click(...at);
      },
      focus: (node) => pointer.focus((node as ReturnType<typeof probeNode>).el),
      press: async (node, x, y, type = "mouse") => {
        const el = (node as ReturnType<typeof probeNode>).el;
        pressed = { el, type };
        const [px, py] = [(el.lng.absX ?? 0) + x, (el.lng.absY ?? 0) + y];
        if (type === "touch") pointer.touchStart(px, py);
        else pointer.mouseDown(px, py);
      },
      drag: async (x, y) => {
        if (!pressed) return;
        const [px, py] = [(pressed.el.lng.absX ?? 0) + x, (pressed.el.lng.absY ?? 0) + y];
        if (pressed.type === "touch") pointer.touchMove(px, py);
        else pointer.mouseMove(px, py);
      },
      release: async (x, y) => {
        if (!pressed) return;
        const [px, py] = [(pressed.el.lng.absX ?? 0) + x, (pressed.el.lng.absY ?? 0) + y];
        if (pressed.type === "touch") pointer.touchEnd(px, py);
        else await pointer.mouseUp(px, py);
      },
      contextMenu: async (node, x, y) => pointer.contextMenu(...abs(node, x, y)).defaultPrevented,
      hover: async (node, x = 0, y = 0) => {
        if (!node) return pointer.mouseOut();
        pointer.mouseMove(...abs(node, x, y));
      },
      loadImage: async (node, width, height) => emit(node, "loaded", { type: "texture", dimensions: { w: width, h: height } }),
      failImage: async (node) => emit(node, "failed", { type: "texture", error: new Error("failed") }),
      pressOutside: async () => {
        pointer.mouseDown(1919, 1079);
        await pointer.mouseUp(1919, 1079);
      },
      bounds: (node) => {
        // Each node's place in its parent, as @solidtv/solid's own layout and a list's scroll set it.
        const el = (node as ReturnType<typeof probeNode>).el;
        // An overlay comes after the harness's own layout: lay it out as the renderer's frame would, children first.
        let top: ElementNode = el;
        while (top.parent && top.parent !== pointer.root) top = top.parent as ElementNode;
        if ((top.zIndex ?? 0) >= OVERLAY_Z) arrange(top);
        let x = 0;
        let y = 0;
        for (let n: ElementNode | undefined = el; n && n !== pointer.root; n = n.parent as ElementNode | undefined) {
          x += n.x ?? 0;
          y += n.y ?? 0;
        }
        return { x, y, width: el.width ?? 0, height: el.height ?? 0 };
      },
      capBand: (node) => {
        // @solidtv/renderer's baseline (its text layout's `baselineMode`) for the renderer options
        // startSolidTV gives it, with the metrics of the font it loads.
        const el = (node as ReturnType<typeof probeNode>).el;
        const m = appFont.lightningMetrics;
        const size = Number(el.fontSize ?? 30);
        const cap = (m.capHeight / m.unitsPerEm) * size;
        const x = (m.xHeight / m.unitsPerEm) * size;
        const line = el.lineHeight !== undefined ? Number(el.lineHeight) : ((m.ascender - m.descender + m.lineGap) / m.unitsPerEm) * size;
        const mode = solidTVRendererOptions(stage).textBaselineMode as string;
        const baseline = mode === "cap" ? (line + cap) / 2 : mode === "x" ? (line + x) / 2 : (line + (cap + x) / 2) / 2;
        // The harness's tree has no renderer to measure the text: measure it and lay its row out, as
        // @solidtv/solid does once the renderer has.
        (el.parent as ElementNode).updateLayout();
        let top = 0;
        for (let n: ElementNode | undefined = el; n && n !== pointer.root; n = n.parent as ElementNode | undefined) top += n.y ?? 0;
        return { top: top + baseline - cap, bottom: top + baseline };
      },
      overlays: () => pointer.root.children.filter((c): c is ElementNode => c instanceof ElementNode && (c.zIndex ?? 0) >= OVERLAY_Z).map(probeNode),
      settle: async () => {
        await pointer.wait(0);
        flush();
      },
      wait: pointer.wait,
      countAnimations: () => {
        Config.animationsEnabled = true;
        const from = animate.mock.calls.length;
        return () => animate.mock.calls.length - from;
      },
      dispose: () => {
        animate.mockRestore();
        pointer.cleanup();
        Config.animationsEnabled = animations;
      },
    };
  },
});
