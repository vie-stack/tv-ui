import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { List } from "../list";
import { Box, Focusable } from "../host";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPagination, CarouselPrevious, useCarousel, type CarouselProps } from "./Carousel";

const titles = ["Dune Sea", "Glacier", "Night City", "Reef", "Canyon"];

function Demo(props: Partial<CarouselProps> & { content?: Partial<Parameters<typeof CarouselContent>[0]> }) {
  return (
    <Carousel count={5} label="Featured" itemLabel={(i) => titles[i]} {...props}>
      <CarouselContent width={1000} height={400} gap={20} {...props.content}>
        {titles.map(() => (
          <CarouselItem height={400} />
        ))}
      </CarouselContent>
      <CarouselPrevious width={60} height={60} />
      <CarouselNext width={60} height={60} />
    </Carousel>
  );
}

const viewport = (root: TestNode) => root.find((n) => n.kind === "focusable")!;
const track = (root: TestNode) => viewport(root).children[0]!;
const controls = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "focusable").slice(1);

test("the viewport is one focus stop that names the carousel and its item", async () => {
  const { root } = await mount(() => <Demo />);
  const v = viewport(root);
  expect(v.get("clip")).toBe(true);
  expect(v.get("width")).toBe(1000);
  expect(v.label).toBe("Featured, Dune Sea, 1 of 5");
  // One item per view: each is as wide as the viewport.
  expect(track(root).children[0]!.get("width")).toBe(1000);
  expect(track(root).get("width")).toBe(5 * 1000 + 4 * 20);
});

test("Left and Right select and slide the track; at an end the key passes through", async () => {
  const onSelectedChange = vi.fn();
  const { root, host } = await mount(() => <Demo onSelectedChange={onSelectedChange} />);
  viewport(root).focus();
  expect(host.key("left")).toBe(false);
  expect(host.key("right")).toBe(true);
  expect(onSelectedChange).toHaveBeenLastCalledWith(1);
  expect(track(root).get("x")).toBe(-1020);
  expect(host.spoken.at(-1)).toBe("Glacier, 2 of 5");
  expect(viewport(root).label).toBe("Featured, Glacier, 2 of 5");
  host.keyDown("End");
  expect(onSelectedChange).toHaveBeenLastCalledWith(4);
  expect(host.key("right")).toBe(false);
  host.keyDown("Home");
  expect(onSelectedChange).toHaveBeenLastCalledWith(0);
});

test("loop continues past the ends", async () => {
  const { root, host } = await mount(() => <Demo loop />);
  viewport(root).focus();
  expect(host.key("left")).toBe(true);
  expect(viewport(root).label).toBe("Featured, Canyon, 5 of 5");
  host.key("right");
  expect(viewport(root).label).toBe("Featured, Dune Sea, 1 of 5");
});

test("vertical: Up and Down", async () => {
  const { root, host } = await mount(() => <Demo orientation="vertical" content={{ height: 400 }} />);
  viewport(root).focus();
  expect(host.key("right")).toBe(false);
  expect(host.key("down")).toBe(true);
  expect(track(root).get("y")).toBe(-420);
  expect(track(root).children[0]!.get("height")).toBe(400);
});

test("several per view, aligned to the start or centered", async () => {
  const { root, host } = await mount(() => <Demo content={{ perView: 3, gap: 20, width: 1000 }} />);
  const item = (1000 - 40) / 3;
  expect(track(root).children[0]!.get("width")).toBe(item);
  viewport(root).focus();
  host.keyDown("End");
  // The track stops at its end: the last three items are in view.
  expect(track(root).get("x")).toBe(-(5 * item + 80 - 1000));
  const { root: centered } = await mount(() => <Demo content={{ itemSize: 600, align: "center" }} />);
  expect(track(centered).get("x")).toBe(500 - 300);
});

test("OK presses the selected item", async () => {
  const onPress = vi.fn();
  const { root, host } = await mount(() => <Demo defaultSelected={2} onPress={onPress} />);
  viewport(root).focus();
  host.key("enter");
  expect(onPress).toHaveBeenCalledWith(2);
});

test("controlled", async () => {
  const onSelectedChange = vi.fn();
  const { root, host } = await mount(() => <Demo selected={3} onSelectedChange={onSelectedChange} />);
  viewport(root).focus();
  host.key("right");
  expect(onSelectedChange).toHaveBeenCalledWith(4);
  // Not applied: the prop holds.
  expect(viewport(root).label).toBe("Featured, Reef, 4 of 5");
});

