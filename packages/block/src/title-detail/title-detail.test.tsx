import { expect, test } from "vitest";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Box, Button, darkTheme, type ScrollBarFeature, type ScrollBarSlot } from "@tv-ui/component";
import { ScrollBarProvider } from "@tv-ui/component/scroll-bar";
import { TitleDetail, detailDescriptionLines, detailDescriptionWidth, detailLogoSize } from ".";
import { EpisodeList } from "../episodes";

const seasons = [
  { id: 1, label: "Season 1", episodes: [{ id: "1-1", number: 1, title: "Arrival", duration: "44m" }, { id: "1-2", number: 2, title: "Tides", duration: "41m" }] },
  { id: 2, label: "Season 2", episodes: [{ id: "2-1", number: 1, title: "Return", duration: "47m", progress: 0.5 }] },
];

test("header text, actions focused first; Down reaches the episodes", async () => {
  const { root, host } = await mount(() => (
    <TitleDetail
      title="Northern Line"
      meta={["2023", "2 seasons"]}
      tags={["Drama", "Mystery"]}
      description="Strangers on a night train."
      credits="Starring A. Example"
      poster="p.jpg"
      backdrop="b.jpg"
      actions={
        <>
          <Button>Play</Button>
          <Button variant="secondary">My list</Button>
        </>
      }
    >
      <EpisodeList seasons={seasons} />
    </TitleDetail>
  ));
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts.slice(0, 5)).toEqual(["Northern Line", "2023 · 2 seasons", "Drama, Mystery", "Strangers on a night train.", "Starring A. Example"]);
  expect(host.focused()!.label).toBe("Play");
  host.key("down");
  expect(host.focused()!.label).toBe("Season 1, 2 episodes");
  host.key("down");
  expect(host.focused()!.label).toBe("Episode 1, Arrival, 44m");
  host.key("up");
  host.key("up");
  expect(host.focused()!.label).toBe("Play");
});

test("fills the stage the adapter reports: a wide window's, or 1920x1080 on a TV", async () => {
  const host = createTestHost();
  host.viewport = () => ({ width: 2560, height: 1200 });
  const { root } = await mount(() => <TitleDetail title="Wide" backdrop="b.jpg" />, host);
  const top = [...root.walk()].find((n) => n.kind === "box")!;
  expect([top.props.width, top.props.height]).toEqual([2560, 1200]);
  const tv = await mount(() => <TitleDetail title="TV" />);
  const box = [...tv.root.walk()].find((n) => n.kind === "box")!;
  expect([box.props.width, box.props.height]).toEqual([1920, 1080]);
});

test("the app's default scroll bar scrolls the title's page; on a TV (no default) nothing is added", async () => {
  const slots: ScrollBarSlot[] = [];
  const feature: ScrollBarFeature = (slot) => (slots.push(slot), <Box width={1} height={1} />);
  const host = createTestHost();
  host.viewport = () => ({ width: 1920, height: 1080 });
  const { root } = await mount(
    () => (
      <ScrollBarProvider bar={feature}>
        <TitleDetail title="Northern Line">
          <EpisodeList seasons={seasons} />
        </TitleDetail>
      </ScrollBarProvider>
    ),
    host,
  );
  await Promise.resolve();
  // The page's bar over the screen's right edge, the whole height, and the episodes' row.
  const page = root.find((n) => n.kind === "list" && n.props.orientation === "vertical" && n.props.padding !== undefined)!;
  const pageSlot = slots.find((s) => s.target() === page)!;
  expect([pageSlot.orientation, pageSlot.x, pageSlot.y, pageSlot.width, pageSlot.height]).toEqual(["vertical", 0, 0, 1920, 1080]);
  // Scrolled to its end, the page keeps the screen's inset below its last row.
  expect(page.props.padding).toEqual([0, 0, 64, 0]);
  expect(slots.some((s) => s.orientation === "horizontal")).toBe(true);

  // A TV: no provider, or one with no bar. The same nodes as before, and no bar.
  const count = (r: typeof root) => [...r.walk()].length;
  const plain = await mount(() => (
    <TitleDetail title="Northern Line">
      <EpisodeList seasons={seasons} />
    </TitleDetail>
  ));
  const tv = await mount(() => (
    <ScrollBarProvider>
      <TitleDetail title="Northern Line">
        <EpisodeList seasons={seasons} />
      </TitleDetail>
    </ScrollBarProvider>
  ));
  await Promise.resolve();
  expect(count(tv.root)).toBe(count(plain.root));
  expect(count(root)).toBeGreaterThan(count(plain.root));
});

test("a fact may be an element: the line is then a row, the facts apart by a dot", async () => {
  const { root } = await mount(() => <TitleDetail title="Northern Line" meta={["2023", <Box width={20} height={20} />, "2 seasons"]} />);
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["Northern Line", "2023", "·", "·", "2 seasons"]);
});

