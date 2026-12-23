import { afterEach, expect, test, vi } from "vitest";
import { activeElement, type ElementNode } from "@solidtv/solid";
import { Box, Button, List, extendAdapter } from "@tv-ui/base";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { scroll } from "../src/scroll";
import { dragScroll } from "../src/drag-scroll";

const adapter = extendAdapter(solidtv, scroll, dragScroll);
let pointer: ReturnType<typeof mountWithPointer>;
afterEach(() => {
  pointer.cleanup();
  vi.restoreAllMocks();
});

/** A 1080-tall screen with a column of five 400-tall rows (2000, 920 to scroll) that drags. */
function page(onPress = vi.fn(), drag: boolean | { snap: boolean } = true) {
  // Animation frames and the clock step 16 ms at a time, as in a browser.
  let now = 0;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((now += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let list!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={list} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
          {[0, 1, 2, 3, 4].map((i) => (
            <Button label={`Row ${i}`} y={i * 400} width={1800} height={400} onPress={onPress} />
          ))}
        </List>
        <ScrollBar target={() => list} x={1904} y={0} height={1080} drag={drag} />
      </Box>
    ),
    {},
    adapter,
  );
  return { list: () => list, tick: (ms: number) => (now += ms) };
}

const frame = () => pointer.wait(32);

test("a press that moves no more than 6 px still clicks, and scrolls nothing", async () => {
  const onPress = vi.fn();
  const { list } = page(onPress);
  await pointer.move(600, 300);
  pointer.mouseDown(600, 300);
  pointer.mouseMove(604, 304);
  await pointer.mouseUp(604, 304);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(list().y ?? 0).toBe(0);
});

test("past 6 px it is a drag: the content follows 1:1, nothing is pressed, focus stays", async () => {
  const onPress = vi.fn();
  const { list, tick } = page(onPress);
  await pointer.move(600, 600);
  const focused = activeElement();
  pointer.mouseDown(600, 600);
  pointer.mouseMove(600, 590);
  await frame();
  expect(list().y).toBe(-10);
  // Over row 1 now, hover moves nothing while it drags. The list follows on the frames, where the
  // mouse was a sample before: on its way to -200.
  pointer.mouseMove(600, 400);
  await frame();
  expect(list().y).toBeLessThan(-10);
  // Held still before the release: no glide, and the list is where the mouse let go.
  tick(300);
  await pointer.mouseUp(600, 400);
  await pointer.wait(200);
  expect(list().y).toBe(-200);
  expect(onPress).not.toHaveBeenCalled();
  expect(activeElement()).toBe(focused);
  // The wheel goes on from where the drag left it.
  pointer.window.dispatchEvent(Object.assign(new Event("wheel"), { pageX: 600, pageY: 400, clientX: 600, clientY: 400, deltaX: 0, deltaY: 30, deltaMode: 0, wheelDeltaY: -45 }));
  await frame();
  expect(list().y).toBe(-230);
});

test("a fling glides on, slows down and stops at the end without going past it", async () => {
  const { list, tick } = page();
  await pointer.move(600, 800);
  pointer.mouseDown(600, 800);
  for (let y = 780; y >= 600; y -= 20) {
    tick(5);
    pointer.mouseMove(600, y);
  }
  // Made now, on the page's clock (the fake one), as a browser stamps it.
  const release = Object.assign(new Event("mouseup"), { clientX: 600, clientY: 600, button: 0 });
  pointer.window.dispatchEvent(Object.defineProperty(release, "timeStamp", { value: performance.now() }));
  await pointer.wait(100);
  expect(-list().y!).toBeGreaterThan(300);
  // 4 px/ms would carry it 1300 further: the end (920) stops it there.
  await pointer.wait(3000);
  expect(list().y).toBe(-920);
});

test("a slow drag glides a little and stops on its own", async () => {
  const { list, tick } = page();
  await pointer.move(600, 800);
  pointer.mouseDown(600, 800);
  for (let y = 790; y >= 700; y -= 10) {
    tick(50);
    pointer.mouseMove(600, y);
  }
  await pointer.mouseUp(600, 700);
  await pointer.wait(3000);
  // 0.2 px/ms carries it about 65 further.
  expect(-list().y!).toBeGreaterThan(150);
  expect(-list().y!).toBeLessThan(175);
});

test("with snap, the release eases to the nearest row", async () => {
  const { list, tick } = page(vi.fn(), { snap: true });
  await pointer.move(600, 800);
  pointer.mouseDown(600, 800);
  pointer.mouseMove(600, 550);
  tick(300);
  await pointer.mouseUp(600, 550);
  await pointer.wait(400);
  expect(list().y).toBe(-400);
});

test("a finger drags too, and the page does not pan under it", async () => {
  const onPress = vi.fn();
  const { list } = page(onPress);
  pointer.touchStart(600, 600);
  expect(pointer.touchMove(600, 500).defaultPrevented).toBe(true);
  await frame();
  expect(list().y).toBe(-100);
  expect(pointer.touchEnd(600, 500).defaultPrevented).toBe(true);
  expect(onPress).not.toHaveBeenCalled();
});

test("without drag on the bar, a press and move still drags the list, and presses nothing", async () => {
  const onPress = vi.fn();
  const { list } = page(onPress, false);
  await pointer.move(600, 600);
  pointer.mouseDown(600, 600);
  pointer.mouseMove(600, 590);
  await pointer.wait(32);
  pointer.mouseMove(600, 400);
  await pointer.wait(32);
  await pointer.mouseUp(600, 400);
  // Dragged 200 (and glided on from there).
  expect(list().y ?? 0).toBeLessThanOrEqual(-200);
  expect(onPress).not.toHaveBeenCalled();
});

test("a row whose content fits never drags", async () => {
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 16));
  let row!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={row} x={150} gap={0} width={1000} height={80}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Button label={`Tab ${i}`} x={i * 200} width={200} height={80} />
          ))}
        </List>
        <ScrollBar target={() => row} orientation="horizontal" y={80} width={1770} drag />
      </Box>
    ),
    {},
    adapter,
  );
  await pointer.move(500, 40);
  pointer.mouseDown(500, 40);
  pointer.mouseMove(300, 40);
  await pointer.mouseUp(300, 40);
  expect(row.x).toBe(150);
});

test("hover, a drag, a click and the arrows: only the click and the keys move focus", async () => {
  const onPress = vi.fn();
  const { list } = page(onPress);
  await pointer.focus(list());
  const rows = () => list().children as ElementNode[];
  expect(activeElement()).toBe(rows()[0]);
  // Hover marks row 1 and leaves the focus on row 0.
  await pointer.move(600, 500);
  expect(rows()[1]!.states.has("$hover")).toBe(true);
  expect(activeElement()).toBe(rows()[0]);
  // A drag scrolls, presses nothing and moves no focus.
  pointer.mouseDown(600, 500);
  pointer.mouseMove(600, 450);
  await frame();
  await pointer.mouseUp(600, 450);
  await pointer.wait(400);
  expect(onPress).not.toHaveBeenCalled();
  expect(activeElement()).toBe(rows()[0]);
  // A click focuses and presses what is under it; the next arrow goes on from there.
  const under = rows().findIndex((r) => (r.lng.absY as number) <= 500 && 500 < (r.lng.absY as number) + 400);
  await pointer.click(600, 500);
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(activeElement()).toBe(rows()[under]);
  await pointer.key("ArrowDown", 40);
  expect(activeElement()).toBe(rows()[under + 1]);
});
