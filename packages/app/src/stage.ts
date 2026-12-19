// The device an app runs on and the stage it lays out to. Plain functions over the browser's own
// globals: they read no renderer, so both adapters' starts (./solidtv, ./viestack) share them.

// The user agents of TVs and set-top boxes: a mouse there is a pointer remote, not a desktop.
const TV = /Web0S|webOS|Tizen|SMART-TV|SmartTV|HbbTV|VIDAA|AFT[A-Z]|CrKey|Android TV/i;

const browser = () => typeof navigator !== "undefined" && typeof matchMedia === "function";
const media = (query: string) => browser() && matchMedia(query).matches;

/** A TV or a set-top box, told by its user agent: a mouse there is a pointer remote. */
export const isTV = (): boolean => typeof navigator !== "undefined" && TV.test(navigator.userAgent);

/** A desktop browser: a fine pointer that hovers, on something that is not a TV. It gets the desktop's scroll bars. */
export const isDesktop = (): boolean => !isTV() && media("(hover: hover) and (pointer: fine)");

/**
 * A phone or a tablet: a coarse main pointer (a finger), on something that is not a TV. It gets the
 * touch stage ({@link stageFor}) and scroll bars that show only while they scroll.
 */
export const isTouch = (): boolean => !isTV() && media("(pointer: coarse)");

/**
 * Something with a touch screen, whatever its main pointer: a phone, a tablet, and a laptop or a
 * desktop with a touch screen beside its mouse. Read from what the device can do (its touch points,
 * or any coarse pointer), never from its user agent or its size. It gets the adapter's `touch`
 * extension, so a finger swipes and glides there, and the mouse still works beside it.
 */
export const hasTouch = (): boolean =>
  !isTV() && typeof navigator !== "undefined" && ((navigator.maxTouchPoints ?? 0) > 0 || media("(any-pointer: coarse)"));

/**
 * Whether the app starts in the pointer's mode: not a TV, and a mouse, a trackpad or a touch screen is
 * there (any fine or coarse pointer, or touch points). Then the focus the app gives at start lands
 * without its look (the adapter's `createFocusVisible({ pointer: true })`), and the page's input mode
 * starts at `pointer` (`setupBrowser`), so a page opened or reloaded with a mouse or a finger never
 * flashes a focus ring before the first event; the first key shows it. A TV (its user agent) and a
 * browser with no pointer start with keys: the ring shows from the first frame.
 */
export const startsWithPointer = (): boolean => !isTV() && (media("(any-pointer: fine)") || hasTouch());

/** The stage a TV or a desktop lays out to at least: the window's spare side grows it. */
export const TV_STAGE = { width: 1920, height: 1080 };
/** The least stage a phone or a tablet lays out to: narrower than a TV's, so its text is not tiny. */
export const TOUCH_MIN = { width: 960, height: 540 };
/** CSS pixels per stage pixel on a phone or a tablet: the theme's 30px body text reads at 15px. */
export const TOUCH_SCALE = 0.5;
/** The most device pixels per CSS pixel the canvas draws at on a phone or a tablet: a 3x phone's own. */
export const TOUCH_MAX_DPR = 3;
/** The most device pixels the canvas holds on a phone or a tablet (2560x1440). */
export const TOUCH_MAX_PIXELS = 2560 * 1440;
/**
 * The most device pixels the canvas holds on a TV (1920x1080). A TV shows its web page on a 1080p
 * plane, even on a 4K panel: an LG webOS 4.5 TV says 2 device pixels per CSS pixel, yet a screenshot
 * of its page comes back 1920x1080. A larger canvas is scaled down there, for four times the pixels to
 * fill and the image bytes to decode and upload.
 */
export const TV_MAX_PIXELS = 1920 * 1080;
/** The stage: what the screens lay out to, and how it is drawn in the window. */
export interface Stage {
  /** Width in stage pixels: 1920 or more on a TV or a desktop, 960 or more on a phone. */
  width: number;
  /** Height in stage pixels: 1080 or more on a TV or a desktop, 540 or more on a phone. */
  height: number;
  /** CSS pixels per stage pixel. */
  ratio: number;
  /** Device pixels per CSS pixel the canvas draws at. */
  pixelRatio: number;
}

