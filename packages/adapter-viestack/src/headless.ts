// The adapter on a stage that draws nothing, for tests: the renderer's own nodes and layout, no canvas, no
// browser. `mountHeadless(ui, { width, height, extensions })` mounts an app or a page of it and gives what
// `testFocus` of `@tv-ui/base/focus-test` walks. For development only: `@tv-ui/adapter-viestack/headless`.
import { flush, type Element } from "solid-js";
import { DIRTY_CHILD, DIRTY_LAYOUT, Node, layoutText, type NodeOwner } from "@js-stack/renderer";
import { keyHoldEvent, type HostAdapterExtension, type HostNode } from "@tv-ui/base";
import { globalScope, numberToColor } from "@tv-ui/core";
import type { FocusNode, FocusStage } from "@tv-ui/base/focus-test";
import { viestack, type Stage, type VieStackAdapter, type VieStackOptions } from "./adapter";
import { internalOf, isDisabled, metas, type KitNode } from "./kit";
import { focusScope } from "./focus-scope";
import { overlay } from "./overlay";

/** The time of the keys, one for every stage of a run: a key on a new stage is no repeat of the last one's. */
let clock = 0;
/** What passes after each key under a fake clock, in ms: a layer comes in, a focus that was lost is given on. */
const MOMENT = 400;

/** A string's width at half the font size per character. */
export const halfEm = (text: string, font: string) => Array.from(text).length * Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 30) * 0.5;

/** A stage without a screen, whose frames move only through `advance`. */
export type HeadlessStage = Stage & { advance(ms: number): void };

/** The renderer's nodes and layout with no canvas: text is as wide as `measure` says. */
export function headlessStage(options: { width?: number; height?: number; measure?: (text: string, font: string) => number; root?: Node } = {}): HeadlessStage {
  const { width = 1920, height = 1080, measure = halfEm } = options;
  const tickers: ((now: number) => boolean)[] = [];
  let now = 0;
  const root = options.root ?? new Node({ w: width, h: height });
  // The renderer's text layout on every text node, as its root has it.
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
            { fontSize: node._fontSize, fontFamily: node._fontFamily, fontWeight: node._fontWeight, lineHeight: node._lineHeight, maxLines: node._maxLines, maxWidth: node._userW ? node._w : 0, align: node._textAlign },
            measure,
          ),
  };
  if (!options.root) root.owner = owner;
  return {
    root,
    width,
    height,
    measureText: (text, style = {}) =>
      layoutText(
        text,
        { fontSize: style.fontSize ?? 30, fontFamily: style.fontFamily ?? "sans-serif", fontWeight: String(style.fontWeight ?? "normal"), lineHeight: style.lineHeight ?? 0, maxLines: style.maxLines ?? 0, maxWidth: style.maxWidth ?? 0, align: "left" },
        measure,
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
      }
    },
  };
}

/** Forgets the ways to what was laid out, as the renderer's frame does: the next layout then visits what changed alone. Whether some is left. */
const drawn = (node: Node): boolean => {
  if (!(node.flags & DIRTY_CHILD)) return !!(node.flags & DIRTY_LAYOUT);
  let left = false;
  for (const child of node.children) if (drawn(child)) left = true;
  if (!left) node.flags &= ~DIRTY_CHILD;
  return left || !!(node.flags & DIRTY_LAYOUT);
};

export interface HeadlessOptions extends VieStackOptions {
  /** The stage's size. Default 1920x1080. */
  width?: number;
  height?: number;
  /**
   * Lets `ms` pass. Default a timer, which waits as little as it can. Give what moves your test runner's fake clock on
   * (`(ms) => vi.advanceTimersByTimeAsync(ms)`): each key then has `MOMENT` ms to do all it does, at no cost.
   */
  wait?: (ms: number) => Promise<unknown>;
}

/** A mounted app: a `FocusStage`, with the adapter and the stage. */
export interface Headless extends FocusStage {
  adapter: VieStackAdapter;
  stage: HeadlessStage;
}

