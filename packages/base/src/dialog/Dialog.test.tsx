import { describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Button, List, Text, useOverlay } from "../index";
import { Dialog } from "./index";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

function CloseButton() {
  const overlay = useOverlay();
  return <Button label="Close" width={100} height={50} onPress={() => overlay.close()} />;
}

describe("Dialog", () => {
  test("a trigger opens it; focus moves in, Back closes it and focus comes back", async () => {
    const onOpenChange = vi.fn();
    const { root, host } = await mount(() => (
      <List>
        <Dialog
          title="Sign out"
          description="You can sign in again at any time."
          width={600}
          onOpenChange={onOpenChange}
          trigger={(d) => <Button label="Open" width={100} height={50} onPress={d.open} />}
        >
          <Text>Body</Text>
          <List>
            <Button label="Cancel" width={100} height={50} />
            <CloseButton />
          </List>
        </Dialog>
        <Button label="Next" width={100} height={50} />
      </List>
    ));
    root.focus();
    expect(host.focused()?.label).toBe("Open");
    host.key("enter");
    await settle();
    expect(host.overlays).toHaveLength(2);
    expect(host.focused()?.label).toBe("Cancel");
    expect(host.spoken).toContain("Sign out, You can sign in again at any time.");
    // The panel is centered; the scrim covers the stage.
    const [scrim, panel] = host.overlays;
    expect([scrim!.props.width, scrim!.props.height]).toEqual([1920, 1080]);
    expect(panel!.props.x).toBe(660);
    // The arrows stay inside.
    host.key("right");
    expect(host.focused()?.label).toBe("Close");
    host.key("right");
    host.key("down");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    host.keyDown("Back");
    await settle();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, "back");
    expect(host.overlays).toHaveLength(0);
    expect(host.focused()?.label).toBe("Open");
  });

  test("controlled: a close button inside, a press outside, and onBeforeClose", async () => {
    const [open, setOpen] = createSignal(true);
    const reasons: string[] = [];
    const [locked, setLocked] = createSignal(false);
    const { host } = await mount(() => (
      <Box width={1920} height={1080}>
        <Dialog
          open={open()}
          onOpenChange={(o, r) => (setOpen(o), r && reasons.push(r))}
          onBeforeClose={() => !locked()}
          width={600}
          height={300}
        >
          <CloseButton />
        </Dialog>
      </Box>
    ));
    await settle();
    expect(host.focused()?.label).toBe("Close");
    setLocked(true);
    flush();
    host.pressOutside();
    host.keyDown("Escape");
    expect(open()).toBe(true);
    setLocked(false);
    flush();
    host.pressOutside();
    expect(reasons).toEqual(["outside"]);
    setOpen(true);
    flush();
    await settle();
    host.key("enter");
    expect(reasons).toEqual(["outside", "close"]);
  });

  test("Backspace left over inside it closes it, as Back and Escape do (the app's frame goes back on it too)", async () => {
    const onOpenChange = vi.fn();
    const { host } = await mount(() => (
      <Dialog defaultOpen width={600} onOpenChange={onOpenChange}>
        <Button label="Inside" width={100} height={50} autofocus />
      </Dialog>
    ));
    await settle();
    expect(host.focused()?.label).toBe("Inside");
    expect(host.keyDown("Backspace")).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false, "back");
  });

  test("closeOnBack and closeOnPressOutside off; no scrim", async () => {
    const onOpenChange = vi.fn();
    const { host } = await mount(() => (
      <Dialog defaultOpen closeOnBack={false} closeOnPressOutside={false} scrim={false} width={600} onOpenChange={onOpenChange}>
        <CloseButton />
      </Dialog>
    ));
    await settle();
    host.keyDown("Back");
    host.pressOutside();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(host.overlays[0]!.children[0]!.get("color")).toBe("#00000000");
  });

  test("with a motion it stays mounted for the exit, and shows a tick after it mounts", async () => {
    vi.useFakeTimers();
    try {
      const [open, setOpen] = createSignal(false);
      const { host } = await mount(() => (
        <Box>
          <Dialog open={open()} motion={{ duration: 200 }} entrance="scale" width={600}>
            <CloseButton />
          </Dialog>
        </Box>
      ));
      setOpen(true);
      flush();
      const panel = () => host.overlays[1]!.children[0]!;
      expect(panel().get("alpha")).toBe(0);
      expect(panel().get("scale")).toBe(0.96);
      vi.advanceTimersByTime(20);
      flush();
      expect(panel().get("alpha")).toBe(1);
      setOpen(false);
      flush();
      expect(panel().get("alpha")).toBe(0);
      vi.advanceTimersByTime(250);
      flush();
      expect(host.overlays).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
