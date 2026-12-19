import { describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Button } from "../index";
import { Sheet } from "./index";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

describe("Sheet", () => {
  test("fills its edge: right by default, left, top and bottom", async () => {
    const [side, setSide] = createSignal<"left" | "right" | "top" | "bottom">("right");
    const { host } = await mount(() => (
      <Box>
        <Sheet defaultOpen side={side()} size={500}>
          <Button label="Item" width={100} height={50} />
        </Sheet>
      </Box>
    ));
    await settle();
    const panel = () => host.overlays[1]!;
    expect([panel().props.x, panel().props.y, panel().props.width, panel().props.height]).toEqual([1420, 0, 500, 1080]);
    expect(host.focused()?.label).toBe("Item");
    setSide("bottom");
    flush();
    expect([panel().props.x, panel().props.y, panel().props.width, panel().props.height]).toEqual([0, 580, 1920, 500]);
    setSide("left");
    flush();
    expect(panel().props.x).toBe(0);
  });

  test("slides in from its edge with a motion; Back closes it", async () => {
    vi.useFakeTimers();
    try {
      const onOpenChange = vi.fn();
      const { host } = await mount(() => (
        <Sheet defaultOpen side="left" size={400} motion={{ duration: 200 }} onOpenChange={onOpenChange}>
          <Button label="Item" width={100} height={50} />
        </Sheet>
      ));
      // Opened from the start: already in place.
      const scope = host.overlays[1]!.children[0]!;
      expect(scope.get("x")).toBe(0);
      await vi.advanceTimersByTimeAsync(1);
      host.keyDown("Escape");
      expect(onOpenChange).toHaveBeenCalledWith(false, "back");
      expect(scope.get("x")).toBe(-400);
    } finally {
      vi.useRealTimers();
    }
  });

  test("leaves on its exitMotion once it is in, its scrim on scrimMotion, and unmounts after the longer of them", async () => {
    vi.useFakeTimers();
    try {
      const [open, setOpen] = createSignal(false);
      const enter = { duration: 300, easing: [0.05, 0.7, 0.1, 1] as const };
      const exit = { duration: 200, easing: [0.3, 0, 0.8, 0.15] as const };
      const scrim = { duration: 250, easing: "ease-in-out" as const };
      const { host } = await mount(() => (
        <Box>
          <Sheet open={open()} onOpenChange={setOpen} side="left" size={400} motion={enter} exitMotion={exit} scrimMotion={scrim}>
            <Button label="Item" width={100} height={50} />
          </Sheet>
        </Box>
      ));
      setOpen(true);
      await vi.advanceTimersByTimeAsync(20);
      flush();
      const scope = () => host.overlays[1]!.children[0]!;
      const fill = () => host.overlays[0]!.children[0]!;
      // Coming in: on its enter, the scrim on its own.
      expect(scope().get("x")).toBe(0);
      expect(scope().props.transition?.x).toEqual(enter);
      expect(fill().props.transition?.alpha).toEqual(scrim);
      // In: the exit is set before it leaves.
      await vi.advanceTimersByTimeAsync(300);
      flush();
      expect(scope().props.transition?.x).toEqual(exit);
      setOpen(false);
      flush();
      expect(scope().get("x")).toBe(-400);
      expect(scope().props.transition?.x).toEqual(exit);
      expect(fill().get("alpha")).toBe(0);
      await vi.advanceTimersByTimeAsync(220);
      expect(host.overlays).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(40);
      expect(host.overlays).toHaveLength(0);
      // Opened again, it comes in on its enter.
      setOpen(true);
      flush();
      await vi.advanceTimersByTimeAsync(20);
      flush();
      expect(scope().props.transition?.x).toEqual(enter);
    } finally {
      vi.useRealTimers();
    }
  });
});
