// Back on every platform an app runs on, as one path: the remote's Back key (webOS 461, Tizen 10009,
// Android's Back sent as Escape by a phone shell), Escape and Backspace, the browser's Back (a button,
// a gesture, a shortcut: `popstate`), the mouse's back button and the desktop's Back shortcuts all reach
// the app as one Escape key on the focus path, so an open layer (a dialog, a menu, a viewer) closes
// first, then the screen goes back, and on the first screen a TV's app exits. `createNavigation`'s
// frame wires it (./router); nothing here runs per frame.
import { isEditingText } from "@tv-ui/base";
import { globalScope } from "@tv-ui/core";

/** The platform APIs `exitApp` reaches, where they exist. */
interface PlatformGlobals {
  webOS?: { platformBack?: () => void };
  PalmSystem?: { platformBack?: () => void };
  tizen?: {
    application?: { getCurrentApplication?: () => { exit?: () => void } };
  };
}

/**
 * Whether {@link exitApp} can leave the app here: LG webOS or Samsung Tizen. The exit confirmation
 * shows only where it can (a browser's Back on the first screen leaves the page, unasked).
 */
export function canExit(): boolean {
  const g = globalScope as PlatformGlobals;
  return !!(g.webOS?.platformBack || g.PalmSystem?.platformBack || g.tizen?.application?.getCurrentApplication);
}

/**
 * Leaves the app the way its platform does on Back from the first screen: LG webOS goes back to where
 * the app was opened from (`webOS.platformBack()`, or `PalmSystem.platformBack()` without webOSTV.js),
 * Samsung Tizen exits (`tizen.application.getCurrentApplication().exit()`). Returns `false` on any other
 * platform (a browser, a desktop or a phone app, whose shell closes it when the key is left unhandled).
 */
export function exitApp(): boolean {
  const g = globalScope as PlatformGlobals;
  const webos = g.webOS?.platformBack ? g.webOS : g.PalmSystem;
  try {
    if (webos?.platformBack) {
      webos.platformBack();
      return true;
    }
    const app = g.tizen?.application?.getCurrentApplication?.();
    if (app?.exit) {
      app.exit();
      return true;
    }
  } catch {
    // A platform that refuses: the key goes on as unhandled.
  }
  return false;
}

/**
 * Sends Back down the focus path as an Escape key (the key a phone shell sends for Android's Back),
 * on the document, where every adapter hears keys. Returns whether something took it (the adapter
 * default-prevents a key a handler consumed): a layer that closed, a screen, the frame going back.
 */
export function sendBack(): boolean {
  const doc = globalScope.document as Document | undefined;
  if (!doc?.dispatchEvent) return false;
  const init = {
    key: "Escape",
    code: "Escape",
    keyCode: 27,
    which: 27,
    bubbles: true,
    cancelable: true,
  };
  const Keyboard = (globalScope as { KeyboardEvent?: typeof KeyboardEvent })
    .KeyboardEvent;
  const e: Event = Keyboard
    ? new Keyboard("keydown", init as KeyboardEventInit)
    : new Event("keydown", init);
  // Old engines (webOS 3.x) drop key and keyCode from the init dict.
  for (const name of ["key", "keyCode", "which"] as const)
    if ((e as unknown as Record<string, unknown>)[name] !== init[name])
      Object.defineProperty(e, name, { value: init[name] });
  doc.dispatchEvent(e);
  return e.defaultPrevented;
}

/** What {@link listenBackButtons} hears. */
export interface BackButtonOptions {
  /** The mouse's back button (button 3, XButton1). Default `true`. */
  mouse?: boolean;
  /** The desktop's Back shortcuts: Alt+Left, and Cmd+[ and Cmd+Left on a Mac; never while text is being typed. Default `true`. */
  shortcuts?: boolean;
}

const isMac = () =>
  typeof navigator !== "undefined" &&
  /Mac/.test(navigator.platform ?? "") &&
  !/iPhone|iPad/.test(navigator.userAgent ?? "");

/** Whether a key is the desktop's Back shortcut: Alt+Left, or Cmd+[ and Cmd+Left on a Mac. */
export function isBackShortcut(
  e: Pick<KeyboardEvent, "key" | "altKey" | "metaKey" | "ctrlKey" | "shiftKey">,
  mac: boolean = isMac(),
): boolean {
  if (e.ctrlKey || e.shiftKey) return false;
  if (mac)
    return e.metaKey && !e.altKey && (e.key === "[" || e.key === "ArrowLeft");
  return e.altKey && !e.metaKey && e.key === "ArrowLeft";
}

/**
 * Listens for the mouse's back button and the desktop's Back shortcuts on the window and calls `back`
 * for each, with the browser's own Back for them prevented: a desktop app (no browser bar, a webview
 * that may not go back) goes back the same as a browser tab. Returns the function that stops it.
 */
export function listenBackButtons(
  back: () => void,
  options: BackButtonOptions = {},
): () => void {
  const win = globalScope.window as Window | undefined;
  if (!win?.addEventListener) return () => {};
  const stops: (() => void)[] = [];
  const listen = (type: string, fn: (e: Event) => void, capture: boolean) => {
    win.addEventListener(type, fn, capture);
    stops.push(() => win.removeEventListener(type, fn, capture));
  };
  if (options.mouse !== false) {
    // The browser goes back on the button's release: prevented there (and on its press, for engines that go on it).
    listen(
      "mousedown",
      (e) => void ((e as MouseEvent).button === 3 && e.preventDefault()),
      true,
    );
    listen(
      "mouseup",
      (e) => {
        if ((e as MouseEvent).button !== 3) return;
        e.preventDefault();
        back();
      },
      true,
    );
  }
  if (options.shortcuts !== false) {
    const mac = isMac();
    listen(
      "keydown",
      (e) => {
        if (!isBackShortcut(e as KeyboardEvent, mac) || isEditingText()) return;
        e.preventDefault();
        e.stopPropagation();
        back();
      },
      true,
    );
  }
  return () => {
    for (const stop of stops) stop();
  };
}
