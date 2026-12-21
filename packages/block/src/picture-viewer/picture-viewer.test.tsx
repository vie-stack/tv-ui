import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { createTestHost, mount, type TestHost, type TestNode } from "@tv-ui/adapter-test";
import type { HostGestureTarget } from "@tv-ui/base";
import { PictureViewer, type ViewerPicture } from ".";

const pictures: ViewerPicture[] = [
  { src: "a.jpg", width: 1280, height: 720, zoomSrc: "a-big.jpg" },
  { src: "b.jpg", width: 1280, height: 720 },
  { src: "c.jpg", width: 1280, height: 720 },
];

let host: TestHost;
let target: HostGestureTarget | undefined;
beforeEach(() => {
  host = createTestHost();
  target = undefined;
  host.gestureTarget = (_node, t) => {
    target = t;
    return () => (target = undefined);
  };
  // The page's clock is the frames' (the touches are read against it).
  vi.spyOn(performance, "now").mockImplementation(() => host.time);
});
afterEach(() => vi.restoreAllMocks());

/** The drawn box of the picture with `src`: its place and size, its `scale` (about its middle) applied. */
const box = (root: TestNode, src: string) => {
  const image = root.find((n) => n.props.src === src);
  const b = image?.parent;
  if (!b) return undefined;
  const [x, y, w, h] = [b.props.x, b.props.y, b.props.width, b.props.height] as number[];
  const k = (b.props.scale as number | undefined) ?? 1;
  return { x: x! + (w! * (1 - k)) / 2, y: y! + (h! * (1 - k)) / 2, width: w! * k, height: h! * k };
};
/** The laid-out size of the picture with `src` and of its image: what a renderer decodes it at. */
const laidOut = (root: TestNode, src: string) => {
  const image = root.find((n) => n.props.src === src)!;
  return { image, sizes: [image.parent!.props.width, image.parent!.props.height, image.props.width, image.props.height] };
};
const texts = (root: TestNode) => [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);

const down = (id: number, x: number, y: number, pointerType: "touch" | "mouse" = "touch") => {
  const taken = target!.onDown({ id, x, y, pointerType });
  flush();
  return taken;
};
const wheel = (deltaY: number, ctrl: boolean) => {
  const taken = target!.onWheel!({ x: 960, y: 500, deltaX: 0, deltaY, ctrl, alt: false, meta: false, shift: false });
  flush();
  return taken;
};
const move = (id: number, x: number, y: number, pointerType: "touch" | "mouse" = "touch") => {
  target!.onMove!({ id, x, y, pointerType });
  host.advance(16);
};
const up = (id: number, x: number, y: number, pointerType: "touch" | "mouse" = "touch") => {
  target!.onUp!({ id, x, y, pointerType }, false);
  host.advance(400);
};

test("Left and Right turn between the pictures; the counter and the keys' hint follow", async () => {
  const changes: number[] = [];
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} autofocus counter={(n, t) => `Picture ${n} of ${t}`} onIndexChange={(i) => changes.push(i)} />, host);
  expect(texts(root)).toContain("Picture 1 of 3");
  expect(texts(root)).toContain("previous / next  ·  Back close");
  // The picture after is drawn just off the stage's right edge, so it is loaded before a swipe.
  expect(box(root, "b.jpg")!.x).toBeGreaterThanOrEqual(1920);
  expect(box(root, "b.jpg")!.x).toBeLessThan(1920 + 200);
  host.key("right");
  host.advance(400);
  expect(changes).toEqual([1]);
  expect(texts(root)).toContain("Picture 2 of 3");
  host.key("left");
  host.advance(400);
  expect(changes).toEqual([1, 0]);
  // Before the first there is nothing: it stays.
  host.key("left");
  host.advance(400);
  expect(changes).toEqual([1, 0]);
});

test("a swipe follows the finger and turns past a third of the width; a short one springs back; the first is held by a rubber band", async () => {
  const changes: number[] = [];
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} onIndexChange={(i) => changes.push(i)} onClose={() => {}} />, host);
  const start = box(root, "a.jpg")!;
  expect(down(1, 1000, 500)).toBe(true);
  // The hint and the close button are a finger's now.
  expect(texts(root)).toContain("1 / 3 · Swipe for previous / next, pinch to zoom");
  expect(root.find((n) => n.props.label === "Close")).toBeTruthy();
  for (let x = 980; x >= 800; x -= 20) move(1, x, 500);
  host.advance(64);
  // It follows the finger (read a frame behind), with the next one beside it.
  const dragged = box(root, "a.jpg")!;
  expect(start.x - dragged.x).toBeGreaterThan(150);
  // A sample's speed on past the newest at most (core's RESAMPLE_AHEAD).
  expect(start.x - dragged.x).toBeLessThanOrEqual(215);
  up(1, 800, 500);
  expect(changes).toEqual([]);
  expect(box(root, "a.jpg")!.x).toBeCloseTo(start.x, 0);
  // Past a third of the width it turns.
  down(1, 1500, 500);
  for (let x = 1450; x >= 700; x -= 50) move(1, x, 500);
  host.advance(64);
  up(1, 700, 500);
  expect(changes).toEqual([1]);
  // Dragging the first picture's way back: held by a rubber band.
  host.advance(400);
  changes.length = 0;
  down(1, 600, 500);
  for (let x = 650; x <= 1400; x += 50) move(1, x, 500);
  host.advance(400);
  up(1, 1400, 500);
  expect(changes).toEqual([0]);
  down(1, 600, 500);
  for (let x = 650; x <= 1400; x += 50) move(1, x, 500);
  host.advance(64);
  const held = box(root, "a.jpg")!;
  expect(held.x - start.x).toBeGreaterThan(0);
  expect(held.x - start.x).toBeLessThan(400);
  up(1, 1400, 500);
  expect(changes).toEqual([0]);
  expect(box(root, "a.jpg")!.x).toBeCloseTo(start.x, 0);
});

