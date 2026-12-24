// Test harness: the adapter on a stage without WebGL. Nodes are @js-stack/renderer's own, laid out
// by its `runLayout`; text is laid out by its `layoutText`, measured at half the font size per
// character, as the kit's other adapters' fallback measure does; the frame clock moves only through
// `advance`.
import { flush, type Element } from "solid-js";
import { Node, layoutText, type NodeOwner } from "@js-stack/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import { kitChildren, viestack, type Stage, type VieStackAdapter, type VieStackOptions } from "../src";
import { overlay } from "../src/overlay";
import { focusScope } from "../src/focus-scope";
import { image } from "../src/image";
import { clipboard } from "../src/clipboard";
import { motion } from "../src/motion";
import { hover } from "../src/hover";
import { rightClick } from "../src/right-click";
import { pasteFiles } from "../src/paste-files";
import { reveal } from "../src/reveal";
import { liveTexture } from "../src/live-texture";
import { desktop } from "../src/desktop";
import { liveViewport } from "../src/live-viewport";

// TV_RENDERER=dom only: dom-stage brings happy-dom, which an app that reuses this harness (LinkFim) does not install.
const DOM = typeof process !== "undefined" && process.env.TV_RENDERER === "dom";
const domStage = DOM ? (await import("./dom-stage")).domStage : undefined;

/** The extensions the conformance suite runs with: every one the kit's specs reach (as adapter-solidtv's suite). */
export const ALL: HostAdapterExtension[] = [overlay, focusScope, image, clipboard, motion, hover, rightClick, pasteFiles, reveal, liveViewport, liveTexture, desktop];

export interface Harness {
  adapter: VieStackAdapter;
  /** The first node the UI rendered. */
  root: Node;
  /** The stage the adapter draws on. */
  stage: Stage & { advance(ms: number): void; draw?(): void; domRoot?: HTMLElement };
  /** The options the adapter reads (it reads `animate` each time it would animate). */
  options: VieStackOptions;
  /** Lets `ms` pass on the frame clock, a frame each 16 ms. */
  advance(ms: number): void;
  /** Runs pending updates, microtasks and layout. */
  settle(): Promise<void>;
  dispose(): void;
}

/** A string's width at half the font size per character, the font's size read from its CSS font. */
const halfEm = (text: string, font: string) => [...text].length * Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 30) * 0.5;

export function headlessStage(): Stage & { advance(ms: number): void; draw?(): void; domRoot?: HTMLElement } {
  const tickers: ((now: number) => boolean)[] = [];
  let now = 0;
  // TV_RENDERER=dom: the nodes are @js-stack/renderer/dom's, drawn into happy-dom after each step.
  const dom = domStage ? domStage(halfEm) : undefined;
  const root = dom ? dom.renderer.root : new Node({ w: 1920, h: 1080 });
  // The renderer's text layout on every text node, as a renderer's root has it: a Text takes the
  // size of its lines and knows where it draws its baseline.
  const owner: NodeOwner = {
    requestFrame() {},
    invalidateDisplay() {},
    attach() {},
    detach() {},
    measureText: (node) =>
      node._text === null
        ? undefined
        : layoutText(
            node._text,
            {
              fontSize: node._fontSize,
              fontFamily: node._fontFamily,
              fontWeight: node._fontWeight,
              lineHeight: node._lineHeight,
              maxLines: node._maxLines,
              maxWidth: node._userW ? node._w : 0,
              align: node._textAlign,
            },
            halfEm,
          ),
  };
  if (!dom) root.owner = owner;
  return {
    root,
    draw: dom?.draw,
    domRoot: dom?.renderer.canvas as HTMLElement | undefined,
    canvas: dom?.renderer.canvas,
    width: 1920,
    height: 1080,
    measureText: (text, style = {}) =>
      layoutText(
        text,
        {
          fontSize: style.fontSize ?? 30,
          fontFamily: style.fontFamily ?? "sans-serif",
          fontWeight: String(style.fontWeight ?? "normal"),
          lineHeight: style.lineHeight ?? 0,
          maxLines: style.maxLines ?? 0,
          maxWidth: style.maxWidth ?? 0,
          align: "left",
        },
        halfEm,
      ),
    addTicker(tick) {
      tickers.push(tick);
      return () => {
        const i = tickers.indexOf(tick);
        if (i >= 0) tickers.splice(i, 1);
      };
    },
    onFrame: () => () => {},
    requestFrame() {},
    advance(ms) {
      for (const end = now + ms; now < end; ) {
        now = Math.min(end, now + 16);
        for (let i = 0; i < tickers.length; i++) if (!tickers[i]!(now)) tickers.splice(i--, 1);
        flush();
        dom?.draw();
      }
    },
  };
}

/** Renders `ui` with the adapter on a headless stage, with every extension in {@link ALL} unless `options.extensions` names others. */
export async function mount(ui: () => Element, options: VieStackOptions = {}): Promise<Harness> {
  const stage = headlessStage();
  const opts: VieStackOptions = { animate: false, extensions: ALL, ...options };
  const adapter = viestack(stage, opts);
  const dispose = adapter.render(ui);
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      flush();
      await Promise.resolve();
      flush();
      adapter.flushLayout();
      stage.draw?.();
    }
  };
  await settle();
  const root = kitChildren(adapter.app)[0];
  if (!root) throw new Error("mount: the UI rendered no node");
  return { adapter, root, stage, options: opts, advance: stage.advance, settle, dispose };
}
