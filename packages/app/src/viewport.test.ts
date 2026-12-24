import { afterEach, expect, test, vi } from "vitest";
import { createComponent, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, externalTarget } from "@tv-ui/base";
import { createStage, isDesktop, isTouch, shownHeight, startsWithPointer } from "./stage";
import { setupBrowser } from "./browser";
import { createViewport, type ViewportOptions } from "./viewport";

const origAdd = globalThis.addEventListener;
const origRemove = globalThis.removeEventListener;
const origDocument = globalThis.document;
const origInnerWidth = Object.getOwnPropertyDescriptor(globalThis, "innerWidth");
const origInnerHeight = Object.getOwnPropertyDescriptor(globalThis, "innerHeight");
const origDpr = Object.getOwnPropertyDescriptor(globalThis, "devicePixelRatio");

afterEach(() => {
  globalThis.addEventListener = origAdd;
  globalThis.removeEventListener = origRemove;
  Object.defineProperty(globalThis, "document", { value: origDocument, configurable: true, writable: true });
  if (origInnerWidth) Object.defineProperty(globalThis, "innerWidth", origInnerWidth);
  else delete (globalThis as Record<string, unknown>).innerWidth;
  if (origInnerHeight) Object.defineProperty(globalThis, "innerHeight", origInnerHeight);
  else delete (globalThis as Record<string, unknown>).innerHeight;
  if (origDpr) Object.defineProperty(globalThis, "devicePixelRatio", origDpr);
  else delete (globalThis as Record<string, unknown>).devicePixelRatio;
});

function fakeWindow(w = 1440, h = 900) {
  const listeners = new Map<string, Set<(e: any) => void>>();
  Object.defineProperty(globalThis, "innerWidth", { value: w, configurable: true, writable: true });
  Object.defineProperty(globalThis, "innerHeight", { value: h, configurable: true, writable: true });
  Object.defineProperty(globalThis, "devicePixelRatio", { value: 2, configurable: true, writable: true });
  const dataset: Record<string, string> = {};
  Object.defineProperty(globalThis, "document", {
    value: { documentElement: { dataset } },
    configurable: true,
    writable: true,
  });
  globalThis.addEventListener = ((type: string, fn: any) => {
    let set = listeners.get(type);
    if (!set) listeners.set(type, (set = new Set()));
    set.add(fn);
  }) as any;
  globalThis.removeEventListener = ((type: string, fn: any) => {
    listeners.get(type)?.delete(fn);
  }) as any;
  return {
    dataset,
    emit(type: string, event: any) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn(event);
    },
    count(type: string) {
      return listeners.get(type)?.size ?? 0;
    },
  };
}

test("createStage({ desktop: true }) returns 1:1 CSS pixels", () => {
  fakeWindow(1280, 720);
  expect(createStage({ desktop: true })).toEqual({ width: 1280, height: 720, ratio: 1, pixelRatio: 2 });
});

/** Runs `createViewport` in an app on the test adapter. */
async function start(options: ViewportOptions) {
  let vp!: ReturnType<typeof createViewport>;
  const app = await mount(() => {
    vp = createViewport(options);
    return createComponent(Box, {});
  });
  return { vp: () => vp(), host: app.host, stop: app.dispose };
}

const set = (values: Record<string, number>) => {
  for (const [name, value] of Object.entries(values)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
};

test("createViewport resizes the stage with the window and cleans up on dispose", async () => {
  const win = fakeWindow(1200, 800);
  const onResize = vi.fn();
  const { vp, host, stop } = await start({ desktop: true, onResize });
  // The start's stage may be another one: the app's is given at once.
  expect(host.viewport!()).toEqual({ width: 1200, height: 800 });
  expect(onResize).not.toHaveBeenCalled();
  set({ innerWidth: 1600, innerHeight: 900 });
  win.emit("resize", {});
  flush();
  expect(vp()).toEqual({ width: 1600, height: 900, ratio: 1, pixelRatio: 2 });
  expect(host.viewport!()).toEqual({ width: 1600, height: 900 });
  expect(host.viewportScale).toMatchObject({ ratio: 1, pixelRatio: 2 });
  expect(onResize).toHaveBeenCalledWith({ width: 1600, height: 900, ratio: 1, pixelRatio: 2 });
  win.emit("resize", {});
  expect(onResize).toHaveBeenCalledTimes(1);
  stop();
  expect(win.count("resize")).toBe(0);
});

test("createViewport follows another devicePixelRatio, which has no resize event", async () => {
  fakeWindow(1200, 800);
  const queries: { query: string; listeners: Set<() => void> }[] = [];
  vi.stubGlobal("matchMedia", (query: string) => {
    const listeners = new Set<() => void>();
    if (query.includes("dppx")) queries.push({ query, listeners });
    return { matches: false, addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn) };
  });
  const { vp, host, stop } = await start({ desktop: true, settle: 0 });
  for (const ratio of [1, 3]) {
    set({ devicePixelRatio: ratio });
    for (const fn of [...queries.at(-1)!.listeners]) fn();
    flush();
    expect(vp().pixelRatio).toBe(ratio);
    expect(host.viewportScale).toMatchObject({ pixelRatio: ratio });
    expect(queries.at(-1)!.query).toContain(`${ratio}dppx`);
  }
  stop();
  expect(queries.every((q) => q.listeners.size === 0)).toBe(true);
  vi.unstubAllGlobals();
});

