import { afterEach, expect, test, vi } from "vitest";
import { canExit, exitApp, isBackShortcut, listenBackButtons, sendBack } from "./back";

afterEach(() => vi.unstubAllGlobals());

test("canExit: only where exitApp can leave the app (webOS, Tizen)", () => {
  expect(canExit()).toBe(false);
  vi.stubGlobal("PalmSystem", { platformBack() {} });
  expect(canExit()).toBe(true);
  vi.unstubAllGlobals();
  vi.stubGlobal("tizen", { application: { getCurrentApplication: () => ({}) } });
  expect(canExit()).toBe(true);
});

test("exitApp: LG webOS goes back to where the app was opened from, Samsung Tizen exits, anywhere else it does nothing", () => {
  expect(exitApp()).toBe(false);
  const platformBack = vi.fn();
  vi.stubGlobal("PalmSystem", { platformBack });
  expect(exitApp()).toBe(true);
  expect(platformBack).toHaveBeenCalledTimes(1);
  // webOSTV.js's own, when the app loads it.
  const webOSBack = vi.fn();
  vi.stubGlobal("webOS", { platformBack: webOSBack });
  expect(exitApp()).toBe(true);
  expect(webOSBack).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
  const exit = vi.fn();
  vi.stubGlobal("tizen", {
    application: { getCurrentApplication: () => ({ exit }) },
  });
  expect(exitApp()).toBe(true);
  expect(exit).toHaveBeenCalledTimes(1);
  // A platform that refuses leaves the key unhandled.
  vi.stubGlobal("tizen", {
    application: {
      getCurrentApplication: () => ({
        exit: () => {
          throw new Error("no");
        },
      }),
    },
  });
  expect(exitApp()).toBe(false);
});

test("isBackShortcut: Alt+Left; on a Mac Cmd+[ and Cmd+Left; never with Ctrl or Shift", () => {
  const key = (
    key: string,
    mods: Partial<
      Record<"altKey" | "metaKey" | "ctrlKey" | "shiftKey", boolean>
    > = {},
  ) => ({
    key,
    altKey: false,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    ...mods,
  });
  expect(isBackShortcut(key("ArrowLeft", { altKey: true }), false)).toBe(true);
  expect(isBackShortcut(key("ArrowLeft"), false)).toBe(false);
  expect(
    isBackShortcut(key("ArrowLeft", { altKey: true, shiftKey: true }), false),
  ).toBe(false);
  expect(isBackShortcut(key("[", { metaKey: true }), false)).toBe(false);
  expect(isBackShortcut(key("[", { metaKey: true }), true)).toBe(true);
  expect(isBackShortcut(key("ArrowLeft", { metaKey: true }), true)).toBe(true);
  // Option+Left moves by a word on a Mac.
  expect(isBackShortcut(key("ArrowLeft", { altKey: true }), true)).toBe(false);
  expect(isBackShortcut(key("[", { metaKey: true, ctrlKey: true }), true)).toBe(
    false,
  );
});

/** A window that keeps its listeners by type, function and phase, as a browser does (Node's EventTarget does not remove a capture listener). */
class Target {
  private all: { type: string; fn: (e: Event) => void; capture: boolean }[] =
    [];
  addEventListener(
    type: string,
    fn: (e: Event) => void,
    options?: boolean | { capture?: boolean },
  ) {
    this.all.push({
      type,
      fn,
      capture: typeof options === "boolean" ? options : !!options?.capture,
    });
  }
  removeEventListener(
    type: string,
    fn: (e: Event) => void,
    options?: boolean | { capture?: boolean },
  ) {
    const capture = typeof options === "boolean" ? options : !!options?.capture;
    this.all = this.all.filter(
      (l) => !(l.type === type && l.fn === fn && l.capture === capture),
    );
  }
  dispatchEvent(e: Event) {
    for (const l of this.all.filter((l) => l.type === e.type)) l.fn(e);
    return !e.defaultPrevented;
  }
}

const stubWindow = (active: unknown = null) => {
  const win = new Target();
  vi.stubGlobal("window", win);
  vi.stubGlobal(
    "document",
    Object.assign(new EventTarget(), { activeElement: active }),
  );
  vi.stubGlobal("navigator", { platform: "Win32", userAgent: "" });
  return win;
};

test("listenBackButtons: the mouse's back button and Alt+Left call back with the browser's own Back prevented; the forward button, other keys and keys typed in a field do not", () => {
  const win = stubWindow();
  const back = vi.fn();
  const stop = listenBackButtons(back);
  const mouse = (type: string, button: number) => {
    const e = Object.assign(new Event(type, { cancelable: true }), { button });
    win.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect(mouse("mousedown", 3)).toBe(true);
  expect(back).not.toHaveBeenCalled();
  expect(mouse("mouseup", 3)).toBe(true);
  expect(back).toHaveBeenCalledTimes(1);
  expect(mouse("mouseup", 4)).toBe(false);
  expect(mouse("mouseup", 0)).toBe(false);
  const key = (key: string, altKey: boolean) => {
    const e = Object.assign(new Event("keydown", { cancelable: true }), {
      key,
      altKey,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
    });
    win.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect(key("ArrowLeft", true)).toBe(true);
  expect(back).toHaveBeenCalledTimes(2);
  expect(key("ArrowLeft", false)).toBe(false);
  expect(back).toHaveBeenCalledTimes(2);
  stop();
  expect(mouse("mouseup", 3)).toBe(false);
  expect(back).toHaveBeenCalledTimes(2);

  // Text being typed in a field keeps Alt+Left.
  stubWindow({ tagName: "INPUT" });
  const typed = vi.fn();
  const stopTyped = listenBackButtons(typed);
  const e = Object.assign(new Event("keydown", { cancelable: true }), {
    key: "ArrowLeft",
    altKey: true,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
  });
  (globalThis.window as unknown as EventTarget).dispatchEvent(e);
  expect(typed).not.toHaveBeenCalled();
  expect(e.defaultPrevented).toBe(false);
  stopTyped();

  // Each part can be left to the browser.
  const off = stubWindow();
  const none = vi.fn();
  const stopNone = listenBackButtons(none, { mouse: false, shortcuts: false });
  off.dispatchEvent(
    Object.assign(new Event("mouseup", { cancelable: true }), { button: 3 }),
  );
  expect(none).not.toHaveBeenCalled();
  stopNone();
});

test("sendBack: Escape down the document, cancelable; true when a handler took it", () => {
  const doc = new EventTarget();
  vi.stubGlobal("document", doc);
  let take = false;
  const seen: string[] = [];
  doc.addEventListener("keydown", (e) => {
    const k = e as KeyboardEvent;
    seen.push(`${k.key} ${k.keyCode}`);
    if (take) e.preventDefault();
  });
  expect(sendBack()).toBe(false);
  take = true;
  expect(sendBack()).toBe(true);
  expect(seen).toEqual(["Escape 27", "Escape 27"]);
});
