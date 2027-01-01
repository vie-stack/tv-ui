// The pointer in a browser without pointer events (LG webOS 4, Chrome 53): the mouse's events drive it. In
// one that has them, the mouse events it sends beside them do nothing more.
import { afterEach, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { Box, Button, Focusable, useHost } from "@tv-ui/base";
import { Link } from "@tv-ui/base/link";
import { metaOf, render, type Stage } from "../src";
import { hover } from "../src/hover";
import { hoverFocus } from "../src/hover-focus";
import { internalOf } from "../src/kit";
import { links } from "../src/links";
import { headlessStage } from "./harness";

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  dispose = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Mounts a button (0 to 200), a surface that takes its presses (300 to 500) and a link (600 to 800), all 100 tall. */
function mount(pointerEvents: boolean) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const canvas = Object.assign(new EventTarget(), {
    tagName: "CANVAS",
    style: { cursor: "", touchAction: "" } as Record<string, string>,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    setPointerCapture() {},
  });
  const win = Object.assign(new EventTarget(), { open: vi.fn() });
  vi.stubGlobal("window", win);
  vi.stubGlobal("open", win.open);
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("PointerEvent", pointerEvents ? Event : undefined);
  const heard = { press: vi.fn(), hover: vi.fn(), down: vi.fn(() => true), move: vi.fn(() => true), up: vi.fn() };
  const stage: Stage = { ...headlessStage(), canvas: canvas as unknown as HTMLCanvasElement, addTicker: () => () => {}, onFrame: () => () => {} };
  const adapter = render(
    () => {
      useHost().usePointer({});
      return (
        <Box width={1920} height={1080}>
          <Button label="Play" width={200} height={100} onPress={heard.press} onHover={heard.hover} />
          <Focusable label="Field" x={300} width={200} height={100} onPointerDown={heard.down} onPointerMove={heard.move} onPointerUp={heard.up} />
          <Link label="Docs" x={600} width={200} height={100} href="https://example.test/doc" />
        </Box>
      );
    },
    stage,
    { animate: false, extensions: [hover, links, hoverFocus] },
  );
  let on = true;
  const stop = () => {
    if (on) adapter.dispose();
    on = false;
  };
  dispose = stop;
  flush();
  adapter.flushLayout();
  /** An event as the browser sends it to the canvas, then, as it bubbles, to the window; `outside`, past the canvas, to the window alone. */
  const send = (type: string, x: number, y: number, init: object = {}, outside = false) => {
    const make = () => Object.assign(new Event(type, { cancelable: true }), { clientX: x, clientY: y, button: 0, buttons: 0, ...init });
    const e = make();
    if (!outside) canvas.dispatchEvent(e);
    if (type !== "mouseleave") win.dispatchEvent(make());
    flush();
    return e;
  };
  return { adapter, canvas, heard, send, stop, open: win.open };
}

test("without pointer events a mouse hovers, sets the cursor and presses once per click", () => {
  const { canvas, heard, send } = mount(false);
  send("mousemove", 50, 50);
  vi.advanceTimersByTime(200);
  expect(heard.hover).toHaveBeenCalledTimes(1);
  expect(canvas.style.cursor).toBe("pointer");
  for (const clicks of [1, 2]) {
    send("mousedown", 50, 50, { buttons: 1 });
    send("mouseup", 50, 50);
    send("click", 50, 50);
    expect(heard.press).toHaveBeenCalledTimes(clicks);
  }
  send("mouseleave", 50, 0);
  expect(heard.hover).toHaveBeenLastCalledWith(null);
  expect(canvas.style.cursor).toBe("");
});

test("without pointer events a press is followed past the canvas until its own button comes up, each move heard once", () => {
  const { heard, send } = mount(false);
  expect(send("mousedown", 350, 50, { buttons: 1 }).defaultPrevented).toBe(true);
  expect(heard.down).toHaveBeenCalledTimes(1);
  send("mousemove", 360, 50, { buttons: 1 });
  expect(heard.move).toHaveBeenCalledTimes(1);
  send("mousemove", 360, 2000, { buttons: 1 }, true);
  expect(heard.move).toHaveBeenCalledTimes(2);
  send("mouseup", 360, 2000, { button: 2, buttons: 1 }, true);
  expect(heard.up).not.toHaveBeenCalled();
  send("mouseup", 360, 2000, {}, true);
  expect(heard.up).toHaveBeenCalledTimes(1);
  // With no press under way, what happens beside the canvas is the page's.
  send("mousemove", 50, 50, {}, true);
  expect(heard.hover).not.toHaveBeenCalled();
  send("mouseup", 50, 50, {}, true);
  expect(heard.up).toHaveBeenCalledTimes(1);
});

test("without pointer events Ctrl and a click still opens a link in a new tab, and presses nothing", () => {
  const { send, open } = mount(false);
  send("mousedown", 650, 50, { buttons: 1, ctrlKey: true });
  send("mouseup", 650, 50, { ctrlKey: true });
  expect(open).toHaveBeenCalledTimes(1);
});

test("without pointer events hoverFocus follows the mouse", () => {
  const { adapter, send } = mount(false);
  send("mousemove", 1000, 500);
  send("mousemove", 50, 50);
  const k = internalOf(adapter);
  expect(metaOf(k.focused()!)?.props.label).toBe("Play");
});

test("with pointer events the mouse's own do nothing more: one press, one move", () => {
  const { heard, send } = mount(true);
  const both = (kind: string, x: number, init: object) => {
    send(`pointer${kind}`, x, 50, { pointerId: 1, pointerType: "mouse", isPrimary: true, ...init });
    send(`mouse${kind}`, x, 50, init);
  };
  both("down", 50, { buttons: 1 });
  both("up", 50, {});
  send("click", 50, 50);
  expect(heard.press).toHaveBeenCalledTimes(1);
  both("down", 350, { buttons: 1 });
  both("move", 360, { buttons: 1 });
  both("up", 360, {});
  expect([heard.down, heard.move, heard.up].map((fn) => fn.mock.calls.length)).toEqual([1, 1, 1]);
});

test("without pointer events nothing is heard once the app is gone", () => {
  const { heard, send, stop } = mount(false);
  stop();
  send("mousedown", 50, 50, { buttons: 1 });
  send("mouseup", 50, 50);
  expect(heard.press).not.toHaveBeenCalled();
});
