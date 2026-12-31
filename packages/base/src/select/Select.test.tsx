import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import type { Color } from "@tv-ui/core";
import { mount, type TestHost, type TestNode } from "@tv-ui/adapter-test";
import { Select, type SelectLabelPress, type SelectProps } from "./Select";
import { selectSearch } from "./search";

const countries = ["Canada", "Chile", "China", { value: "dk", label: "Denmark", disabled: true }, "Egypt"];

async function setup(props: Partial<SelectProps> = {}) {
  const mounted = await mount(() => <Select autofocus label="Country" placeholder="Choose" items={countries} {...props} />);
  await Promise.resolve();
  return mounted;
}

/** The rows of the open menu: its focusables. */
const rows = (host: TestHost) => (host.overlays[0] ? [...host.overlays[0].walk()].filter((n) => n.kind === "focusable") : []);
const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);
const settle = () => new Promise((r) => setTimeout(r, 0));

test("OK opens the menu on the selected option; the arrows move, OK chooses and focus goes back", async () => {
  const onValueChange = vi.fn();
  const onOpenChange = vi.fn();
  const { root, host } = await setup({ defaultValue: "Chile", onValueChange, onOpenChange });
  expect(root.label).toBe("Country, pop-up button, Chile");
  host.key("enter");
  await settle();
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
  expect(root.label).toBe("Country, pop-up button, Chile, expanded");
  const list = rows(host);
  expect(list.map((r) => r.label)).toEqual(["Canada, 1 of 5", "Chile, selected, 2 of 5", "China, 3 of 5", "Denmark, dimmed, 4 of 5", "Egypt, 5 of 5"]);
  expect(host.focused()).toBe(list[1]);
  host.key("down");
  expect(host.focused()).toBe(list[2]);
  // The disabled option is skipped.
  host.key("down");
  expect(host.focused()).toBe(list[4]);
  // At the end, and across, the arrows stay in the menu.
  expect(host.key("down")).toBe(true);
  expect(host.key("left")).toBe(true);
  expect(host.focused()).toBe(list[4]);
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("Egypt", { value: "Egypt", label: "Egypt" });
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(host.overlays.length).toBe(0);
  expect(host.focused()).toBe(root);
  expect(texts(root)[0]).toBe("Egypt");
});

test("a fraction of maxVisible shows a part of the next option, and nothing more than there is", async () => {
  const height = async (maxVisible: number) => {
    const { host, dispose } = await setup({ maxVisible });
    host.key("enter");
    await settle();
    const h = host.overlays[0]!.props["height"] as number;
    dispose();
    return h;
  };
  const [two, half, three, all] = [await height(2), await height(2.5), await height(3), await height(9.5)];
  expect(half - two).toBe((three - two) / 2);
  expect(all).toBe(await height(5));
});

test("Back, Escape and a press outside close without choosing", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await setup({ onValueChange });
  expect(texts(root)[0]).toBe("Choose");
  for (const close of [() => host.keyDown("Back"), () => host.keyDown("Escape"), () => host.pressOutside()]) {
    host.key("enter");
    await settle();
    expect(host.overlays.length).toBe(1);
    expect(host.focused()).toBe(rows(host)[0]);
    close();
    await settle();
    expect(host.overlays.length).toBe(0);
    expect(host.focused()).toBe(root);
  }
  expect(onValueChange).not.toHaveBeenCalled();
});

test("a click or a tap on the open field closes it, whichever comes first: the field's press or the press outside the menu", async () => {
  const onOpenChange = vi.fn();
  const { root, host } = await setup({ onOpenChange });
  for (const type of ["mouse", "touch"] as const) {
    // The press outside the menu first (as adapter-viestack and the test adapter send it), then the field's.
    root.click(0, 0, { pointerType: type });
    await settle();
    expect(host.overlays.length).toBe(1);
    root.click(0, 0, { pointerType: type });
    await settle();
    expect(host.overlays.length).toBe(0);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(host.focused()).toBe(root);
    // The field's press first (as adapter-solidtv sends it), then the press outside the menu.
    root.click(0, 0, { pointerType: type });
    await settle();
    root.props.onPointerDown({ x: 0, y: 0, clicks: 1, shift: false, pointerType: type });
    host.pressOutside();
    root.press();
    await settle();
    expect(host.overlays.length).toBe(0);
    expect(host.focused()).toBe(root);
  }
  // A press outside the menu, then later one on the field: it opens.
  root.click();
  await settle();
  host.pressOutside();
  await settle();
  root.click();
  await settle();
  expect(host.overlays.length).toBe(1);
  // OK opens and closes as before, whatever a pointer press left.
  host.keyDown("Back");
  await settle();
  root.pointerDown();
  host.key("enter");
  await settle();
  expect(host.overlays.length).toBe(1);
});

test("labelPress makes another node press like the field", async () => {
  let press: SelectLabelPress | undefined;
  const { root, host } = await setup({ labelPress: (p) => (press = p) });
  press!.onPointerDown();
  press!.onPress();
  await settle();
  expect(host.overlays.length).toBe(1);
  host.pressOutside();
  press!.onPointerDown();
  press!.onPress();
  await settle();
  expect(host.overlays.length).toBe(0);
  expect(host.focused()).toBe(root);
});

