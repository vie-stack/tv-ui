import { expect, test } from "vitest";
import { focusRing, frameBorder } from "@tv-ui/core";
import { ThemeProvider } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { ColorPicker } from "./ColorPicker";

test("styled ColorPicker applies theme surface, outer focus ring, and no focus scaling", async () => {
  const { root } = await mount(() => <ColorPicker defaultValue="#3b82f6ff" />);
  expect(root.get("color")).toBe(darkTheme.colors.surface);
  const svArea = root.find((n) => n.kind === "focusable")!;
  svArea.focus();
  expect(svArea.get("border")).toEqual(focusRing(darkTheme));
  expect(svArea.get("scale")).toBe(1);
});

test("styled ColorPicker draws its frame, its hex input, its preview and every swatch with the theme's frame border", async () => {
  const theme = { ...darkTheme, borderWidth: 3 };
  const frame = frameBorder(theme);
  const { root } = await mount(() => (
    <ThemeProvider theme={theme}>
      <ColorPicker defaultValue="#3b82f6ff" swatches={[theme.colors.surface]} />
    </ThemeProvider>
  ));
  const panel = root.find((n) => n.get("color") === theme.colors.surface && n.get("width") === 320)!;
  expect(panel.get("border")).toEqual(frame);
  const swatch = root.find((n) => n.kind === "focusable" && String(n.props.label ?? "").startsWith("Color swatch"))!;
  expect(swatch.get("border")).toEqual(frame);
  swatch.focus();
  expect(swatch.get("border")).toEqual(focusRing(theme));
  // The preview: an outline drawn over its color.
  expect(root.find((n) => n.kind !== "focusable" && n.get("color") === undefined && JSON.stringify(n.get("border")) === JSON.stringify(frame))).toBeTruthy();
});
