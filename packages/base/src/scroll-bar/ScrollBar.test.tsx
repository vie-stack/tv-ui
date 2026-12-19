import { afterEach, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, useScrollBar, type HostScroll, type HostScrollBarInput, type HostScrollMetrics, type ScrollBarFeature } from "@tv-ui/base";
import { ScrollBar, ScrollBarProvider, scrollBar, scrollBarRect } from ".";

/** A host whose `scroll` is driven by the test: metrics it sets, and what the bar asked for. */
function scrollHost(start: HostScrollMetrics = { content: 3240, viewport: 1080, offset: 0 }) {
  const host = createTestHost();
  let metrics = start;
  const watchers = new Set<(m: HostScrollMetrics) => void>();
  const [pointer, setPointer] = createSignal(false, { ownedWrite: true });
  const fake = {
    scrolled: [] as number[],
    smooth: [] as boolean[],
    /** Holds scrollTo's moves back, as an adapter does until its next frame. */
    deferred: false,
    bars: [] as HostScrollBarInput[],
    wheels: [] as ((delta: number, smooth: boolean) => boolean)[],
    drags: [] as ((delta: number, smooth: boolean) => boolean)[],
    set(next: Partial<HostScrollMetrics>, flushNow = true) {
      metrics = { ...metrics, ...next };
      watchers.forEach((w) => w(metrics));
      if (flushNow) flush();
    },
    pointer(on: boolean) {
      setPointer(on);
      flush();
    },
  };
  const scroll: HostScroll = {
    watch(_node, _o, onChange) {
      watchers.add(onChange);
      onChange(metrics);
      return () => watchers.delete(onChange);
    },
    scrollTo(_node, _o, offset, smooth) {
      fake.scrolled.push(offset);
      fake.smooth.push(!!smooth);
      if (!fake.deferred) fake.set({ offset });
    },
    wheel(_node, _o, onWheel) {
      fake.wheels.push(onWheel);
      return () => {};
    },
    drag(_node, _o, onDrag) {
      fake.drags.push(onDrag);
      return () => {};
    },
    bar(_node, _o, input) {
      fake.bars.push(input);
      return () => {};
    },
    pointerActive: pointer,
  };
  host.scroll = scroll;
  return { host, fake };
}

const list = {} as never;
const parts = (root: TestNode) => {
  const bar = root.kind === "box" && root.children.length === 2 ? root : root.children[0]!;
  const [track, thumb] = bar.children as [TestNode, TestNode];
  return { bar, track, thumb };
};

afterEach(() => vi.useRealTimers());

test("draws nothing without the adapter's scroll", async () => {
  const { root } = await mount(() => (
    <Box>
      <ScrollBar target={list} height={900} />
    </Box>
  ));
  expect(root.children).toHaveLength(0);
});

test("the thumb is the share that shows, as far along as the list has scrolled", async () => {
  const { host, fake } = scrollHost();
  const { root } = await mount(() => <ScrollBar target={list} height={900} show="always" />, host);
  const { bar, track, thumb } = parts(root);
  expect([bar.props.width, bar.props.height]).toEqual([16, 900]);
  // A thin track and thumb against the bar's far edge.
  expect([track.props.x, track.props.width, track.props.height]).toEqual([11, 5, 900]);
  expect([thumb.props.y, thumb.props.height]).toEqual([0, 300]);
  fake.set({ offset: 1080 });
  expect(thumb.props.y).toBe(300);
  fake.set({ offset: 2160 });
  expect(thumb.props.y).toBe(600);
});

test("a horizontal bar runs along the row, as long as the viewport by default", async () => {
  const { host, fake } = scrollHost({ content: 4000, viewport: 1000, offset: 0 });
  const { root } = await mount(() => <ScrollBar target={list} orientation="horizontal" show="always" />, host);
  const { bar, thumb } = parts(root);
  expect([bar.props.width, bar.props.height]).toEqual([1000, 16]);
  expect([thumb.props.x, thumb.props.width, thumb.props.y, thumb.props.height]).toEqual([0, 250, 11, 5]);
  fake.set({ offset: 3000 });
  expect(thumb.props.x).toBe(750);
});

