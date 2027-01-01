import { afterEach, describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, testMeasureText, type TestNode } from "@tv-ui/adapter-test";
import { Box, List, Text } from "@tv-ui/base";
import { Button } from "../button";
import { ThemeProvider, darkTheme, desktopDarkTheme, focusRing, lightTheme } from "../theme";
import { Dialog } from "../dialog";
import { dragToClose } from "../dialog/drag";
import { AlertDialog } from "../alert-dialog";
import { Sheet } from "../sheet";
import { Popover } from "../popover";
import { Tooltip } from "../tooltip";
import { Toaster, createToaster, toastColor } from "../notification";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};
const panelOf = (host: { overlays: TestNode[] }, i = 1) => host.overlays[i]!.children[0]!;

afterEach(() => vi.useRealTimers());

describe("styled Dialog", () => {
  test("the theme's surface, a scrim, a title and a close button; focus starts in the footer; Up and Down move between header and footer", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={lightTheme}>
        <Dialog
          defaultOpen
          animated={false}
          title="Rename"
          description="Give this profile a new name."
          footer={
            <>
              <Button variant="secondary">Cancel</Button>
              <Button>Save</Button>
            </>
          }
        >
          <Text>Body</Text>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const [scrim, layer] = host.overlays;
    expect(scrim!.children[0]!.get("color")).toBe("#000000cc");
    const panel = layer!.children[0]!;
    expect(panel.get("color")).toBe(lightTheme.colors.surface);
    expect(panel.get("radius")).toBe(lightTheme.radius.lg);
    expect(layer!.props.width).toBe(880);
    // Focus starts in the body, else the footer: the × comes last.
    expect(host.focused()?.label).toBe("Cancel");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    host.key("down");
    expect(host.focused()?.label).toBe("Cancel");
    host.key("right");
    expect(host.focused()?.label).toBe("Save");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    // The × is a vector icon, centered both ways in its button, never a glyph of the font.
    const close = host.focused()!;
    expect(close.find((n) => n.kind === "text")).toBeUndefined();
    expect(host.images.some((image) => close.find((n) => n === image))).toBe(true);
    host.key("enter");
    await settle();
    expect(host.overlays).toHaveLength(0);
  });

  test("focus starts on the body's first focusable; Up and Down go body, footer, header", async () => {
    const { host } = await mount(() => (
      <Dialog defaultOpen animated={false} title="Rename" footer={<Button>Save</Button>}>
        <Button variant="secondary">Field</Button>
      </Dialog>
    ));
    await settle();
    expect(host.focused()?.label).toBe("Field");
    host.key("down");
    expect(host.focused()?.label).toBe("Save");
    host.key("up");
    expect(host.focused()?.label).toBe("Field");
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
  });

  test("a scrolling body: Up and Down scroll it, then hand on to the buttons", async () => {
    const { host } = await mount(() => (
      <Dialog defaultOpen animated={false} closeButton={false} title="Terms" bodyHeight={200} footer={<Button>Accept</Button>}>
        <Box height={500} width={10} />
      </Dialog>
    ));
    await settle();
    // A layout pass: 500 tall content in a 200 tall body, which is then one focus stop that takes the first focus.
    let text: TestNode | undefined;
    const look = (node: TestNode) => (node.props.height === 500 ? (text = node) : node.children.forEach(look));
    host.overlays.forEach(look);
    const content = text!.parent!;
    content.layout({ height: 500 });
    await settle();
    expect(host.focused()?.label).toBe("Terms");
    // The body's List, which it moves (the adapter has no scroll).
    let list = content;
    while (list.kind !== "list") list = list.parent!;
    host.key("down");
    expect(list.props.y).toBe(-80);
    for (let i = 0; i < 5; i++) host.key("down");
    expect(list.props.y).toBeLessThanOrEqual(-300);
    host.key("down");
    expect(host.focused()?.label).toBe("Accept");
  });

  test("titleAlign=\"center\" balances CloseButton with a matching left spacer and centers title and description across the full header", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={darkTheme}>
        <Dialog defaultOpen animated={false} width={880} title="Settings" description="Short subtitle" titleAlign="center">
          <Button>OK</Button>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const panelScope = host.overlays[1]!.children[0]!.children[0]!;
    const header = panelScope.children[0]!;
    const innerWidth = 880 - 2 * darkTheme.spacing.lg;
    const closeButtonSize = darkTheme.typography.md.lineHeight + darkTheme.spacing.xs;
    const gap = darkTheme.spacing.sm;
    const closeSize = closeButtonSize + gap;
    expect(header.props.width).toBe(innerWidth);
    // The header is the title's row, [left spacer, title, CloseButton], and the description under it.
    expect(header.children).toHaveLength(2);
    const [row, descNode] = header.children;
    expect(row!.children).toHaveLength(3);
    const [spacer, column, close] = row!.children;
    expect(spacer!.kind).toBe("box");
    expect(spacer!.props.width).toBe(closeButtonSize);
    expect(column!.props.width).toBe(innerWidth - 2 * closeSize);
    expect(close!.label).toBe("Close");
    expect(close!.props.width).toBe(closeButtonSize);
    // Column horizontal center matches the header's horizontal center.
    const columnStart = spacer!.props.width + gap;
    expect(columnStart + column!.props.width / 2).toBe(innerWidth / 2);
    // Title and description are a centered column of lines, each line its own width, so every line is centered.
    const [titleNode] = column!.children;
    expect(titleNode!.props.align).toBe("center");
    expect(titleNode!.props.width).toBe(column!.props.width);
    expect([descNode!.props.align, descNode!.props.width]).toEqual(["center", innerWidth]);
    expect(titleNode!.children.map((l) => l.text)).toEqual(["Settings"]);
    expect(titleNode!.children[0]!.props.width).toBeUndefined();
    expect(descNode!.children.map((l) => l.text)).toEqual(["Short subtitle"]);
    expect(descNode!.children[0]!.props.width).toBeUndefined();
  });

  test("titleAlign=\"center\" without closeButton uses the full header width without a left spacer", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={darkTheme}>
        <Dialog defaultOpen animated={false} width={880} closeButton={false} title="Settings" description="Short subtitle" titleAlign="center">
          <Button>OK</Button>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const panelScope = host.overlays[1]!.children[0]!.children[0]!;
    const header = panelScope.children[0]!;
    const innerWidth = 880 - 2 * darkTheme.spacing.lg;
    const [row, description] = header.children;
    expect(row!.children).toHaveLength(1);
    for (const part of [row!.children[0]!.children[0]!, description!]) {
      expect([part.props.align, part.props.width]).toEqual(["center", innerWidth]);
      expect(part.children[0]!.props.width).toBeUndefined();
    }
  });

  test("titleAlign=\"center\" wraps long title/description at textWidth and adds no left spacer when icon is present", async () => {
    const longText = "A very long heading or description that exceeds the available column width and must wrap cleanly across lines.";
    const { host } = await mount(() => (
      <ThemeProvider theme={darkTheme}>
        <Dialog defaultOpen animated={false} width={640} icon={<Box width={40} height={40} />} title={longText} description={longText} titleAlign="center">
          <Button>OK</Button>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const panelScope = host.overlays[1]!.children[0]!.children[0]!;
    const header = panelScope.children[0]!;
    // The title's row: [icon wrapper, title, CloseButton] — no extra left spacer.
    const [row, description] = header.children;
    expect(row!.children).toHaveLength(3);
    const [, column, close] = row!.children;
    expect(description!.props.width).toBe(640 - 2 * darkTheme.spacing.lg);
    expect(close!.label).toBe("Close");
    // Wrapped a line at a time: every line fits the column and is centered on its own.
    for (const part of [column!.children[0]!, description!]) {
      expect(part.props.align).toBe("center");
      expect(part.children.length).toBeGreaterThan(1);
      expect(part.children.map((l) => l.text).join(" ")).toBe(longText);
      for (const l of part.children) expect(testMeasureText(l.text, { fontSize: l.props.fontSize })).toBeLessThanOrEqual(part.props.width);
    }
  });

  test("a long title at the start wraps in the column the × leaves, never under the ×", async () => {
    const longText = "Captain America: The First Avenger, a title longer than the panel is wide";
    const { host } = await mount(() => (
      <ThemeProvider theme={darkTheme}>
        <Dialog defaultOpen animated={false} width={640} title={longText}>
          <Button>OK</Button>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const header = host.overlays[1]!.children[0]!.children[0]!.children[0]!;
    const [column, close] = header.children[0]!.children;
    expect(close!.label).toBe("Close");
    const title = column!.children[0]!;
    expect(title.text).toBe(longText);
    expect(title.props.width).toBe(column!.props.width);
    expect(column!.props.width).toBeLessThan(640 - 2 * darkTheme.spacing.lg);
    expect(testMeasureText(longText, { fontSize: title.props.fontSize })).toBeGreaterThan(column!.props.width);
  });

  test("dragToClose() pill renders cleanly with zero-radius theme alongside closeButton and titleAlign=\"center\"", async () => {
    const zeroRadiusTheme = { ...darkTheme, radius: { sm: 0, md: 0, lg: 0, full: 0 } };
    const { host } = await mount(() => (
      <ThemeProvider theme={zeroRadiusTheme}>
        <Dialog
          defaultOpen
          animated={false}
          width={800}
          title="Centered"
          titleAlign="center"
          closeButton
          drag={dragToClose({ touch: false, pointer: true })}
        >
          <Button>OK</Button>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const layer = host.overlays[1]!;
    const surface = layer.children[0]!;
    expect(surface.get("radius")).toBe(0);
    expect(surface.props.padding).toEqual([0, zeroRadiusTheme.spacing.lg, zeroRadiusTheme.spacing.lg, zeroRadiusTheme.spacing.lg]);
    const innerWidth = 800 - 2 * zeroRadiusTheme.spacing.lg;
    // Pill strip is first child of surface; content wrapper with Panel is second.
    const [pillStrip, contentBox] = surface.children;
    expect(pillStrip!.label).toBe("Close");
    expect(pillStrip!.props.width).toBe(innerWidth);
    expect(pillStrip!.props.height).toBe(28);
    const pillBar = pillStrip!.children[0]!;
    expect(pillBar.props.width).toBe(72);
    expect(pillBar.props.height).toBe(8);
    expect(pillBar.props.y).toBe(16);
    // The pill follows the theme's square corners (radius.full 0), and centers on the panel.
    expect(pillBar.props.radius).toBe(0);
    expect(pillBar.props.color).toBe(zeroRadiusTheme.colors.border);
    expect(pillBar.props.x + pillBar.props.width / 2).toBe(innerWidth / 2);
    // Title column is balanced and centered on the same centerline alongside CloseButton.
    const header = contentBox!.children[0]!.children[0]!;
    const [spacer, column, close] = header.children[0]!.children;
    expect(column!.children[0]!.props.align).toBe("center");
    expect(spacer!.props.width + zeroRadiusTheme.spacing.sm + column!.props.width / 2).toBe(innerWidth / 2);
    expect(close!.label).toBe("Close");
    // Dragging the pill moves the dialog and slides it down while fading out past the threshold.
    expect(pillStrip!.pointerDown(200, 10)).toBe(true);
    pillStrip!.pointerMove(200, 70);
    expect(surface.get("y")).toBe(60);
    pillStrip!.pointerMove(200, 260);
    pillStrip!.pointerUp(200, 260);
    await settle();
    expect(surface.get("y")).toBeGreaterThan(250);
    expect(surface.get("alpha")).toBe(0);
    expect(surface.props.transition?.y).toEqual({ duration: 220, easing: [0.4, 0, 1, 1] });
    expect(surface.props.transition?.alpha).toEqual({ duration: 220, easing: [0.4, 0, 1, 1] });
    await new Promise((r) => setTimeout(r, 260));
    await settle();
    expect(host.overlays).toHaveLength(0);
  });

  test("desktopDarkTheme Dialog with dragToClose() uses a slim 36x4 pill close above the title, and slides down on close", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={desktopDarkTheme}>
        <Dialog
          defaultOpen
          width={560}
          height={280}
          title="Export settings"
          drag={dragToClose({ touch: false, pointer: true })}
          footer={<Button>Export</Button>}
        >
          <Text>Format options</Text>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const surface = host.overlays[1]!.children[0]!;
    const pad = desktopDarkTheme.spacing.lg; // 20
    expect(surface.props.padding).toEqual([0, pad, pad, pad]);
    const [pillStrip] = surface.children;
    // The pill 8 below the top edge (2 spacing units) and 2 above the header (half a unit): a 14px strip.
    expect(pillStrip!.props.height).toBe(14);
    const pillBar = pillStrip!.children[0]!;
    expect([pillBar.props.width, pillBar.props.height, pillBar.props.radius, pillBar.props.y]).toEqual([36, 4, 2, 8]);
    // Dragging past the compact desktop threshold (120px) slides down and fades out.
    expect(pillStrip!.pointerDown(200, 10)).toBe(true);
    pillStrip!.pointerMove(200, 150);
    expect(surface.get("y")).toBe(140);
    pillStrip!.pointerUp(200, 150);
    await settle();
    expect(surface.get("y")).toBe(140 + 280);
    expect(surface.get("alpha")).toBe(0);
    expect(surface.get("scale")).toBe(1);
    expect(surface.props.transition?.y).toEqual({ duration: 220, easing: [0.4, 0, 1, 1] });
    expect(surface.props.transition?.alpha).toEqual({ duration: 220, easing: [0.4, 0, 1, 1] });
    await new Promise((r) => setTimeout(r, 260));
    await settle();
    expect(host.overlays).toHaveLength(0);
  });

  test("desktopDarkTheme Dialog with custom numeric padding keeps the same strip: the pill stays close above the title", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={desktopDarkTheme}>
        <Dialog defaultOpen animated={false} width={560} padding={24} title="Custom" drag={dragToClose({ touch: false, pointer: true })}>
          <Button>OK</Button>
        </Dialog>
      </ThemeProvider>
    ));
    await settle();
    const surface = host.overlays[1]!.children[0]!;
    expect(surface.props.padding).toEqual([0, 24, 24, 24]);
    const pillStrip = surface.children[0]!;
    expect(pillStrip.props.height).toBe(14);
    expect(pillStrip.children[0]!.props.y).toBe(8);
  });
});

