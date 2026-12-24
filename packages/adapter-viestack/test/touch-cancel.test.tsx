import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { Box, useHost } from "@tv-ui/base";
import { render, type Stage } from "../src";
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
