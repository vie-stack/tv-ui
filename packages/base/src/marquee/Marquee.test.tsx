import { expect, test } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Focusable } from "../host";
import { Marquee, createMarqueeTrigger } from "./Marquee";

// The test adapter measures half the font size per character: at 20, 10 pixels a character.
const TITLE = "The Hunger Games: Sunrise on the Reaping"; // 40 characters: 400 wide

test("text that fits never moves and runs no clock", async () => {
  const { root, host } = await mount(() => (
    <Marquee fontSize={20} lineHeight={30} width={400}>
      Short title
    </Marquee>
  ));
  host.advance(5000);
  expect(host.frameListeners).toBe(0);
  expect(root.get("clip")).toBeFalsy();
  expect(root.children).toHaveLength(1);
  expect(root.children[0]!.props.maxLines).toBe(1);
});

test("too wide: cut with an ellipsis for the delay, then moves at the speed inside a clipping box, a copy behind it", async () => {
  const { root, host } = await mount(() => (
    <Marquee fontSize={20} lineHeight={30} width={200} speed={100} delay={500} pause={1000}>
      {TITLE}
    </Marquee>
  ));
  expect(root.get("width")).toBe(200);
  expect(root.get("height")).toBe(30);
  host.advance(400);
  expect(root.children).toHaveLength(1);
  expect(root.children[0]!.props.width).toBe(200);
  expect(root.children[0]!.props.maxLines).toBe(1);
  host.advance(600);
  expect(root.get("clip")).toBe(true);
  // One box moves; the line and its copy stay where they are in it, so no text is touched per frame.
  const [line] = root.children;
  const [text, copy] = line!.children;
  expect(line!.props.smooth).toBe(true);
  expect(text!.props.maxLines).toBeUndefined();
  // About 500 ms of movement at 100 px/s, to a fraction of a pixel.
  expect(-line!.props.x!).toBeGreaterThan(40);
  expect(-line!.props.x!).toBeLessThan(60);
  // The copy follows the text by its width and the gap.
  expect(text!.props.x).toBeUndefined();
  expect(copy!.props.x).toBe(400 + 64);
  // As wide as both: a box out of the clip may be skipped with all it holds.
  expect(line!.props.width).toBe(400 + 64 + 400);
});

test("reset: rests at the end of the line, then starts over", async () => {
  const { root, host } = await mount(() => (
    <Marquee fontSize={20} width={200} speed={100} delay={500} pause={1000} loop="reset">
      {TITLE}
    </Marquee>
  ));
  host.advance(500 + 2000 + 500);
  expect(root.children).toHaveLength(1);
  expect(root.children[0]!.props.x).toBe(-200);
  host.advance(1000);
  expect(root.children[0]!.props.x).toBe(-0);
});

test("active false puts it back at its start with an ellipsis and stops the clock; reduced motion never moves", async () => {
  const [active, setActive] = createSignal(true);
  const { root, host } = await mount(() => (
    <Marquee fontSize={20} width={200} delay={100} active={active()}>
      {TITLE}
    </Marquee>
  ));
  host.advance(1000);
  expect(root.children[0]!.children).toHaveLength(2);
  setActive(false);
  flush();
  expect(root.children[0]!.children).toHaveLength(0);
  expect(root.children[0]!.props.maxLines).toBe(1);
  expect(host.frameListeners).toBe(0);
  setActive(true);
  host.setReducedMotion(true);
  flush();
  host.advance(1000);
  expect(root.children).toHaveLength(1);
  expect(host.frameListeners).toBe(0);
});

test("the trigger is on while focused or hovered, and chains the focusable's own handlers", async () => {
  const seen: string[] = [];
  let trigger!: ReturnType<typeof createMarqueeTrigger>;
  const { root } = await mount(() => {
    trigger = createMarqueeTrigger({ onFocusChange: (on) => seen.push(`focus ${on}`), onHover: (e) => seen.push(`hover ${!!e}`) });
    return <Focusable label="Card" width={200} height={100} {...trigger.focusable} />;
  });
  expect(trigger.active()).toBe(false);
  root.focus();
  expect(trigger.active()).toBe(true);
  root.hover({ x: 1, y: 1 });
  expect(trigger.active()).toBe(true);
  root.hover(null);
  expect(seen).toContain("focus true");
  expect(seen).toContain("hover true");
  expect(seen).toContain("hover false");
});

test("a marquee that is not active measures no text, also when its text changes", async () => {
  const [title, setTitle] = createSignal(TITLE);
  const [active, setActive] = createSignal(false);
  const { root, host } = await mount(() => (
    <Marquee fontSize={20} width={200} delay={100} active={active()}>
      {title()}
    </Marquee>
  ));
  const measured: string[] = [];
  const measureText = host.measureText!.bind(host);
  host.measureText = (text, font) => (measured.push(text), measureText(text, font));
  setTitle(`${TITLE} again`);
  flush();
  expect(measured).toEqual([]);
  setActive(true);
  flush();
  host.advance(1000);
  expect(measured).toContain(`${TITLE} again`);
  expect(root.children[0]!.children).toHaveLength(2);
});

test("a weight draws the line at rest, the moving line and its copy", async () => {
  const { root, host } = await mount(() => (
    <Marquee fontSize={20} fontWeight={600} width={200} delay={500}>
      {TITLE}
    </Marquee>
  ));
  expect(root.children[0]!.props.fontWeight).toBe(600);
  host.advance(1000);
  expect(root.children[0]!.children.map((t) => t.props.fontWeight)).toEqual([600, 600]);
});