describe("styled AlertDialog", () => {
  test("Cancel takes the focus; a danger action; an async confirm keeps it open until it settles", async () => {
    let finish!: (v: boolean | void) => void;
    const onConfirm = vi.fn(() => new Promise<boolean | void>((r) => (finish = r)));
    const onCancel = vi.fn();
    const { host } = await mount(() => (
      <AlertDialog defaultOpen animated={false} title="Delete?" variant="danger" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />
    ));
    await settle();
    expect(host.focused()?.label).toBe("Cancel");
    host.key("right");
    const del = host.focused()!;
    expect(del.label).toBe("Delete");
    expect(del.props.style.color).toBe(darkTheme.colors.destructive);
    // Its own fill stays; the ring shows the focus.
    expect(del.get("color")).toBe(darkTheme.colors.destructive);
    expect(del.get("border")).toEqual(focusRing(darkTheme));
    host.key("enter");
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(host.overlays).toHaveLength(2);
    // Back waits for the action.
    host.keyDown("Back");
    await settle();
    expect(host.overlays).toHaveLength(2);
    finish();
    await settle();
    expect(host.overlays).toHaveLength(0);
    expect(onCancel).not.toHaveBeenCalled();
  });

  test("Back cancels; without a cancel label there is one button", async () => {
    const onCancel = vi.fn();
    const { host } = await mount(() => <AlertDialog defaultOpen animated={false} title="Saved" cancelLabel={false} onCancel={onCancel} />);
    await settle();
    expect(host.focused()?.label).toBe("OK");
    host.keyDown("Back");
    expect(onCancel).toHaveBeenCalledOnce();
  });

  test("the × button cancels, with the reason \"dismiss\"", async () => {
    const onCancel = vi.fn();
    const onClose = vi.fn();
    const { host } = await mount(() => <AlertDialog defaultOpen animated={false} closeButton title="Clear?" onCancel={onCancel} onClose={onClose} />);
    await settle();
    host.key("up");
    expect(host.focused()?.label).toBe("Close");
    host.key("enter");
    await settle();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledWith("dismiss");
  });

  test("focusConfirm puts the focus on the main action", async () => {
    const { host } = await mount(() => <AlertDialog defaultOpen animated={false} title="Update now?" focusConfirm confirmLabel="Update" />);
    await settle();
    expect(host.focused()?.label).toBe("Update");
  });

  test("titleAlign=\"center\" centers the AlertDialog header", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={darkTheme}>
        <AlertDialog defaultOpen animated={false} title="Delete?" description="Cannot be undone." titleAlign="center" />
      </ThemeProvider>
    ));
    await settle();
    const header = host.overlays[1]!.children[0]!.children[0]!.children[0]!;
    const [row, description] = header.children;
    expect(row!.children).toHaveLength(1);
    for (const part of [row!.children[0]!.children[0]!, description!]) {
      expect([part.props.align, part.props.width]).toEqual(["center", 720 - 2 * darkTheme.spacing.lg]);
      expect(part.children[0]!.props.width).toBeUndefined();
    }
  });

  test("by default its header is centered and Cancel and the action share the panel's width, Cancel first, each with the ring for focus", async () => {
    const { host } = await mount(() => (
      <ThemeProvider theme={darkTheme}>
        <AlertDialog defaultOpen animated={false} title="Sign out" description="Viewed history might be lost. Continue to sign out?" confirmLabel="Confirm" />
      </ThemeProvider>
    ));
    await settle();
    const header = host.overlays[1]!.children[0]!.children[0]!.children[0]!;
    expect(header.children[0]!.children[0]!.children[0]!.props.align).toBe("center");
    expect(header.children[1]!.props.align).toBe("center");
    const inner = 720 - 2 * darkTheme.spacing.lg;
    expect(host.focused()?.label).toBe("Cancel");
    const cancel = host.focused()!;
    host.key("right");
    const confirm = host.focused()!;
    expect(confirm.label).toBe("Confirm");
    expect([cancel.props.width, confirm.props.width]).toEqual([(inner - darkTheme.spacing.sm) / 2, (inner - darkTheme.spacing.sm) / 2]);
    expect(cancel.props.height).toBe(darkTheme.typography.md.lineHeight + 2 * darkTheme.spacing.sm);
    expect(cancel.get("color")).toBe(darkTheme.colors.secondary);
    expect(confirm.get("color")).toBe(darkTheme.colors.foreground);
    expect(confirm.get("border")).toEqual(focusRing(darkTheme));
    expect(confirm.get("scale")).toBe(1);
  });

  test("its main action takes the theme's text color as its fill whatever the brand's primary, and the background's as its text", async () => {
    const brand = { ...lightTheme, colors: { ...lightTheme.colors, primary: "#14b8a6ff" as const } };
    const { host } = await mount(() => (
      <ThemeProvider theme={brand}>
        <AlertDialog defaultOpen animated={false} title="Exit" confirmLabel="Exit" focusConfirm />
      </ThemeProvider>
    ));
    await settle();
    const exit = host.focused()!;
    expect(exit.label).toBe("Exit");
    expect(exit.get("color")).toBe(brand.colors.foreground);
    const label = (node: TestNode): TestNode | undefined => (node.text === "Exit" ? node : node.children.map(label).find(Boolean));
    expect(label(exit)?.get("color")).toBe(brand.colors.background);
  });

  test("desktopDarkTheme AlertDialog with dragToClose() keeps the pill close above the title and slides down on pill click", async () => {
    const onCancel = vi.fn();
    const { host } = await mount(() => (
      <ThemeProvider theme={desktopDarkTheme}>
        <AlertDialog
          defaultOpen
          height={220}
          title="Discard draft?"
          onCancel={onCancel}
          drag={dragToClose({ touch: false, pointer: true })}
        />
      </ThemeProvider>
    ));
    await settle();
    const surface = host.overlays[1]!.children[0]!;
    const pad = desktopDarkTheme.spacing.lg;
    expect(surface.props.padding).toEqual([0, pad, pad, pad]);
    const pillStrip = surface.children[0]!;
    expect(pillStrip.props.height).toBe(14);
    const pillBar = pillStrip.children[0]!;
    expect([pillBar.props.width, pillBar.props.height, pillBar.props.radius, pillBar.props.y]).toEqual([36, 4, 2, 8]);
    pillStrip.click(200, 10);
    await settle();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(surface.get("y")).toBe(220);
    expect(surface.get("alpha")).toBe(0);
    await new Promise((r) => setTimeout(r, 190));
    await settle();
    expect(host.overlays).toHaveLength(0);
  });
});

