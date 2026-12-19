import { flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Button, darkTheme } from "@tv-ui/component";
import { topNavHeight } from "../top-nav";
import { SIDE_NAV_WIDTH } from "../side-nav";
import { NavLayout, navPageWidth } from ".";

const items = [
  { id: "home", label: "Home" },
  { id: "search", label: "Search" },
];

const screen = (position: "top" | "left", onActivate = vi.fn()) =>
  mount(() => (
    <NavLayout position={position} items={items} active="home" onActivate={onActivate} end={<Button label="Settings">⚙</Button>}>
      <Button autofocus>Play</Button>
      <Button>More</Button>
    </NavLayout>
  ));

test("NavLayout top: the bar is the page's first row, its end after the tabs", async () => {
  const { host } = await screen("top");
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Play");
  host.key("up");
  expect(host.focused()!.label).toBe("Home, current");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Settings");
  host.key("down");
  expect(host.focused()!.label).toBe("Play");
});

test("NavLayout left: Left opens the menu, its end comes after the items and keeps it open, Right goes back", async () => {
  const onActivate = vi.fn();
  const { root, host } = await screen("left", onActivate);
  await Promise.resolve();
  const nav = root.find((n) => n.get("width") === SIDE_NAV_WIDTH)!;
  expect(host.focused()!.label).toBe("Play");
  host.key("down");
  expect(host.focused()!.label).toBe("More");
  host.key("left");
  expect(host.focused()!.label).toBe("Home, current");
  expect(nav.get("width")).toBe(360);
  host.key("down");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("search");
  host.key("down");
  expect(host.focused()!.label).toBe("Settings");
  expect(nav.get("width")).toBe(360);
  host.key("right");
  expect(host.focused()!.label).toBe("More");
  expect(nav.get("width")).toBe(SIDE_NAV_WIDTH);
});

test("navPageWidth: the menu on the left takes its collapsed width", () => {
  expect(navPageWidth("top", 1920)).toBe(1920);
  expect(navPageWidth(undefined, 1920)).toBe(1920);
  expect(navPageWidth("left", 1920)).toBe(1920 - SIDE_NAV_WIDTH);
});

test("NavLayout top, fixed by default: the bar sits over the page, Up from the first row reaches it, Down goes back where the focus was", async () => {
  const { root, host } = await mount(() => (
    <NavLayout items={items} active="home" end={<Button label="Settings">⚙</Button>}>
      <Button>Play</Button>
      <Button autofocus>More</Button>
    </NavLayout>
  ));
  await Promise.resolve();
  const page = root.find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  // The page's first row is a box as tall as the bar, which is not in the page.
  const bar = root.find((n) => n.kind === "list" && n.props.orientation === "horizontal")!;
  expect(page.find((n) => n === bar)).toBeUndefined();
  expect(host.focused()!.label).toBe("More");
  host.key("up");
  expect(host.focused()!.label).toBe("Play");
  host.key("up");
  expect(host.focused()!.label).toBe("Home, current");
  host.key("down");
  expect(host.focused()!.label).toBe("Play");
});

test("NavLayout top, fixed: the bar's fill shows once the page has left its top", async () => {
  const { root, host } = await mount(() => (
    <NavLayout items={items} active="home">
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  await Promise.resolve();
  const page = root.find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  const fill = root.find((n) => n.kind === "box" && n.get("color") === darkTheme.colors.background && n.get("height") === topNavHeight(darkTheme));
  const alpha = () => fill?.get("alpha");
  expect(alpha()).toBe(0);
  page.scrollOffset = 300;
  host.notifyScroll(page);
  await Promise.resolve();
  flush();
  expect(alpha()).toBe(1);
  page.scrollOffset = 0;
  host.notifyScroll(page);
  await Promise.resolve();
  flush();
  expect(alpha()).toBe(0);
});

test("NavLayout top, fixed={false}: the bar is the page's first row and scrolls away with it", async () => {
  const { root } = await mount(() => (
    <NavLayout fixed={false} items={items} active="home">
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  const page = root.find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  expect(page.find((n) => n.kind === "list" && n.props.orientation === "horizontal")).toBeDefined();
});

test("NavLayout top, fixed: the bar's height is added to the room above the focused row", async () => {
  const { root } = await mount(() => (
    <NavLayout items={items} scrollMargin={{ start: 40, end: 100, align: "center" }}>
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  const page = root.find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  expect(page.props.scrollMargin).toEqual({ start: 40 + topNavHeight(darkTheme), end: 100, align: "center" });
});

test("NavLayout top, endAt edge: the end is a list of its own at the bar's right, Right from the last tab reaches it", async () => {
  const { host } = await mount(() => (
    <NavLayout items={items} active="home" endAt="edge" end={[<Button label="Search">S</Button>, <Button label="Settings">⚙</Button>]}>
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  await Promise.resolve();
  host.key("up");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Search");
  host.key("right");
  expect(host.focused()!.label).toBe("Settings");
  host.key("left");
  host.key("left");
  // Back on the tabs: the last one.
  expect(host.focused()!.label).toBe("Search");
  host.key("left");
  expect(host.focused()!.label).toBe("Home, current");
});

test("NavLayout top, endAt edge: with no tab current, Up from the page lands on the end's first button", async () => {
  const { host } = await mount(() => (
    <NavLayout items={items.filter((i) => i.id !== "search")} active="search" endAt="edge" end={[<Button label="Search">S</Button>, <Button label="Settings">⚙</Button>]}>
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  await Promise.resolve();
  host.key("up");
  expect(host.focused()!.label).toBe("Search");
  host.key("left");
  expect(host.focused()!.label).toBe("Home");
});

test("NavLayout top: with onStartPress the wordmark presses on a click, and the remote never stops on it", async () => {
  const home = vi.fn();
  const { root, host } = await mount(() => (
    <NavLayout items={items} active="home" endAt="edge" start={<Button label="Logo">L</Button>} onStartPress={home} end={<Button label="Settings">⚙</Button>}>
      <Button autofocus>Play</Button>
    </NavLayout>
  ));
  await Promise.resolve();
  host.key("up");
  expect(host.focused()!.label).toBe("Home, current");
  host.key("left");
  expect(host.focused()!.label).toBe("Home, current");
  // Its default label; the tab is "Home, current".
  root.find((n) => n.kind === "focusable" && n.props.label === "Home")!.click();
  expect(home).toHaveBeenCalledTimes(1);
});
