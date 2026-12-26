import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, ThemeProvider, darkTheme, imageRing, lightTheme, type Color, type HostNode } from "@tv-ui/component";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { DIGITS } from "./digits";
import { RankRail, RankRailSkeleton, rankRailHeight, useRankLayout, type RankLayout } from ".";

const items = Array.from({ length: 10 }, (_, i) => ({ id: 100 + i, title: `Title ${i + 1}`, image: `${i + 1}.jpg` }));
const texts = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
/** The numbers drawn, in order: images of digits, read back by their outlines. */
const numberNodes = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "image" && String(n.props.src).startsWith("data:image/svg"));
const numbers = (root: TestNode) =>
  numberNodes(root).map((n) => [...decodeURIComponent(String(n.props.src)).matchAll(/ d="([^"]+)"/g)].map((m) => DIGITS.findIndex(([, d]) => d === m[1])).join(""));
const cards = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "focusable");

async function layoutOf(cardWidth?: number): Promise<RankLayout> {
  let layout!: RankLayout;
  await mount(() => {
    layout = useRankLayout(() => cardWidth)();
    return <Box />;
  });
  return layout;
}

test("every poster has its rank, spoken with its title; Enter and focus report the item", async () => {
  const onSelect = vi.fn();
  const onFocusItem = vi.fn();
  const { root, host } = await mount(() => <RankRail title="Top 10" items={items} autofocus onSelect={onSelect} onFocusItem={onFocusItem} />);
  await Promise.resolve();
  expect(texts(root)).toEqual(["Top 10"]);
  expect(numbers(root)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
  expect(host.focused()!.label).toBe("1, Title 1");
  host.key("right");
  expect(host.focused()!.label).toBe("2, Title 2");
  expect(onFocusItem).toHaveBeenLastCalledWith(items[1], 1);
  host.key("enter");
  expect(onSelect).toHaveBeenCalledWith(items[1], 1);
});

test("a number starts right on its item's left edge, the 1 on the row's, stands on the poster's foot and ends behind the poster", async () => {
  const at = await layoutOf();
  const { root } = await mount(() => <RankRail items={items} />);
  cards(root).forEach((card, i) => {
    const [number, poster] = card.children as [TestNode, TestNode];
    // The picture is the digits' ink, edge to edge: no space of a font's own before the 1.
    expect(number.get("x")).toBe(0);
    expect((number.get("y") as number) + (number.get("height") as number)).toBe(360);
    // Tucked behind the poster, by less than a third of a digit.
    const tuck = (number.get("width") as number) - at.room(i + 1);
    expect(tuck).toBeGreaterThan(5);
    expect(tuck).toBeLessThan(0.33 * (DIGITS[(i + 1) % 10]![0] * at.numberHeight) / 100);
    expect(poster.get("x")).toBe(at.room(i + 1));
    expect(poster.get("x")).toBeGreaterThan(number.get("x") as number);
    // Over the number on a renderer that draws its texts after its boxes too.
    expect(poster.props.zIndex).toBe(1);
    expect(card.get("width")).toBe(at.room(i + 1) + 240);
  });
  expect(new Set([2, 3, 4, 5, 6, 7, 8, 9].map(at.room)).size).toBe(1);
  // A 1 has only the room it fills.
  expect(at.room(1)).toBeLessThan(at.room(2));
  expect(at.room(10)).toBeGreaterThan(at.room(9));
});

test("the ring is the poster's: its own, or a focus mask's at the poster's place; nothing scales", async () => {
  const at = await layoutOf();
  const ringed = (root: TestNode) => [...root.walk()].filter((n) => (n.props.style as { $focus?: { border?: { width: number } } } | undefined)?.$focus?.border?.width);
  const { root: own } = await mount(() => <RankRail items={items} autofocus />);
  expect(ringed(own).length).toBeGreaterThan(0);
  expect(ringed(own).every((n) => n.get("width") === at.width && n.get("height") === at.height)).toBe(true);

  const { root, host } = await mount(() => <RankRail items={items} autofocus fixedFocus focusMask={focusMask()} />);
  await Promise.resolve();
  expect(ringed(root)).toHaveLength(0);
  const border = JSON.stringify(imageRing(darkTheme));
  const mask = [...root.walk()].find((n) => n.kind === "box" && JSON.stringify(n.get("border")) === border)!;
  const place = () => [mask.get("x"), mask.get("width"), mask.get("height")];
  expect(place()).toEqual([at.left(1) + at.room(1), 240, 360]);
  // The row scrolls under it; it slides only where the room changes: after the 1, and for the 10.
  host.key("right");
  expect(place()).toEqual([at.room(2), 240, 360]);
  expect(host.focused()!.get("scale") ?? 1).toBe(1);
});

test("the same titles in another language keep their cards and the focus, with the new texts and posters", async () => {
  const [list, setList] = createSignal(items);
  const { root, host } = await mount(() => <RankRail items={list()} autofocus />);
  await Promise.resolve();
  host.key("right");
  const node = host.focused();
  setList(items.map((m, i) => ({ ...m, title: `Phim ${i + 1}`, image: `vi-${i + 1}.jpg` })));
  flush();
  expect(host.focused()).toBe(node);
  expect(host.focused()!.label).toBe("2, Phim 2");
  expect([...root.walk()].some((n) => n.props.src === "vi-2.jpg")).toBe(true);
});

test("the numbers follow the theme, or numberColor", async () => {
  const colorOf = async (theme = darkTheme, numberColor?: Color) => {
    const { root } = await mount(() => (
      <ThemeProvider theme={theme}>
        <RankRail items={items} numberColor={numberColor} />
      </ThemeProvider>
    ));
    return [...root.walk()].find((n) => n.kind === "image")!.get("color");
  };
  expect(await colorOf()).toBe(darkTheme.colors.mutedForeground);
  expect(await colorOf(lightTheme)).toBe(lightTheme.colors.mutedForeground);
  expect(await colorOf(darkTheme, "#ff0000ff")).toBe("#ff0000ff");
});

test("the skeleton is as tall as the rail, its numbers and posters where the rail draws them", async () => {
  const at = await layoutOf(200);
  let box: HostNode | undefined;
  const { root } = await mount(() => (
    <Box ref={(n: HostNode) => (box = n)}>
      <RankRail title="Top 10" items={items} cardWidth={200} />
      <RankRailSkeleton title="Top 10" cardWidth={200} width={1000} />
      <RankRailSkeleton cardWidth={200} width={4000} from={5} />
    </Box>
  ));
  expect(box).toBeDefined();
  const [rail, skeleton, rest] = root.children as [TestNode, TestNode, TestNode];
  expect(skeleton.get("height")).toBe(rail.get("height"));
  expect(skeleton.get("height")).toBe(rankRailHeight(darkTheme, { title: "Top 10", cardWidth: 200 }));
  // As many as show in its width, the one it cuts included.
  const shown = numbers(skeleton);
  expect(shown).toEqual(["1", "2", "3", "4", "5"].slice(0, shown.length));
  expect(at.left(shown.length)).toBeLessThan(1000);
  expect(at.left(shown.length + 1)).toBeGreaterThanOrEqual(1000);
  const posters = [...skeleton.walk()].filter((n) => n.kind === "box" && n.get("width") === 200);
  expect(posters.map((n) => n.get("x"))).toEqual(shown.map((r) => at.left(Number(r)) + at.room(Number(r))));
  expect(numbers(rest)).toEqual(["5", "6", "7", "8", "9", "10"]);
});

test("numberOutline draws a line inside each number's digits, in its color, at the number's place and size; none by default", async () => {
  const at = await layoutOf();
  const svgs = (root: TestNode) => numberNodes(root).map((n) => decodeURIComponent(String(n.props.src)));
  const { root: plain } = await mount(() => <RankRail items={items} />);
  expect(svgs(plain).some((s) => s.includes("stroke"))).toBe(false);

  const [color, setColor] = createSignal<Color>("#ffffffff");
  const { root } = await mount(() => <RankRail items={items} numberOutline={color()} />);
  cards(root).forEach((card, i) => {
    const [number, outline, poster] = card.children as [TestNode, TestNode, TestNode];
    expect(String(outline.props.src)).toContain(encodeURIComponent("stroke"));
    // On the digits, as large: nothing grows or moves.
    for (const key of ["x", "y", "width", "height"] as const) expect(outline.get(key)).toBe(number.get(key));
    expect(number.get("width")).toBe(at.numberWidth(i + 1));
    expect(outline.get("color")).toBe("#ffffffff");
    expect(poster.get("x")).toBe(at.room(i + 1));
  });
  // Cut to the digits' ink: the line lies inside them. 3 stage pixels by default on a 240 poster: 6 units stroked, half of it cut.
  const svg = svgs(root)[1]!;
  expect(svg).toContain('clip-path="url(#c)"');
  const units = Number(/stroke-width="([\d.]+)"/.exec(svg)![1]);
  expect((units / 2) * (at.numberHeight / 100)).toBeCloseTo(3, 1);
  // A new color recolors it in place.
  const node = cards(root)[0]!.children[1];
  setColor("#000000ff");
  flush();
  expect(cards(root)[0]!.children[1]).toBe(node);
  expect((node as TestNode).get("color")).toBe("#000000ff");

  const { root: wide } = await mount(() => <RankRail items={items} numberOutline="#ffffffff" numberOutlineWidth={6} />);
  const wider = Number(/stroke-width="([\d.]+)"/.exec(svgs(wide)[1]!)![1]);
  expect((wider / 2) * (at.numberHeight / 100)).toBeCloseTo(6, 1);

  const { root: skeleton } = await mount(() => <RankRailSkeleton width={1000} numberOutline="#ffffffff" />);
  expect(svgs(skeleton).filter((s) => s.includes("stroke")).length).toBe(svgs(skeleton).length / 2);
});

/** A digit's contours as polylines: each quadratic curve cut into 24 straight pieces. */
function contoursOf(d: string): [number, number][][] {
  const t = d.match(/[MQLHVZ]|-?\d*\.?\d+/g)!;
  const out: [number, number][][] = [];
  let i = 0;
  let cmd = "";
  let cur: [number, number] = [0, 0];
  const num = () => Number(t[i++]);
  while (i < t.length) {
    if (/[A-Z]/.test(t[i]!)) cmd = t[i++]!;
    if (cmd === "Z") continue;
    if (cmd === "M") {
      cur = [num(), num()];
      out.push([cur]);
      cmd = "L";
      continue;
    }
    const line = out[out.length - 1]!;
    if (cmd === "Q") {
      const c = [num(), num()];
      const p: [number, number] = [num(), num()];
      for (let k = 1; k <= 24; k++) {
        const u = k / 24;
        line.push([0, 1].map((j) => (1 - u) ** 2 * cur[j]! + 2 * (1 - u) * u * c[j]! + u * u * p[j]!) as [number, number]);
      }
      cur = p;
    } else {
      cur = cmd === "H" ? [num(), cur[1]] : cmd === "V" ? [cur[0], num()] : [num(), num()];
      line.push(cur);
    }
  }
  return out;
}

test("each digit is one silhouette: no contour crosses itself or another, so an outline draws no seam inside a digit", () => {
  const crosses = (a: number[], b: number[], c: number[], d: number[]) => {
    const side = (p: number[], q: number[], r: number[]) => Math.sign((q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  DIGITS.forEach(([, d], digit) => {
    const edges = contoursOf(d).flatMap((line) => line.map((p, k) => [p, line[(k + 1) % line.length]!] as const));
    const found: string[] = [];
    for (let a = 0; a < edges.length; a++)
      for (let b = a + 2; b < edges.length; b++) if (crosses(edges[a]![0], edges[a]![1], edges[b]![0], edges[b]![1])) found.push(`${edges[a]![0]} ${edges[b]![0]}`);
    expect(found, `digit ${digit}`).toEqual([]);
  });
});

test("a rank card's address is its item's", async () => {
  const { root } = await mount(() => <RankRail title="Top 10" items={items.map((item) => ({ ...item, href: `/title/${item.id}` }))} />);
  expect(cards(root).map((n) => n.props.href).slice(0, 2)).toEqual(["/title/100", "/title/101"]);
});