test("styled Sheet: along the right edge in the theme's surface; top and bottom span the stage", async () => {
  const [side, setSide] = createSignal<"right" | "bottom">("right");
  const { host } = await mount(() => (
    <Box>
      <Sheet defaultOpen animated={false} side={side()} title="Filters">
        <Button>Apply</Button>
      </Sheet>
    </Box>
  ));
  await settle();
  const layer = host.overlays[1]!;
  expect([layer.props.x, layer.props.width]).toEqual([1920 - 640, 640]);
  expect(layer.children[0]!.get("color")).toBe(darkTheme.colors.surface);
  setSide("bottom");
  flush();
  expect([layer.props.y, layer.props.width, layer.props.height]).toEqual([1080 - 400, 1920, 400]);
});

test("styled Sheet: from a side it comes in slowing into place and leaves speeding off, over a lighter scrim; an editor theme keeps its own", async () => {
  vi.useFakeTimers();
  // Without the theme's motion.sheet and sheetOverlay.
  const enter = { duration: 300, easing: [0.05, 0.7, 0.1, 1] };
  const exit = { duration: 200, easing: [0.3, 0, 0.8, 0.15] };
  const scrim = { duration: 200, easing: "ease-in-out" };
  const [open, setOpen] = createSignal(false);
  const { host } = await mount(() => (
    <Box>
      <Sheet open={open()} onOpenChange={setOpen} title="Filters">
        <Button>Apply</Button>
      </Sheet>
    </Box>
  ));
  setOpen(true);
  await vi.advanceTimersByTimeAsync(20);
  flush();
  const fill = () => host.overlays[0]!.children[0]!;
  expect(fill().get("color")).toBe("#00000099");
  expect(fill().props.transition?.alpha).toEqual(scrim);
  expect(panelOf(host).props.transition?.x).toEqual(enter);
  await vi.advanceTimersByTimeAsync(enter.duration);
  flush();
  expect(panelOf(host).props.transition?.x).toEqual(exit);
  setOpen(false);
  flush();
  expect(panelOf(host).get("x")).toBe(640);
  await vi.advanceTimersByTimeAsync(Math.max(exit.duration, scrim.duration) + 10);
  expect(host.overlays).toHaveLength(0);
  // The desktop themes set an even sheet, 250 ms ease-out both ways, and black at 70%.
  const desk = await mount(() => (
    <ThemeProvider theme={desktopDarkTheme}>
      <Sheet defaultOpen title="Filters">
        <Button>Apply</Button>
      </Sheet>
    </ThemeProvider>
  ));
  await vi.advanceTimersByTimeAsync(400);
  flush();
  const motion = { duration: 250, easing: "ease-out" };
  expect(desk.host.overlays[0]!.children[0]!.get("color")).toBe("#000000b3");
  expect(panelOf(desk.host).props.transition?.x).toEqual(motion);
});

