import { vi } from "vitest";
import { flush } from "solid-js";
import type { Node } from "@js-stack/renderer";
import { numberToColor } from "@tv-ui/core";
import type { HostKeyEvent } from "@tv-ui/base";
import { runConformance, type ProbeNode, type ProbeStyleKey } from "../../../test/conformance";
import { kitChildren, metaOf } from "../src";
import { internalOf } from "../src/kit";

/** The adapter's own fields of a kit node that draws an outer ring. */
type KitNode = Node & { outer: { width: number; offset?: number } | null; ring: Node | null };
import { mount } from "./harness";

// The renderer draws no rotation: see the docs' gaps.
const SKIP = ["rotation is drawn"];

const color = (value: unknown) => numberToColor(value as number);

const read: Record<ProbeStyleKey, (n: Node) => unknown> = {
  x: (n) => n._x,
  y: (n) => n._y,
  width: (n) => n._w,
  height: (n) => n._h,
  gap: (n) => (metaOf(n)?.content ?? n)._gap,
  color: (n) => color(n._color),
  radius: (n) => n._radius,
  alpha: (n) => n._alpha,
  scale: (n) => n._scale,
  border: (n) => {
    // An outer ring is drawn by a ring node outside the box (see KitNode.setBorder).
    const outer = (n as KitNode).outer;
    if (outer) return outer.width ? { width: outer.width, color: color((n as KitNode).ring!._borderColor), offset: outer.offset } : undefined;
    return n._borderWidth ? { width: n._borderWidth, color: color(n._borderColor) } : undefined;
  },
  rotation: () => undefined,
  clip: (n) => !!n._clip,
};

const probeNode = (node: Node): ProbeNode & { node: Node } => {
  const meta = () => metaOf(node)!;
  return {
    node,
    children: () => kitChildren(node).filter((c) => metaOf(c)).map(probeNode),
    text: () => node.text ?? "",
    style: (key) => read[key](node),
    label: () => meta().props.label,
    has: (state) => {
      const m = meta();
      if (state === "$focus") return m.focused();
      if (state === "$hover") return m.hovered();
      if (state === "$pressed") return !!m.props.states?.$pressed;
      return !!m.props.disabled || !!m.props.states?.$disabled;
    },
    image: () => {
      const m = meta();
      if (m.kind !== "image") return null;
      return { src: m.props.src, fit: m.props.fit ?? "fill", tint: (m.props.color ?? "#ffffffff").toLowerCase(), svg: !!m.props.svg };
    },
    // What the renderer fills the node with: its own color, which the adapter keeps 0 on a box with an image.
    fill: () => color(node._color).toLowerCase(),
    // The family and the canvas weight the renderer is given ("normal": regular).
    face: () => node._fontFamily + (node._fontWeight === "normal" ? "" : node._fontWeight),
    // The renderer's own gradient on the node's quad: its start (`color`) and end colors and its way.
    gradient: () =>
      node._gradient ? { from: color(node._color).toLowerCase(), to: color(node._colorEnd).toLowerCase(), direction: node._gradient === 2 ? "horizontal" : "vertical" } : null,
  };
};

const nodeOf = (p: unknown) => (p as { node: Node }).node;

const KEYS = { enter: "Enter", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" } as const;
const event = (key: string): HostKeyEvent => ({ key, shift: false, ctrl: false, alt: false, meta: false, repeat: false });

runConformance(
  "viestack",
  {
    async mount(ui) {
      let clip = "";
      vi.stubGlobal("navigator", { clipboard: { writeText: async (t: string) => void (clip = t), readText: async () => clip } });
      const { adapter, root, stage, options, advance, settle, dispose } = await mount(ui);
      const at = (p: unknown, x: number, y: number) => {
        const b = adapter.bounds!(nodeOf(p));
        return [b.x + x, b.y + y] as const;
      };
      let pressedAt: unknown;
      const step = async (fn: () => unknown) => {
        fn();
        flush();
      };
      return {
        root: probeNode(root),
        focused: () => {
          const active = adapter.activeNode!() as Node | null;
          return active ? metaOf(active)?.props.label : undefined;
        },
        key: (key) => step(() => adapter.handleKey(event(KEYS[key]))),
        keyDown: (name) => step(() => adapter.handleKey(event(name))),
        click: (node, x, y) =>
          step(() => {
            adapter.pointer.down(...at(node, x, y));
            adapter.pointer.up(...at(node, x, y));
          }),
        focus: (node) => step(() => adapter.focus(nodeOf(node))),
        press: (node, x, y, type) => {
          pressedAt = node;
          return step(() => adapter.pointer.down(...at(node, x, y), { pointerType: type ?? "mouse" }));
        },
        drag: (x, y) => step(() => adapter.pointer.move(...at(pressedAt, x, y))),
        release: (x, y) => step(() => adapter.pointer.up(...at(pressedAt, x, y))),
        contextMenu: async (node, x, y) => {
          const taken = adapter.pointer.contextMenu(...at(node, x, y));
          flush();
          return taken;
        },
        hover: (node, x = 0, y = 0) => step(() => (node ? adapter.pointer.hover(...at(node, x, y)) : adapter.pointer.hover(null))),
        pressOutside: () =>
          step(() => {
            adapter.pointer.down(-100, -100);
            adapter.pointer.up(-100, -100);
          }),
        // An Image hears its probe's `onLoad`; a plain box with a `src` (a card's artwork), the
        // renderer's own `onLoad` / `onError` on its node, as the renderer calls them once the image is drawn.
        loadImage: (node, width, height) =>
          step(() => {
            const n = nodeOf(node);
            if (metaOf(n)!.kind === "image") metaOf(n)!.props.onLoad?.({ width, height });
            else n.onLoad?.(n, { width, height });
          }),
        failImage: (node) =>
          step(() => {
            const n = nodeOf(node);
            if (metaOf(n)!.kind === "image") metaOf(n)!.props.onError?.(new Error("failed"));
            else n.onError?.(n, new Error("failed"));
          }),
        overlays: () => adapter.overlays().map(probeNode),
        bounds: (node) => adapter.bounds!(nodeOf(node)),
        // The renderer's own layout of the line: the baseline it rasters the line at, and the font's caps.
        capBand: (node) => {
          const n = nodeOf(node);
          const t = n.textLayout!;
          const bottom = adapter.bounds!(n).y + t.lines[0]!.y + t.baseline;
          return { top: bottom - t.capHeight, bottom };
        },
        settle,
        wait: async (ms) => {
          advance(ms);
          await new Promise((resolve) => setTimeout(resolve, ms));
          flush();
        },
        // The headless stage animates nothing: turn animations on (they run on a stage with a canvas)
        // and count the ones running, the renderer's tweens and the adapter's own.
        countAnimations: () => {
          options.animate = true;
          Object.assign(stage, { canvas: undefined });
          return () => internalOf(adapter).animations();
        },
        dispose: () => {
          dispose();
          vi.unstubAllGlobals();
        },
      };
    },
  },
  { skip: SKIP },
);
