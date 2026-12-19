// The device pixels a canvas should hold per CSS pixel, followed as they change: the screen's
// `devicePixelRatio` (a browser zoom, the system's display scaling, the window moved to another
// screen) and the page's pinch zoom (`visualViewport.scale`). Opt-in subpath `@tv-ui/app/pixel-ratio`
// (re-exported from `@tv-ui/app`): `createViewport` uses it, and an app that draws a canvas of its own
// (a video preview, a chart) can too. An app that never imports it pays nothing.

/**
 * The most device pixels a canvas holds while the page is pinched (3840x2160), on a phone, a tablet
 * or a desktop: its text stays sharp up to that, and a pinch further in shows it larger. A TV is never
 * pinched.
 */
export const ZOOM_MAX_PIXELS = 3840 * 2160;
/** The longest side a canvas holds while the page is pinched, in device pixels: what every GPU takes as a texture. */
export const ZOOM_MAX_SIDE = 4096;

/**
 * The device pixels per CSS pixel a canvas of `width` x `height` CSS pixels draws at in a page pinched
 * `zoom` times, from the ratio it draws at unpinched (`base`, e.g. `pixelRatioFor`) on a screen of
 * `dpr`: each CSS pixel shows `zoom` times larger, so `dpr * zoom`, within {@link ZOOM_MAX_PIXELS} and
 * {@link ZOOM_MAX_SIDE}, and never fewer than `base`.
 */
export function zoomedPixelRatio(base: number, width: number, height: number, dpr: number, zoom: number): number {
  if (!(zoom > 1)) return base;
  return Math.max(base, Math.min(dpr * zoom, Math.sqrt(ZOOM_MAX_PIXELS / Math.max(1, width * height)), ZOOM_MAX_SIDE / Math.max(1, width, height)));
}

/** What the canvas draws for: the screen's pixel ratio and the page's pinch zoom. */
export interface PixelRatioNow {
  /** `devicePixelRatio`: device pixels per CSS pixel (2 on most phones, 1.5 for a page zoomed to 150% on a 1x screen). */
  dpr: number;
  /** The pinch zoom: `visualViewport.scale` of the top page (1 when it is not pinched, or not of the same site). */
  zoom: number;
}

/** Options for {@link watchPixelRatio}. */
export interface WatchPixelRatioOptions {
  /** Follows the page's pinch zoom too. Default `true`. */
  zoom?: boolean;
  /**
   * Waits this many milliseconds after the last change before telling it, so a pinch or a zoom that is
   * still moving draws nothing again until it settles; `0` tells it at once. Default `150`.
   */
  settle?: number;
}

type Visual = { scale: number; addEventListener(type: string, fn: () => void): void; removeEventListener(type: string, fn: () => void): void };

/**
 * The visual viewport the pinch zoom is read from: the top page's when it is of the same site (a
 * preview in an iframe is pinched with its page), else this window's. Null outside a browser.
 */
function visual(): Visual | null {
  if (typeof window !== "object") return null;
  try {
    const top = window.top?.visualViewport as Visual | null | undefined;
    if (top) return top;
  } catch {
    // Another site's page: its zoom is not ours to read.
  }
  return (window.visualViewport as Visual | null | undefined) ?? null;
}

/** The pixel ratio and the pinch zoom now: 1 and 1 outside a browser. */
export function readPixelRatio(zoom = true): PixelRatioNow {
  const dpr = typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const scale = zoom ? (visual()?.scale ?? 1) : 1;
  return { dpr, zoom: scale > 1 ? scale : 1 };
}

/**
 * Calls `onChange` with {@link readPixelRatio} once the screen's pixel ratio or the page's pinch zoom has
 * changed and held still for `settle` milliseconds: a browser zoom, the system's display scaling, the
 * window moved to another screen, a pinch let go. Nothing is called while neither changes, so a TV, whose
 * ratio never does, draws nothing again. No event tells of another `devicePixelRatio`: a media query for
 * the one now stops matching, and it is asked again for the next. Returns a function that stops it.
 */
export function watchPixelRatio(onChange: (now: PixelRatioNow) => void, options: WatchPixelRatioOptions = {}): () => void {
  if (typeof matchMedia !== "function") return () => {};
  const follow = options.zoom !== false;
  const wait = options.settle ?? 150;
  let last = readPixelRatio(follow);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let screen: MediaQueryList | undefined;
  const check = () => {
    const now = readPixelRatio(follow);
    if (now.dpr === last.dpr && now.zoom === last.zoom) return;
    last = now;
    onChange(now);
  };
  const changed = () => {
    watch();
    clearTimeout(timer);
    if (wait > 0) timer = setTimeout(check, wait);
    else check();
  };
  const watch = () => {
    screen?.removeEventListener?.("change", changed);
    screen = matchMedia(`(resolution: ${readPixelRatio(false).dpr}dppx)`);
    screen.addEventListener?.("change", changed);
  };
  watch();
  const pinch = follow ? visual() : null;
  pinch?.addEventListener("resize", changed);
  return () => {
    clearTimeout(timer);
    screen?.removeEventListener?.("change", changed);
    pinch?.removeEventListener("resize", changed);
  };
}

/**
 * A function that runs `callback` once calls to it have stopped for `ms` milliseconds: what is drawn
 * for a gesture still moving (a scaled bitmap) is drawn again, sharp, once it settles. `cancel()` drops
 * a call that waits.
 */
export function afterSettle(callback: () => void, ms = 150): (() => void) & { cancel(): void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => clearTimeout(timer);
  return Object.assign(
    () => {
      cancel();
      timer = setTimeout(callback, ms);
    },
    { cancel },
  );
}
