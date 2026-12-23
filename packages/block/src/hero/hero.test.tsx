import { expect, test, vi } from "vitest";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { createSignal } from "solid-js";
import { Box, Button, List, Text, ThemeProvider, darkTheme } from "@tv-ui/component";
import { narrowTheme } from "@tv-ui/core";
import { actionsGap, actionsHeight } from "../shared/layout";
import { heart, info, play, star, volumeX } from "@tv-ui/core/icons";
import { HeroBanner, metaLine } from ".";
import { HERO_PORTRAIT_SHARE, heroPortrait, heroPortraitHeight } from "./portrait";
import { HeroButton } from "./button";
import { HERO_LOGO_WAIT, HeroAside, HeroChip, HeroChips, HeroLogo, HeroRank } from "./parts";
import { HERO_VEIL_GRACE, heroSlides } from "./slides";
import { HERO_COMPACT_DELAY, HERO_COMPACT_SCALE, HeroMuteButton, heroVideo, type HeroVideoControl } from "./video";

test("metaLine joins the facts it is given", () => {
  expect(metaLine(["2024", undefined, "PG", false, "", "1h 52m"])).toBe("2024 · PG · 1h 52m");
});

test("draws eyebrow, title, facts and description; the actions are a focusable row", async () => {
  const play = vi.fn();
  const { root, host } = await mount(() => (
    <HeroBanner
      title="The Glass Orchard"
      eyebrow="New season"
      meta={["2025", "TV-14"]}
      description="A family of growers."
      image="backdrop.jpg"
      autofocus
      actions={
        <>
          <Button onPress={play}>Play</Button>
          <Button variant="secondary">More info</Button>
        </>
      }
    />
  ));
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["NEW SEASON", "The Glass Orchard", "2025 · TV-14", "A family of growers.", "Play", "More info"]);
  expect(root.find((n) => n.props.src === "backdrop.jpg")).toBeTruthy();
  expect(host.focused()!.label).toBe("Play");
  host.key("enter");
  expect(play).toHaveBeenCalledOnce();
  host.key("right");
  expect(host.focused()!.label).toBe("More info");
});

