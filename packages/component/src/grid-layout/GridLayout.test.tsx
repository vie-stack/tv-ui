import { expect, test } from "vitest";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import type { GridArea } from "@tv-ui/core";
import { darkTheme } from "../theme";
import { GridItem, GridLayout } from "./GridLayout";
import { gridEditor } from "./edit";

const areas: GridArea[] = [
  { id: "a", col: 0, row: 0, colSpan: 2 },
  { id: "b", col: 2, row: 0 },
];

const item = (root: TestNode, label: string) => root.find((n) => n.kind === "focusable" && n.label?.startsWith(label) === true)!;

test("cards with a title on spacing.md gaps; the focus ring on focus", async () => {
  const { root } = await mount(() => (
    <GridLayout cols={3} width={300 + 2 * darkTheme.spacing.md} rowHeight={100} defaultAreas={areas}>
      <GridItem id="a" title="Weather" />
      <GridItem id="b" title="Clock" />
    </GridLayout>
  ));
  const a = item(root, "Weather");
  expect(a.get("width")).toBe(200 + darkTheme.spacing.md);
  expect(item(root, "Clock").get("x")).toBe(200 + 2 * darkTheme.spacing.md);
  expect(a.get("color")).toBe(darkTheme.colors.surface);
  expect(a.find((n) => n.kind === "text")!.text).toBe("Weather");
  a.focus();
  expect(a.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring, offset: -1 });
});

test("editing: a grip in each corner, a lifted card and a placeholder while picked up", async () => {
  const { root, host } = await mount(() => (
    <GridLayout cols={3} width={320} rowHeight={100} gap={10} defaultAreas={areas} editor={gridEditor()} editing>
      <GridItem id="a" title="Weather" />
      <GridItem id="b" title="Clock" />
    </GridLayout>
  ));
  const b = item(root, "Clock");
  // The card's content box, then the grip.
  expect(b.children.length).toBe(2);
  b.focus();
  host.key("enter");
  expect(b.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.primary, offset: -1 });
  expect(b.get("scale")).toBe(1.03);
  const placeholder = root.children[0]!;
  expect(placeholder.get("color")).toBe(darkTheme.colors.primary);
  expect([placeholder.get("x"), placeholder.get("width")]).toEqual([220, 100]);
  host.key("enter");
  const grip = b.children[1]!;
  expect(grip.children[0]!.get("color")).toBe(darkTheme.colors.primary);
});

test("a locked item shows no grip", async () => {
  const { root } = await mount(() => (
    <GridLayout cols={3} width={320} rowHeight={100} defaultAreas={[{ id: "a", col: 0, row: 0, locked: true }]} editor={gridEditor()} editing>
      <GridItem id="a" title="Pinned" />
    </GridLayout>
  ));
  expect(item(root, "Pinned").children.length).toBe(1);
});
