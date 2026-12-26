import { expect, test } from "vitest";
import { createRoot, createSignal, flush } from "solid-js";
import { themeSwitch } from "@tv-ui/base";
import { toNodeProps, toNodeStyle, toNodeTransition } from "../src/translate";

test("kit style names become @solidtv/solid's, states included", () => {
  expect(
    toNodeStyle({
      direction: "row",
      justify: "space-between",
      align: "end",
      radius: 12,
      grow: 1,
      clip: true,
      color: "#000000ff",
      $focus: { radius: 16, justify: "start" },
    }),
  ).toEqual({
    display: "flex",
    flexDirection: "row",
    justifyContent: "spaceBetween",
    alignItems: "flexEnd",
    borderRadius: 12,
    flexGrow: 1,
    clipping: true,
    color: "#000000ff",
    $focus: { borderRadius: 16, justifyContent: "flexStart" },
  });
});

test("transitions keep their keys; easings become CSS timing functions", () => {
  expect(toNodeTransition({ scale: { duration: 200, easing: "ease-out" }, x: { duration: 100, easing: [0.2, 0, 0, 1] }, alpha: { duration: 50 } })).toEqual({
    scale: { duration: 200, easing: "ease-out" },
    x: { duration: 100, easing: "cubic-bezier(0.2, 0, 0, 1)" },
    alpha: { duration: 50 },
  });
});

test("a color has no transition while a live theme's switch reaches the nodes: it lands at once", () => {
  const out = toNodeTransition({ color: { duration: 200 }, x: { duration: 100 } }) as Record<string, unknown>;
  expect(out).toEqual({ color: { duration: 200 }, x: { duration: 100 } });
  themeSwitch.on = true;
  expect([out.color, out.x]).toEqual([undefined, { duration: 100 }]);
  themeSwitch.on = false;
  expect(out.color).toEqual({ duration: 200 });
});

test("props translate reactively and pass the rest through", () => {
  const [radius, setRadius] = createSignal(4);
  const props = createRoot(() =>
    toNodeProps({
      get radius() {
        return radius();
      },
      direction: "column",
      width: 100,
      onEnter: () => true,
    } as never),
  ) as Record<string, unknown>;
  expect(props.borderRadius).toBe(4);
  expect(props.display).toBe("flex");
  expect(props.flexDirection).toBe("column");
  expect(props.width).toBe(100);
  expect(typeof props.onEnter).toBe("function");
  expect("radius" in props).toBe(false);
  setRadius(8);
  flush();
  expect(props.borderRadius).toBe(8);
});

test("a set size along a flex box's line keeps it: the box does not shrink to its children", () => {
  const read = (props: object, axis?: "row" | "column") => (createRoot(() => toNodeProps(props as never, [], axis)) as Record<string, unknown>).flexBoundary;
  expect(read({ direction: "row", width: 300 })).toBe("fixed");
  expect(read({ direction: "row", height: 50 })).toBeUndefined();
  expect(read({ style: { direction: "column", height: 50 } })).toBe("fixed");
  expect(read({ width: 300 })).toBeUndefined();
  expect(read({ width: 300 }, "row")).toBe("fixed");
  expect(read({ direction: "row", width: 300, flexBoundary: "contain" })).toBe("contain");
});

test("onLayout reports the node's place and size, once per change", async () => {
  const { toNodeLayout } = await import("../src/translate");
  const seen: unknown[] = [];
  const fn = toNodeLayout((l) => seen.push(l))!;
  const node = { x: 10, y: 0, width: 200, height: 40 } as never;
  fn.call(node, node);
  fn.call(node, node);
  expect(seen).toEqual([{ x: 10, y: 0, width: 200, height: 40 }]);
  expect(toNodeLayout(undefined)).toBeUndefined();
});

test("a border goes to the renderer inside the node's edge; one with an offset outside it, with the offset as its gap", () => {
  const ring = { width: 4, color: "#3b82f6ff" as const, offset: 3 };
  const style = toNodeStyle({ border: { width: 2, color: "#ffffffff" }, $focus: { border: ring } }) as Record<string, any>;
  expect(style.border).toEqual({ width: 2, color: "#ffffffff", align: 0, gap: 0 });
  expect(style.$focus.border).toEqual({ width: 4, color: "#3b82f6ff", align: 1, gap: 3 });
});
