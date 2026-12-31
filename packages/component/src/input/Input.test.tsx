import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, type TextField } from "@tv-ui/base";
import { darkTheme, ThemeProvider } from "../theme";
import { NumberInput } from "../number-input";
import { Input, type InputProps } from "./Input";

const c = darkTheme.colors;

async function setup(props: Partial<InputProps> = {}) {
  let field!: TextField;
  const mounted = await mount(() => <Input label="Email" fieldRef={(f) => (field = f)} {...props} />);
  const { root } = mounted;
  const input = root.find((n) => n.kind === "focusable" && n.label?.startsWith("Email") === true)!;
  const frame = root.children.find((n) => n.kind === "list")!;
  return { ...mounted, field, input, frame, texts: () => texts(root) };
}

const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);
const buttons = (frame: TestNode) => frame.children.filter((n) => n.kind === "focusable").slice(1);

test("shows the label above, the field in a frame, and takes text", async () => {
  const onValueChange = vi.fn();
  const { host, input, field, texts } = await setup({ placeholder: "you@example.com", onValueChange });
  expect(texts()).toContain("Email");
  expect(texts()).toContain("you@example.com");
  input.focus();
  host.key("enter");
  host.type("ada@example.com");
  expect(field.value()).toBe("ada@example.com");
  expect(onValueChange).toHaveBeenLastCalledWith("ada@example.com", "ada@example.com");
  expect(input.label).toBe("Email, text field, ada@example.com");
});

test("the frame shows the ring on focus and a darker fill while editing", async () => {
  const { host, input, frame } = await setup();
  expect(frame.get("border")).toEqual({ width: 2, color: c.border });
  expect(frame.get("color")).toBe(c.surface);
  input.focus();
  flush();
  expect(frame.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring });
  host.key("enter");
  flush();
  expect(frame.get("color")).toBe(c.background);
});

test("error paints the frame red and replaces the description below", async () => {
  const { frame, texts, input } = await setup({ description: "We never share it", error: "Enter a valid email" });
  expect(frame.get("border")).toEqual({ width: 2, color: c.destructive });
  expect(texts()).toContain("Enter a valid email");
  expect(texts()).not.toContain("We never share it");
  expect(input.label).toContain("invalid");
  expect(input.label).toContain("Enter a valid email");
});

test("sizes follow the theme's type scale", async () => {
  for (const size of ["sm", "md", "lg"] as const) {
    const { frame } = await setup({ size });
    expect(frame.get("height")).toBe(darkTheme.typography[size].lineHeight + 2 * darkTheme.spacing.xs);
  }
});

test("the clear button appears with a value, clears it and gives focus back to the field", async () => {
  const onValueChange = vi.fn();
  const { frame, input, field } = await setup({ clearable: true, defaultValue: "ada", onValueChange });
  const [clear] = buttons(frame);
  expect(clear?.label).toBe("Clear");
  clear!.focus();
  clear!.press();
  flush();
  expect(field.value()).toBe("");
  expect(onValueChange).toHaveBeenLastCalledWith("", "");
  expect(buttons(frame)).toHaveLength(0);
  expect(input.states.has("$focus")).toBe(true);
});

test("no clear button while empty, disabled or read-only", async () => {
  expect(buttons((await setup({ clearable: true })).frame)).toHaveLength(0);
  expect(buttons((await setup({ clearable: true, defaultValue: "a", readOnly: true })).frame)).toHaveLength(0);
  expect(buttons((await setup({ clearable: true, defaultValue: "a", disabled: true })).frame)).toHaveLength(0);
});

test("a masked field with revealable toggles between dots and the text", async () => {
  const { frame, field, texts } = await setup({ masked: true, revealable: true, defaultValue: "abc" });
  expect(field.display()).toBe("•••");
  const [reveal] = buttons(frame);
  expect(reveal?.label).toBe("Show password");
  reveal!.press();
  flush();
  expect(field.display()).toBe("abc");
  expect(reveal!.label).toBe("Hide password");
  expect(texts()).toContain("Hide");
});

