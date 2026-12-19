import { expect, test } from "vitest";
import { createRoot } from "solid-js";
import { createTestHost, mount } from "@tv-ui/adapter-test";
import { Box, Focusable, Text, useAnnounce, useFocus, usePointer, useHost } from "./index";
import { ThemeProvider, type ThemeTokens } from "../theme";
import { hoverOutline, pressStyle } from "@tv-ui/core";

test("useHost throws a clear message without an adapter", () => {
  createRoot(() => expect(() => useHost()).toThrow(/no adapter/));
});

test("Box and Text render through the adapter with their props", async () => {
  const { root } = await mount(() => (
    <Box direction="row" gap={8} color="#000000ff">
      <Text fontSize={30}>Hello {"world"}</Text>
    </Box>
  ));
  expect(root.kind).toBe("box");
  expect(root.get("direction")).toBe("row");
  const text = root.children[0]!;
  expect(text.kind).toBe("text");
  expect(text.text).toBe("Hello world");
  expect(text.props.fontSize).toBe(30);
});

test("announce, focus and pointer go to the adapter", async () => {
  let say!: ReturnType<typeof useAnnounce>;
  let focus!: ReturnType<typeof useFocus>;
  let target: unknown;
  const { host } = await mount(() => {
    say = useAnnounce();
    focus = useFocus();
    usePointer({ throttle: 50 });
    return <Box ref={(n: unknown) => (target = n)} />;
  });
  say("Loaded");
  expect(host.spoken).toEqual(["Loaded"]);
  expect(host.pointers).toEqual([{ throttle: 50 }]);
  expect(() => focus(target as object)).not.toThrow();
});

test("under usePointer and a theme, a Focusable's style sheet gets the hover look unless it has its own: by default its fill tinted, no ring", async () => {
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff" }, focus: { ringWidth: 4, ringOffset: 3, scale: 1 } } as unknown as ThemeTokens;
  const { root } = await mount(() => {
    // The hover look comes with the pointer: an app without one carries none of its code.
    usePointer();
    return (
      <ThemeProvider theme={theme}>
        <Box>
          <Focusable label="A" style={{ color: "#000000ff", $focus: { color: "#ffffffff" } }} />
          <Focusable label="B" style={{ $hover: { alpha: 0.8 } }} />
          <Focusable label="C" />
          <Focusable label="D" style={{ color: "#00000000" }} />
          <Focusable label="E" style={{ color: "#171717ff", border: { width: 1, color: "#404040ff" } }} />
          <Focusable label="F" style={{ alpha: 1 }} />
        </Box>
      </ThemeProvider>
    );
  });
  const [a, b, c, d, e, f] = root.children;
  // A fill moves 12% toward the foreground; no border is added, so no ring can show. No press look
  // without the adapter's touch extension.
  expect(a!.props.style).toEqual({ color: "#000000ff", $focus: { color: "#ffffffff" }, $hover: { color: "#1f1f1fff" } });
  expect(b!.props.style).toEqual({ $hover: { alpha: 0.8 } });
  expect(c!.props.style).toBeUndefined();
  // A clear fill becomes a faint foreground.
  expect(d!.props.style).toMatchObject({ $hover: { color: "#ffffff1f" } });
  // A frame keeps its border as it is: the fill alone changes.
  expect(e!.props.style).toMatchObject({ border: { width: 1, color: "#404040ff" }, $hover: { color: "#333333ff" } });
  expect((e!.props.style as { $hover: object }).$hover).not.toHaveProperty("border");
  // No fill of its own: a clear base to come back to, and the faint foreground under the pointer.
  expect(f!.props.style).toMatchObject({ color: "#00000000", $hover: { color: "#ffffff1f" } });
});

