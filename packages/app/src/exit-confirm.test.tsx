import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Focusable } from "@tv-ui/base";
import { EXIT_CONFIRM_TEXT, ExitConfirm } from "./exit-confirm";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

/** Past the dialog's exit motion (the theme's 200 ms). */
const closed = async () => {
  await new Promise((done) => setTimeout(done, 300));
  await settle();
};

const texts = (node: TestNode): string[] => [...(node.kind === "text" ? [node.text] : []), ...node.children.flatMap(texts)];

test("the question, centered, with Cancel and Exit side by side under it and the focus on Cancel; Back or Cancel closes it, Exit leaves", async () => {
  const [open, setOpen] = createSignal(false);
  const onOpenChange = vi.fn((next: boolean) => setOpen(next));
  const onExit = vi.fn();
  const { root, host } = await mount(() => (
    <Focusable label="Card" width={100} height={100} autofocus>
      <ExitConfirm open={open()} onOpenChange={onOpenChange} onExit={onExit} text={{ title: "Thoát", cancel: "Hủy" }} />
    </Focusable>
  ));
  root.focus();
  setOpen(true);
  await settle();
  expect(host.focused()?.label).toBe("Hủy");
  const panel = host.overlays[host.overlays.length - 1]!;
  // The app's text where given, the English default for the rest.
  expect(texts(panel)).toEqual(["Thoát", EXIT_CONFIRM_TEXT.description, "Hủy", EXIT_CONFIRM_TEXT.exit]);
  // The header is centered; Cancel and Exit share the panel's width, Cancel gray, Exit the primary fill.
  const header = panel.find((n) => n.props.direction === "column" && n.props.align === "center" && texts(n).includes("Thoát"));
  expect(texts(header!)).toEqual(["Thoát", EXIT_CONFIRM_TEXT.description]);
  const cancel = panel.find((n) => n.props.label === "Hủy")!;
  const exit = panel.find((n) => n.props.label === EXIT_CONFIRM_TEXT.exit)!;
  expect(cancel.props.width).toBe(exit.props.width);
  expect(cancel.props.width * 2 + 16).toBe(720 - 2 * 40);
  // Back closes it.
  host.keyDown("Back");
  await settle();
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(onExit).not.toHaveBeenCalled();
  await closed();
  expect(host.focused()?.label).toBe("Card");
  // Cancel closes it.
  setOpen(true);
  await settle();
  expect(host.focused()?.label).toBe("Hủy");
  host.key("enter");
  await settle();
  expect(open()).toBe(false);
  await closed();
  // Right to Exit; OK leaves.
  setOpen(true);
  await settle();
  host.key("right");
  expect(host.focused()?.label).toBe(EXIT_CONFIRM_TEXT.exit);
  host.key("enter");
  expect(onExit).toHaveBeenCalledTimes(1);
});
