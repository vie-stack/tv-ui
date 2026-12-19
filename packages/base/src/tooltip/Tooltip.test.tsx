import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Button, Dialog, List } from "../index";
import { Tooltip } from "./index";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const advance = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms);
  flush();
};

test("shows after focus rests on the trigger, above it; goes when focus leaves", async () => {
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <List x={800} y={500}>
        <Tooltip content="Search" width={200} height={40}>
          <Button label="Search button" width={80} height={80} />
        </Tooltip>
        <Tooltip content="Settings" width={200} height={40}>
          <Button label="Settings button" width={80} height={80} />
        </Tooltip>
        <Button label="Plain" width={80} height={80} />
      </List>
    </Box>
  ));
  root.focus();
  await advance(400);
  expect(host.overlays).toHaveLength(0);
  await advance(200);
  expect(host.overlays).toHaveLength(1);
  const tip = host.overlays[0]!;
  expect(tip.props.inert).toBe(true);
  expect([tip.props.x, tip.props.y]).toEqual([800 + 40 - 100, 500 - 12 - 40]);
  expect(host.spoken).toContain("Search");
  // The next trigger's shows at once, while the first one's has just closed.
  host.key("right");
  await advance(200);
  expect(host.overlays).toHaveLength(1);
  expect(host.spoken.at(-1)).toBe("Settings");
  host.key("right");
  await advance(200);
  expect(host.overlays).toHaveLength(0);
});

test("Back hides it and is consumed; a disabled tooltip never shows", async () => {
  const { root, host } = await mount(() => (
    <List>
      <Tooltip content="Help" width={200} height={40}>
        <Button label="Help" width={80} height={80} />
      </Tooltip>
      <Tooltip content="Off" disabled width={200} height={40}>
        <Button label="Off" width={80} height={80} />
      </Tooltip>
    </List>
  ));
  root.focus();
  await advance(600);
  expect(host.overlays).toHaveLength(1);
  expect(host.keyDown("Back")).toBe(true);
  expect(host.overlays).toHaveLength(0);
  expect(host.keyDown("Back")).toBe(false);
  host.key("right");
  await advance(1000);
  expect(host.overlays).toHaveLength(0);
});

test("hover: shows when the pointer hovers the trigger and hides when it leaves, keeping focus trigger working", async () => {
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Tooltip hover content="Timeline zoom" width={200} height={40} delay={100} closeDelay={50}>
        <Button label="Zoom" x={300} y={200} width={80} height={40} />
      </Tooltip>
    </Box>
  ));
  const btn = root.find((n) => n.label === "Zoom")!;
  // Hover without focus opens the tooltip after delay.
  btn.hover({ x: 10, y: 10 });
  await advance(100);
  expect(host.overlays).toHaveLength(1);
  expect(host.focused()).toBeNull();
  // Leaving hover hides it after closeDelay.
  btn.hover(null);
  await advance(60);
  expect(host.overlays).toHaveLength(0);
  // Focus trigger still works too.
  btn.focus();
  await advance(100);
  expect(host.overlays).toHaveLength(1);
});

test("hover + focus overlap does not re-announce or restart delay timer", async () => {
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Tooltip hover content="Inspect" width={200} height={40} delay={200} closeDelay={50} skipDelay={0}>
        <Button label="Inspect" x={300} y={200} width={80} height={40} />
      </Tooltip>
    </Box>
  ));
  const btn = root.find((n) => n.label === "Inspect")!;
  // Start hover, wait 150ms (50ms left), then focus: timer must NOT restart to 200ms.
  btn.hover({ x: 10, y: 10 });
  await advance(150);
  expect(host.overlays).toHaveLength(0);
  btn.focus();
  await advance(60);
  expect(host.overlays).toHaveLength(1);
  const spokenCount = host.spoken.filter((s) => s === "Inspect").length;
  expect(spokenCount).toBe(1);

  // Moving hover off and back on while focused must NOT re-announce.
  btn.hover(null);
  btn.hover({ x: 10, y: 10 });
  await advance(300);
  expect(host.spoken.filter((s) => s === "Inspect")).toHaveLength(1);
});

test("pressing a Tooltip trigger to open a Dialog hides the Tooltip immediately with no closeDelay or motion linger", async () => {
  const [dialogOpen, setDialogOpen] = createSignal(false);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Tooltip hover content="Shortcuts" width={200} height={40} delay={100} closeDelay={150} motion={{ duration: 150 }}>
        <Button label="Help" x={1600} y={20} width={40} height={40} onPress={() => setDialogOpen(true)} />
      </Tooltip>
      <Dialog open={dialogOpen()} onOpenChange={setDialogOpen} width={500} height={300}>
        <Button label="Close dialog" width={100} height={40} />
      </Dialog>
    </Box>
  ));
  const btn = root.find((n) => n.label === "Help")!;
  // Hover opens the tooltip.
  btn.hover({ x: 10, y: 10 });
  await advance(150);
  expect(host.overlays).toHaveLength(1);
  expect(host.overlays[0]!.props.layer).toBe(10);
  // Click the button to open the Dialog: tooltip must unmount immediately (no closeDelay or fade linger).
  btn.click();
  flush();
  // Only the Dialog's scrim and panel remain (no tooltip on layer 10).
  expect(host.overlays.some((o) => o.props.layer === 10)).toBe(false);
  expect(host.overlays).toHaveLength(2);
});

