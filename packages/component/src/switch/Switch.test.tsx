import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { hoverTint } from "@tv-ui/core";
import { Box, HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme } from "../theme";
import { Switch } from "./Switch";

const c = darkTheme.colors;

test("Enter switches it on: track color, knob position, state and announcement follow", async () => {
  const onPressedChange = vi.fn();
  const { root } = await mount(() => <Switch label="Autoplay" onPressedChange={onPressedChange} />);
  const [label, track] = root.children as [typeof root, typeof root];
  const knob = track.children[0]!;
  expect(label.text).toBe("Autoplay");
  expect(root.label).toBe("Autoplay, off");
  expect(track.get("color")).toBe(c.muted);
  expect(track.props.transition).toEqual({ color: { duration: darkTheme.motion.duration, easing: darkTheme.motion.easing } });
  const offX = knob.get("x")!;

  root.press();
  flush();
  expect(onPressedChange).toHaveBeenLastCalledWith(true);
  expect(root.states.has("$pressed")).toBe(true);
  expect(root.label).toBe("Autoplay, on");
  expect(track.get("color")).toBe(c.primary);
  expect(knob.get("x")).toBeGreaterThan(offX);
});

test("focus fills the row; with focusStyle ring, the surface and the ring outside", async () => {
  const fill = await mount(() => <Switch label="Autoplay" />);
  fill.root.focus();
  expect(fill.root.get("color")).toBe(c.focus);
  expect(fill.root.find((n) => n.kind === "text")!.props.color).toBe(c.focusForeground);
  const { root } = await mount(() => <Switch label="Autoplay" focusStyle="ring" />);
  expect(root.get("color")).toBe("#00000000");
  root.focus();
  expect(root.get("color")).toBe(c.surface);
  expect(root.get("border")).toEqual({ width: darkTheme.focus.ringWidth, color: c.ring, offset: -1 });
});

test("disabled switch ignores Enter and cannot take focus", async () => {
  const onPressedChange = vi.fn();
  const { root } = await mount(() => <Switch label="Autoplay" disabled onPressedChange={onPressedChange} />);
  root.press();
  expect(onPressedChange).not.toHaveBeenCalled();
  expect(root.focusable).toBe(false);
  expect(root.get("alpha")).toBe(0.4);
});

test("hover keeps the outer row transparent and tints only the switch track", async () => {
  const onHover = vi.fn();
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={darkTheme}>
        <Switch label="Autoplay" onHover={onHover} />
      </ThemeProvider>
    );
  });
  const [, track] = root.children as [typeof root, typeof root];
  // Outer row suppresses Focusable's default hover tint so the label+track block never gets a fill.
  expect(root.props.style.$hover).toEqual({});
  expect(root.get("color")).toBe("#00000000");
  expect(track.get("color")).toBe(c.muted);

  root.hover({ x: 10, y: 10 });
  expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ x: 10, y: 10 }));
  expect(root.get("color")).toBe("#00000000");
  expect(track.get("color")).toBe(hoverTint(c.muted, c.foreground, c.background, HOVER_TINT));

  // Toggling on while hovered tints the on track color too.
  root.press();
  flush();
  expect(track.get("color")).toBe(hoverTint(c.primary, c.foreground, c.background, HOVER_TINT));

  root.hover(null);
  expect(onHover).toHaveBeenLastCalledWith(null);
  expect(track.get("color")).toBe(c.primary);
});

test("a description is a muted line under the label, announced after the state, in the focus fill's ink while focused, and wraps in the room the track leaves", async () => {
  const { root } = await mount(() => <Switch label="Autoplay" description="Trailers start by themselves" width={600} justify="space-between" />);
  const [texts, track] = root.children as [typeof root, typeof root];
  const [label, description] = texts.children as [typeof root, typeof root];
  expect([label.text, description.text]).toEqual(["Autoplay", "Trailers start by themselves"]);
  expect(description.get("color")).toBe(c.mutedForeground);
  expect(description.props.maxLines).toBe(2);
  expect(description.props.width).toBe(600 - 2 * darkTheme.spacing.sm - darkTheme.spacing.md - (track.get("width") as number));
  expect(root.label).toBe("Autoplay, off, Trailers start by themselves");
  root.focus();
  expect(description.get("color")).toBe(c.focusForeground);
  root.press();
  flush();
  expect(root.label).toBe("Autoplay, on, Trailers start by themselves");
  // With no width the switch fits its texts.
  const fit = await mount(() => <Switch label="Autoplay" description="Trailers" />);
  expect(fit.root.find((n) => n.text === "Trailers")!.props.width).toBeUndefined();
});

test("an icon is drawn before the label, as high as its line, and the description wraps in what it leaves; it is not announced", async () => {
  const icon = vi.fn((size: number) => <Box width={size} height={size} color="#123456ff" />);
  const { root } = await mount(() => <Switch label="Autoplay" description="Trailers" icon={icon} width={600} justify="space-between" />);
  const line = darkTheme.typography.md.lineHeight;
  expect(icon).toHaveBeenCalledWith(line);
  const [lead, track] = root.children as [typeof root, typeof root];
  expect(lead.children[0]!.get("width")).toBe(line);
  const description = root.find((n) => n.text === "Trailers")!;
  expect(description.props.width).toBe(600 - 2 * darkTheme.spacing.sm - darkTheme.spacing.md - (track.get("width") as number) - line - darkTheme.spacing.sm);
  expect(root.label).toBe("Autoplay, off, Trailers");
});

test("in a switch with a width the label takes the track's leavings, so the track stands at the row's end", async () => {
  const { root } = await mount(() => <Switch width={600} label="Autoplay the next episode" />);
  const [label, track] = root.children as [typeof root, typeof root];
  const { sm, md } = darkTheme.spacing;
  expect(sm + label.get("width")! + md + track.get("width")! + sm).toBe(600);
  expect(label.props.maxLines).toBe(2);
});
