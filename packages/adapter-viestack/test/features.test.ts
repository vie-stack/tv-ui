// The shared feature suite (test/features.tsx) on this adapter: every extension, driven as a browser
// drives it: pointer and wheel events on the canvas, keys on the document (through `render`'s own
// listener), on a stage without WebGL whose frames step every 16 ms of the fake clock.
import { vi } from "vitest";
import { flush } from "solid-js";
import { Node } from "@js-stack/renderer";
import { useHost, type HostAdapter } from "@tv-ui/base";
import { numberToColor } from "@tv-ui/core";
import { runFeatures, type FeatureName, type FeatureProbe } from "../../../test/features";
import { metaOf, render, type Stage } from "../src";
import { internalOf, type KitNode } from "../src/kit";
import { overlay } from "../src/overlay";
import { focusScope } from "../src/focus-scope";
import { image } from "../src/image";
import { clipboard } from "../src/clipboard";
import { motion } from "../src/motion";
import { hover } from "../src/hover";
import { hoverFocus } from "../src/hover-focus";
import { rightClick } from "../src/right-click";
import { links } from "../src/links";
import { pasteFiles } from "../src/paste-files";
import { scroll } from "../src/scroll";
import { reveal } from "../src/reveal";
import { dragScroll } from "../src/drag-scroll";
import { touch } from "../src/touch";
import { nearestVisible } from "../src/focus-entry";
import { createFocusVisible, focusVisible } from "../src/focus-visible";
import { fixedFocus } from "../src/fixed-focus";
import { scrollPastEnd } from "../src/scroll-past-end";
import { scrollMargin } from "../src/scroll-margin";
import { lineBreaks } from "../src/line-breaks";
import { truncate } from "../src/truncate";
import { springScroll } from "../src/spring-scroll";
import { overscroll } from "../src/overscroll";
import { pullToRefresh } from "../src/pull-to-refresh";
import { desktop } from "../src/desktop";
import { pointerTarget } from "../src/pointer-target";
import { gestures } from "../src/gestures";
import { pagePlace } from "../src/page-place";
import { liveViewport } from "../src/live-viewport";
import { headlessStage } from "./harness";
import { DOM, domWindow } from "./dom-stage";

// Events on the canvas: under TV_RENDERER=dom it is the DOM renderer's root, a happy-dom element, which takes its own events.
const CanvasEvent: typeof Event = DOM ? (domWindow().Event as unknown as typeof Event) : Event;

const extensions = { overlay, focusScope, image, clipboard, motion, hover, hoverFocus, rightClick, links, pasteFiles, scroll, reveal, dragScroll, touch, nearestVisible, focusVisible, focusVisiblePointer: createFocusVisible({ pointer: true }), fixedFocus, scrollPastEnd, scrollMargin, truncate, lineBreaks, liveViewport, desktop, pointerTarget, gestures, pagePlace, springScroll: springScroll({ settle: 700 }), overscroll: overscroll(), overscrollTouch: overscroll({ input: "touch" }), pullToRefresh: pullToRefresh(), pullToRefreshTouch: pullToRefresh({ input: "touch" }) };

/** A wheel event as a browser makes it: its fields are getters on the prototype, not own fields. */
class FakeWheel extends CanvasEvent {
  #d: [number, number, number, number];
  #m: { ctrl?: boolean; alt?: boolean; meta?: boolean; shift?: boolean; legacy?: number };
  constructor(x: number, y: number, dx: number, dy: number, mods: { ctrl?: boolean; alt?: boolean; meta?: boolean; shift?: boolean; legacy?: number } = {}) {
    super("wheel", { cancelable: true });
    this.#d = [x, y, dx, dy];
    this.#m = mods;
  }
  get clientX() {
    return this.#d[0];
  }
  get clientY() {
    return this.#d[1];
  }
  get deltaX() {
    return this.#d[2];
  }
  get deltaY() {
    return this.#d[3];
  }
  get deltaMode() {
    return 0;
  }
  get wheelDeltaX() {
    return this.#m.legacy && Math.trunc(-this.#d[2] * this.#m.legacy);
  }
  get wheelDeltaY() {
    return this.#m.legacy && Math.trunc(-this.#d[3] * this.#m.legacy);
  }
  get ctrlKey() {
    return !!this.#m.ctrl;
  }
  get altKey() {
    return !!this.#m.alt;
  }
  get metaKey() {
    return !!this.#m.meta;
  }
  get shiftKey() {
    return !!this.#m.shift;
  }
}

