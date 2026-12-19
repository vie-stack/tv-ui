import { afterEach, expect, test, vi } from "vitest";
import { Config, activeElement, type ElementNode } from "@solidtv/solid";
import { Box, Button, List, extendAdapter } from "@tv-ui/base";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { revealFocus, scroll, scrollListTo, scrollMetrics } from "../src/scroll";

const adapter = extendAdapter(solidtv, scroll);
let pointer: ReturnType<typeof mountWithPointer>;
afterEach(() => pointer.cleanup());

/** A 1080-tall screen with a column of five 400-tall rows (2000 with no gap) and a bar at its right edge. */
function page(onPress = vi.fn()) {
  // Animation frames every 16 ms of the harness's fake timers, with that time, as in a browser.
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let list!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={list} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
          {[0, 1, 2, 3, 4].map((i) => (
            // The y a flex layout gives each row (the harness lays out without writing it).
            <Button label={`Row ${i}`} y={i * 400} width={1800} height={400} onPress={onPress} />
          ))}
        </List>
        <ScrollBar target={() => list} x={1904} y={0} height={1080} show="always" thumb={{ color: "#888888ff" }} thumbActive={{ color: "#ffffffff" }} />
      </Box>
    ),
    {},
    adapter,
  );
  return () => list;
}

const frame = () => pointer.wait(32);

test("reads a column's metrics against its parent, and moves it as its own scrolling would", async () => {
  const list = page()();
  expect(scrollMetrics(list, "vertical")).toEqual({ content: 2000, viewport: 1080, offset: 0 });
  scrollListTo(list, "vertical", 500);
  expect(list.y).toBe(-500);
  expect(scrollMetrics(list, "vertical").offset).toBe(500);
  // What its focus scrolling reads on its first scroll: it can still scroll back to the start.
  const recorded = list as ElementNode & { _initialPosition?: number; offset?: number; _targetPosition?: number };
  expect([recorded._initialPosition, recorded.offset, recorded._targetPosition]).toEqual([0, 0, -500]);
});

test("the wheel over the list scrolls it instead of stepping focus", async () => {
  const list = page()();
  const bar = list.parent!.children[1] as ElementNode;
  await pointer.focus(list.children[0] as ElementNode);
  await pointer.move(600, 300);
  const focused = activeElement();
  await pointer.wheel(0, 300);
  expect(list.y).toBe(-300);
  expect(activeElement()).toBe(focused);
  await frame();
  // The thumb follows: 1080 of 2000 shows, on a 1080 track.
  const thumb = bar.children[1] as ElementNode;
  expect(Math.round(thumb.height!)).toBe(583);
  expect(Math.round(thumb.y!)).toBe(162);
  // At the end, the wheel is the lists' again.
  await pointer.wheel(0, 5000);
  expect(list.y).toBe(-920);
});

test("dragging the thumb scrolls the list, and neither hover nor the click reach what is under it", async () => {
  const onPress = vi.fn();
  const list = page(onPress)();
  await pointer.focus(list.children[0] as ElementNode);
  const focused = activeElement();
  await pointer.move(1912, 100);
  const bar = list.parent!.children[1] as ElementNode;
  // The hover reached the bar: its thumb turned active, and kept its size.
  expect((bar.children[1] as ElementNode).color).toBe("#ffffffff");
  expect((bar.children[1] as ElementNode).width).toBe(5);
  expect(activeElement()).toBe(focused);
  pointer.mouseDown(1912, 100);
  pointer.mouseMove(1912, 300);
  await pointer.mouseUp(1912, 300);
  // 200 of thumb travel over 497 of thumb room, for 920 of scroll room.
  expect(Math.round(-list.y!)).toBe(370);
  expect(onPress).not.toHaveBeenCalled();
  expect(activeElement()).toBe(focused);
});

test("a press on the track pages", async () => {
  const list = page()();
  await pointer.move(1912, 1000);
  pointer.mouseDown(1912, 1000);
  await pointer.mouseUp(1912, 1000);
  expect(list.y).toBe(-920);
});

const wheelAt = async (x: number, y: number, e: { deltaX?: number; deltaY?: number; deltaMode?: number; wheelDeltaY?: number; wheelDeltaX?: number; shiftKey?: boolean }) => {
  pointer.window.dispatchEvent(Object.assign(new Event("wheel"), { pageX: x, pageY: y, clientX: x, clientY: y, deltaX: 0, deltaY: 0, deltaMode: 0, ...e }));
  await pointer.wait(16);
};

test("a trackpad's deltas are followed as they come, one move a frame", async () => {
  const list = page()();
  await pointer.move(600, 300);
  await wheelAt(600, 300, { deltaY: 3.5, wheelDeltaY: -10 });
  expect(list.y).toBe(-3.5);
  // Two events in one frame: one move, to where both together go.
  pointer.window.dispatchEvent(Object.assign(new Event("wheel"), { pageX: 600, pageY: 300, deltaX: 0, deltaY: 4, deltaMode: 0, wheelDeltaY: -12 }));
  pointer.window.dispatchEvent(Object.assign(new Event("wheel"), { pageX: 600, pageY: 300, deltaX: 0, deltaY: 6, deltaMode: 0, wheelDeltaY: -18 }));
  await pointer.wait(16);
  expect(list.y).toBe(-13.5);
});