test("opening a Dialog externally (e.g. keyboard shortcut while hovering) hides an open Tooltip and cancels pending show", async () => {
  const [dialogOpen, setDialogOpen] = createSignal(false);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Tooltip hover content="Shortcuts" width={200} height={40} delay={200} closeDelay={150} motion={{ duration: 150 }}>
        <Button label="Help" x={1600} y={20} width={40} height={40} />
      </Tooltip>
      <Dialog open={dialogOpen()} onOpenChange={setDialogOpen} width={500} height={300}>
        <Button label="Inside" width={100} height={40} />
      </Dialog>
    </Box>
  ));
  const btn = root.find((n) => n.label === "Help")!;
  // Start hovering (show timer pending), then open Dialog via shortcut before delay completes.
  btn.hover({ x: 10, y: 10 });
  await advance(100);
  expect(host.overlays).toHaveLength(0);
  setDialogOpen(true);
  flush();
  await advance(300);
  // Pending show was cancelled: no tooltip appears over/behind the Dialog.
  expect(host.overlays.some((o) => o.props.layer === 10)).toBe(false);
  expect(host.overlays).toHaveLength(2);
  // Close Dialog, hover until Tooltip opens, then open Dialog again: Tooltip hides immediately.
  setDialogOpen(false);
  flush();
  btn.hover({ x: 10, y: 10 });
  await advance(250);
  expect(host.overlays.some((o) => o.props.layer === 10)).toBe(true);
  setDialogOpen(true);
  flush();
  expect(host.overlays.some((o) => o.props.layer === 10)).toBe(false);
});

test("pressing Enter on a focused trigger with onPress hides the Tooltip immediately; touch tap on a plain trigger still peeks", async () => {
  const onPress = vi.fn();
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Tooltip content="Toggle" width={200} height={40} delay={100} closeDelay={150} motion={{ duration: 150 }}>
        <Button label="Action" x={100} y={100} width={80} height={40} onPress={onPress} />
      </Tooltip>
      <Tooltip content="Info" width={200} height={40} delay={100} closeDelay={150}>
        <Button label="Peek" x={300} y={100} width={80} height={40} />
      </Tooltip>
    </Box>
  ));
  const action = root.find((n) => n.label === "Action")!;
  action.focus();
  await advance(150);
  expect(host.overlays).toHaveLength(1);
  host.key("enter");
  flush();
  expect(onPress).toHaveBeenCalledOnce();
  expect(host.overlays).toHaveLength(0);
  // Touch tap on a plain focusable trigger without onPress still shows its tooltip after delay.
  const peek = root.find((n) => n.label === "Peek")!;
  peek.click(10, 10, { pointerType: "touch" });
  await advance(150);
  expect(host.overlays).toHaveLength(1);
});

test("clicking a toggle button that keeps focus hides the Tooltip and keeps it suppressed until a fresh hover-in or focus-in", async () => {
  const [shown, setShown] = createSignal(false);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Tooltip hover content={shown() ? "Hide files" : "Show files"} width={200} height={40} delay={100} closeDelay={150} motion={{ duration: 150 }}>
        <Button label="Toggle files" x={100} y={20} width={40} height={40} onPress={() => setShown((v) => !v)} />
      </Tooltip>
      <Button label="Other" x={200} y={20} width={40} height={40} />
    </Box>
  ));
  const toggle = root.find((n) => n.label === "Toggle files")!;
  const other = root.find((n) => n.label === "Other")!;
  // Hover opens the tooltip.
  toggle.hover({ x: 10, y: 10 });
  await advance(150);
  expect(host.overlays).toHaveLength(1);
  // Click toggles state and keeps focus on the button; Tooltip hides immediately.
  toggle.click();
  flush();
  expect(shown()).toBe(true);
  expect(host.focused()).toBe(toggle);
  expect(host.overlays).toHaveLength(0);
  // Waiting past delay while still focused and hovered does NOT reopen it.
  await advance(600);
  expect(host.overlays).toHaveLength(0);
  // Moving mouse off while still focused also does NOT reopen it.
  toggle.hover(null);
  await advance(600);
  expect(host.overlays).toHaveLength(0);
  // A fresh hover-in re-enables it after the full delay (no skipDelay carry-over from dismiss).
  toggle.hover({ x: 10, y: 10 });
  await advance(50);
  expect(host.overlays).toHaveLength(0);
  await advance(100);
  expect(host.overlays).toHaveLength(1);
  // Click again to hide, move focus away, then focus back: fresh focus-in shows it again after delay.
  toggle.click();
  flush();
  expect(host.overlays).toHaveLength(0);
  toggle.hover(null);
  other.focus();
  await advance(50);
  toggle.focus();
  await advance(150);
  expect(host.overlays).toHaveLength(1);
});