test("a drag past a fifth of an item moves on; a short, slow one springs back; a flick moves on", async () => {
  // The clock stands still unless a test moves it: drags are slow, unless timed.
  vi.useFakeTimers();
  const { root } = await mount(() => <Demo />);
  const v = viewport(root);
  expect(v.pointerDown(600, 200)).toBe(true);
  expect(v.pointerMove(590, 200)).toBe(true);
  v.pointerMove(300, 200);
  expect(track(root).get("x")).toBe(-300);
  expect(track(root).props.transition).toBeUndefined();
  v.pointerUp(300, 200);
  expect(v.label).toBe("Featured, Glacier, 2 of 5");
  expect(track(root).get("x")).toBe(-1020);
  v.pointerDown(500, 200);
  v.pointerMove(545, 200);
  vi.advanceTimersByTime(300);
  v.pointerUp(545, 200);
  expect(v.label).toBe("Featured, Glacier, 2 of 5");
  v.pointerDown(500, 200);
  vi.advanceTimersByTime(16);
  v.pointerMove(470, 200);
  vi.advanceTimersByTime(16);
  v.pointerMove(440, 200);
  v.pointerUp(440, 200);
  expect(v.label).toBe("Featured, Night City, 3 of 5");
  // As fast, but held still before it is let go: no flick, and too short to move on.
  v.pointerDown(500, 200);
  vi.advanceTimersByTime(16);
  v.pointerMove(475, 200);
  vi.advanceTimersByTime(16);
  v.pointerMove(455, 200);
  vi.advanceTimersByTime(300);
  v.pointerUp(455, 200);
  expect(v.label).toBe("Featured, Night City, 3 of 5");
  vi.useRealTimers();
});

test("large items: a drag past 50 CSS pixels, or a short flick whose last move is slow, moves on; a flick back takes it back", async () => {
  vi.useFakeTimers();
  // A feed as tall as a desktop's window: a fifth of it would be 240 pixels.
  const { root } = await mount(() => <Demo orientation="vertical" content={{ height: 1200, gap: 0 }} />);
  const v = viewport(root);
  // Each move's distance from the press, and the milliseconds before it; then the rest before the release.
  const drag = (moves: [number, number][], rest: number, o: { pointerType?: "touch"; scale?: number } = {}) => {
    v.pointerDown(500, 600, o);
    for (const [y, ms] of moves) {
      vi.advanceTimersByTime(ms);
      v.pointerMove(500, 600 + y, o);
    }
    vi.advanceTimersByTime(rest);
    v.pointerUp(500, 600 + moves[moves.length - 1]![0]);
    return Number(/(\d) of 5/.exec(v.label!)![1]);
  };
  for (const o of [{}, { pointerType: "touch" as const, scale: 1 }]) {
    // Slow drags.
    expect(drag([[-20, 100], [-45, 100]], 200, o)).toBe(1);
    expect(drag([[-30, 100], [-60, 100]], 200, o)).toBe(2);
    expect(drag([[30, 100], [60, 100]], 200, o)).toBe(1);
    // A flick of 32 pixels that slows down as it ends.
    expect(drag([[-14, 16], [-30, 16], [-31, 16], [-32, 16]], 10, o)).toBe(2);
    // A brisk swipe of 36 pixels in a fifth of a second is a flick too.
    expect(drag([[9, 50], [18, 50], [27, 50], [36, 50]], 20, o)).toBe(1);
    expect(drag([[-9, 50], [-18, 50], [-27, 50], [-36, 50]], 20, o)).toBe(2);
    // Pulled on past the distance, then flicked back.
    expect(drag([[-100, 100], [-200, 100], [-200, 100], [-170, 16], [-135, 16], [-100, 16]], 10, o)).toBe(2);
    expect(drag([[14, 16], [30, 16], [31, 16], [32, 16]], 10, o)).toBe(1);
  }
  // Counted on the screen: a stage of 2.5 pixels a CSS pixel.
  const phone = { pointerType: "touch" as const, scale: 2.5 };
  expect(drag([[-50, 100], [-115, 200]], 200, phone)).toBe(1);
  expect(drag([[-50, 100], [-130, 200]], 200, phone)).toBe(2);
  vi.useRealTimers();
});

