import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Button } from "../button";
import { List } from "../list";
import { Tabs, type TabItem } from "./Tabs";

const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "kids", label: "Kids", disabled: true },
  { value: "shows", label: "Shows", badge: 3 },
];

test("manual: the arrows move focus, skip disabled tabs, OK selects; announcements carry the position", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => <Tabs items={items} onValueChange={onValueChange} autofocus />);
  expect(host.focused()?.label).toBe("Home, tab, 1 of 4, selected");
  host.key("right");
  expect(host.focused()?.label).toBe("Movies, tab, 2 of 4");
  expect(onValueChange).not.toHaveBeenCalled();
  host.key("right");
  expect(host.focused()?.label).toBe("Shows, 3, tab, 4 of 4");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("shows");
  expect(host.focused()?.label).toBe("Shows, 3, tab, 4 of 4, selected");
  expect(host.focused()?.states.has("$pressed")).toBe(true);
  expect(root.children[0]!.states.has("$pressed")).toBe(false);
});

test("automatic: focus selects, after the delay", async () => {
  vi.useFakeTimers();
  try {
    const onValueChange = vi.fn();
    const { host } = await mount(() => <Tabs items={items} activation="automatic" activationDelay={200} onValueChange={onValueChange} autofocus />);
    await vi.advanceTimersByTimeAsync(0);
    host.key("right");
    expect(onValueChange).not.toHaveBeenCalled();
    host.key("right");
    vi.advanceTimersByTime(199);
    expect(onValueChange).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("shows");
  } finally {
    vi.useRealTimers();
  }
});

test("Home and End jump to the first and last enabled tab; a click selects", async () => {
  const { root, host } = await mount(() => (
    <Tabs items={[{ value: "a", label: "A", disabled: true }, ...items, { value: "z", label: "Z", disabled: true }]} autofocus />
  ));
  host.keyDown("End");
  expect(host.focused()?.label).toMatch(/^Shows/);
  host.keyDown("Home");
  expect(host.focused()?.label).toMatch(/^Home/);
  root.children[2]!.click();
  flush();
  expect(root.children[2]!.label).toBe("Movies, tab, 3 of 6, selected");
});

test("controlled: the owner's value is selected, and focus comes back to the bar on it", async () => {
  const [value, setValue] = createSignal("home");
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <Tabs items={items} value={value()} onValueChange={setValue} />
      <Button label="Content" />
    </List>
  ));
  root.children[1]!.focus();
  setValue("movies");
  flush();
  host.key("up");
  expect(host.focused()?.label).toBe("Movies, tab, 2 of 4, selected");
});

test("prefix and suffix are stops in the same row; a disabled bar takes no focus", async () => {
  const { root, host } = await mount(() => (
    <Tabs items={items.slice(0, 2)} prefix={<Button label="Back" />} suffix={<Button label="Search" />} autofocus />
  ));
  expect(root.children.map((c) => c.label)).toEqual(["Back", "Home, tab, 1 of 2, selected", "Movies, tab, 2 of 2", "Search"]);
  expect(host.focused()?.label).toMatch(/^Home/);
  host.key("left");
  expect(host.focused()?.label).toBe("Back");
  const off = await mount(() => <Tabs items={items} disabled />);
  expect(off.root.children.some((c) => c.focusable)).toBe(false);
});

test("a tab's look and content follow its state", async () => {
  const { root, host } = await mount(() => (
    <Tabs
      items={items.slice(0, 2)}
      tabStyle={(s) => ({ color: s.selected ? "#ff0000ff" : s.focused ? "#00ff00ff" : "#000000ff" })}
      tab={(item, state) => <Button label={`${item.label}${state().focused ? " (focused)" : ""}`} />}
    />
  ));
  expect(root.children[0]!.get("color")).toBe("#ff0000ff");
  root.children[1]!.focus();
  expect(root.children[1]!.get("color")).toBe("#00ff00ff");
  expect(root.children[1]!.children[0]!.label).toBe("Movies (focused)");
  expect(host.focused()).toBe(root.children[1]);
});

test("the focused tab's look hides while the adapter says the focus is not visible (the pointer in use), and focus stays", async () => {
  const [visible, setVisible] = createSignal(true);
  const host = Object.assign(createTestHost(), { focusVisible: visible });
  const { root } = await mount(
    () => (
      <Tabs
        items={items.slice(0, 2)}
        tabStyle={(s) => ({ color: s.selected ? "#ff0000ff" : s.focused ? "#00ff00ff" : "#000000ff" })}
        tab={(item, state) => <Button label={`${item.label}${state().focused ? " (focused)" : ""}`} />}
      />
    ),
    host,
  );
  root.children[1]!.focus();
  expect(root.children[1]!.get("color")).toBe("#00ff00ff");
  setVisible(false);
  flush();
  expect(root.children[1]!.get("color")).toBe("#000000ff");
  expect(root.children[1]!.children[0]!.label).toBe("Movies");
  expect(host.focused()).toBe(root.children[1]);
  setVisible(true);
  flush();
  expect(root.children[1]!.children[0]!.label).toBe("Movies (focused)");
});

test("new item objects with the same values (a label in another language) keep the tabs and the focus in place", async () => {
  const [lang, setLang] = createSignal<"en" | "vi">("en", { ownedWrite: true });
  const words = { en: ["Home", "Movies"], vi: ["Trang chủ", "Phim"] } as const;
  const { root, host } = await mount(() => (
    <Tabs items={[{ value: "home", label: words[lang()][0] }, { value: "movies", label: words[lang()][1], badge: 2 }]} autofocus />
  ));
  host.key("right");
  const tabs = [...root.children];
  const focused = host.focused();
  expect(focused?.label).toBe("Movies, 2, tab, 2 of 2");
  setLang("vi");
  flush();
  expect([...root.children]).toEqual(tabs);
  expect(root.children[0]).toBe(tabs[0]);
  expect(host.focused()).toBe(focused);
  expect(host.focused()?.label).toBe("Phim, 2, tab, 2 of 2");
});
