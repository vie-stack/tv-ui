import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { NARROW_CONTROL_HEIGHT, hoverTint, narrowTheme } from "@tv-ui/core";
import { HOVER_TINT, usePointer } from "@tv-ui/base";
import { mount } from "@tv-ui/adapter-test";
import { Text } from "../host";
import { ThemeProvider, darkTheme } from "../theme";
import { Radio, RadioGroup } from "./Radio";

const c = darkTheme.colors;

test("options make the radios; OK checks one, which shows its dot and a primary ring", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <RadioGroup autofocus options={["Auto", "1080p", { value: "720p", label: "720p", description: "Saves data" }]} defaultValue="Auto" onValueChange={onValueChange} />
  ));
  await Promise.resolve();
  const [auto, hd, sd] = root.children;
  expect(host.focused()).toBe(auto);
  const ring = (radio: typeof auto) => radio!.children[0]!.children[0]!;
  expect(ring(auto).get("border")).toEqual({ width: 3, color: c.primary });
  expect(ring(auto).children[0]!.get("alpha")).toBe(1);
  host.key("down");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("1080p");
  flush();
  expect(ring(hd).children[0]!.get("alpha")).toBe(1);
  expect(ring(auto).children[0]!.get("alpha")).toBe(0);
  expect(ring(auto).get("border")).toEqual({ width: 3, color: c.border });
  expect(sd!.label).toBe("720p, radio button, not selected, 3 of 3, Saves data");
  expect(sd!.children[1]!.children.map((t) => t.text)).toEqual(["720p", "Saves data"]);
});

test("a horizontal group lays its radios in a row with medium spacing; disabled options dim", async () => {
  const { root } = await mount(() => (
    <RadioGroup orientation="horizontal" options={[{ value: 1, label: "One" }, { value: 2, label: "Two", disabled: true }]} />
  ));
  expect(root.orientation).toBe("horizontal");
  expect(root.get("gap")).toBe(darkTheme.spacing.md);
  expect(root.children[1]!.states.has("$disabled")).toBe(true);
});

test("radios as children, with extra content, in sizes", async () => {
  const { root } = await mount(() => (
    <RadioGroup defaultValue="b">
      <Radio value="a" label="Basic" size="sm" />
      <Radio value="b" label="Premium" size="lg">
        <Text>$9.99 a month</Text>
      </Radio>
    </RadioGroup>
  ));
  const [basic, premium] = root.children;
  expect(basic!.children[1]!.children[0]!.get("fontSize" as "x")).toBe(darkTheme.typography.sm.fontSize);
  expect(premium!.label).toBe("Premium, radio button, selected, 2 of 2");
  expect(premium!.children[1]!.children.at(-1)!.children[0]!.text).toBe("$9.99 a month");
  // Sized from its measured label (half the font size per character here): padding, circle, gap, text.
  const lg = darkTheme.typography.lg;
  expect(premium!.get("width")).toBe(2 * darkTheme.spacing.sm + lg.lineHeight - 4 + darkTheme.spacing.sm + Math.ceil(7 * lg.fontSize * 0.5));
  // The group is as wide as its widest radio.
  expect(root.get("width")).toBe(premium!.get("width"));
});

test("hover keeps the outer row transparent and tints only the radio circle", async () => {
  const onHover = vi.fn();
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={darkTheme}>
        <RadioGroup defaultValue="a">
          <Radio value="a" label="Auto" onHover={onHover} />
          <Radio value="b" label="1080p" />
        </RadioGroup>
      </ThemeProvider>
    );
  });
  const [checkedRadio, uncheckedRadio] = root.children as [typeof root, typeof root];
  const circle = (r: typeof root) => r.children[0]!.children[0]!;
  expect(checkedRadio.props.style.$hover).toEqual({});
  expect(uncheckedRadio.props.style.$hover).toEqual({});

  // Unchecked radio hovered: outer row stays transparent, circle gets faint tint + mutedForeground border.
  uncheckedRadio.hover({ x: 10, y: 10 });
  expect(uncheckedRadio.get("color")).toBe("#00000000");
  expect(circle(uncheckedRadio).get("color")).toBe(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT));
  expect(circle(uncheckedRadio).get("border")).toEqual({ width: 3, color: c.mutedForeground });
  uncheckedRadio.hover(null);
  expect(circle(uncheckedRadio).get("color")).toBe("#00000000");
  expect(circle(uncheckedRadio).get("border")).toEqual({ width: 3, color: c.border });

  // Checked radio hovered: outer row stays transparent, circle and dot tint.
  checkedRadio.hover({ x: 10, y: 10 });
  expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({ x: 10, y: 10 }));
  expect(checkedRadio.get("color")).toBe("#00000000");
  const tintedPrimary = hoverTint(c.primary, c.foreground, c.background, HOVER_TINT);
  expect(circle(checkedRadio).get("color")).toBe(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT));
  expect(circle(checkedRadio).get("border")).toEqual({ width: 3, color: tintedPrimary });
  expect(circle(checkedRadio).children[0]!.get("color")).toBe(tintedPrimary);
  checkedRadio.hover(null);
  expect(onHover).toHaveBeenLastCalledWith(null);
  expect(circle(checkedRadio).get("color")).toBe("#00000000");
  expect(circle(checkedRadio).get("border")).toEqual({ width: 3, color: c.primary });
  expect(circle(checkedRadio).children[0]!.get("color")).toBe(c.primary);
});

test("on a phone held upright a radio's row is a finger's size, its content centered; a TV keeps its row", async () => {
  const ratio = 390 / 960;
  const phone = narrowTheme(darkTheme, 960, ratio);
  const { root } = await mount(() => (
    <ThemeProvider theme={phone}>
      <Radio value="vi" label="Tiếng Việt" />
    </ThemeProvider>
  ));
  const row = root.find((n) => n.kind === "focusable")!;
  const h = row.get("height") as number;
  expect(Math.abs(h * ratio - NARROW_CONTROL_HEIGHT)).toBeLessThan(1);
  const [top, , bottom] = row.get("padding") as unknown as number[];
  expect(top).toBe(Math.round((h - phone.typography.md.lineHeight) / 2));
  expect(bottom ?? top).toBe(top);
  const { root: tv } = await mount(() => <Radio value="vi" label="Tiếng Việt" />);
  const tvRow = tv.find((n) => n.kind === "focusable")!;
  expect(tvRow.get("height")).toBe(darkTheme.typography.md.lineHeight + 2 * darkTheme.spacing.xs);
});