test("showCount counts against maxLength and turns red at the limit", async () => {
  const { host, input, root } = await setup({ maxLength: 3, showCount: true });
  const counter = () => root.find((n) => n.kind === "text" && /^\d+\/3$/.test(n.text))!;
  expect(counter().text).toBe("0/3");
  input.focus();
  host.key("enter");
  host.type("abcd");
  expect(counter().text).toBe("3/3");
  expect(counter().get("color")).toBe(c.destructive);
});

test("string prefix and suffix are drawn muted; loading adds an indicator and is announced", async () => {
  const { texts, input, root } = await setup({ prefix: "https://", suffix: "kg", loading: true });
  expect(texts()).toEqual(expect.arrayContaining(["https://", "kg"]));
  const prefix = root.find((n) => n.kind === "text" && n.text === "https://")!;
  expect(prefix.get("color")).toBe(c.mutedForeground);
  expect(input.label).toContain("loading");
});

test("controlled: the value follows the prop", async () => {
  const onValueChange = vi.fn();
  const { host, input, field } = await setup({ value: "fixed", onValueChange });
  input.focus();
  host.key("enter");
  host.type("!");
  expect(onValueChange).toHaveBeenLastCalledWith("fixed!", "fixed!");
  expect(field.value()).toBe("fixed");
});

test("disabled dims the whole field and keeps it out of focus", async () => {
  const { root, input } = await setup({ disabled: true });
  expect(root.get("alpha")).toBe(0.4);
  expect(input.focusable).toBe(false);
});

test("appearance={false} drops the frame", async () => {
  const { frame } = await setup({ appearance: false });
  expect(frame.get("color")).toBe("#00000000");
  expect(frame.get("border")).toEqual({ width: 0, color: c.border });
});

test("a label longer than the field is cut to the field's width on one line", async () => {
  const { root } = await mount(() => <Input width={120} label="The name of the project on disk" />);
  await Promise.resolve();
  const label = root.children[0]!;
  expect(label.kind).toBe("text");
  expect(label.get("width")).toBe(120);
  expect(label.props.maxLines).toBe(1);
});

test("the theme's fieldInset is the room at both sides of every Input's text, one-line and multi-line; a Number Input keeps its own", async () => {
  const sides = async (fieldInset?: number) => {
    const { root } = await mount(() => (
      <ThemeProvider theme={{ ...darkTheme, fieldInset }}>
        <Box>
          <Input width={400} />
          <Input width={400} multiline rows={3} />
          <Input width={400} size="lg" />
          <NumberInput width={400} />
        </Box>
      </ThemeProvider>
    ));
    const frames = [...root.walk()].filter((n) => n.kind === "list");
    // The text's own box: the frame less the room on both sides.
    return frames.map((n) => [(n.get("padding") as [number, number])[1], [...n.walk()].find((f) => f.kind === "focusable" && n !== frames[3])?.get("width")]);
  };
  const { xs, sm, md } = darkTheme.spacing;
  expect((await sides()).map(([x]) => x)).toEqual([sm, sm, md, xs]);
  const own = await sides(24);
  expect(own.map(([x]) => x)).toEqual([24, 24, 24, xs]);
  expect(own.slice(0, 3).map(([, w]) => w)).toEqual([352, 352, 352]);
});

test("the theme's fieldHeight makes every one-line field that tall, its text in the middle; a longer line keeps its own, and a multi-line field's first line sits as a one-line field's", async () => {
  const heights = async (fieldHeight?: number) => {
    const { root } = await mount(() => (
      <ThemeProvider theme={{ ...darkTheme, fieldHeight }}>
        <Box>
          <Input />
          <NumberInput />
          <Input size="lg" />
          <Input multiline rows={3} />
        </Box>
      </ThemeProvider>
    ));
    return [...root.walk()].filter((n) => n.kind === "list").map((n) => [n.get("height"), (n.get("padding") as [number, number])[0]]);
  };
  const { md, lg } = darkTheme.typography;
  const own = [[md.lineHeight + 16, 8], [md.lineHeight + 16, 8], [lg.lineHeight + 16, 8], [3 * md.lineHeight + 16, 8]];
  expect(await heights()).toEqual(own);
  expect(await heights(64)).toEqual([[64, 12], [64, 12], own[2], [3 * md.lineHeight + 24, 12]]);
});