test("a pinch zooms about the fingers, a pan stays inside the picture's edges, and the larger file loads once zoomed", async () => {
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} />, host);
  const start = box(root, "a.jpg")!;
  expect(root.find((n) => n.props.src === "a-big.jpg")).toBeUndefined();
  down(1, 860, 500);
  down(2, 1060, 500);
  for (let d = 1; d <= 10; d++) {
    move(1, 860 - 20 * d, 500);
    move(2, 1060 + 20 * d, 500);
  }
  host.advance(64);
  up(2, 1260, 500);
  up(1, 660, 500);
  const zoomed = box(root, "a.jpg")!;
  // Three times the fingers' distance: three times the size, about their middle (the stage's middle here).
  expect(zoomed.width / start.width).toBeGreaterThan(2.9);
  expect(zoomed.width / start.width).toBeLessThan(3.1);
  expect(Math.abs(zoomed.x + zoomed.width / 2 - (start.x + start.width / 2))).toBeLessThan(40);
  expect(root.find((n) => n.props.src === "a-big.jpg")).toBeTruthy();
  // One finger pans it to its edge; the first picture has none before it, so past that a rubber band
  // holds it, and it comes back to its edge when let go.
  down(1, 900, 500);
  for (let x = 950; x <= 2400; x += 50) move(1, x, 500);
  host.advance(64);
  expect(box(root, "a.jpg")!.x).toBeGreaterThan(0);
  expect(box(root, "a.jpg")!.x).toBeLessThan(200);
  up(1, 2400, 500);
  expect(box(root, "a.jpg")!.x).toBeCloseTo(0, 0);
});

test("a double tap zooms in at the point and a second one back; a double click does the same", async () => {
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} />, host);
  const start = box(root, "a.jpg")!;
  const tap = (x: number, y: number, type: "touch" | "mouse" = "touch") => {
    down(1, x, y, type);
    target!.onUp!({ id: 1, x, y, pointerType: type }, false);
    host.advance(100);
  };
  tap(1400, 500);
  tap(1400, 500);
  host.advance(400);
  const zoomed = box(root, "a.jpg")!;
  expect(zoomed.width / start.width).toBeCloseTo(2.5, 1);
  tap(1400, 500, "mouse");
  tap(1400, 500, "mouse");
  host.advance(400);
  expect(box(root, "a.jpg")!.width).toBeCloseTo(start.width, 0);
  expect(texts(root)).toContain("1 / 3 · Drag for previous / next, double-click to zoom");
});

test("Ctrl and the wheel zoom about the pointer; a turn resets the zoom", async () => {
  const { root, host: h } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} autofocus />, host);
  const start = box(root, "a.jpg")!;
  expect(wheel(-60, true)).toBe(true);
  expect(box(root, "a.jpg")!.width).toBeGreaterThan(start.width);
  // A plain wheel pans the zoomed picture.
  expect(wheel(40, false)).toBe(true);
  h.key("right");
  h.advance(400);
  expect(box(root, "b.jpg")!.width).toBeCloseTo(start.width, 0);
  // At rest the plain wheel is not the viewer's.
  expect(wheel(40, false)).toBe(false);
});

