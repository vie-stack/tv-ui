import { expect, test } from "vitest";
import { flush } from "solid-js";
import { focusFill, hoverTint, withAlpha } from "@tv-ui/core";
import { HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme, lightTheme } from "../theme";
import { link, rotateCw } from "../icons";
import { Menu } from "./Menu";

const c = darkTheme.colors;
const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

test("the item under the pointer takes the theme's hover fill, a destructive one a faint destructive; the focused one keeps the focus fill, a disabled one is dimmed", async () => {
  const { host } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={darkTheme}>
        <Menu open x={100} y={100} label="Layer" onClose={() => {}} items={[{ label: "Hide" }, { label: "Delete", destructive: true }, { label: "Lock", disabled: true }]} />
      </ThemeProvider>
    );
  });
  await settle();
  const item = (label: string) => [...host.overlays[0]!.walk()].find((n: TestNode) => n.kind === "focusable" && n.label?.startsWith(label))!;
  const [hide, del] = [item("Hide"), item("Delete")];
  // The adapter shows `$hover` on the node under the pointer: a fill, never a ring.
  expect(del.props.style).toEqual({ color: "#00000000", $hover: { color: withAlpha(c.destructive, HOVER_TINT) } });
  expect(hide.props.style.color).toBe(focusFill(darkTheme).fill);
  expect(item("Lock").props.style.$disabled).toEqual({ alpha: 0.4 });
  del.focus();
  await settle();
  expect(hide.props.style).toEqual({ color: "#00000000", $hover: { color: hoverTint("#00000000", c.foreground, c.background, HOVER_TINT) } });
  expect(del.props.style.color).toBe(focusFill(darkTheme).fill);
});

test.each([
  ["dark", darkTheme],
  ["light", lightTheme],
])("a vector icon takes its item's text color in the %s theme and keeps its picture as the focus moves; every label starts after the icons' column", async (_name, theme) => {
  const { host } = await mount(() => (
    <ThemeProvider theme={theme}>
      <Menu
        open
        x={100}
        y={100}
        onClose={() => {}}
        items={[
          { label: "Reload", icon: rotateCw },
          { label: "Copy", icon: link },
          { label: "Delete", icon: "x", destructive: true },
          { label: "Lock", icon: link, disabled: true },
          { label: "Plain" },
        ]}
      />
    </ThemeProvider>
  ));
  await settle();
  const item = (label: string) => [...host.overlays[0]!.walk()].find((n: TestNode) => n.kind === "focusable" && n.label === label)!;
  const icon = (label: string) => [...item(label).walk()].find((n) => n.kind === "image")!;
  const { ink } = focusFill(theme);
  const [reload, copy] = [icon("Reload"), icon("Copy")];
  expect(reload.props.color).toBe(ink);
  expect(reload.props.src).not.toBe(copy.props.src);
  expect(copy.props.color).toBe(theme.colors.surfaceForeground);
  expect(copy.props.width).toBe(theme.typography.md.fontSize);
  // A disabled item dims whole, its icon with it.
  expect(icon("Lock").props.color).toBe(theme.colors.surfaceForeground);
  expect(item("Lock").props.style.$disabled).toEqual({ alpha: 0.4 });
  // The same leading column in every item, one with a glyph or without an icon too.
  const columns = ["Reload", "Copy", "Delete", "Lock", "Plain"].map((label) => item(label).children[0]!.props.width);
  expect(new Set(columns)).toEqual(new Set([Math.round(theme.typography.md.fontSize * 1.2)]));
  item("Copy").focus();
  await settle();
  expect(icon("Reload")).toBe(reload);
  expect(icon("Copy")).toBe(copy);
  expect(reload.props.color).toBe(theme.colors.surfaceForeground);
  expect(copy.props.color).toBe(ink);
});
