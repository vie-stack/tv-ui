import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { withAlpha } from "@tv-ui/core";
import { darkTheme } from "./theme";
import { Tabs } from "./tabs";
import { Pagination } from "./pagination";
import { Stepper } from "./stepper";
import { Menu, MenuButton, menuLook } from "./menu";
import { Sidebar } from "./sidebar";

const c = darkTheme.colors;
const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};
const texts = (n: TestNode) => [...n.walk()].filter((x) => x.kind === "text").map((x) => x.text);

test("Tabs: underline marks the selected tab with primary; focus gets the focus fill, no scale", async () => {
  const { root } = await mount(() => <Tabs items={[{ value: "a", label: "Home" }, { value: "b", label: "Movies", badge: 3 }]} />);
  const [home, movies] = root.children as [TestNode, TestNode];
  const line = (t: TestNode) => t.children[0]!.children[1]!;
  expect(line(home).get("color")).toBe(c.primary);
  expect(line(movies).get("color")).toBe(withAlpha(darkTheme.colors.primary, 0));
  expect(texts(movies)).toEqual(["Movies", "3"]);
  movies.focus();
  expect(movies.get("scale")).toBe(1);
  expect(movies.get("color")).toBe(c.focus);
  expect(movies.find((n) => n.kind === "text" && n.text === "Movies")!.props.color).toBe(c.focusForeground);
  expect(movies.get("border")).toMatchObject({ width: 0 });
  const ring = await mount(() => <Tabs focusStyle="ring" items={[{ value: "a", label: "Home" }]} />);
  ring.root.children[0]!.focus();
  expect(ring.root.children[0]!.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: -1 });
  expect(movies.props.transition.scale.duration).toBe(darkTheme.motion.duration);
});

test("Tabs: pill fills the selected tab; segmented draws a track; sizes follow the type scale", async () => {
  const pill = await mount(() => <Tabs variant="pill" size="lg" items={[{ value: "a", label: "Home" }, { value: "b", label: "Movies" }]} />);
  expect(pill.root.children[0]!.get("color")).toBe(c.primary);
  expect(pill.root.children[0]!.get("radius")).toBe(darkTheme.radius.full);
  expect(pill.root.children[0]!.find((n) => n.kind === "text")!.props.fontSize).toBe(darkTheme.typography.lg.fontSize);
  const seg = await mount(() => <Tabs variant="segmented" items={[{ value: "a", label: "Home" }]} />);
  expect(seg.root.get("color")).toBe(c.secondary);
  expect(seg.root.children[0]!.get("color")).toBe(c.background);
});

test("Tabs: chip fills every tab, the selected one with primary; focus gets the focus fill, no scale", async () => {
  const { root } = await mount(() => <Tabs variant="chip" size="sm" items={[{ value: "all", label: "All" }, { value: "tv", label: "TV shows", badge: 2 }]} />);
  const [all, tv] = root.children as [TestNode, TestNode];
  const label = (t: TestNode, text: string) => t.find((n) => n.kind === "text" && n.text === text)!;
  expect(all.get("color")).toBe(c.primary);
  expect(label(all, "All").props.color).toBe(c.primaryForeground);
  expect(tv.get("color")).toBe(c.secondary);
  expect(label(tv, "TV shows").props.color).toBe(c.secondaryForeground);
  expect(all.get("radius")).toBe(darkTheme.radius.full);
  expect(all.get("height")).toBe(darkTheme.typography.sm.lineHeight + 2 * darkTheme.spacing.xs);
  expect(root.props.gap).toBe(darkTheme.spacing.sm);
  // The badge never takes the chip's own fill.
  expect(label(tv, "2").props.color).toBe(c.foreground);
  tv.focus();
  expect(tv.get("scale")).toBe(1);
  expect(tv.get("color")).toBe(c.focus);
  expect(label(tv, "TV shows").props.color).toBe(c.focusForeground);
  expect(tv.get("border")).toMatchObject({ width: 0 });
});

test("Tabs: nav looks like a menu bar's items: the selected one in the secondary fill, the others clear; focus gets the focus fill, no scale", async () => {
  const { root } = await mount(() => <Tabs variant="nav" items={[{ value: "info", label: "Info", badge: 1 }, { value: "cast", label: "Cast" }]} />);
  const [info, cast] = root.children as [TestNode, TestNode];
  const label = (t: TestNode, text: string) => t.find((n) => n.kind === "text" && n.text === text)!;
  expect(info.get("color")).toBe(c.secondary);
  expect(label(info, "Info").props.color).toBe(c.foreground);
  expect(cast.get("color")).toBe(withAlpha(darkTheme.colors.secondary, 0));
  expect(label(cast, "Cast").props.color).toBe(c.mutedForeground);
  // A menu bar's item: its corners, its height and the gap between items.
  expect(info.get("radius")).toBe(darkTheme.radius.md);
  expect(info.get("height")).toBe(darkTheme.typography.md.lineHeight + 2 * darkTheme.spacing.xs);
  expect(root.props.gap).toBe(darkTheme.spacing.xs);
  // The badge never takes the selected tab's fill.
  expect(label(info, "1").props.color).toBe(c.foreground);
  expect(info.find((n) => n.kind !== "text" && n.props.color === c.background)).toBeTruthy();
  cast.focus();
  expect(cast.get("scale")).toBe(1);
  expect(cast.get("color")).toBe(c.focus);
  expect(label(cast, "Cast").props.color).toBe(c.focusForeground);
  expect(cast.get("border")).toMatchObject({ width: 0 });
});

