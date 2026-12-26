import { createSignal } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { externalTarget, isEditingText, openTextInput } from "./dom";
import { desktopAdapter } from "./desktop";
import type { HostAdapter } from "./types";

const origDocument = globalThis.document;

afterEach(() => {
  Object.defineProperty(globalThis, "document", { value: origDocument, configurable: true, writable: true });
});

test("externalTarget takes a selector or a function and never ignores tv-ui's hidden text input", () => {
  const canvas = { tagName: "CANVAS", hasAttribute: () => false, closest: () => null } as unknown as EventTarget;
  const body = { tagName: "BODY", hasAttribute: () => false, closest: () => null } as unknown as EventTarget;
  const editor = {
    tagName: "DIV",
    hasAttribute: () => false,
    closest: (sel: string) => (sel === "[data-tv-ui-ignore]" || sel === ".code-pane" ? {} : null),
  } as unknown as EventTarget;
  const hiddenInput = {
    tagName: "INPUT",
    hasAttribute: (name: string) => name === "data-tv-ui-text-input",
    closest: () => null,
  } as unknown as EventTarget;

  expect(externalTarget()(canvas)).toBe(false);
  expect(externalTarget()(body)).toBe(false);
  expect(externalTarget()(hiddenInput)).toBe(false);
  expect(externalTarget()(editor)).toBe(true);
  expect(externalTarget(".code-pane")(editor)).toBe(true);
  expect(externalTarget(".code-pane")(canvas)).toBe(false);
  expect(externalTarget((t) => t === editor)(editor)).toBe(true);
});

test("externalTarget's keys stand in for the document and leave out external elements' keys", () => {
  const doc = new EventTarget();
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true, writable: true });
  const { keys } = externalTarget((t) => (t as { editor?: boolean }).editor === true);
  const heard = vi.fn();
  keys.addEventListener("keydown", heard);
  const key = (target: object) => {
    const e = new Event("keydown");
    Object.defineProperty(e, "target", { value: target });
    doc.dispatchEvent(e);
  };
  key({ editor: true });
  expect(heard).not.toHaveBeenCalled();
  key({});
  expect(heard).toHaveBeenCalledTimes(1);
  keys.removeEventListener("keydown", heard);
  key({});
  expect(heard).toHaveBeenCalledTimes(1);
});

test("desktop: the hidden input follows the caret in page pixels, and isEditingText reads the page's focus", async () => {
  const attrs = new Map<string, string>();
  const style: Record<string, string> = {};
  const doc: { activeElement: unknown } & Record<string, unknown> = {
    activeElement: null,
    body: { appendChild: vi.fn() },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const el = {
    tagName: "INPUT",
    style,
    value: "",
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    hasAttribute: (k: string) => attrs.has(k),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    focus: () => void (doc.activeElement = el),
    blur: () => void (doc.activeElement = null),
    remove: vi.fn(),
    setSelectionRange: vi.fn(),
  };
  doc.createElement = () => el;
  Object.defineProperty(globalThis, "document", { value: doc, configurable: true, writable: true });
  vi.stubGlobal("innerWidth", 960);
  vi.stubGlobal("innerHeight", 540);

  let caret = { x: 20, y: 10, width: 2, height: 24 };
  let focused: object | null = null;
  const { adapter } = desktopAdapter({ FocusScope: () => null, openTextInput } as unknown as HostAdapter, {
    holdCursor() {},
    focused: () => focused as never,
    bounds: () => ({ x: 80, y: 190, width: 400, height: 60 }),
    toPage: (r) => ({ x: r.x * 0.5 + 10, y: r.y * 0.5 + 20, width: r.width * 0.5, height: r.height * 0.5 }),
    parent: () => null,
    keys: () => () => {},
  });
  expect(isEditingText()).toBe(false);
  const handle = adapter.openTextInput({ value: "hi", selectionStart: 2, selectionEnd: 2, rect: () => caret, onInput: vi.fn() })!;
  expect(isEditingText()).toBe(true);
  // A click opens the field before its focus is told.
  focused = {};
  await Promise.resolve();
  expect(style).toMatchObject({ left: "60px", top: "120px", height: "12px" });

  caret = { ...caret, x: 220 };
  handle.update("hello", 5, 5);
  await Promise.resolve();
  expect(style.left).toBe("160px");

  // Never outside the window.
  caret = { ...caret, x: 5000 };
  handle.update("hello!", 6, 6);
  await Promise.resolve();
  expect(style.left).toBe("959px");

  handle.close();
  expect(isEditingText()).toBe(false);
  vi.unstubAllGlobals();
});

test("a text entry closed while an input method still builds a word gives that word first", () => {
  const listeners = new Map<string, () => void>();
  const el = {
    style: {}, value: "", selectionStart: 5, selectionEnd: 5,
    enterKeyHint: "",
    setAttribute() {}, setSelectionRange() {}, focus() {}, blur() {}, remove() {}, removeEventListener() {},
    addEventListener: (type: string, f: () => void) => void listeners.set(type, f),
  };
  const document = { createElement: () => el, body: { appendChild() {} }, addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(globalThis, "document", { value: document, configurable: true, writable: true });
  const onInput = vi.fn();
  const handle = openTextInput({ value: "", selectionStart: 0, selectionEnd: 0, onInput })!;
  // A phone's keyboard then sends Enter from one line, never a line break.
  expect(el.enterKeyHint).toBe("done");
  listeners.get("compositionstart")!();
  el.value = "hello";
  listeners.get("input")!();
  expect(onInput).toHaveBeenLastCalledWith("hello", 5, 5, true);
  handle.close();
  expect(onInput).toHaveBeenLastCalledWith("hello", 5, 5, false);
  expect(onInput).toHaveBeenCalledTimes(2);

  // What the app does with it is there at once: a Send button's press comes next, in the same event.
  const [text, setText] = createSignal("");
  const compose = () => {
    const open = openTextInput({ value: "", selectionStart: 0, selectionEnd: 0, onInput: (value) => void setText(value) })!;
    listeners.get("compositionstart")!();
    el.value = "Xin chào";
    return open;
  };
  compose().close();
  expect(text()).toBe("Xin chào");

  // A key of a real keyboard ends the word; the text it makes then goes in.
  const open = compose();
  open.update("no", 2, 2);
  expect(el.value).toBe("Xin chào");
  open.commit!();
  open.update("Xin chào!", 9, 9);
  expect(el.value).toBe("Xin chào!");
  open.close();
});
