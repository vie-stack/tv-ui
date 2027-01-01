import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { Box, externalTarget, useHost } from "@tv-ui/base";
import { Link } from "@tv-ui/base/link";
import { render, type Stage } from "../src";
import { links } from "../src/links";
import { headlessStage } from "./harness";

test("links ignores events targeting external DOM elements when ignoreTarget is set", async () => {
  const open = vi.fn();
  vi.stubGlobal("open", open);
  const canvas = Object.assign(new EventTarget(), {
    tagName: "CANVAS",
    style: { cursor: "", touchAction: "" } as Record<string, string>,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1920, height: 1080 }),
    setPointerCapture() {},
  });
  const doc = new EventTarget();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("PointerEvent", Event);
  vi.stubGlobal("document", doc);
  const stage: Stage = {
    ...headlessStage(),
    canvas: canvas as unknown as HTMLCanvasElement,
    addTicker: () => () => {},
    onFrame: () => () => {},
  };
  let linkNode: unknown;
  const adapter = render(
    () => {
      const host = useHost();
      host.usePointer({ ignoreTarget: externalTarget() });
      return (
        <Box width={1920} height={1080}>
          <Link ref={(n) => (linkNode = n)} href="https://example.test/doc" label="Docs" x={0} y={0} width={200} height={60} onContextMenu={() => true} />
        </Box>
      );
    },
    stage,
    { animate: false, extensions: [links], ignoreTarget: externalTarget() },
  );
  try {
    flush();
    adapter.flushLayout();
    adapter.focus(linkNode as any);
    flush();

    const externalTarget = { tagName: "DIV", closest: (s: string) => (s === "[data-tv-ui-ignore]" ? {} : null), hasAttribute: () => false };

    // Ctrl+pointerdown/up and middle-click auxclick targeting an external DOM element must NOT open the canvas link.
    const ctrlDown = Object.assign(new Event("pointerdown", { cancelable: true }), {
      clientX: 50,
      clientY: 20,
      button: 0,
      buttons: 1,
      pointerId: 1,
      pointerType: "mouse",
      ctrlKey: true,
    });
    Object.defineProperty(ctrlDown, "target", { value: externalTarget });
    canvas.dispatchEvent(ctrlDown);
    const ctrlUp = Object.assign(new Event("pointerup", { cancelable: true }), {
      clientX: 50,
      clientY: 20,
      button: 0,
      buttons: 0,
      pointerId: 1,
      pointerType: "mouse",
      ctrlKey: true,
    });
    Object.defineProperty(ctrlUp, "target", { value: externalTarget });
    canvas.dispatchEvent(ctrlUp);
    const auxClick = Object.assign(new Event("auxclick", { cancelable: true }), {
      clientX: 50,
      clientY: 20,
      button: 1,
    });
    Object.defineProperty(auxClick, "target", { value: externalTarget });
    canvas.dispatchEvent(auxClick);
    expect(open).not.toHaveBeenCalled();
    expect(ctrlDown.defaultPrevented).toBe(false);
    expect(auxClick.defaultPrevented).toBe(false);

    // Enter keydown targeting an external DOM editor must NOT be captured by holdLinkKey.
    const enter = Object.assign(new Event("keydown", { cancelable: true }), { key: "Enter", keyCode: 13 });
    Object.defineProperty(enter, "target", { value: externalTarget });
    Object.defineProperty(enter, "isTrusted", { value: true });
    doc.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
  } finally {
    adapter.dispose();
    vi.unstubAllGlobals();
  }
});
