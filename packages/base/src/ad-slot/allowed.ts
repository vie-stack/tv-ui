// Where an AdSlot loads web ads by default: a web page in a browser, never a TV, and never an app's
// own shell (a desktop or phone app that shows the app in a webview), where a web ad script is usually
// against the store's or the network's rules.
import { globalScope } from "@tv-ui/core";

// The user agents of TVs and set-top boxes, as @tv-ui/app's `isTV` reads them.
const TV = /Web0S|webOS|Tizen|SMART-TV|SmartTV|HbbTV|VIDAA|AFT[A-Z]|CrKey|Android TV/i;

/** Whether the page runs on a TV or a set-top box, told by its user agent. */
export function isTVBrowser(): boolean {
  return typeof navigator !== "undefined" && TV.test(navigator.userAgent || "");
}

/**
 * Whether the page runs in an app's own shell rather than a browser: a Tauri app (desktop or phone),
 * a Capacitor or Cordova app, or an Android webview (`; wv)` in its user agent).
 */
export function isAppShell(): boolean {
  const g = globalScope as unknown as Record<string, unknown> & { location?: Location; Capacitor?: { isNativePlatform?: () => boolean } };
  if (g.__TAURI_INTERNALS__ || g.__TAURI__ || g.cordova || g.Capacitor?.isNativePlatform?.()) return true;
  const protocol = g.location?.protocol ?? "";
  if (/^(tauri|capacitor|ionic|file):$/.test(protocol) || (g.location?.hostname ?? "").startsWith("tauri.")) return true;
  return typeof navigator !== "undefined" && /; wv\)/.test(navigator.userAgent || "");
}

/**
 * Whether web ads load here by default: a page in a browser (it has a document), on no TV and in no
 * app shell. An AdSlot's `enabled` overrides it.
 */
export function adsAllowed(): boolean {
  return !!globalScope.document?.createElement && !isTVBrowser() && !isAppShell();
}
