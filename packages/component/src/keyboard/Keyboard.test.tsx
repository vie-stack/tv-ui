import { flush } from "solid-js";
import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { ThemeProvider, darkTheme, lightTheme } from "../theme";
import { Keyboard } from "./Keyboard";
import { alphanumericGridLayout, compactAccentsLayout, vietnameseLayout } from "./layouts";

const tick = () => Promise.resolve().then(() => Promise.resolve());

test("theme keys: muted characters, secondary actions, primary Done, sized from the type scale, on a surface panel", async () => {
  const c = darkTheme.colors;
  const { root, host } = await mount(() => <Keyboard autofocus size="lg" />);
  await tick();
  expect(root.get("color")).toBe(c.surface);
  expect(root.get("padding")).toBe(darkTheme.spacing.sm);
  const key = (label: string) => root.find((n) => n.kind === "focusable" && n.label === label)!;
  const one = key("1");
  expect(host.focused()).toBe(one);
  const size = darkTheme.typography.lg.lineHeight + 2 * darkTheme.spacing.sm;
  expect(one.get("width")).toBe(size);
  expect(one.get("height")).toBe(size);
  // The focused key takes the focus fill.
  expect(one.get("color")).toBe(c.focus);
  expect(one.get("scale")).toBe(1);
  expect(key("2").get("color")).toBe(c.muted);
  expect(key("Space").get("color")).toBe(c.secondary);
  expect(key("Done").get("color")).toBe(c.primary);
  expect(key("q").get("scale")).toBe(1);
  expect(one.find((n) => n.kind === "text")!.props.fontSize).toBe(darkTheme.typography.lg.fontSize);
});

test("Shift on takes the primary fill; the light theme reaches the keys", async () => {
  const c = lightTheme.colors;
  const { root } = await mount(() => (
    <ThemeProvider theme={lightTheme}>
      <Keyboard panel={false} />
    </ThemeProvider>
  ));
  const shift = root.find((n) => n.kind === "focusable" && n.label === "Shift, off")!;
  expect(shift.get("color")).toBe(c.secondary);
  shift.press();
  flush();
  expect(shift.get("color")).toBe(c.primary);
  expect(root.find((n) => n.kind === "focusable" && n.label === "Q")!.get("color")).toBe(c.muted);
});

test("outline: keys with no fill and a border, the focused one filled in foreground; Shift, Space and Delete are icons", async () => {
  const c = darkTheme.colors;
  const type = darkTheme.typography.md;
  const { root, host } = await mount(() => <Keyboard autofocus variant="outline" layouts={[alphanumericGridLayout]} />);
  await tick();
  const key = (label: string) => root.find((n) => n.kind === "focusable" && n.label === label)!;
  const a = key("a");
  expect(host.focused()).toBe(a);
  expect(a.get("color")).toBe(c.foreground);
  expect(a.get("border")).toEqual({ width: 2, color: c.foreground });
  expect(a.find((n) => n.kind === "text")!.props.color).toBe(c.background);
  const b = key("b");
  expect(b.get("color")).toBe("#00000000");
  expect(b.get("border")).toEqual({ width: 2, color: c.border });
  expect(b.find((n) => n.kind === "text")!.props.color).toBe(c.foreground);
  // Clear's text is as large as a letter's.
  expect(key("Clear").find((n) => n.kind === "text")!.props.fontSize).toBe(type.fontSize);
  // Shift, Space and Delete draw an Icon in the text's color, and no text.
  for (const label of ["Shift, off", "Space", "Delete"]) {
    const icon = key(label).find((n) => n.kind === "image")!;
    expect(icon.props.width).toBe(type.fontSize);
    expect(icon.props.color).toBe(c.foreground);
    expect(key(label).find((n) => n.kind === "text")).toBeUndefined();
  }
  expect(key("Symbols").find((n) => n.kind === "text")!.text).toBe("#$%");
});

test("tone keys: the marks on a dotted circle as large as a letter key's text, at every size and variant", async () => {
  const t = darkTheme.typography;
  const tones = ["Sắc tone", "Huyền tone", "Hỏi tone", "Ngã tone", "Nặng tone"];
  const cases = [
    { size: "sm", variant: "filled", action: t.sm.fontSize },
    { size: "md", variant: "filled", action: t.sm.fontSize },
    { size: "lg", variant: "filled", action: t.md.fontSize },
    { size: "md", variant: "outline", action: t.md.fontSize },
  ] as const;
  for (const c of cases) {
    for (const layout of [vietnameseLayout, compactAccentsLayout]) {
      const { root } = await mount(() => <Keyboard size={c.size} variant={c.variant} layouts={[layout]} />);
      const text = (label: string) => root.find((n) => n.kind === "focusable" && n.label === label)!.find((n) => n.kind === "text")!;
      expect(tones.map((l) => text(l).props.children)).toEqual(["\u25cc\u0301", "\u25cc\u0300", "\u25cc\u0309", "\u25cc\u0303", "\u25cc\u0323"]);
      for (const l of tones) expect(text(l).props.fontSize).toBe(t[c.size].fontSize);
      expect(text("ă").props.fontSize).toBe(t[c.size].fontSize);
      if (layout === vietnameseLayout) expect(text("Delete").props.fontSize).toBe(c.action);
    }
  }
});