test("styled Sheet: titleAlign=\"center\" balances CloseButton and centers the header", async () => {
  const { host } = await mount(() => (
    <ThemeProvider theme={darkTheme}>
      <Sheet defaultOpen animated={false} side="right" size={640} title="Filters" titleAlign="center">
        <Button>Apply</Button>
      </Sheet>
    </ThemeProvider>
  ));
  await settle();
  const innerWidth = 640 - 2 * darkTheme.spacing.lg;
  const closeButtonSize = darkTheme.typography.md.lineHeight + darkTheme.spacing.xs;
  const header = host.overlays[1]!.children[0]!.children[0]!.children[0]!;
  const [spacer, column, close] = header.children[0]!.children;
  expect(spacer!.props.width).toBe(closeButtonSize);
  expect(column!.children[0]!.props.align).toBe("center");
  expect(spacer!.props.width + darkTheme.spacing.sm + column!.props.width / 2).toBe(innerWidth / 2);
  expect(close!.label).toBe("Close");
});

test("styled Sheet: desktopDarkTheme with dragToClose() uses slim pill close above the title, and slides down on drag close", async () => {
  const { host } = await mount(() => (
    <ThemeProvider theme={desktopDarkTheme}>
      <Sheet defaultOpen size={300} title="Filters" drag={dragToClose({ touch: false, pointer: true })}>
        <Button>Apply</Button>
      </Sheet>
    </ThemeProvider>
  ));
  await settle();
  const surface = host.overlays[1]!.children[0]!;
  const pad = desktopDarkTheme.spacing.lg;
  expect(surface.props.padding).toEqual([0, pad, pad, pad]);
  const pillStrip = surface.children[0]!;
  expect(pillStrip.props.height).toBe(14);
  const pillBar = pillStrip.children[0]!;
  expect([pillBar.props.width, pillBar.props.height, pillBar.props.radius, pillBar.props.y]).toEqual([36, 4, 2, 8]);
  pillStrip.pointerDown(200, 10);
  pillStrip.pointerMove(200, 150);
  pillStrip.pointerUp(200, 150);
  await settle();
  expect(surface.get("y")).toBe(140 + 300);
  expect(surface.props.transition?.y).toEqual({ duration: 220, easing: [0.4, 0, 1, 1] });
  await new Promise((r) => setTimeout(r, 260));
  await settle();
  expect(host.overlays).toHaveLength(0);
});

