import { afterEach, expect, test, vi } from "vitest";
import { Config, activeElement, type ElementNode } from "@solidtv/solid";
import { Box, Button, Focusable, List, extendAdapter } from "@tv-ui/base";
import { PRESS_DELAY, PRESS_FADE } from "@tv-ui/core";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { scroll } from "../src/scroll";
import { dragScroll } from "../src/drag-scroll";
import { touch } from "../src/touch";

const adapter = extendAdapter(solidtv, scroll, dragScroll, touch);
let pointer: ReturnType<typeof mountWithPointer>;
const options = Config.rendererOptions;
afterEach(() => {
  pointer.cleanup();
  Config.rendererOptions = options;
  vi.restoreAllMocks();
});

/**
 * A phone's page: a 1080-tall column (2000 tall, 920 to scroll) whose first row is a rail of ten
 * 400-wide cards (4000 wide, 2080 to scroll) and then four 400-tall rows. Both have a bar with `drag`.
 */
function phone(onPress = vi.fn()) {
  let now = 0;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((now += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let page!: ElementNode;
  let rail!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <List ref={page} orientation="vertical" gap={0} width={1920} height={2000} scroll="edge">
          <Box width={1920} height={400}>
            <List ref={rail} gap={0} width={4000} height={400}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <Button label={`Card ${i}`} x={i * 400} width={400} height={400} onPress={() => onPress(`card ${i}`)} />
              ))}
            </List>
            <ScrollBar target={() => rail} orientation="horizontal" y={392} width={1920} drag />
          </Box>
          {[1, 2, 3, 4].map((i) => (
            <Button label={`Row ${i}`} y={i * 400} width={1920} height={400} onPress={() => onPress(`row ${i}`)} />
          ))}
        </List>
        <ScrollBar target={() => page} x={1904} y={0} height={1080} drag />
      </Box>
    ),
    {},
    adapter,
  );
  return { page: () => page, rail: () => rail, tick: (ms: number) => (now += ms) };
}

const frame = () => pointer.wait(32);

test("a sideways swipe on a rail scrolls the rail; a vertical one there scrolls the page", async () => {
  const { page, rail, tick } = phone();
  pointer.touchStart(1000, 200);
  pointer.touchMove(900, 205);
  pointer.touchMove(700, 210);
  await frame();
  expect(rail().x).toBe(-300);
  expect(page().y ?? 0).toBe(0);
  tick(300);
  await pointer.tapEnd(700, 210);

  // On the rail, but up: the page scrolls, and the rail stays where it was.
  pointer.touchStart(1000, 300);
  pointer.touchMove(1004, 250);
  pointer.touchMove(1010, 150);
  await frame();
  expect(page().y).toBe(-150);
  expect(rail().x).toBe(-300);
  tick(300);
  await pointer.tapEnd(1010, 150);
});

test("the axis is locked once the swipe starts: sideways drift does not move the rail", async () => {
  const { page, rail } = phone();
  pointer.touchStart(1000, 300);
  pointer.touchMove(1000, 280);
  // Now mostly sideways: still the page's swipe.
  pointer.touchMove(700, 260);
  await frame();
  expect(page().y).toBe(-40);
  expect(rail().x ?? 0).toBe(0);
});

test("a tap presses, even when the finger jitters by a few CSS pixels on a small stage", async () => {
  // A phone's stage: 0.4 CSS pixels per stage pixel, so 8 CSS pixels are 20 stage pixels.
  Config.rendererOptions = { ...options, deviceLogicalPixelRatio: 0.4 };
  const onPress = vi.fn();
  const { page } = phone(onPress);
  pointer.touchStart(200, 300);
  pointer.touchMove(205, 306);
  const end = await pointer.tapEnd(205, 306);
  expect(end.defaultPrevented).toBe(false);
  expect(onPress).toHaveBeenCalledWith("row 1");
  expect(page().y ?? 0).toBe(0);
});

test("a swipe presses nothing and moves no focus", async () => {
  const onPress = vi.fn();
  const { page } = phone(onPress);
  await pointer.focus(page());
  const focused = activeElement();
  pointer.touchStart(600, 700);
  pointer.touchMove(600, 680);
  pointer.touchMove(600, 600);
  const end = await pointer.tapEnd(600, 600);
  // The touchend is prevented: the browser sends no click after it.
  expect(end.defaultPrevented).toBe(true);
  expect(onPress).not.toHaveBeenCalled();
  expect(activeElement()).toBe(focused);
});

