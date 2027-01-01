import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { withAlpha } from "@tv-ui/core";
import { darkTheme } from "../theme";
import { Skeleton, SkeletonText } from "./Skeleton";

const t = darkTheme;

test("shapes: a block, a circle and a line of text", async () => {
  const rect = await mount(() => <Skeleton width={320} height={180} />);
  expect(rect.root.get("color")).toBe(t.colors.secondary);
  expect(rect.root.get("radius")).toBe(t.radius.md);
  const circle = await mount(() => <Skeleton shape="circle" width={96} />);
  expect(circle.root.get("height")).toBe(96);
  expect(circle.root.get("radius")).toBe(t.radius.full);
  const line = await mount(() => <Skeleton shape="text" size="lg" width={400} variant="subtle" />);
  expect(line.root.get("height")).toBe(t.typography.lg.fontSize);
  expect(line.root.get("color")).toBe(withAlpha(t.colors.secondary, 0.5));
});

test("a focusable placeholder shows the ring and scale", async () => {
  const { root } = await mount(() => <Skeleton focusable width={200} height={300} />);
  root.focus();
  expect(root.get("scale")).toBe(1);
  expect(root.get("border")).toEqual({ width: t.focus.ringWidth, color: t.colors.ring, offset: -1 });
});

test("SkeletonText: lines spaced like the type, the last one shorter", async () => {
  const { root } = await mount(() => <SkeletonText lines={3} width={500} size="sm" />);
  expect(root.children).toHaveLength(3);
  expect(root.get("gap")).toBe(t.typography.sm.lineHeight - t.typography.sm.fontSize);
  expect(root.children.map((l) => l.get("width"))).toEqual([500, 500, 300]);
});
