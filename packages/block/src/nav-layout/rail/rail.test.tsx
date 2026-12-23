import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Backdrop, Button } from "@tv-ui/component";
import { SIDE_NAV_WIDTH } from "../../side-nav";
import { NavLayout } from "..";
import { NAV_RAIL_OPEN_WIDTH, NavRailButton, navRail } from ".";

const items = [
  { id: "home", label: "Home" },
  { id: "search", label: "Search" },
];

const screen = (onActivate = vi.fn(), onSettings = vi.fn(), backdrop?: typeof Backdrop) =>
  mount(() => (
    <NavLayout
      position="left"
      rail={navRail({ expandLabel: "Open", collapseLabel: "Close", backdrop })}
      items={items}
      active="home"
      onActivate={onActivate}
      end={<NavRailButton icon="⚙" label="Settings" onPress={onSettings} />}
    >
      <Button autofocus>Play</Button>
      <Button>More</Button>
    </NavLayout>
  ));

/** The rail's panel: the box that changes width. */
const panelOf = (root: Awaited<ReturnType<typeof screen>>["root"]) => root.find((n) => n.kind === "scope" && n.get("clip") === true)!;

test("navRail: collapsed by default, the page beside it never moves", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Play");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
});

test("navRail: Left opens it on the current item, Down reaches the end and the toggle, Right closes it back to the page", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  host.key("down");
  expect(host.focused()!.label).toBe("More");
  host.key("left");
  expect(host.focused()!.label).toBe("Home, current");
  expect(panelOf(root).get("width")).toBe(NAV_RAIL_OPEN_WIDTH);
  host.key("down");
  host.key("down");
  expect(host.focused()!.label).toBe("Settings");
  host.key("down");
  expect(host.focused()!.label).toBe("Close");
  host.key("right");
  expect(host.focused()!.label).toBe("More");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
});

test("navRail: Back closes it; the toggle closes it from inside", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  host.key("left");
  host.keyDown("Back");
  expect(host.focused()!.label).toBe("Play");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
  host.key("left");
  host.key("down");
  host.key("down");
  host.key("down");
  expect(host.focused()!.label).toBe("Close");
  // Keys come in tasks of their own: the turn in which the focus came into the rail is over.
  await Promise.resolve();
  host.key("enter");
  expect(host.focused()!.label).toBe("Play");
});

test("navRail: choosing another section closes it and leaves the focus to that section's screen; the current one goes back to the page", async () => {
  const onActivate = vi.fn();
  const { root, host } = await screen(onActivate);
  await Promise.resolve();
  host.key("left");
  host.key("down");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("search");
  expect(host.focused()!.label).toBe("Search");
  expect(panelOf(root).get("width")).toBe(SIDE_NAV_WIDTH);
  host.key("up");
  expect(panelOf(root).get("width")).toBe(NAV_RAIL_OPEN_WIDTH);
  host.key("enter");
  expect(onActivate).toHaveBeenLastCalledWith("home");
  expect(host.focused()!.label).toBe("Play");
});

test("navRail: frosted, a backdrop behind the panel follows its width; the panel is clear and the scrim keeps half its strength", async () => {
  const { root, host } = await screen(vi.fn(), vi.fn(), Backdrop);
  await Promise.resolve();
  await Promise.resolve();
  const frost = root.find((n) => n.kind === "backdrop")!;
  expect(frost.get("width")).toBe(SIDE_NAV_WIDTH);
  expect(panelOf(root).get("color")).toBe("#00000000");
  host.key("left");
  expect(frost.get("width")).toBe(NAV_RAIL_OPEN_WIDTH);
  const scrim = root.find((n) => n.kind === "box" && n.get("x") === SIDE_NAV_WIDTH && n.get("alpha") !== undefined)!;
  expect(scrim.get("alpha")).toBe(0.5);
  host.key("right");
  expect(scrim.get("alpha")).toBe(0);
});

test("navRail: not frosted by default: no backdrop, a solid panel, the full scrim", async () => {
  const { root, host } = await screen();
  await Promise.resolve();
  expect(root.find((n) => n.kind === "backdrop")).toBeUndefined();
  host.key("left");
  const scrim = root.find((n) => n.kind === "box" && n.get("x") === SIDE_NAV_WIDTH && n.get("alpha") !== undefined)!;
  expect(scrim.get("alpha")).toBe(1);
});

test("navRail: opens wide enough for its longest label, with room after it; a fixed narrower width cuts the label", async () => {
  const long = "A section with a much longer label";
  const { root, host } = await mount(() => (
    <NavLayout position="left" rail={navRail()} items={[{ id: "home", label: "Home" }, { id: "long", label: long }]} active="long">
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  await Promise.resolve();
  await Promise.resolve();
  host.key("left");
  const width = panelOf(root).get("width") as number;
  expect(width).toBeGreaterThan(NAV_RAIL_OPEN_WIDTH);
  const label = root.find((n) => n.kind === "text" && n.get("maxLines") === 1 && String(n.text ?? n.get("children") ?? "").includes("much longer"))!;
  const measured = [...long].length * (label.get("fontSize") as number) * 0.5;
  // Whole, never cut: the label's box is as wide as the label.
  expect(label.get("width")).toBe(Math.ceil(measured));
  // The row's room after the label (the rail's width less its sides, the icon's room, the icon, the gap, the label) is as wide as before the icon.
  expect(width - measured).toBeGreaterThan(SIDE_NAV_WIDTH);
});
