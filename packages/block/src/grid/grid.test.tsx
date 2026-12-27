import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Button, darkTheme, List, Text, type ScrollBarFeature, type ScrollBarSlot } from "@tv-ui/component";
import { CardGrid } from ".";
import { GridSkeleton } from "../skeleton";
import { focusMask } from "@tv-ui/component/list/focus-mask";

const items = Array.from({ length: 7 }, (_, i) => ({ id: i, title: `T${i}` }));

test("cuts items into rows of `columns`; the arrows move in two dimensions", async () => {
  const onSelect = vi.fn();
  const { root, host } = await mount(() => <CardGrid items={items} columns={3} autofocus onSelect={onSelect} />);
  await Promise.resolve();
  const rows = root.find((n) => n.orientation === "vertical")!.children;
  expect(rows.map((r) => r.children.length)).toEqual([3, 3, 1]);
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("T2");
  // The other rows follow the column, so Down lands under the focused card.
  expect(rows[1]!.props.selected).toBe(2);
  // A shorter row takes its last card.
  expect(rows[2]!.props.selected).toBe(0);
  host.key("down");
  host.key("enter");
  expect(host.focused()!.label).toMatch(/^T[3-5]$/);
  expect(onSelect).toHaveBeenCalledOnce();
});

test("shows the fallback when there are no items", async () => {
  const { root } = await mount(() => <CardGrid title="Results" items={[]} fallback={<Text>Nothing here</Text>} />);
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["Results", "Nothing here"]);
  expect(root.find((n) => n.kind === "list")).toBeUndefined();
});

test("a scrollBar feature gets the rows and the viewport under the title", async () => {
  const slots: ScrollBarSlot[] = [];
  const feature: ScrollBarFeature = (slot) => (slots.push(slot), <Box width={1} height={1} />);
  const cards = [1, 2, 3].map((i) => ({ id: i, title: `T${i}` }));
  const { root } = await mount(() => <CardGrid title="All" items={cards} width={1856} height={900} scrollBar={feature} />);
  await Promise.resolve();
  const slot = slots[0]!;
  expect(slot.orientation).toBe("vertical");
  expect(slot.target()).toBe(root.find((n) => n.kind === "list" && n.props.orientation === "vertical"));
  expect([slot.x, slot.y, slot.width, slot.height]).toEqual([0, 56, 1856, 844]);
});

test("a clipping grid leaves room outside its size for the focus ring", async () => {
  const { root } = await mount(() => <CardGrid items={items} columns={3} x={64} y={100} width={1000} height={600} />);
  const clip = root.find((n) => n.kind === "box" && n.props.clip === true)!;
  // The outer ring's reach (ringOffset 3 + ringWidth 4) + spacing.xs 8 on every side, inside a box of the grid's own place: the cards stay where they were.
  expect([clip.parent!.props.x, clip.parent!.props.y, clip.parent!.props.width, clip.parent!.props.height]).toEqual([64, 100, 1000, 600]);
  expect([clip.props.x, clip.props.y, clip.props.width, clip.props.height]).toEqual([-15, -15, 1030, 630]);
  // The list stays the clip box's child (the renderer stops its scroll there), `room` in, with `room` after its last row.
  const list = clip.children.find((n) => n.kind === "list")!;
  expect([list.props.x, list.props.y, list.props.padding]).toEqual([15, 15, [0, 0, 15, 0]]);
});

test("flat: the rows join the parent page list, which moves between them", async () => {
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <Button autofocus>Nav</Button>
      <CardGrid flat x={64} title="All" items={items} columns={3} />
    </List>
  ));
  await Promise.resolve();
  const page = root.find((n) => n.kind === "list" && n.orientation === "vertical")!;
  // Nav, then one box per row: the grid draws no vertical list (no scroller) of its own.
  expect(page.children.length).toBe(4);
  expect([...root.walk()].filter((n) => n.kind === "list" && n.orientation === "vertical").length).toBe(1);
  expect(page.children[1]!.props.x).toBe(64);
  host.key("down");
  expect(host.focused()?.label).toBe("T0");
  host.key("right");
  host.key("down");
  // Down keeps the column.
  expect(host.focused()?.label).toBe("T4");
});

