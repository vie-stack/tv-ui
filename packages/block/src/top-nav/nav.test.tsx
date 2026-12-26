import { expect, test, vi } from "vitest";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Icon, ThemeProvider, darkTheme, type Color } from "@tv-ui/component";
import { search } from "@tv-ui/component/icons";
import { NAV_TEXT_STEM, NavIconButton, TopNav, navButtonGap, navButtonSide, navIconSize, navIconStroke, topNavHeight } from ".";
import { narrowTheme } from "@tv-ui/core";
import { SideNav } from "../side-nav";

const items = [
  { id: "home", label: "Home" },
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series", disabled: true },
  { id: "search", label: "Search" },
];

test("TopNav: enters on the active tab, skips disabled ones, Enter activates", async () => {
  const onActivate = vi.fn();
  const { host } = await mount(() => <TopNav items={items} active="movies" autofocus onActivate={onActivate} />);
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Movies, current");
  expect(host.focused()!.get("color")).toBe(darkTheme.colors.focus);
  expect(host.focused()!.find((n) => n.kind === "text")!.props.color).toBe(darkTheme.colors.focusForeground);
  host.key("right");
  expect(host.focused()!.label).toBe("Search");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("search");
});

test("a menu item's address: on the bar, the side nav and an icon button; a press still activates", async () => {
  const linked = items.map((item) => ({ ...item, href: `/${item.id}` }));
  const hrefs = async (draw: Parameters<typeof mount>[0]) => [...(await mount(draw)).root.walk()].filter((n) => n.kind === "focusable").map((n) => n.props.href);
  expect(await hrefs(() => <TopNav items={linked} active="home" />)).toEqual(["/home", "/movies", "/series", "/search"]);
  expect(await hrefs(() => <SideNav items={linked} active="home" />)).toEqual(["/home", "/movies", "/series", "/search"]);
  expect(await hrefs(() => <NavIconButton icon={search} label="Search" href="/search" />)).toEqual(["/search"]);
  expect(await hrefs(() => <TopNav items={items} active="home" />)).toEqual([undefined, undefined, undefined, undefined]);
});

test("TopNav: activateOnFocus switches without Enter", async () => {
  const onActivate = vi.fn();
  const { host } = await mount(() => <TopNav items={items} active="home" activateOnFocus autofocus onActivate={onActivate} />);
  await Promise.resolve();
  host.key("right");
  expect(onActivate).toHaveBeenLastCalledWith("movies");
});

test("SideNav: widens while an item has focus and shows labels", async () => {
  const { root, host } = await mount(() => <SideNav items={items} active="home" collapsedWidth={100} expandedWidth={300} />);
  expect(root.get("width")).toBe(100);
  const labels = () => [...root.walk()].filter((n) => n.kind === "text" && n.text === "Movies").map((n) => n.props.alpha);
  expect(labels()).toEqual([0]);
  root.find((n) => n.kind === "list")!.focus();
  expect(host.focused()!.label).toBe("Home, current");
  expect(root.get("width")).toBe(300);
  expect(labels()).toEqual([1]);
  host.key("down");
  expect(host.focused()!.label).toBe("Movies");
  expect(root.get("width")).toBe(300);
  host.setFocused(null);
  expect(root.get("width")).toBe(100);
});

test("SideNav: icons default to the label's first letter", async () => {
  const { root } = await mount(() => <SideNav items={[{ id: "a", label: "account" }, { id: "b", label: "Browse", icon: "Br" }]} />);
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["A", "account", "Br", "Browse"]);
});

test("a vector icon draws as the item's own icon, never as text, in the label's color: before the label at the top, in the glyph's place on the side", async () => {
  const sizes: number[] = [];
  const strokes: (number | undefined)[] = [];
  const icon = (p: { color: Color; size: number; strokeWidth?: number }) => (sizes.push(p.size), strokes.push(p.strokeWidth), <Icon icon={search} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />);
  const withIcon = [{ id: "home", label: "Home" }, { id: "search", label: "Search", icon }];
  const top = await mount(() => <TopNav items={withIcon} active="home" autofocus />);
  await Promise.resolve();
  const tab = [...top.root.walk()].find((n) => n.label === "Search")!;
  expect(tab.children.map((n) => n.kind)).toEqual(["image", "text"]);
  expect([...top.root.walk()].filter((n) => n.kind === "text").map((n) => n.text)).toEqual(["Home", "Search"]);
  expect(tab.children[0]!.props.color).toBe(darkTheme.colors.mutedForeground);
  top.host.key("right");
  // Focused, the icon takes the label's ink, the same node.
  expect(tab.children[0]!.props.color).toBe(darkTheme.colors.focusForeground);
  // 1.25 times the label's font, in even pixels; its stroke as thick as the label's letters.
  expect(sizes).toEqual([navIconSize(darkTheme)]);
  expect(sizes[0]).toBe(38);
  expect(strokes).toEqual([navIconStroke()]);
  expect((navIconStroke() / 24) * sizes[0]!).toBeCloseTo(NAV_TEXT_STEM * darkTheme.typography.md.fontSize, 0);
  const side = await mount(() => <SideNav items={withIcon} active="home" />);
  expect([...side.root.walk()].filter((n) => n.kind === "text").map((n) => n.text)).toEqual(["H", "Home", "Search"]);
});

test("a nav icon button's icon follows the bar's font: 1.25 times it on a TV, 1.5 times it on a phone held upright, in a compact square 2 times the font, apart by half the font, its stroke as thick as the text's", async () => {
  const sizeOf = (root: { walk(): Iterable<{ kind: string; props: Record<string, unknown> }> }) => [...root.walk()].find((n) => n.kind === "image")!.props;
  const tv = await mount(() => <NavIconButton icon={search} label="Search" onPress={() => {}} />);
  const button = [...tv.root.walk()].find((n) => n.label === "Search")!;
  // As tall as a tab: lines up with the tabs and the bar's edge.
  expect(button.props.style).toMatchObject({ width: 56, height: 56 });
  expect(sizeOf(tv.root).width).toBe(38);
  // A phone 390 CSS pixels wide: a 960 stage at 0.41, its menu text 16 CSS pixels (40 stage pixels).
  const phone = narrowTheme(darkTheme, 960, 390 / 960);
  const host = createTestHost();
  host.setViewport(960, 2077);
  const narrow = await mount(
    () => (
      <ThemeProvider theme={phone}>
        <NavIconButton icon={search} label="Search" onPress={() => {}} />
      </ThemeProvider>
    ),
    host,
  );
  expect(phone.typography.md.fontSize).toBe(40);
  // 60 stage pixels: 24 CSS pixels on the phone.
  expect(sizeOf(narrow.root).width).toBe(60);
  // A compact square around the icon: 2 times the menu text, 80 stage pixels (32 CSS pixels: 4 around the 24-pixel icon), shorter than the bar, which keeps its height.
  const target = [...narrow.root.walk()].find((n) => n.label === "Search")!;
  expect(target.props.style).toMatchObject({ width: 80, height: 80, justify: "center", align: "center" });
  expect(navButtonSide(phone, 960)).toBe(80);
  expect(navButtonSide(phone, 960)).toBeLessThan(topNavHeight(phone));
  // Room between the buttons: half the menu text, 20 stage pixels (8 CSS pixels); spacing.xs on a TV.
  expect(navButtonGap(phone, 960)).toBe(20);
  expect(navButtonGap(darkTheme, 1920)).toBe(darkTheme.spacing.xs);
  expect(navButtonSide(darkTheme, 1920)).toBe(56);
});
