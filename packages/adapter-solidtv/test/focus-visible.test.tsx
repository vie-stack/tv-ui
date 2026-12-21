// The focus-visible extension: the mouse, the wheel or a finger hides the focused item's focus look
// and leaves the focus where it is; the next key shows it again, then moves on as keys do. Without the
// extension (a TV, or an app that does not add it), the look never hides.
import { expect, test, afterEach } from "vitest";
import type { ElementNode } from "@solidtv/solid";
import { Box, Button, List, extendAdapter, useHost, type HostAdapter } from "@tv-ui/base";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { createFocusVisible, focusVisible } from "../src/focus-visible";

let pointer: ReturnType<typeof mountWithPointer>;
afterEach(() => pointer.cleanup());

/** A row of three buttons, the first focused. */
async function row(adapter: HostAdapter) {
  let list!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={list} gap={0} width={1920} height={200}>
          {[0, 1, 2].map((i) => (
            <Button label={`Button ${i}`} x={i * 400} width={300} height={200} />
          ))}
        </List>
      </Box>
    ),
    {},
    adapter,
  );
  await pointer.focus(list.children[0] as ElementNode);
  return list.children as ElementNode[];
}

/** A key from the remote: the window hears it first (as a browser's key bubbles there), then the focus manager. */
async function press(key: string, keyCode: number) {
  const e = Object.assign(new Event("keydown"), { key, keyCode });
  Object.defineProperty(e, "isTrusted", { value: true });
  (pointer.window as EventTarget).dispatchEvent(e);
  await pointer.key(key, keyCode);
}

const shows = (node: ElementNode) => node.states.has("$focus");

test("moving the mouse hides the focus look and keeps the focus; a key shows it again and moves on", async () => {
  const [first, second] = await row(extendAdapter(solidtv, focusVisible));
  expect(shows(first!)).toBe(true);
  await pointer.move(1500, 900);
  expect(pointer.active()).toBe(first);
  expect(shows(first!)).toBe(false);
  await press("ArrowRight", 39);
  expect(pointer.active()).toBe(second);
  expect(shows(second!)).toBe(true);
  expect(shows(first!)).toBe(false);
});

test("the wheel hides the focus look too, and a key that moves nothing shows it where it is", async () => {
  const [first] = await row(extendAdapter(solidtv, focusVisible));
  await pointer.wheel(0, 120);
  expect(shows(first!)).toBe(false);
  await press("ArrowLeft", 37);
  expect(pointer.active()).toBe(first);
  expect(shows(first!)).toBe(true);
});

test("under the mouse, the focused item whose focus look is hidden takes the hover look as another does; a key shows its focus look alone", async () => {
  const [first, second] = await row(extendAdapter(solidtv, focusVisible));
  await pointer.move(150, 100);
  await pointer.move(160, 100);
  expect(shows(first!)).toBe(false);
  expect(first!.states.has("$hover")).toBe(true);
  await pointer.move(550, 100);
  expect(first!.states.has("$hover")).toBe(false);
  expect(second!.states.has("$hover")).toBe(true);
  await press("ArrowLeft", 37);
  expect(shows(first!)).toBe(true);
  expect(first!.states.has("$hover")).toBe(false);
  expect(second!.states.has("$hover")).toBe(false);
});

test("a click focuses what it hits without the focus look, and Shift alone keeps it hidden", async () => {
  const [, second] = await row(extendAdapter(solidtv, focusVisible));
  await pointer.click(550, 100);
  expect(pointer.active()).toBe(second);
  expect(shows(second!)).toBe(false);
  await press("Shift", 16);
  expect(shows(second!)).toBe(false);
  await press("Enter", 13);
  expect(shows(second!)).toBe(true);
});

test("without the extension (a TV), the mouse and the wheel never hide the focus look", async () => {
  const [first] = await row(solidtv);
  await pointer.move(1500, 900);
  await pointer.wheel(0, 120);
  expect(shows(first!)).toBe(true);
});

test("the adapter's focusVisible() follows it, for the looks components draw from their own focus state", async () => {
  const adapter = extendAdapter(solidtv, focusVisible);
  await row(adapter);
  expect(adapter.focusVisible?.()).toBe(true);
  await pointer.move(1500, 900);
  expect(adapter.focusVisible?.()).toBe(false);
  await press("ArrowRight", 39);
  expect(adapter.focusVisible?.()).toBe(true);
});

test("started from the pointer, the focus given at start shows no look until a key, and the app's setup never follows the focus", async () => {
  const adapter = extendAdapter(solidtv, createFocusVisible({ pointer: true }));
  let list!: ElementNode;
  let setups = 0;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        {(() => {
          // As the app's start does: the pointer turned on in a tracked setup, around the app.
          setups++;
          useHost().usePointer({});
          return (
            <List ref={list} gap={0} width={1920} height={200}>
              {[0, 1, 2].map((i) => (
                <Button label={`Button ${i}`} x={i * 400} width={300} height={200} />
              ))}
            </List>
          );
        })()}
      </Box>
    ),
    {},
    adapter,
  );
  const [first, second] = list.children as ElementNode[];
  await pointer.focus(first!);
  expect(pointer.active()).toBe(first);
  expect(shows(first!)).toBe(false);
  expect(adapter.focusVisible?.()).toBe(false);
  await pointer.focus(second!);
  expect(shows(second!)).toBe(false);
  await press("ArrowLeft", 37);
  expect(pointer.active()).toBe(first);
  expect(shows(first!)).toBe(true);
  expect(adapter.focusVisible?.()).toBe(true);
  expect(setups).toBe(1);
});
