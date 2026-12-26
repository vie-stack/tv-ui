import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import { NumberInput, type NumberInputProps } from "./NumberInput";

const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);

async function setup(props: Partial<NumberInputProps> = {}) {
  const mounted = await mount(() => <NumberInput label="Copies" fontSize={20} autofocus {...props} />);
  await Promise.resolve();
  const [minus, field, plus] = mounted.root.children as [TestNode, TestNode, TestNode];
  return { ...mounted, minus, field, plus };
}

test("focus lands on the field; Left and Right reach the buttons, which step and announce", async () => {
  const onValueChange = vi.fn();
  const { host, minus, field, plus } = await setup({
    defaultValue: 5,
    onValueChange,
  });
  expect(host.focused()).toBe(field);
  expect(texts(field)).toContain("5");
  host.key("right");
  expect(host.focused()).toBe(plus);
  expect(plus.label).toBe("Increase");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith(6);
  expect(host.spoken.at(-1)).toBe("6");
  host.key("left");
  host.key("left");
  expect(host.focused()).toBe(minus);
  host.key("enter");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith(4);
  expect(texts(field)).toContain("4");
});

test("while editing, Up and Down step; when not, they are left for navigation; Page keys step by largeStep", async () => {
  const onValueChange = vi.fn();
  const { host } = await setup({
    defaultValue: 10,
    step: 5,
    largeStep: 2,
    onValueChange,
  });
  expect(host.key("up")).toBe(false);
  host.keyDown("PageUp");
  expect(onValueChange).toHaveBeenLastCalledWith(20);
  host.key("enter");
  host.keyDown("ArrowUp");
  expect(onValueChange).toHaveBeenLastCalledWith(25);
  host.keyDown("ArrowDown");
  host.keyDown("ArrowDown");
  expect(onValueChange).toHaveBeenLastCalledWith(15);
});

test("typing keeps a draft of a number; editing ends with the value in range and grouped", async () => {
  const onValueChange = vi.fn();
  const { host, field, plus } = await setup({
    min: 0,
    max: 5000,
    separator: ",",
    onValueChange,
  });
  host.key("enter");
  host.type("12a34");
  expect(onValueChange).toHaveBeenLastCalledWith(1234);
  // Full-width digits type as 0-9; a second decimal mark or a minus (min 0) is refused.
  host.type("５-.");
  expect(texts(field)).toContain("12345");
  host.keyDown("Enter");
  expect(onValueChange).toHaveBeenLastCalledWith(5000);
  expect(texts(field)).toContain("5,000");
  expect(plus.disabled).toBe(true);
});

test("decimals follow the step; a paste reads grouped and other scripts' digits", async () => {
  const onValueChange = vi.fn();
  const { host, field } = await setup({ step: 0.25, onValueChange });
  host.key("enter");
  host.type("1.234");
  expect(texts(field)).toContain("1.23");
  host.keyDown("Enter");
  host.key("enter");
  host.keyDown("Backspace");
  host.keyDown("Backspace");
  host.keyDown("Backspace");
  host.keyDown("Backspace");
  host.textInput?.paste("１,２3.5");
  expect(onValueChange).toHaveBeenLastCalledWith(123.5);
  host.keyDown("ArrowUp");
  expect(onValueChange).toHaveBeenLastCalledWith(123.75);
});

test("disabled and readOnly: the buttons do nothing", async () => {
  const onValueChange = vi.fn();
  const { minus, plus } = await setup({
    defaultValue: 1,
    readOnly: true,
    onValueChange,
  });
  expect(minus.disabled).toBe(true);
  expect(plus.disabled).toBe(true);
  plus.click();
  expect(onValueChange).not.toHaveBeenCalled();
});

test("a held button repeats", async () => {
  vi.useFakeTimers();
  try {
    const onValueChange = vi.fn();
    const { plus } = await setup({ defaultValue: 0, onValueChange });
    plus.pointerDown();
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    await vi.advanceTimersByTimeAsync(400 + 80 * 3);
    expect(onValueChange).toHaveBeenLastCalledWith(5);
    plus.pointerUp(0, 0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(onValueChange).toHaveBeenLastCalledWith(5);
  } finally {
    vi.useRealTimers();
  }
});

test("the buttons draw the minus and plus icons, and the number sits centered between them", async () => {
  const { host, minus, field, plus } = await setup({ defaultValue: 12, width: 360 });
  expect(host.images.length).toBe(2);
  expect([...minus.walk()].some((n) => n.kind === "image")).toBe(true);
  expect([...plus.walk()].some((n) => n.kind === "image")).toBe(true);
  // The field is 360 - 2 * (buttons 43 + gap 8) = 258 wide; "12" is 20 pixels: (258 - 20 - 2) / 2.
  const line = [...field.walk()].find((n) => n.kind === "text" && n.text === "12")!;
  expect(line.get("x")).toBe(118);
});

test('textAlign="start" keeps the number at the field\'s start', async () => {
  const { field } = await setup({ defaultValue: 12, textAlign: "start" });
  const line = [...field.walk()].find((n) => n.kind === "text" && n.text === "12")!;
  expect(Math.abs(line.get("x") as number)).toBe(0);
});

test("without the adapter's images the buttons draw their − and + from bars", async () => {
  const host = createTestHost();
  Object.assign(host, { Image: undefined });
  const mounted = await mount(() => <NumberInput label="Copies" fontSize={20} defaultValue={1} />, host);
  const [minus, , plus] = mounted.root.children as [TestNode, TestNode, TestNode];
  expect([...minus.walk(), ...plus.walk()].some((n) => n.kind === "image")).toBe(false);
  // − is one bar, + two.
  expect([...minus.walk()].filter((n) => n.kind === "box" && n.get("color") === "#fafafaff").length).toBe(1);
  expect([...plus.walk()].filter((n) => n.kind === "box" && n.get("color") === "#fafafaff").length).toBe(2);
});

test("onEditingChange tells when typing begins, and its end after the kept value", async () => {
  const said: unknown[] = [];
  const { host, field } = await setup({ min: 5, defaultValue: 30, onValueChange: (v: number | null) => void said.push(v), onEditingChange: (on: boolean) => void said.push(on) });
  field.focus();
  host.keyDown("Enter");
  flush();
  expect(said).toEqual([true]);
  for (const key of ["Backspace", "Backspace", "3"]) host.keyDown(key);
  flush();
  host.keyDown("Enter");
  flush();
  expect(said.slice(-3)).toEqual([3, 5, false]);
});