test("a click chooses; letters jump on the field and in the menu", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await setup({ onValueChange });
  // On the closed field a letter chooses the next option that starts with it.
  host.keyDown("c");
  expect(onValueChange).toHaveBeenLastCalledWith("Canada", { value: "Canada", label: "Canada" });
  expect(host.spoken.at(-1)).toBe("Canada");
  host.keyDown("c");
  expect(onValueChange).toHaveBeenLastCalledWith("Chile", { value: "Chile", label: "Chile" });
  root.click();
  await settle();
  const list = rows(host);
  expect(host.focused()).toBe(list[1]);
  host.keyDown("e");
  expect(host.focused()).toBe(list[4]);
  list[2]!.click();
  expect(onValueChange).toHaveBeenLastCalledWith("China", { value: "China", label: "China" });
  expect(host.overlays.length).toBe(0);
});

test("groups head their first option; clearable adds an option that clears", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await setup({
    items: [
      { group: "Fruit", options: ["Apple", { value: "pear", label: "Pear", description: "Green" }] },
      { group: "Veg", options: ["Kale"] },
    ],
    defaultValue: "pear",
    clearable: true,
    onValueChange,
  });
  expect(root.label).toBe("Country, pop-up button, Pear");
  host.key("enter");
  await settle();
  const list = rows(host);
  expect(list.map((r) => r.label)).toEqual(["Choose, 1 of 4", "Fruit, Apple, 2 of 4", "Pear, Green, selected, 3 of 4", "Veg, Kale, 4 of 4"]);
  expect(texts(list[1]!)).toEqual(["Fruit", "Apple"]);
  expect(host.focused()).toBe(list[2]);
  host.key("up");
  host.key("up");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith(null, null);
  expect(texts(root)[0]).toBe("Choose");
});

test("search filters as letters are typed, on the field or on an option", async () => {
  const onValueChange = vi.fn();
  const { host } = await setup({ search: selectSearch(), onValueChange });
  host.key("enter");
  await settle();
  // The first option has focus; typing there searches.
  host.type("ch");
  await settle();
  let list = rows(host);
  const field = list[0]!;
  expect(list.slice(1).map((r) => r.label)).toEqual(["Chile, 1 of 2", "China, 2 of 2"]);
  expect(host.focused()).toBe(list[1]);
  host.keyDown("Backspace");
  host.keyDown("Backspace");
  host.type("zz");
  await settle();
  list = rows(host);
  expect(list.length).toBe(1);
  expect(texts(host.overlays[0]!)).toContain("No results");
  // With nothing left the field has focus, and Backspace there deletes too.
  expect(host.focused()).toBe(field);
  host.keyDown("Backspace");
  host.keyDown("Backspace");
  await settle();
  list = rows(host);
  expect(list.length).toBe(6);
  expect(host.focused()).toBe(field);
  // Down reaches the options, Up the field again, where OK edits.
  host.key("down");
  expect(host.focused()).toBe(list[1]);
  host.key("up");
  expect(host.focused()).toBe(field);
  expect(host.key("up")).toBe(true);
  host.key("enter");
  host.type("egy");
  await settle();
  list = rows(host);
  expect(list.slice(1).map((r) => r.label)).toEqual(["Egypt, 1 of 1"]);
  // Down leaves the field for the results.
  host.key("down");
  expect(host.focused()).toBe(list[1]);
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("Egypt", { value: "Egypt", label: "Egypt" });
});

test("disabled: no menu, no letters", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await setup({ disabled: true, onValueChange });
  expect(root.label).toBe("Country, pop-up button, Choose, dimmed");
  root.click();
  host.keyDown("c");
  await settle();
  expect(host.overlays.length).toBe(0);
  expect(onValueChange).not.toHaveBeenCalled();
});

test("a long value and long options keep to one line, cut with an ellipsis, and are announced whole", async () => {
  const long = "examples/a-very-long-folder-name/another-folder/scene-with-a-long-name.ts";
  const { root, host } = await setup({ items: [long, "short.ts"], defaultValue: long, width: 220, menuWidth: 260 });
  const value = [...root.walk()].find((n) => n.kind === "text")!;
  expect(value.props.maxLines).toBe(1);
  expect(value.props.width).toBeLessThan(220);
  expect(value.text.endsWith("…")).toBe(true);
  expect(root.label).toBe(`Country, pop-up button, ${long}`);
  host.key("enter");
  await settle();
  const [first, second] = rows(host);
  const [label] = [...first!.walk()].filter((n) => n.kind === "text");
  expect(label!.props.maxLines).toBe(1);
  expect(label!.props.width).toBeLessThan(260);
  expect(label!.text.endsWith("…")).toBe(true);
  expect(first!.label).toBe(`${long}, selected, 1 of 2`);
  expect(texts(second!)).toEqual(["short.ts"]);
});

test("a new look while the menu is open recolors the options in place: the focused one stays, and OK chooses it", async () => {
  const [color, setColor] = createSignal<Color>("#ff0000ff");
  const onValueChange = vi.fn();
  const mounted = await mount(() => <Select autofocus label="Country" items={countries} defaultValue="Chile" onValueChange={onValueChange} look={{ textColor: color(), focusTextColor: color(), checkColor: color() }} />);
  await Promise.resolve();
  const { host } = mounted;
  host.key("enter");
  await settle();
  host.key("down");
  const list = rows(host);
  const colorOf = (n: TestNode) => [...n.walk()].find((x) => x.kind === "text")!.props.color;
  expect(host.focused()).toBe(list[2]);
  setColor("#00ff00ff");
  flush();
  expect(rows(host)).toEqual(list);
  expect(host.focused()).toBe(list[2]);
  expect([colorOf(list[0]!), colorOf(list[2]!)]).toEqual(["#00ff00ff", "#00ff00ff"]);
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("China", { value: "China", label: "China" });
});