/** The cards' widths and the gap between them in the first row, from the props the grid gives them. */
function firstRow(root: Awaited<ReturnType<typeof mount>>["root"]) {
  const row = root.find((n) => n.kind === "list" && n.props.orientation === "horizontal")!;
  const widths = row.children.map((card) => card.props.width as number);
  return { widths, gap: row.props.gap as number };
}

test("with a width, the columns fill it: the space after the last column is the space before the first", async () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: i, title: `T${i}` }));
  // At every stage width, the grid sits at the safe area (64 on each side) and its cards end at the other one.
  for (const stage of [1280, 1533, 1920, 2318, 2560, 960]) {
    const width = stage - 2 * 64;
    const { root } = await mount(() => <CardGrid flat x={64} items={many} width={width} cardWidth={220} showText />);
    await Promise.resolve();
    const { widths, gap } = firstRow(root);
    const left = 64;
    const right = stage - (left + widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1));
    expect(Math.abs(right - left)).toBeLessThan(0.01);
    // Never smaller than asked: the cards only grow.
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(220);
  }
});

test("with a width and columns, the cards never run past it: they shrink below the variant's width, the skeleton's too", async () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: i, title: `T${i}` }));
  for (const [stage, inset, columns, variant] of [
    // 7 posters of the default 240 would end 32 past the right inset of a 1080p TV.
    [1920, 64, 7, "poster"],
    [1808, 64, 6, "poster"],
    [1640, 40, 7, "poster"],
    [960, 39, 3, "poster"],
    [960, 39, 2, "landscape"],
    [300, 16, 1, "landscape"],
  ] as const) {
    const layout = { width: stage - 2 * inset, columns, variant };
    const grid = await mount(() => <CardGrid flat x={inset} items={many} {...layout} />);
    await Promise.resolve();
    const { widths, gap } = firstRow(grid.root);
    expect(widths.length).toBe(columns);
    const right = stage - (inset + widths.reduce((a, b) => a + b, 0) + gap * (columns - 1));
    expect(right, `${columns} columns on ${stage}`).toBeCloseTo(inset);
    // The skeleton's places are the cards' places: the last one ends at the same edge.
    const skeleton = await mount(() => <GridSkeleton {...layout} rows={1} />);
    const ends = [...skeleton.root.walk()].filter((n) => n.kind === "box" && n.props.radius !== undefined).map((n) => (n.props.x ?? 0) + (n.props.width as number));
    expect(Math.max(...ends)).toBeCloseTo(layout.width);
  }
});

test("with a width and no columns, as many cards as fit at cardWidth; a TV stage keeps 7 posters of at least 220", async () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ id: i, title: `T${i}` }));
  const { root } = await mount(() => <CardGrid items={many} width={1792} cardWidth={220} />);
  await Promise.resolve();
  const { widths, gap } = firstRow(root);
  expect(widths.length).toBe(7);
  expect(widths[0]).toBeCloseTo((1792 - 6 * gap) / 7);
  // Without a width, the cards keep their size and the columns their default.
  const plain = await mount(() => <CardGrid items={many} cardWidth={220} />);
  await Promise.resolve();
  expect(firstRow(plain.root).widths).toEqual([220, 220, 220, 220, 220, 220]);
});

test("appending items (a next page) keeps the focused card", async () => {
  const [list, setList] = createSignal(items.slice(0, 5));
  const { host } = await mount(() => <CardGrid items={list()} columns={3} autofocus />);
  await Promise.resolve();
  host.key("down");
  host.key("right");
  const card = host.focused()!;
  expect(card.label).toBe("T4");
  setList([...list(), ...items.slice(5)]);
  flush();
  await Promise.resolve();
  expect(host.focused()).toBe(card);
  host.key("right");
  expect(host.focused()!.label).toBe("T5");
  host.key("down");
  expect(host.focused()!.label).toBe("T6");
});

