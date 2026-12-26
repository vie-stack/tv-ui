import { expect, test } from "vitest";
import { flush } from "solid-js";
import { focusFill, hoverTint, withAlpha } from "@tv-ui/core";
import { HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme } from "../theme";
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
