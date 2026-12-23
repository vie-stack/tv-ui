import { flush } from "solid-js";
import type { FontWeight } from "@tv-ui/core";
import { faceFamily, fontFace } from "@tv-ui/base";
import { runConformance } from "../../../test/conformance";
import { mount, type TestNode } from "./index";

const probeNode = (node: TestNode) => ({
  children: () => node.children.map(probeNode),
  text: () => node.text,
  style: (key: string) => node.get(key as never),
  label: () => node.label,
  has: (state: "$focus" | "$pressed" | "$disabled") => node.states.has(state),
  image: () =>
    node.kind === "image"
      ? { src: node.props.src as string | undefined, fit: node.props.fit ?? "fill", tint: (node.props.color ?? "#ffffffff").toLowerCase(), svg: !!node.props.svg }
      : null,
  // A box with a \`src\` is drawn by its image alone: its color is the tint.
  fill: () => (node.props.src ? "#00000000" : String(node.get("color" as never) ?? "#00000000").toLowerCase()),
  gradient: () => {
    const end = node.props.colorEnd as string | undefined;
    if (end === undefined || node.props.src) return null;
    const from = String(node.get("color" as never) ?? "#00000000").toLowerCase();
    return { from, to: end.toLowerCase(), direction: (node.props.gradient as "vertical" | "horizontal" | undefined) ?? "vertical" };
  },
  // The headless adapter draws no glyphs: the face every renderer is asked for.
  face: () => {
    const family = (node.props.fontFamily as string | undefined) ?? "sans-serif";
    return faceFamily(family, fontFace(family, node.props.fontWeight as FontWeight | undefined));
  },
  node,
});

runConformance("test adapter", {
  async mount(ui) {
    const { root, host, dispose } = await mount(ui);
    let pressed: TestNode | undefined;
    let hovered: TestNode | undefined;
    return {
      root: probeNode(root),
      focused: () => host.focused()?.label,
      key: async (key) => void host.key(key),
      keyDown: async (name) => void host.keyDown(name),
      click: async (node, x, y) => void (node as ReturnType<typeof probeNode>).node.click(x, y),
      focus: async (node) => void (node as ReturnType<typeof probeNode>).node.focus(),
      press: async (node, x, y, type) => {
        pressed = (node as ReturnType<typeof probeNode>).node;
        pressed.pointerDown(x, y, { pointerType: type ?? "mouse" });
      },
      drag: async (x, y) => void pressed?.pointerMove(x, y),
      release: async (x, y) => void pressed?.pointerUp(x, y),
      contextMenu: async (node, x, y) => (node as ReturnType<typeof probeNode>).node.contextMenu(x, y),
      hover: async (node, x = 0, y = 0) => {
        if (node) (hovered = (node as ReturnType<typeof probeNode>).node).hover({ x, y });
        else hovered?.hover(null);
      },
      pressOutside: async () => host.pressOutside(),
      loadImage: async (node, width, height) => void (node as ReturnType<typeof probeNode>).node.load(width, height),
      failImage: async (node) => void (node as ReturnType<typeof probeNode>).node.fail(),
      overlays: () => host.overlays.map(probeNode),
      settle: async () => {
        for (let i = 0; i < 3; i++) {
          await Promise.resolve();
          flush();
        }
      },
      // Real time for timers (a long press), and the same time on the frame clock.
      wait: async (ms) => {
        host.advance(ms);
        await new Promise((resolve) => setTimeout(resolve, ms));
      },
      dispose,
    };
  },
});