/**
 * The stage's scale (CSS pixels per stage pixel) and size for a window `width` x `height` CSS pixels.
 * A TV or a desktop: the scale that fits 1920x1080, the side the window has to spare growing the
 * stage. A phone or a tablet (`touch`): {@link TOUCH_SCALE}, smaller when the window cannot hold
 * {@link TOUCH_MIN} at it (a phone held upright gets a stage 960 wide and as tall as it allows).
 */
export function stageFor(width: number, height: number, touch: boolean): { ratio: number; width: number; height: number } {
  const ratio = touch
    ? Math.min(TOUCH_SCALE, width / TOUCH_MIN.width, height / TOUCH_MIN.height)
    : Math.min(width / TV_STAGE.width, height / TV_STAGE.height);
  return { ratio, width: width / ratio, height: height / ratio };
}

/**
 * The canvas's device pixels per CSS pixel: the screen's (`dpr`); on a TV (`tv`) within
 * {@link TV_MAX_PIXELS}, never under 1; on a phone or a tablet at most {@link TOUCH_MAX_DPR} and
 * within {@link TOUCH_MAX_PIXELS}, so a large tablet does not hold a canvas of nine pixels per CSS
 * pixel. A pinched page draws more: `zoomedPixelRatio` (`@tv-ui/app/pixel-ratio`).
 */
export function pixelRatioFor(width: number, height: number, dpr: number, touch: boolean, tv = false): number {
  if (tv) return Math.max(1, Math.min(dpr, Math.sqrt(TV_MAX_PIXELS / (width * height))));
  if (!touch) return dpr;
  return Math.max(1, Math.min(dpr, TOUCH_MAX_DPR, Math.sqrt(TOUCH_MAX_PIXELS / (width * height))));
}

/**
 * The height a phone or a tablet always shows, in CSS pixels: the window's (`innerHeight`), at most
 * its small viewport (CSS `100svh`, the height left with the browser's toolbars out). A phone's
 * browser shows and hides its bars after the page loads (a first visit while the address bar
 * settles, a tap on the bottom toolbar), and a canvas laid out to the taller height has its last
 * row under the bar, where no scroll reaches it. A browser without `svh` reads `100vh`; outside a
 * browser, or before layout, `innerHeight`.
 */
export function shownHeight(): number {
  const root = typeof document == "object" && document.documentElement;
  if (!root || !root.appendChild) return innerHeight;
  const probe = document.createElement("div");
  // vh first: a browser without svh keeps it.
  probe.style.cssText = "position:fixed;height:100vh;height:100svh";
  root.appendChild(probe);
  const small = probe.offsetHeight;
  root.removeChild(probe);
  return Math.min(innerHeight, small || innerHeight);
}

/** Options for {@link createStage}. */
export interface StageOptions {
  /**
   * Uses 1:1 CSS pixels (`ratio: 1`, stage matches `innerWidth x innerHeight`) instead of scaling
   * against a 1920x1080 TV stage. Intended for desktop editor / productivity apps alongside
   * `desktopDarkTheme` / `desktopLightTheme`. Default `false`.
   */
  desktop?: boolean;
}

/**
 * The stage for this window, read once: a TV never resizes, so nothing tracks it (a desktop or a
 * phone starts again at a new size, see `setupBrowser`, or tracks live resizes via
 * `createViewport`). On a phone or a tablet its height is {@link shownHeight}: the browser's bars
 * never cover its bottom. Outside a browser, 1920x1080 at 1.
 */
export function createStage(options: StageOptions = {}): Stage {
  if (typeof innerWidth !== "number") return { ...TV_STAGE, ratio: 1, pixelRatio: 1 };
  if (options.desktop) return { width: innerWidth, height: innerHeight, ratio: 1, pixelRatio: devicePixelRatio || 1 };
  const touch = isTouch();
  // A phone's bars come and go: the stage is as tall as the window shows with them out.
  const height = touch ? shownHeight() : innerHeight;
  return { ...stageFor(innerWidth, height, touch), pixelRatio: pixelRatioFor(innerWidth, height, devicePixelRatio || 1, touch, isTV()) };
}

/**
 * This window's stage, read once when the module first loads (see {@link createStage}): the size
 * the screens lay out to, which the renderer's start draws at. Blocks read the same size through
 * `useViewport`.
 */
export const stage: Stage = createStage();