test("createViewport draws sharp for a pinch once it settles, within ZOOM_MAX_PIXELS, and keeps the stage's size", async () => {
  vi.useFakeTimers();
  fakeWindow(1200, 800);
  const pinch = { scale: 1, listeners: new Set<() => void>() };
  const visualViewport = { get scale() { return pinch.scale; }, addEventListener: (_: string, fn: () => void) => pinch.listeners.add(fn), removeEventListener: (_: string, fn: () => void) => pinch.listeners.delete(fn) };
  vi.stubGlobal("window", { visualViewport, top: { visualViewport } });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const onResize = vi.fn();
  const { vp, host, stop } = await start({ desktop: true, onResize });
  const pinchTo = (scale: number) => {
    pinch.scale = scale;
    for (const fn of [...pinch.listeners]) fn();
  };
  // Every frame of the pinch: nothing is drawn again until it holds still.
  for (const scale of [1.2, 1.8, 2.5]) {
    pinchTo(scale);
    vi.advanceTimersByTime(50);
  }
  expect(onResize).not.toHaveBeenCalled();
  vi.advanceTimersByTime(150);
  flush();
  // 2 x 2.5 = 5 would be 6000x4000: held at 3840x2160 worth of pixels.
  expect(vp()).toEqual({ width: 1200, height: 800, ratio: 1, pixelRatio: Math.sqrt((3840 * 2160) / (1200 * 800)) });
  expect(host.viewportScale).toMatchObject({ pixelRatio: vp().pixelRatio });
  // A small pinch: twice the screen's own.
  pinchTo(1.2);
  vi.advanceTimersByTime(200);
  flush();
  expect(vp().pixelRatio).toBeCloseTo(2.4);
  // Let go back to 1: the canvas gives its pixels back.
  pinchTo(1);
  vi.advanceTimersByTime(200);
  flush();
  expect(vp().pixelRatio).toBe(2);
  expect(onResize).toHaveBeenCalledTimes(3);
  stop();
  expect(pinch.listeners.size).toBe(0);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/**
 * A phone's page: `small` is what CSS's `100svh` measures (the height with the browser's bars out),
 * `focus` an element of the page that holds the focus (an `INPUT` while text is typed).
 */
function phonePage(small: number) {
  const page = { small, focus: null as { tagName: string } | null };
  vi.stubGlobal("navigator", { userAgent: "", maxTouchPoints: 5 });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", addListener() {}, removeListener() {} }));
  const root = { dataset: {}, appendChild() {}, removeChild() {} };
  Object.defineProperty(globalThis, "document", {
    value: {
      documentElement: root,
      get activeElement() {
        return page.focus;
      },
      createElement: () => {
        const style = { cssText: "" };
        return {
          style,
          get offsetHeight() {
            return style.cssText.includes("100svh") ? page.small : 0;
          },
        };
      },
    },
    configurable: true,
    writable: true,
  });
  return page;
}

test("on a phone the stage is as tall as the window shows with the browser's bars out (100svh), never taller", () => {
  // Read while the bars were hidden (a first visit, the address bar still settling): the window says
  // 760, its small viewport 660. A stage 760 tall would leave its last row under the bar.
  fakeWindow(393, 760);
  phonePage(660);
  expect(shownHeight()).toBe(660);
  const stage = createStage();
  expect(stage.height * stage.ratio).toBe(660);
  // The bars out, the window as tall as its small viewport: the same stage.
  set({ innerHeight: 660 });
  expect(createStage()).toEqual(stage);
  vi.unstubAllGlobals();
});

test("setupBrowser on a phone never starts again for its height (the bars, the keyboard), only when it turns", () => {
  vi.useFakeTimers();
  fakeWindow(393, 760);
  const page = phonePage(760);
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  const listeners = new Set<() => void>();
  globalThis.addEventListener = ((type: string, fn: () => void) => type === "resize" && listeners.add(fn)) as any;
  globalThis.removeEventListener = ((_: string, fn: () => void) => listeners.delete(fn)) as any;
  const resize = (width: number, height: number) => {
    set({ innerWidth: width, innerHeight: height });
    page.small = height;
    for (const fn of listeners) fn();
    vi.advanceTimersByTime(400);
  };
  const stop = setupBrowser({ inputMode: false });
  // The keyboard, the bars hiding, the bars coming back after the stage was read: no reload, which
  // would lose the app's state (createViewport({ heightOnly: true }) follows a shorter window in place).
  for (const height of [400, 860, 660]) resize(393, height);
  expect(reload).not.toHaveBeenCalled();
  // Turned: the stage is laid out again for the new width.
  resize(852, 393);
  expect(reload).toHaveBeenCalledTimes(1);
  stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("createViewport({ heightOnly: true }) follows a shorter window in place and keeps the start's width, scale and pixel ratio", async () => {
  // The stage at start (the module's `stage`) is read outside a browser in this test: 1920x1080 at 1.
  const win = fakeWindow(393, 760);
  const page = phonePage(760);
  const { vp, host, stop } = await start({ heightOnly: true });
  const { stage } = await import("./stage");
  expect(vp()).toMatchObject({ width: stage.width, ratio: stage.ratio, pixelRatio: stage.pixelRatio });
  expect(vp().height * vp().ratio).toBeCloseTo(760);
  // The bars come back: the window shows 660, and the stage follows at once, with no reload.
  set({ innerHeight: 660 });
  page.small = 660;
  win.emit("resize", {});
  flush();
  expect(vp().height * vp().ratio).toBeCloseTo(660);
  expect(host.viewport!()).toEqual({ width: stage.width, height: vp().height });
  // Turned: the width stays (the page starts again for it), only the height follows.
  set({ innerWidth: 852, innerHeight: 393 });
  page.small = 393;
  win.emit("resize", {});
  flush();
  expect(vp().width).toBe(stage.width);
  // The keyboard while text is typed: the stage keeps its height.
  const before = vp();
  page.focus = { tagName: "INPUT" };
  set({ innerHeight: 200 });
  page.small = 200;
  win.emit("resize", {});
  flush();
  expect(vp().height).toBe(before.height);
  stop();
  vi.unstubAllGlobals();
});

test("on a touch screen the stage follows a shorter window, keeps its height while text is typed; debounce waits for the last change", async () => {
  const win = fakeWindow(400, 800);
  const page = phonePage(800);
  const { vp, stop } = await start({});
  const before = vp();
  // The keyboard: the stage stays.
  page.focus = { tagName: "INPUT" };
  set({ innerHeight: 500 });
  page.small = 500;
  win.emit("resize", {});
  expect(vp()).toBe(before);
  // The bars grow over a window the stage was read for: it follows, so its bottom shows.
  page.focus = null;
  set({ innerHeight: 700 });
  page.small = 700;
  win.emit("resize", {});
  flush();
  expect(vp().height * vp().ratio).toBe(700);
  // The bars hide again: the window grows past its small viewport, and the stage stays.
  const shown = vp();
  set({ innerHeight: 800 });
  win.emit("resize", {});
  flush();
  expect(vp()).toBe(shown);
  set({ innerWidth: 800, innerHeight: 400 });
  win.emit("resize", {});
  flush();
  expect(vp().width / vp().height).toBeCloseTo(2);
  stop();
  vi.unstubAllGlobals();

  vi.useFakeTimers();
  const later = fakeWindow(1200, 800);
  const onResize = vi.fn();
  const debounced = await start({ desktop: true, debounce: 100, onResize });
  for (const innerWidth of [1300, 1400]) {
    set({ innerWidth });
    later.emit("resize", {});
    vi.advanceTimersByTime(60);
  }
  expect(onResize).not.toHaveBeenCalled();
  vi.advanceTimersByTime(60);
  expect(onResize).toHaveBeenCalledTimes(1);
  expect(onResize.mock.calls[0]![0].width).toBe(1400);
  debounced.stop();
  vi.useRealTimers();
});

test("setupBrowser supports inputMode: false, preventZoom, and ignoreTarget", () => {
  const win = fakeWindow();
  win.dataset.input = "key";
  const stop = setupBrowser({ inputMode: false, preventZoom: true, reloadOnResize: false, ignoreTarget: externalTarget() });
  expect(win.dataset.input).toBeUndefined();

  // Ctrl+wheel prevented when preventZoom is true.
  const zoomPrevent = vi.fn();
  win.emit("wheel", { ctrlKey: true, target: { tagName: "CANVAS" }, preventDefault: zoomPrevent });
  expect(zoomPrevent).toHaveBeenCalledTimes(1);

  // External DOM target (e.g. code editor) is ignored for both keydown and wheel.
  const extKeyPrevent = vi.fn();
  win.emit("keydown", { key: "ArrowDown", target: { tagName: "DIV", closest: () => true }, preventDefault: extKeyPrevent });
  expect(extKeyPrevent).not.toHaveBeenCalled();

  const extWheelPrevent = vi.fn();
  win.emit("wheel", { ctrlKey: false, target: { tagName: "TEXTAREA" }, preventDefault: extWheelPrevent });
  expect(extWheelPrevent).not.toHaveBeenCalled();

  // Canvas keydown still prevented.
  const canvasKeyPrevent = vi.fn();
  win.emit("keydown", { key: "ArrowDown", target: { tagName: "CANVAS" }, preventDefault: canvasKeyPrevent });
  expect(canvasKeyPrevent).toHaveBeenCalledTimes(1);

  stop();
  expect(win.count("keydown")).toBe(0);
  expect(win.count("wheel")).toBe(0);
});

test("setupBrowser starts the app again when the screen's pixel ratio changes with no resize, and not when it holds", () => {
  vi.useFakeTimers();
  fakeWindow(1280, 720);
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  const screen = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    addListener: (fn: () => void) => query.includes("dppx") && screen.add(fn),
    removeListener: (fn: () => void) => screen.delete(fn),
  }));
  const stop = setupBrowser({ inputMode: false });
  // The query fired, yet the ratio is the one at start: nothing.
  for (const fn of screen) fn();
  vi.advanceTimersByTime(400);
  expect(reload).not.toHaveBeenCalled();
  // The window moved to a 1x screen: the canvas is drawn again for it.
  set({ devicePixelRatio: 1 });
  for (const fn of screen) fn();
  vi.advanceTimersByTime(400);
  expect(reload).toHaveBeenCalledTimes(1);
  stop();
  expect(screen.size).toBe(0);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test("setupBrowser starts in pointer mode where a mouse or a finger is there, and in key mode on a TV", () => {
  const device = (userAgent: string, maxTouchPoints: number, queries: readonly string[]) => {
    vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: queries.includes(query), addListener() {}, removeListener() {} }));
  };
  const modeOn = () => {
    const win = fakeWindow();
    const stop = setupBrowser({ reloadOnResize: false });
    const mode = win.dataset.input;
    stop();
    return mode;
  };
  device("Mozilla/5.0 (Macintosh)", 0, ["(any-pointer: fine)", "(pointer: fine)", "(hover: hover)"]);
  expect(startsWithPointer()).toBe(true);
  expect(modeOn()).toBe("pointer");
  device("Mozilla/5.0 (iPhone)", 5, ["(pointer: coarse)", "(any-pointer: coarse)"]);
  expect(startsWithPointer()).toBe(true);
  expect(modeOn()).toBe("pointer");
  // A pointer remote reports a fine pointer: a TV still starts with its keys.
  device("Mozilla/5.0 (Web0S; Linux/SmartTV)", 0, ["(any-pointer: fine)", "(pointer: fine)"]);
  expect(startsWithPointer()).toBe(false);
  expect(modeOn()).toBe("key");
  // No pointer at all: keys.
  device("Mozilla/5.0", 0, []);
  expect(startsWithPointer()).toBe(false);
  expect(modeOn()).toBe("key");
  vi.unstubAllGlobals();
});