test("a logo that has not come after HERO_LOGO_WAIT, or that has no size, leaves its title in its box", async () => {
  vi.useFakeTimers();
  try {
    const [src, setSrc] = createSignal("slow.png");
    const { root, host } = await mount(() => <HeroBanner title="The Glass Orchard" logo={<HeroLogo src={src()} title="The Glass Orchard" height={160} />} />);
    const title = () => [...root.walk()].find((n) => n.kind === "text" && n.text === "The Glass Orchard");
    await Promise.resolve();
    // A logo that comes at once shows no title first.
    expect(title()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(HERO_LOGO_WAIT);
    // It never came (a TV that never loaded it): the title stands in the logo's box, on its bottom edge.
    expect(title()).toBeTruthy();
    expect(title()!.props.maxLines).toBe(Math.max(1, Math.floor(160 / (title()!.props.lineHeight as number))));
    host.images.find((n) => n.props.src === "slow.png")!.load(800, 200);
    await Promise.resolve();
    // It came late: the logo takes the title's place.
    expect(title()).toBeUndefined();
    expect(host.images.find((n) => n.props.src === "slow.png")!.props.alpha).toBe(1);
    // A picture with no size (an SVG without one) counts as not in.
    setSrc("empty.svg");
    await vi.advanceTimersByTimeAsync(HERO_LOGO_WAIT);
    host.images.find((n) => n.props.src === "empty.svg")!.load(0, 0);
    await Promise.resolve();
    expect(title()).toBeTruthy();
    expect(host.images.find((n) => n.props.src === "empty.svg")!.props.alpha).toBeLessThan(0.01);
  } finally {
    vi.useRealTimers();
  }
});

test("the same logo handed again (its data asked for again) stays shown; a new one waits for its picture", async () => {
  vi.useFakeTimers();
  try {
    // Each answer is a new object; its logo's address may be the same as before.
    const [images, setImages] = createSignal({ logo: "logo.png" });
    const { root, host } = await mount(() => <HeroBanner title="The Glass Orchard" logo={<HeroLogo src={images().logo} title="The Glass Orchard" height={160} />} />);
    const title = () => [...root.walk()].find((n) => n.kind === "text" && n.text === "The Glass Orchard");
    const logo = (src: string) => host.images.find((n) => n.props.src === src);
    await Promise.resolve();
    logo("logo.png")!.load(800, 200);
    await Promise.resolve();
    expect(logo("logo.png")!.props.alpha).toBe(1);
    // A refresh: the same address in a new answer. The picture loads nothing again and stays.
    setImages({ logo: "logo.png" });
    await vi.advanceTimersByTimeAsync(HERO_LOGO_WAIT * 2);
    expect(title()).toBeUndefined();
    expect(logo("logo.png")!.props.alpha).toBe(1);
    // Another logo: hidden until its picture is in, the title after HERO_LOGO_WAIT, then the new logo.
    setImages({ logo: "other.png" });
    await Promise.resolve();
    expect(logo("other.png")!.props.alpha).toBeLessThan(0.01);
    await vi.advanceTimersByTimeAsync(HERO_LOGO_WAIT);
    expect(title()).toBeTruthy();
    logo("other.png")!.load(600, 200);
    await Promise.resolve();
    expect(title()).toBeUndefined();
    expect(logo("other.png")!.props.alpha).toBe(1);
  } finally {
    vi.useRealTimers();
  }
});

test("the billboard's parts: rank, logo, chips, aside; Right goes on to the aside's controls", async () => {
  const { root, host } = await mount(() => (
    <HeroBanner
      title="The Glass Orchard"
      rank={<HeroRank badge="TOP 10">#1 in Drama today</HeroRank>}
      logo={<HeroLogo src="logo.png" title="The Glass Orchard" />}
      meta={["2025", "Vietnam", "125 min", "18+"]}
      chips={
        <HeroChips>
          <HeroChip icon={star}>4.9</HeroChip>
          <HeroChip color="#ff8800ff">4K</HeroChip>
        </HeroChips>
      }
      description="A family of growers."
      descriptionLines={2}
      autofocus
      actions={
        <>
          <HeroButton icon={play}>Watch now</HeroButton>
          <HeroButton variant="secondary" icon={info}>
            Details
          </HeroButton>
          <HeroButton variant="secondary" icon={heart} label="Add to my list" />
        </>
      }
      aside={
        <HeroAside ageRating="18+">
          <HeroButton variant="secondary" icon={volumeX} label="Sound on" />
        </HeroAside>
      }
    />
  ));
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["TOP 10", "#1 in Drama today", "2025 · Vietnam · 125 min · 18+", "4.9", "4K", "A family of growers.", "Watch now", "Details", "18+"]);
  // The logo stands for the title: it shows once its size is known, else the title does.
  const logo = host.images.find((n) => n.props.src === "logo.png")!;
  expect(logo.props.alpha).toBeLessThan(0.01);
  logo.load(800, 200);
  await Promise.resolve();
  expect(logo.props.width).toBe(640);
  expect(logo.props.height).toBe(160);
  expect(logo.props.y).toBe(40);
  logo.fail();
  await Promise.resolve();
  expect([...root.walk()].some((n) => n.kind === "text" && n.text === "The Glass Orchard")).toBe(true);
  expect(host.focused()!.label).toBe("Watch now");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Add to my list");
  host.key("right");
  expect(host.focused()!.label).toBe("Sound on");
  host.key("left");
  expect(host.focused()!.label).toBe("Add to my list");
});

test("slides: Down goes to the thumbnails, OK turns to one, the timer waits while the focus is in the banner", async () => {
  vi.useFakeTimers();
  const [index, setIndex] = createSignal(0);
  let outside: unknown;
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <HeroBanner
        title={`Slide ${index()}`}
        image={`b${index()}.jpg`}
        slides={heroSlides()}
        thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
        index={index()}
        onIndexChange={setIndex}
        interval={5000}
        accent="#f5a524ff"
        autofocus
        actions={<HeroButton icon={play}>Watch now</HeroButton>}
      />
      <Button ref={(n: unknown) => (outside = n)} label="Below">
        Below
      </Button>
    </List>
  ));
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Watch now");
  // Focus in the banner: nothing turns.
  vi.advanceTimersByTime(6000);
  host.advance(16);
  expect(index()).toBe(0);
  host.key("down");
  expect(host.focused()!.label).toBe("Slide 1 of 3, selected");
  host.key("right");
  expect(host.focused()!.label).toBe("Slide 2 of 3, not selected");
  host.key("enter");
  expect(index()).toBe(1);
  expect(host.focused()!.label).toBe("Slide 2 of 3, selected");
  // One ring at a time: the focused current thumbnail shows the focus ring alone, the others none.
  const thumbs = () => [...root.walk()].filter((n) => /^Slide \d/.test(String(n.props.label)));
  const ring = (i: number) => thumbs()[i]!.get("border") as { width: number; color: string };
  expect(ring(1)).toMatchObject({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring });
  expect(ring(0).width).toBe(0);
  expect(ring(2).width).toBe(0);
  host.key("up");
  expect(host.focused()!.label).toBe("Watch now");
  // Without the focus, the current one is ringed in the accent, as tight to its picture.
  expect(ring(1)).toMatchObject({ width: darkTheme.focus.ringWidth, color: "#f5a524ff" });
  expect(ring(0).width).toBe(0);
  // The dots: the current one is the long pill.
  const dots = [...root.walk()].filter((n) => n.props.height === 8 && n.props.radius === 4);
  expect(dots.map((n) => n.props.width)).toEqual([8, 24, 8]);
  // Out of the banner, it turns by itself.
  host.setFocused(outside as never);
  host.advance(16);
  vi.advanceTimersByTime(5100);
  host.advance(16);
  expect(index()).toBe(2);
  vi.advanceTimersByTime(5100);
  host.advance(16);
  expect(index()).toBe(0);
  vi.useRealTimers();
});