function labels(node: Node, out: string[] = []): string[] {
  const m = metaOf(node);
  if (m?.kind === "focusable" && typeof m.props.label === "string") out.push(m.props.label);
  for (const child of node.children) labels(child, out);
  return out;
}

/** The adapter in a browser with pointer events, or (`mouseOnly`) in one without: Chrome before 55, LG webOS 4. */
const probe = (mouseOnly: boolean): FeatureProbe => ({
  extensions,
  async mount(ui, names: readonly FeatureName[]) {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => {}, readText: async () => "" } });
    // CSS pixels a stage pixel (`cssScale`): points are given in stage pixels, events carry the page's.
    let css = 1;
    // The headless stage, with the canvas, its frames on the fake clock, and its frame listeners (layout).
    const base = headlessStage();
    // The canvas's box follows the stage (`setViewport`), as the page's does.
    const rect = { getBoundingClientRect: () => ({ left: 0, top: 0, width: stage.width * css, height: stage.height * css }), setPointerCapture() {} };
    // Under TV_RENDERER=dom the canvas is the DOM renderer's root; happy-dom lays nothing out, so it tells the stage's own box.
    const canvas = base.domRoot
      ? (Object.assign(base.domRoot, rect) as unknown as EventTarget & typeof rect & { style: Record<string, string> })
      : Object.assign(new EventTarget(), { tagName: "CANVAS", style: { cursor: "", touchAction: "" } as Record<string, string> }, rect);
    const win = new EventTarget();
    vi.stubGlobal("window", win);
    vi.stubGlobal("PointerEvent", mouseOnly ? undefined : CanvasEvent);
    // The page's document, whose window hears a key first (its capturing listeners: the app's own, such as
    // the focus keeper's), as a browser's does.
    const doc = Object.assign(new EventTarget(), { defaultView: win });
    vi.stubGlobal("document", doc);
    /** A real key as a browser sends it: the window first, then, unless that stopped it, the document. */
    const press = (init: Record<string, unknown>): Event => {
      const make = () => Object.defineProperty(Object.assign(new Event("keydown", { cancelable: true }), init), "isTrusted", { value: true });
      const first = make();
      win.dispatchEvent(first);
      if (first.defaultPrevented) return first;
      const e = make();
      doc.dispatchEvent(e);
      return e;
    };
    const tickers: ((now: number) => boolean)[] = [];
    const listeners: (() => void)[] = [];
    let now = 0;
    let late = 0;
    let frame = 16;
    let running = true;
    // The page's clock is the fake one too (what a key's time is read from).
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const loop = () => {
      if (!running) return;
      now += frame + late;
      late = 0;
      for (let i = 0; i < tickers.length; i++) if (!tickers[i]!(now)) tickers.splice(i--, 1);
      listeners.forEach((fn) => fn());
      flush();
      base.draw?.();
      setTimeout(loop, 16);
    };
    setTimeout(loop, 16);
    const stage: Stage = {
      ...base,
      canvas: canvas as unknown as HTMLCanvasElement,
      addTicker(tick) {
        tickers.push(tick);
        return () => {
          const i = tickers.indexOf(tick);
          if (i >= 0) tickers.splice(i, 1);
        };
      },
      onFrame(listener) {
        const fn = () => listener(undefined as never);
        listeners.push(fn);
        return () => void listeners.splice(listeners.indexOf(fn), 1);
      },
    };
    let host!: HostAdapter;
    const options = { animate: false, extensions: names.map((n) => extensions[n]) };
    const adapter = render(
      () => {
        host = useHost();
        host.usePointer({});
        return ui();
      },
      stage,
      options,
    );
    const k = internalOf(adapter);
    const wait = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      flush();
      base.draw?.();
    };
    await wait(0);
    adapter.flushLayout();
    // Stamped with the time it was made (`timeStamp`, on the page's clock: the frames'), as a browser does: `time`, else now.
    // The fingers on the screen, as the browser knows them: a touch that comes down on a bare screen is
    // its sequence's primary pointer (`isPrimary`), whatever the page heard before.
    const down = new Set<number>();
    const pointer = (type: string, x: number, y: number, buttons: number, pointerType = "mouse", pointerId = 1, time?: number) => {
      let isPrimary = true;
      if (pointerType !== "mouse") {
        if (type === "pointerdown") {
          isPrimary = down.size === 0 || (down.size === 1 && down.has(pointerId));
          down.add(pointerId);
        } else isPrimary = false;
        if (type === "pointerup" || type === "pointercancel") down.delete(pointerId);
      }
      const send = (name: string, to: EventTarget, Kind: typeof Event = CanvasEvent) => to.dispatchEvent(
        Object.defineProperty(Object.assign(new Kind(name, { cancelable: true }), { clientX: x * css, clientY: y * css, button: 0, buttons, pointerId, pointerType, isPrimary, shiftKey: false }), "timeStamp", {
          value: time ?? performance.now(),
        }),
      );
      if (!mouseOnly) return send(type, canvas);
      // The mouse's event, which bubbles from the canvas to the window.
      const name = type.replace("pointer", "mouse");
      send(name, canvas);
      return send(name, win, Event);
    };
    return {
      host: () => host,
      focused: () => {
        const f = k.focused();
        return f ? metaOf(f)?.props.label : undefined;
      },
      focusLook: (node) => !!metaOf(node as Node)?.focused() && k.focusLook(),
      // The $hover state as the style sheet takes it: never on the node that shows its focus look.
      hovered: (node) => {
        const m = metaOf(node as Node);
        return !!m?.hovered() && !(m.focused() && k.focusLook());
      },
      active: (node) => !!metaOf(node as Node)?.pressedOn?.(),
      // The app's and the overlays' (a menu draws above the app).
      labels: () => [...labels(adapter.app), ...labels(k.overlayRoot)],
      async key(name, m = {}) {
        const mods = { ctrlKey: !!m.ctrl, metaKey: !!m.meta, altKey: !!m.alt, shiftKey: !!m.shift };
        press({ key: name, ...mods });
        doc.dispatchEvent(Object.defineProperty(Object.assign(new Event("keyup"), { key: name }, mods), "isTrusted", { value: true }));
        await wait(400);
      },
      async hold(name, ms) {
        const down = (repeat: boolean) => press({ key: name, repeat });
        down(false);
        for (let t = 50; t <= ms; t += 50) {
          await wait(50);
          down(true);
        }
        doc.dispatchEvent(Object.defineProperty(Object.assign(new Event("keyup"), { key: name }), "isTrusted", { value: true }));
        await wait(400);
      },
      async repeat(name, ms = 50) {
        press({ key: name, repeat: true });
        await wait(ms);
      },
      radius: (node) => (node as KitNode).radius,
      fill: (node) => numberToColor((node as KitNode)._color).toLowerCase(),
      alpha: (node) => (node as KitNode)._alpha,
      // The renderer's nodes hold the eased values: their bounds are where they draw.
      drawn: (node) => adapter.bounds!(node),
      // The stage's frames run on the fake clock: the renderer's tweens move with it.
      ease: () => void (options.animate = true),
      async longFrame(ms) {
        late = ms - frame;
        await wait(16);
      },
      frameTime(ms) {
        frame = ms;
      },
      ring(node) {
        // The ring is a node of its own, outside the box (KitNode.setBorder).
        const ring = (node as KitNode).ring;
        if (!ring || ring.hidden) return null;
        const b = host.bounds!(node);
        return { x: b.x + ring.x, y: b.y + ring.y, width: ring._w, height: ring._h, radius: ring.radius };
      },
      clips: (node) => !!(node as KitNode)._clip,
      text: (node) => (node as KitNode).text ?? "",
      async focus(node) {
        host.focus(node);
        await wait(0);
      },
      async mouseMove(x, y) {
        pointer("pointermove", x, y, 0);
        await wait(600);
      },
      async mouseDown(x, y, time) {
        pointer("pointerdown", x, y, 1, "mouse", 1, time);
        flush();
      },
      async mouseDrag(x, y, time, ms = 32) {
        pointer("pointermove", x, y, 1, "mouse", 1, time);
        await wait(ms);
      },
      async mouseUp(x, y, time) {
        pointer("pointerup", x, y, 0, "mouse", 1, time);
        await wait(600);
      },
      async click(x, y, options = {}) {
        const button = options.button ?? 0;
        const [toX, toY] = options.to ?? [x, y];
        const event = (type: string, buttons: number, Kind: typeof Event = CanvasEvent) =>
          Object.assign(new Kind(type, { cancelable: true }), {
            clientX: buttons ? x : toX,
            clientY: buttons ? y : toY,
            button,
            buttons,
            pointerId: 1,
            pointerType: "mouse",
            ctrlKey: !!options.ctrl,
            metaKey: !!options.meta,
            shiftKey: !!options.shift,
          });
        const down = event("pointerdown", button === 1 ? 4 : 1);
        if (!mouseOnly) canvas.dispatchEvent(down);
        const mouseDown = event("mousedown", button === 1 ? 4 : 1);
        canvas.dispatchEvent(mouseDown);
        flush();
        if (!mouseOnly) canvas.dispatchEvent(event("pointerup", 0));
        canvas.dispatchEvent(event("mouseup", 0));
        win.dispatchEvent(event("mouseup", 0, Event));
        canvas.dispatchEvent(event(button === 0 ? "click" : "auxclick", 0));
        await wait(600);
        return down.defaultPrevented || mouseDown.defaultPrevented;
      },
      async doubleClick(x, y) {
        for (const clicks of [1, 2]) {
          pointer("pointerdown", x, y, 1);
          canvas.dispatchEvent(Object.assign(new CanvasEvent("mousedown", { cancelable: true }), { clientX: x, clientY: y, button: 0, buttons: 1, detail: clicks }));
          flush();
          pointer("pointerup", x, y, 0);
          canvas.dispatchEvent(Object.assign(new CanvasEvent("mouseup", { cancelable: true }), { clientX: x, clientY: y, button: 0, buttons: 0, detail: clicks }));
          canvas.dispatchEvent(Object.assign(new CanvasEvent("click", { cancelable: true }), { clientX: x, clientY: y, button: 0, buttons: 0, detail: clicks }));
          await wait(80);
        }
        await wait(520);
      },
      async contextMenu(x, y) {
        const e = Object.assign(new CanvasEvent("contextmenu", { cancelable: true }), { clientX: x, clientY: y, button: 2, buttons: 2, pointerType: "mouse" });
        canvas.dispatchEvent(e);
        await wait(0);
        return e.defaultPrevented;
      },
      async wheel(x, y, deltaX, deltaY, options = {}) {
        canvas.dispatchEvent(Object.defineProperty(new FakeWheel(x, y, deltaX, deltaY, options), "timeStamp", { value: performance.now() }));
        await wait(options.ms ?? 600);
      },
      cssScale: (scale) => void (css = scale),
      async touchStart(x, y, finger = 1, time) {
        pointer("pointerdown", x, y, 1, "touch", finger, time);
        flush();
      },
      async touchMove(x, y, ms = 32, finger = 1, time) {
        pointer("pointermove", x, y, 1, "touch", finger, time);
        await wait(ms);
      },
      async touchEnd(x, y, finger = 1, time, ms = 600) {
        pointer("pointerup", x, y, 0, "touch", finger, time);
        await wait(ms);
      },
      async touchCancel(x, y) {
        pointer("pointercancel", x, y, 0, "touch");
        await wait(32);
      },
      async touchLost(finger) {
        down.delete(finger);
        await wait(32);
      },
      cursor: () => canvas.style.cursor ?? "",
      touchAction: () => canvas.style.touchAction ?? "",
      async layout() {
        flush();
        adapter.flushLayout();
        await wait(0);
      },
      wait,
      dispose() {
        running = false;
        adapter.dispose();
        vi.useRealTimers();
        vi.unstubAllGlobals();
      },
    };
  },
});

runFeatures("viestack", probe(false));
// What a mouse does, driven by the mouse's own events.
runFeatures("viestack, without pointer events", probe(true), { only: /^(click|hover|links: a middle click)/ });
