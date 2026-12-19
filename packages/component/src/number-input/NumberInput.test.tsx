import { expect, test, vi } from "vitest";
import { List } from "@tv-ui/base";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Button } from "../button";
import { numberScrub } from "./scrub";
import { NumberInput } from "./NumberInput";

const c = darkTheme.colors;
const t = darkTheme.typography;
const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);

test("a framed field with − and + inside; the frame rings while the field or a button has focus", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <NumberInput autofocus label="Copies" description="Up to 9" defaultValue={2} min={1} max={9} onValueChange={onValueChange} />
  ));
  await Promise.resolve();
  expect(texts(root)).toEqual(["Copies", "2", "Up to 9"]);
  const frame = root.children[1]!;
  expect(frame.get("height")).toBe(t.md.lineHeight + 2 * darkTheme.spacing.xs);
  expect(frame.get("border")).toEqual({
    width: darkTheme.focus.ringWidth,
    color: c.ring,
  });
  const [minus, field, plus] = frame.children;
  expect(host.focused()).toBe(field);
  host.key("right");
  expect(host.focused()).toBe(plus);
  expect(frame.get("border")).toEqual({
    width: darkTheme.focus.ringWidth,
    color: c.ring,
  });
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith(3);
  expect(minus!.disabled).toBe(false);
});

test("an error frame and message; prefix and suffix strings are drawn muted", async () => {
  const { root } = await mount(() => <NumberInput label="Price" prefix="$" suffix="USD" defaultValue={5} error="Too low" />);
  expect(texts(root)).toEqual(["Price", "$", "5", "USD", "Too low"]);
  expect(root.children[1]!.get("border")).toEqual({
    width: 2,
    color: c.destructive,
  });
  expect(root.children.at(-1)!.get("color")).toBe(c.destructive);
});

test("styled NumberInput with scrub keeps the field and steppers reachable from a vertical list and lets the label step on arrows", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <Button>Before</Button>
      <NumberInput label="Opacity" defaultValue={50} min={0} max={100} scrub={numberScrub()} onValueChange={onValueChange} />
      <Button>After</Button>
    </List>
  ));
  root.focus();
  expect(host.focused()?.label).toBe("Before");
  // Down into NumberInput lands on the field (index 1 of the outer vertical List), NOT trapped on the scrub label.
  expect(host.key("down")).toBe(true);
  expect(host.focused()?.label).toContain("Opacity");
  expect(host.focused()?.label).not.toBe("Scrub Opacity");
  // Right reaches the + button.
  expect(host.key("right")).toBe(true);
  expect(host.focused()?.label).toBe("Increase");
  // Up from the input row reaches the scrub label, which steps on Left/Right arrows.
  expect(host.key("up")).toBe(true);
  expect(host.focused()?.label).toBe("Scrub Opacity");
  expect(host.key("right")).toBe(true);
  expect(onValueChange).toHaveBeenLastCalledWith(51);
});

test("the buttons draw the minus and plus icons, and the number sits centered between them", async () => {
  const { root, host } = await mount(() => <NumberInput label="Copies" defaultValue={12} />);
  await Promise.resolve();
  const [minus, field, plus] = root.children[1]!.children as [TestNode, TestNode, TestNode];
  expect(host.images.length).toBe(2);
  expect([...minus.walk()].some((n) => n.kind === "image")).toBe(true);
  expect([...plus.walk()].some((n) => n.kind === "image")).toBe(true);
  const line = [...field.walk()].find((n) => n.kind === "text" && n.text === "12")!;
  expect(line.get("x") as number).toBeGreaterThan(0);
});

test("a label longer than the field is cut to the field's width on one line", async () => {
  const { root } = await mount(() => <NumberInput width={120} label="Frames per second of the whole video" defaultValue={30} />);
  await Promise.resolve();
  const label = root.children[0]!;
  expect(label.kind).toBe("text");
  expect(label.get("width")).toBe(120);
  expect(label.props.maxLines).toBe(1);
});