test("slides: the backdrop crossfades over twice the theme's motion once the next picture is in; under reduced motion it switches at once", async () => {
  vi.useFakeTimers();
  const [index, setIndex] = createSignal(0);
  const { root, host } = await mount(() => <HeroBanner title="Slides" image={`b${index()}.jpg`} slides={heroSlides()} count={3} index={index()} onIndexChange={setIndex} width={1920} height={860} />);
  await Promise.resolve();
  // Each picture of the backdrop, in drawing order: its clipping box (alpha, transition) and its image.
  const pictures = () => [...root.walk()].filter((n) => typeof n.props.src === "string" && /^b\d/.test(n.props.src as string)).map((image) => ({ src: image.props.src, box: image.parent!, image }));
  const seen = () => pictures().map((p) => [p.src, p.box.props.alpha]);
  pictures()[0]!.image.load(1280, 720);
  expect(seen()).toEqual([["b0.jpg", 1]]);
  setIndex(1);
  await Promise.resolve();
  expect(seen()).toEqual([
    ["b1.jpg", 1],
    ["b0.jpg", 1],
  ]);
  expect(pictures()[1]!.box.props.transition).toEqual({ alpha: { duration: 2 * darkTheme.motion.duration, easing: darkTheme.motion.easing } });
  pictures()[0]!.image.load(1280, 720);
  expect(seen()).toEqual([
    ["b1.jpg", 1],
    ["b0.jpg", 0],
  ]);
  vi.advanceTimersByTime(2 * darkTheme.motion.duration);
  await Promise.resolve();
  expect(seen()).toEqual([["b1.jpg", 1]]);
  // Reduced motion: the next picture shows as soon as it is in, and the one shown goes at once.
  host.setReducedMotion(true);
  setIndex(2);
  await Promise.resolve();
  expect(pictures()[0]!.box.props.transition).toBeUndefined();
  pictures()[0]!.image.load(1280, 720);
  expect(seen()).toEqual([["b2.jpg", 1]]);
  vi.useRealTimers();
});

