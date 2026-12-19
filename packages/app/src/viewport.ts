// The stage follows the window with no page reload (`browser: { reloadOnResize: false }`). Opt-in
// subpath `@tv-ui/app/viewport` (and re-exported from `@tv-ui/app`), with the adapter's
// `liveViewport` extension: an app that reloads on resize pays nothing for it.
import { createSignal, onCleanup, type Accessor } from "solid-js";
import { isEditingText, useHost } from "@tv-ui/base";
import { createStage, isTouch, stage as started, type Stage, type StageOptions } from "./stage";
import { readPixelRatio, watchPixelRatio, zoomedPixelRatio } from "./pixel-ratio";

export interface ViewportOptions extends StageOptions {
  /** Custom stage computation for the current window. Default: `createStage({ desktop })`. */
  compute?: () => Stage;
  /**
   * Follows the window's height alone: the width, the scale and the pixel ratio stay the stage's at
   * start (`stage`), so values an app worked out once from the width stay right. For an app that keeps
   * `reloadOnResize` (a phone that turns starts again) and lays out to `useViewport().height`: a
   * window that turns shorter (the browser's bars coming back) resizes the stage in place, with no
   * reload. Default `false`.
   */
  heightOnly?: boolean;
  /** Waits this many milliseconds after the window's last change before the stage follows. Default `0` (at once). */
  debounce?: number;
  /** Called after the stage has a new size, scale or pixel ratio. */
  onResize?: (stage: Stage) => void;
  /**
   * Draws the canvas sharp for the page's pinch zoom (`visualViewport.scale`) once the pinch settles
   * (`settle`), within `ZOOM_MAX_PIXELS`; the stage's size and scale stay. Default `true`.
   */
  zoom?: boolean;
  /** Waits this many milliseconds after a pinch or another pixel ratio before the canvas follows. Default `150`. */
  settle?: number;
}

const sameStage = (a: Stage, b: Stage) =>
  a.width === b.width && a.height === b.height && a.ratio === b.ratio && a.pixelRatio === b.pixelRatio;

/**
 * Makes the stage follow the window: its size, the page's zoom, the screen's `devicePixelRatio` (the
 * window moved to another screen) and a pinch of the page (drawn again sharp once it settles). The adapter resizes the renderer (`HostAdapter.setViewport`,
 * from its `liveViewport` extension), everything laid out with `useViewport()` follows, and nothing
 * reloads. Call it once in the app, under the renderer's `render`, and start with
 * `browser: { reloadOnResize: false }`. Returns the stage; its listeners go with the owner.
 *
 * On a phone or a tablet the stage's height is the window's at most its small viewport
 * (`shownHeight`), so the browser's bars coming and going leave it as it is unless the window turns
 * shorter, and a change of the height alone while text is typed (the on-screen keyboard) leaves it
 * as it is (not with `desktop` or `compute`).
 */
export function createViewport(options: ViewportOptions = {}): Accessor<Stage> {
  const host = useHost();
  const zoom = options.zoom !== false;
  const compute =
    options.compute ??
    (options.heightOnly
      ? () => {
          const now = createStage({ desktop: options.desktop });
          return { ...started, height: (now.height * now.ratio) / started.ratio };
        }
      : undefined) ??
    (() => {
      const stage = createStage({ desktop: options.desktop });
      const now = readPixelRatio(zoom);
      return { ...stage, pixelRatio: zoomedPixelRatio(stage.pixelRatio, innerWidth, innerHeight, now.dpr, now.zoom) };
    });
  let last = compute();
  const [current, setCurrent] = createSignal<Stage>(last, { ownedWrite: true });
  const apply = () => host.setViewport?.(last.width, last.height, last);
  // The renderer may have started on another stage, or the window changed while the fonts loaded.
  apply();
  if (typeof addEventListener !== "function") return current;

  const keepsHeight = (!options.compute || options.heightOnly) && !options.desktop && isTouch();
  let width = innerWidth;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = () => {
    let next = compute();
    // The on-screen keyboard: the stage keeps its size, and draws for the pixel ratio now. The browser's
    // bars change the stage only where the window turns shorter than its small viewport (`shownHeight`).
    if (keepsHeight && innerWidth === width && isEditingText()) next = { ...last, pixelRatio: next.pixelRatio };
    width = innerWidth;
    if (sameStage(last, next)) return;
    last = next;
    apply();
    setCurrent(next);
    options.onResize?.(next);
  };
  const changed = () => {
    if (!options.debounce) return update();
    clearTimeout(timer);
    timer = setTimeout(update, options.debounce);
  };
  // Another `devicePixelRatio`, or a pinch let go: once it settles.
  const stop = watchPixelRatio(update, { zoom, settle: options.settle });
  addEventListener("resize", changed);
  onCleanup(() => {
    clearTimeout(timer);
    removeEventListener("resize", changed);
    stop();
  });
  return current;
}
