import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Focusable } from "@tv-ui/base";
import { AppFrame } from "./frame";

test("Back, Escape and Backspace that no screen took reach onBack; false lets the key go on to the platform", async () => {
  let result = true;
  const onBack = vi.fn(() => result);
  const { root, host } = await mount(() => (
    <AppFrame onBack={onBack} scrollBar={null}>
      <Focusable label="Play" width={100} height={100} autofocus />
    </AppFrame>
  ));
  await Promise.resolve();
  expect(root.get("width")).toBe(1920);
  expect(host.keyDown("Back")).toBe(true);
  expect(host.keyDown("Escape")).toBe(true);
  expect(host.keyDown("Backspace")).toBe(true);
  expect(onBack).toHaveBeenCalledTimes(3);
  result = false;
  expect(host.keyDown("Back")).toBe(false);
  expect(onBack).toHaveBeenCalledTimes(4);
});

test("the frame is the theme's background, and draws none with seeThrough", async () => {
  const { root } = await mount(() => <AppFrame scrollBar={null} />);
  expect(root.get("color")).toBeTruthy();
  const see = await mount(() => <AppFrame scrollBar={null} seeThrough />);
  expect(see.root.get("color")).toBeUndefined();
});
