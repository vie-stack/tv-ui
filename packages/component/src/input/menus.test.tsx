import { describe, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { hoverTint } from "@tv-ui/core";
import { HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { Input } from "./Input";
import { ThemeProvider, darkTheme, lightTheme } from "../theme";
import { contextMenu } from "./context-menu";
import { touchMenu } from "./touch-menu";
import type { TextField } from "@tv-ui/base";

const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await Promise.resolve();
    flush();
  }
};

describe("the styled menus", () => {
  test("the right-click menu takes the theme's look; `look` overrides parts of it", async () => {
    let field!: TextField;
    const { root, host } = await mount(() => (
      <ThemeProvider theme={lightTheme}>
        <Input label="Name" defaultValue="hello" extensions={[contextMenu({ look: { radius: 2 } })]} fieldRef={(f) => (field = f)} />
      </ThemeProvider>
    ));
    const node = root.find((n) => n.kind === "focusable" && !!n.label?.startsWith("Name"))!;
    expect(node.contextMenu(10, 10)).toBe(true);
    await settle();
    expect(field.editing()).toBe(true);
    const frame = host.overlays[0]!.children[0]!;
    expect(frame.get("color")).toBe(lightTheme.colors.surface);
    expect(frame.get("radius")).toBe(2);
    expect(frame.get("border")).toEqual({ width: 2, color: lightTheme.colors.border });
    const first = frame.children[0]!.children[0]!;
    expect(host.focused()).toBe(first);
    expect(first.get("color")).toBe(lightTheme.colors.focus);
    const label = first.children[0]!;
    expect(label.props.fontSize).toBe(lightTheme.typography.sm.fontSize);
  });

  test("with a pointer, an item of the right-click menu under it takes the theme's hover fill", async () => {
    const { root, host } = await mount(() => {
      usePointer();
      return (
        <ThemeProvider theme={lightTheme}>
          <Input label="Name" defaultValue="hello" extensions={[contextMenu()]} />
        </ThemeProvider>
      );
    });
    const node = root.find((n) => n.kind === "focusable" && !!n.label?.startsWith("Name"))!;
    node.contextMenu(10, 10);
    await settle();
    const second = host.overlays[0]!.children[0]!.children[0]!.children[1]!;
    const c = lightTheme.colors;
    expect(second.props.style).toEqual({ color: "#00000000", $hover: { color: hoverTint("#00000000", c.foreground, c.background, HOVER_TINT) } });
  });

  test("the touch menu takes the theme's look", async () => {
    const { root, host } = await mount(() => <Input label="Name" defaultValue="hello" extensions={[touchMenu()]} />);
    const node = root.find((n) => n.kind === "focusable" && !!n.label?.startsWith("Name"))!;
    node.click(10, 10, { pointerType: "touch", clicks: 2 });
    // A tap on the selection brings the menu up.
    node.click(20, 10, { pointerType: "touch" });
    await settle();
    const frame = host.overlays[0]!.children[0]!;
    expect(frame.get("color")).toBe(darkTheme.colors.surface);
    expect(frame.children[0]!.orientation).toBe("horizontal");
  });

  test("the theme's caret blink reaches every Input; the prop wins over it", async () => {
    vi.useFakeTimers();
    try {
      const fields: TextField[] = [];
      await mount(() => (
        <ThemeProvider theme={{ ...darkTheme, caret: { blink: false } }}>
          <Input label="A" fieldRef={(f) => fields.push(f)} />
          <Input label="B" caretBlink={200} fieldRef={(f) => fields.push(f)} />
        </ThemeProvider>
      ));
      const [steady, own] = fields as [TextField, TextField];
      own.startEditing();
      flush();
      expect(own.editing()).toBe(true);
      expect(own.caretOn()).toBe(true);
      vi.advanceTimersByTime(250);
      flush();
      expect(own.caretOn()).toBe(false);
      steady.startEditing();
      flush();
      expect(steady.editing()).toBe(true);
      // A blinking caret (500 ms by default) would be off by now.
      vi.advanceTimersByTime(750);
      flush();
      expect(steady.caretOn()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
