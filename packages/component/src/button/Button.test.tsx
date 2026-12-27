import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { Box } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { NARROW_CONTROL_HEIGHT, narrowTheme } from "@tv-ui/core";
import { ThemeProvider, darkTheme } from "../theme";
import { Button } from "./Button";

const c = darkTheme.colors;

test("primary md button: theme colors, size, focus style, label and Enter", async () => {
  const onPress = vi.fn();
  const { root } = await mount(() => <Button onPress={onPress}>Play</Button>);
  expect(root.get("color")).toBe(c.primary);
  expect(root.get("height")).toBe(darkTheme.typography.md.lineHeight + 2 * darkTheme.spacing.xs);
  expect(root.get("scale")).toBe(1);
  expect(root.label).toBe("Play");
  const text = root.children[0]!;
  expect(text.props.color).toBe(c.primaryForeground);
  // Focus turns it to the focus fill and its text to the fill's text; no ring, no scale.
  root.focus();
  expect(root.get("scale")).toBe(1);
  expect(root.get("color")).toBe(c.focus);
  expect(root.get("border")).toMatchObject({ width: 0 });
  expect(text.props.color).toBe(c.focusForeground);
  root.press();
  expect(onPress).toHaveBeenCalledOnce();
  expect(text.text).toBe("Play");
});

test("focusStyle ring (or the theme's focus.buttons) draws the ring outside instead of the fill", async () => {
  const { root } = await mount(() => <Button focusStyle="ring">Play</Button>);
  root.focus();
  expect(root.get("color")).toBe(c.primary);
  expect(root.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: -1 });
  expect(root.children[0]!.props.color).toBe(c.primaryForeground);
  const inner = { ...darkTheme, focus: { ...darkTheme.focus, buttons: "ring" as const, ring: "inner" as const } };
  const { root: themed } = await mount(() => (
    <ThemeProvider theme={inner}>
      <Button>Play</Button>
    </ThemeProvider>
  ));
  const button = themed.find((n) => n.kind === "focusable")!;
  button.focus();
  expect(button.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring });
});

test("no scale on focus by default; a theme with focus.scale above 1 opts in", async () => {
  const grow = { ...darkTheme, focus: { ...darkTheme.focus, scale: 1.08 } };
  const { root } = await mount(() => (
    <ThemeProvider theme={grow}>
      <Button>Play</Button>
    </ThemeProvider>
  ));
  const button = root.find((n) => n.kind === "focusable")!;
  expect(button.get("scale")).toBe(1);
  button.focus();
  expect(button.get("scale")).toBe(1.08);
});

test("scale animates with the theme's motion", async () => {
  const { root } = await mount(() => <Button>Play</Button>);
  expect(root.props.transition).toEqual({ scale: { duration: darkTheme.motion.duration, easing: darkTheme.motion.easing } });
});

test("variants and sizes map to tokens", async () => {
  const { root: danger } = await mount(() => <Button variant="danger" size="lg">Delete</Button>);
  expect(danger.get("color")).toBe(c.destructive);
  expect(danger.get("height")).toBe(darkTheme.typography.lg.lineHeight + 2 * darkTheme.spacing.xs);
  const { root: ghost } = await mount(() => <Button variant="ghost" label="Back to home">Back</Button>);
  expect(ghost.get("color")).toBe("#00000000");
  expect(ghost.label).toBe("Back to home");
});

test("fits its text unless a width is given", async () => {
  const { root: fit } = await mount(() => <Button>Play</Button>);
  expect(fit.get("justify")).toBe("start");
  const { root: fixed } = await mount(() => <Button width={320}>Play</Button>);
  expect(fixed.get("justify")).toBe("center");
});

test("disabled: 40% opacity and no press", async () => {
  const onPress = vi.fn();
  const { root } = await mount(() => <Button disabled onPress={onPress}>Play</Button>);
  expect(root.get("alpha")).toBe(0.4);
  root.press();
  expect(onPress).not.toHaveBeenCalled();
});

test("on a phone held upright a medium or large button is a finger's size, a small one stays compact", async () => {
  const ratio = 390 / 960;
  const phone = narrowTheme(darkTheme, 960, ratio);
  const height = async (size: "sm" | "md" | "lg") => {
    const { root } = await mount(() => (
      <ThemeProvider theme={phone}>
        <Button size={size}>More</Button>
      </ThemeProvider>
    ));
    return root.find((n) => n.kind === "focusable")!.get("height") as number;
  };
  for (const size of ["md", "lg"] as const) expect(Math.abs((await height(size)) * ratio - NARROW_CONTROL_HEIGHT)).toBeLessThan(1);
  expect(await height("sm")).toBe(phone.typography.sm.lineHeight + 2 * phone.spacing.xs);
  // A TV keeps its line with spacing.xs above and below.
  const { root } = await mount(() => <Button size="lg">More</Button>);
  expect(root.get("height")).toBe(darkTheme.typography.lg.lineHeight + 2 * darkTheme.spacing.xs);
});

test("an icon is drawn before the text, as high as its line, and comes and goes in place; it is not announced", async () => {
  const [on, setOn] = createSignal(true);
  const icon = (size: number) => <Box width={size} height={size} color="#123456ff" />;
  const { root } = await mount(() => (
    <Button size="sm" icon={on() ? icon : undefined}>
      Play
    </Button>
  ));
  expect(root.children.map((n) => n.kind)).toEqual(["box", "text"]);
  expect(root.children[0]!.get("height")).toBe(darkTheme.typography.sm.lineHeight);
  expect(root.label).toBe("Play");
  setOn(false);
  flush();
  expect(root.children.map((n) => n.kind)).toEqual(["text"]);
});
