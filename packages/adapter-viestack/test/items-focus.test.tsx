// New items keep the focus. A CardGrid keeps its rows and cards by place: new items (a next page
// appended, a list refreshed) fill the cards already made, so the focused card keeps its node and the
// remote keeps working; a focused card that goes (fewer items) gives the focus to its row's list, or
// the last row's. A ContentRail keeps a card per id: a next page mapped to new objects keeps them all.
import { afterEach, expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { Button } from "@tv-ui/base";
import { CardGrid } from "@tv-ui/block/grid";
import { ContentRail } from "@tv-ui/block/rail";
import { kitChildren, metaOf } from "../src";
import type { Node } from "@js-stack/renderer";
import { mount, type Harness } from "./harness";

const key = (k: string) => ({ key: k, shift: false, ctrl: false, alt: false, meta: false, repeat: false });
const items = Array.from({ length: 9 }, (_, i) => ({ id: `t${i}`, title: `Title ${i}` }));

let app: Harness;
afterEach(() => app.dispose());

const label = () => {
  const node = app.adapter.activeNode?.();
  return node ? (metaOf(node as never)?.props as { label?: string } | undefined)?.label : undefined;
};
const press = async (k: string) => {
  app.adapter.keyDown(key(k));
  await app.settle();
};

async function mountGrid(list: () => typeof items, renderItem?: boolean) {
  app = await mount(() => (
    <CardGrid
      autofocus
      items={list()}
      columns={3}
      cardWidth={200}
      renderItem={renderItem ? (item) => <Button label={item.title} width={200} height={100} /> : undefined}
    />
  ));
  await app.settle();
}

test("appending a page keeps the focused card, and the keys go on into the new cards", async () => {
  const [list, setList] = createSignal(items.slice(0, 5));
  await mountGrid(list);
  await press("ArrowDown");
  await press("ArrowRight");
  const card = app.adapter.activeNode?.();
  expect(label()).toBe("Title 4");
  setList(items);
  flush();
  await app.settle();
  expect(app.adapter.activeNode?.()).toBe(card);
  await press("ArrowRight");
  expect(label()).toBe("Title 5");
  await press("ArrowDown");
  expect(label()).toBe("Title 8");
});

test("fewer items: the focus goes to the last row, in its column", async () => {
  const [list, setList] = createSignal(items);
  await mountGrid(list);
  await press("ArrowDown");
  await press("ArrowDown");
  await press("ArrowRight");
  expect(label()).toBe("Title 7");
  setList(items.slice(0, 5));
  flush();
  await app.settle();
  expect(label()).toBe("Title 4");
  await press("ArrowLeft");
  expect(label()).toBe("Title 3");
});

test("renderItem: a new item in the focused place gives the focus back to its row", async () => {
  const [list, setList] = createSignal(items);
  await mountGrid(list, true);
  await press("ArrowDown");
  await press("ArrowRight");
  expect(label()).toBe("Title 4");
  setList(items.map((i) => (i.id === "t4" ? { id: "x", title: "X" } : i)));
  flush();
  await app.settle();
  expect(label()).toBe("X");
  await press("ArrowRight");
  expect(label()).toBe("Title 5");
});

test("a rail: a next page of new objects keeps the focused card and the scroll, and Right goes on into it", async () => {
  // As an app maps its data to cards: new objects each time.
  const [count, setCount] = createSignal(6);
  const cards = () => Array.from({ length: count() }, (_, i) => ({ id: `c${i}`, title: `Card ${i}` }));
  app = await mount(() => <ContentRail x={64} autofocus items={cards()} cardWidth={300} />);
  await app.settle();
  for (let i = 0; i < 5; i++) await press("ArrowRight");
  const card = app.adapter.activeNode?.() as Node;
  expect(label()).toBe("Card 5");
  // The rail's list: the kit node whose children hold the card.
  let list = card.parent;
  while (list && !metaOf(list)?.content) list = list.parent;
  const content = metaOf(list!)!.content!;
  const at = content._x;
  setCount(12);
  flush();
  await app.settle();
  expect(app.adapter.activeNode?.()).toBe(card);
  const cardsNow = kitChildren(list!);
  expect(cardsNow).toHaveLength(12);
  // The list's child that holds the card (its box, when the rail makes only the cards near the view).
  const holds = (n: Node): boolean => n === card || n.children.some(holds);
  expect(cardsNow.findIndex(holds)).toBe(5);
  // No jump: the row stays where it was.
  expect(content._x).toBe(at);
  await press("ArrowRight");
  expect(label()).toBe("Card 6");
});