test("a narrow banner draws its portrait picture (its slides' too, crossfaded), else its image; a wide one its image", async () => {
  vi.useFakeTimers();
  const [index, setIndex] = createSignal(0);
  const sources = (root: TestNode) => [...root.walk()].map((n) => n.props.src).filter((src) => typeof src === "string" && src.endsWith(".jpg"));
  const portrait = (i: number) => (i === 1 ? undefined : `p${i}.jpg`);
  const { root } = await mount(() => (
    <List orientation="vertical">
      <HeroBanner title="Narrow" image={`b${index()}.jpg`} portraitImage={portrait(index())} portrait={heroPortrait()} slides={heroSlides()} count={3} index={index()} onIndexChange={setIndex} width={960} height={1400} />
      <HeroBanner title="Wide" image="w.jpg" portraitImage="wp.jpg" portrait={heroPortrait()} width={1920} height={860} />
      <HeroBanner title="Without the feature" image="n.jpg" portraitImage="np.jpg" width={960} height={1400} />
    </List>
  ));
  await Promise.resolve();
  expect(sources(root)).toEqual(["p0.jpg", "w.jpg", "n.jpg"]);
  [...root.walk()].find((n) => n.props.src === "p0.jpg")!.load(500, 750);
  // A slide with no portrait picture falls back to its image.
  setIndex(1);
  await Promise.resolve();
  expect(sources(root)).toEqual(["b1.jpg", "p0.jpg", "w.jpg", "n.jpg"]);
  vi.useRealTimers();
});

test("a narrow banner's poster is laid out at a poster's shape from its first frame, so a renderer decodes it once at the size it draws", async () => {
  vi.useFakeTimers();
  const { root } = await mount(() => (
    <List orientation="vertical">
      <HeroBanner title="Narrow" image="b.jpg" portraitImage="p.jpg" portrait={heroPortrait()} slides={heroSlides()} count={1} imageFit="width" width={960} height={1400} />
      <HeroBanner title="Wide" image="w.jpg" portraitImage="wp.jpg" portrait={heroPortrait()} slides={heroSlides()} count={1} width={1920} height={860} />
    </List>
  ));
  await Promise.resolve();
  const box = (src: string) => [...root.walk()].find((n) => n.props.src === src)!;
  // Before its size is known: 960 x 1440 (2:3) covering the 960 x 1440 banner, not a 16:9 box 2560 wide.
  expect([box("p.jpg").props.width, box("p.jpg").props.height]).toEqual([960, 1440]);
  box("p.jpg").load(780, 1170);
  await Promise.resolve();
  // Its own size changes nothing: the box it was decoded for stays.
  expect([box("p.jpg").props.width, box("p.jpg").props.height]).toEqual([960, 1440]);
  // A wide banner's still keeps the 16:9 guess.
  expect([box("w.jpg").props.width, box("w.jpg").props.height]).toEqual([1920, 1080]);
  vi.useRealTimers();
});

