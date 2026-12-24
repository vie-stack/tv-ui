// The test switch for @js-stack/renderer/dom: with TV_RENDERER=dom, the conformance and feature suites
// draw through `createDomRenderer` (on happy-dom) instead of the headless stage's plain nodes. The nodes,
// their layout and the text measure stay the renderer's (the measure the headless stage uses, half the
// font size per character), and after every frame `check` reads the DOM back: one element per node in
// the tree, in the parent's element, in the children's order, at the node's place and size, with the
// node's text lines. A spec fails when the DOM does not show the tree it checked.
import { Window } from "happy-dom";
import { createDomRenderer, type DomRenderer } from "@js-stack/renderer/dom";
import { DIRTY_CHILD, type MeasureFn, type Node } from "@js-stack/renderer";

/** Whether the suites run on the DOM renderer. */
export const DOM =
  typeof process !== "undefined" && process.env.TV_RENDERER === "dom";

let win: Window | undefined;
/** The happy-dom window the DOM renderer draws in (one for the run). */
export function domWindow(): Window {
  if (!win) {
    win = new Window({ width: 1920, height: 1080 });
    // A picture loads or fails when a spec says so (the probe's loadImage / failImage), as on the headless
    // stage: happy-dom, which loads no file, would fail every one on its own.
    const srcs = new WeakMap<object, string>();
    Object.defineProperty(win.HTMLImageElement.prototype, "src", {
      configurable: true,
      get(this: object) {
        return srcs.get(this) ?? "";
      },
      set(this: object, value: string) {
        srcs.set(this, String(value));
      },
    });
  }
  return win;
}

export interface DomStage {
  renderer: DomRenderer;
  /** Draws what changed (frames until nothing is dirty) and checks the DOM against the tree. */
  draw(): void;
}

// CSS keeps 6 digits: a value is compared with the node's within a thousandth of a pixel.
const near = (a: number, b: number) => Math.abs(a - b) < 1e-3;
const placeOf = (transform: string) =>
  (/^translate\(([-\d.e]+)px, ?([-\d.e]+)px\)/.exec(transform) ?? [])
    .slice(1)
    .map(Number);

export function domStage(measure: MeasureFn): DomStage {
  const w = domWindow();
  w.document.body.innerHTML = "";
  const renderer = createDomRenderer({
    document: w.document as unknown as Document,
    target: w.document.body as unknown as HTMLElement,
    width: 1920,
    height: 1080,
    measure,
    // The suites step the frames themselves.
    schedule: () => {},
  });
  const problems: string[] = [];
  const check = (node: Node, parentEl: Element | null, path: string) => {
    if (node.flags) return; // written in the next frame
    const el = renderer.elementOf(node);
    if (!el) return void problems.push(`${path}: no element`);
    if (parentEl && el.parentElement !== parentEl)
      problems.push(`${path}: not in its parent's element`);
    if (node !== renderer.root) {
      const [x, y] = placeOf(el.style.transform);
      if (!near(x!, node._x + node._lx) || !near(y!, node._y + node._ly))
        problems.push(
          `${path}: at ${el.style.transform}, the node at ${node._x + node._lx},${node._y + node._ly}`,
        );
      if (
        !near(parseFloat(el.style.width), node._w) ||
        !near(parseFloat(el.style.height), node._h)
      )
        problems.push(
          `${path}: ${el.style.width} x ${el.style.height}, the node ${node._w} x ${node._h}`,
        );
      const lines = node.textLayout?.lines.map((l) => l.text).join("\n") ?? "";
      const shown = Array.from(el.children)
        .filter((c) => c.tagName === "SPAN")
        .map((c) => c.textContent)
        .join("\n");
      if (node._text !== null && shown !== lines)
        problems.push(`${path}: shows "${shown}", the node "${lines}"`);
    }
    let prev: Element | null = null;
    node.children.forEach((c, i) => {
      check(c, el, `${path}/${i}`);
      const ce = renderer.elementOf(c);
      if (ce && prev && !c.flags && prev.compareDocumentPosition(ce) & 2)
        problems.push(`${path}/${i}: drawn before its sibling`);
      if (ce) prev = ce;
    });
  };
  return {
    renderer,
    draw() {
      for (
        let i = 0;
        i < 4 && (i === 0 || renderer.root.flags & DIRTY_CHILD);
        i++
      )
        renderer.flush();
      problems.length = 0;
      check(renderer.root, null, "root");
      if (problems.length)
        throw new Error(
          `The DOM does not show the tree:\n  ${problems.slice(0, 8).join("\n  ")}`,
        );
    },
  };
}