test("a wheel's notch eases: lines become pixels, part of the way after a frame, all of it after 200 ms", async () => {
  const list = page()();
  await pointer.move(600, 300);
  await wheelAt(600, 300, { deltaY: 3, deltaMode: 1 });
  expect(list.y).toBeLessThan(0);
  expect(list.y).toBeGreaterThan(-120);
  await pointer.wait(240);
  expect(list.y).toBe(-120);
});

test("a rail in a page: a sideways swipe scrolls the rail, the wheel the page; a gesture stays with its list", async () => {
  let rail!: ElementNode;
  let column!: ElementNode;
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={column} orientation="vertical" gap={0} width={1920} height={2000}>
          <Box y={0} width={1920} height={400}>
            <List ref={rail} gap={0} width={4000} height={400}>
              {[0, 1, 2, 3].map((i) => (
                <Button label={`Card ${i}`} x={i * 1000} width={1000} height={400} />
              ))}
            </List>
            <ScrollBar target={() => rail} orientation="horizontal" y={400} width={1920} />
          </Box>
          <Box y={400} width={1920} height={1600} />
        </List>
        <ScrollBar target={() => column} x={1904} height={1080} />
      </Box>
    ),
    {},
    adapter,
  );
  await pointer.move(600, 200);
  await wheelAt(600, 200, { deltaX: 50, wheelDeltaX: -50 });
  expect([rail.x, column.y]).toEqual([-50, undefined]);
  // Still the same gesture: even a vertical delta stays with the rail (which does not take it).
  await wheelAt(600, 200, { deltaY: 40, wheelDeltaY: -40 });
  expect([rail.x, column.y]).toEqual([-50, undefined]);
  // A new gesture: up and down goes to the page.
  await pointer.wait(200);
  await wheelAt(600, 200, { deltaY: 40, wheelDeltaY: -40 });
  expect(column.y).toBe(-40);
});

test("back from the pointer, the focused item comes back into view", async () => {
  const list = page()();
  await pointer.focus(list.children[0] as ElementNode);
  await pointer.move(600, 300);
  await wheelAt(600, 300, { deltaY: 900, wheelDeltaY: -900 });
  await pointer.wait(240);
  expect(list.y).toBe(-900);
  expect(revealFocus()).toBe(true);
  await pointer.wait(240);
  expect(list.y).toBe(0);
  // Nothing scrolled since: nothing to reveal.
  expect(revealFocus()).toBe(false);
});

test("after remote keys moved the list (with their transition), the wheel moves it at once from where it is, and stops the key animation", async () => {
  const list = page()();
  const node = list as ElementNode & { transitionDown?: object; rendered?: boolean };
  // What a real renderer does with the remote's transition: the key move animates, and the list stays
  // put until the animation's frames move it. Recorded, not run.
  const animated: { name: string; value: number; settings: { duration?: number } }[] = [];
  Object.assign(list.lng, {
    animateProp: (name: string, value: number, settings: { duration?: number }) => void animated.push({ name, value, settings }),
  });
  Object.defineProperty(node, "rendered", { value: true, configurable: true });
  node.transitionDown = { y: { duration: 300 } };
  const animations = Config.animationsEnabled;
  Config.animationsEnabled = true;
  try {
    await pointer.focus(list.children[0] as ElementNode);
    await pointer.key("ArrowDown", 40);
    await pointer.key("ArrowDown", 40);
    await pointer.key("ArrowDown", 40);
    // The keys asked for an animated move, and the list still sits where it was: mid-animation.
    expect(animated.some((a) => a.name === "y" && a.settings.duration === 300)).toBe(true);
    const from = scrollMetrics(list, "vertical").offset;

    // A trackpad swipe now: followed at once from where the list is, past the key transition.
    animated.length = 0;
    await pointer.move(600, 300);
    await wheelAt(600, 300, { deltaY: 30, wheelDeltaY: -90 });
    expect(scrollMetrics(list, "vertical").offset).toBe(from + 30);
    // The key animation is replaced by a zero-length one to the same place: nothing pulls back.
    expect(animated.at(-1)).toEqual({ name: "y", value: -(from + 30), settings: { duration: 0 } });

    // A wheel notch eases on from there, frame by frame, with no 300 ms animation per frame.
    await wheelAt(600, 300, { deltaY: 3, deltaMode: 1 });
    await pointer.wait(240);
    expect(scrollMetrics(list, "vertical").offset).toBe(from + 150);
    expect(animated.every((a) => a.settings.duration === 0)).toBe(true);
  } finally {
    Config.animationsEnabled = animations;
  }
});

/**
 * Twelve 240-wide cards 24 apart (3144 long), as a flex layout places them, in a rail that rests
 * `inset` in from the stage's left. With `clip`, a clipping box from 0 to 1600 holds it.
 */
