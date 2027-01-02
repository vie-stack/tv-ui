// The shared feature suite (test/features.tsx) on this adapter: every extension, driven as a browser
// drives it, through the harness's stubbed window and document.
import { vi } from "vitest";
import { flush } from "solid-js";
import { activeElement, Config, ElementNode } from "@solidtv/solid";
import { extendAdapter, type HostAdapter } from "@tv-ui/base";
import { numberToColor } from "@tv-ui/core";
import { runFeatures, type FeatureName } from "../../../test/features";
import { layout, mountWithPointer } from "./harness";
import { solidtv } from "../src";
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
import { scroll, setKeyEntry } from "../src/scroll";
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
import { scrolled } from "../src/view";

const extensions = { overlay, focusScope, image, clipboard, motion, hover, hoverFocus, rightClick, links, pasteFiles, scroll, reveal, dragScroll, touch, nearestVisible, focusVisible, focusVisiblePointer: createFocusVisible({ pointer: true }), fixedFocus, scrollPastEnd, scrollMargin, truncate, lineBreaks, liveViewport, desktop, pointerTarget, gestures, pagePlace, springScroll: springScroll({ settle: 700 }), overscroll: overscroll(), overscrollTouch: overscroll({ input: "touch" }), pullToRefresh: pullToRefresh(), pullToRefreshTouch: pullToRefresh({ input: "touch" }) };

const CODES: Record<string, number> = { Enter: 13, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ContextMenu: 93 };

// The lengths the harness gave a box that had none: laid out again each pass, as the renderer's flex
// sizes a box to its children every time (a dialog's body that comes to scroll makes its panel shorter).
const grown = new WeakMap<ElementNode, { width?: number; height?: number }>();

/** Writes the place a flex layout gives each child of a row or a column, and its length when it has none (the harness lays out without it). */
function flexLayout(node: ElementNode): void {
  // Children first: a box without a length takes its children's, so theirs must be known.
  for (const child of node.children) if (child instanceof ElementNode) flexLayout(child);
  if (node.display === "flex") {
    const vertical = node.flexDirection === "column";
    // The padding before the first child and after the last, as the renderer's flex layout reads it.
    const pad = node.padding as number | number[] | undefined;
    const side = (i: number) => (typeof pad === "number" ? pad : Array.isArray(pad) ? (pad[pad.length === 2 ? i % 2 : pad.length === 3 && i === 3 ? 1 : i] ?? 0) : 0);
    const [lead, end] = vertical ? [side(0), side(2)] : [side(3), side(1)];
    // Across the line the padding counts only for children the box aligns.
    const across = node.alignItems === "flexStart" ? (vertical ? side(3) : side(0)) : undefined;
    let at = lead;
    let cross = 0;
    // `space-between` in a line with a length: the room its children leave goes between them.
    const kids = node.children.filter((c) => c instanceof ElementNode) as ElementNode[];
    const length = (c: ElementNode) => (vertical ? c.height : c.width) || 0;
    const left = node.justifyContent === "spaceBetween" && kids.length > 1 ? length(node) - lead - end - kids.reduce((sum, c) => sum + length(c), 0) - (node.gap ?? 0) * (kids.length - 1) : 0;
    const between = Math.max(0, left) / Math.max(1, kids.length - 1);
    for (const child of node.children) {
      if (!(child instanceof ElementNode)) continue;
      if (vertical ? child.y !== at : child.x !== at) child[vertical ? "y" : "x"] = at;
      if (across !== undefined || child[vertical ? "x" : "y"] === undefined) child[vertical ? "x" : "y"] = across ?? 0;
      at += ((vertical ? child.height : child.width) || 0) + (node.gap ?? 0) + between;
      cross = Math.max(cross, (vertical ? child.width : child.height) || 0);
    }
    // A flex box without a length along its axis takes its children's, as the renderer sizes it.
    const size = vertical ? "height" : "width";
    const crossKey = vertical ? "width" : "height";
    const given = grown.get(node) ?? {};
    const free = (key: "width" | "height") => !node[key] || given[key] === node[key];
    if (free(size) && at > lead) given[size] = node[size] = at - (node.gap ?? 0) - between + end;
    if (free(crossKey) && cross > 0) given[crossKey] = node[crossKey] = cross;
    grown.set(node, given);
  }
}

/** Calls each flex node's `onLayout`, as the renderer does once it has laid the node out. */
function laidOut(node: ElementNode): void {
  for (const child of node.children) if (child instanceof ElementNode) laidOut(child);
  if (node.display === "flex") (node.onLayout as ((this: ElementNode, n: ElementNode) => void) | undefined)?.call(node, node);
}

function labels(node: ElementNode, out: string[] = []): string[] {
  if (typeof node.announce === "string" && node.onEnter) out.push(node.announce);
  for (const child of node.children) if (child instanceof ElementNode) labels(child, out);
  return out;
}