test("a narrow page (a phone held upright): the backdrop across the top, fading into the page, the poster beside the title, the rest across it", async () => {
  const host = createTestHost();
  host.viewport = () => ({ width: 960, height: 2000 });
  const { root } = await mount(
    () => <TitleDetail title="Northern Line" meta={["2023"]} tags={["Drama"]} description="Strangers on a night train." credits="Starring A. Example" poster="p.jpg" backdrop="b.jpg" actions={<Button>Play</Button>} />,
    host,
  );
  await Promise.resolve();
  const all = [...root.walk()];
  const page = root.find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  // The page starts at the screen's top edge, with the backdrop: no full-screen picture behind it.
  expect(page.props.y).toBe(0);
  const backdrop = all.filter((n) => n.props.src === "b.jpg");
  expect(backdrop.length).toBeGreaterThan(0);
  expect(all.some((n) => n.props.width === 960 && n.props.height === 2000 && n.props.src === "b.jpg")).toBe(false);
  // The still at the page's width, 16:9, and its lower part fading from clear background to background.
  expect(all.some((n) => n.kind === "box" && n.props.width === 960 && n.props.height === 540)).toBe(true);
  const fade = all.find((n) => n.props.colorEnd !== undefined)!;
  expect(fade.props.colorEnd).toBe(darkTheme.colors.background);
  // The description runs across the page, inside its insets.
  const inset = page.props.x as number;
  const description = all.find((n) => n.kind === "text" && n.text === "Strangers on a night train.")!;
  expect(description.props.width).toBe(960 - 2 * inset);
  // The actions' row is as wide as the page, so a button with grow fills it.
  expect(all.find((n) => n.kind === "list" && n.props.orientation === "horizontal")!.props.width).toBe(960 - 2 * inset);
});

test("descriptionLines: 4 lines by default, 0 shows the description whole, changed in place with the focus kept", async () => {
  const { createSignal } = await import("solid-js");
  const [lines, setLines] = createSignal(4, { ownedWrite: true });
  const { root, host } = await mount(() => (
    <TitleDetail title="A. Example" description="A long biography." descriptionLines={lines()} actions={<Button onPress={() => setLines(lines() ? 0 : 4)}>More</Button>} />
  ));
  await Promise.resolve();
  const bio = () => [...root.walk()].find((n) => n.kind === "text" && n.text === "A long biography.")!;
  const first = bio();
  expect(first.props.maxLines).toBe(4);
  const more = host.focused();
  host.key("enter");
  await Promise.resolve();
  expect(bio()).toBe(first);
  expect(bio().props.maxLines).toBeUndefined();
  expect(host.focused()).toBe(more);
  const narrow = createTestHost();
  narrow.viewport = () => ({ width: 960, height: 2000 });
  const phone = await mount(() => <TitleDetail title="A. Example" description="A long biography." />, narrow);
  expect([...phone.root.walk()].find((n) => n.kind === "text" && n.text === "A long biography.")!.props.maxLines).toBe(8);
});

test("detailDescriptionWidth and detailDescriptionLines give the description's width and default lines, wide and narrow", async () => {
  for (const [width, height] of [[1920, 1080], [960, 2000]]) {
    const host = createTestHost();
    host.viewport = () => ({ width, height });
    const { root } = await mount(() => <TitleDetail title="A. Example" poster="p.jpg" description="Bio." />, host);
    const text = [...root.walk()].find((n) => n.kind === "text" && n.text === "Bio.")!;
    expect(text.props.width).toBe(detailDescriptionWidth(darkTheme, width, true));
    expect(text.props.maxLines).toBe(detailDescriptionLines(darkTheme, width));
  }
  expect(detailDescriptionWidth(darkTheme, 1920, true)).toBe(1100);
});

test("on a narrow page the facts line wraps beside the poster, at most two lines, as the tags do", async () => {
  const host = createTestHost();
  host.viewport = () => ({ width: 960, height: 2000 });
  const { root } = await mount(() => <TitleDetail title="A. Example" poster="p.jpg" meta={["Acting", "Born 18 December 1963 (age 63)"]} />, host);
  const meta = [...root.walk()].find((n) => n.kind === "text" && n.text === "Acting · Born 18 December 1963 (age 63)")!;
  expect(meta.props.width).toBeGreaterThan(0);
  expect(meta.props.maxLines).toBe(2);
});

test("top: the page's first row starts there (room for a Back button over its top left corner); a narrow page's backdrop still runs across the top", async () => {
  const page = (root: { walk(): Iterable<{ kind: string; props: Record<string, unknown> }> }) =>
    [...root.walk()].find((n) => n.kind === "list" && n.props.orientation === "vertical")!;
  const wide = await mount(() => <TitleDetail title="Wide" poster="p.jpg" backdrop="b.jpg" top={180} />);
  expect(page(wide.root).props.y).toBe(180);
  const plain = await mount(() => <TitleDetail title="Plain" poster="p.jpg" backdrop="b.jpg" />);
  expect(page(plain.root).props.y).toBe(64);
  const host = createTestHost();
  host.viewport = () => ({ width: 960, height: 1800 });
  const narrow = await mount(() => <TitleDetail title="Narrow" poster="p.jpg" backdrop="b.jpg" top={180} />, host);
  expect(page(narrow.root).props.y).toBe(0);
});

test("logo: drawn in the title's place, wide and narrow; detailLogoSize is the text column's width, at most 640, and two title lines tall", async () => {
  for (const width of [1920, 960]) {
    const { root } = await mount(() => <TitleDetail width={width} title="Northern Line" poster="p.jpg" logo={<Button label="logo">Logo</Button>} />);
    expect([...root.walk()].some((n) => n.props.label === "logo")).toBe(true);
    expect([...root.walk()].some((n) => n.kind === "text" && n.text === "Northern Line")).toBe(false);
  }
  const plain = await mount(() => <TitleDetail title="Northern Line" />);
  const line = [...plain.root.walk()].find((n) => n.kind === "text" && n.text === "Northern Line")!.props.lineHeight as number;
  expect(detailLogoSize(darkTheme, 1920, true)).toEqual({ width: 640, height: 2 * line });
  expect(detailLogoSize(darkTheme, 960, true).width).toBeLessThan(640);
});