test("a fling glides on and stops at the end, without going past it", async () => {
  const { page, tick } = phone();
  pointer.touchStart(600, 1000);
  for (let y = 980; y >= 800; y -= 20) {
    tick(5);
    pointer.touchMove(600, y);
  }
  await pointer.tapEnd(600, 800);
  await pointer.wait(100);
  expect(-page().y!).toBeGreaterThan(250);
  // 4 px/ms with a finger's 500 ms time constant would carry it 2000 further: the end (920) stops it.
  await pointer.wait(4000);
  expect(page().y).toBe(-920);
});

test("a finger's fling glides further than the mouse's", async () => {
  const { page, tick } = phone();
  pointer.touchStart(600, 1000);
  for (let y = 990; y >= 900; y -= 10) {
    tick(50);
    pointer.touchMove(600, y);
  }
  await pointer.tapEnd(600, 900);
  await pointer.wait(4000);
  // 0.2 px/ms carries a finger about 85 further (500 ms: 100, less half its slow tail), where the
  // mouse goes about 55 (325 ms).
  expect(-page().y!).toBeGreaterThan(170);
  expect(-page().y!).toBeLessThan(200);
});

test("a touch never shows the hover look; a real mouse later does", async () => {
  const { rail, tick } = phone();
  const cards = () => rail().children as ElementNode[];
  pointer.touchStart(600, 200);
  await pointer.tapEnd(600, 200);
  expect(cards().some((c) => c.states.has("$hover"))).toBe(false);
  // The tap focused the card it pressed.
  expect(activeElement()).toBe(cards()[1]);
  // A mouse, well after the touch, hovers again.
  tick(2000);
  await pointer.move(1000, 200);
  expect(cards()[2]!.states.has("$hover")).toBe(true);
});

test("a touch sets no cursor: neither pointer on a tap nor grab or grabbing on a swipe", async () => {
  const { rail, tick } = phone();
  pointer.touchStart(600, 200);
  await pointer.tapEnd(600, 200);
  expect(pointer.cursor()).toBe("");
  pointer.touchStart(1000, 200);
  pointer.touchMove(900, 200);
  pointer.touchMove(700, 200);
  await frame();
  expect(rail().x).toBeLessThan(0);
  expect(pointer.cursor()).toBe("");
  await pointer.tapEnd(700, 200);
  expect(pointer.cursor()).toBe("");
  // A real mouse later shows the hand over a card.
  tick(2000);
  await pointer.move(1000, 200);
  expect(pointer.cursor()).toBe("pointer");
});

test("a finger's press look shows after PRESS_DELAY and eases out over PRESS_FADE once the finger lifts, on the boxes it forwards to as well", async () => {
  let card!: ElementNode;
  let art!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <Box width={1920} height={1080}>
        <Focusable ref={card} label="Card" width={400} height={400} style={{ color: "#202020ff", $active: { color: "#404040ff" } }} {...({ forwardStates: true } as object)} onPress={() => {}}>
          <Box ref={art} width={400} height={300} style={{ alpha: 1, $active: { alpha: 0.76 } }} />
        </Focusable>
      </Box>
    ),
    {},
    adapter,
  );
  pointer.touchStart(200, 200);
  expect(card.states.has("$active")).toBe(false);
  await pointer.wait(PRESS_DELAY);
  expect(card.states.has("$active")).toBe(true);
  expect(art.states.has("$active")).toBe(true);
  pointer.touchEnd(200, 200);
  expect(card.states.has("$active")).toBe(false);
  // The press keys ease back, on the card and on its artwork.
  const fade = { duration: PRESS_FADE, easing: "ease-out" };
  expect((card as unknown as { transition: Record<string, unknown> }).transition).toMatchObject({ color: fade, alpha: fade });
  expect((art as unknown as { transition: Record<string, unknown> }).transition).toMatchObject({ alpha: fade });
  await pointer.wait(PRESS_FADE);
  expect((card as unknown as { transition?: unknown }).transition).toBeUndefined();
  expect((art as unknown as { transition?: unknown }).transition).toBeUndefined();
});