function rail(inset: number, clip = false) {
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let list!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <Box y={100} width={clip ? 1600 : 1920} height={360} clip={clip}>
          <List ref={list} x={inset} gap={24} height={360} scroll="auto">
            {Array.from({ length: 12 }, (_, i) => (
              <Button label={`Card ${i}`} x={i * 264} width={240} height={360} />
            ))}
          </List>
        </Box>
        <ScrollBar target={() => list} orientation="horizontal" x={inset} y={460} width={1920 - 2 * inset} show="always" />
      </Box>
    ),
    {},
    adapter,
  );
  return list;
}

/** How far the last card ends before the stage's right edge (or `edge`). */
const after = (list: ElementNode, edge = 1920) => edge - ((list.x ?? 0) + 3144);
const toEnd = async (list: ElementNode) => {
  await pointer.focus(list.children[0] as ElementNode);
  for (let i = 0; i < 11; i++) await pointer.key("ArrowRight", 39);
};

test("scrolled to its end by the remote, a rail leaves after its last card the inset it starts with", async () => {
  const list = rail(64);
  // 64 before the first card at the start.
  expect(list.x).toBe(64);
  await toEnd(list);
  expect(activeElement()).toBe(list.children[11]);
  // 64 after the last card at the end, not two gaps (48).
  expect(after(list)).toBe(64);
});

test("the wheel and the thumb stop where the remote stops: the inset after the last card", async () => {
  const list = rail(64);
  // The viewport runs from where the list rests to the stage's end; the content keeps the inset after its last card.
  expect(scrollMetrics(list, "horizontal")).toEqual({ content: 3144 + 64, viewport: 1920 - 64, offset: 0 });
  await pointer.move(600, 200);
  await wheelAt(600, 200, { deltaX: 9000, wheelDeltaX: -9000 });
  await pointer.wait(400);
  expect(after(list)).toBe(64);
  const wheelEnd = list.x;
  // The thumb is at the end of its track.
  const bar = list.parent!.parent!.children[1] as ElementNode;
  const thumb = bar.children[1] as ElementNode;
  expect(Math.round(thumb.x! + thumb.width!)).toBe(Math.round(bar.width!));
  // Back to the start, then the remote to the end: the same place.
  scrollListTo(list, "horizontal", 0);
  await toEnd(list);
  expect(list.x).toBe(wheelEnd);
});

test("a list at the stage's edge ends at the other edge, by keys and by the wheel", async () => {
  const list = rail(0);
  expect(scrollMetrics(list, "horizontal")).toEqual({ content: 3144, viewport: 1920, offset: 0 });
  await toEnd(list);
  expect(after(list)).toBe(0);
});

test("in a clipping parent, the keys stop the rail at the parent's end, and the wheel with its inset after its last card", async () => {
  const list = rail(24, true);
  // The pointer's content: the cards and, after the last, the 24 the rail starts with in the parent.
  expect(scrollMetrics(list, "horizontal")).toEqual({ content: 3144 + 24, viewport: 1600 - 24, offset: 0 });
  await toEnd(list);
  expect(after(list, 1600)).toBe(0);
  scrollListTo(list, "horizontal", 0);
  await pointer.move(600, 200);
  await wheelAt(600, 200, { deltaX: 9000, wheelDeltaX: -9000 });
  await pointer.wait(400);
  expect(after(list, 1600)).toBe(24);
});

test("a column at the top of the stage ends at its bottom, and a list that fits does not grow", async () => {
  let frameTime = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((frameTime += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let list!: ElementNode;
  let short!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        {/* Five 400-tall rows 20 apart, as a flex layout places them: 2080 long. */}
        <List ref={list} orientation="vertical" y={0} gap={20} width={1800} scroll="edge">
          {[0, 1, 2, 3, 4].map((i) => (
            <Button label={`Row ${i}`} y={i * 420} width={1800} height={400} />
          ))}
        </List>
        <Box x={1820} width={80} height={1080}>
          <List ref={short} orientation="vertical" gap={20} width={80} height={400}>
            <Button label="Only" width={80} height={400} />
          </List>
        </Box>
        <ScrollBar target={() => list} x={1904} y={0} height={1080} show="always" />
      </Box>
    ),
    {},
    adapter,
  );
  // Laid out with 40 of padding after its rows (which this harness does not lay out), it is 2120 tall.
  list.height = 2120;
  expect(scrollMetrics(list, "vertical")).toEqual({ content: 2120, viewport: 1080, offset: 0 });
  expect(scrollMetrics(short, "vertical").content).toBe(400);
  await pointer.focus(list.children[0] as ElementNode);
  for (let i = 0; i < 4; i++) await pointer.key("ArrowDown", 40);
  // The padding after the last row is the only space left: the list's own end at the stage's.
  expect(list.y).toBe(1080 - 2120);
  scrollListTo(list, "vertical", 0);
  await pointer.move(600, 300);
  await pointer.wheel(0, 5000);
  await pointer.wait(400);
  expect(list.y).toBe(1080 - 2120);
});