function read(adapter: VieStackAdapter, node: Node): FocusNode {
  const m = metas.get(node);
  const n = node as KitNode;
  const p = m?.props ?? {};
  const kind = m?.kind === "focusable" || m?.kind === "list" || m?.kind === "scope" || m?.kind === "overlay" ? m.kind : "other";
  const ring = n.ring && !n.ring.hidden ? n.ring : null;
  const at = ring && adapter.bounds!(node as HostNode);
  const border = p.style?.$focus?.border as { width?: number; offset?: number } | undefined;
  return {
    kind,
    label: typeof p.label === "string" ? p.label : "",
    // A row not made yet stands in with no size and no opacity: it takes the focus.
    hidden: node._hidden || (node._alpha === 0 && !!(node._w || node._h)),
    stop: kind === "focusable" && !isDisabled(m!) && !p.skipFocus,
    look: !!(p.style?.$focus || p.forwardStates || p.onFocusChange || border),
    holds: (kind === "scope" && !!p.trap) || (kind === "overlay" && !!p.holdScroll),
    leaving: kind === "overlay" && !!p.inert,
    vertical: m?.content ? m.vertical : undefined,
    chosen: (m?.content && !m.virtual && p.enter !== "place" && typeof p.selected === "number" && (m.content.children[p.selected] as HostNode | undefined)) || undefined,
    first: m?.virtual?.start(),
    placed: (p.fixedFocus !== undefined && p.fixedFocus !== false) || p.scrollMargin !== undefined || p.scroll === "center" || p.scroll === "always",
    clips: !!node._clip,
    opaque: node._alpha === 1 && node._text === null && (!!p.src || /ff$/i.test(numberToColor(node._color))),
    ring: ring && at ? { x: at.x + ring.x, y: at.y + ring.y, width: ring._w, height: ring._h } : null,
    drawn: `${node._text ?? ""}${p.label ?? ""}${p.src ?? ""}`,
  };
}
/** Mounts `ui` on a stage that draws nothing. Give the app's extensions (`vieStackDefaults()` of `@tv-ui/app/viestack`, and what it adds). */
export async function mountHeadless(ui: () => Element, options: HeadlessOptions = {}): Promise<Headless> {
  const { width = 1920, height = 1080, wait, ...rest } = options;
  const needed: HostAdapterExtension[] = [overlay, focusScope];
  // The window and the document the kit hears the keys on, where there are none.
  const page = globalScope as { document?: unknown; window?: unknown; requestAnimationFrame?: unknown; cancelAnimationFrame?: unknown };
  const own = typeof document === "undefined";
  if (own) {
    const win = (page.window as EventTarget | undefined) ?? new EventTarget();
    page.document = Object.assign(new EventTarget(), { defaultView: win });
    page.requestAnimationFrame ??= (run: (now: number) => void) => setTimeout(() => run(performance.now()), 16);
    page.cancelAnimationFrame ??= clearTimeout;
  }
  const target = document.defaultView as unknown as EventTarget | null;
  const stage = headlessStage({ width, height });
  const adapter = viestack(stage, { animate: false, ...rest, extensions: rest.extensions ?? needed });
  const close = adapter.render(ui);
  const k = internalOf(adapter);
  const update = async () => {
    for (let i = 0; i < 4; i++) {
      flush();
      await Promise.resolve();
      flush();
      adapter.flushLayout();
      drawn(stage.root);
    }
  };
  const settle = async (ms = 0) => {
    await update();
    await (wait ? wait(ms + MOMENT) : new Promise((done) => setTimeout(done, ms)));
    await update();
    // Twice: what a layout just read sets off (a sheet that slides in once its size is known) starts a frame later.
    for (let i = 0; i < 2; i++) {
      stage.advance(600);
      await update();
    }
  };
  // A key gets to the arrows' walk only when what has the focus leaves it.
  let left = false;
  const walk = k.hooks.key;
  if (walk) k.hooks.key = (event, node) => ((left = true), walk(event, node));
  await settle();
  return {
    adapter,
    stage,
    host: adapter,
    width,
    height,
    app: () => k.app as HostNode,
    overlays: () => k.overlayRoot.children as readonly HostNode[],
    read: (node) => read(adapter, node as Node),
    async press(key, held = false) {
      const event = Object.assign(new Event("keydown", { cancelable: true }), { key, repeat: held });
      // Its place in time, as `keyHeld` reads a real key's.
      keyHoldEvent({ type: "keydown", key, repeat: held }, (clock += held ? 50 : 1000));
      left = false;
      target?.dispatchEvent(event);
      if (!event.defaultPrevented) adapter.handleKey(event as unknown as KeyboardEvent);
      if (!held) keyHoldEvent({ type: "keyup", key }, (clock += 10));
      await settle();
      return !left && !event.defaultPrevented;
    },
    settle,
    dispose() {
      close();
      if (own) delete page.document;
    },
  };
}
