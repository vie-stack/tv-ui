import { expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Tabs, type TabItem } from "../Tabs";
import { tabsIndicator } from ".";

const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
];

// The headless adapter has no layout pass: each tab's box and each tab report their layout here as an
// adapter's would (the tab at its box's start).
const lay = (boxes: TestNode[]) =>
  boxes.forEach((box, i) => {
    box.layout({ x: 10 + i * 200, y: 5, width: 100 + i * 20, height: 0 });
    box.children[box.children.length - 1]!.layout({ x: 0, y: 0, width: 100 + i * 20, height: 60 });
  });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// The indicator: in the box around the first tab, in a box of no size before the tab.
const indicatorOf = (list: TestNode) => list.children[0]!.children[0]!.children[0]!;
// The label of the tab in box `i`.
const label = (list: TestNode, i: number) => {
  const box = list.children[i]!;
  const tab = box.children[box.children.length - 1]!;
  return tab.children[0]!;
};

test("the indicator lies in the list's content, on the selected tab at once, then slides with its width to the next one", async () => {
  const { root, host } = await mount(() => (
    <Tabs items={items} autofocus x={40} y={30} color="#222222ff" radius={12} indicator={tabsIndicator({ color: "#ffffffff", radius: 8 })} />
  ));
  // The frame takes the bar's place and fill; the list sits at its start, clear.
  expect([root.props.x, root.props.y, root.props.color, root.props.radius]).toEqual([40, 30, "#222222ff", 12]);
  const [list] = root.children;
  expect([list!.props.x, list!.props.y, list!.props.color]).toEqual([0, 0, "#00000000"]);
  // Each tab sits in a box that fits it; the first one's holds the indicator's box of no size, before the tab.
  expect(list!.children).toHaveLength(3);
  const holder = list!.children[0]!.children[0]!;
  expect([holder.props.width, holder.props.height]).toEqual([0, 0]);
  const indicator = indicatorOf(list!);
  lay(list!.children);
  flush();
  // Its place is the selected tab's, from the first tab's box.
  expect([indicator.props.x, indicator.props.y, indicator.props.width, indicator.props.height, indicator.props.alpha]).toEqual([0, 0, 100, 60, 1]);
  expect([indicator.props.color, indicator.props.radius]).toEqual(["#ffffffff", 8]);
  // The first place shows at once; the motion is set a moment later, before any move.
  expect(indicator.props.transition.x).toEqual({ duration: 0 });
  await sleep(0);
  flush();
  host.key("right");
  host.key("right");
  host.key("enter");
  flush();
  expect([indicator.props.x, indicator.props.width]).toEqual([400, 140]);
  expect(indicator.props.transition.x).toEqual({ duration: 200, easing: "ease-out" });
  expect(indicator.props.transition.width).toEqual({ duration: 200, easing: "ease-out" });
});

test("a label takes the selected ink as the indicator covers half of it, and gives it back as it leaves half of it", async () => {
  const [value, setValue] = createSignal("home");
  const { root } = await mount(() => (
    <Tabs
      items={items}
      value={value()}
      textColor="#888888ff"
      selectedTextColor="#000000ff"
      indicator={tabsIndicator({ color: "#ffffffff", motion: { duration: 400, easing: "linear" } })}
    />
  ));
  const [list] = root.children;
  lay(list!.children);
  flush();
  await sleep(0);
  flush();
  const ink = () => [0, 1, 2].map((i) => label(list!, i).props.color);
  expect(ink()).toEqual(["#000000ff", "#888888ff", "#888888ff"]);
  // From [10, 110] to [410, 550], linearly over 400 ms: it leaves half of the first label at 50 ms and
  // covers half of the third at 336 ms (when its right edge reaches 480).
  setValue("shows");
  flush();
  expect(ink()).toEqual(["#000000ff", "#888888ff", "#888888ff"]);
  await sleep(150);
  flush();
  expect(ink()).toEqual(["#888888ff", "#888888ff", "#888888ff"]);
  await sleep(250);
  flush();
  expect(ink()).toEqual(["#888888ff", "#888888ff", "#000000ff"]);
  // Under reduced motion (or with no motion) the ink switches at once.
  setValue("movies");
  flush();
  await sleep(500);
  flush();
  expect(ink()).toEqual(["#888888ff", "#000000ff", "#888888ff"]);
});

test("a place option draws the indicator where it says (an underline under the label)", async () => {
  const { root } = await mount(() => (
    <Tabs items={items} defaultValue="movies" indicator={tabsIndicator({ place: (t) => ({ x: t.x + 8, y: t.y + t.height - 4, width: t.width - 16, height: 4 }) })} />
  ));
  const [list] = root.children;
  lay(list!.children);
  flush();
  const indicator = indicatorOf(list!);
  expect([indicator.props.x, indicator.props.y, indicator.props.width, indicator.props.height]).toEqual([208, 56, 104, 4]);
});

test("the arrows pass a disabled first tab in its box", async () => {
  const { root, host } = await mount(() => (
    <Tabs items={[{ value: "a", label: "A", disabled: true }, ...items]} defaultValue="home" autofocus indicator={tabsIndicator()} />
  ));
  const [list] = root.children;
  expect(host.focused()?.props.label).toContain("Home");
  host.key("left");
  expect(host.focused()?.props.label).toContain("Home");
  expect(list!.children).toHaveLength(4);
});

test("without an indicator the bar is the list itself and its tabs sit in no box", async () => {
  const { root } = await mount(() => <Tabs items={items} x={40} />);
  expect(root.props.x).toBe(40);
  expect(root.children).toHaveLength(3);
  expect(root.children[0]!.kind).toBe("focusable");
  expect(root.children[0]!.props.onLayout).toBeUndefined();
});