test("prepending or replacing items keeps the focus in its place; fewer items move it to the last row", async () => {
  const [list, setList] = createSignal(items.slice(0, 6));
  const { host } = await mount(() => <CardGrid items={list()} columns={3} autofocus />);
  await Promise.resolve();
  host.key("down");
  host.key("right");
  const card = host.focused()!;
  expect(card.label).toBe("T4");
  // Prepended: the same card keeps the focus and now shows the item in its place.
  setList([{ id: 99, title: "New" }, ...list()]);
  flush();
  await Promise.resolve();
  expect(host.focused()).toBe(card);
  expect(card.label).toBe("T3");
  // Replaced by new objects: the same card again.
  setList(list().map((i) => ({ ...i })));
  flush();
  await Promise.resolve();
  expect(host.focused()).toBe(card);
  // Fewer items: the focused card goes; the focus lands on the last row, in its column, and the keys go on.
  setList(items.slice(0, 2));
  flush();
  await Promise.resolve();
  await Promise.resolve();
  expect(host.focused()?.label).toBe("T1");
  host.key("left");
  expect(host.focused()?.label).toBe("T0");
});

test("renderItem: appending keeps the drawn card; a new item in the focused place gives the focus back to its row", async () => {
  const [list, setList] = createSignal(items.slice(0, 4));
  const { host } = await mount(() => (
    <CardGrid items={list()} columns={3} autofocus renderItem={(item) => <Button label={item.title}>{item.title}</Button>} />
  ));
  await Promise.resolve();
  host.key("down");
  const card = host.focused()!;
  expect(card.label).toBe("T3");
  setList(items);
  flush();
  await Promise.resolve();
  expect(host.focused()).toBe(card);
  // T3 replaced by another item: its button is drawn anew and takes the focus back.
  setList([...items.slice(0, 3), { id: 42, title: "X" }, ...items.slice(4)]);
  flush();
  for (let i = 0; i < 4; i++) await Promise.resolve();
  expect(host.focused()?.label).toBe("X");
  host.key("right");
  expect(host.focused()?.label).toBe("T4");
});

test("a focus mask: the rows hold the focus at their place, the mask rings the focused card's artwork, and the cards draw no ring", async () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ id: i, title: `C${i}` }));
  const { root, host } = await mount(() => <CardGrid items={many} columns={4} cardWidth={200} variant="landscape" height={500} fixedFocus focusMask={focusMask({ radius: 6 })} autofocus />);
  await Promise.resolve();
  const list = root.find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  expect(list.props.fixedFocus).toBe(true);
  // The clip box cuts the rows' list only; the mask is drawn above it, in a box the ring's width larger
  // on every side (so it is offset by the ring's width), the ring of an edge card never cut.
  const frame = list.parent!;
  expect(frame.get("clip")).toBe(true);
  expect(frame.children.length).toBe(1);
  const above = frame.parent!.children[1]!;
  const ring = darkTheme.focus.ringWidth;
  expect([above.get("x"), above.get("y"), above.get("height")]).toEqual([-ring, -ring, (frame.get("height") as number) + 2 * ring]);
  // This grid has no width (nor its clip box): the box above clips only when both sizes are known.
  expect([frame.get("width"), above.get("width"), above.get("clip")]).toEqual([undefined, undefined, false]);
  const mask = above.children[0]!;
  const room = (list.get("x") as number) + ring;
  expect([mask.get("x"), mask.get("y"), mask.get("width"), mask.get("height"), mask.get("radius")]).toEqual([room, room, 200, 113, 6]);
  // Right: the mask goes to the next column; Down: the rows scroll under it and it stays.
  host.key("right");
  expect(host.focused()!.label).toBe("C1");
  const column = mask.get("x") as number;
  expect(column).toBeGreaterThan(room + 200);
  host.key("down");
  host.key("down");
  expect(host.focused()!.label).toBe("C9");
  expect(list.scrollOffset).toBeGreaterThan(0);
  expect([mask.get("x"), mask.get("y")]).toEqual([column, room]);
  const art = host.focused()!.find((n) => n !== host.focused() && n.props.style?.$focus?.border !== undefined)!;
  expect(art.props.style.$focus.border.width).toBe(0);
});

test("a focus mask is not drawn for a flat grid: its cards keep their own ring", async () => {
  const many = Array.from({ length: 8 }, (_, i) => ({ id: i, title: `F${i}` }));
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <CardGrid flat items={many} columns={4} focusMask={focusMask()} autofocus />
    </List>
  ));
  await Promise.resolve();
  expect(root.find((n) => n.props.place !== undefined)).toBeUndefined();
  const art = host.focused()!.find((n) => n !== host.focused() && n.props.style?.$focus?.border !== undefined)!;
  expect(art.props.style.$focus.border.width).toBeGreaterThan(0);
});