test("under a theme with focus.hover hoverOutline, the hover look is the hover ring outside a Focusable, or its frame's color", async () => {
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff" }, focus: { ringWidth: 4, ringOffset: 3, scale: 1, hover: hoverOutline } } as unknown as ThemeTokens;
  const { root } = await mount(() => {
    usePointer();
    return (
      <ThemeProvider theme={theme}>
        <Box>
          <Focusable label="A" style={{ color: "#000000ff", $focus: { color: "#ffffffff" } }} />
          <Focusable label="E" style={{ color: "#171717ff", border: { width: 1, color: "#404040ff" } }} />
          <Focusable label="F" style={{ border: { width: 0, color: "#3b82f6ff", offset: 3 }, $focus: { border: { width: 4, color: "#3b82f6ff", offset: 3 } } }} />
        </Box>
      </ThemeProvider>
    );
  });
  const [a, e, f] = root.children;
  // The hover ring: outside the box at the focus ring's offset, half its width, the foreground at 40%;
  // its base value (width 0) takes it off again. The fill does not change.
  const ring = { width: 2, color: "#ffffff66", offset: 3 };
  expect(a!.props.style).toEqual({ color: "#000000ff", border: { ...ring, width: 0 }, $focus: { color: "#ffffffff" }, $hover: { border: ring } });
  // A frame keeps its width and turns muted: nothing thicker, no ring beside it.
  expect(e!.props.style).toMatchObject({ $hover: { border: { width: 1, color: "#a3a3a3ff" } } });
  // An outer ring of its own (the focus ring's base) keeps its base and takes the hover ring.
  expect(f!.props.style).toMatchObject({ border: { width: 0, color: "#3b82f6ff", offset: 3 }, $hover: { border: ring } });
});

test("with the adapter's pressLook (the touch extension), a Focusable's press look tints its fill a step past the hover (or toward colors.pressed), fades by pressAlpha when set, and stays off with its own `$active` or pressTint 0", async () => {
  const host = createTestHost();
  host.pressLook = pressStyle;
  const theme = { colors: { mutedForeground: "#a3a3a3ff", foreground: "#ffffffff", background: "#000000ff", secondary: "#262626ff" }, focus: { ringWidth: 4, ringOffset: 3, scale: 1 } } as unknown as ThemeTokens;
  const faded = { ...theme, focus: { ...theme.focus, pressAlpha: 0.5 } } as ThemeTokens;
  const own = { ...theme, colors: { ...theme.colors, pressed: "#000000ff" } } as ThemeTokens;
  const off = { ...theme, focus: { ...theme.focus, pressTint: 0 } } as ThemeTokens;
  const { root } = await mount(() => {
    usePointer();
    return (
      <Box>
        <ThemeProvider theme={theme}>
          <Box>
            <Focusable label="A" style={{ alpha: 0.8, $focus: { color: "#ffffffff" } }} />
            <Focusable label="B" style={{ color: "#000000ff" }} />
            <Focusable label="C" style={{ $hover: {}, $active: { color: "#111111ff" } }} />
            <Focusable label="D" style={{ color: "#ffffffff" }} />
            <Focusable label="E" style={{ color: "#000000ff", $active: {} }} />
          </Box>
        </ThemeProvider>
        <ThemeProvider theme={faded}>
          <Focusable label="F" alpha={0.6} style={{ color: "#000000ff" }} />
        </ThemeProvider>
        <ThemeProvider theme={own}>
          <Focusable label="G" style={{ color: "#ffffffff" }} />
        </ThemeProvider>
        <ThemeProvider theme={off}>
          <Focusable label="H" style={{ color: "#000000ff" }} />
        </ThemeProvider>
      </Box>
    );
  }, host);
  const [a, b, c, d, e] = root.children[0]!.children;
  // No fill of its own (a nav item, a ghost button): a clear base, a faint foreground pressed.
  expect(a!.props.style).toMatchObject({ alpha: 0.8, color: "#00000000", $active: { color: "#ffffff3d" } });
  expect(a!.props.style.$active.alpha).toBeUndefined();
  // A dark fill lightens 24% toward the foreground, a light one darkens toward the background.
  expect(b!.props.style).toMatchObject({ color: "#000000ff", $active: { color: "#3d3d3dff" } });
  expect(d!.props.style).toMatchObject({ color: "#ffffffff", $active: { color: "#c2c2c2ff" } });
  expect(c!.props.style).toEqual({ $hover: {}, $active: { color: "#111111ff" } });
  expect(e!.props.style.$active).toEqual({});
  const [f, g, h] = [root.children[1]!, root.children[2]!, root.children[3]!];
  expect(f!.props.style).toMatchObject({ alpha: 0.6, $active: { alpha: 0.3, color: "#3d3d3dff" } });
  expect(g!.props.style).toMatchObject({ $active: { color: "#c2c2c2ff" } });
  expect(h!.props.style.$active).toBeUndefined();
});