test("slides: the first picture fades in once it is in, under a veil of the backdrop's fill that then goes; under reduced motion, or already decoded, it shows at once", async () => {
  vi.useFakeTimers();
  const veil = (root: TestNode) => [...root.walk()].find((n) => n.props.color === darkTheme.colors.surface && n.props.transition !== undefined && n.parent?.props.color === darkTheme.colors.surface);
  const { root } = await mount(() => <HeroBanner title="Slides" image="b0.jpg" slides={heroSlides()} count={3} width={1920} height={860} />);
  await Promise.resolve();
  // While the picture loads, the veil covers its place in the backdrop's fill.
  expect(veil(root)?.props.alpha).toBe(1);
  vi.advanceTimersByTime(HERO_VEIL_GRACE);
  [...root.walk()].find((n) => n.props.src === "b0.jpg")!.load(1280, 720);
  await Promise.resolve();
  // In: the veil fades out over the slides' crossfade, one fade, then goes.
  expect(veil(root)?.props.alpha).toBe(0);
  expect(veil(root)?.props.transition).toEqual({ alpha: { duration: 2 * darkTheme.motion.duration, easing: darkTheme.motion.easing } });
  vi.advanceTimersByTime(2 * darkTheme.motion.duration);
  await Promise.resolve();
  expect(veil(root)).toBeUndefined();
  // Reduced motion: no fade, the veil goes as the picture comes.
  const reduced = await mount(() => <HeroBanner title="Slides" image="r0.jpg" slides={heroSlides()} count={3} width={1920} height={860} />);
  reduced.host.setReducedMotion(true);
  await Promise.resolve();
  [...reduced.root.walk()].find((n) => n.props.src === "r0.jpg")!.load(1280, 720);
  await Promise.resolve();
  expect(veil(reduced.root)).toBeUndefined();
  // A picture already decoded (the screen made again on Back) shows at once, with no fade.
  const back = await mount(() => <HeroBanner title="Slides" image="k0.jpg" slides={heroSlides()} count={3} width={1920} height={860} />);
  await Promise.resolve();
  [...back.root.walk()].find((n) => n.props.src === "k0.jpg")!.load(1280, 720);
  await Promise.resolve();
  expect(veil(back.root)).toBeUndefined();
  vi.useRealTimers();
});

test("heroPortraitHeight: a poster's shape at the width, at most 82% of the stage's height", () => {
  expect(HERO_PORTRAIT_SHARE).toBe(0.82);
  // A phone 390 wide: a 960 stage, 1440 for 2:3, the stage 2000 tall (1640 at most).
  expect(heroPortraitHeight(960, 2000)).toBe(1440);
  // Its browser's bars showing: 1640 tall, 1345 at most.
  expect(heroPortraitHeight(960, 1640)).toBe(1345);
  expect(heroPortraitHeight(960, 1640, 0.5)).toBe(820);
});

test("a hero button is 36 CSS pixels tall on a phone held upright, its icon spacing.sm from its text; elsewhere a line and spacing.xs", async () => {
  // A phone 390 CSS pixels wide: a 960 stage drawn at 390 / 960.
  const phone = narrowTheme(darkTheme, 960, 390 / 960);
  expect(actionsHeight(phone)).toBe(2 * Math.round((phone.spacing.narrow! * 36) / 16 / 2));
  expect(actionsHeight(phone) * (390 / 960)).toBeCloseTo(36, 0);
  expect(actionsGap(phone)).toBe(phone.spacing.sm);
  expect(actionsHeight(darkTheme)).toBe(darkTheme.typography.md.lineHeight + 2 * darkTheme.spacing.xs);
  expect(actionsGap(darkTheme)).toBe(darkTheme.spacing.xs);
  const { root } = await mount(() => (
    <ThemeProvider theme={phone}>
      <HeroButton icon={play}>Trailer</HeroButton>
    </ThemeProvider>
  ));
  const button = [...root.walk()].find((n) => n.props.label === "Trailer")!;
  expect(button.props.style).toMatchObject({ height: actionsHeight(phone), gap: phone.spacing.sm });
});

test("keepBox: with no logo the title stands in the logo's box, on its bottom edge, at the box's width", async () => {
  const { root } = await mount(() => <HeroLogo title="The Glass Orchard" keepBox width={500} height={160} />);
  // The test adapter cuts the text at the box's width.
  const title = [...root.walk()].find((n) => n.kind === "text" && n.text.startsWith("The Glass"))!;
  const box = [...root.walk()].find((n) => n.kind === "box" && n.props.height === 160)!;
  expect(title.props.width).toBe(500);
  expect(box.props.justify).toBe("end");
  // Without keepBox the title is the banner's line, wrapping at the width given.
  const plain = await mount(() => <HeroLogo title="The Glass Orchard" width={500} height={160} />);
  expect([...plain.root.walk()].some((n) => n.kind === "box" && n.props.height === 160)).toBe(false);
  expect([...plain.root.walk()].find((n) => n.kind === "text")!.props.width).toBe(500);
});

