import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, Focusable } from "../host";
import type { MenuEntry } from "../menu";
import { ContextMenu, type ContextMenuTarget } from ".";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};
const labels = (nodes: readonly TestNode[]) => nodes.flatMap((o) => [...o.walk()].filter((n) => n.kind === "focusable").map((n) => n.label));

// The page's wheel and resize, on a stand-in for the window (these tests run without one).
const page = new EventTarget();
const real = { add: globalThis.addEventListener, remove: globalThis.removeEventListener };
const listenOnPage = () => {
  globalThis.addEventListener = page.addEventListener.bind(page) as typeof globalThis.addEventListener;
  globalThis.removeEventListener = page.removeEventListener.bind(page) as typeof globalThis.removeEventListener;
};
afterEach(() => {
  globalThis.addEventListener = real.add;
  globalThis.removeEventListener = real.remove;
});
const wheel = (deltaY: number, deltaMode = 0) => page.dispatchEvent(Object.assign(new Event("wheel"), { deltaX: 0, deltaY, deltaMode }));

async function open(items: (target: ContextMenuTarget) => readonly MenuEntry[]) {
  listenOnPage();
  const m = await mount(() => (
    <Box>
      <Focusable label="Poster" href="/title/1" x={100} y={100} width={200} height={300} />
      <Focusable label="Play" x={400} y={100} width={200} height={100} autofocus />
      <ContextMenu items={items} />
    </Box>
  ));
  await settle();
  return { ...m, poster: m.root.find((n) => n.label === "Poster")! };
}
const entries = (target: ContextMenuTarget): MenuEntry[] => [{ label: "Reload" }, ...(target.href ? [{ label: `Copy ${target.href}` }] : [])];

test("a right click opens the entries for what is under it, at the pointer, and Escape gives the focus back where it was", async () => {
  const { host, poster } = await open(entries);
  expect(host.focused()?.label).toBe("Play");
  expect(host.rightClick(700, 500)).toBe(true);
  await settle();
  expect(labels(host.overlays)).toEqual(["Reload"]);
  expect(host.focused()?.label).toBe("Reload");
  expect(host.overlays[host.overlays.length - 1]!.props).toMatchObject({ x: 700, y: 500 });
  host.keyDown("Escape");
  await settle();
  expect(host.overlays).toHaveLength(0);
  expect(host.focused()?.label).toBe("Play");
  // On a link: its address reaches the entries, and the focus still goes back to where it was, not to the link.
  expect(poster.contextMenu(10, 20)).toBe(true);
  await settle();
  expect(labels(host.overlays)).toEqual(["Reload", "Copy /title/1"]);
  expect(host.overlays[host.overlays.length - 1]!.props).toMatchObject({ x: 110, y: 120 });
  host.keyDown("Back");
  await settle();
  expect(host.focused()?.label).toBe("Play");
});

test("an entry is chosen with OK once the menu has closed; with no entries the browser's menu opens", async () => {
  const onSelect = vi.fn();
  const { host } = await open((t) => (t.x < 1000 ? [{ label: "Reload", onSelect }] : []));
  expect(host.rightClick(1200, 10)).toBe(false);
  expect(host.overlays).toHaveLength(0);
  host.rightClick(700, 500);
  await settle();
  host.key("enter");
  await settle();
  expect(onSelect).toHaveBeenCalledOnce();
  expect(host.overlays).toHaveLength(0);
  expect(host.focused()?.label).toBe("Play");
});

test("a press outside, the wheel and a resize close it; a trackpad's twitch does not", async () => {
  const { host } = await open(entries);
  const again = async () => {
    host.rightClick(700, 500);
    await settle();
    expect(labels(host.overlays)).toEqual(["Reload"]);
  };
  const closed = async () => {
    await settle();
    expect(host.overlays).toHaveLength(0);
    expect(host.focused()?.label).toBe("Play");
  };
  await again();
  host.pressOutside();
  await closed();
  await again();
  wheel(4);
  wheel(-6);
  await settle();
  expect(labels(host.overlays)).toEqual(["Reload"]);
  wheel(100);
  await closed();
  await again();
  wheel(1, 1);
  await closed();
  await again();
  page.dispatchEvent(new Event("resize"));
  await closed();
});

test("a right click elsewhere moves it there; one on the menu itself leaves it", async () => {
  const { host, poster } = await open(entries);
  host.rightClick(700, 500);
  await settle();
  expect(host.rightClick(720, 520)).toBe(true);
  await settle();
  expect(host.overlays[host.overlays.length - 1]!.props).toMatchObject({ x: 700, y: 500 });
  expect(host.rightClick(150, 150, poster)).toBe(true);
  await settle();
  expect(labels(host.overlays)).toEqual(["Reload", "Copy /title/1"]);
  expect(host.overlays[host.overlays.length - 1]!.props).toMatchObject({ x: 150, y: 150 });
  host.keyDown("Escape");
  await settle();
  expect(host.focused()?.label).toBe("Play");
});

test("its texts change in place while it is open", async () => {
  const [lang, setLang] = createSignal("en");
  const { host } = await open(() => [{ label: lang() === "en" ? "Reload" : "Tải lại trang" }, { label: "Two" }]);
  host.rightClick(700, 500);
  await settle();
  host.key("down");
  const item = host.focused();
  setLang("vi");
  await settle();
  expect(labels(host.overlays)).toEqual(["Tải lại trang", "Two"]);
  expect(host.focused()).toBe(item);
});
