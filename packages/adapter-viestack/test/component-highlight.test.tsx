import { describe, expect, test } from "vitest";
import { colorToNumber, withAlpha } from "@tv-ui/core";
import { Box, Highlight, HIGHLIGHT_TYPES, Text, darkTheme } from "@tv-ui/component";
import { kitChildren, metaOf } from "../src";
import { motion } from "../src/motion";
import { mount } from "./harness";

describe("adapter-viestack Highlight", () => {
  test("renders all 7 types on @js-stack/renderer nodes", async () => {
    for (const type of HIGHLIGHT_TYPES) {
      const { root, dispose } = await mount(() => (
        <Highlight type={type} animated={false}>
          Premiere
        </Highlight>
      ));
      expect(root._w).toBeGreaterThan(0);
      expect(root._h).toBeGreaterThan(0);
      expect(kitChildren(root).length).toBeGreaterThanOrEqual(2);
      dispose();
    }
  });

  test("highlight places the marker fill behind the text node", async () => {
    const { root, dispose } = await mount(() => <Highlight animated={false}>Watch</Highlight>);
    const [fill, text] = kitChildren(root);
    expect(fill!._color).toBe(colorToNumber(withAlpha(darkTheme.colors.ring, 0.35)));
    expect(fill!._radius).toBe(darkTheme.radius.sm);
    expect(text!.text).toBe("Watch");
    expect(text!._color).toBe(colorToNumber(darkTheme.colors.foreground));
    dispose();
  });

  test("circle and crossed-off render SVG image nodes tinted with color", async () => {
    for (const type of ["circle", "crossed-off"] as const) {
      const { root, dispose } = await mount(() => (
        <Highlight type={type} animated={false} color="#f59e0bff">
          Special
        </Highlight>
      ));
      const img = kitChildren(root)[1]!;
      const meta = metaOf(img);
      expect(meta?.kind).toBe("image");
      expect(meta?.props.svg).toBe(true);
      expect(String(meta?.props.src)).toContain("data:image/svg+xml,");
      expect(meta?.props.color).toBe("#f59e0bff");
      expect(img._w).toBe(root._w);
      expect(img._h).toBe(root._h);
      dispose();
    }
  });

  test("box, bracket, underline and strike-through draw exact geometry", async () => {
    const box = await mount(() => (
      <Highlight type="box" animated={false} color="#3b82f6ff">
        Boxed
      </Highlight>
    ));
    const frame = kitChildren(box.root)[1]!;
    expect(frame._borderWidth).toBe(3);
    expect(frame._borderColor).toBe(colorToNumber("#3b82f6ff"));
    box.dispose();

    const bracket = await mount(() => (
      <Highlight type="bracket" brackets="left" animated={false}>
        Left
      </Highlight>
    ));
    expect(kitChildren(bracket.root).length).toBe(4); // 1 text + 3 left bracket strokes
    bracket.dispose();

    const under = await mount(() => (
      <Highlight type="underline" animated={false} strokeWidth={4}>
        Under
      </Highlight>
    ));
    const uBar = kitChildren(under.root)[1]!;
    expect(uBar._h).toBe(4);
    expect(uBar._y).toBe(under.root._h - 4);
    under.dispose();

    const strike = await mount(() => (
      <Highlight type="strike-through" animated={false} strokeWidth={4}>
        Strike
      </Highlight>
    ));
    const sBar = kitChildren(strike.root)[1]!;
    expect(sBar._h).toBe(4);
    strike.dispose();
  });

  test("measures custom element children via layout and animates on the frame clock", async () => {
    const h = await mount(
      () => (
        <Highlight type="underline" duration={200} padding={[4, 8]} color="#3b82f6ff">
          <Box width={160} height={36}>
            <Text>Custom</Text>
          </Box>
        </Highlight>
      ),
      { extensions: [motion] },
    );
    await h.settle();
    expect(h.root._w).toBe(176);
    expect(h.root._h).toBe(44);
    h.advance(16);
    h.advance(100);
    const mid = kitChildren(h.root)[1]!;
    expect(mid._w).toBeGreaterThan(0);
    expect(mid._w).toBeLessThan(176);
    h.advance(150);
    const done = kitChildren(h.root)[1]!;
    expect(done._w).toBe(176);
    h.dispose();
  });

  test("circle and crossed-off fall back to plain boxes when the image extension is absent", async () => {
    const circle = await mount(() => <Highlight type="circle" animated={false}>NoImg</Highlight>, { extensions: [] });
    const pill = kitChildren(circle.root)[1]!;
    expect(pill._borderWidth).toBe(3);
    expect(pill._radius).toBeGreaterThan(0);
    circle.dispose();

    const cross = await mount(() => <Highlight type="crossed-off" animated={false}>NoImg</Highlight>, { extensions: [] });
    const bar = kitChildren(cross.root)[1]!;
    expect(bar._color).toBe(colorToNumber(darkTheme.colors.ring));
    cross.dispose();
  });
});