test("show pointer: shows while the pointer is in use, hides after a remote key, never when it all fits", async () => {
  const { host, fake } = scrollHost();
  const { root } = await mount(() => <ScrollBar target={list} height={900} />, host);
  expect(root.props.alpha).toBe(0);
  fake.pointer(true);
  expect(root.props.alpha).toBe(1);
  fake.pointer(false);
  expect(root.props.alpha).toBe(0);
  fake.pointer(true);
  fake.set({ content: 1000 });
  expect(root.props.alpha).toBe(0);
});

test("show scroll: shows while the list moves, and fades after hideDelay", async () => {
  vi.useFakeTimers();
  const { host, fake } = scrollHost();
  const { root } = await mount(() => <ScrollBar target={list} height={900} show="scroll" hideDelay={500} />, host);
  expect(root.props.alpha).toBe(0);
  fake.set({ offset: 200 });
  expect(root.props.alpha).toBe(1);
  vi.advanceTimersByTime(499);
  flush();
  expect(root.props.alpha).toBe(1);
  vi.advanceTimersByTime(1);
  flush();
  expect(root.props.alpha).toBe(0);
});

test("dragging the thumb scrolls by the content's room over the thumb's", async () => {
  const { host, fake } = scrollHost();
  const onScroll = vi.fn();
  await mount(() => <ScrollBar target={list} height={900} show="always" onScroll={onScroll} />, host);
  const input = fake.bars[0]!;
  expect(input.down(100)).toBe(true);
  expect(fake.scrolled).toEqual([]);
  input.move(400);
  expect(fake.scrolled.at(-1)).toBe(1080);
  input.move(5000);
  expect(fake.scrolled.at(-1)).toBe(2160);
  input.up();
  expect(onScroll).toHaveBeenLastCalledWith(2160);
});

test("a press on the track pages towards it", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} show="always" />, host);
  const input = fake.bars[0]!;
  input.down(800);
  input.up();
  expect(fake.scrolled).toEqual([972]);
  // The thumb is now at 405 to 705: a press above it pages back.
  input.down(100);
  input.up();
  expect(fake.scrolled).toEqual([972, 0]);
});

test("a hidden bar lets presses through", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} />, host);
  expect(fake.bars[0]!.down(100)).toBe(false);
});

test("hovering and dragging change only the thumb's look: the track and thumb keep their size and place", async () => {
  const { host, fake } = scrollHost();
  const { root } = await mount(
    () => <ScrollBar target={list} height={900} show="always" thumb={{ color: "#888888ff" }} thumbActive={{ color: "#bbbbbbff" }} thumbPressed={{ color: "#ffffffff" }} />,
    host,
  );
  const { bar, track, thumb } = parts(root);
  const size = () => [bar.props.width, track.props.x, track.props.width, thumb.props.x, thumb.props.width];
  expect(size()).toEqual([16, 11, 5, 11, 5]);
  expect(thumb.get("color")).toBe("#888888ff");
  fake.bars[0]!.hover(true);
  flush();
  expect(size()).toEqual([16, 11, 5, 11, 5]);
  expect(thumb.get("color")).toBe("#bbbbbbff");
  fake.bars[0]!.down(100);
  flush();
  expect(size()).toEqual([16, 11, 5, 11, 5]);
  expect(thumb.get("color")).toBe("#ffffffff");
  fake.bars[0]!.up();
  flush();
  expect(thumb.get("color")).toBe("#bbbbbbff");
  fake.bars[0]!.hover(false);
  flush();
  expect(size()).toEqual([16, 11, 5, 11, 5]);
  expect(thumb.get("color")).toBe("#888888ff");
});

