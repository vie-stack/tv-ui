// What kind of device the page runs on, read from the browser's own globals once per call.

// The user agents of TVs and set-top boxes: a mouse there is a pointer remote, not a desktop.
const TV = /Web0S|webOS|Tizen|SMART-TV|SmartTV|HbbTV|VIDAA|AFT[A-Z]|CrKey|Android TV/i;

/** The least short side of a tablet's screen, in CSS pixels: a smaller screen is a phone's. */
const TABLET_SIDE = 600;

const media = (query: string) => typeof matchMedia === "function" && matchMedia(query).matches;

/** A TV or a set-top box, told by its user agent: a mouse there is a pointer remote. */
export const isTV = (): boolean => typeof navigator !== "undefined" && TV.test(navigator.userAgent);

/**
 * A phone or a tablet, on something that is not a TV: its main pointer is a finger (`pointer: coarse`),
 * or it has touch points and either nothing that hovers or a phone's screen (a short side under 600 CSS
 * pixels). The main pointer alone is not enough: Android calls a touch screen that also takes a stylus a
 * fine pointer. A laptop with a touch screen has a mouse or a trackpad that hovers, and a larger screen.
 */
export function isTouch(): boolean {
  if (typeof navigator === "undefined" || isTV()) return false;
  if (media("(pointer: coarse)")) return true;
  if (!((navigator.maxTouchPoints ?? 0) > 0) || typeof matchMedia !== "function") return false;
  return !media("(hover: hover)") || (typeof screen !== "undefined" && Math.min(screen.width, screen.height) < TABLET_SIDE);
}
