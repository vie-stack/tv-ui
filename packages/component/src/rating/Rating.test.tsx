import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Rating } from "./Rating";

const c = darkTheme.colors;

test("items from the theme's scale, filled in primary on muted; focus shows the ring", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => <Rating autofocus label="Rate this film" defaultValue={2} onValueChange={onValueChange} />);
  await Promise.resolve();
  const size = darkTheme.typography.md.lineHeight;
  expect(root.children).toHaveLength(5);
  expect(root.children[0]!.get("width")).toBe(size);
  expect(root.children[0]!.children[0]!.kind).toBe("image");
  expect(root.children[0]!.children[0]!.get("color")).toBe(c.muted);
  expect(root.children[0]!.children[1]!.get("color")).toBe(c.primary);
  expect(root.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: -1 });
  host.keyDown("ArrowRight");
  expect(onValueChange).toHaveBeenLastCalledWith(3);
});

test("sizes, a number size, and a color of its own", async () => {
  const { root } = await mount(() => <Rating size="lg" color="#facc15ff" defaultValue={5} />);
  expect(root.children[0]!.get("width")).toBe(darkTheme.typography.lg.lineHeight);
  expect(root.children[4]!.children[1]!.get("color")).toBe("#facc15ff");
  const { root: n } = await mount(() => <Rating size={24} readOnly defaultValue={1} />);
  expect(n.children[0]!.get("width")).toBe(24);
  expect(n.focusable).toBe(false);
});