test("a hoverThickness of its own still grows the drawn bar, inside the pointer's strip; hitThickness widens the strip", async () => {
  const { host, fake } = scrollHost();
  const { root } = await mount(() => <ScrollBar target={list} height={900} show="always" thickness={8} hoverThickness={16} hitThickness={24} />, host);
  const { bar, thumb } = parts(root);
  expect([bar.props.width, thumb.props.x, thumb.props.width]).toEqual([24, 16, 8]);
  fake.bars[0]!.hover(true);
  flush();
  expect([bar.props.width, thumb.props.x, thumb.props.width]).toEqual([24, 8, 16]);
});

test("the wheel scrolls until the end, then lets go; a notch eases, a trackpad follows", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} />, host);
  const wheel = fake.wheels[0]!;
  expect(wheel(120, true)).toBe(true);
  expect(wheel(-500, false)).toBe(true);
  expect(fake.scrolled).toEqual([120, 0]);
  expect(fake.smooth).toEqual([true, false]);
  expect(wheel(-10, false)).toBe(false);
});

test("wheel deltas add up while the list is still on its way", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} />, host);
  fake.deferred = true;
  const wheel = fake.wheels[0]!;
  wheel(100, true);
  wheel(100, true);
  wheel(100, true);
  expect(fake.scrolled).toEqual([100, 200, 300]);
  // The list gets there; the next notch starts from where it is.
  fake.set({ offset: 300 });
  fake.set({ offset: 1000 });
  wheel(100, true);
  expect(fake.scrolled.at(-1)).toBe(1100);
});

test("reduced motion: nothing eases", async () => {
  const { host, fake } = scrollHost();
  host.reducedMotion = () => true;
  const { root } = await mount(() => <ScrollBar target={list} height={900} show="always" />, host);
  fake.wheels[0]!(120, true);
  fake.bars[0]!.down(800);
  expect(fake.smooth).toEqual([false, false]);
  expect(root.props.transition).toBeUndefined();
});

test("wheel={false} leaves the wheel to the lists", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} wheel={false} />, host);
  expect(fake.wheels).toHaveLength(0);
});

test("waits for a target given as a function", async () => {
  const { host, fake } = scrollHost();
  const [target, setTarget] = createSignal<object | undefined>(undefined, { ownedWrite: true });
  await mount(() => <ScrollBar target={target as never} height={900} show="always" />, host);
  expect(fake.wheels).toHaveLength(0);
  setTarget({});
  flush();
  expect(fake.wheels).toHaveLength(1);
});

test("the feature puts a column's bar over its right edge and a row's under it", async () => {
  const slot = { target: () => list, x: 0, y: 100, width: 1920, height: 980 };
  expect(scrollBarRect({ ...slot, orientation: "vertical" }, 16)).toEqual({ x: 1904, y: 100, width: 16, height: 980 });
  expect(scrollBarRect({ ...slot, orientation: "horizontal" }, 16)).toEqual({ x: 0, y: 1080, width: 1920, height: 16 });
  expect(scrollBarRect({ ...slot, orientation: "horizontal" }, 16, "inside")).toEqual({ x: 0, y: 1064, width: 1920, height: 16 });

  const { host } = scrollHost();
  const { root } = await mount(() => scrollBar({ show: "always" })({ ...slot, orientation: "vertical" }), host);
  expect([root.props.x, root.props.y, root.props.width, root.props.height]).toEqual([1904, 100, 16, 980]);
});

test("the app's switch: off draws no bar and takes no pointer, the wheel still scrolls; on draws it again", async () => {
  const { host, fake } = scrollHost();
  const [on, setOn] = createSignal(false, { ownedWrite: true });
  const { root } = await mount(
    () => (
      <Box>
        <ScrollBarProvider enabled={on()}>
          <ScrollBar target={list} height={900} show="always" />
        </ScrollBarProvider>
      </Box>
    ),
    host,
  );
  expect(root.children).toHaveLength(0);
  expect(fake.bars).toHaveLength(0);
  expect(fake.wheels[0]!(120, false)).toBe(true);
  expect(fake.scrolled).toEqual([120]);
  setOn(true);
  flush();
  expect(root.children).toHaveLength(1);
  expect(fake.bars).toHaveLength(1);
});