test("with wheelZoom a plain wheel zooms about the pointer, eased, within 1 and the most, and never turns", async () => {
  const changes: number[] = [];
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} defaultInput="mouse" wheelZoom maxZoom={3} onIndexChange={(i) => changes.push(i)} />, host);
  const start = box(root, "a.jpg")!;
  // The picture's point under the pointer (1100, 450), as a share of its box: near enough the middle that
  // no edge comes inside the stage, which would hold the picture back.
  const share = { x: (1100 - start.x) / start.width, y: (450 - start.y) / start.height };
  const spin = (deltaY: number, x = 1100, y = 450) => {
    const taken = target!.onWheel!({ x, y, deltaX: 0, deltaY, ctrl: false, alt: false, meta: false, shift: false });
    flush();
    return taken;
  };
  expect(spin(-100)).toBe(true);
  expect(spin(-100)).toBe(true);
  host.advance(400);
  const zoomed = box(root, "a.jpg")!;
  expect(zoomed.width / start.width).toBeCloseTo(Math.exp(0.5), 2);
  // What was under the pointer is still under it.
  expect(zoomed.x + share.x * zoomed.width).toBeCloseTo(1100, 0);
  expect(zoomed.y + share.y * zoomed.height).toBeCloseTo(450, 0);
  // Held to the most.
  for (let i = 0; i < 20; i++) spin(-100);
  host.advance(400);
  expect(box(root, "a.jpg")!.width / start.width).toBeCloseTo(3, 3);
  // Back down to the whole picture, at its rest, and no further.
  for (let i = 0; i < 30; i++) spin(100, 10, 10);
  host.advance(400);
  expect(box(root, "a.jpg")).toEqual(start);
  // A sideways wheel and one at rest turn nothing, and stay the viewer's.
  expect(target!.onWheel!({ x: 960, y: 500, deltaX: 300, deltaY: 0, ctrl: false, alt: false, meta: false, shift: false })).toBe(true);
  expect(spin(200)).toBe(true);
  host.advance(400);
  expect(changes).toEqual([]);
  // Ctrl and the wheel still zoom.
  expect(wheel(-60, true)).toBe(true);
  expect(box(root, "a.jpg")!.width).toBeGreaterThan(start.width);
});

test("with wheelZoom the wheel waits while a turn is under way", async () => {
  const changes: number[] = [];
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} autofocus wheelZoom onIndexChange={(i) => changes.push(i)} />, host);
  const start = box(root, "b.jpg")!;
  host.key("right");
  host.advance(100);
  expect(wheel(-200, false)).toBe(true);
  host.advance(400);
  expect(changes).toEqual([1]);
  expect(box(root, "b.jpg")!.width).toBeCloseTo(start.width, 0);
});

test("a zoom is a scale: the picture keeps its node and its laid-out size in every frame, so the renderer keeps drawing it", async () => {
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={1920} height={1080} />, host);
  const first = laidOut(root, "a.jpg");
  const same = () => {
    const now = laidOut(root, "a.jpg");
    expect(now.image).toBe(first.image);
    expect(now.sizes).toEqual(first.sizes);
  };
  // A pinch, frame by frame.
  down(1, 860, 500);
  down(2, 1060, 500);
  for (let d = 1; d <= 10; d++) {
    move(1, 860 - 20 * d, 500);
    move(2, 1060 + 20 * d, 500);
    host.advance(16);
    same();
  }
  up(2, 1260, 500);
  up(1, 660, 500);
  expect(box(root, "a.jpg")!.width / (first.sizes[0] as number)).toBeGreaterThan(2.9);
  // The larger file comes over the shown one, at the same laid-out size, which stays under it.
  const big = laidOut(root, "a-big.jpg");
  expect(big.sizes).toEqual(first.sizes);
  same();
  // A double tap back, and in again, frame by frame.
  const tap = (x: number, y: number) => {
    down(1, x, y);
    target!.onUp!({ id: 1, x, y, pointerType: "touch" }, false);
    host.advance(100);
  };
  for (const _ of [0, 1]) {
    tap(960, 540);
    tap(960, 540);
    for (let t = 0; t < 400; t += 16) {
      host.advance(16);
      same();
      expect(laidOut(root, "a-big.jpg").image).toBe(big.image);
    }
  }
});

test("a hint longer than the stage is wide (a phone held upright) wraps to lines inside the insets, and the picture makes room for them", async () => {
  // A narrow stage, a 40-pixel inset, a long hint in another language.
  const touch = "Vuốt để xem ảnh trước / sau, chụm hai ngón để phóng to";
  const width = 600;
  const inset = 40;
  const { root } = await mount(() => <PictureViewer pictures={pictures} width={width} height={1800} inset={inset} defaultInput="touch" counter={(n, t) => `Ảnh ${n} / ${t}`} hints={{ touch }} />, host);
  const lines = [...root.walk()].filter((n) => n.kind === "text").map((n) => ({ node: n, text: n.text ?? "" }));
  expect(lines.length).toBeGreaterThan(1);
  // Every word, in order, on lines that each fit between the insets.
  expect(lines.map((l) => l.text).join(" ")).toBe(`Ảnh 1 / 3 · ${touch}`);
  const column = lines[0]!.node.parent!;
  expect(column.props.x).toBe(inset);
  expect(column.props.width).toBe(width - 2 * inset);
  for (const l of lines) expect(host.measureText(l.text, { fontFamily: l.node.props.fontFamily as string, fontSize: l.node.props.fontSize as number })).toBeLessThanOrEqual(width - 2 * inset);
  // The lines sit on the inset at the bottom, and the picture ends above them.
  const lineHeight = lines[0]!.node.props.lineHeight as number;
  expect(column.props.y).toBe(1800 - inset - lines.length * lineHeight);
  const b = box(root, "a.jpg")!;
  expect(b.y + b.height).toBeLessThanOrEqual(column.props.y as number);
});
