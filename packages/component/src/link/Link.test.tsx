import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { usePointer } from "@tv-ui/base";
import { focusRing, hoverFill, noRing } from "@tv-ui/core";
import { darkTheme } from "../theme";
import { Link, linkBleed, linkReach } from "./Link";

test("a link: its text over a line in the foreground color, announced as a link, its text what is copied", async () => {
  const { root } = await mount(() => <Link href="/help">Help center</Link>);
  expect(root.kind).toBe("focusable");
  expect(root.label).toBe("Help center, link");
  expect(root.props.href).toBe("/help");
  const bleed = root.children[0]!;
  expect(bleed.get("border")).toEqual(noRing(darkTheme));
  const text = root.find((n) => n.kind === "text")!;
  expect(text.text).toBe("Help center");
  expect(text.props.color).toBe(darkTheme.colors.foreground);
  expect(text.props.fontSize).toBe(darkTheme.typography.md.fontSize);
  const line = root.find((n) => n.kind === "box" && n.props.height === 2)!;
  expect(line.props.color).toBe(darkTheme.colors.foreground);
});

test("focus is the outer ring, never a scale; underline off draws no line", async () => {
  const onPress = vi.fn(() => true);
  const { root, host } = await mount(() => (
    <Link href="/help" size="sm" underline={false} onPress={onPress}>
      Help
    </Link>
  ));
  root.focus();
  expect(root.get("scale")).toBe(1);
  expect(root.get("border")).toBeUndefined();
  expect(root.children[0]!.get("border")).toEqual(focusRing(darkTheme));
  expect(root.find((n) => n.kind === "box" && n.props.height === 2)).toBeUndefined();
  expect(root.find((n) => n.kind === "text")!.props.fontSize).toBe(darkTheme.typography.sm.fontSize);
  host.key("enter");
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("its box is its text's, flush with the text around it; hover, press and the ring reach past it", async () => {
  const { root } = await mount(() => <Link href="/help">Help center</Link>);
  const text = root.find((n) => n.kind === "text")!;
  const line = root.find((n) => n.kind === "box" && n.props.height === 2)!;
  const bleed = root.children[0]!;
  const width = root.props.width as number;
  expect(text.props.x ?? 0).toBe(0);
  expect(line.props.x ?? 0).toBe(0);
  expect(line.props.width).toBe(width);
  // The fill behind the text: linkBleed wider on each side, the ring outside it, the link's own box clear.
  expect(bleed.props.x).toBe(-linkBleed(darkTheme));
  expect(bleed.props.width).toBe(width + 2 * linkBleed(darkTheme));
  // No pointer: the link carries no hover look at all.
  expect(bleed.props.style.$hover).toBeUndefined();
  expect(root.props.style.$hover).toEqual({});
  expect(root.props.style.$active).toEqual({});
  expect(root.props.forwardStates).toBe(true);
  expect(linkReach(darkTheme)).toBe(linkBleed(darkTheme) + (darkTheme.focus.ringOffset ?? 3) + darkTheme.focus.ringWidth);
});

test("with the pointer on, the hover look is on the box behind the text, not on the link's own box", async () => {
  const Pointer = () => {
    usePointer();
    return null;
  };
  const { root } = await mount(() => (
    <>
      <Pointer />
      <Link href="/help">Help center</Link>
    </>
  ));
  const link = root.find((n) => n.kind === "focusable")!;
  expect(link.children[0]!.props.style.$hover).toEqual(hoverFill({}, darkTheme).$hover);
  expect(link.props.style.$hover).toEqual({});
});
