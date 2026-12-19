import { createSignal } from "solid-js";
import { expect, test } from "vitest";
import { darkTheme } from "@tv-ui/component";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { SearchPanel } from ".";
import { SearchFilters } from "./filters";

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i, title: `Movie ${i}` }));
/** The cards' focusables, by their labels. */
const cards = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "focusable" && String(n.props.label ?? "").startsWith("Movie "));
const rowsOf = (root: TestNode) => {
  const ys = new Map<TestNode, number>();
  for (const c of cards(root)) {
    let row = c.parent;
    while (row && !(row.kind === "list" && row.props.orientation !== "vertical")) row = row.parent;
    if (row) ys.set(row, (ys.get(row) ?? 0) + 1);
  }
  return [...ys.values()];
};

test("SearchPanel: 5 posters a row on a 1920 stage, as many as fit (fewer) on a narrow one", async () => {
  const wide = await mount(() => <SearchPanel width={1792} height={900} query="" onQueryChange={() => {}} results={items(12)} />);
  expect(rowsOf(wide.root)[0]).toBe(5);
  // A phone's stage (960 wide): the results' 296 hold one 200-wide poster, none cut by the edge.
  const narrow = await mount(() => <SearchPanel width={832} height={900} query="" onQueryChange={() => {}} results={items(4)} />);
  expect(rowsOf(narrow.root)[0]).toBe(1);
  // `columns` still wins.
  const four = await mount(() => <SearchPanel width={1792} height={900} columns={4} query="" onQueryChange={() => {}} results={items(8)} />);
  expect(rowsOf(four.root)[0]).toBe(4);
});

test("SearchPanel: endPadding leaves that space under the last row of results", async () => {
  const { root } = await mount(() => <SearchPanel width={1792} height={900} endPadding={64} query="" onQueryChange={() => {}} results={items(12)} />);
  const list = [...root.walk()].find((n) => n.kind === "list" && n.props.orientation === "vertical" && n.props.gap === darkTheme.spacing.lg)!;
  const pad = list.props.padding as number[];
  expect(pad[2]).toBeGreaterThanOrEqual(64);
  const without = await mount(() => <SearchPanel width={1792} height={900} query="" onQueryChange={() => {}} results={items(12)} />);
  const plain = [...without.root.walk()].find((n) => n.kind === "list" && n.props.orientation === "vertical" && n.props.gap === darkTheme.spacing.lg)!;
  expect(pad[2] - (plain.props.padding as number[])[2]!).toBe(64);
});

test("SearchPanel: filter chips under the heading; Down to the results, Up back, Left to the keyboard", async () => {
  const [filter, setFilter] = createSignal("all");
  const { root, host } = await mount(() => (
    <SearchPanel
      query="an"
      onQueryChange={() => {}}
      results={items(6)}
      filters={
        <SearchFilters
          items={[
            { value: "all", label: "All" },
            { value: "movie", label: "Movies" },
            { value: "tv", label: "TV shows" },
          ]}
          value={filter()}
          onValueChange={setFilter}
        />
      }
    />
  ));
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  // The heading first, then the chips, then the cards.
  expect(texts.indexOf('Results for "an"')).toBeLessThan(texts.indexOf("All"));
  expect(texts.indexOf("TV shows")).toBeLessThan(texts.indexOf("Movie 0"));
  for (let i = 0; i < 6; i++) host.key("right");
  expect(host.focused()!.label).toContain("All");
  host.key("right");
  host.key("enter");
  expect(filter()).toBe("movie");
  host.key("down");
  expect(host.focused()!.label).toBe("Movie 0");
  host.key("up");
  expect(host.focused()!.label).toContain("Movies");
  host.key("left");
  host.key("left");
  expect(host.focused()!.label).toBe("f");
});