// Fixed on main by the CardGrid change (the focus manager drops a node taken off the stage); this branch predates it.
const SKIP = ["a focused node taken off the stage leaves nothing focused: activeNode is null"];

runFeatures("solidtv", {
  extensions,
  async mount(ui, names: readonly FeatureName[]) {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => {}, readText: async () => "" } });
    // Frames as a browser runs them: every 16 ms, each callback asked for in one frame with the same time.
    let frameTime = 0;
    let nextId = 0;
    let queued = new Map<number, (t: number) => void>();
    let pending = false;
    vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => {
      if (!pending)
        pending = !!setTimeout(() => {
          pending = false;
          frameTime += 16;
          const run = queued;
          queued = new Map();
          for (const fn of run.values()) fn(frameTime);
        }, 16);
      queued.set(++nextId, cb);
      return nextId;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => void queued.delete(id));
    // The page's clock is the frames' (a finger's drag reads its touches against a frame's time).
    vi.spyOn(performance, "now").mockImplementation(() => frameTime);
    const adapter: HostAdapter = extendAdapter(solidtv, ...names.map((n) => extensions[n]));
    const pointer = mountWithPointer(ui, {}, adapter);
    // CSS pixels a stage pixel (`cssScale`): points are given in stage pixels, events carry the page's.
    let css = 1;
    const before = Config.rendererOptions;
    const win = pointer.window as EventTarget & { style: Record<string, string> };
    await pointer.wait(0);
    flush();
    const wait = async (ms: number) => {
      // The page's clock runs on while no frame is asked for, as a browser's does: time the frames
      // left out still passes (a key pressed again after a rest is a new press, not a repeat).
      const end = frameTime + ms;
      await pointer.wait(ms);
      if (frameTime < end) frameTime = end;
      flush();
    };
    return {
      host: () => adapter,
      focused: () => activeElement()?.announce as string | undefined,
      focusLook: (node) => (node as ElementNode).states.has("$focus"),
      hovered: (node) => (node as ElementNode).states.has("$hover"),
      active: (node) => (node as ElementNode).states.has("$active"),
      labels: () => labels(pointer.root),
      async key(name, m = {}) {
        const mods = { ctrlKey: !!m.ctrl, metaKey: !!m.meta, altKey: !!m.alt, shiftKey: !!m.shift };
        const e = Object.assign(new Event("keydown", { cancelable: true }), { key: name, keyCode: CODES[name] ?? 0 }, mods);
        Object.defineProperty(e, "isTrusted", { value: true });
        win.dispatchEvent(e);
        // A browser runs the microtasks between two listeners of a real event (@solidtv/solid gives the focus in one).
        await Promise.resolve();
        if (!e.defaultPrevented) await pointer.key(name, CODES[name] ?? 0, mods);
        win.dispatchEvent(Object.defineProperty(Object.assign(new Event("keyup"), { key: name, keyCode: CODES[name] ?? 0 }, mods), "isTrusted", { value: true }));
        await wait(400);
      },
      async hold(name, ms) {
        const down = (repeat: boolean) => {
          const e = Object.assign(new Event("keydown", { cancelable: true }), { key: name, keyCode: CODES[name] ?? 0, repeat });
          Object.defineProperty(e, "isTrusted", { value: true });
          win.dispatchEvent(e);
          if (!e.defaultPrevented) pointer.document.dispatchEvent(Object.defineProperty(Object.assign(new Event("keydown"), { key: name, keyCode: CODES[name] ?? 0, repeat }), "isTrusted", { value: true }));
        };
        down(false);
        for (let t = 50; t <= ms; t += 50) {
          await wait(50);
          down(true);
        }
        const up = () => Object.defineProperty(Object.assign(new Event("keyup"), { key: name, keyCode: CODES[name] ?? 0 }), "isTrusted", { value: true });
        win.dispatchEvent(up());
        pointer.document.dispatchEvent(up());
        await wait(400);
      },
      async repeat(name, ms = 50) {
        const e = Object.assign(new Event("keydown", { cancelable: true }), { key: name, keyCode: CODES[name] ?? 0, repeat: true });
        Object.defineProperty(e, "isTrusted", { value: true });
        win.dispatchEvent(e);
        // A held key repeats its keydown, with no keyup between, and no time for the scroll to end.
        const held = Object.assign(new Event("keydown"), { key: name, keyCode: CODES[name] ?? 0, repeat: true });
        if (!e.defaultPrevented) pointer.document.dispatchEvent(Object.defineProperty(held, "isTrusted", { value: true }));
        await wait(ms);
      },
      radius: (node) => Number((node as ElementNode).borderRadius ?? 0),
      fill: (node) => String(numberToColor(((node as ElementNode).color ?? 0) as number)).toLowerCase(),
      alpha: (node) => ((node as ElementNode).alpha as number | undefined) ?? 1,
      drawn(node) {
        // The renderer's own values, which its eases step: summed up the tree.
        let [x, y] = [0, 0];
        for (let n: ElementNode | undefined = node as ElementNode; n; n = n.parent) {
          x += (n.lng?.x as number) || 0;
          y += (n.lng?.y as number) || 0;
        }
        return { x, y };
      },
      ring(node) {
        // The rounded shader draws a border with \`align\` 1 outside the box, \`gap\` away, its corners
        // the box's radius plus the gap and the width (concentric).
        const border = (node as ElementNode).border as { width?: number; gap?: number; align?: number } | undefined;
        if (!border?.width || border.align !== 1) return null;
        const out = (border.gap ?? 0) + border.width;
        const b = adapter.bounds!(node);
        const radius = Number((node as ElementNode).borderRadius ?? 0);
        return { x: b.x - out, y: b.y - out, width: b.width + 2 * out, height: b.height + 2 * out, radius: radius ? radius + out : 0 };
      },
      clips: (node) => !!(node as ElementNode).clipping,
      text: (node) => String((node as ElementNode).text ?? ""),
      async focus(node) {
        await pointer.focus(node as ElementNode);
        flush();
      },
      mouseMove: (x, y) => pointer.move(x, y),
      async mouseDown(x, y, time) {
        pointer.mouseDown(x, y, {}, time);
      },
      async mouseDrag(x, y, time, ms = 32) {
        pointer.mouseMove(x, y, time);
        await wait(ms);
      },
      mouseUp: (x, y, time) => pointer.mouseUp(x, y, time),
      async click(x, y, options = {}) {
        const button = options.button ?? 0;
        const mouse = (type: string, [px, py] = type === "mousedown" ? [x, y] : (options.to ?? [x, y])) =>
          Object.assign(new Event(type, { cancelable: true }), {
            clientX: px,
            clientY: py,
            pageX: px,
            pageY: py,
            button,
            buttons: type === "mousedown" ? (button === 1 ? 4 : 1) : 0,
            detail: 1,
            ctrlKey: !!options.ctrl,
            metaKey: !!options.meta,
            shiftKey: !!options.shift,
          });
        const down = mouse("mousedown");
        win.dispatchEvent(down);
        flush();
        win.dispatchEvent(mouse("mouseup"));
        win.dispatchEvent(mouse(button === 0 ? "click" : "auxclick"));
        await wait(600);
        return down.defaultPrevented;
      },
      async doubleClick(x, y) {
        for (const detail of [1, 2]) {
          pointer.mouseDown(x, y, { detail });
          for (const type of ["mouseup", "click"]) win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pageX: x, pageY: y, clientX: x, clientY: y, button: 0, detail }));
          await wait(80);
        }
        await wait(520);
      },
      async contextMenu(x, y) {
        const e = pointer.contextMenu(x, y);
        await wait(0);
        return e.defaultPrevented;
      },
      async wheel(x, y, deltaX, deltaY, options = {}) {
        win.dispatchEvent(
          Object.assign(Object.defineProperty(new Event("wheel"), "timeStamp", { value: performance.now() }), {
            deltaX,
            deltaY,
            deltaMode: 0,
            wheelDeltaX: options.legacy && Math.trunc(-deltaX * options.legacy),
            wheelDeltaY: options.legacy && Math.trunc(-deltaY * options.legacy),
            clientX: x,
            clientY: y,
            pageX: x,
            pageY: y,
            ctrlKey: !!options.ctrl,
            altKey: !!options.alt,
            metaKey: !!options.meta,
            shiftKey: !!options.shift,
          }),
        );
        await wait(options.ms ?? 600);
      },
      cssScale(scale) {
        css = scale;
        Config.rendererOptions = { ...before, deviceLogicalPixelRatio: scale } as typeof before;
      },
      async touchStart(x, y, finger, time) {
        pointer.touchStart(x * css, y * css, finger, time);
      },
      async touchMove(x, y, ms = 32, finger, time) {
        pointer.touchMove(x * css, y * css, finger, time);
        await wait(ms);
      },
      async touchEnd(x, y, finger, time, ms) {
        await pointer.tapEnd(x * css, y * css, finger, time, ms);
      },
      async touchCancel(x, y) {
        pointer.touchCancel(x, y);
        await wait(32);
      },
      async touchLost(finger) {
        pointer.touchLost(finger);
        await wait(32);
      },
      cursor: pointer.cursor,
      touchAction: () => win.style.touchAction ?? "",
      async layout() {
        flush();
        flexLayout(pointer.root);
        layout(pointer.root, 0, 0);
        laidOut(pointer.root);
        scrolled();
        flush();
        await wait(0);
      },
      wait,
      dispose() {
        pointer.cleanup();
        Config.rendererOptions = before;
        setKeyEntry(undefined);
      },
    };
  },
}, { skip: SKIP });