test("the feature draws no bar on a row unless horizontal asks for it; the row still takes the wheel", async () => {
  const slot = { target: () => list, orientation: "horizontal" as const, x: 0, y: 0, width: 1856, height: 400 };
  const { host, fake } = scrollHost();
  const { root } = await mount(() => <Box>{scrollBar({ show: "always" })(slot)}</Box>, host);
  expect(root.children).toHaveLength(0);
  expect(fake.wheels).toHaveLength(1);
  const drawn = scrollHost();
  const { root: row } = await mount(() => <Box>{scrollBar({ show: "always", horizontal: true })(slot)}</Box>, drawn.host);
  expect(row.children).toHaveLength(1);
});

test("the app's default bar: useScrollBar gives a block its own bar, else the provider's, else none", async () => {
  const own: ScrollBarFeature = () => null;
  const shared: ScrollBarFeature = () => null;
  const seen: Record<string, ScrollBarFeature | undefined> = {};
  const Probe = (props: { name: string; scrollBar?: ScrollBarFeature }) => {
    const bar = useScrollBar(() => props.scrollBar);
    seen[props.name] = bar();
    return null;
  };
  await mount(() => (
    <Box>
      <ScrollBarProvider bar={shared}>
        <Probe name="default" />
        <Probe name="own" scrollBar={own} />
      </ScrollBarProvider>
      {/* A TV: a provider with no bar (Solid refuses an undefined context value), and none at all. */}
      <ScrollBarProvider>
        <Probe name="tv" />
      </ScrollBarProvider>
      <Probe name="none" />
    </Box>
  ));
  expect(seen).toEqual({ default: shared, own, tv: undefined, none: undefined });
});

test("drag deltas stay monotonic when scroll.watch runs in the same frame before Solid flushes", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} drag />, host);
  fake.deferred = true;
  const drag = fake.drags[0]!;
  // Frame 1: drag moves to 100.
  expect(drag(100, false)).toBe(true);
  // Frame 2: watch reports 100 WITHOUT a Solid microtask flush (same renderer ticker pass), then glide adds 12.
  fake.set({ offset: 100 }, false);
  expect(drag(12, false)).toBe(true);
  // Frame 3: watch reports 112 without flush, then glide adds 11.
  fake.set({ offset: 112 }, false);
  expect(drag(11, false)).toBe(true);
  // Must advance monotonically (100 -> 112 -> 123), never jumping backwards to 0 + 12 = 12 or 100 + 11 = 111.
  expect(fake.scrolled).toEqual([100, 112, 123]);
  flush();
});

test("slow drag deltas below half a pixel are applied without dropping, and a zero delta cancels an in-flight wheel ease", async () => {
  const { host, fake } = scrollHost();
  await mount(() => <ScrollBar target={list} height={900} drag />, host);
  fake.deferred = true;
  const wheel = fake.wheels[0]!;
  const drag = fake.drags[0]!;
  // A wheel notch aims at 400; mid-ease the list is at 120.
  wheel(400, true);
  fake.set({ offset: 120 });
  // A drag starting cancels the ease at 120 instead of adding to the old 400 aim.
  expect(drag(0, false)).toBe(false);
  expect(drag(20, false)).toBe(true);
  expect(fake.scrolled.at(-1)).toBe(140);
  fake.set({ offset: 140 });
  // Sub-0.5 px drag steps still advance smoothly.
  expect(drag(0.3, false)).toBe(true);
  expect(drag(0.3, false)).toBe(true);
  expect(fake.scrolled.at(-1)).toBeCloseTo(140.6, 4);
});
