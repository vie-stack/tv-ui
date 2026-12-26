import { afterEach, describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Input, type InputProps } from "./Input";
import { LONG_PRESS, type TextField } from "./createTextField";

// fontSize 20 in the test adapter: 10 pixels per character.
async function setup(props: Partial<InputProps> = {}) {
  let field!: TextField;
  const mounted = await mount(() => <Input label="Name" width={200} fontSize={20} lineHeight={30} fieldRef={(f) => (field = f)} {...props} />);
  const { root } = mounted;
  const viewport = root.find((n) => n.kind === "box" && !!n.props.clip)!;
  root.focus();
  return { ...mounted, field, viewport, lines: () => texts(viewport), caretBox: () => viewport.children.at(-1)! };
}

const texts = (node: TestNode) => [...node.walk()].filter((n) => n.kind === "text").map((n) => n.text);

describe("editing", () => {
  test("Enter starts editing, keys type, Enter submits and ends editing", async () => {
    const onValueChange = vi.fn();
    const onSubmit = vi.fn();
    const onEditingChange = vi.fn();
    const { root, host, field } = await setup({ onValueChange, onSubmit, onEditingChange });
    expect(root.kind).toBe("focusable");
    expect(field.editing()).toBe(false);
    host.key("enter");
    expect(field.editing()).toBe(true);
    expect(onEditingChange).toHaveBeenLastCalledWith(true);
    host.type("Ada");
    expect(onValueChange).toHaveBeenLastCalledWith("Ada", "Ada");
    expect(field.value()).toBe("Ada");
    host.keyDown("Enter");
    expect(onSubmit).toHaveBeenCalledWith("Ada");
    expect(field.editing()).toBe(false);
    expect(onEditingChange).toHaveBeenLastCalledWith(false);
  });

  test("Back and Escape end editing and keep the value; when not editing they are not consumed", async () => {
    const { host, field } = await setup({ defaultValue: "Ada" });
    host.key("enter");
    host.type("m");
    expect(host.keyDown("Back")).toBe(true);
    expect(field.editing()).toBe(false);
    expect(field.value()).toBe("Adam");
    expect(host.keyDown("Back")).toBe(false);
    host.key("enter");
    expect(host.keyDown("Escape")).toBe(true);
    expect(field.editing()).toBe(false);
  });

  test("typing on a focused field starts editing at the end", async () => {
    const { host, field } = await setup({ defaultValue: "Ad" });
    host.type("a");
    expect(field.editing()).toBe(true);
    expect(field.value()).toBe("Ada");
  });

  test("the caret moves, Shift selects, Backspace deletes the selection", async () => {
    const { host, field } = await setup({ defaultValue: "hello" });
    host.key("enter");
    host.keyDown("ArrowLeft");
    host.keyDown("ArrowLeft", { shift: true });
    host.keyDown("ArrowLeft", { shift: true });
    expect(field.selection()).toEqual({ anchor: 4, focus: 2 });
    host.keyDown("Backspace");
    expect(field.value()).toBe("heo");
    host.keyDown("Home");
    host.keyDown("Delete");
    expect(field.value()).toBe("eo");
    host.keyDown("a", { ctrl: true });
    host.type("x");
    expect(field.value()).toBe("x");
  });

  test("Left and Right are consumed while editing, and move focus when not", async () => {
    const { host } = await setup({ defaultValue: "hi" });
    host.key("enter");
    expect(host.keyDown("ArrowLeft")).toBe(true);
    host.keyDown("Escape");
    expect(host.keyDown("ArrowLeft")).toBe(false);
  });

  test("one line leaves Up and Down to the remote", async () => {
    const { host } = await setup();
    host.key("enter");
    expect(host.keyDown("ArrowDown")).toBe(false);
  });

  test("undo and redo", async () => {
    const { host, field } = await setup();
    host.key("enter");
    host.type("abc");
    host.keyDown("z", { ctrl: true });
    expect(field.value()).toBe("");
    host.keyDown("z", { ctrl: true, shift: true });
    expect(field.value()).toBe("abc");
  });

  test("losing focus ends editing", async () => {
    const { host, field } = await setup();
    host.key("enter");
    host.setFocused(null);
    expect(field.editing()).toBe(false);
  });

  test("the caret blinks only while editing", async () => {
    vi.useFakeTimers();
    try {
      const { host, caretBox } = await setup({ defaultValue: "ab" });
      expect(caretBox().get("alpha")).toBe(0);
      host.key("enter");
      expect(caretBox().get("alpha")).toBe(1);
      // After "ab" (20 pixels), centered on that boundary: the default 3-pixel caret starts one to its left.
      expect(caretBox().get("x")).toBe(19);
      vi.advanceTimersByTime(500);
      flush();
      expect(caretBox().get("alpha")).toBe(0);
      host.type("c");
      expect(caretBox().get("alpha")).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test("a caretBlink change reaches a caret that is already blinking", async () => {
    vi.useFakeTimers();
    try {
      const [blink, setBlink] = createSignal<number | false>(500);
      const { host, caretBox } = await setup({
        get caretBlink() {
          return blink();
        },
      });
      host.key("enter");
      setBlink(false);
      flush();
      vi.advanceTimersByTime(2000);
      flush();
      expect(caretBox().get("alpha")).toBe(1);
      setBlink(200);
      flush();
      vi.advanceTimersByTime(250);
      flush();
      expect(caretBox().get("alpha")).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  test("caretBlink={false} keeps a steady caret", async () => {
    vi.useFakeTimers();
    try {
      const { host, caretBox } = await setup({ caretBlink: false });
      host.key("enter");
      vi.advanceTimersByTime(2000);
      flush();
      expect(caretBox().get("alpha")).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("value", () => {
  test("controlled: shows the value prop and reports edits", async () => {
    const [value, setValue] = createSignal("one");
    const onValueChange = vi.fn((v: string) => setValue(v));
    const { host, field, lines } = await setup({
      onValueChange,
      get value() {
        return value();
      },
    } as Partial<InputProps>);
    expect(lines()).toContain("one");
    host.key("enter");
    host.type("!");
    expect(onValueChange).toHaveBeenLastCalledWith("one!", "one!");
    expect(field.value()).toBe("one!");
    setValue("reset");
    flush();
    expect(lines()).toContain("reset");
    expect(host.textInput?.value).toBe("reset");
  });

  test("controlled without updates: the value stays", async () => {
    const { host, field } = await setup({ value: "fixed" });
    host.key("enter");
    host.type("x");
    expect(field.value()).toBe("fixed");
  });

  test("placeholder shows while empty", async () => {
    const { host, lines } = await setup({ placeholder: "Your name" });
    expect(lines()).toContain("Your name");
    host.type("A");
    expect(lines()).not.toContain("Your name");
  });

  test("readOnly takes a caret and a selection but no edits", async () => {
    const onValueChange = vi.fn();
    const { host, field, root } = await setup({ defaultValue: "fixed", readOnly: true, onValueChange });
    host.type("x");
    expect(field.editing()).toBe(false);
    host.key("enter");
    expect(field.editing()).toBe(true);
    host.type("x");
    host.keyDown("Backspace");
    host.keyDown("ArrowLeft", { shift: true });
    expect(field.value()).toBe("fixed");
    expect(field.selection()).toEqual({ anchor: 5, focus: 4 });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(root.label).toBe("Name, text field, read only, fixed");
  });

  test("disabled: no focus, no editing", async () => {
    const { root, host, field } = await setup({ disabled: true });
    expect(root.focusable).toBe(false);
    host.key("enter");
    host.type("a");
    field.startEditing();
    expect(field.editing()).toBe(false);
    expect(field.value()).toBe("");
  });

  test("clearOnEscape clears first, then leaves", async () => {
    const { host, field } = await setup({ defaultValue: "abc", clearOnEscape: true });
    host.key("enter");
    host.keyDown("Escape");
    expect(field.value()).toBe("");
    expect(field.editing()).toBe(true);
    host.keyDown("Escape");
    expect(field.editing()).toBe(false);
  });

  test("setValue edits programmatically, and undo restores", async () => {
    const { host, field } = await setup({ defaultValue: "abc" });
    field.setValue("");
    flush();
    expect(field.value()).toBe("");
    host.key("enter");
    host.keyDown("z", { ctrl: true });
    expect(field.value()).toBe("abc");
  });
});

describe("filters and formats", () => {
  test("maxLength cuts typed and pasted text", async () => {
    const { host, field } = await setup({ maxLength: 4 });
    host.key("enter");
    host.type("abcdef");
    expect(field.value()).toBe("abcd");
    host.keyDown("a", { ctrl: true });
    host.textInput!.paste("123456");
    expect(field.value()).toBe("1234");
  });

  test("pattern and allow refuse edits", async () => {
    const { host, field } = await setup({ pattern: /^\d*$/ });
    host.key("enter");
    host.type("1a2");
    expect(field.value()).toBe("12");
  });

  test("format: a phone pattern types its literals", async () => {
    const onValueChange = vi.fn();
    const { host, field } = await setup({ format: "(999) 999-9999", onValueChange });
    host.key("enter");
    host.type("5551234567");
    expect(field.value()).toBe("(555) 123-4567");
    expect(onValueChange).toHaveBeenLastCalledWith("(555) 123-4567", "5551234567");
    expect(host.textInput!.session.inputMode).toBe("numeric");
    host.keyDown("Backspace");
    host.keyDown("Backspace");
    host.keyDown("Backspace");
    host.keyDown("Backspace");
    host.keyDown("Backspace");
    expect(field.value()).toBe("(555) 12");
  });

  test("format: a number groups thousands", async () => {
    const { host, field } = await setup({ format: { type: "number", decimals: 2 } });
    host.key("enter");
    host.type("1234567.891");
    expect(field.value()).toBe("1,234,567.89");
  });

  test("onPaste can take pasted text", async () => {
    const onPaste = vi.fn(() => true);
    const { host, field } = await setup({ onPaste });
    host.key("enter");
    host.textInput!.paste("hello");
    expect(onPaste).toHaveBeenCalledWith("hello", undefined);
    expect(field.value()).toBe("");
  });

  test("onPaste gets pasted files with the text: true takes the paste, otherwise the text goes in", async () => {
    const file = { name: "poster.png", type: "image/png", size: 3, data: null };
    let take = true;
    const onPaste = vi.fn(() => take);
    const { host, field } = await setup({ onPaste });
    host.key("enter");
    host.textInput!.paste("", [file]);
    expect(onPaste).toHaveBeenLastCalledWith("", { text: "", files: [file] });
    expect(field.value()).toBe("");
    take = false;
    host.textInput!.paste("hi", [file]);
    expect(onPaste).toHaveBeenLastCalledWith("hi", { text: "hi", files: [file] });
    expect(field.value()).toBe("hi");
  });
});

describe("masked", () => {
  test("draws mask characters, announces the length, never the value", async () => {
    const { root, lines } = await setup({ label: "Password", masked: true, defaultValue: "abc" });
    expect(lines()).toContain("•••");
    expect(lines().join()).not.toContain("abc");
    expect(root.label).toBe("Password, password field, 3 characters");
  });

  test("copy and cut are refused without a platform clipboard; word delete takes everything before the caret", async () => {
    const { host, field } = await setup({ masked: true, defaultValue: "secret pass" });
    host.key("enter");
    // Copy and cut with the platform's text entry open go to the platform (here: nothing).
    expect(host.keyDown("c", { ctrl: true })).toBe(false);
    host.keyDown("Backspace", { ctrl: true });
    expect(field.value()).toBe("");
  });

  test("the platform text entry is told the value is masked", async () => {
    const { host } = await setup({ masked: true });
    host.key("enter");
    expect(host.textInput!.session.masked).toBe(true);
  });
});

describe("platform text entry", () => {
  test("opens when editing starts, follows the field, closes when it ends", async () => {
    const { host } = await setup({ defaultValue: "ab" });
    expect(host.textInput).toBeUndefined();
    host.key("enter");
    const entry = host.textInput!;
    expect(entry.value).toBe("ab");
    expect(entry.selectionStart).toBe(2);
    host.keyDown("ArrowLeft");
    expect(entry.selectionStart).toBe(1);
    host.type("x");
    expect(entry.value).toBe("axb");
    host.keyDown("Enter");
    expect(entry.open).toBe(false);
  });

  test("text from an on-screen keyboard or input method is applied; composing text is shown", async () => {
    const { host, field, lines } = await setup();
    host.key("enter");
    host.textInput!.input("việ", { composing: true });
    expect(lines()).toContain("việ");
    host.textInput!.selectionStart = host.textInput!.selectionEnd = 0;
    host.textInput!.value = "";
    host.textInput!.input("việt");
    expect(field.value()).toBe("việt");
  });

  test("a value the app holds shows the word an input method builds too, and the app hears it once it is committed", async () => {
    const [name, setName] = createSignal("xem ");
    const heard = vi.fn((v: string) => void setName(v));
    const { host, field, lines } = await setup({
      get value() {
        return name();
      },
      onValueChange: heard,
    });
    host.key("enter");
    host.textInput!.input("việ", { composing: true });
    expect(lines()).toContain("xem việ");
    expect(heard).not.toHaveBeenCalled();
    host.textInput!.value = "xem ";
    host.textInput!.selectionStart = host.textInput!.selectionEnd = 4;
    host.textInput!.input("việt");
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith("xem việt", "xem việt");
    expect(lines()).toContain("xem việt");
    host.keyDown("Escape");
    setName("khác");
    flush();
    expect(field.value()).toBe("khác");
  });

  test("an app that rewrites the value (to capitals) shows letters as they are composed, and rewrites only what is committed", async () => {
    const [code, setCode] = createSignal("");
    const { host, lines, field, dispose } = await setup({
      get value() {
        return code();
      },
      maxLength: 6,
      onValueChange: (v) => void setCode(v.toUpperCase()),
    });
    host.key("enter");
    const entry = host.textInput!;
    const type = (value: string, composing: boolean) => {
      entry.value = "";
      entry.selectionStart = entry.selectionEnd = 0;
      entry.input(value, { composing });
      flush();
    };
    // Letters: drawn at once, the platform's text left alone while the word is built.
    type("c", true);
    type("ca", true);
    expect(entry.value).toBe("ca");
    expect(lines()).toContain("ca");
    expect(code()).toBe("");
    // A digit commits them.
    type("ca5", false);
    expect(code()).toBe("CA5");
    expect(lines()).toContain("CA5");
    // Mixed, then a letter deleted within the word.
    type("CA5fe", true);
    expect(lines()).toContain("CA5fe");
    type("CA5f", true);
    expect(lines()).toContain("CA5f");
    // Another control that ends the editing keeps the word, and reads it at once.
    field.stopEditing();
    expect(code()).toBe("CA5F");
    // A field that goes away mid-word writes nothing.
    field.startEditing();
    type("CA5Fa", true);
    dispose();
    expect(code()).toBe("CA5F");
  });

  test("a real keyboard's key edits after the word the phone's keyboard still builds, never beside it", async () => {
    const [text, setText] = createSignal("");
    const { host, lines } = await setup({
      get value() {
        return text();
      },
      onValueChange: (v) => void setText(v),
    });
    host.key("enter");
    host.textInput!.input("com", { composing: true });
    host.type(".tv");
    expect([text(), host.textInput!.value]).toEqual(["com.tv", "com.tv"]);
    expect(lines()).toContain("com.tv");
  });

  test("Enter commits the word still being composed before the app hears it", async () => {
    const [text, setText] = createSignal("");
    const submitted: string[] = [];
    const { host } = await setup({
      get value() {
        return text();
      },
      onValueChange: (v) => void setText(v),
      onSubmit: (v) => {
        submitted.push(v, text());
        setText("");
      },
    });
    host.key("enter");
    host.textInput!.input("phim", { composing: true });
    host.key("enter");
    flush();
    expect(submitted).toEqual(["phim", "phim"]);
    // What the app put in its place stays.
    expect(text()).toBe("");
  });

  test("dismissing the platform keyboard ends editing", async () => {
    const { host, field } = await setup();
    host.key("enter");
    host.textInput!.dismiss();
    expect(field.editing()).toBe(false);
  });
});

describe("pointer", () => {
  test("a click places the caret and starts editing; a double click selects a word", async () => {
    const { root, field } = await setup({ defaultValue: "hello big world" });
    root.click(73, 10);
    expect(field.editing()).toBe(true);
    expect(field.selection()).toEqual({ anchor: 7, focus: 7 });
    root.click(73, 10, { clicks: 2 });
    expect(field.selection()).toEqual({ anchor: 6, focus: 9 });
    root.click(13, 10, { shift: true });
    expect(field.selection()).toEqual({ anchor: 6, focus: 1 });
    root.click(13, 10, { clicks: 3 });
    expect(field.selection()).toEqual({ anchor: 0, focus: 15 });
  });

  test("the click is in text coordinates: padding and a prefix shift it", async () => {
    const { root, field } = await setup({ defaultValue: "hello", width: 300, padding: [5, 10], gap: 8, prefix: <></> });
    const prefix = root.children[0]!;
    prefix.layout({ width: 32 });
    expect(field.lines()[0]!.text).toBe("hello");
    root.click(10 + 32 + 8 + 21, 10);
    expect(field.selection().focus).toBe(2);
  });

  test('textAlign="center" centers a line that fits; the text, caret, selection and clicks move together', async () => {
    const { root, host, field, viewport, caretBox } = await setup({ defaultValue: "1234", textAlign: "center" });
    // "1234" is 40 pixels in a 200-pixel area: (200 - 40 - 2) / 2, rounded down.
    const shift = 79;
    const line = [...viewport.walk()].find((n) => n.kind === "text")!;
    expect(line.get("x")).toBe(shift);
    host.key("enter");
    // The caret after "1234", centered on that boundary.
    expect(caretBox().get("x")).toBe(shift + 40 - 1);
    // A click between "12" and "34" lands at index 2.
    root.click(shift + 21, 10);
    expect(field.selection()).toEqual({ anchor: 2, focus: 2 });
    field.select({ anchor: 1, focus: 3 });
    flush();
    const highlight = viewport.children.find((n) => n.kind === "box" && n.get("color") === "#3b82f666")!;
    expect(highlight.get("x")).toBe(shift + 10);
    expect(highlight.get("width")).toBe(20);
  });

  test('textAlign="center" starts a line too long for its area at its start, as "start" does', async () => {
    const { viewport } = await setup({ defaultValue: "x".repeat(30), textAlign: "center" });
    const line = [...viewport.walk()].find((n) => n.kind === "text")!;
    expect(Math.abs(line.get("x") as number)).toBe(0);
  });

  test("the text area gets the field's width less padding, prefix, suffix and gaps", async () => {
    const { root, viewport } = await setup({ width: 300, padding: [5, 10], gap: 8, prefix: <></>, suffix: <></> });
    root.children[0]!.layout({ width: 30 });
    root.children[2]!.layout({ width: 40 });
    expect(viewport.get("width")).toBe(300 - 20 - 30 - 8 - 40 - 8);
  });
});

describe("scrolling and lines", () => {
  test("one line scrolls to keep the caret in view, and back when editing ends", async () => {
    const { host, field } = await setup();
    host.key("enter");
    host.type("abcdefghijklmnopqrstuvwxyz"); // 260 pixels in a 200-pixel viewport
    expect(field.scroll().x).toBeGreaterThan(0);
    host.keyDown("Home");
    expect(field.scroll().x).toBe(0);
    host.keyDown("End");
    host.keyDown("Escape");
    expect(field.scroll().x).toBe(0);
  });

  test("multiline: Enter breaks lines, text wraps, Up and Down move between lines and grow the field", async () => {
    const onSubmit = vi.fn();
    const { root, host, field } = await setup({ multiline: true, rows: 2, maxRows: 4, onSubmit });
    expect(root.get("height")).toBe(60);
    host.key("enter");
    host.type("one");
    host.keyDown("Enter");
    host.type("two");
    expect(field.value()).toBe("one\ntwo");
    expect(onSubmit).not.toHaveBeenCalled();
    host.keyDown("ArrowUp");
    expect(field.selection().focus).toBe(3);
    // At the first line, Up is left to the remote.
    expect(host.keyDown("ArrowUp")).toBe(false);
    host.keyDown("End", { ctrl: true });
    host.keyDown("Enter");
    host.type("three four five six seven"); // wraps at 200 pixels
    expect(field.lines().length).toBe(4);
    expect(root.get("height")).toBe(120);
    host.keyDown("Enter");
    host.type("more");
    expect(root.get("height")).toBe(120);
    expect(field.scroll().y).toBeGreaterThan(0);
  });

  test("selection rectangles cover each line", async () => {
    const { host, field } = await setup({ multiline: true, defaultValue: "ab\ncd" });
    host.key("enter");
    host.keyDown("a", { ctrl: true });
    expect(field.selectionRects()).toEqual([
      { x: 0, y: 0, width: 30, height: 30 },
      { x: 0, y: 30, width: 20, height: 30 },
    ]);
  });
});

test("announces the label, kind and value, and the description", async () => {
  const { root, host } = await setup({ placeholder: "Full name", invalid: true, description: "Required" });
  expect(root.label).toBe("Name, text field, Full name, invalid, Required");
  host.type("A");
  expect(root.label).toBe("Name, text field, A, invalid, Required");
  expect(host.spoken).toContain("Editing");
});

describe("mouse drag", () => {
  test("a press places the caret and edits at once; a drag selects to the pointer, either way", async () => {
    const { root, field } = await setup({ defaultValue: "hello big world" });
    expect(root.pointerDown(31, 10)).toBe(true);
    expect(field.editing()).toBe(true);
    expect(field.selection()).toEqual({ anchor: 3, focus: 3 });
    expect(root.pointerMove(91, 10)).toBe(true);
    expect(field.selection()).toEqual({ anchor: 3, focus: 9 });
    root.pointerMove(-40, 10);
    expect(field.selection()).toEqual({ anchor: 3, focus: 0 });
    root.pointerUp(-40, 10);
    // A move after the release changes nothing.
    root.pointerMove(91, 10);
    expect(field.selection()).toEqual({ anchor: 3, focus: 0 });
  });

  test("a double press drags by words; a triple press keeps everything selected", async () => {
    const { root, field } = await setup({ defaultValue: "hello big world" });
    root.pointerDown(73, 10, { clicks: 2 });
    expect(field.selection()).toEqual({ anchor: 6, focus: 9 });
    root.pointerMove(121, 10);
    expect(field.selection()).toEqual({ anchor: 6, focus: 15 });
    root.pointerMove(21, 10);
    expect(field.selection()).toEqual({ anchor: 9, focus: 0 });
    root.pointerUp(21, 10);
    root.pointerDown(73, 10, { clicks: 3 });
    root.pointerMove(21, 10);
    expect(field.selection()).toEqual({ anchor: 0, focus: 15 });
    root.pointerUp(21, 10);
  });

  test("Shift with a press extends the selection from its anchor", async () => {
    const { root, field } = await setup({ defaultValue: "hello big world" });
    root.click(21, 10);
    root.pointerDown(61, 10, { shift: true });
    expect(field.selection()).toEqual({ anchor: 2, focus: 6 });
    root.pointerMove(101, 10);
    expect(field.selection()).toEqual({ anchor: 2, focus: 10 });
    root.pointerUp(101, 10);
  });

  test("a mouse never shows selection handles", async () => {
    const { root, field } = await setup({ defaultValue: "hello" });
    root.click(21, 10, { clicks: 2 });
    expect(field.selection()).toEqual({ anchor: 0, focus: 5 });
    expect(field.handles()).toBeNull();
  });
});

describe("touch", () => {
  afterEach(() => vi.useRealTimers());
  const touch = { pointerType: "touch" as const };
  const fakeTimers = () => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });

  test("a tap edits with the caret where it landed, on the release, and opens the platform's text entry then", async () => {
    const { root, host, field } = await setup({ defaultValue: "hello world" });
    root.pointerDown(31, 10, touch);
    expect(field.editing()).toBe(false);
    expect(host.textInput).toBeUndefined();
    root.pointerUp(31, 10);
    expect(field.editing()).toBe(true);
    expect(host.textInput).toMatchObject({ selectionStart: 3, selectionEnd: 3 });
    // Taps while editing move the caret, and keep the same text entry.
    root.click(81, 10, touch);
    expect(field.selection()).toEqual({ anchor: 8, focus: 8 });
    expect(host.textInputs).toHaveLength(1);
  });

  test("a double tap selects a word and shows handles", async () => {
    const { root, field } = await setup({ defaultValue: "hello world" });
    root.click(81, 10, { ...touch, clicks: 2 });
    expect(field.selection()).toEqual({ anchor: 6, focus: 11 });
    expect(field.handles()).toEqual({ start: { x: 60, y: 0, width: 0, height: 30 }, end: { x: 110, y: 0, width: 0, height: 30 } });
  });

  test("a long press selects the word, a drag extends it, the release edits with it", async () => {
    const { root, host, field } = await setup({ defaultValue: "hello big world" });
    fakeTimers();
    root.pointerDown(73, 10, touch);
    vi.advanceTimersByTime(LONG_PRESS - 1);
    expect(field.selection()).toEqual({ anchor: 15, focus: 15 });
    vi.advanceTimersByTime(1);
    flush();
    expect(field.selection()).toEqual({ anchor: 6, focus: 9 });
    expect(field.editing()).toBe(false);
    // The drag is the field's, not the page's.
    expect(root.pointerMove(141, 10)).toBe(true);
    expect(field.selection()).toEqual({ anchor: 6, focus: 14 });
    root.pointerUp(141, 10);
    expect(field.editing()).toBe(true);
    expect(host.textInput).toMatchObject({ selectionStart: 6, selectionEnd: 14 });
    expect(field.handles()).not.toBeNull();
  });

  test("a long press on a masked field selects everything", async () => {
    const { root, field } = await setup({ defaultValue: "secret words", masked: true });
    fakeTimers();
    root.pointerDown(31, 10, touch);
    vi.advanceTimersByTime(LONG_PRESS);
    flush();
    expect(field.selection()).toEqual({ anchor: 0, focus: 12 });
    root.pointerUp(31, 10);
  });

  test("a finger that moves before the long press is a scroll: the move is left to the page, nothing is selected", async () => {
    const { root, field } = await setup({ defaultValue: "hello world" });
    fakeTimers();
    root.pointerDown(31, 10, touch);
    // Within half a line it is still a tap.
    expect(root.pointerMove(36, 12)).toBe(true);
    expect(root.pointerMove(31, 60)).toBe(false);
    vi.advanceTimersByTime(LONG_PRESS * 2);
    root.pointerUp(31, 60);
    expect(field.editing()).toBe(false);
    expect(field.selection()).toEqual({ anchor: 11, focus: 11 });
  });

  test("a canceled touch does nothing", async () => {
    const { root, field } = await setup({ defaultValue: "hello" });
    root.pointerDown(21, 10, touch);
    root.pointerUp(21, 10, { canceled: true });
    expect(field.editing()).toBe(false);
  });

  test("a handle drags its end; the other end stays", async () => {
    const { root, field } = await setup({ defaultValue: "hello big world" });
    root.click(73, 10, { ...touch, clicks: 2 });
    expect(field.selection()).toEqual({ anchor: 6, focus: 9 });
    // The end handle, at x 90: drag it to the end of the text.
    root.pointerDown(93, 20, touch);
    root.pointerMove(150, 20);
    expect(field.selection()).toEqual({ anchor: 6, focus: 15 });
    root.pointerUp(150, 20);
    // The start handle, at x 60: drag it to the start.
    root.pointerDown(58, 20, touch);
    root.pointerMove(0, 20);
    root.pointerUp(0, 20);
    expect(field.selection()).toEqual({ anchor: 15, focus: 0 });
  });

  test("the view draws a knob under each end, and a key hides them", async () => {
    const { root, host, field } = await setup({ defaultValue: "hello world", caretColor: "#ff0000ff" });
    root.click(81, 10, { ...touch, clicks: 2 });
    const knobs = () => [...root.walk()].filter((n) => n.kind === "box" && n.props.radius !== undefined && n.props.color === "#ff0000ff");
    expect(knobs().map((n) => n.props.x)).toEqual([60 - 8, 110 - 8]);
    host.keyDown("ArrowLeft", { shift: true });
    expect(field.handles()).toBeNull();
    expect(knobs()).toHaveLength(0);
  });

  test("a disabled field takes no press", async () => {
    const { root, field } = await setup({ defaultValue: "hello", disabled: true });
    expect(root.pointerDown(21, 10, touch)).toBe(false);
    root.pointerUp(21, 10);
    expect(field.editing()).toBe(false);
  });
});
