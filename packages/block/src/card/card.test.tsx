import { expect, test, vi } from "vitest";
import { flush } from "solid-js";
import { createTestHost, mount, type TestNode } from "@tv-ui/adapter-test";
import { ThemeProvider, IMAGE_RING_OVERLAP, darkTheme, lightTheme, linkHoverColor, pressStyle } from "@tv-ui/component";
import { ContentRail } from "../rail";
import { Artwork, Card, cardHeight, cardLabel, cardSize } from ".";
import { artworkShimmer } from "./shimmer";

const item = { id: 1, title: "Harbor Lights", subtitle: "S1 · E2", image: "poster.jpg", progress: 0.42 };
const focusable = (root: TestNode) => root.find((n) => n.kind === "focusable")!;

test("sizes: posters are 2:3, landscape cards 16:9, square cards 1:1", () => {
  expect(cardSize("poster")).toEqual({ width: 240, height: 360 });
  expect(cardSize("landscape", 320)).toEqual({ width: 320, height: 180 });
  expect(cardSize("square")).toEqual({ width: 160, height: 160 });
  expect(cardSize("square", 120)).toEqual({ width: 120, height: 120 });
  expect(cardHeight(darkTheme, "poster")).toBe(360);
  // The artwork, the title and the subtitle, with a gap between each.
  expect(cardHeight(darkTheme, "landscape")).toBe(225 + 2 * darkTheme.spacing.xs + 2 * darkTheme.typography.sm.lineHeight);
  // A square card shows its text as a poster does: on the placeholder, or under the artwork with `showText`.
  expect(cardHeight(darkTheme, "square")).toBe(160);
  expect(cardHeight(darkTheme, "square", 120, true)).toBe(120 + 2 * darkTheme.spacing.xs + 2 * darkTheme.typography.sm.lineHeight);
});

test("a theme with focus.scale above 1 makes the focused card grow", async () => {
  const grow = { ...darkTheme, focus: { ...darkTheme.focus, scale: 1.08 } };
  const { root } = await mount(() => (
    <ThemeProvider theme={grow}>
      <Card item={item} />
    </ThemeProvider>
  ));
  const tile = focusable(root);
  tile.focus();
  expect(tile.get("scale")).toBe(1.08);
});

test("label: title, subtitle and progress", () => {
  expect(cardLabel(item)).toBe("Harbor Lights, S1 · E2, 42% watched");
  expect(cardLabel({ id: 2, title: "Quiet Field" })).toBe("Quiet Field");
});

test("a card's address: from its item, an href prop wins, none by default", async () => {
  const hrefOf = async (props: { item: typeof item & { href?: string }; href?: string }) => focusable((await mount(() => <Card {...props} />)).root).props.href;
  expect(await hrefOf({ item: { ...item, href: "/title/1" } })).toBe("/title/1");
  expect(await hrefOf({ item: { ...item, href: "/title/1" }, href: "/other" })).toBe("/other");
  expect(await hrefOf({ item })).toBeUndefined();
});

test("a poster card: focus draws the ring without scaling, Enter presses, progress bar drawn", async () => {
  const onPress = vi.fn();
  const { root } = await mount(() => <Card item={item} onPress={onPress} />);
  const tile = focusable(root);
  expect(tile.label).toBe(cardLabel(item));
  expect(tile.get("scale")).toBe(1);
  tile.focus();
  expect(tile.get("scale")).toBe(1);
  // The card draws nothing itself (no border, no fill: no quad); the placeholder and the image, given
  // the card's states, draw the ring.
  expect(tile.get("border")).toBeUndefined();
  // The placeholder, in the skeleton color (the progress bar's track shares it, without the frame).
  const placeholder = (n: TestNode) => n.find((c) => c.props.color === darkTheme.colors.secondary && c.props.style !== undefined);
  const frame = placeholder(root)!;
  const sheet = frame.props.style as { $focus: { border: unknown }; $hover: object };
  // The ring hugs the picture: its inner edge over the picture's, no gap (imageRing).
  expect(sheet.$focus.border).toEqual({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring, offset: -IMAGE_RING_OVERLAP });
  // Hovered, the picture fades a step and draws no ring.
  expect(sheet).toMatchObject({ alpha: 1, $hover: { alpha: 0.88 } });
  expect(sheet.$hover).not.toHaveProperty("border");
  const image = root.find((n) => n.props.src === item.image)!;
  expect(image.props.style).toBe(sheet);
  // Once the image shows, the placeholder is let go: the card draws the image alone.
  (image.props.onEvent as { loaded: () => void }).loaded();
  flush();
  expect(placeholder(root)).toBeUndefined();
  tile.press();
  expect(onPress).toHaveBeenCalledOnce();
  const fill = root.find((n) => n.props.color === darkTheme.colors.ring);
  expect(fill!.props.width).toBe(Math.round(240 * 0.42));
});