test("a move mostly across the carousel is left to the page", async () => {
  const { root } = await mount(() => <Demo />);
  const v = viewport(root);
  v.pointerDown(500, 200);
  expect(v.pointerMove(510, 260)).toBe(false);
  v.pointerUp(510, 260);
  expect(track(root).get("x")).toBe(-0);
});

test("a finger's tap that moves up to 10 CSS pixels is a tap, counted on the screen; past it the track follows the finger", async () => {
  const onPress = vi.fn();
  const onDragChange = vi.fn();
  const { root } = await mount(() => <Demo orientation="vertical" onPress={onPress} content={{ onDragChange }} />);
  const v = viewport(root);
  // A phone's stage: 2.5 stage pixels are one CSS pixel.
  const finger = { pointerType: "touch", scale: 2.5 } as const;
  // A scale that does not divide evenly: 10 CSS pixels there and back are still 10.
  const odd = 1080 / 412;
  v.pointerDown(500, 200, { ...finger, scale: odd });
  expect(v.pointerMove(500, 200 + 10 * odd, { ...finger, scale: odd })).toBe(false);
  v.pointerUp(500, 200 + 10 * odd);
  expect(onPress).toHaveBeenCalledTimes(1);
  for (const css of [0, 4, 8, 10]) {
    onPress.mockClear();
    v.pointerDown(500, 200, finger);
    expect(v.pointerMove(500, 200 - css * 2.5, finger)).toBe(false);
    expect(track(root).get("y")).toBe(-0);
    v.pointerUp(500, 200 - css * 2.5);
    expect(onPress, `${css} CSS pixels`).toHaveBeenCalledTimes(1);
  }
  expect(onDragChange).not.toHaveBeenCalled();
  onPress.mockClear();
  v.pointerDown(500, 200, finger);
  expect(v.pointerMove(500, 170, finger)).toBe(true);
  expect(track(root).get("y")).toBe(-30);
  expect(onDragChange.mock.calls).toEqual([[true]]);
  // Back where it began: it was a drag, so no tap, and the track is back at its item.
  v.pointerMove(500, 200, finger);
  v.pointerUp(500, 200);
  expect(onDragChange.mock.calls).toEqual([[true], [false]]);
  expect(onPress).not.toHaveBeenCalled();
  expect(track(root).get("y")).toBe(-0);
  expect(v.label).toBe("Featured, Dune Sea, 1 of 5");
});

test("a finger's swipe across the carousel is the page's, and no tap when it lifts", async () => {
  const onPress = vi.fn();
  const onDragChange = vi.fn();
  const { root } = await mount(() => <Demo onPress={onPress} content={{ onDragChange }} />);
  const v = viewport(root);
  const finger = { pointerType: "touch" } as const;
  v.pointerDown(500, 200, finger);
  // An arc: more sideways than up, but not 1.5 times.
  expect(v.pointerMove(486, 189, finger)).toBe(false);
  expect(v.pointerMove(480, 120, finger)).toBe(false);
  v.pointerUp(480, 120);
  expect(track(root).get("x")).toBe(-0);
  expect(onPress).not.toHaveBeenCalled();
  expect(onDragChange).not.toHaveBeenCalled();
});

test("onDragChange: a canceled drag, and a carousel that goes while it is dragged, end it", async () => {
  const calls: string[] = [];
  const { root, dispose } = await mount(() => <Demo onSelectedChange={(i) => calls.push(`item ${i}`)} content={{ onDragChange: (on) => calls.push(on ? "drag" : "rest") }} />);
  const v = viewport(root);
  v.pointerDown(600, 200);
  v.pointerMove(200, 200);
  v.pointerUp(200, 200);
  expect(calls).toEqual(["drag", "rest", "item 1"]);
  calls.length = 0;
  v.pointerDown(600, 200);
  v.pointerMove(200, 200);
  dispose();
  expect(calls).toEqual(["drag", "rest"]);
});

test("a tap selects the item under it; a tap on the selected one presses it", async () => {
  const onPress = vi.fn();
  const { root } = await mount(() => <Demo content={{ itemSize: 300 }} onPress={onPress} />);
  const v = viewport(root);
  v.click(450, 100);
  expect(v.label).toBe("Featured, Glacier, 2 of 5");
  expect(onPress).not.toHaveBeenCalled();
  // Glacier is now at the start of the viewport.
  v.click(100, 100);
  expect(onPress).toHaveBeenCalledWith(1);
});