test("isTouch: a finger's screen gets the touch stage, a stylus or a mouse beside it or not; a touch laptop and a TV do not", () => {
  const device = (userAgent: string, maxTouchPoints: number, queries: readonly string[], width: number, height: number) => {
    vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.split(" and ").every((q) => queries.includes(q)) }));
    vi.stubGlobal("screen", { width, height });
    return [isTouch(), isDesktop()];
  };
  const fine = ["(pointer: fine)", "(any-pointer: fine)"];
  const mouse = [...fine, "(hover: hover)"];
  expect(device("Android", 5, ["(pointer: coarse)", "(any-pointer: coarse)"], 412, 915)).toEqual([true, false]);
  // Android calls a touch screen that takes a stylus a fine pointer: a phone, and a tablet.
  expect(device("Android", 5, fine, 412, 915)).toEqual([true, false]);
  expect(device("Android", 5, fine, 800, 1280)).toEqual([true, false]);
  // A phone with a mouse, held on its side.
  expect(device("Android", 5, mouse, 915, 412)).toEqual([true, false]);
  // A laptop with a touch screen, a desktop with a small window or screen, a TV with a pointer remote.
  expect(device("Windows", 10, mouse, 1280, 720)).toEqual([false, true]);
  expect(device("Macintosh", 0, mouse, 1440, 900)).toEqual([false, true]);
  expect(device("Linux", 0, mouse, 800, 480)).toEqual([false, true]);
  expect(device("Web0S; Linux/SmartTV", 5, fine, 1920, 1080)).toEqual([false, false]);
  vi.unstubAllGlobals();
});
