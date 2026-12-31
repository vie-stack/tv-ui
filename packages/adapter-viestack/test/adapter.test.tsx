import { describe, expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { hoverTint, PRESS_DELAY, PRESS_FADE } from "@tv-ui/core";
import { addFontFace, Box, Focusable, HOVER_TINT, HostImage, Image, List, Text, Button, Icon, usePointer, type HostLayout } from "@tv-ui/base";
import { Checkbox, Radio, RadioGroup, Switch, ThemeProvider, darkTheme, lightTheme, useTheme } from "@tv-ui/component";
import { toRgba, type Node } from "@js-stack/renderer";
import { kitChildren, metaOf } from "../src";
import { internalOf } from "../src/kit";
import { Card } from "@tv-ui/block/card";
import { truncate } from "../src/truncate";
import { touch } from "../src/touch";
import { liveTheme } from "@tv-ui/component/theme/live";
import { mount } from "./harness";
import { image } from "../src/image";
import { liveViewport } from "../src/live-viewport";

const key = (k: string) => ({ key: k, shift: false, ctrl: false, alt: false, meta: false, repeat: false });

describe("adapter-viestack", () => {
  test("an outer ring is a node outside the box: offset + width past each edge, its corners following, no layout change", async () => {
    const ring = { width: 4, color: "#3b82f6ff" as const, offset: 3 };
    const { adapter, root, dispose } = await mount(() => (
      <List gap={20} height={100}>
        <Button label="A" width={200} height={100} style={{ radius: 12, border: { ...ring, width: 0 }, $focus: { border: ring } }} />
        <Button label="B" width={200} height={100} style={{ radius: 12, border: { ...ring, width: 0 }, $focus: { border: ring } }} />
      </List>
    ));
    const [a, b] = kitChildren(root) as [Node & { ring: Node | null }, Node];
    adapter.focus(root);
    flush();
    adapter.flushLayout();
    const r = a.ring!;
    expect(r.parent).toBe(a);
    expect([r._x, r._y, r._w, r._h, r._radius, r._borderWidth, r.hidden]).toEqual([-7, -7, 214, 114, 19, 4, false]);
    // The box keeps its own border off, its size, and its neighbour's place; the ring is no kit child.
    expect([a._borderWidth, a._w, b._x + b._lx]).toEqual([0, 200, 220]);
    expect(kitChildren(a).filter((c) => metaOf(c))).toHaveLength(0);
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect(r.hidden).toBe(true);
    dispose();
  });

  test("a rail past the stage's end scrolls its content to the focused card, and stops where the end mirrors its inset", async () => {
    const { adapter, root, dispose } = await mount(() => (
      <List x={64} gap={20}>
        {Array.from({ length: 10 }, (_, i) => (
          <Button label={`Card ${i}`} width={300} height={100} />
        ))}
      </List>
    ));
    const content = metaOf(root)!.content!;
    // Ten cards of 300 and nine gaps of 20: the list takes its content's size.
    expect(root._w).toBe(3180);
    adapter.focus(root);
    flush();
    expect(content._x).toBe(0);
    adapter.keyDown(key("ArrowRight"));
    flush();
    // `auto`: the focused card where the first one starts.
    expect(content._x).toBe(-320);
    for (let i = 0; i < 9; i++) adapter.keyDown(key("ArrowRight"));
    flush();
    // At the end: the last card ends 64 before the stage's end (1920 - 64 * 2 = 1792 shows).
    expect(content._x).toBe(-(3180 - 1792));
    dispose();
  });

  test("scroll none keeps the content still; edge moves it as little as it takes", async () => {
    const make = (scroll: "none" | "edge") =>
      mount(() => (
        <List width={1000} scroll={scroll}>
          {Array.from({ length: 5 }, (_, i) => (
            <Button label={`${i}`} width={300} height={100} />
          ))}
        </List>
      ));
    const none = await make("none");
    none.adapter.focus(none.root);
    for (let i = 0; i < 4; i++) none.adapter.keyDown(key("ArrowRight"));
    flush();
    expect(metaOf(none.root)!.content!._x).toBe(0);
    none.dispose();
    const edge = await make("edge");
    edge.adapter.focus(edge.root);
    for (let i = 0; i < 4; i++) edge.adapter.keyDown(key("ArrowRight"));
    flush();
    // The fourth card (900 to 1200) ends at the view's end: 200 back. The fifth: 500.
    expect(metaOf(edge.root)!.content!._x).toBe(-500);
    edge.dispose();
  });

  test("onLayout reports the width a grow box got", async () => {
    const seen: HostLayout[] = [];
    const { dispose } = await mount(() => (
      <Box direction="row" width={500} height={50}>
        <Box width={100} height={50} />
        <Box grow={1} height={50} onLayout={(l) => seen.push(l)} />
      </Box>
    ));
    expect(seen.at(-1)).toEqual({ x: 100, y: 0, width: 400, height: 50 });
    dispose();
  });

  test("Text wraps at its width, is white by default, and follows its children", async () => {
    let name = "Ada";
    const { root, dispose } = await mount(() => (
      <Box width={300} height={100}>
        <Text width={200} maxLines={2}>
          {name}
        </Text>
      </Box>
    ));
    const text = kitChildren(root)[0]!;
    expect(text.text).toBe("Ada");
    expect(text._w).toBe(200);
    expect(text._maxLines).toBe(2);
    expect(text._color).toBe(0xffffffff);
    void name;
    dispose();
  });

  test("a cut text is measured again only when its text, width or font changes, not its color, alpha or place", async () => {
    const [color, setColor] = createSignal<`#${string}`>("#ffffffff");
    const [x, setX] = createSignal(0);
    const [title, setTitle] = createSignal("A Charlie Brown Christmas Special");
    const { root, stage, dispose } = await mount(
      () => (
        <Box width={300} height={100}>
          <Text width={200} maxLines={1} color={color()} x={x()}>
            {title()}
          </Text>
        </Box>
      ),
      { extensions: [truncate] },
    );
    const text = kitChildren(root)[0]!;
    expect(text.text).toBe("A Charlie Br…");
    const measure = vi.spyOn(stage, "measureText");
    setColor("#ff0000ff");
    setX(10);
    flush();
    expect(text._color).toBe(0xff0000ff);
    expect(measure).not.toHaveBeenCalled();
    setTitle("Short");
    flush();
    expect(text.text).toBe("Short");
    expect(measure).toHaveBeenCalled();
    dispose();
  });

  test("a text in a weight is drawn, measured and cut in its loaded face, else regular", async () => {
    const family = "MeasureWeight";
    const { adapter, root, stage, dispose } = await mount(
      () => (
        <Box width={300} height={100}>
          <Text fontFamily={family} fontWeight={600} width={200} maxLines={1}>
            A Charlie Brown Christmas Special
          </Text>
        </Box>
      ),
      { extensions: [truncate] },
    );
    const text = kitChildren(root)[0]!;
    // No face of 600 loaded: regular, never a bold the browser would make up.
    expect(text._fontWeight).toBe("normal");
    addFontFace(family, 600);
    const measure = vi.spyOn(stage, "measureText");
    adapter.measureText!("Title", { fontFamily: family, fontWeight: 600 });
    expect(measure).toHaveBeenLastCalledWith("Title", expect.objectContaining({ fontFamily: family, fontWeight: 600 }));
    adapter.measureText!("Body", { fontFamily: family });
    expect(measure).toHaveBeenLastCalledWith("Body", expect.objectContaining({ fontWeight: "normal" }));
    dispose();
    const again = await mount(
      () => (
        <Box width={300} height={100}>
          <Text fontFamily={family} fontWeight={700} width={200} maxLines={1}>
            A Charlie Brown Christmas Special
          </Text>
        </Box>
      ),
      { extensions: [truncate] },
    );
    const bold = kitChildren(again.root)[0]!;
    // 700 has no face: the nearest lighter one, which the cut is measured in too.
    expect(bold._fontWeight).toBe("600");
    const cut = vi.spyOn(again.stage, "measureText");
    again.adapter.measureText!("x", { fontFamily: family, fontWeight: 700 });
    expect(cut).toHaveBeenLastCalledWith("x", expect.objectContaining({ fontWeight: 600 }));
    again.dispose();
  });

  test("leaving a state restores the base look; a border not in the base goes away", async () => {
    const { adapter, root, dispose } = await mount(() => (
      <List width={400} height={100}>
        <Button label="A" width={100} height={100} style={{ color: "#262626ff", $focus: { color: "#3b82f6ff", border: { width: 4, color: "#ffffffff" } } }} />
        <Button label="B" width={100} height={100} />
      </List>
    ));
    const a = kitChildren(root)[0]!;
    adapter.focus(root);
    flush();
    expect(a._borderWidth).toBe(4);
    adapter.keyDown(key("ArrowRight"));
    flush();
    expect(a._color).toBe(0x262626ff);
    expect(a._borderWidth).toBe(0);
    dispose();
  });

  test("a color or size tween lets its node go when it ends, or when a new one replaces it", async () => {
    const [color, setColor] = createSignal<`#${string}`>("#000000ff");
    const [width, setWidth] = createSignal(100);
    const h = await mount(
      () => <Box width={width()} height={100} style={{ color: color() }} transition={{ color: { duration: 100 }, width: { duration: 100 } }} />,
      { animate: true },
    );
    Object.assign(h.stage, { canvas: undefined });
    const internal = internalOf(h.adapter);
    setColor("#ffffffff");
    setWidth(200);
    flush();
    expect(internal.animations()).toBe(2);
    expect(internal.tweened()).toBe(1);
    h.advance(50);
    // A new color while it runs: the old tween ends, the new one holds the node.
    setColor("#ff0000ff");
    flush();
    expect(internal.tweened()).toBe(1);
    h.advance(200);
    expect(internal.animations()).toBe(0);
    expect(toRgba(h.root._color)).toBe(0xff0000ff);
    expect(h.root.w).toBe(200);
    // Nothing holds the node any more (a card unmounted after its focus color would stay held for good).
    expect(internal.tweened()).toBe(0);
    h.dispose();
  });

  test("an image's color tints its picture and never fills the box (an Icon is white by default)", async () => {
    const { root, dispose } = await mount(() => (
      <Box width={300} height={100}>
        <HostImage src="poster.png" width={200} height={100} color="#ff0000ff" />
        <Icon icon={{ body: '<path d="M0 0h24v24H0z"/>' }} size={32} />
      </Box>
    ));
    for (const image of kitChildren(root)) {
      // The box and its picture keep no fill: the renderer draws a node's color under its image.
      expect(image._color).toBe(0);
      for (const picture of image.children) expect(picture._color).toBe(0);
    }
    dispose();
  });

  test("an SVG's canvas is cleared before it is drawn: some web views hand one out with an earlier picture in it", async () => {
    let held = "earlier picture,";
    const drawn: string[] = [];
    const canvas = () => ({
      width: 0,
      height: 0,
      getContext: () => ({ clearRect: () => void (held = ""), drawImage: () => void (held += "svg"), fillRect() {} }),
      toDataURL: () => (drawn.push(held), "data:image/png;base64,a"),
    });
    vi.stubGlobal("document", { createElement: (tag: string) => (tag === "canvas" ? canvas() : null) });
    class Loaded extends EventTarget {
      naturalWidth = 24;
      naturalHeight = 24;
      crossOrigin = "";
      set src(_: string) {
        queueMicrotask(() => this.dispatchEvent(new Event("load")));
      }
    }
    vi.stubGlobal("Image", Loaded);
    try {
      const { settle, dispose } = await mount(() => <HostImage src="cleared.svg" svg width={14} height={12} />);
      await settle();
      expect(drawn).toEqual(["svg"]);
      dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("an SVG is drawn at its box's size times the pixel ratio, never below 1; its picture keeps the box's size", async () => {
    const sizes: [number, number][] = [];
    // A page with only what drawing a bitmap takes: a canvas that records its size.
    const canvas = () => {
      const c = { width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage: () => sizes.push([c.width, c.height]), fillRect() {} }), toDataURL: () => `data:image/png;base64,${c.width}x${c.height}` };
      return c;
    };
    vi.stubGlobal("document", { createElement: (tag: string) => (tag === "canvas" ? canvas() : null) });
    // An image that loads at once, 24 pixels square, as an SVG icon's file is.
    class Loaded extends EventTarget {
      naturalWidth = 24;
      naturalHeight = 24;
      crossOrigin = "";
      set src(_: string) {
        queueMicrotask(() => this.dispatchEvent(new Event("load")));
      }
    }
    vi.stubGlobal("Image", Loaded);
    const draw = async (ratio: number) => {
      vi.stubGlobal("devicePixelRatio", ratio);
      sizes.length = 0;
      const { root, settle, dispose } = await mount(() => <HostImage src="icon.svg" svg width={14} height={12} />);
      await settle();
      const picture = root.children[0]!;
      const result = { canvas: sizes[0], picture: [picture._w, picture._h], src: picture.src };
      dispose();
      return result;
    };
    try {
      expect(await draw(2)).toEqual({ canvas: [28, 24], picture: [14, 12], src: "data:image/png;base64,28x24" });
      expect((await draw(1.5)).canvas).toEqual([21, 18]);
      expect((await draw(0.5)).canvas).toEqual([14, 12]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("an inline SVG drawn once is there at once for the next node that draws it, not loaded again", async () => {
    const canvas = () => ({ width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage() {}, fillRect() {} }), toDataURL: () => "data:image/png;base64,a" });
    vi.stubGlobal("document", { createElement: (tag: string) => (tag === "canvas" ? canvas() : null) });
    let loads = 0;
    class Loaded extends EventTarget {
      naturalWidth = 24;
      naturalHeight = 24;
      crossOrigin = "";
      set src(_: string) {
        loads++;
        queueMicrotask(() => this.dispatchEvent(new Event("load")));
      }
    }
    vi.stubGlobal("Image", Loaded);
    try {
      for (let i = 0; i < 2; i++) {
        const onLoad = vi.fn();
        const { root, settle, dispose } = await mount(() => <HostImage src="data:image/svg+xml,once" svg width={14} height={12} onLoad={onLoad} />);
        await settle();
        expect(root.children[0]!.src).toBe("data:image/png;base64,a");
        expect(onLoad).toHaveBeenCalledExactlyOnceWith({ width: 24, height: 24 });
        expect(loads).toBe(1);
        dispose();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("an SVG is drawn again when the stage takes another pixel ratio (a browser zoom, a pinch), and only then", async () => {
    const sizes: [number, number][] = [];
    const canvas = () => {
      const c = { width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage: () => sizes.push([c.width, c.height]), fillRect() {} }), toDataURL: () => `data:image/png;base64,${c.width}x${c.height}` };
      return c;
    };
    vi.stubGlobal("document", { createElement: (tag: string) => (tag === "canvas" ? canvas() : null) });
    class Loaded extends EventTarget {
      naturalWidth = 24;
      naturalHeight = 24;
      crossOrigin = "";
      set src(_: string) {
        queueMicrotask(() => this.dispatchEvent(new Event("load")));
      }
    }
    vi.stubGlobal("Image", Loaded);
    vi.stubGlobal("devicePixelRatio", 1);
    try {
      const { adapter, root, settle, dispose } = await mount(() => <HostImage src="icon.svg" svg width={14} height={12} />, { extensions: [image, liveViewport] });
      await settle();
      expect(sizes).toEqual([[14, 12]]);
      // The same ratio again (a resize of the window alone): nothing is drawn.
      adapter.setViewport!(1280, 720, { ratio: 1, pixelRatio: 1 });
      await settle();
      expect(sizes).toEqual([[14, 12]]);
      vi.stubGlobal("devicePixelRatio", 2.5);
      adapter.setViewport!(1280, 720, { ratio: 1, pixelRatio: 2.5 });
      await settle();
      expect(sizes).toEqual([[14, 12], [35, 30]]);
      expect(root.children[0]!.src).toBe("data:image/png;base64,35x30");
      dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("a raster picture is downloaded once, by the renderer: no browser load, its fit and events the renderer's", async () => {
    // Every browser load of a file counted: the renderer's decoder is the only one that may fetch it.
    const browserLoads: string[] = [];
    class Counted extends EventTarget {
      naturalWidth = 300;
      naturalHeight = 450;
      crossOrigin = "";
      set src(url: string) {
        browserLoads.push(url);
        queueMicrotask(() => this.dispatchEvent(new Event("load")));
      }
    }
    vi.stubGlobal("Image", Counted);
    try {
      const loads: { width: number; height: number }[] = [];
      const errors: Error[] = [];
      const { root, settle, dispose } = await mount(() => <HostImage src="poster.jpg" fit="contain" width={200} height={200} onLoad={(s) => loads.push(s)} onError={(e) => errors.push(e)} />);
      await settle();
      const picture = root.children[0]!;
      expect(browserLoads).toEqual([]);
      expect([picture.src, picture.fit, picture._w, picture._h]).toEqual(["poster.jpg", "contain", 200, 200]);
      // The renderer tells the load once the picture is drawn, with the file's own size: told once.
      picture.onLoad!(picture, { width: 300, height: 450 });
      picture.onLoad!(picture, { width: 300, height: 450 });
      expect(loads).toEqual([{ width: 300, height: 450 }]);
      dispose();
      // A tint is drawn into a bitmap from the browser's own load: one load, no fetch by the renderer of the file.
      vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => ({ clearRect() {}, drawImage() {}, fillRect() {} }), toDataURL: () => "data:image/png;base64,tinted" }) });
      const tinted = await mount(() => <HostImage src="logo.png" color="#ff0000ff" width={100} height={50} />);
      await tinted.settle();
      expect(browserLoads).toEqual(["logo.png"]);
      expect(tinted.root.children[0]!.src).toBe("data:image/png;base64,tinted");
      tinted.dispose();
      expect(errors).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("a list that ends before the stage's end does not scroll, wherever it starts", async () => {
    // As the search panel's result rows: far from the stage's left, ending before its right.
    const { adapter, root, dispose } = await mount(() => (
      <List x={600} width={1250} gap={20}>
        {Array.from({ length: 4 }, (_, i) => (
          <Button label={`Card ${i}`} width={290} height={100} />
        ))}
      </List>
    ));
    const content = metaOf(root)!.content!;
    adapter.focus(root);
    for (let i = 0; i < 3; i++) adapter.keyDown(key("ArrowRight"));
    flush();
    expect(content._x).toBe(0);
    dispose();
  });

  test("a list cut by a clipping parent scrolls to the parent's end, not the stage's", async () => {
    const { adapter, root, dispose } = await mount(() => (
      <Box x={600} width={1000} height={100} clip>
        <List gap={20}>
          {Array.from({ length: 5 }, (_, i) => (
            <Button label={`Card ${i}`} width={300} height={100} />
          ))}
        </List>
      </Box>
    ));
    const list = kitChildren(root)[0]!;
    adapter.focus(list);
    for (let i = 0; i < 4; i++) adapter.keyDown(key("ArrowRight"));
    flush();
    // Five cards reach 1580; the parent shows 1000 of them.
    expect(metaOf(list)!.content!._x).toBe(-580);
    dispose();
  });
});

describe("adapter-viestack reactivity", () => {
  test("boxes and images read their props in the effects' compute, not their callbacks", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const [size, setSize] = createSignal(100);
    const [src, setSrc] = createSignal("a.png");
    const { dispose, settle } = await mount(() => (
      <Box width={600} height={300}>
        <Box width={size()} height={100} {...{ src: src(), onEvent: {} }} />
        <HostImage src={src()} width={size()} height={100} fit="contain" color={size() > 100 ? "#ff0000ff" : undefined} />
        <Image src={src()} width={size()} tint="#ff0000ff" style={{ radius: 8 }} />
      </Box>
    ));
    setSize(200);
    setSrc("b.png");
    await settle();
    const untracked = warn.mock.calls.map((args) => String(args[0])).filter((m) => m.includes("STRICT_READ_UNTRACKED"));
    warn.mockRestore();
    expect(untracked).toEqual([]);
    dispose();
  });

  test("a card's title and subtitle are one text group: the subtitle never shows alone", async () => {
    const { root, dispose } = await mount(() => (
      <List>
        <Card variant="landscape" item={{ id: 1, title: "Kamen Rider", subtitle: "1971" }} />
      </List>
    ));
    const texts: Node[] = [];
    const walk = (n: Node, group: boolean) => {
      if (n._text) texts.push(n);
      if (n._text) expect([n._text, group]).toEqual([n._text, true]);
      for (const c of n.children) walk(c, group || n.textGroup);
    };
    walk(root, false);
    expect(texts.map((n) => n._text)).toEqual(["Kamen Rider", "1971"]);
    dispose();
  });

  test("a card's artwork re-renders without untracked reads (focus moves, the image changes)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const [image, setImage] = createSignal("a.png");
    const { adapter, root, settle, dispose } = await mount(() => (
      <List>
        <Card item={{ id: 1, title: "A", image: image() }} />
        <Card item={{ id: 2, title: "B", image: "b.png" }} />
      </List>
    ));
    adapter.focus(root);
    await settle();
    adapter.keyDown(key("ArrowRight"));
    await settle();
    setImage("c.png");
    await settle();
    const untracked = warn.mock.calls.map((args) => String(args[0])).filter((m) => m.includes("STRICT_READ_UNTRACKED"));
    warn.mockRestore();
    expect(untracked).toEqual([]);
    dispose();
  });
});

test("a frame subscriber that stops inside its own callback leaves the next one running (a tween ending beside an FPS counter)", async () => {
  const { adapter, advance, dispose } = await mount(() => <Box width={10} height={10} />);
  const frames = adapter.frames!.bind(adapter);
  let first = 0;
  let second = 0;
  const stopFirst = frames(() => {
    first++;
    stopFirst();
  });
  const stopSecond = frames(() => void second++);
  advance(160);
  expect(first).toBe(1);
  expect(second).toBe(10);
  stopSecond();
  advance(32);
  expect(second).toBe(10);
  dispose();
});

test("hovering Switch, Checkbox and Radio keeps the outer row transparent and tints only the control", async () => {
  const c = darkTheme.colors;
  const { adapter, root, dispose } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={darkTheme}>
        <Box width={600} height={300}>
          <Switch label="Autoplay" width={300} height={60} />
          <Checkbox label="Subtitles" y={80} width={300} height={60} />
          <RadioGroup y={160} defaultValue="a">
            <Radio value="a" label="Auto" width={300} height={60} />
          </RadioGroup>
        </Box>
      </ThemeProvider>
    );
  });
  const [sw, cb, group] = kitChildren(root) as [Node, Node, Node];
  const swTrack = kitChildren(sw)[1]!;
  const cbBox = kitChildren(cb)[0]!;
  const radio = kitChildren(group)[0]!;
  const radioCircle = kitChildren(kitChildren(radio)[0]!)[0]!;

  // Switch hover: outer row stays transparent, track tints.
  adapter.pointer.hover(50, 30);
  flush();
  expect(sw._color).toBe(toRgba("#00000000"));
  expect(swTrack._color).toBe(toRgba(hoverTint(c.muted, c.foreground, c.background, HOVER_TINT)));

  // Checkbox hover: outer row stays transparent, square box tints.
  adapter.pointer.hover(50, 110);
  flush();
  expect(swTrack._color).toBe(toRgba(c.muted));
  expect(cb._color).toBe(toRgba("#00000000"));
  expect(cbBox._color).toBe(toRgba(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT)));

  // Radio hover: outer row stays transparent, circle tints.
  adapter.pointer.hover(50, 190);
  flush();
  expect(cbBox._color).toBe(toRgba("#00000000"));
  expect(radio._color).toBe(toRgba("#00000000"));
  expect(radioCircle._color).toBe(toRgba(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT)));

  adapter.pointer.hover(null);
  flush();
  expect(radioCircle._color).toBe(toRgba("#00000000"));
  dispose();
});

test("a finger's press look shows after PRESS_DELAY and eases out over PRESS_FADE; the mouse shows none", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const h = await mount(
    () => (
      <Box width={600} height={300}>
        <Focusable label="A" width={200} height={100} style={{ color: "#000000ff", $active: { color: "#ffffffff" } }} onPress={() => {}} />
      </Box>
    ),
    { animate: true, extensions: [touch] },
  );
  // A drawing stage: the eases run (the headless one jumps to every value).
  Object.assign(h.stage, { canvas: {} });
  const a = kitChildren(h.root)[0]!;
  h.adapter.pointer.down(100, 50, { pointerType: "mouse" });
  vi.advanceTimersByTime(PRESS_DELAY * 2);
  expect(a._color).toBe(0x000000ff);
  h.adapter.pointer.up(100, 50);
  vi.advanceTimersByTime(500);
  h.adapter.pointer.down(100, 50, { pointerType: "touch" });
  flush();
  expect(a._color).toBe(0x000000ff);
  vi.advanceTimersByTime(PRESS_DELAY);
  flush();
  expect(a._color).toBe(0xffffffff);
  h.adapter.pointer.up(100, 50);
  flush();
  h.advance(PRESS_FADE / 2);
  // Half way: between the two, not yet back.
  const r = a._color >>> 24;
  expect(r).toBeGreaterThan(0);
  expect(r).toBeLessThan(255);
  h.advance(PRESS_FADE);
  expect(a._color).toBe(0x000000ff);
  h.dispose();
  vi.useRealTimers();
});

test("a live theme's switch lands a color with a transition at once; the next change of its own eases again", async () => {
  const [light, setLight] = createSignal(false);
  const [on, setOn] = createSignal(false);
  const Fill = () => {
    const c = useTheme().colors;
    return <Box width={100} height={100} color={on() ? c.primary : c.secondary} transition={{ color: { duration: 200 } }} />;
  };
  const h = await mount(
    () => (
      <ThemeProvider theme={liveTheme(() => (light() ? lightTheme : darkTheme))}>
        <Fill />
      </ThemeProvider>
    ),
    { animate: true },
  );
  Object.assign(h.stage, { canvas: {} });
  const color = () => h.root._color;
  setLight(true);
  flush();
  expect(color()).toBe(toRgba(lightTheme.colors.secondary));
  await Promise.resolve();
  setOn(true);
  flush();
  expect(color()).toBe(toRgba(lightTheme.colors.secondary));
  h.advance(100);
  expect(color()).not.toBe(toRgba(lightTheme.colors.primary));
  h.advance(200);
  expect(color()).toBe(toRgba(lightTheme.colors.primary));
  h.dispose();
});