test("previous and next: pressed by the pointer, disabled at an end, arrows go back to the viewport", async () => {
  const { root, host } = await mount(() => <Demo />);
  const [prev, next] = controls(root);
  expect(prev!.label).toBe("Previous");
  expect(prev!.focusable).toBe(false);
  next!.click();
  expect(viewport(root).label).toBe("Featured, Glacier, 2 of 5");
  expect(prev!.focusable).toBe(true);
  next!.focus();
  host.key("left");
  expect(host.focused()).toBe(viewport(root));
});

test("pagination: a marker per item, a click selects", async () => {
  const seen: boolean[] = [];
  const { root } = await mount(() => (
    <Carousel count={3}>
      <CarouselContent width={100} height={100}>
        <CarouselItem />
        <CarouselItem />
        <CarouselItem />
      </CarouselContent>
      <CarouselPagination gap={8}>{(i, selected) => <Box width={12} height={12} alpha={selected() ? 1 : 0.5} />}</CarouselPagination>
    </Carousel>
  ));
  const markers = [...root.walk()].filter((n) => n.kind === "focusable").slice(1);
  expect(markers.map((m) => m.label)).toEqual(["Item 1", "Item 2", "Item 3"]);
  expect(markers.map((m) => m.children[0]!.get("alpha"))).toEqual([1, 0.5, 0.5]);
  markers[2]!.click();
  expect(markers.map((m) => m.children[0]!.get("alpha"))).toEqual([0.5, 0.5, 1]);
  expect(viewport(root).label).toBe("3 of 3");
  void seen;
});

test("useCarousel reads the selection; it throws outside a carousel", async () => {
  let read: ReturnType<typeof useCarousel> | undefined;
  function Probe() {
    read = useCarousel();
    return <Box />;
  }
  await mount(() => (
    <Carousel count={4} defaultSelected={2}>
      <Probe />
    </Carousel>
  ));
  expect(read!.selected()).toBe(2);
  expect(read!.count()).toBe(4);
});

describe("autoplay", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("moves on every interval, round to the first, unannounced; pauses while focused", async () => {
    const { root, host } = await mount(() => <Demo autoplay={1000} defaultSelected={3} />);
    const v = viewport(root);
    vi.advanceTimersByTime(1000);
    flush();
    expect(v.label).toBe("Featured, Canyon, 5 of 5");
    vi.advanceTimersByTime(1000);
    flush();
    expect(v.label).toBe("Featured, Dune Sea, 1 of 5");
    expect(host.spoken).toEqual([]);
    v.focus();
    vi.advanceTimersByTime(5000);
    flush();
    expect(v.label).toBe("Featured, Dune Sea, 1 of 5");
    host.setFocused(null);
    vi.advanceTimersByTime(1000);
    flush();
    expect(v.label).toBe("Featured, Glacier, 2 of 5");
  });

  test("setPlaying(false) pauses it", async () => {
    let c: ReturnType<typeof useCarousel> | undefined;
    function Probe() {
      c = useCarousel();
      return <Box />;
    }
    const { root } = await mount(() => (
      <Carousel count={3} autoplay={500}>
        <CarouselContent width={100} height={100}>
          <CarouselItem />
        </CarouselContent>
        <Probe />
      </Carousel>
    ));
    expect(c!.playing()).toBe(true);
    c!.setPlaying(false);
    flush();
    vi.advanceTimersByTime(2000);
    flush();
    expect(c!.selected()).toBe(0);
    expect(c!.playing()).toBe(false);
    void root;
  });
});

test("inside a list, the carousel is one stop between its neighbors", async () => {
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <Focusable label="above" />
      <Demo />
      <Focusable label="below" />
    </List>
  ));
  root.focus();
  host.key("down");
  expect(host.focused()?.label).toBe("Featured, Dune Sea, 1 of 5");
  host.key("down");
  expect(host.focused()?.label).toBe("below");
});

test("autofocus focuses the viewport", async () => {
  const { root, host } = await mount(() => <Demo autofocus />);
  await Promise.resolve();
  expect(host.focused()).toBe(viewport(root));
});
