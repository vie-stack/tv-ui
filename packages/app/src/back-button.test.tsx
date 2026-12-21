import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, Focusable, List, type HostNode } from "@tv-ui/base";
import { ThemeProvider, darkTheme, lightTheme } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { BACK_BUTTON_FILL, BACK_BUTTON_HOVER, BACK_BUTTON_MIN, BACK_BUTTON_SLIDE, BackButton, backButtonRoom, backButtonSide, backOrHome, hideOnScroll, type BackNavigation, type HideOnScroll } from "./back-button";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

const navAt = (depth: number) => {
  const nav = { root: "/app/", depth: () => depth, back: vi.fn(() => true), replace: vi.fn() } satisfies BackNavigation;
  return nav;
};

test("backOrHome goes back a screen while the app added history, else to the first screen in place, never out of the app", () => {
  const inApp = navAt(2);
  backOrHome(inApp);
  expect(inApp.back).toHaveBeenCalledTimes(1);
  expect(inApp.replace).not.toHaveBeenCalled();
  // Opened directly (a deep link, a reload): Home, as the entry the app was opened at.
  const direct = navAt(0);
  backOrHome(direct);
  expect(direct.back).not.toHaveBeenCalled();
  expect(direct.replace).toHaveBeenCalledWith("/app/", 0);
  const other = navAt(0);
  backOrHome(other, "/browse");
  expect(other.replace).toHaveBeenCalledWith("/app/browse", 0);
});

const button = (root: TestNode) => root.find((n) => n.props.label === "Back");

test("a round button at the side inset, at least 44 CSS pixels, black at 45% with a darker hover, out of the remote's way", async () => {
  const nav = navAt(1);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <List width={1920} height={200}>
        <Focusable label="Play" width={200} height={100} autofocus />
        <Focusable label="Trailer" width={200} height={100} />
      </List>
      <BackButton nav={nav} show ratio={0.4} />
    </Box>
  ));
  await settle();
  const b = button(root)!;
  expect(b).toBeDefined();
  // 44 CSS pixels at 0.4 CSS pixels per stage pixel.
  expect(b.props.width).toBe(Math.round(BACK_BUTTON_MIN / 0.4));
  expect(b.props.height).toBe(b.props.width);
  expect(b.props.radius).toBe(b.props.width / 2);
  // In a box at the side inset, which slides it out of the way.
  expect(b.parent!.props.x).toBe(64);
  expect(b.parent!.props.y).toBe(64);
  expect(b.props.style.color).toBe(BACK_BUTTON_FILL);
  expect(b.props.style.$hover.color).toBe(BACK_BUTTON_HOVER);
  // The arrow is an icon, not a character.
  expect(b.find((n) => n.kind === "text")).toBeUndefined();
  // The arrows never reach it.
  expect(host.focused()?.label).toBe("Play");
  host.key("left");
  host.key("up");
  await settle();
  expect(host.focused()?.label).toBe("Play");
  host.key("right");
  host.key("right");
  await settle();
  expect(host.focused()?.label).toBe("Trailer");
  // A press goes back.
  b.props.onPress();
  expect(nav.back).toHaveBeenCalledTimes(1);
});

test("on a TV (show false) it draws nothing; onPress takes the press in place of the navigation", async () => {
  const [show, setShow] = createSignal(false);
  const onPress = vi.fn();
  const { root } = await mount(() => (
    <Box width={1920} height={1080}>
      <BackButton onPress={onPress} show={show()} label="Quay lại" />
    </Box>
  ));
  await settle();
  expect(root.find((n) => n.props.label === "Quay lại")).toBeUndefined();
  setShow(true);
  await settle();
  root.find((n) => n.props.label === "Quay lại")!.props.onPress();
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a live theme recolors it in place: the same node", async () => {
  const [dark, setDark] = createSignal(true);
  const { root } = await mount(() => (
    <ThemeProvider theme={liveTheme(() => (dark() ? darkTheme : lightTheme))}>
      <Box width={1920} height={1080}>
        <BackButton show onPress={() => {}} />
      </Box>
    </ThemeProvider>
  ));
  await settle();
  const before = button(root)!;
  expect(before.props.style.$focus.color).toBe(darkTheme.colors.focus ?? darkTheme.colors.ring);
  setDark(false);
  await settle();
  const after = button(root)!;
  expect(after).toBe(before);
  expect(after.props.style.$focus.color).toBe(lightTheme.colors.focus ?? lightTheme.colors.ring);
  // Over a picture in either theme: the same dark fill.
  expect(after.props.style.color).toBe(BACK_BUTTON_FILL);
});