test("heroVideo: the backdrop fades out while the video shows and back when it stops, under the text, with the layer in its place", async () => {
  const [shown, setShown] = createSignal(false);
  let control: HeroVideoControl | undefined;
  const { root } = await mount(() => (
    <HeroBanner title="The Glass Orchard" image="backdrop.jpg" video={heroVideo({ shown, layer: () => <Text>live video</Text>, control: (c) => (control = c) })} actions={<Button>Play</Button>} />
  ));
  await Promise.resolve();
  const picture = root.find((n) => n.props.src === "backdrop.jpg")!;
  // Whether a box around the picture is faded out (the picture keeps its own alpha for its crossfade).
  const faded = () => {
    for (let n: TestNode | null = picture; n; n = n.parent) if (n.props.alpha === 0) return true;
    return false;
  };
  expect(faded()).toBe(false);
  expect(root.find((n) => n.kind === "text" && n.text === "live video")).toBeFalsy();
  setShown(true);
  await Promise.resolve();
  expect(faded()).toBe(true);
  expect(root.find((n) => n.kind === "text" && n.text === "live video")).toBeTruthy();
  // The text stays drawn over it.
  expect([...root.walk()].some((n) => n.kind === "text" && n.text === "The Glass Orchard")).toBe(true);
  // Where it shows, and how far the page scrolled it: here, laid out where it rests.
  expect(control!.place()).toBeTruthy();
  expect(control!.offset()).toBe(0);
  setShown(false);
  await Promise.resolve();
  expect(faded()).toBe(false);
  expect(root.find((n) => n.kind === "text" && n.text === "live video")).toBeFalsy();
});

