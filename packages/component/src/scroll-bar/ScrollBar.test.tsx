import { expect, test } from "vitest";
import { flush } from "solid-js";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import type { HostScroll, HostScrollBarInput } from "@tv-ui/base";
import { ThemeProvider, darkTheme, lightTheme } from "@tv-ui/component";
import { ScrollBar, scrollBar } from ".";

function scrollHost() {
  const host = createTestHost();
  const bars: HostScrollBarInput[] = [];
  const scroll: HostScroll = {
    watch: (_n, _o, onChange) => (onChange({ content: 3000, viewport: 1000, offset: 0 }), () => {}),
    scrollTo: () => {},
    wheel: () => () => {},
    bar: (_n, _o, input) => (bars.push(input), () => {}),
    pointerActive: () => true,
  };
  host.scroll = scroll;
  return { host, bars };
}

const look = (root: TestNode) => {
  const [track, thumb] = root.children as [TestNode, TestNode];
  return { track: track.get("color"), thumb: thumb.get("color"), width: thumb.props.width };
};

test("the dark theme: a muted track, a mutedForeground thumb that turns foreground under the pointer and while it drags; never wider", async () => {
  const { host, bars } = scrollHost();
  const { root } = await mount(() => <ScrollBar target={{} as never} height={900} />, host);
  expect(look(root)).toEqual({ track: darkTheme.colors.muted, thumb: darkTheme.colors.mutedForeground, width: 5 });
  expect(root.props.width).toBe(16);
  bars[0]!.hover(true);
  flush();
  expect(look(root)).toEqual({ track: darkTheme.colors.muted, thumb: darkTheme.colors.foreground, width: 5 });
  bars[0]!.down(100);
  flush();
  expect(look(root)).toEqual({ track: darkTheme.colors.muted, thumb: darkTheme.colors.foreground, width: 5 });
  bars[0]!.up();
  bars[0]!.hover(false);
  flush();
  expect(look(root)).toEqual({ track: darkTheme.colors.muted, thumb: darkTheme.colors.mutedForeground, width: 5 });
  expect(root.props.transition.alpha).toEqual({ duration: darkTheme.motion.duration, easing: darkTheme.motion.easing });
});

test("the light theme, and the theme's scrollBar tokens", async () => {
  const { host, bars } = scrollHost();
  const { root } = await mount(
    () => (
      <ThemeProvider theme={lightTheme}>
        <ScrollBar target={{} as never} height={900} />
      </ThemeProvider>
    ),
    host,
  );
  expect(look(root)).toEqual({ track: lightTheme.colors.muted, thumb: lightTheme.colors.mutedForeground, width: 5 });

  const custom = { ...darkTheme, scrollBar: { thickness: 4, hitThickness: 12, track: "#111111ff", thumb: "#999999ff", thumbActive: "#aaaaaaff", thumbPressed: "#ccccccff" } } as const;
  const { root: other } = await mount(
    () => (
      <ThemeProvider theme={custom}>
        {scrollBar()({ target: () => ({}) as never, orientation: "vertical", x: 0, y: 0, width: 1920, height: 1080 })}
      </ThemeProvider>
    ),
    host,
  );
  expect(look(other)).toEqual({ track: "#111111ff", thumb: "#999999ff", width: 4 });
  expect([other.props.x, other.props.width]).toEqual([1908, 12]);
  const input = bars.at(-1)!;
  input.hover(true);
  flush();
  expect(look(other)).toEqual({ track: "#111111ff", thumb: "#aaaaaaff", width: 4 });
  input.down(100);
  flush();
  expect(look(other)).toEqual({ track: "#111111ff", thumb: "#ccccccff", width: 4 });
});