test("backButtonRoom: where a page's first row starts clear of the button, only where it shows", () => {
  // A 1920 stage at 1 CSS pixel per stage pixel: the inset (64), the button, then spacing.md.
  const side = backButtonSide(darkTheme, 1);
  expect(side).toBeGreaterThanOrEqual(BACK_BUTTON_MIN);
  expect(backButtonRoom(darkTheme, 1920, { ratio: 1, show: true })).toBe(64 + side + darkTheme.spacing.md);
  // A phone's 0.4: 44 CSS pixels.
  expect(backButtonSide(darkTheme, 0.4)).toBe(110);
  // A TV: no button, the page keeps its default.
  expect(backButtonRoom(darkTheme, 1920, { show: false })).toBeUndefined();
});

test("hideOnScroll: hides after a step down past the button, shows after a step up or at the top, and a jitter changes nothing", () => {
  const top = 120;
  const step = 12;
  let s: HideOnScroll = { hidden: false, from: 0 };
  const go = (offset: number) => (s = hideOnScroll(s, offset, top, step)).hidden;
  // Within the button's own height from the top: it stays, however far it moved.
  expect(go(100)).toBe(false);
  expect(go(120)).toBe(false);
  // Past it, a step down from the highest place: it hides.
  expect(go(131)).toBe(false);
  expect(go(132)).toBe(true);
  // Down further, then a jitter up and down less than a step: still hidden.
  expect(go(400)).toBe(true);
  expect(go(392)).toBe(true);
  expect(go(399)).toBe(true);
  // A step up from the lowest place (400): it shows.
  expect(go(388)).toBe(false);
  // A jitter down less than a step from the highest place since (388): still shown.
  expect(go(398)).toBe(false);
  expect(go(395)).toBe(false);
  expect(go(400)).toBe(true);
  // Back at the top: it shows at once.
  expect(go(110)).toBe(false);
});

const newLists = () => ({}) as Record<"page" | "rail" | "other", TestNode>;

test("the button slides up out of the stage and fades while the page beside it scrolls down, and comes back on a scroll up or at the top; hidden it takes no press", async () => {
  const nav = navAt(1);
  const lists = newLists();
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <Box width={1920} height={1080}>
        <List orientation="vertical" width={1920} height={1080} ref={(n: HostNode) => (lists.page = n as TestNode)}>
          <List width={1920} height={200} ref={(n: HostNode) => (lists.rail = n as TestNode)}>
            <Focusable label="Play" width={200} height={100} autofocus />
          </List>
          {/* Rows below, so the page scrolls as far as the steps go. */}
          <Box width={1920} height={2000} />
        </List>
        <BackButton nav={nav} show ratio={1} />
      </Box>
      {/* Elsewhere (a dialog's list): not the page beside the button. */}
      <List orientation="vertical" width={400} height={400} ref={(n: HostNode) => (lists.other = n as TestNode)} />
    </Box>
  ));
  await settle();
  const b = button(root)!;
  const box = b.parent!;
  const { page, rail, other } = lists;
  const side = backButtonSide(darkTheme, 1);
  // The button reads where the page is going once a frame.
  const scrollTo = async (list: TestNode, offset: number) => {
    list.scrollOffset = offset;
    host.notifyScroll(list);
    await settle();
    host.advance(16);
    await settle();
  };
  expect(box.props.transition.y.duration).toBe(BACK_BUTTON_SLIDE);
  // Down within the button's height from the top, then a few pixels past it: nothing yet.
  await scrollTo(page, 64 + side);
  expect(box.props.y).toBe(64);
  await scrollTo(page, 64 + side + 5);
  expect(box.props.y).toBe(64);
  // Down by a step: it slides up out of the stage, faded, and takes no press.
  await scrollTo(page, 400);
  expect(box.props.y).toBe(-side);
  expect(box.props.alpha).toBe(0);
  expect(b.props.disabled).toBe(true);
  // A rail inside the page scrolling sideways moves no page: still hidden.
  await scrollTo(rail, 300);
  expect(box.props.y).toBe(-side);
  // A list that is not the page beside it changes nothing.
  await scrollTo(other, 0);
  expect(box.props.alpha).toBe(0);
  // Up by a step: it comes back.
  await scrollTo(page, 380);
  expect(box.props.y).toBe(64);
  expect(box.props.alpha).toBe(1);
  expect(b.props.disabled).toBe(false);
  // Down again, then to the top: it shows.
  await scrollTo(page, 600);
  // One key sends the page on and back again before a frame (the reveal, then the margins or the nearest
  // row in view): no scroll, and the button stays hidden.
  page.scrollOffset = 662;
  host.notifyScroll(page);
  await settle();
  page.scrollOffset = 600;
  host.notifyScroll(page);
  await settle();
  host.advance(16);
  await settle();
  expect(box.props.alpha).toBe(0);

  expect(box.props.alpha).toBe(0);
  await scrollTo(page, 0);
  expect(box.props.alpha).toBe(1);
  // Under reduced motion it moves at once.
  host.setReducedMotion(true);
  await settle();
  expect(box.props.transition.y.duration).toBe(0);
});

