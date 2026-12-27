import { expect, test, vi } from "vitest";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { darkTheme, ThemeProvider } from "../theme";
import { Select } from "./Select";
import { selectSearch } from "./search";

const c = darkTheme.colors;
const t = darkTheme.typography;
const settle = () => new Promise((r) => setTimeout(r, 0));
const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);

test("a framed field with its label and help; the menu is a surface card with the focus fill on the focused option", async () => {
  const { root, host } = await mount(() => (
    <Select autofocus label="Language" description="Used for menus" items={["English", "Deutsch"]} defaultValue="English" size="lg" />
  ));
  await Promise.resolve();
  // The field comes first, so focus given to the Select lands on it; the label is drawn above it.
  expect(texts(root)).toEqual(["English", "Language", "Used for menus"]);
  const field = root.children[0]!.children[0]!;
  expect(field.kind).toBe("focusable");
  expect(host.focused()).toBe(field);
  expect(field.get("y")).toBe(t.sm.lineHeight + darkTheme.spacing.xs);
  expect(root.children[0]!.get("height")).toBe(t.sm.lineHeight + darkTheme.spacing.xs + t.lg.lineHeight + 2 * darkTheme.spacing.xs);
  expect(field.get("height")).toBe(t.lg.lineHeight + 2 * darkTheme.spacing.xs);
  expect(field.get("width")).toBe(480);
  expect(field.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: -1 });
  host.key("enter");
  await settle();
  const card = host.overlays[0]!.children[0]!;
  expect(card.get("color")).toBe(c.surface);
  expect(card.get("border")).toEqual({ width: 2, color: c.border });
  const option = [...card.walk()].find((n) => n.kind === "focusable")!;
  expect(host.focused()).toBe(option);
  expect(option.children[0]!.get("color")).toBe(c.focus);
  expect(option.get("height")).toBe(t.lg.lineHeight + darkTheme.spacing.sm);
});

test("the theme's fieldHeight makes the field that tall, as an Input beside it; a longer line keeps its own", async () => {
  const height = async (fieldHeight?: number) => {
    const { root } = await mount(() => (
      <ThemeProvider theme={{ ...darkTheme, fieldHeight }}>
        <Select items={["A"]} />
      </ThemeProvider>
    ));
    return [...root.walk()].find((n) => n.kind === "focusable")!.get("height");
  };
  const plain = t.md.lineHeight + 2 * darkTheme.spacing.xs;
  expect([await height(), await height(plain + 20), await height(10)]).toEqual([plain, plain + 20, plain]);
});

test("an error turns the frame red and replaces the help; disabled dims it", async () => {
  const { root } = await mount(() => <Select items={["A"]} description="Help" error="Pick one" disabled />);
  expect(texts(root)).toEqual(["", "Pick one"]);
  expect(root.children[0]!.get("border")).toEqual({ width: 2, color: c.destructive });
  expect(root.get("alpha")).toBe(0.4);
});

test("the styled search field filters the options", async () => {
  const onValueChange = vi.fn();
  const { host } = await mount(() => <Select autofocus items={["Apple", "Banana", "Cherry"]} search={selectSearch()} onValueChange={onValueChange} />);
  await Promise.resolve();
  host.key("enter");
  await settle();
  host.type("an");
  await settle();
  const rows = [...host.overlays[0]!.walk()].filter((n) => n.kind === "focusable");
  expect(rows.slice(1).map((r) => r.label)).toEqual(["Banana, 1 of 1"]);
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("Banana", { value: "Banana", label: "Banana" });
});

test("a click or a tap on the label opens the menu and closes it again; focus goes back to the field", async () => {
  const onOpenChange = vi.fn();
  const { root, host } = await mount(() => <Select label="Language" items={["English", "Deutsch"]} defaultValue="English" onOpenChange={onOpenChange} />);
  await Promise.resolve();
  const field = root.children[0]!.children[0]!;
  const label = root.children[0]!.children[1]!;
  expect(label.kind).toBe("focusable");
  expect(texts(label)).toEqual(["Language"]);
  expect([label.get("x") ?? 0, label.get("y") ?? 0]).toEqual([0, 0]);
  expect(label.get("height")).toBe(t.sm.lineHeight);
  for (const type of ["mouse", "touch"] as const) {
    label.click(0, 0, { pointerType: type });
    await settle();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(host.overlays.length).toBe(1);
    label.click(0, 0, { pointerType: type });
    await settle();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(host.overlays.length).toBe(0);
    expect(host.focused()).toBe(field);
  }
  // The field and the label close what the other opened.
  field.click();
  await settle();
  label.click();
  await settle();
  expect(host.overlays.length).toBe(0);
  expect(host.focused()).toBe(field);
});

test("a disabled Select's label opens nothing", async () => {
  const { root, host } = await mount(() => <Select label="Language" items={["English"]} disabled />);
  root.children[0]!.children[1]!.click();
  await settle();
  expect(host.overlays.length).toBe(0);
});

test("a label longer than the field is cut to the field's width on one line", async () => {
  const { root } = await mount(() => <Select width={120} label="Frames per second of the whole video" items={[{ value: "30", label: "30" }]} />);
  await Promise.resolve();
  const label = root.children[0]!.children[1]!.children[0]!;
  expect(label.kind).toBe("text");
  expect(label.get("width")).toBe(120);
  expect(label.props.maxLines).toBe(1);
});

test("a label shorter than the field is laid out at the field's width, so it is never cut before the field ends", async () => {
  const { root } = await mount(() => <Select width={240} label="Length" items={[{ value: "30", label: "30 s" }]} />);
  await Promise.resolve();
  const label = root.children[0]!.children[1]!.children[0]!;
  expect(label.get("width")).toBe(240);
  expect(label.props.maxLines).toBe(1);
});
