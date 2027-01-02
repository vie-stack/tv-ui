import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { Box, Button, List, useHost } from "@tv-ui/base";
import { render, type Stage } from "../src";
import { dragScroll } from "../src/drag-scroll";
import { gestureDebug } from "../src/gesture-debug";
import { scroll } from "../src/scroll";
import { touch } from "../src/touch";
import { headlessStage } from "./harness";

test("touch keeps a finger's moves from the browser, which would cancel the pointer for a gesture of its own", () => {
  const canvas = Object.assign(new EventTarget(), {
    tagName: "CANVAS",
    style: { cursor: "", touchAction: "" } as Record<string, string>,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    setPointerCapture() {},
  });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", new EventTarget());
  const stage: Stage = { ...headlessStage(), canvas: canvas as unknown as HTMLCanvasElement, addTicker: () => () => {}, onFrame: () => () => {} };
  const ui = () => {
    useHost().usePointer({});
    return <Box width={1920} height={1080} />;
  };
  const prevented = (type: string) => {
    const e = new Event(type, { cancelable: true });
    canvas.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const adapter = render(ui, stage, { animate: false, extensions: [touch] });
  try {
    flush();
    expect(canvas.style.touchAction).toBe("none");
    expect(prevented("touchmove")).toBe(true);
    // Its start stays the browser's: a tap still sends its click.
    expect(prevented("touchstart")).toBe(false);
  } finally {
    adapter.dispose();
    vi.unstubAllGlobals();
  }
});

test("gestureDebug writes the fingers, the layer that took a press, its axis and the last events, takes no press itself, and goes with the app", () => {
  // The window's capture listeners hear an event before the canvas does, its own after.
  const early = new EventTarget();
  const late = new EventTarget();
  const of = (o?: { capture?: boolean } | boolean) => (typeof o === "object" && o.capture ? early : late);
  const canvas = Object.assign(new EventTarget(), {
    tagName: "CANVAS",
    nodeName: "CANVAS",
    style: { cursor: "", touchAction: "" } as Record<string, string>,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    setPointerCapture() {},
  });
  const box = { style: {} as Record<string, string>, textContent: "", setAttribute() {}, removed: false, remove: () => void (box.removed = true) };
  let tick: ((now: number) => void) | undefined;
  vi.stubGlobal("window", {
    innerWidth: 1920,
    innerHeight: 1080,
    addEventListener: (type: string, fn: EventListener, o?: AddEventListenerOptions) => of(o).addEventListener(type, fn),
    removeEventListener: (type: string, fn: EventListener, o?: AddEventListenerOptions) => of(o).removeEventListener(type, fn),
  });
  vi.stubGlobal("document", Object.assign(new EventTarget(), { createElement: () => box, body: { appendChild() {} } }));
  vi.stubGlobal("PointerEvent", Event);
  vi.stubGlobal("requestAnimationFrame", (fn: (now: number) => void) => ((tick = fn), 1));
  vi.stubGlobal("cancelAnimationFrame", () => (tick = undefined));
  const tickers: ((time: number) => unknown)[] = [];
  const stage: Stage = { ...headlessStage(), canvas: canvas as unknown as HTMLCanvasElement, addTicker: (t) => (tickers.push(t), () => void tickers.splice(tickers.indexOf(t), 1)), onFrame: () => () => {} };
  const send = (type: string, x: number, y: number) => {
    for (const to of [early, canvas, late])
      to.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, button: 0, buttons: 1 }));
  };
  let pressed = 0;
  const ui = () => {
    useHost().usePointer({});
    return (
      <List orientation="vertical" width={1920} height={4000}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Button label={`Row ${i}`} width={1920} height={800} onPress={() => pressed++} />
        ))}
      </List>
    );
  };
  const adapter = render(ui, stage, { animate: false, extensions: [gestureDebug({ events: 4, note: "build 1" }), scroll, dragScroll, touch] });
  const read = () => {
    tick?.(performance.now());
    return box.textContent;
  };
  try {
    flush();
    adapter.flushLayout();
    expect(read()).toContain("build 1 1920x1080");
    expect(box.style.pointerEvents).toBe("none");
    send("pointerdown", 900, 900);
    expect(read()).toMatch(/fingers +7@900,900/);
    for (let i = 1; i <= 5; i++) {
      send("pointermove", 900, 900 - i * 20);
      late.dispatchEvent(Object.assign(new Event("touchmove", { cancelable: true }), { touches: [{}], changedTouches: [{ clientX: 900, clientY: 900 - i * 20 }] }));
    }
    for (const later of [50, 66, 82]) for (const t of [...tickers]) t(performance.now() + later);
    expect(read()).toMatch(/owner +press - +move drag +lock vertical/);
    expect(read()).toMatch(/moving +V 1920x4000/);
    expect(read()).toMatch(/p\.move 7\* x5 900,800 > drag/);
    expect(read()).toMatch(/t\.move 1 x5 900,800/);
    send("pointerup", 900, 800);
    expect(read()).toMatch(/fingers +none/);
    expect(read().split("\n").filter((line) => /^\d+\.\d\d /.test(line)).length).toBeLessThanOrEqual(4);
    // The glide runs out, and a tap presses what is under it.
    for (let later = 100; later < 6000; later += 16) for (const t of [...tickers]) t(performance.now() + later);
    send("pointerdown", 900, 500);
    send("pointerup", 900, 500);
    expect(pressed).toBe(1);
  } finally {
    adapter.dispose();
    vi.unstubAllGlobals();
  }
  expect(box.removed).toBe(true);
});