test("a page that gets shorter and holds its end keeps the button hidden: its offset moved up with it, the user did not scroll", async () => {
  const lists = newLists();
  const [rows, setRows] = createSignal(3000);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <List orientation="vertical" width={1920} height={1080} ref={(n: HostNode) => (lists.page = n as TestNode)}>
        <Focusable label="Play" width={200} height={rows()} autofocus />
      </List>
      <BackButton onPress={() => {}} show ratio={1} />
    </Box>
  ));
  await settle();
  const box = button(root)!.parent!;
  const page = lists.page;
  const scrollTo = async (offset: number) => {
    page.scrollOffset = offset;
    host.notifyScroll(page);
    await settle();
    host.advance(16);
    await settle();
  };
  await scrollTo(1900);
  expect(box.props.alpha).toBe(0);
  // Fewer rows (another tab): the page's end moves up to 420 and it holds it there.
  setRows(1500);
  await settle();
  expect(page.scrollMax).toBe(420);
  await scrollTo(420);
  expect(box.props.alpha).toBe(0);
  // A real step up from there shows it.
  await scrollTo(400);
  expect(box.props.alpha).toBe(1);
});

test("a page pulled past its end that springs back keeps the button hidden: overscroll's bounce is no scroll up", async () => {
  const lists = newLists();
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <List orientation="vertical" width={1920} height={1080} ref={(n: HostNode) => (lists.page = n as TestNode)}>
        <Focusable label="Play" width={200} height={3000} autofocus />
      </List>
      <BackButton onPress={() => {}} show ratio={1} />
    </Box>
  ));
  await settle();
  const box = button(root)!.parent!;
  const page = lists.page;
  const scrollTo = async (offset: number) => {
    page.scrollOffset = offset;
    host.notifyScroll(page);
    await settle();
    host.advance(16);
    await settle();
  };
  const end = page.scrollMax;
  await scrollTo(end);
  expect(box.props.alpha).toBe(0);
  // The fling's rubber band past the end and its spring back to it.
  for (const offset of [end + 120, end + 210, end + 150, end + 60, end]) await scrollTo(offset);
  expect(box.props.alpha).toBe(0);
  // A real step up from the end shows it.
  await scrollTo(end - 60);
  expect(box.props.alpha).toBe(1);
});

test("hideOnScroll false keeps it in place", async () => {
  const lists = newLists();
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <List orientation="vertical" width={1920} height={1080} ref={(n: HostNode) => (lists.page = n as TestNode)}>
        <Focusable label="Play" width={200} height={100} autofocus />
      </List>
      <BackButton onPress={() => {}} show ratio={1} hideOnScroll={false} />
    </Box>
  ));
  await settle();
  lists.page.scrollOffset = 800;
  host.notifyScroll(lists.page);
  await settle();
  expect(button(root)!.parent!.props.alpha).toBe(1);
});