test("styled Popover: a title and a close button above its content; focus starts in the content", async () => {
  const { root, host } = await mount(() => (
    <Popover title="Audio" closeButton animated={false} trigger={(p) => <Button onPress={p.toggle}>Audio</Button>}>
      <List orientation="vertical">
        <Button>English</Button>
        <Button>Français</Button>
      </List>
    </Popover>
  ));
  root.focus();
  host.key("enter");
  await settle();
  const panel = panelOf(host, 0);
  expect(panel.get("color")).toBe(darkTheme.colors.surface);
  // Focus starts in the content; Up from its top reaches the × beside the title.
  expect(host.focused()?.label).toBe("English");
  host.key("down");
  host.key("up");
  host.key("up");
  expect(host.focused()?.label).toBe("Close");
  host.key("down");
  expect(host.focused()?.label).toBe("English");
});

test("styled Tooltip: fits the text, in inverted colors, with a shortcut", async () => {
  vi.useFakeTimers();
  const { root, host } = await mount(() => (
    <Tooltip content="Search" shortcut="S" animated={false}>
      <Button>Find</Button>
    </Tooltip>
  ));
  root.focus();
  await vi.advanceTimersByTimeAsync(600);
  flush();
  const bubble = host.overlays[0]!.children[0]!;
  expect(bubble.get("color")).toBe(darkTheme.colors.foreground);
  // "Search" at 24px is 72 wide in the test adapter, "S" 12, plus the key's frame and the padding.
  expect(host.overlays[0]!.props.width).toBe(72 + 12 + 16 + 16 + 32);
  expect(host.spoken).toContain("Search");
});

