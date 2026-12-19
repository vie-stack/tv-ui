import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import { Button } from "@tv-ui/component";
import { NavLayout } from "..";
import { navDrawer } from ".";

const items = [
  { id: "home", label: "Home" },
  { id: "genres", label: "Genres" },
];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** A phone held upright (960 wide) or a TV (1920). */
const screen = async (width: number, onActivate = vi.fn()) => {
  const host = createTestHost();
  host.setViewport(width, width === 960 ? 1800 : 1080);
  const mounted = await mount(
    () => (
      <NavLayout
        drawer={navDrawer({ menuLabel: "Menu", closeLabel: "Close" })}
        items={items}
        active="home"
        onActivate={onActivate}
        end={[<Button label="Search">S</Button>, <Button label="Settings">⚙</Button>]}
      >
        <Button autofocus>Play</Button>
      </NavLayout>
    ),
    host,
  );
  await Promise.resolve();
  return mounted;
};

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};
const walk = (node: TestNode, out: TestNode[] = []): TestNode[] => {
  out.push(node);
  node.children.forEach((c) => walk(c, out));
  return out;
};
const labels = (root: TestNode) =>
  walk(root)
    .filter((n) => n.kind === "focusable")
    .map((n) => n.props.label as string);
// A finger at a point of the stage: an adapter gives a node its points in its own box, which the drawer moves.
const local = (node: TestNode, x: number, y: number) => {
  const b = node.bounds();
  return [x - b.x, y - b.y] as const;
};
const down = (node: TestNode, x: number, y: number, init?: { pointerType?: "touch" | "mouse" }) => node.pointerDown(...local(node, x, y), init);
const move = (node: TestNode, x: number, y: number, init?: { pointerType?: "touch" | "mouse" }) => node.pointerMove(...local(node, x, y), init);
const up = (node: TestNode, x: number, y: number) => node.pointerUp(...local(node, x, y));
const byLabel = (root: TestNode, label: string, nth = 0) => walk(root).filter((n) => n.kind === "focusable" && n.props.label === label)[nth]!;

test("navDrawer: on a wide stage the bar keeps its tabs and has no menu button", async () => {
  const { root } = await screen(1920);
  expect(labels(root)).toContain("Home, current");
  expect(labels(root)).not.toContain("Menu");
});

test("navDrawer: on a narrow stage the bar shows its end then the menu button at the right edge, and no tabs", async () => {
  const { root, host } = await screen(960);
  expect(labels(root)).not.toContain("Home, current");
  host.key("up");
  expect(host.focused()!.label).toBe("Search");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Menu");
});

test("navDrawer: the menu button opens the drawer on the current item; an item activates and closes it", async () => {
  const onActivate = vi.fn();
  const { root, host } = await screen(960, onActivate);
  byLabel(root, "Menu").click();
  await settle();
  expect(host.focused()!.label).toBe("Home, current");
  host.key("down");
  expect(host.focused()!.label).toBe("Genres");
  host.key("enter");
  expect(onActivate).toHaveBeenCalledWith("genres");
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres");
});

test("navDrawer: Back and a tap on the scrim close it", async () => {
  const { root, host } = await screen(960);
  byLabel(root, "Menu").click();
  await settle();
  expect(labels(root)).toContain("Genres");
  host.keyDown("Back");
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres");
  expect(host.focused()!.label).toBe("Menu");
  byLabel(root, "Menu").click();
  await settle();
  byLabel(root, "Close").click(100, 100, { pointerType: "touch" });
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres");
});

test("navDrawer: a drag to the left pulls the drawer and fades the scrim; let go short of a third it eases back, past it it closes", async () => {
  const { root, host } = await screen(960);
  const open = async () => {
    byLabel(root, "Menu").click();
    await settle();
    await vi.advanceTimersByTimeAsync(500);
    await settle();
    expect(labels(root)).toContain("Genres");
  };
  // The drawer's panel and the scrim under it.
  const panel = () => host.overlays[host.overlays.length - 1]!.children[0]!;
  const scrim = () => host.overlays[host.overlays.length - 2]!.children[0]!;
  await open();
  // The drawer is 640 wide (80% of 960, at most 640): a pull of 200 is short of a third.
  const row = byLabel(root, "Genres");
  down(row, 500, 20, { pointerType: "touch" });
  move(row, 400, 22, { pointerType: "touch" });
  move(row, 300, 24, { pointerType: "touch" });
  await settle();
  expect(panel().props.x).toBe(-200);
  expect(scrim().props.alpha).toBeCloseTo(1 - 200 / 640);
  // Held: no motion.
  expect((panel().props.transition as { x?: { duration: number } }).x?.duration).toBe(0);
  up(row, 300, 24);
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).toContain("Genres");
  expect(panel().props.x).toBe(0);
  expect(scrim().props.alpha).toBe(1);
  // From the scrim too, and past a third it closes; the row it went down on presses nothing.
  const onScrim = byLabel(root, "Close");
  down(onScrim, 850, 900, { pointerType: "mouse" });
  move(onScrim, 700, 905, { pointerType: "mouse" });
  move(onScrim, 450, 910, { pointerType: "mouse" });
  await settle();
  expect(panel().props.x).toBe(-400);
  up(onScrim, 450, 910);
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres");
  // Opened again, it is in place; a mostly vertical drag leaves it alone.
  await open();
  expect(panel().props.x).toBe(0);
  const space = byLabel(root, "Menu", 1);
  down(space, 300, 900, { pointerType: "touch" });
  expect(move(space, 290, 700, { pointerType: "touch" })).toBe(false);
  await settle();
  expect(panel().props.x).toBe(0);
});

test("navDrawer: a quick fling to the left closes it however short", async () => {
  const { root } = await screen(960);
  byLabel(root, "Menu").click();
  await settle();
  const row = byLabel(root, "Home, current");
  down(row, 500, 20, { pointerType: "touch" });
  await vi.advanceTimersByTimeAsync(16);
  move(row, 470, 20, { pointerType: "touch" });
  await vi.advanceTimersByTimeAsync(16);
  move(row, 420, 20, { pointerType: "touch" });
  up(row, 420, 20);
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres");
});

test("navDrawer: a tap on an item activates it", async () => {
  const onActivate = vi.fn();
  const { root } = await screen(960, onActivate);
  byLabel(root, "Menu").click();
  await settle();
  byLabel(root, "Genres").click(10, 10, { pointerType: "touch" });
  expect(onActivate).toHaveBeenCalledWith("genres");
});

test("navDrawer: with onStartPress, a tap on the bar's wordmark presses it, and a tap on the drawer's header presses it and closes the drawer", async () => {
  const home = vi.fn();
  const host = createTestHost();
  host.setViewport(960, 1800);
  const { root } = await mount(
    () => (
      <NavLayout drawer={navDrawer({ header: () => <Button label="Logo in drawer">L</Button> })} items={items} active="genres" start={<Button label="Logo">L</Button>} onStartPress={home} startLabel="Go home">
        <Button autofocus>Play</Button>
      </NavLayout>
    ),
    host,
  );
  await settle();
  byLabel(root, "Go home").click(10, 10, { pointerType: "touch" });
  expect(home).toHaveBeenCalledTimes(1);
  byLabel(root, "Menu").click();
  await settle();
  await vi.advanceTimersByTimeAsync(500);
  expect(labels(root)).toContain("Genres, current");
  const header = byLabel(root, "Go home", 1);
  header.pointerDown(10, 10, { pointerType: "touch" });
  header.pointerUp(10, 10);
  expect(home).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
  expect(labels(root)).not.toContain("Genres, current");
});
