import { expect, test } from "vitest";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Carousel, CarouselItem } from "./Carousel";

const focusables = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "focusable");

test("a viewport, round previous and next buttons, and a dot per item", async () => {
  const { root } = await mount(() => (
    <Carousel count={3} width={800} height={400} label="Featured">
      <CarouselItem index={0} />
      <CarouselItem index={1} />
      <CarouselItem index={2} />
    </Carousel>
  ));
  const [viewport, prev, next, ...dots] = focusables(root);
  expect(viewport!.get("radius")).toBe(darkTheme.radius.lg);
  expect(prev!.label).toBe("Previous");
  expect(next!.label).toBe("Next");
  expect(next!.get("x")).toBe(800 - darkTheme.spacing.md - 64);
  expect(prev!.focusable).toBe(false);
  expect(dots.map((d) => d.label)).toEqual(["Go to item 1", "Go to item 2", "Go to item 3"]);
  // The selected dot is a wide primary pill.
  expect(dots[0]!.children[0]!.get("width")).toBe(36);
  expect(dots[0]!.children[0]!.get("color")).toBe(darkTheme.colors.primary);
  expect(dots[1]!.children[0]!.get("width")).toBe(12);
  // The items fill the viewport; the track's gap is spacing.md.
  const track = viewport!.children[0]!;
  expect(track.get("gap")).toBe(darkTheme.spacing.md);
  expect(track.children[0]!.get("width")).toBe(800);
  expect(track.children[0]!.get("height")).toBe(400);
  expect(track.children[0]!.get("color")).toBe(darkTheme.colors.muted);
});

test("the selected item shows the focus ring while the carousel has focus", async () => {
  const { root, host } = await mount(() => (
    <Carousel count={2} width={800} height={400}>
      <CarouselItem index={0} />
      <CarouselItem index={1} />
    </Carousel>
  ));
  const viewport = focusables(root)[0]!;
  const ring = (i: number) => viewport.children[0]!.children[i]!.children.at(-1)!.get("border");
  expect(ring(0)).toEqual({ width: 0, color: darkTheme.colors.ring, offset: 0 });
  viewport.focus();
  expect(ring(0)).toEqual({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring, offset: -1 });
  host.key("right");
  expect(ring(0)?.width).toBe(0);
  expect(ring(1)?.width).toBe(darkTheme.focus.ringWidth);
  // Next is disabled at the end: it fades out.
  expect(focusables(root)[2]!.focusable).toBe(false);
});

test("autoplay adds a play/pause button; controls and dots can be left out", async () => {
  const { root } = await mount(() => (
    <Carousel count={3} width={800} height={400} autoplay={4000} controls={false} pagination={false}>
      <CarouselItem index={0} />
    </Carousel>
  ));
  const buttons = focusables(root).slice(1);
  expect(buttons.map((b) => b.label)).toEqual(["Pause"]);
  buttons[0]!.click();
  expect(buttons[0]!.label).toBe("Play");
});

test("vertical: up and down chevrons, dots beside the viewport", async () => {
  const { root } = await mount(() => (
    <Carousel count={3} width={600} height={400} orientation="vertical">
      <CarouselItem index={0} />
    </Carousel>
  ));
  const [, prev, next] = focusables(root);
  expect(prev!.get("x")).toBe((600 - 64) / 2);
  expect(next!.get("y")).toBe(400 - darkTheme.spacing.md - 64);
  expect(root.get("width")).toBeGreaterThan(600);
});
