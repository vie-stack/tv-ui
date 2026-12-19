import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Box, Button, List, darkTheme, skeletonColor } from "@tv-ui/component";
import { ActionsSkeleton, CardPlace, GridSkeleton, HeroSkeleton, RailSkeleton, SearchResultsSkeleton, TextSkeleton, TitleDetailSkeleton, gridHeight, railHeight } from ".";

// That each place is where its block puts the content is a shared spec (test/features.tsx), on the
// adapters that have a layout.

const fill = skeletonColor(darkTheme);
const nodes = async (ui: () => unknown) => {
  const { root } = await mount(ui as never);
  return [...root.walk()];
};
const places = (all: Awaited<ReturnType<typeof nodes>>) => all.filter((n) => n.props.color === fill);

test("a rail: its title and the cards that show, the cut one too, still and in the skeleton color", async () => {
  const all = await nodes(() => <RailSkeleton width={1856} title="Popular" />);
  expect(all.filter((n) => n.kind === "text").map((n) => n.text)).toEqual(["Popular"]);
  expect(places(all)).toHaveLength(8); // 240 + 24: seven whole posters and the eighth's edge
  expect(all.some((n) => n.props.transition !== undefined)).toBe(false);
  expect(all.some((n) => n.kind === "focusable")).toBe(false);
});

test("a rail of cards with text has two bars under each", async () => {
  const all = await nodes(() => <RailSkeleton count={2} variant="landscape" />);
  expect(places(all)).toHaveLength(6);
});

test("a grid: rows of cards, as tall as gridHeight says", async () => {
  const props = { width: 1792, columns: 7, rows: 3, title: "Genres" };
  const all = await nodes(() => <GridSkeleton {...props} />);
  expect(places(all)).toHaveLength(21);
  expect(all.some((n) => n.props.height === gridHeight(darkTheme, props))).toBe(true);
  expect(gridHeight(darkTheme, props)).toBeGreaterThan(gridHeight(darkTheme, { ...props, rows: 2 }));
  expect(railHeight(darkTheme, { title: "A" })).toBeGreaterThan(railHeight(darkTheme, {}));
});

test("text: a bar per line, the last one shorter; buttons: one place each, side by side", async () => {
  const bars = places(await nodes(() => <TextSkeleton width={500} lines={3} />));
  expect(bars.map((n) => n.props.width)).toEqual([500, 500, 300]);
  const buttons = places(await nodes(() => <ActionsSkeleton widths={[180, 120]} />));
  expect(buttons.map((n) => [n.props.x ?? 0, n.props.width])).toEqual([
    [0, 180],
    [180 + darkTheme.spacing.md, 120],
  ]);
});

test("a hero and a title page: what the app knows is drawn, bars stand for the rest", async () => {
  expect(places(await nodes(() => <HeroSkeleton lines={2} actions={[200]} />))).toHaveLength(5);
  const all = await nodes(() => <TitleDetailSkeleton title="Known" description="Known too" />);
  expect(all.filter((n) => n.kind === "text").map((n) => n.text)).toEqual(["Known", "Known too"]);
  // The poster, the facts, the tags, the credits and a button.
  expect(places(all)).toHaveLength(5);
});

test("search results: as many rows as show in the panel's height", async () => {
  const count = async (height: number) => places(await nodes(() => <SearchResultsSkeleton width={1792} height={height} showText={false} />)).length;
  // 5 posters a row beside the keyboard on a 1920 stage: one row in 300, more in 900.
  expect(await count(300)).toBe(5);
  expect(await count(900)).toBeGreaterThan(5);
  // A phone's narrower stage: fewer to a row, none cut by the edge.
  expect(places(await nodes(() => <SearchResultsSkeleton width={832} height={300} showText={false} />)).length).toBe(1);
});

test("a card's place takes the focus, with the card's ring, and says whose place it is", async () => {
  const reached: string[] = [];
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <Button autofocus>Play</Button>
      <Box>
        <RailSkeleton title="Popular" />
        <CardPlace width={240} height={360} label="Popular" onFocus={() => reached.push("Popular")} />
      </Box>
      <Button>More</Button>
    </List>
  ));
  await Promise.resolve();
  host.key("down");
  expect(host.focused()?.label).toBe("Popular");
  expect(reached).toEqual(["Popular"]);
  const place = [...root.walk()].find((n) => n.kind === "focusable" && n.props.width === 240)!;
  expect(place.props.color).toBe(fill);
  host.key("enter");
  host.key("down");
  expect(host.focused()?.label).toBe("More");
});
