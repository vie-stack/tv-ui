// Every screen scrolls as one page on a desktop, a phone or a tablet: the app gives a default scroll
// bar once (ScrollBarProvider's `bar`), a screen's page list draws it with useScrollBar, and then the
// wheel, a swipe and the keys scroll a page taller than the screen and stop with the side inset below
// its last row. A page that fits never moves; a TV (no default bar) draws no bar and runs no scrolling.
import { afterEach, expect, test, vi } from "vitest";
import type { Element } from "solid-js";
import { activeElement, type ElementNode } from "@solidtv/solid";
import { Box, Button, List, extendAdapter, useScrollBar, type HostNode } from "@tv-ui/base";
import { ScrollBarProvider, scrollBar } from "@tv-ui/base/scroll-bar";
import { mountWithPointer } from "./harness";
import { solidtv } from "../src";
import { scroll } from "../src/scroll";
import { dragScroll } from "../src/drag-scroll";
import { touch } from "../src/touch";

const adapter = extendAdapter(solidtv, scroll, dragScroll, touch);
let pointer: ReturnType<typeof mountWithPointer>;
afterEach(() => {
  pointer.cleanup();
  vi.restoreAllMocks();
});

/** The inset a screen keeps on its sides, and below its last row once scrolled to the end. */
const INSET = 64;

/**
 * A screen as an app builds it: a page list at the top of a 1920x1080 stage with `rows` rows of 400,
 * the inset as its end padding, and the app's default bar, which the screen draws with useScrollBar.
 */
function Screen(props: { rows: number; ref: (n: ElementNode) => void }): Element {
  const bar = useScrollBar();
  let page: ElementNode | undefined;
  return (
    <Box width={1920} height={1080}>
      <List
        ref={(n: HostNode) => {
          page = n as ElementNode;
          props.ref(page);
        }}
        orientation="vertical"
        y={0}
        gap={0}
        width={1920}
        padding={[0, 0, INSET, 0]}
        scroll="edge"
      >
        {Array.from({ length: props.rows }, (_, i) => (
          // The y a flex layout gives each row (the harness lays out without writing it).
          <Button label={`Row ${i}`} y={i * 400} width={1920} height={400} />
        ))}
      </List>
      {bar()?.({ target: () => page, orientation: "vertical", x: 0, y: 0, width: 1920, height: 1080 })}
    </Box>
  );
}

function mountScreen(rows: number, tv = false) {
  const bar = tv ? undefined : scrollBar({ drag: true });
  let now = 0;
  vi.spyOn(Date, "now").mockImplementation(() => now);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb((now += 16)), 16));
  vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
  let page!: ElementNode;
  pointer = mountWithPointer(
    () => (
      <ScrollBarProvider bar={bar}>
        <Screen rows={rows} ref={(n) => (page = n)} />
      </ScrollBarProvider>
    ),
    {},
    adapter,
  );
  // Laid out with its end padding (which this harness does not lay out).
  page.height = rows * 400 + INSET;
  return { page, tick: (ms: number) => (now += ms) };
}

/** How far the last row ends above the stage's bottom. */
const gapBelow = (page: ElementNode, rows: number) => 1080 - ((page.y ?? 0) + rows * 400);

test("a tall page scrolls by the wheel without moving focus, and stops with the side inset below its last row", async () => {
  const { page } = mountScreen(5);
  await pointer.focus(page.children[0] as ElementNode);
  const focused = activeElement();
  await pointer.move(600, 300);
  await pointer.wheel(0, 300);
  expect(page.y).toBe(-300);
  await pointer.wheel(0, 9000);
  await pointer.wait(400);
  expect(gapBelow(page, 5)).toBe(INSET);
  expect(activeElement()).toBe(focused);
});

test("a tall page scrolls by a swipe, glides, and stops at the same end", async () => {
  const { page, tick } = mountScreen(5);
  pointer.touchStart(600, 1000);
  for (let y = 980; y >= 600; y -= 20) {
    tick(5);
    pointer.touchMove(600, y);
  }
  await pointer.tapEnd(600, 600);
  await pointer.wait(4000);
  expect(gapBelow(page, 5)).toBe(INSET);
});

test("the keys stop the page at the same end as the wheel and a swipe", async () => {
  const { page } = mountScreen(5);
  await pointer.focus(page.children[0] as ElementNode);
  for (let i = 0; i < 4; i++) await pointer.key("ArrowDown", 40);
  expect(gapBelow(page, 5)).toBe(INSET);
});

test("a page that fits does not move: neither the wheel nor a swipe scrolls it", async () => {
  const { page, tick } = mountScreen(2);
  await pointer.move(600, 300);
  await pointer.wheel(0, 600);
  await pointer.wait(400);
  expect(page.y ?? 0).toBe(0);
  pointer.touchStart(600, 900);
  for (let y = 880; y >= 300; y -= 20) {
    tick(5);
    pointer.touchMove(600, y);
  }
  await pointer.tapEnd(600, 300);
  await pointer.wait(2000);
  expect(page.y ?? 0).toBe(0);
});

test("without a default bar (a TV), the screen draws no bar and the provider is no trouble", async () => {
  const { page } = mountScreen(5, true);
  // The page and nothing else: no bar beside it.
  expect(page.parent!.children.length).toBe(1);
  await pointer.move(600, 300);
  await pointer.wheel(0, 300);
  await pointer.wait(400);
  expect(page.y ?? 0).toBe(0);
});
