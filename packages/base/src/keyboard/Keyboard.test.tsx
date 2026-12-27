import { flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { mount, type TestHost } from "@tv-ui/adapter-test";
import { actionKey, chars, qwertyLayout, symbolsLayout, symbolsMoreLayout, type KeyboardLayout } from "@tv-ui/core";
import { alphanumericGridLayout as coreGrid } from "@tv-ui/core/keyboard-layouts";
import { space } from "@tv-ui/core/icons";
import { alphanumericGridLayout, vietnameseLayout } from "@tv-ui/base/keyboard/layouts";
import { keyIcon, withKeyIcons } from "@tv-ui/base/keyboard/icons";
import { HostList } from "../host";
import { Input } from "../input";
import { Keyboard, createKeyboardTarget, type KeyboardProps } from "./Keyboard";

// Rows of different lengths and keys of different widths (see the core tests for the geometry).
const uneven: KeyboardLayout = {
  id: "abc",
  name: "Uneven",
  rows: [
    chars("abcdef"),
    chars("ghij"),
    [actionKey({ type: "shift" }, 1.5), ...chars("k"), actionKey({ type: "backspace" }, 2)],
    [actionKey({ type: "space" }, 4), ...chars("x")],
  ],
};
const look = { keyWidth: 100, keyHeight: 80, gap: 10 };

const tick = async () => {
  await Promise.resolve();
  await Promise.resolve();
  flush();
};
const focusedLabel = (host: TestHost) => host.focused()?.label;
/** Right until the key that says `label`. */
function walkRight(host: TestHost, label: string) {
  for (let i = 0; i < 12 && focusedLabel(host) !== label; i++) host.key("right");
  expect(focusedLabel(host)).toBe(label);
}

async function setup(props: Partial<KeyboardProps> = {}) {
  const mounted = await mount(() => <Keyboard autofocus look={look} {...props} />);
  await tick();
  return mounted;
}

test("the keys take focus, the first on mount; each says what it types", async () => {
  const { host } = await setup({ layouts: [uneven] });
  expect(focusedLabel(host)).toBe("a");
  host.key("right");
  expect(focusedLabel(host)).toBe("b");
});

test("Up and Down go to the key under the focused key's center, and the opposite arrow back to where it came from", async () => {
  const { host } = await setup({ layouts: [uneven] });
  // a → g (the shorter row is centered), → Shift, → Space.
  host.key("down");
  expect(focusedLabel(host)).toBe("g");
  host.key("right");
  host.key("right");
  host.key("right");
  expect(focusedLabel(host)).toBe("j");
  host.key("down");
  expect(focusedLabel(host)).toBe("Delete");
  // Down from Delete lands on the space bar, under Delete's center; Up from there comes back the way
  // the focus went, to Delete, not to the key over the space bar's center (k).
  host.key("down");
  expect(focusedLabel(host)).toBe("Space");
  host.key("up");
  expect(focusedLabel(host)).toBe("Delete");
  host.key("up");
  expect(focusedLabel(host)).toBe("j");
});

test("Left and Right stop at a row's ends and let the key go on; wrap goes round", async () => {
  const onEdge = vi.fn();
  const { host } = await mount(() => (
    <HostList orientation="vertical" onSelectedChange={onEdge}>
      <Keyboard autofocus look={look} layouts={[uneven]} />
    </HostList>
  ));
  await tick();
  expect(focusedLabel(host)).toBe("a");
  // Left at the start: not consumed by the keyboard; nothing to its left.
  expect(host.key("left")).toBe(false);
  expect(focusedLabel(host)).toBe("a");
  // Up from the top row leaves the keyboard: the list above hears it.
  expect(host.key("up")).toBe(false);

  const wrapped = await setup({ layouts: [uneven], wrap: true });
  wrapped.host.key("left");
  expect(focusedLabel(wrapped.host)).toBe("f");
  wrapped.host.key("right");
  expect(focusedLabel(wrapped.host)).toBe("a");
});

test("standalone: keys edit its own value, Shift types one capital, Caps lock all", async () => {
  const onValueChange = vi.fn();
  const onInput = vi.fn();
  const onSubmit = vi.fn();
  const { host } = await setup({ onValueChange, onInput, onSubmit });
  // QWERTY: row 0 numbers, row 1 q…, row 2 Caps a…, row 3 Shift z… Delete, row 4 ?123 < Space > Clear Done.
  host.key("enter"); // 1
  host.key("down");
  host.key("enter"); // q
  expect(onValueChange).toHaveBeenLastCalledWith("1q");
  expect(onInput).toHaveBeenLastCalledWith("q");
  host.key("down");
  host.key("down");
  expect(focusedLabel(host)).toBe("Shift, off");
  host.key("enter");
  expect(focusedLabel(host)).toBe("Shift, on");
  expect(host.spoken).toContain("Shift, on");
  host.key("right");
  expect(focusedLabel(host)).toBe("Z");
  host.key("enter");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("1qZz");
  // Up from z (half a key right of a) goes to s: z's center is on the line between a and s, and
  // the right one wins the tie.
  host.key("up");
  expect(focusedLabel(host)).toBe("s");
  host.key("left");
  host.key("left");
  expect(focusedLabel(host)).toBe("Caps lock, off");
  host.key("enter");
  host.key("right");
  host.key("enter");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("1qZzAA");
  // From a: down to z, then to the space bar under it.
  host.key("down");
  host.key("down");
  expect(focusedLabel(host)).toBe("Space");
  walkRight(host, "Done");
  host.key("enter");
  expect(onSubmit).toHaveBeenCalledWith("1qZzAA");
});

test("a layout switch keeps focus where it was and says the new layout", async () => {
  const onLayoutChange = vi.fn();
  const { host } = await setup({ onLayoutChange });
  for (let i = 0; i < 4; i++) host.key("down");
  expect(focusedLabel(host)).toBe("Numbers and symbols");
  host.key("enter");
  await tick();
  expect(onLayoutChange).toHaveBeenCalledWith("123");
  expect(host.spoken).toContain("Numbers and symbols");
  // ABC is where ?123 was.
  expect(focusedLabel(host)).toBe("Letters");
  host.key("up");
  // On the first symbols page the key above is #+=.
  expect(focusedLabel(host)).toBe("More symbols");
  host.key("enter");
  await tick();
  expect(focusedLabel(host)).toBe("Numbers and symbols");
  host.key("right");
  expect(focusedLabel(host)).toBe("…");
  // Back to the letters from the bottom-left key: ?123 is in its place.
  host.key("left");
  host.key("down");
  host.key("enter"); // ABC
  await tick();
  expect(focusedLabel(host)).toBe("Numbers and symbols");
});

test("a new set of layouts (another language) keeps focus at the same place", async () => {
  const [layouts, setLayouts] = (await import("solid-js")).createSignal<readonly KeyboardLayout[]>([qwertyLayout, symbolsLayout, symbolsMoreLayout]);
  const { host } = await mount(() => <Keyboard autofocus look={look} layouts={layouts()} />);
  await tick();
  host.key("down");
  host.key("right");
  host.key("right");
  expect(focusedLabel(host)).toBe("e");
  setLayouts([vietnameseLayout, symbolsLayout, symbolsMoreLayout]);
  await tick();
  // The Vietnamese layout has no number row: its first row (ă â đ ê ô ơ ư) is where 1…0 were, and
  // the five tone keys, centered, sit where q…p were. e's center is nearest the first tone key.
  expect(focusedLabel(host)).toBe("Sắc tone");
});

test("bound to an Input: insert, Delete, the caret keys, Clear and Done edit the Input", async () => {
  const onValueChange = vi.fn();
  const onSubmit = vi.fn();
  const kb = (() => {
    let target!: ReturnType<typeof createKeyboardTarget>;
    return {
      App: () => {
        target = createKeyboardTarget();
        return (
          <HostList orientation="vertical">
            <Input label="Name" defaultValue="ad" onValueChange={onValueChange} onSubmit={onSubmit} extensions={[target.input]} />
            <Keyboard autofocus look={look} target={target} />
          </HostList>
        );
      },
      target: () => target,
    };
  })();
  const { host, root } = await mount(() => <kb.App />);
  await tick();
  const input = root.children[0]!;
  expect(focusedLabel(host)).toBe("1");
  host.key("down");
  host.key("down");
  host.key("right");
  expect(focusedLabel(host)).toBe("a");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("ada", "ada");
  // Left moves the caret; the next key types before the last a. Down from a goes to z (a's center
  // is on the line between Shift and z: the right one), then to the space bar under z.
  host.key("down");
  expect(focusedLabel(host)).toBe("z");
  host.key("down");
  expect(focusedLabel(host)).toBe("Space");
  host.key("left");
  expect(focusedLabel(host)).toBe("Move left");
  host.key("enter");
  host.key("up");
  host.key("up");
  walkRight(host, "d");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("adda", "adda");
  // The bound field draws its caret while a key has focus.
  expect(input.find((n) => n.kind === "box" && n.get("width") === 3)?.get("alpha")).toBe(1);
  // Delete removes the character before the caret.
  host.key("down");
  walkRight(host, "Delete");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("ada", "ada");
  host.key("down");
  expect(focusedLabel(host)).toBe("Done");
  host.key("enter");
  expect(onSubmit).toHaveBeenCalledWith("ada");
  host.key("left");
  expect(focusedLabel(host)).toBe("Clear");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("", "");
});

test("with two Inputs, the keys edit the one that had focus last", async () => {
  const first = vi.fn();
  const second = vi.fn();
  const { host, root } = await mount(() => {
    const target = createKeyboardTarget();
    return (
      <HostList orientation="vertical">
        <Input label="First" onValueChange={first} extensions={[target.input]} />
        <Input label="Second" onValueChange={second} extensions={[target.input]} />
        <Keyboard look={look} target={target} />
      </HostList>
    );
  });
  await tick();
  root.children[1]!.focus();
  root.children[2]!.focus();
  await tick();
  expect(focusedLabel(host)).toBe("1");
  host.key("enter");
  expect(second).toHaveBeenLastCalledWith("1", "1");
  expect(first).not.toHaveBeenCalled();
});

test("onKey hears every key first and can take it; Vietnamese tones mark the word", async () => {
  const onValueChange = vi.fn();
  const onKey = vi.fn((key) => key.action.type === "char" && key.action.text === "đ");
  const { host } = await setup({ layouts: [vietnameseLayout], onKey, onValueChange, defaultValue: "hoa" });
  // Row 0: ă â đ ê ô ơ ư. đ is taken by onKey: nothing is typed.
  host.key("right");
  host.key("right");
  host.key("enter");
  expect(onKey).toHaveBeenCalled();
  expect(onValueChange).not.toHaveBeenCalled();
  // Row 1: the tones; Up and Down between rows of 7 and 5 keys.
  host.key("down");
  expect(focusedLabel(host)).toBe("Huyền tone");
  host.key("left");
  expect(focusedLabel(host)).toBe("Sắc tone");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("hóa");
  host.key("right");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("hòa");
});

test("bound: a tone on a word in an Input leaves the caret at the word's end", async () => {
  const onValueChange = vi.fn();
  const { host } = await mount(() => {
    const target = createKeyboardTarget();
    return (
      <HostList orientation="vertical">
        <Input label="Title" defaultValue="hoa" onValueChange={onValueChange} extensions={[target.input]} />
        <Keyboard autofocus look={look} target={target} layouts={[vietnameseLayout]} />
      </HostList>
    );
  });
  await tick();
  // ă → the first tone key (sắc), with no flush in between: the next key must type after the word.
  host.key("down");
  host.key("enter");
  host.key("down");
  host.key("down");
  // á is under the line between e and r: r, then d under it.
  expect(focusedLabel(host)).toBe("d");
  host.key("left");
  expect(focusedLabel(host)).toBe("s");
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith("hóas", "hóas");
});

test("disabled keys ignore OK", async () => {
  const onValueChange = vi.fn();
  const { root } = await setup({ disabled: true, onValueChange });
  const key = root.find((n) => n.label === "q")!;
  expect(key.disabled).toBe(true);
  key.press();
  expect(onValueChange).not.toHaveBeenCalled();
});

test("icons are opt-in: keyIcon, or a layout made with withKeyIcons, draws them; else the label", async () => {
  const withIcon: KeyboardLayout = { id: "i", name: "i", rows: [[...chars("a"), { ...actionKey({ type: "space" }, 2), icon: space }]] };
  const spaceKey = (root: Awaited<ReturnType<typeof mount>>["root"]) => root.find((n) => n.kind === "focusable" && n.label === "Space")!;
  // No renderer: the label.
  const plain = await mount(() => <Keyboard look={{ fontSize: 30 }} layouts={[withIcon]} />);
  expect(spaceKey(plain.root).find((n) => n.kind === "image")).toBeUndefined();
  expect(spaceKey(plain.root).find((n) => n.kind === "text")!.text).toBe("Space");
  // keyIcon as a prop: an Icon at fontSize, in the text color.
  const prop = await mount(() => <Keyboard look={{ fontSize: 30, textColor: "#123456ff" }} keyIcon={keyIcon} layouts={[withIcon]} />);
  const image = spaceKey(prop.root).find((n) => n.kind === "image")!;
  expect(image.props.width).toBe(30);
  expect(image.props.color).toBe("#123456ff");
  expect(spaceKey(prop.root).find((n) => n.kind === "text")).toBeUndefined();
  // A layout that brings its own: withKeyIcons, and the grid of @tv-ui/base/keyboard/layouts.
  const own = await mount(() => <Keyboard layouts={[withKeyIcons(withIcon)]} />);
  expect(spaceKey(own.root).find((n) => n.kind === "image")).toBeDefined();
  for (const layout of [alphanumericGridLayout, coreGrid]) {
    const { root } = await mount(() => <Keyboard layouts={[layout]} />);
    const icons = ["Shift, off", "Space", "Delete"].filter((label) => root.find((n) => n.kind === "focusable" && n.label === label)!.find((n) => n.kind === "image"));
    // The core layout is data only: with no renderer its keys show their labels.
    expect(icons).toHaveLength(layout === coreGrid ? 0 : 3);
  }
});

test("tone keys: their mark on a dotted circle, as large as a letter key's text, or the look's toneFontSize", async () => {
  const texts = (root: Awaited<ReturnType<typeof mount>>["root"], label: string) => root.find((n) => n.kind === "focusable" && n.label === label)!.find((n) => n.kind === "text")!;
  const plain = await mount(() => <Keyboard look={{ fontSize: 40, actionFontSize: 32 }} layouts={[vietnameseLayout]} />);
  const tones = ["Sắc tone", "Huyền tone", "Hỏi tone", "Ngã tone", "Nặng tone"];
  expect(tones.map((l) => texts(plain.root, l).props.children)).toEqual(["\u25cc\u0301", "\u25cc\u0300", "\u25cc\u0309", "\u25cc\u0303", "\u25cc\u0323"]);
  for (const l of tones) expect(texts(plain.root, l).props.fontSize).toBe(40);
  expect(texts(plain.root, "Delete").props.fontSize).toBe(32);
  expect(texts(plain.root, "a").props.fontSize).toBe(40);
  const set = await mount(() => <Keyboard look={{ fontSize: 40, toneFontSize: 20 }} layouts={[vietnameseLayout]} />);
  for (const l of tones) expect(texts(set.root, l).props.fontSize).toBe(20);
});