test("heroVideo compact: the text folds while the video shows, the title smaller and the actions kept; the focus moving onto the actions or the pointer unfolds it", async () => {
  vi.useFakeTimers();
  try {
    const [shown, setShown] = createSignal(false);
    let control: HeroVideoControl | undefined;
    const video = heroVideo({ shown, compact: true, control: (c) => (control = c) });
    const { root, host } = await mount(() => (
      <HeroBanner
        {...video.text({ title: "The Glass Orchard", rank: <Text>TOP 10</Text>, meta: ["2024", "PG"], description: "Two sisters inherit an orchard." })}
        image="backdrop.jpg"
        video={video}
        actions={
          <>
            <Button autofocus>Play</Button>
            <Button>Details</Button>
          </>
        }
        // Placed by hand: the test adapter lays out no row, and the aside counts as off the text by where it is.
        aside={
          <Box x={1500}>
            <Button>Mute</Button>
          </Box>
        }
      />
    ));
    await vi.advanceTimersByTimeAsync(0);
    const text = (t: string) => root.find((n) => n.kind === "text" && n.text === t)!;
    // Whether a box around the node folds it away (alpha 0, no height).
    const hidden = (t: string) => {
      for (let n: TestNode | null = text(t); n; n = n.parent) if (n.props.alpha === 0 && n.props.height === 0) return true;
      return false;
    };
    const scaleOf = (t: string) => {
      for (let n: TestNode | null = text(t); n; n = n.parent) if (typeof n.props.scale === "number") return n.props.scale;
      return 1;
    };
    const scrim = () => [...root.walk()].find((n) => n.kind === "box" && n.props.width === 960 + 2 * 64 && n.props.color !== undefined)!.parent!.props.alpha ?? 1;
    expect(control!.folded()).toBe(false);
    expect(hidden("TOP 10") || hidden("2024 · PG") || hidden("Two sisters inherit an orchard.")).toBe(false);
    expect(scaleOf("The Glass Orchard")).toBe(1);

    // The video starts with the focus resting on Play: the text folds at once.
    setShown(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(control!.folded()).toBe(true);
    expect(hidden("TOP 10") && hidden("2024 · PG") && hidden("Two sisters inherit an orchard.")).toBe(true);
    expect(scaleOf("The Glass Orchard")).toBe(HERO_COMPACT_SCALE);
    expect(scrim()).toBeLessThan(1);
    expect(hidden("Play") || hidden("Details")).toBe(false);

    // Right onto Details: the focus moved onto the actions, the text comes back.
    host.key("right");
    await vi.advanceTimersByTimeAsync(0);
    expect(host.focused()!.label).toBe("Details");
    expect(control!.folded()).toBe(false);
    expect(scaleOf("The Glass Orchard")).toBe(1);
    expect(scrim()).toBe(1);

    // Right onto the aside: it folds again after the delay.
    host.key("right");
    await vi.advanceTimersByTimeAsync(HERO_COMPACT_DELAY - 100);
    expect(control!.folded()).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(control!.folded()).toBe(true);

    // The pointer over one of the app's controls holds it open.
    control!.hover(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(control!.folded()).toBe(false);
    control!.hover(false);
    await vi.advanceTimersByTimeAsync(HERO_COMPACT_DELAY + 100);
    expect(control!.folded()).toBe(true);

    // The video stops: everything back.
    setShown(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(control!.folded()).toBe(false);
    expect(hidden("TOP 10") || hidden("Two sisters inherit an orchard.")).toBe(false);
  } finally {
    vi.useRealTimers();
  }
});

test("heroVideo compact: under reduced motion the text folds at once, with no transition", async () => {
  const [shown, setShown] = createSignal(false);
  const reduced = { ...darkTheme, motion: { ...darkTheme.motion, reduced: true } };
  const video = heroVideo({ shown, compact: { scale: 0.5 } });
  const { root } = await mount(() => (
    <ThemeProvider theme={reduced}>
      <HeroBanner {...video.text({ title: "The Glass Orchard", description: "Two sisters inherit an orchard." })} video={video} actions={<Button autofocus>Play</Button>} />
    </ThemeProvider>
  ));
  await Promise.resolve();
  setShown(true);
  await Promise.resolve();
  const boxes = [...root.walk()].filter((n) => n.kind === "box" && (n.props.scale === 0.5 || n.props.height === 0));
  expect(boxes.length).toBeGreaterThan(0);
  for (const b of boxes) expect(b.props.transition).toBeUndefined();
});

test("heroVideo text: without compact, the text goes to the banner's own props, values given as functions read where they draw", async () => {
  const [year, setYear] = createSignal("2024");
  const video = heroVideo({ shown: () => false });
  const { root } = await mount(() => <HeroBanner {...video.text({ title: "The Glass Orchard", eyebrow: "New", meta: () => [year(), "PG"], description: "Two sisters." })} video={video} />);
  await Promise.resolve();
  const has = (t: string) => !!root.find((n) => n.kind === "text" && n.text === t);
  expect(has("The Glass Orchard") && has("NEW") && has("2024 · PG") && has("Two sisters.")).toBe(true);
  // No box of the compact text: nothing scaled, nothing folded.
  expect([...root.walk()].some((n) => typeof n.props.scale === "number" && n.props.scale !== 1)).toBe(false);
  setYear("2025");
  await Promise.resolve();
  expect(has("2025 · PG")).toBe(true);
});

test("HeroMuteButton: a round button whose icon and label follow muted; OK calls onPress", async () => {
  const [muted, setMuted] = createSignal(true);
  const press = vi.fn(() => setMuted((m) => !m));
  const { root, host } = await mount(() => <HeroMuteButton autofocus muted={muted()} label={muted() ? "Sound on" : "Sound off"} onPress={press} />);
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Sound on");
  // The icon is an SVG picture: crossed out while muted, another one once the sound is on.
  const icon = () => root.find((n) => typeof n.props.src === "string" && n.props.src.startsWith("data:image/svg"))?.props.src;
  const mutedIcon = icon();
  expect(mutedIcon).toBeTruthy();
  host.key("enter");
  await Promise.resolve();
  expect(press).toHaveBeenCalledOnce();
  expect(host.focused()!.label).toBe("Sound off");
  expect(icon()).toBeTruthy();
  expect(icon()).not.toBe(mutedIcon);
});
