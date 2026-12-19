// The app in a browser: it fills the window like a native app, and the browser's own handling of the
// remote's keys, the wheel and a resize gives way to the app's.
import type { TargetFilter } from "@tv-ui/base";
import { isTouch, startsWithPointer } from "./stage";
import { globalScope } from "@tv-ui/core";

/** How the user drives the app now: the remote's keys, or a mouse, a trackpad or a finger. */
export type InputMode = "key" | "pointer";

// The keys that switch to key mode: the remote's arrows, OK and Back.
const MODE_KEYS = /^(Arrow|Enter$|Escape$|Backspace$|Back$|GoBack$)/;

/** What `setupBrowser` takes over from the browser. Every part is on by default; `false` leaves it to the browser. */
export interface BrowserOptions {
  /**
   * Keeps the browser from acting on the remote's keys (the arrows and Space scroll the page, Enter
   * submits, Backspace goes back): they reach the app only. Default `true`.
   */
  remoteKeys?: boolean;
  /**
   * Marks the input mode on `<html data-input="key|pointer">`: moving the mouse or turning the wheel
   * is pointer mode, a real arrow, OK or Back key is key mode. The Vite preset's CSS hides the cursor
   * in key mode. It starts in pointer mode where `startsWithPointer()` (not a TV, with a mouse, a
   * trackpad or a touch screen), else in key mode. Default `true`.
   */
  inputMode?: boolean;
  /**
   * The wheel and the trackpad scroll the canvas only: no page scroll, rubber band or swipe back.
   * Ctrl and the wheel (a pinch on a trackpad) still zoom the page unless `preventZoom` is `true`.
   * Default `true`.
   */
  wheel?: boolean;
  /**
   * Prevents the browser's page zoom on `Ctrl+wheel` (and trackpad pinch) so a canvas app can
   * handle zoom itself through `HostScroll.wheel(..., { ctrl: true })`. Default `false`.
   */
  preventZoom?: boolean;
  /**
   * Leaves alone the `keydown`, `wheel` and `mousemove` events of the page's own elements (a code
   * editor over the canvas): `externalTarget()` from `@tv-ui/base`. Default none.
   */
  ignoreTarget?: TargetFilter;
  /**
   * Starts the app again when the window's size, its zoom or the screen's pixel ratio changes (300 ms
   * after the last change), so the canvas is drawn sharp for it: renderers fix the stage's size when
   * they start. On a phone or a tablet only a new width or pixel ratio counts (it turned): its stage is
   * as tall as the window shows with the browser's bars out (`shownHeight`), so the bars coming and
   * going change nothing, and the on-screen keyboard changes the height alone; a window that still
   * turns shorter is followed in place by `createViewport({ heightOnly: true })`, never by a reload. A TV's window never changes, so it never runs there. Set `false` when
   * tracking live resizes with `createViewport`. Default `true`.
   */
  reloadOnResize?: boolean;
}

/**
 * Sets the browser up for a canvas app, once, at start: see {@link BrowserOptions}. Adds only window
 * listeners: nothing runs per frame, and a TV's remote keys pay one test each. Returns a cleanup
 * function that removes the listeners.
 */
export function setupBrowser(options: BrowserOptions = {}): () => void {
  if (typeof addEventListener !== "function") return () => {};
  const root = document.documentElement;
  const cleanups: (() => void)[] = [];
  const listen = <K extends keyof WindowEventMap>(
    type: K,
    fn: (e: WindowEventMap[K]) => void,
    opts?: AddEventListenerOptions | boolean,
  ) => {
    addEventListener(type, fn as EventListener, opts);
    cleanups.push(() => removeEventListener(type, fn as EventListener, opts));
  };
  const ignored = (target: EventTarget | null) => options.ignoreTarget?.(target);
  let mode: InputMode = startsWithPointer() ? "pointer" : "key";
  const setMode = (next: InputMode) => {
    if (mode === next || options.inputMode === false) return;
    mode = next;
    root.dataset.input = next;
  };
  if (options.inputMode === false) {
    delete root.dataset.input;
  } else {
    root.dataset.input = mode;
    listen("mousemove", (e) => !ignored(e.target) && setMode("pointer"), { passive: true });
    // Real keys only: the pointer turns the wheel into synthetic arrow keys, which stay in pointer mode.
    listen("keydown", (e) => !ignored(e.target) && e.isTrusted && MODE_KEYS.test(e.key) && setMode("key"), { capture: true });
  }
  if (options.remoteKeys !== false) {
    listen("keydown", (e) => {
      if (ignored(e.target)) return;
      if (e.key.startsWith("Arrow") || e.key === "Enter" || e.key === " " || e.key === "Backspace") e.preventDefault();
    });
  }
  if (options.wheel !== false || options.preventZoom) {
    listen(
      "wheel",
      (e) => {
        if (ignored(e.target)) return;
        setMode("pointer");
        if (options.wheel !== false && !e.ctrlKey) e.preventDefault();
        else if (options.preventZoom && e.ctrlKey) e.preventDefault();
      },
      { capture: true, passive: false },
    );
  }
  if (options.reloadOnResize !== false) {
    const touch = isTouch();
    const size = () => `${touch ? innerWidth : `${innerWidth}x${innerHeight}`}@${devicePixelRatio}`;
    const started = size();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(() => size() !== started && location.reload(), 300);
    };
    listen("resize", changed);
    // Another `devicePixelRatio` with no resize (the window moved to another screen): a query for the
    // one at start stops matching. `addListener`: what every browser has, an old TV's included.
    const screen = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    screen.addListener(changed);
    cleanups.push(() => {
      clearTimeout(timer);
      screen.removeListener(changed);
    });
  }
  return () => {
    for (const stop of cleanups) stop();
  };
}

/** The global the Vite preset (`@tv-ui/app/vite`) sets in the page to the build's base URL. */
export const BASE_GLOBAL = "__TV_UI_BASE__";

/**
 * The URL the app is served from, ending in "/": the build's base when it is absolute (`base`, by
 * default what the Vite preset put in the page; "/" under `vite dev`), otherwise (a relative build, run
 * from any folder: a TV's local files) the folder of the page it loaded from. The router's root and
 * where the default font is.
 */
export function appRoot(base: string = ((globalScope as Record<string, unknown>)[BASE_GLOBAL] as string | undefined) ?? "./"): string {
  return base.startsWith("/") ? base : location.pathname.replace(/[^/]*$/, "");
}