test("styled Tooltip: clicking a toggle Button hides the tooltip immediately and keeps it suppressed while focus stays", async () => {
  vi.useFakeTimers();
  const [open, setOpen] = createSignal(false);
  const { root, host } = await mount(() => (
    <ThemeProvider theme={desktopDarkTheme}>
      <Tooltip hover content={open() ? "Hide list" : "Show list"} delay={100} closeDelay={150}>
        <Button onPress={() => setOpen((v) => !v)}>Toggle</Button>
      </Tooltip>
    </ThemeProvider>
  ));
  const btn = root.find((n) => n.label === "Toggle")!;
  btn.hover({ x: 10, y: 10 });
  await vi.advanceTimersByTimeAsync(150);
  flush();
  expect(host.overlays).toHaveLength(1);
  btn.click();
  flush();
  expect(open()).toBe(true);
  expect(host.focused()).toBe(btn);
  expect(host.overlays).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(600);
  flush();
  expect(host.overlays).toHaveLength(0);
});

test("styled Toaster: a card per toast with the type's color, progress, an action and a close button", async () => {
  const toaster = createToaster({ duration: false });
  const onRetry = vi.fn();
  const { host } = await mount(() => (
    <Box>
      <Toaster toaster={toaster} />
    </Box>
  ));
  toaster.error("The upload stopped.", { title: "Upload failed", progress: 0.5, action: { label: "Retry", onPress: onRetry } });
  flush();
  await settle();
  const card = host.overlays[0]!.find((n) => n.kind === "box" && n.props.radius === darkTheme.radius.lg)!;
  expect(card.get("color")).toBe(darkTheme.colors.surface);
  expect(card.children[0]!.get("color")).toBe(darkTheme.colors.destructive);
  const retry = host.overlays[0]!.find((n) => n.label === "Retry")!;
  retry.click();
  expect(onRetry).toHaveBeenCalledOnce();
  expect(toaster.toasts()).toHaveLength(0);
  expect(toastColor({ ...darkTheme, colors: { ...darkTheme.colors, success: "#00ff00ff" } }, "success")).toBe("#00ff00ff");
  expect(toastColor(darkTheme, "neutral")).toBeUndefined();
});