test("Tabs: maxTabWidth cuts a long label to one line", async () => {
  const { root } = await mount(() => <Tabs maxTabWidth={200} items={[{ value: "a", label: "A very long tab label indeed" }]} />);
  const text = root.find((n) => n.kind === "text")!;
  expect(text.props.maxLines).toBe(1);
  expect(text.props.width).toBe(200 - 2 * darkTheme.spacing.md);
});

test("Pagination: the current page is filled; compact shows a status; dots draw a dot per page", async () => {
  const { root } = await mount(() => <Pagination total={10} defaultPage={2} />);
  const current = root.children.find((n) => n.label === "Page 2 of 10, current")!;
  expect(current.get("color")).toBe(c.primary);
  expect(texts(root)).toEqual(["<", "1", "2", "3", "4", "5", "…", "10", ">"]);
  const compact = await mount(() => <Pagination variant="compact" total={10} defaultPage={4} />);
  expect(texts(compact.root)).toEqual(["<", "4 / 10", ">"]);
  const dots = await mount(() => <Pagination variant="dots" total={4} />);
  expect(dots.root.children).toHaveLength(4);
  expect(dots.root.children[0]!.children[0]!.get("color")).toBe(c.primary);
  expect(dots.root.children[1]!.children[0]!.get("color")).toBe(c.mutedForeground);
});

test("Stepper: complete steps on secondary, the current one primary, upcoming outlined, errors destructive; lines fill in", async () => {
  const { root } = await mount(() => <Stepper defaultCurrent={1} steps={[{ label: "Account" }, { label: "Plan" }, { label: "Pay", error: true }, { label: "Done" }]} />);
  const steps = root.children.filter((_, i) => i % 2 === 0);
  const dot = (s: TestNode) => s.children[0]!;
  expect(steps.map((s) => dot(s).get("color"))).toEqual([c.secondary, c.primary, c.destructive, withAlpha(darkTheme.colors.primary, 0)]);
  expect(steps.map((s) => dot(s).children[0]!.text)).toEqual(["1", "2", "!", "4"]);
  expect(root.children[1]!.get("color")).toBe(c.primary);
  expect(root.children[3]!.get("color")).toBe(c.border);
});

test("Menu: the theme's look; MenuButton opens it and focus comes back on close", async () => {
  expect(menuLook(darkTheme)).toMatchObject({ color: c.surface, focusColor: c.focus, destructiveColor: c.destructive });
  const onSelect = vi.fn();
  const { host } = await mount(() => <MenuButton autofocus items={[{ label: "Rename", onSelect }, { label: "Delete", destructive: true }]}>More</MenuButton>);
  host.key("enter");
  await settle();
  const overlay = host.overlays[0]!;
  expect(overlay.children[0]!.get("color")).toBe(c.surface);
  expect(host.spoken).toContain("More, menu");
  expect(host.focused()?.label).toBe("Rename");
  expect(host.focused()?.get("color")).toBe(c.focus);
  const del = overlay.find((n) => n.label === "Delete")!;
  expect(del.find((n) => n.kind === "text" && n.text === "Delete")!.props.color).toBe(c.destructive);
  host.key("enter");
  await settle();
  expect(onSelect).toHaveBeenCalledOnce();
  expect(host.focused()?.label).toBe("More");
  const plain = await mount(() => <Menu open items={[{ label: "A" }]} onClose={() => {}} look={{ color: "#ff0000ff" }} />);
  await settle();
  expect(plain.host.overlays[0]!.children[0]!.get("color")).toBe("#ff0000ff");
});

test("Sidebar: a surface panel; the current page on secondary with the foreground text", async () => {
  const { root } = await mount(() => <Sidebar items={[{ value: "home", label: "Home", icon: "⌂" }, { value: "tv", label: "TV" }]} value="tv" />);
  expect(root.get("color")).toBe(c.surface);
  const [home, tv] = root.children[0]!.children as [TestNode, TestNode];
  expect(tv.get("color")).toBe(c.secondary);
  expect(home.get("color")).toBe(withAlpha(darkTheme.colors.secondary, 0));
  expect(tv.find((n) => n.kind === "text" && n.text === "TV")!.props.color).toBe(c.foreground);
  expect(home.find((n) => n.kind === "text" && n.text === "Home")!.props.color).toBe(c.mutedForeground);
  home.focus();
  expect(home.get("color")).toBe(c.focus);
  expect(home.find((n) => n.kind === "text" && n.text === "Home")!.props.color).toBe(c.focusForeground);
});