test("a landscape card shows its title and subtitle under the artwork", async () => {
  const { root } = await mount(() => <Card variant="landscape" item={item} />);
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["Harbor Lights", "S1 · E2"]);
});

test("artwork: the image passes through as src over the placeholder; the title shows without an image", async () => {
  const { root } = await mount(() => <Artwork src="a.jpg" title="Night Train" width={300} height={200} />);
  // The placeholder fill shows until the image does (the test adapter loads no image).
  expect(root.get("color")).toBe(darkTheme.colors.secondary);
  expect(root.find((n) => n.props.src === "a.jpg")).toBeTruthy();
  expect(root.find((n) => n.kind === "text")).toBeUndefined();
  const { root: plain } = await mount(() => <Artwork title="Night Train" width={300} height={200} />);
  expect(plain.find((n) => n.kind === "text")!.text).toBe("Night Train");
});

test("a card's placeholder takes its own color, and an opt-in loading look shows only while the image loads", async () => {
  // The shimmer: a Skeleton over the placeholder, a box in the same color holding the band.
  const shimmer = (n: TestNode) => n.find((c) => c.kind === "box" && c.children.length > 0 && c.children.every((b) => b.props.color === "#fafafa14"))?.parent;
  const { root } = await mount(() => <Card item={item} artworkColor="#123456ff" artworkLoading={artworkShimmer()} />);
  const placeholder = root.find((n) => n.props.color === "#123456ff")!;
  expect(placeholder).toBeTruthy();
  // The shimmer is a Skeleton over the placeholder, in its color and corners.
  const look = shimmer(placeholder)!;
  expect(look.get("color")).toBe("#123456ff");
  expect(look.get("radius")).toBe(darkTheme.radius.md);
  root.find((n) => n.props.src === item.image)!.load();
  expect(shimmer(root)).toBeUndefined();
  // A failed image keeps the still placeholder: no shimmer.
  const { root: broken } = await mount(() => <Card item={item} artworkLoading={artworkShimmer()} />);
  expect(shimmer(broken)).toBeTruthy();
  broken.find((n) => n.props.src === item.image)!.fail();
  expect(shimmer(broken)).toBeUndefined();
  expect(broken.find((n) => n.props.color === darkTheme.colors.secondary && n.props.style !== undefined)).toBeTruthy();
  // No image: the title, no shimmer.
  const { root: none } = await mount(() => <Card item={{ id: 2, title: "Quiet Field" }} artworkLoading={artworkShimmer()} />);
  expect(shimmer(none)).toBeUndefined();
});

test("the mouse over a card turns its title the link color, only where the card opens something: a rail without onSelect keeps it", async () => {
  const items = [{ id: 1, title: "Harbor Lights" }];
  const titleOf = (root: TestNode) => root.find((n) => n.kind === "text" && n.text === "Harbor Lights")!;
  for (const onSelect of [vi.fn(), undefined]) {
    const { root } = await mount(() => <ContentRail variant="landscape" items={items} onSelect={onSelect} />);
    const tile = focusable(root);
    expect(titleOf(root).get("color")).toBe(darkTheme.colors.foreground);
    tile.hover({ x: 20, y: 240 });
    expect(titleOf(root).get("color")).toBe(onSelect ? linkHoverColor(darkTheme) : darkTheme.colors.foreground);
    tile.hover(null);
    expect(titleOf(root).get("color")).toBe(darkTheme.colors.foreground);
    tile.click(20, 240);
    if (onSelect) expect(onSelect).toHaveBeenCalledTimes(1);
  }
});

test("a finger's press darkens the picture under a black shade in both themes, made only with the adapter's touch extension", async () => {
  const shades = (root: TestNode) => [...root.walk()].filter((n: TestNode) => n.kind === "box" && (n.props.style as { $active?: { color?: string } } | undefined)?.$active?.color?.startsWith("#000000"));
  const plain = await mount(() => (
    <ThemeProvider theme={darkTheme}>
      <Card item={item} />
    </ThemeProvider>
  ));
  expect(shades(plain.root)).toHaveLength(0);
  for (const theme of [darkTheme, lightTheme]) {
    const host = createTestHost();
    host.pressLook = pressStyle;
    const { root } = await mount(
      () => (
        <ThemeProvider theme={theme}>
          <Card item={item} />
        </ThemeProvider>
      ),
      host,
    );
    const [shade] = shades(root);
    // Clear at rest, black at the press amount pressed, over the artwork; the card's own box takes no fill.
    expect(shade!.props.style).toEqual({ color: "#00000000", $active: { color: "#0000003d" } });
    expect(shade!.get("width")).toBe(240);
    expect(focusable(root).props.style.$active).toEqual({});
  }
});
