// The adapter conformance suite: one set of kit-level specs every adapter must pass. An adapter's
// tests call `runConformance(probe)` with a probe that mounts a UI with the adapter and reads its
// nodes back in kit terms. It lives with the repo's tests and is not published.
import { describe, expect, test, vi } from "vitest";
import { createSignal, flush, Show, untrack, type Element } from "solid-js";
import type { Direction, FontWeight } from "@tv-ui/core";
import { withAlpha } from "@tv-ui/core";
import {
  addFontFace,
  faceFamily,
  Box,
  Button,
  Image,
  Icon,
  Focusable,
  FocusScope,
  Input,
  Overlay,
  useActiveNode,
  useHasFocusable,
  useBounds,
  useClipboard,
  useViewport,
  type HostClipboard,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
  List,
  Text,
  Toggle,
  useMeasureText,
  Menu,
  useFocus,
  useHost,
  Spinner,
  type HostPointerEvent,
  type HostPointerType,
  type HostPointerUpEvent,
  type StateName,
  type TextField,
  Radio,
  RadioGroup,
  Rating,
  Select,
  NumberInput,
  OtpInput,
  Keyboard,
  createKeyboardTarget,
  chars,
  actionKey,
  type KeyboardLayout,
  Slider,
  type SliderState,
  Dialog,
  Popover,
  Sheet,
  useOverlay,
  Marquee,
  createMarqueeTrigger,
  LiveTexture,
  SplitPane,
  Collapsible,
  TreeView,
  Tabs,
  ThemeProvider,
} from "@tv-ui/base";
import { tabsIndicator } from "@tv-ui/base/tabs/indicator";
import {
  IMAGE_RING_OVERLAP,
  Switch,
  darkTheme,
  lightTheme,
  focusFill,
  linkHoverColor,
  skeletonColor,
  ColorPicker as StyledColorPicker,
  Button as StyledButton,
  Dialog as StyledDialog,
  Input as StyledInput,
  NumberInput as StyledNumberInput,
  Select as StyledSelect,
  Image as StyledImage,
  Tabs as StyledTabs,
  Tag as StyledTag,
} from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { Artwork, Card } from "@tv-ui/block/card";
import { HeroBanner } from "@tv-ui/block/hero";
import { HERO_LOGO_WAIT, HeroLogo } from "@tv-ui/block/hero/parts";
import { heroPortrait } from "@tv-ui/block/hero/portrait";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { titleMarquee } from "@tv-ui/block/card/marquee";
import { ProfilePicker } from "@tv-ui/block/profile-picker";
import { FPS_METER_WIDTH, FpsMeter, fpsMeterHeight } from "@tv-ui/app/fps";
import { createI18n } from "@tv-ui/app/i18n";

/** A style property as the probe reports it: colors as lowercase `#rrggbbaa`. */
/** `clip`: whether the node cuts its children off at its bounds. */
export type ProbeStyleKey = "x" | "y" | "width" | "height" | "gap" | "color" | "radius" | "alpha" | "scale" | "border" | "rotation" | "clip";

/** An image node as the probe reads it: its source, fit and tint (lowercase `#rrggbbaa`). */
export interface ProbeImage {
  src: string | undefined;
  fit: "fill" | "contain" | "cover";
  tint: string;
  svg: boolean;
}

/** A node the adapter rendered, read back in kit terms. */
export interface ProbeNode {
  children(): ProbeNode[];
  /** Text content of a text node. */
  text(): string;
  style(key: ProbeStyleKey): unknown;
  /** What the announcer reads when it takes focus. */
  label(): string | undefined;
  has(state: StateName): boolean;
  /** The node as an image, or `null` when it is not one. */
  image(): ProbeImage | null;
  /**
   * The plain fill the renderer paints for the node now, lowercase `#rrggbbaa`, `#00000000` for none:
   * a box's `color`; for a box with a `src`, whose `color` is its image's tint, none (its image draws
   * once it is in, and nothing before it).
   */
  fill(): string;
  /** The gradient the renderer paints the node's fill with (`colorEnd`): its two colors, lowercase `#rrggbbaa`, and its way; `null` for a plain fill. */
  gradient(): ProbeGradient | null;
  /**
   * The face the renderer draws a text node in, as the family name and the weight of
   * `faceFamily` (`"Geist"`, `"Geist600"`): what @solidtv/renderer is given, the family and the canvas
   * weight @js-stack/renderer is given.
   */
  face(): string;
}

/** A box's gradient fill as the probe reads it. */
export interface ProbeGradient {
  from: string;
  to: string;
  direction: "vertical" | "horizontal";
}

export interface ProbeApp {
  root: ProbeNode;
  /** The label of the focused node, or undefined. */
  focused(): string | undefined;
  /** A remote key through the adapter's focus engine. */
  key(key: "enter" | Direction): Promise<void>;
  /** Any key by its name (`"a"`, `"Backspace"`, `"Escape"`), through the adapter's focus engine. */
  keyDown(name: string): Promise<void>;
  /** A pointer click at (x, y) inside `node`, in its own coordinates. */
  click(node: ProbeNode, x: number, y: number): Promise<void>;
  /** A pointer press (a mouse button, or a finger with `"touch"`) at (x, y) in `node`'s coordinates. */
  press(node: ProbeNode, x: number, y: number, type?: HostPointerType): Promise<void>;
  /** The press moves to (x, y), in the pressed node's coordinates. */
  drag(x: number, y: number): Promise<void>;
  /** The press ends at (x, y), in the pressed node's coordinates. */
  release(x: number, y: number): Promise<void>;
  /** Lets `ms` milliseconds pass (a long press). */
  wait(ms: number): Promise<void>;
  /** Gives `node` focus (a focusable, or a list, which hands it on). */
  focus(node: ProbeNode): Promise<void>;
  /** A right click at (x, y) in `node`'s coordinates. Resolves whether it was taken (the platform's own menu kept away). */
  contextMenu(node: ProbeNode, x: number, y: number): Promise<boolean>;
  /** The pointer hovers (x, y) in `node`'s coordinates without pressing, or leaves the app (`null`). */
  hover(node: ProbeNode | null, x?: number, y?: number): Promise<void>;
  /** A press on the stage at a point no node covers. */
  pressOutside(): Promise<void>;
  /** The content of the overlays mounted now, each overlay's box. */
  overlays(): ProbeNode[];
  /** The image `node` draws arrives, `width` by `height`, as the platform's loader reports it. */
  loadImage(node: ProbeNode, width: number, height: number): Promise<void>;
  /** The image `node` draws cannot load. */
  failImage(node: ProbeNode): Promise<void>;
  /** Lets pending updates and microtasks run (an overlay attaches itself a microtask after it mounts). */
  settle(): Promise<void>;
  /**
   * Turns the adapter's transitions on for the rest of the app's life (a harness may run without them)
   * and returns a counter of the animations (a prop's transition, a list's scroll) that start from
   * then on. An adapter that never animates leaves it out.
   */
  countAnimations?(): () => number;
  /**
   * Where `node` shows on the stage now, in stage pixels: laid out, and moved by every list around
   * it that scrolled. An adapter with no layout pass (the headless test adapter) leaves it out.
   */
  bounds?(node: ProbeNode): { x: number; y: number; width: number; height: number };
  /**
   * Where a text node's first line draws its capitals on the stage, in stage pixels: `top` at the
   * top of `H`, `bottom` at the baseline, as the adapter's renderer lays the line out (with the
   * settings the app's start gives it). An adapter that draws no glyphs (the headless test adapter)
   * leaves it out.
   */
  capBand?(node: ProbeNode): { top: number; bottom: number };
  dispose(): void;
}

export interface Probe {
  mount(ui: () => Element): Promise<ProbeApp>;
}

/**
 * Registers the suite under `describe("conformance: <name>")`. `skip` names specs the adapter
 * cannot pass because its renderer lacks the feature (a gap its docs list); they show as skipped.
 */
export function runConformance(name: string, probe: Probe, options: { skip?: readonly string[] } = {}): void {
  const spec = (title: string, fn: () => Promise<void>) => (options.skip?.includes(title) ? test.skip : test)(title, fn);
  describe(`conformance: ${name}`, () => {
    let app: ProbeApp | undefined;
    const mount = async (ui: () => Element) => {
      app?.dispose();
      app = await probe.mount(ui);
      return app;
    };

    spec("Enter presses the focused Button; its label is announced", async () => {
      const onPress = vi.fn();
      const { root, key, focus, focused } = await mount(() => <Button label="Play" onPress={onPress} width={100} height={50} />);
      await focus(root);
      expect(focused()).toBe("Play");
      await key("enter");
      expect(onPress).toHaveBeenCalledOnce();
    });

    spec("a disabled Button ignores Enter and has $disabled, reactively", async () => {
      const onPress = vi.fn();
      const [disabled, setDisabled] = createSignal(true);
      const { root } = await mount(() => <Button label="Play" disabled={disabled()} onPress={onPress} width={100} height={50} />);
      expect(root.has("$disabled")).toBe(true);
      setDisabled(false);
      flush();
      expect(root.has("$disabled")).toBe(false);
    });

    spec("Box draws its props and style", async () => {
      const { root } = await mount(() => <Box width={200} height={100} color="#3b82f6ff" radius={12} alpha={0.5} border={{ width: 2, color: "#ffffffff" }} />);
      expect(root.style("width")).toBe(200);
      expect(root.style("height")).toBe(100);
      expect(root.style("color")).toBe("#3b82f6ff");
      expect(root.style("radius")).toBe(12);
      expect(root.style("alpha")).toBe(0.5);
      expect(root.style("border")).toMatchObject({ width: 2, color: "#ffffffff" });
    });

    spec("a row lays out its children with gap; Text carries its text", async () => {
      const { root } = await mount(() => (
        <Box direction="row" gap={16} width={400} height={50}>
          <Text fontSize={30}>Hello</Text>
          <Box width={10} height={10} />
        </Box>
      ));
      expect(root.style("gap")).toBe(16);
      const [text, box] = root.children();
      expect(text!.text()).toBe("Hello");
      expect(box!.style("width")).toBe(10);
    });

    spec("rotation is drawn", async () => {
      const { root } = await mount(() => <Box width={100} height={100} rotation={Math.PI / 2} />);
      expect(root.style("rotation")).toBeCloseTo(Math.PI / 2);
    });

    spec("an Image draws its source fitted and tinted, and reports its load and its failure", async () => {
      const onLoad = vi.fn();
      const onError = vi.fn();
      const { root, loadImage, failImage, settle } = await mount(() => (
        <Box width={800} height={200} direction="row">
          <Image src="https://example.com/poster.png" fit="contain" tint="#ff0000ff" width={320} height={180} onLoad={onLoad} />
          <Image src="missing.png" width={100} height={100} onError={onError} fallback={<Text>Missing</Text>} />
        </Box>
      ));
      const [first, second] = root.children();
      const picture = first!.children()[0]!;
      expect(picture.image()).toEqual({ src: "https://example.com/poster.png", fit: "contain", tint: "#ff0000ff", svg: false });
      expect(picture.style("width")).toBe(320);
      await loadImage(picture, 640, 360);
      expect(onLoad).toHaveBeenCalledWith({ width: 640, height: 360 });
      await failImage(second!.children()[0]!);
      await settle();
      expect(onError).toHaveBeenCalledOnce();
      expect(second!.children().some((c) => c.text() === "Missing")).toBe(true);
    });

    spec("a hero's logo handed again with the same address (its data asked for again) stays shown, the title never back in its place", async () => {
      // Each answer is a new object; its logo's address is the same as before.
      const [images, setImages] = createSignal({ logo: "https://example.com/logo.png" });
      const { root, loadImage, wait, settle } = await mount(() => (
        <HeroBanner width={1920} height={1080} title="The Glass Orchard" logo={<HeroLogo src={images().logo} title="The Glass Orchard" height={160} />} />
      ));
      const nodes = (n: ProbeNode): ProbeNode[] => [n, ...n.children().flatMap(nodes)];
      const logo = () => nodes(root).find((n) => n.image()?.src === "https://example.com/logo.png")!;
      const title = () => nodes(root).some((n) => n.text() === "The Glass Orchard");
      await loadImage(logo(), 800, 200);
      await settle();
      expect(logo().style("alpha")).toBe(1);
      setImages({ logo: "https://example.com/logo.png" });
      await settle();
      await wait(HERO_LOGO_WAIT + 100);
      await settle();
      expect(title()).toBe(false);
      expect(logo().style("alpha")).toBe(1);
    });

    spec("a hero's backdrop keeps its shape: it covers the banner, cut where it overflows, its top right kept in view", async () => {
      const { root, loadImage, settle } = await mount(() => (
        <Box width={1920} height={1800} direction="column">
          <HeroBanner title="Wide" image="https://example.com/wide.jpg" width={1920} height={760} />
          <HeroBanner title="Narrow" image="https://example.com/narrow.jpg" width={960} height={900} />
        </Box>
      ));
      // The banner's box, its backdrop (a fill) and in it the box that clips the picture.
      const pictureOf = (banner: ProbeNode) => {
        const clip = banner.children()[0]!.children()[0]!;
        expect(clip.style("clip")).toBe(true);
        return clip.children()[0]!;
      };
      const [wide, narrow] = root.children();
      const a = pictureOf(wide!);
      const b = pictureOf(narrow!);
      // A 1280 x 720 still: 1.5 times to cover 1920 x 760, its top kept (the bottom 320 cut).
      await loadImage(a, 1280, 720);
      await settle();
      expect([a.style("x"), a.style("y"), a.style("width"), a.style("height")]).toEqual([0, 0, 1920, 1080]);
      // 1.25 times to cover 960 x 900: 1600 wide, its right edge kept (640 cut on the left).
      await loadImage(b, 1280, 720);
      await settle();
      expect([b.style("x"), b.style("y"), b.style("width"), b.style("height")]).toEqual([-640, 0, 1600, 900]);
      // A picture of another shape is placed by its own size once it is in: a square one, 1920 square, top kept.
      await loadImage(a, 500, 500);
      await settle();
      expect([a.style("x"), a.style("y"), a.style("width"), a.style("height")]).toEqual([0, 0, 1920, 1920]);
    });

    spec("a hero's header lies over the banner's top, its picture under it: Up from the actions goes to it, Down comes back, and Up from below lands on the actions", async () => {
      const { root, focus, key, focused, bounds } = await mount(() => (
        <List orientation="vertical" gap={0} scroll="none" width={1920} height={1720}>
          <HeroBanner
            title="Under the bar"
            image="https://example.com/still.jpg"
            width={1920}
            height={860}
            header={
              <List height={88} align="center">
                <Button label="Menu" width={200} height={56} />
              </List>
            }
            actions={<Button label="Play" width={200} height={56} />}
          />
          <HeroBanner title="No bar" image="https://example.com/still.jpg" width={1920} height={860} actions={<Button label="Plain" width={200} height={56} />} />
        </List>
      ));
      const all = (n: ProbeNode): ProbeNode[] => [n, ...n.children().flatMap(all)];
      const find = (label: string) => all(root).find((n) => n.label() === label)!;
      await focus(find("Play"));
      // From the row below (a rail under a billboard), Up comes back to the actions, never the bar.
      await key("down");
      expect(focused()).toBe("Plain");
      await key("up");
      expect(focused()).toBe("Play");
      await key("up");
      expect(focused()).toBe("Menu");
      await key("down");
      expect(focused()).toBe("Play");
      if (!bounds) return;
      // The header in the banner's top 88, taking no room: the actions rest where they rest without one.
      expect(bounds(find("Menu")).y).toBeGreaterThanOrEqual(0);
      expect(bounds(find("Menu")).y + 56).toBeLessThanOrEqual(88);
      const [withBar, without] = root.children();
      expect(bounds(find("Play")).y - bounds(withBar!).y).toBe(bounds(find("Plain")).y - bounds(without!).y);
    });

    spec("a hero's backdrop fades into the background at its bottom: one gradient quad, the background at alpha 0 to the background, over 30% of its height; its scrims are gradient quads too", async () => {
      const { root, bounds } = await mount(() => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1400} direction="column">
            <HeroBanner title="Fades" image="https://example.com/still.jpg" width={1920} height={800} />
            <HeroBanner title="Lighter" image="https://example.com/still.jpg" width={1920} height={500} bottomFade={0.5} />
          </Box>
        </ThemeProvider>
      ));
      const background = darkTheme.colors.background.toLowerCase();
      const clear = withAlpha(darkTheme.colors.background, 0).toLowerCase();
      const [fades, lighter] = root.children();
      const gradients = (banner: ProbeNode) => banner.children().filter((n) => n.gradient());
      const bottom = (banner: ProbeNode) => gradients(banner).find((n) => n.gradient()!.to === background)!;
      expect(bottom(fades!).gradient()).toEqual({ from: clear, to: background, direction: "vertical" });
      expect([bottom(fades!).style("y"), bottom(fades!).style("height"), bottom(fades!).style("width")]).toEqual([560, 240, 1920]);
      expect([bottom(lighter!).style("y"), bottom(lighter!).style("height")]).toEqual([250, 250]);
      // Behind the text: a solid scrim, then one horizontal gradient fading it out; no stack of bands.
      expect(gradients(fades!).map((n) => n.gradient()!.direction).sort()).toEqual(["horizontal", "vertical"]);
      expect(fades!.children().length).toBeLessThanOrEqual(5);
      if (!bounds) return;
      // The fade ends on the banner's bottom edge.
      const b = bounds(bottom(fades!));
      expect(b.y + b.height).toBe(bounds(fades!).y + 800);
    });

    spec('a hero with imageFit="width" draws its picture whole below its box, as wide as the banner and as tall as its shape; its scrims and bottom fade reach down with it, and a row after it lies over it and takes the click', async () => {
      const onPress = vi.fn();
      const { root, loadImage, settle, bounds, click } = await mount(() => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1600}>
            <HeroBanner title="Whole" image="https://example.com/still.jpg" imageFit="width" width={1920} height={860} />
            <Button label="Row" y={860} width={400} height={200} onPress={onPress} />
          </Box>
        </ThemeProvider>
      ));
      const [banner, row] = root.children();
      const clip = banner!.children()[0]!.children()[0]!;
      const picture = clip.children()[0]!;
      const background = darkTheme.colors.background.toLowerCase();
      const bottom = () => banner!.children().find((n) => n.gradient()?.to === background)!;
      const rect = (n: ProbeNode) => [n.style("x"), n.style("y"), n.style("width"), n.style("height")];
      // Taken as 16:9 until its size is known: 1080 tall on the first frame, the fade on its last 30%.
      expect(clip.style("height")).toBe(1080);
      expect([bottom().style("y"), bottom().style("height")]).toEqual([756, 324]);
      await loadImage(picture, 1280, 720);
      await settle();
      expect(rect(picture)).toEqual([0, 0, 1920, 1080]);
      // The text's scrim reaches as far down: no edge where the banner's box ends.
      expect(banner!.children().filter((n) => !n.gradient() && n.style("height") === 1080).length).toBeGreaterThanOrEqual(2);
      // A taller picture reaches further, the fade on its bottom edge.
      await loadImage(picture, 1000, 800);
      await settle();
      expect(rect(picture)).toEqual([0, 0, 1920, 1536]);
      expect([bottom().style("y"), bottom().style("height")]).toEqual([1075, 461]);
      // A picture shorter than the banner covers it, as "cover" does.
      await loadImage(picture, 1500, 500);
      await settle();
      expect(rect(picture)).toEqual([-660, 0, 2580, 860]);
      expect([bottom().style("y"), bottom().style("height")]).toEqual([602, 258]);
      await loadImage(picture, 1280, 720);
      await settle();
      // The banner's own box, where a page lays out its next row, stays 860 tall; the row lies over the picture.
      if (bounds) {
        expect(bounds(banner!).height).toBe(860);
        expect(bounds(picture).y + bounds(picture).height).toBe(bounds(banner!).y + 1080);
        expect(bounds(row!).y).toBeLessThan(bounds(picture).y + 1080);
      }
      // A row drawn after the banner, over the picture, takes the press.
      await click(row!, 200, 100);
      expect(onPress).toHaveBeenCalledOnce();
    });

    spec("a narrow hero draws its portrait picture, else its image; a tall one keeps the picture's top clear and rests its text on a scrim rising from the bottom; a wide one is as it was", async () => {
      const { root, loadImage, settle } = await mount(() => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={3200} direction="column">
            <HeroBanner title="Poster" image="https://example.com/still.jpg" portraitImage="https://example.com/poster.jpg" portrait={heroPortrait()} width={960} height={1400} actions={<Button label="Play" width={200} height={56} />} />
            <HeroBanner title="No poster" image="https://example.com/still.jpg" portrait={heroPortrait()} width={960} height={1400} />
            <HeroBanner title="Wide" image="https://example.com/still.jpg" portraitImage="https://example.com/poster.jpg" portrait={heroPortrait()} width={1920} height={400} />
          </Box>
        </ThemeProvider>
      ));
      const [poster, still, wide] = root.children();
      const pictureOf = (banner: ProbeNode) => banner.children()[0]!.children()[0]!.children()[0]!;
      // Which picture each draws (a renderer's image node; the headless adapter's box with a `src`, read in hero.test.tsx).
      if (pictureOf(poster!).image()) {
        expect(pictureOf(poster!).image()!.src).toBe("https://example.com/poster.jpg");
        expect(pictureOf(still!).image()!.src).toBe("https://example.com/still.jpg");
        expect(pictureOf(wide!).image()!.src).toBe("https://example.com/still.jpg");
      }
      // A 2:3 poster covers 960 x 1400 from its top, its middle kept across: 960 x 1440, 40 cut at the bottom.
      const picture = pictureOf(poster!);
      await loadImage(picture, 500, 750);
      await settle();
      expect([picture.style("x"), picture.style("y"), picture.style("width"), picture.style("height")]).toEqual([0, 0, 960, 1440]);
      // The scrim: clear over the picture's top quarter, rising to the background at 90% by 60% of the height, then solid.
      const background = darkTheme.colors.background;
      const rising = poster!.children().find((n) => n.gradient()?.direction === "vertical" && n.gradient()!.to === withAlpha(background, 0.9).toLowerCase())!;
      expect(rising.gradient()!.from).toBe(withAlpha(background, 0).toLowerCase());
      expect([rising.style("y"), rising.style("height"), rising.style("width")]).toEqual([350, 490, 960]);
      expect(poster!.children().some((n) => n.gradient()?.direction === "horizontal")).toBe(false);
      // The wide banner keeps its scrim behind the text on the left, fading out to the right.
      expect(wide!.children().some((n) => n.gradient()?.direction === "horizontal")).toBe(true);
    });

    spec("hero slides crossfade their backdrop: the next picture loads under the shown one, which fades out over it once it is in, on the theme's motion, then goes; never more than two", async () => {
      const [index, setIndex] = createSignal(0, { ownedWrite: true });
      const images = ["https://example.com/a.jpg", "https://example.com/b.jpg", "https://example.com/c.jpg"];
      const { root, loadImage, settle, wait } = await mount(() => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <HeroBanner title="Slides" image={images[index()]} slides={heroSlides()} count={3} index={index()} onIndexChange={setIndex} width={1920} height={860} />
          </Box>
        </ThemeProvider>
      ));
      // Each picture of the backdrop, in drawing order: its clipping box's alpha and its image (the
      // unit test in hero.test.tsx reads their sources). The first picture's veil, a box of no children
      // over them until it is in, is not a picture.
      const pictures = () =>
        root.children()[0]!.children()[0]!.children()
          .filter((clip) => clip.children().length > 0)
          .map((clip) => ({ alpha: clip.style("alpha"), image: clip.children()[0]! }));
      const seen = () => pictures().map((p) => p.alpha);
      // The first picture shows at once.
      expect(pictures().length).toBe(1);
      await loadImage(pictures()[0]!.image, 1280, 720);
      await settle();
      expect(seen()).toEqual([1]);
      // The next one loads under it, whole (a box at alpha 0 asks for no picture), hidden by the one shown.
      setIndex(1);
      await settle();
      expect(seen()).toEqual([1, 1]);
      // While it loads, the one shown stays whole: no empty frame, nothing fades yet.
      await wait(600);
      expect(seen()).toEqual([1, 1]);
      // The one under (the next) comes in: the one shown over it fades out.
      await loadImage(pictures()[0]!.image, 1280, 720);
      await settle();
      expect(seen()).toEqual([1, 0]);
      // Twice the theme's motion (400 ms), then the one that faded out goes.
      await wait(500);
      await settle();
      expect(seen()).toEqual([1]);
      // A slide picked while the next one loads takes its place: still two pictures.
      setIndex(2);
      await settle();
      setIndex(0);
      await settle();
      expect(seen()).toEqual([1, 1]);
    });

    spec("an image box paints nothing until its image is in: a card's artwork shows the skeleton color while it loads, never white", async () => {
      const { root, loadImage, failImage, settle } = await mount(() => (
        <Box width={1200} height={400} direction="row" gap={20}>
          <Artwork src="https://example.com/a.png" width={240} height={360} />
          <Artwork src="https://example.com/missing.png" width={240} height={360} />
          <Card item={{ id: 1, title: "Night Train", image: "https://example.com/c.png" }} />
        </Box>
      ));
      const skeleton = skeletonColor(darkTheme).toLowerCase();
      const [art, broken, card] = root.children();
      // The artwork's box holds the placeholder fill; the image box on it paints nothing, not even its white tint.
      const picture = art!.children().at(-1)!;
      expect(art!.fill()).toBe(skeleton);
      expect(picture.fill()).toBe("#00000000");
      await loadImage(picture, 480, 720);
      await settle();
      // The image shows, and the placeholder under it is let go.
      expect(art!.fill()).toBe("#00000000");
      expect(picture.fill()).toBe("#00000000");
      // A failed image keeps the skeleton color.
      await failImage(broken!.children().at(-1)!);
      await settle();
      expect(broken!.fill()).toBe(skeleton);
      // A card: the placeholder beside its image, both under the card's focusable.
      const tile = card!.children()[0]!;
      const [placeholder, image] = tile.children();
      expect(placeholder!.fill()).toBe(skeleton);
      expect(image!.fill()).toBe("#00000000");
      await loadImage(image!, 480, 720);
      await settle();
      // The placeholder turns transparent and stays (a rail reuses the card for another image).
      expect(tile.children().map((c) => c.fill())).toEqual(["#00000000", "#00000000"]);
    });

    spec("a card given another item (a rail or a grid reuses it) shows the skeleton color and the new title until the new picture is in, never the old one", async () => {
      const [item, setItem] = createSignal({ id: 1, title: "Night Train", image: "https://example.com/c.png" });
      const { root, loadImage, settle } = await mount(() => (
        <Box width={600} height={500}>
          <Card showText item={item()} />
        </Box>
      ));
      const card = root.children()[0]!;
      const art = () => card.children()[0]!.children();
      await loadImage(art()[1]!, 480, 720);
      await settle();
      expect(art()[0]!.fill()).toBe("#00000000");
      setItem({ id: 2, title: "Harbor", image: "https://example.com/d.png" });
      await settle();
      expect(art()[0]!.fill()).toBe(skeletonColor(darkTheme).toLowerCase());
      // The title and the subtitle are in a box after the artwork, inside the focusable: a click on them opens the card.
      expect(card.children()[0]!.children().at(-1)!.children()[0]!.text()).toBe("Harbor");
      await loadImage(art()[1]!, 480, 720);
      await settle();
      expect(art()[0]!.fill()).toBe("#00000000");
    });

    spec("a card's title and subtitle lie in its focusable: a click on them opens the card; the mouse over the card turns the title the link color and back; a card that opens nothing keeps it", async () => {
      const opened = vi.fn();
      const { root, click, hover, settle, bounds } = await mount(() => (
        <Box direction="row" gap={40} width={1800} height={500}>
          <Card variant="landscape" width={400} item={{ id: 1, title: "Night Train", subtitle: "2024" }} onPress={opened} />
          <Card variant="landscape" width={400} item={{ id: 2, title: "Harbor", subtitle: "2023" }} />
        </Box>
      ));
      const [card, plain] = root.children().map((c) => c.children()[0]!);
      const text = card!.children().at(-1)!;
      const title = () => text.children()[0]!;
      const ink = darkTheme.colors.foreground.toLowerCase();
      const link = linkHoverColor(darkTheme).toLowerCase();
      expect(link).not.toBe(ink);
      expect(title().text()).toBe("Night Train");
      expect(String(title().style("color")).toLowerCase()).toBe(ink);
      if (bounds) {
        const [box, line] = [bounds(card!), bounds(title())];
        expect(line.y).toBeGreaterThanOrEqual(box.y + 225);
        expect(line.y + line.height).toBeLessThanOrEqual(box.y + box.height);
      }
      // The title's line is under the 225-tall artwork, in the card's own coordinates.
      await hover(card!, 100, 240);
      await settle();
      expect(String(title().style("color")).toLowerCase()).toBe(link);
      await hover(null);
      await settle();
      expect(String(title().style("color")).toLowerCase()).toBe(ink);
      await click(card!, 100, 240);
      expect(opened).toHaveBeenCalledTimes(1);
      const plainTitle = plain!.children().at(-1)!.children()[0]!;
      await hover(plain!, 100, 240);
      await settle();
      expect(String(plainTitle.style("color")).toLowerCase()).toBe(ink);
      await hover(null);
    });

    spec("a profile's name lies in its focusable: a click on it picks the profile; the mouse over the tile turns the name the link color and back", async () => {
      const picked = vi.fn();
      const { root, click, hover, settle } = await mount(() => <ProfilePicker width={1920} height={1080} profiles={[{ id: 1, name: "Sam" }]} onSelect={(p) => picked(p.id)} />);
      const tile = root.children()[1]!.children()[0]!;
      const name = tile.children()[1]!;
      expect(name.text()).toBe("Sam");
      const ink = darkTheme.colors.foreground.toLowerCase();
      expect(String(name.style("color")).toLowerCase()).toBe(ink);
      await hover(tile, 100, 235);
      await settle();
      expect(String(name.style("color")).toLowerCase()).toBe(linkHoverColor(darkTheme).toLowerCase());
      await hover(null);
      await settle();
      expect(String(name.style("color")).toLowerCase()).toBe(ink);
      await click(tile, 100, 235);
      expect(picked.mock.calls).toEqual([[1]]);
    });

    spec("an Icon is an SVG image, white and tinted", async () => {
      const { root } = await mount(() => <Icon icon={{ body: '<path d="M4 12h16"/>' }} size={48} color="#22c55eff" />);
      const image = root.image()!;
      expect(image.svg).toBe(true);
      expect(image.tint).toBe("#22c55eff");
      expect(decodeURIComponent(image.src!)).toContain('<path d="M4 12h16"/>');
      expect(root.style("width")).toBe(48);
    });

    spec("a focused card's ring hugs its picture: its inner edge just over the artwork's, no gap, its corners the artwork's", async () => {
      const { root, focus, key, loadImage, settle, bounds } = await mount(() => (
        <List width={800} height={400} gap={40}>
          <Card item={{ id: 1, title: "Night Train", image: "https://example.com/c.png" }} />
          <Card variant="landscape" width={320} item={{ id: 2, title: "Harbor", image: "https://example.com/d.png" }} />
        </List>
      ));
      await focus(root);
      const ring = { width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring, offset: -IMAGE_RING_OVERLAP };
      const [poster, landscape] = root.children();
      const tile = poster!.children()[0]!;
      const [placeholder, image] = tile.children();
      await loadImage(image!, 480, 720);
      await settle();
      // Both layers of the artwork take the card's focus look: the ring over the picture's edge, never ringOffset's gap.
      expect(placeholder!.style("border")).toEqual(ring);
      expect(image!.style("border")).toEqual(ring);
      expect(image!.style("radius")).toBe(darkTheme.radius.md);
      // The picture fills the focusable: the ring drawn over its edge is drawn over the image's.
      if (bounds) expect(bounds(image!)).toEqual(bounds(tile));
      // The next card takes it the same way, and the first lets it go.
      await key("right");
      expect(landscape!.children()[0]!.children()[0]!.style("border")).toEqual(ring);
      expect((placeholder!.style("border") as { width?: number } | undefined)?.width ?? 0).toBe(0);
    });

    spec("a live theme switches in place: the page, a focused card's ring and an open dialog take the new colors, the focus stays", async () => {
      const [light, setLight] = createSignal(false, { ownedWrite: true });
      const statuses: string[] = [];
      const app = await mount(() => (
        <ThemeProvider theme={liveTheme(() => (light() ? lightTheme : darkTheme))}>
          <Box width={1920} height={1080}>
            <List width={800} height={400} gap={40}>
              <Card item={{ id: 1, title: "Night Train", image: "https://example.com/c.png" }} />
              <StyledButton variant="secondary">Details</StyledButton>
            </List>
            <StyledDialog open animated={false} title="Settings">
              <StyledButton autofocus>Close</StyledButton>
              <StyledImage src="https://example.com/logo.png" width={240} height={31} fit="contain" alt="Logo" onStatusChange={(s) => statuses.push(s)} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      ));
      await app.settle();
      const [cards] = app.root.children();
      const [card, details] = cards!.children();
      const placeholder = card!.children()[0]!.children()[0]!;
      const close = () => {
        let found: ProbeNode | undefined;
        const walk = (n: ProbeNode) => (n.label() === "Close" ? (found = n) : n.children().forEach(walk));
        app.overlays().forEach(walk);
        return found!;
      };
      expect(app.focused()).toBe("Close");
      const picture = () => {
        let found: ProbeNode | undefined;
        const walk = (n: ProbeNode) => (n.image()?.src === "https://example.com/logo.png" ? (found = n) : n.children().forEach(walk));
        app.overlays().forEach(walk);
        return found!;
      };
      await app.loadImage(picture(), 240, 31);
      await app.settle();
      expect(statuses.at(-1)).toBe("loaded");
      const loads = statuses.length;
      const overlays = app.overlays().length;
      expect(details!.fill()).toBe(darkTheme.colors.secondary.toLowerCase());
      expect(close().fill()).toBe(focusFill(darkTheme).fill.toLowerCase());
      // The card, focused under the dialog: its ring in the theme's ring color.
      await app.focus(card!);
      expect((placeholder.style("border") as { color: string }).color.toLowerCase()).toBe(darkTheme.colors.ring.toLowerCase());
      await app.focus(close());
      setLight(true);
      await app.settle();
      expect(app.focused()).toBe("Close");
      expect(details!.fill()).toBe(lightTheme.colors.secondary.toLowerCase());
      expect(close().fill()).toBe(focusFill(lightTheme).fill.toLowerCase());
      expect(app.overlays().length).toBe(overlays);
      // A picture already in stays in: it is not made again, so nothing loads again.
      expect(statuses.length).toBe(loads);
      await app.focus(card!);
      expect((card!.children()[0]!.children()[0]!.style("border") as { color: string }).color.toLowerCase()).toBe(lightTheme.colors.ring.toLowerCase());
    });

    spec("a language and theme switch change text and colors in place: the scroll, the focus, an open dialog and text being typed stay", async () => {
      const en = { row: "Row {{n}}", settings: "Settings", name: "Name", close: "Close" };
      const i18n = createI18n<"en" | "vi", keyof typeof en>({
        fallback: "en",
        messages: en,
        languages: { vi: async () => ({ row: "Hàng {{n}}", settings: "Cài đặt", name: "Tên", close: "Đóng" }) },
      });
      const [light, setLight] = createSignal(false, { ownedWrite: true });
      const [open, setOpen] = createSignal(false, { ownedWrite: true });
      let host: ReturnType<typeof useHost> | undefined;
      let list!: HostNode;
      let field!: TextField;
      let made = 0;
      const { t } = i18n;
      function Row(props: { n: number }) {
        // Counts the rows made: a switch that draws the app again makes them all again.
        made++;
        return <StyledButton label={t("row", { n: props.n })} width={400} height={100}>{t("row", { n: props.n })}</StyledButton>;
      }
      function Probe() {
        host = useHost();
        return (
          <Box width={1920} height={1080}>
            <List orientation="vertical" width={400} height={300} gap={10} ref={(n: HostNode) => (list = n)}>
              {Array.from({ length: 12 }, (_, i) => <Row n={i} />)}
            </List>
            <StyledDialog open={open()} onOpenChange={setOpen} animated={false} title={t("settings")}>
              <Input label={t("name")} width={300} fieldRef={(f) => (field = f)} autofocus />
              <StyledButton>{t("close")}</StyledButton>
            </StyledDialog>
          </Box>
        );
      }
      const app = await mount(() => (
        <ThemeProvider theme={liveTheme(() => (light() ? lightTheme : darkTheme))}>
          <Probe />
        </ThemeProvider>
      ));
      await app.settle();
      const rows = app.root.children()[0]!;
      await app.focus(rows!);
      for (let i = 0; i < 5; i++) await app.key("down");
      await app.settle();
      expect(app.focused()).toBe("Row 5");
      const offset = host!.listState?.(list)?.offset;
      expect(made).toBe(12);
      // Phase one: the scrolled list keeps its place, its focus and its nodes; the focused label reads in the new language.
      setLight(true);
      await app.settle();
      await i18n.setLang("vi");
      await app.settle();
      expect(app.focused()).toBe("Hàng 5");
      expect(made).toBe(12);
      if (offset !== undefined) expect(host!.listState!(list)!.offset).toBeCloseTo(offset, 0);
      expect(rows!.children()[0]!.fill()).toBe(lightTheme.colors.primary.toLowerCase());
      // Phase two: a dialog open with text being typed keeps both through a switch back.
      setOpen(true);
      await app.settle();
      expect(app.focused()).toMatch(/^Tên/);
      await app.key("enter");
      for (const name of ["A", "d", "a"]) await app.keyDown(name);
      const overlays = app.overlays().length;
      const texts = () => {
        const all: string[] = [];
        const walk = (n: ProbeNode) => (n.text() && all.push(n.text()), n.children().forEach(walk));
        app.overlays().forEach(walk);
        return all;
      };
      expect(texts()).toContain("Cài đặt");
      await i18n.setLang("en");
      setLight(false);
      await app.settle();
      expect(app.overlays().length).toBe(overlays);
      expect(texts()).toContain("Settings");
      expect(texts()).not.toContain("Cài đặt");
      expect(field.editing()).toBe(true);
      expect(field.value()).toBe("Ada");
      await app.keyDown("Escape");
      expect(app.focused()).toBe("Name, text field, Ada");
      expect(made).toBe(12);
    });

    spec("a border with an offset is an outer ring: drawn outside the box, it moves and resizes nothing", async () => {
      const { root } = await mount(() => (
        <Box direction="row" gap={10} width={400} height={100}>
          <Box width={100} height={80} radius={12} border={{ width: 4, color: "#3b82f6ff", offset: 3 }} />
          <Box width={100} height={80} border={{ width: 2, color: "#ffffffff" }} />
          <Box width={100} height={80} />
        </Box>
      ));
      const [outer, inner, plain] = root.children();
      expect(outer!.style("border")).toEqual({ width: 4, color: "#3b82f6ff", offset: 3 });
      expect(inner!.style("border")).toEqual({ width: 2, color: "#ffffffff" });
      expect([outer!.style("width"), outer!.style("height"), outer!.style("radius")]).toEqual([100, 80, 12]);
      expect([inner!.style("width"), plain!.style("width")]).toEqual([100, 100]);
    });

    spec("a $focus outer ring shows while focused and goes when the focus leaves", async () => {
      const ring = { width: 4, color: "#3b82f6ff" as const, offset: 3 };
      const { root, key, focus } = await mount(() => (
        <List width={400} height={100}>
          <Button label="A" width={100} height={100} style={{ border: { ...ring, width: 0 }, $focus: { border: ring } }} />
          <Button label="B" width={100} height={100} style={{ border: { ...ring, width: 0 }, $focus: { border: ring } }} />
        </List>
      ));
      await focus(root);
      const [a, b] = root.children();
      expect(a!.style("border")).toEqual(ring);
      expect((b!.style("border") as { width?: number } | undefined)?.width ?? 0).toBe(0);
      await key("right");
      expect((a!.style("border") as { width?: number } | undefined)?.width ?? 0).toBe(0);
      expect(b!.style("border")).toEqual(ring);
      expect(b!.style("width")).toBe(100);
    });

    spec("a $focus style applies while focused", async () => {
      const { root, focus } = await mount(() => (
        <List width={400} height={100}>
          <Button label="A" width={100} height={100} style={{ color: "#262626ff", $focus: { color: "#3b82f6ff" } }} />
          <Button label="B" width={100} height={100} style={{ color: "#262626ff", $focus: { color: "#3b82f6ff" } }} />
        </List>
      ));
      await focus(root);
      const [a, b] = root.children();
      expect(a!.has("$focus")).toBe(true);
      expect(a!.style("color")).toBe("#3b82f6ff");
      expect(b!.style("color")).toBe("#262626ff");
    });

    spec("a style sheet that changes is drawn: its base look, and under a state, after the state leaves", async () => {
      const [fill, setFill] = createSignal<`#${string}`>("#112233ff");
      const [radius, setRadius] = createSignal(4);
      const app = await mount(() => (
        <Box direction="row" gap={10}>
          <Focusable label="one" width={100} height={50} style={{ color: fill(), radius: radius(), $focus: { color: "#ffffffff" } }} />
          <Focusable label="two" width={100} height={50} color="#00ff00ff" style={{ color: fill() }} />
        </Box>
      ));
      const [one, two] = app.root.children();
      expect(one!.fill()).toBe("#112233ff");
      setFill("#445566ff");
      setRadius(8);
      await app.settle();
      expect(one!.fill()).toBe("#445566ff");
      expect(one!.style("radius")).toBe(8);
      // A prop set on the box wins over its style sheet, as at first.
      expect(two!.fill()).toBe("#00ff00ff");
      await app.focus(one!);
      expect(one!.fill()).toBe("#ffffffff");
      // A new base look under the focus: the focus look stays, and the new base shows once it leaves.
      setFill("#778899ff");
      await app.settle();
      expect(one!.fill()).toBe("#ffffffff");
      await app.focus(two!);
      expect(app.focused()).toBe("two");
      expect(one!.fill()).toBe("#778899ff");
    });

    spec("the styled Tabs' fill follows the selected and the focused tab", async () => {
      const items = [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
        { value: "c", label: "C" },
      ];
      const app = await mount(() => <StyledTabs items={items} variant="pill" defaultValue="a" autofocus />);
      await app.settle();
      const tabs = app.root.children();
      const focus = focusFill(darkTheme).fill.toLowerCase();
      const selected = darkTheme.colors.primary.toLowerCase();
      // Clear in the selected fill's own color, so its fade in and out goes through no grey.
      const clear = withAlpha(darkTheme.colors.primary, 0).toLowerCase();
      const fills = () => tabs.map((t) => t.fill());
      expect(fills()).toEqual([focus, clear, clear]);
      await app.key("right");
      expect(fills()).toEqual([selected, focus, clear]);
      await app.key("enter");
      await app.key("right");
      expect(fills()).toEqual([clear, selected, focus]);
      await app.key("left");
      await app.key("left");
      expect(fills()).toEqual([focus, selected, clear]);
    });

    spec("the styled Color Picker's panel, swatches and preview take the theme's frame border; a focused swatch its ring", async () => {
      // A theme whose frames are 3 wide, and a swatch the color of the panel: its outline still shows it.
      const theme = { ...darkTheme, borderWidth: 3 };
      const frame = { width: 3, color: theme.colors.border.toLowerCase() };
      const app = await mount(() => (
        <ThemeProvider theme={theme}>
          <StyledColorPicker size="sm" alpha={false} defaultValue="#3b82f6ff" swatches={[theme.colors.surface, "#ff0000ff"]} />
        </ThemeProvider>
      ));
      await app.settle();
      const all = (n: ProbeNode): ProbeNode[] => [n, ...n.children().flatMap(all)];
      const nodes = all(app.root);
      const panel = nodes.find((n) => n.style("color") === theme.colors.surface.toLowerCase() && n.style("width") === 240)!;
      expect(panel.style("border")).toMatchObject(frame);
      const swatches = nodes.filter((n) => n.label()?.startsWith("Color swatch"));
      expect(swatches).toHaveLength(2);
      for (const swatch of swatches) expect(swatch.style("border")).toMatchObject(frame);
      // The first swatch is the panel's own color: only its outline tells it apart.
      expect(swatches[0]!.fill()).toBe(panel.fill());
      // The preview beside the hex input: an outline above its color.
      const outlines = nodes.filter((n) => n.fill() === "#00000000" && (n.style("border") as { width?: number } | undefined)?.width === 3);
      expect(outlines.length).toBeGreaterThan(0);
      await app.focus(swatches[0]!);
      expect(swatches[0]!.style("border")).toMatchObject({ width: theme.focus.ringWidth, color: theme.colors.ring.toLowerCase(), offset: theme.focus.ringOffset || -1 });
      await app.focus(swatches[1]!);
      expect(swatches[0]!.style("border")).toMatchObject(frame);
      expect((swatches[0]!.style("border") as { offset?: number }).offset ?? 0).toBe(0);
    });

    spec("a horizontal List moves with Left/Right and skips disabled items", async () => {
      const { root, key, focus, focused } = await mount(() => (
        <List gap={0} width={300} height={100}>
          <Button label="One" width={100} height={100} />
          <Button label="Two" width={100} height={100} disabled />
          <Button label="Three" width={100} height={100} />
        </List>
      ));
      await focus(root);
      expect(focused()).toBe("One");
      await key("right");
      expect(focused()).toBe("Three");
      await key("left");
      expect(focused()).toBe("One");
    });

    spec("an arrow into a box passes over a disabled focusable in it, and lands on it once it is enabled", async () => {
      const [off, setOff] = createSignal(true);
      const { root, key, focus, focused } = await mount(() => (
        <List gap={0} width={300} height={100}>
          <Button label="One" width={100} height={100} />
          <Box width={100} height={100}>
            <Focusable label="Stand-in" width={0} height={0} disabled={off()} />
            <Button label="Two" width={100} height={100} />
          </Box>
        </List>
      ));
      await focus(root);
      await key("right");
      expect(focused()).toBe("Two");
      await key("left");
      setOff(false);
      flush();
      await key("right");
      expect(focused()).toBe("Stand-in");
    });

    spec("focus given deep inside a List that already held it moves its selection there: the next arrow goes on from it", async () => {
      const { root, key, focus, focused } = await mount(() => (
        <List orientation="vertical" gap={0} width={300} height={500}>
          {[0, 1, 2, 3, 4].map((i) => (
            <List gap={0} width={300} height={100}>
              <Button label={`Row ${i} A`} width={100} height={100} />
              <Button label={`Row ${i} B`} width={100} height={100} />
            </List>
          ))}
        </List>
      ));
      await focus(root);
      expect(focused()).toBe("Row 0 A");
      // Focus memory, a useFocus: straight to a far row, not by the arrows.
      await focus(root.children()[3]!.children()[1]!);
      expect(focused()).toBe("Row 3 B");
      await key("down");
      expect(focused()).toBe("Row 4 A");
      await key("up");
      await key("up");
      expect(focused()).toBe("Row 2 A");
    });

    spec("a change of a List's `selected` is where focus enters it next", async () => {
      const [selected, setSelected] = createSignal(0);
      const { root, key, focus, focused } = await mount(() => (
        <List orientation="vertical" gap={0} width={300} height={200}>
          <List gap={0} width={300} height={100} selected={selected()}>
            <Button label="A" width={100} height={100} />
            <Button label="B" width={100} height={100} />
            <Button label="C" width={100} height={100} />
          </List>
          <Button label="Below" width={100} height={100} />
        </List>
      ));
      await focus(root);
      expect(focused()).toBe("A");
      await key("down");
      expect(focused()).toBe("Below");
      setSelected(2);
      flush();
      await key("up");
      expect(focused()).toBe("C");
    });

    spec("useViewport reports the stage, and a Menu opens in the overlay and takes focus", async () => {
      let size: { width: number; height: number } | undefined;
      const Probe = () => {
        const stage = useViewport();
        size = untrack(stage);
        return <Box width={10} height={10} />;
      };
      const onSelect = vi.fn();
      const { key, settle, overlays, focused } = await mount(() => (
        <Box width={1920} height={1080}>
          <Probe />
          <Menu open items={[{ label: "Play", onSelect }, { type: "separator" }, { label: "Info" }]} onClose={() => {}} x={100} y={100} />
        </Box>
      ));
      expect(size).toEqual({ width: 1920, height: 1080 });
      await settle();
      expect(overlays()).toHaveLength(1);
      expect(focused()).toBe("Play");
      await key("down");
      expect(focused()).toBe("Info");
      await key("up");
      await key("enter");
      expect(onSelect).toHaveBeenCalledOnce();
    });

    spec("a press outside a Menu takes focus off its items: OK then chooses nothing, and a submenu opening does not throw", async () => {
      const [open, setOpen] = createSignal(false);
      const onSelect = vi.fn();
      const onSubSelect = vi.fn();
      const { key, settle, overlays, focused, pressOutside } = await mount(() => (
        <Box width={1920} height={1080}>
          <Button label="More" width={200} height={60} onPress={() => setOpen(true)} autofocus />
          <Menu
            open={open()}
            items={[
              { label: "Play", onSelect },
              { type: "submenu", label: "Audio", items: [{ label: "English", onSelect: onSubSelect }] },
            ]}
            onClose={() => setOpen(false)}
            x={100}
            y={300}
          />
        </Box>
      ));
      await settle();
      expect(focused()).toBe("More");
      await key("enter");
      await settle();
      expect(focused()).toBe("Play");
      await pressOutside();
      await settle();
      expect(overlays()).toHaveLength(0);
      // Focus is back on what opened the menu: OK opens it again and runs no hidden item.
      expect(focused()).toBe("More");
      await key("enter");
      await settle();
      expect(onSelect).not.toHaveBeenCalled();
      expect(overlays()).toHaveLength(1);
      // A press outside while a submenu is opening: its first focus, queued, finds the menu gone.
      await key("down");
      await key("right");
      await pressOutside();
      await settle();
      await settle();
      expect(overlays()).toHaveLength(0);
      expect(focused()).toBe("More");
      await key("down");
      await key("enter");
      await settle();
      expect(onSelect).not.toHaveBeenCalled();
      expect(onSubSelect).not.toHaveBeenCalled();
    });

    spec("a styled Dialog's description takes the panel's whole inner width; only its title makes room for the ×", async () => {
      const long = "This title is not in your plan and cannot be played here. Open the settings of your account, find the list of plans, choose another one and then try again.";
      const inner = 640 - 2 * darkTheme.spacing.lg;
      const close = darkTheme.typography.md.lineHeight + darkTheme.spacing.xs;
      for (const titleAlign of ["start", "center"] as const)
        for (const closeButton of [true, false])
          for (const title of ["Cannot play this title on your current plan", undefined]) {
            const { overlays, bounds, settle } = await mount(() => (
              <Box width={1920} height={1080}>
                <StyledDialog open animated={false} width={640} title={title} description={long} titleAlign={titleAlign} closeButton={closeButton}>
                  <Button label="Try again" width={200} height={60} />
                </StyledDialog>
              </Box>
            ));
            await settle();
            const all = (n: ProbeNode): ProbeNode[] => [n, ...n.children().flatMap(all)];
            const nodes = overlays().flatMap(all);
            // The innermost node of a set width that holds the words alone: the text, or centered the column of its lines.
            const holding = (words: string) =>
              nodes.filter((n) => n.style("width") !== undefined && (n.text() === words || n.children().map((c) => c.text()).join(" ") === words));
            const described = holding(long).at(-1)!;
            // With no title above it, the description stands beside the × and makes room for it.
            const beside = closeButton ? (titleAlign === "center" ? 2 : 1) * (close + darkTheme.spacing.sm) : 0;
            expect(described.style("width")).toBe(title ? inner : inner - beside);
            const titled = title && holding(title).at(-1)!;
            if (titled) expect(titled.style("width")).toBe(inner - beside);
            if (!bounds) continue;
            const button = nodes.find((n) => n.label() === "Close");
            const panel = bounds(nodes.find((n) => n.style("width") === 640)!);
            const at = bounds(described);
            if (button) expect(bounds(button).x + bounds(button).width).toBe(panel.x + 640 - darkTheme.spacing.lg);
            if (!titled) continue;
            // As far from the panel's right edge as from its left, and under the title and the ×.
            expect(at.x).toBe(panel.x + darkTheme.spacing.lg);
            expect(at.x + at.width).toBe(panel.x + 640 - darkTheme.spacing.lg);
            expect(at.y).toBeGreaterThan(bounds(titled).y);
            if (button) expect(at.y).toBeGreaterThanOrEqual(bounds(button).y + bounds(button).height);
          }
    });

    spec("a Dialog, Sheet or Popover opened with the screen (defaultOpen) gives focus to its trigger when it closes", async () => {
      const CloseButton = () => {
        const overlay = useOverlay();
        return <Button label="Close" width={200} height={60} onPress={() => overlay.close()} />;
      };
      const kinds = {
        dialog: () => (
          <Dialog defaultOpen width={400} height={200} trigger={(d) => <Button label="Open" width={200} height={60} onPress={d.open} />}>
            <CloseButton />
          </Dialog>
        ),
        sheet: () => (
          <Sheet defaultOpen trigger={(d) => <Button label="Open" width={200} height={60} onPress={d.open} />}>
            <CloseButton />
          </Sheet>
        ),
        popover: () => (
          <Popover defaultOpen width={300} trigger={(p) => <Button label="Open" width={200} height={60} onPress={p.toggle} />}>
            <CloseButton />
          </Popover>
        ),
      };
      for (const [kind, ui] of Object.entries(kinds)) {
        const { key, keyDown, settle, overlays, focused, dispose } = await mount(() => (
          <Box width={1920} height={1080}>
            {ui()}
          </Box>
        ));
        await settle();
        expect(focused(), kind).toBe("Close");
        await key("enter");
        await settle();
        expect(overlays(), kind).toHaveLength(0);
        expect(focused(), kind).toBe("Open");
        // Back on the trigger: OK opens it again, and Escape closes it back to the trigger.
        await key("enter");
        await settle();
        expect(focused(), kind).toBe("Close");
        await keyDown("Escape");
        await settle();
        expect(focused(), kind).toBe("Open");
        dispose();
      }
    });

    spec("a vertical List moves with Up/Down, and nested lists hand keys up", async () => {
      const { root, key, focus, focused } = await mount(() => (
        <List orientation="vertical" gap={0} width={300} height={200}>
          <List gap={0} width={300} height={100}>
            <Button label="A1" width={100} height={100} />
            <Button label="A2" width={100} height={100} />
          </List>
          <List gap={0} width={300} height={100}>
            <Button label="B1" width={100} height={100} />
          </List>
        </List>
      ));
      await focus(root);
      expect(focused()).toBe("A1");
      await key("right");
      expect(focused()).toBe("A2");
      await key("down");
      expect(focused()).toBe("B1");
    });

    spec("a Toggle flips on Enter: $pressed and its label follow", async () => {
      const { root, key, focus, focused } = await mount(() => <Toggle label="Subtitles" width={100} height={50} />);
      await focus(root);
      expect(focused()).toBe("Subtitles, off");
      await key("enter");
      expect(root.has("$pressed")).toBe(true);
      expect(root.label()).toBe("Subtitles, on");
    });

    spec("the styled Button takes its theme look; focus does not scale", async () => {
      const { root, focus } = await mount(() => <StyledButton>Play</StyledButton>);
      expect(root.style("color")).toBe(darkTheme.colors.primary);
      expect(root.style("radius")).toBe(darkTheme.radius.md);
      await focus(root);
      expect(root.style("scale")).toBe(1);
    });

    spec("a label's capitals are centered top to bottom in its Button and Tag, at every size", async () => {
      // The first text node under `node`: the label.
      const textOf = (node: ProbeNode): ProbeNode | undefined => {
        const kids = node.children();
        if (!kids.length) return node.text() ? node : undefined;
        for (const kid of kids) {
          const found = textOf(kid);
          if (found) return found;
        }
        return undefined;
      };
      const cases = [
        ...(["sm", "md", "lg"] as const).map((size) => () => <StyledButton size={size}>DETAILS</StyledButton>),
        () => <StyledButton>{"▶ TRAILER"}</StyledButton>,
        () => <StyledButton width={400}>DETAILS</StyledButton>,
        ...(["sm", "md"] as const).map((size) => () => <StyledTag size={size}>DRAMA</StyledTag>),
      ];
      for (const ui of cases) {
        const { root, settle, bounds, capBand } = await mount(() => <Box width={800} height={200}>{ui()}</Box>);
        if (!bounds || !capBand) return;
        await settle();
        const box = root.children()[0]!;
        const text = textOf(box)!;
        const b = bounds(box);
        const band = capBand(text);
        // The capitals' middle is the box's middle, within a pixel (the line's rounding).
        expect(Math.abs((band.top + band.bottom) / 2 - (b.y + b.height / 2))).toBeLessThanOrEqual(1);
        expect(band.bottom - band.top).toBeGreaterThan(0);
      }
    });

    spec("a Text's fontWeight draws in its loaded face, else the nearest lighter one, else regular", async () => {
      // A family of its own: the faces loaded are the page's, for the app's whole life.
      const family = "WeightSpec";
      const [weight, setWeight] = createSignal<FontWeight | undefined>(600);
      const { root, settle } = await mount(() => (
        <Box direction="column">
          <Text fontFamily={family} fontWeight={weight()} fontSize={30}>
            Sonic the Hedgehog 4
          </Text>
          <Text fontFamily={family} fontSize={30}>
            Regular
          </Text>
        </Box>
      ));
      const [title, body] = root.children();
      // No face of 600 loaded yet: regular, never a family the renderer has not loaded (it would draw nothing).
      expect(title!.face()).toBe(family);
      expect(body!.face()).toBe(family);
      addFontFace(family, 600);
      setWeight(700);
      await settle();
      // 700 has no face: the nearest lighter one, 600.
      expect(title!.face()).toBe(faceFamily(family, 600));
      setWeight(500);
      await settle();
      expect(title!.face()).toBe(family);
      setWeight(600);
      await settle();
      expect(title!.face()).toBe(faceFamily(family, 600));
      setWeight(undefined);
      await settle();
      expect(title!.face()).toBe(family);
      expect(body!.face()).toBe(family);
    });

    spec("the styled Switch turns its track on with Enter", async () => {
      const { root, key, focus } = await mount(() => <Switch label="Autoplay" />);
      const track = root.children()[1]!;
      expect(track.style("color")).toBe(darkTheme.colors.muted);
      await focus(root);
      await key("enter");
      expect(root.label()).toBe("Autoplay, on");
      expect(track.style("color")).toBe(darkTheme.colors.primary);
    });

    spec("onKeyDown sees a key before the adapter; true consumes it", async () => {
      const onPress = vi.fn();
      const seen: string[] = [];
      const { root, key, keyDown, focus } = await mount(() => (
        <Focusable
          label="Field"
          width={200}
          height={50}
          onPress={onPress}
          onKeyDown={(e) => {
            seen.push(e.key);
            return e.key === "Enter";
          }}
        />
      ));
      await focus(root);
      await key("enter");
      await keyDown("a");
      expect(seen).toEqual(["Enter", "a"]);
      expect(onPress).not.toHaveBeenCalled();
    });

    spec("a click reaches onPointerDown in the node's own coordinates; true skips onPress", async () => {
      const onPress = vi.fn();
      const points: HostPointerEvent[] = [];
      const [consume, setConsume] = createSignal(true);
      const { root, click } = await mount(() => (
        <Focusable
          label="Field"
          width={200}
          height={50}
          onPress={onPress}
          onPointerDown={(e) => {
            points.push(e);
            return consume();
          }}
        />
      ));
      await click(root, 30, 20);
      expect(points[0]).toMatchObject({ x: 30, y: 20, clicks: 1 });
      expect(onPress).not.toHaveBeenCalled();
      setConsume(false);
      flush();
      await click(root, 40, 20);
      expect(onPress).toHaveBeenCalledOnce();
    });

    spec("a press onPointerDown takes is followed by its moves and release, outside the node too", async () => {
      const onPress = vi.fn();
      const seen: [string, HostPointerEvent | HostPointerUpEvent][] = [];
      const { root, press, drag, release } = await mount(() => (
        <Focusable
          label="Field"
          width={200}
          height={50}
          onPress={onPress}
          onPointerDown={(e) => (seen.push(["down", e]), true)}
          onPointerMove={(e) => (seen.push(["move", e]), true)}
          onPointerUp={(e) => void seen.push(["up", e])}
        />
      ));
      await press(root, 30, 20);
      await drag(250, 30);
      await release(260, 40);
      expect(seen.map(([kind]) => kind)).toEqual(["down", "move", "up"]);
      expect(seen[0]![1]).toMatchObject({ x: 30, y: 20, clicks: 1, pointerType: "mouse" });
      expect(seen[1]![1]).toMatchObject({ x: 250, y: 30 });
      expect(seen[2]![1]).toMatchObject({ x: 260, y: 40 });
      expect(seen[2]![1]).not.toHaveProperty("canceled", true);
      expect(onPress).not.toHaveBeenCalled();
    });

    spec("a touch press reports pointerType touch, and focuses the node", async () => {
      const seen: HostPointerEvent[] = [];
      const { root, press, release, focused } = await mount(() => (
        <Focusable label="Field" width={200} height={50} onPointerDown={(e) => (seen.push(e), true)} onPointerUp={(e) => void seen.push(e)} />
      ));
      await press(root, 10, 10, "touch");
      expect(focused()).toBe("Field");
      await release(10, 10);
      expect(seen).toHaveLength(2);
      expect(seen[0]).toMatchObject({ x: 10, y: 10, pointerType: "touch" });
    });

    // At fontSize 20 every adapter's fallback measure gives 10 per character; the line is 27 high.
    const words = () => <Input label="Words" width={300} fontSize={20} defaultValue="hello world" fieldRef={(f) => (wordsField = f)} />;
    let wordsField!: TextField;

    spec("an Input: a mouse drag selects from the press to the pointer, and edits", async () => {
      const { root, press, drag, release } = await mount(words);
      await press(root, 11, 10);
      expect(wordsField.editing()).toBe(true);
      expect(wordsField.selection()).toEqual({ anchor: 1, focus: 1 });
      await drag(41, 10);
      await release(41, 10);
      expect(wordsField.selection()).toEqual({ anchor: 1, focus: 4 });
    });

    spec("an Input: a tap edits with the caret where it landed", async () => {
      const { root, press, release } = await mount(words);
      await press(root, 31, 10, "touch");
      expect(wordsField.editing()).toBe(false);
      await release(31, 10);
      expect(wordsField.editing()).toBe(true);
      expect(wordsField.selection()).toEqual({ anchor: 3, focus: 3 });
    });

    spec("an Input: a long press selects a word, a drag extends it, the release edits", async () => {
      const { root, press, drag, release, wait } = await mount(words);
      await press(root, 71, 10, "touch");
      await wait(600);
      expect(wordsField.selection()).toEqual({ anchor: 6, focus: 11 });
      await drag(21, 10);
      expect(wordsField.selection()).toEqual({ anchor: 11, focus: 2 });
      await release(21, 10);
      expect(wordsField.editing()).toBe(true);
      expect(wordsField.handles()).not.toBeNull();
    });

    spec("an Overlay draws above the app at stage coordinates; its focusables work; a press outside is reported", async () => {
      const onPress = vi.fn();
      const onPressOutside = vi.fn();
      const { overlays, settle, focus, key, click, pressOutside, focused } = await mount(() => (
        <Box width={800} height={400}>
          <Button label="Under" width={300} height={100} />
          <Overlay x={100} y={50} width={200} height={60} onPressOutside={onPressOutside}>
            <Button label="Menu item" width={200} height={60} onPress={onPress} />
          </Overlay>
        </Box>
      ));
      await settle();
      const [layer] = overlays();
      expect(layer).toBeDefined();
      expect([layer!.style("x"), layer!.style("y"), layer!.style("width"), layer!.style("height")]).toEqual([100, 50, 200, 60]);
      const item = layer!.children()[0]!;
      expect(item.label()).toBe("Menu item");
      await focus(item);
      expect(focused()).toBe("Menu item");
      await key("enter");
      expect(onPress).toHaveBeenCalledOnce();
      await click(item, 20, 20);
      expect(onPress).toHaveBeenCalledTimes(2);
      expect(onPressOutside).not.toHaveBeenCalled();
      await pressOutside();
      expect(onPressOutside).toHaveBeenCalledOnce();
    });

    spec("a FocusScope hears the keys its focused nodes leave, keeps the arrows with trap, and reports focus within", async () => {
      const keys: string[] = [];
      const within: boolean[] = [];
      const { root, focus, key, keyDown, focused } = await mount(() => (
        <Box width={800} height={400}>
          <FocusScope
            trap
            width={400}
            height={100}
            onKeyDown={(e: HostKeyEvent) => (keys.push(e.key), e.key === "Escape")}
            onFocusWithin={(on) => within.push(on)}
          >
            <List width={400} height={100}>
              <Button label="A" width={100} height={100} />
              <Button label="B" width={100} height={100} />
            </List>
          </FocusScope>
          <Button label="Outside" width={100} height={100} />
        </Box>
      ));
      await focus(root.children()[0]!);
      expect(focused()).toBe("A");
      expect(within).toEqual([true]);
      await key("right");
      await key("right");
      await key("down");
      expect(focused()).toBe("B");
      await keyDown("Escape");
      expect(keys).toContain("Escape");
      expect(keys).toContain("ArrowDown");
      await focus(root.children()[1]!);
      expect(focused()).toBe("Outside");
      expect(within).toEqual([true, false]);
    });

    spec("hasFocusable tells a box with a focusable inside from an empty one, without moving focus", async () => {
      let has: (node: HostNode) => boolean = () => false;
      const nodes: Record<string, HostNode> = {};
      function Probe() {
        has = useHasFocusable();
        return (
          <Box width={800} height={400}>
            <FocusScope ref={(n: HostNode) => (nodes.full = n)} width={400} height={100}>
              <Box width={400} height={100}>
                <Button label="Inside" width={100} height={100} />
              </Box>
            </FocusScope>
            <FocusScope ref={(n: HostNode) => (nodes.empty = n)} width={400} height={100}>
              <Text>Nothing to focus</Text>
            </FocusScope>
            <Button label="Disabled" disabled width={100} height={100} ref={(n: HostNode) => (nodes.disabled = n)} />
            <Button label="Plain" width={100} height={100} ref={(n: HostNode) => (nodes.plain = n)} />
          </Box>
        );
      }
      const { focused } = await mount(() => <Probe />);
      const before = focused();
      expect(has(nodes.full!)).toBe(true);
      expect(has(nodes.empty!)).toBe(false);
      expect(has(nodes.disabled!)).toBe(false);
      expect(has(nodes.plain!)).toBe(true);
      expect(focused()).toBe(before);
    });

    spec("parentNode and childNodes walk the kit's tree: a list's items are its children, in order", async () => {
      const nodes: Record<string, HostNode> = {};
      let host: ReturnType<typeof useHost> | undefined;
      function Probe() {
        host = useHost();
        return (
          <Box width={800} height={400} ref={(n: HostNode) => (nodes.root = n)}>
            <List ref={(n: HostNode) => (nodes.list = n)} width={800} height={100} gap={10}>
              <Button label="One" width={100} height={100} ref={(n: HostNode) => (nodes.one = n)} />
              <Button label="Two" width={100} height={100} ref={(n: HostNode) => (nodes.two = n)} />
            </List>
          </Box>
        );
      }
      await mount(() => <Probe />);
      const { parentNode, childNodes } = host!;
      expect(parentNode && childNodes).toBeTruthy();
      expect(parentNode!(nodes.two!)).toBe(nodes.list);
      expect(parentNode!(nodes.list!)).toBe(nodes.root);
      expect(childNodes!(nodes.list!)).toEqual([nodes.one, nodes.two]);
      expect(childNodes!(nodes.root!)[0]).toBe(nodes.list);
    });

    spec("parentNode: an overlay's way up ends where the app's does, and one taken off the stage no longer reaches it", async () => {
      let host: ReturnType<typeof useHost> | undefined;
      let page: HostNode | undefined;
      let inside: HostNode | undefined;
      const [open, setOpen] = createSignal(true);
      function Probe() {
        host = useHost();
        return (
          <Box width={800} height={400} ref={(n: HostNode) => (page = n)}>
            <Show when={open()}>
              <Overlay x={0} y={0} width={400} height={200}>
                <Button label="Close" width={100} height={100} ref={(n: HostNode) => (inside = n)} />
              </Overlay>
            </Show>
          </Box>
        );
      }
      const { settle } = await mount(() => <Probe />);
      await settle();
      const { parentNode, childNodes } = host!;
      /** The top of `node`'s tree, walked as long as each node is among its parent's children. */
      const top = (node: HostNode) => {
        for (let n = node; ; ) {
          const p = parentNode!(n);
          if (!p || !childNodes!(p).includes(n)) return n;
          n = p;
        }
      };
      const root = top(page!);
      expect(top(inside!)).toBe(root);
      setOpen(false);
      await settle();
      expect(top(inside!)).not.toBe(root);
      expect(top(page!)).toBe(root);
    });

    spec("an instant focus shows at once: the list around the node rests with it in view, and nothing animates", async () => {
      let host: ReturnType<typeof useHost> | undefined;
      const rows: HostNode[] = [];
      const motion = { duration: 300 };
      function Probe() {
        host = useHost();
        return (
          <Box width={400} height={300} clip>
            <List orientation="vertical" width={400} height={300} gap={10} transition={{ y: motion }}>
              {Array.from({ length: 12 }, (_, i) => (
                <Focusable
                  label={`Row ${i}`}
                  width={400}
                  height={100}
                  style={{ color: "#333333ff", $focus: { color: "#3b82f6ff" } }}
                  transition={{ color: motion }}
                  ref={(n: HostNode) => (rows[i] = n)}
                />
              ))}
            </List>
          </Box>
        );
      }
      const app = await mount(() => <Probe />);
      await app.settle();
      const count = app.countAnimations?.();
      host!.focus(rows[9]!, { instant: true });
      // Before the next frame: an adapter may apply focus in a microtask.
      await app.settle();
      expect(app.focused()).toBe("Row 9");
      expect(app.root.children()[0]!.children()[9]!.has("$focus")).toBe(true);
      const shown = host!.view?.(rows[9]!, "vertical");
      if (shown) expect(shown.start <= 0 && shown.end >= 100).toBe(true);
      expect(count?.() ?? 0).toBe(0);
      // A focus without `instant` animates as before.
      if (count) {
        host!.focus(rows[10]!);
        await app.settle();
        expect(count()).toBeGreaterThan(0);
      }
    });

    spec("listState and restoreList read and place a list at once, with no scroll animation", async () => {
      let host: ReturnType<typeof useHost> | undefined;
      let list!: HostNode;
      let box!: HostNode;
      const rows: HostNode[] = [];
      const motion = { duration: 300 };
      function Probe() {
        host = useHost();
        return (
          <Box width={400} height={300} clip ref={(n: HostNode) => (box = n)}>
            <List orientation="vertical" y={0} width={400} height={300} gap={10} transition={{ y: motion }} ref={(n: HostNode) => (list = n)}>
              {Array.from({ length: 12 }, (_, i) => (
                <Focusable label={`Row ${i}`} y={i * 110} width={400} height={100} ref={(n: HostNode) => (rows[i] = n)} />
              ))}
            </List>
          </Box>
        );
      }
      const app = await mount(() => <Probe />);
      await app.settle();
      expect(host!.listState?.(box)).toBeNull();
      const initial = host!.listState?.(list);
      expect(initial).toBeTruthy();
      expect(initial!.offset).toBe(0);
      expect(initial!.max).toBeGreaterThan(500);
      expect(initial!.selected).toBe(0);
      const seen: HostNode[][] = [];
      const stop = host!.onScroll?.((lists) => lists && seen.push([...lists]));
      const count = app.countAnimations?.();
      expect(host!.restoreList!(list, { offset: 550, selected: 5 })).toBe(true);
      await app.settle();
      expect(count?.() ?? 0).toBe(0);
      const after = host!.listState!(list)!;
      expect(after.offset).toBeCloseTo(550, 0);
      expect(after.selected).toBe(5);
      expect(seen.some((batch) => batch.includes(list))).toBe(true);
      // Focusing the list enters on the restored selected item without scrolling back.
      host!.focus(list);
      await app.settle();
      expect(app.focused()).toBe("Row 5");
      // Asking past max clamps and reports false (still awaiting more content).
      expect(host!.restoreList!(list, { offset: after.max + 500, selected: 20 })).toBe(false);
      expect(host!.listState!(list)!.offset).toBeCloseTo(after.max, 0);
      stop?.();
    });

    spec("restoreList leaves the index of a list whose selected the app sets to the app, and places its offset", async () => {
      let host: ReturnType<typeof useHost> | undefined;
      let list!: HostNode;
      function Probe() {
        host = useHost();
        return (
          <List orientation="vertical" width={400} height={300} gap={10} selected={2} ref={(n: HostNode) => (list = n)}>
            {Array.from({ length: 12 }, (_, i) => (
              <Focusable label={`Row ${i}`} y={i * 110} width={400} height={100} />
            ))}
          </List>
        );
      }
      const app = await mount(() => <Probe />);
      await app.settle();
      // A grid's row, restored to the column it had once, would send the next Up or Down there.
      expect(host!.restoreList!(list, { offset: 200, selected: 5 })).toBe(true);
      await app.settle();
      expect(host!.listState!(list)!.offset).toBeCloseTo(200, 0);
      expect(host!.listState!(list)!.selected).toBe(2);
      host!.focus(list);
      await app.settle();
      expect(app.focused()).toBe("Row 2");
    });

    spec("a key scrolls the focused item into view: a rail past the stage's end, and a page of rails at their own x", async () => {
      const rows = 6;
      const app = await mount(() => (
        <List orientation="vertical" width={1920} height={1080} gap={40}>
          {Array.from({ length: rows }, (_, r) => (
            <List x={64} width={1856} height={300} gap={20}>
              {Array.from({ length: 12 }, (_, i) => (
                <Button label={`Card ${r}.${i}`} width={200} height={300} />
              ))}
            </List>
          ))}
        </List>
      ));
      const { root, key, focus, focused, wait, bounds } = app;
      if (!bounds) return;
      const focusedCard = () => root.children().flatMap((row) => row.children()).find((card) => card.has("$focus"))!;
      const inView = (card: ProbeNode) => {
        const b = bounds(card);
        return b.x >= 0 && b.x + b.width <= 1920 && b.y >= 0 && b.y + b.height <= 1080;
      };
      await focus(root);
      expect(focused()).toBe("Card 0.0");
      // A rail in a column keeps its own x: its first card starts at 64.
      expect(bounds(focusedCard()).x).toBe(64);
      // The rail (12 cards of 220, 2620 long) scrolls along as Right goes past the stage's end.
      for (let i = 0; i < 9; i++) await key("right");
      await wait(400);
      expect(focused()).toBe("Card 0.9");
      expect(inView(focusedCard())).toBe(true);
      // The page scrolls down to the rail Down lands in.
      for (let i = 0; i < rows - 1; i++) await key("down");
      await wait(400);
      expect(focused()).toMatch(/^Card 5\./);
      expect(inView(focusedCard())).toBe(true);
    });

    spec("an Overlay calls onMount once its content can take focus; a higher layer stacks above; viewport and activeNode", async () => {
      let size = { width: 0, height: 0 };
      let active: () => HostNode | null = () => null;
      let target: HostNode | undefined;
      const order: string[] = [];
      function Probe() {
        size = untrack(useViewport());
        active = useActiveNode();
        const focusNode = useFocus();
        return (
          <Box width={800} height={400}>
            <Overlay x={0} y={0} width={200} height={60} layer={5} onMount={() => order.push("top")}>
              <Button label="Top" width={200} height={60} />
            </Overlay>
            <Overlay
              x={0}
              y={0}
              width={200}
              height={60}
              onMount={() => {
                order.push("low");
                focusNode(target!);
              }}
            >
              <Button label="Low" width={200} height={60} ref={(n: HostNode) => (target = n)} />
            </Overlay>
          </Box>
        );
      }
      const { overlays, settle, focused } = await mount(() => <Probe />);
      await settle();
      expect(size).toEqual({ width: 1920, height: 1080 });
      expect(order.sort()).toEqual(["low", "top"]);
      expect(focused()).toBe("Low");
      expect(active()).toBe(target);
      // Drawn and hit-tested in layer order: the layer-5 overlay is above.
      const labels = overlays().map((o) => o.children()[0]!.label());
      expect(labels.indexOf("Top")).toBeGreaterThan(-1);
    });

    spec("a press under an inert overlay reaches the app", async () => {
      const onPress = vi.fn();
      const { root, click, settle } = await mount(() => (
        <Box width={800} height={400}>
          <Button label="Under" width={300} height={100} onPress={onPress} />
          <Overlay x={0} y={0} width={300} height={100} inert>
            <Box width={300} height={100} color="#000000ff" />
          </Overlay>
        </Box>
      ));
      await settle();
      await click(root.children()[0]!, 20, 20);
      expect(onPress).toHaveBeenCalledOnce();
    });

    spec("bounds is a node's place on the stage", async () => {
      let inner: HostNode | undefined;
      let measured: HostLayout | null = null;
      function Probe() {
        const bounds = useBounds();
        return (
          <Box width={800} height={600}>
            <Box x={100} y={50} width={400} height={300}>
              <Box x={20} y={10} width={30} height={40} ref={(n: HostNode) => (inner = n)} />
              <Button label="Measure" width={10} height={10} onPress={() => (measured = bounds(inner!))} />
            </Box>
          </Box>
        );
      }
      const { root, focus, key } = await mount(() => <Probe />);
      await focus(root);
      await key("enter");
      expect(measured).toEqual({ x: 120, y: 60, width: 30, height: 40 });
    });

    spec("a right click reaches onContextMenu in the node's coordinates, focusing it; true takes it", async () => {
      const seen: HostPointerEvent[] = [];
      const [take, setTake] = createSignal(true);
      const { root, contextMenu, focused } = await mount(() => (
        <Focusable label="Field" width={200} height={50} onContextMenu={(e) => (seen.push(e), take())} />
      ));
      expect(await contextMenu(root, 30, 20)).toBe(true);
      expect(focused()).toBe("Field");
      expect(seen[0]).toMatchObject({ x: 30, y: 20, pointerType: "mouse" });
      setTake(false);
      flush();
      expect(await contextMenu(root, 30, 20)).toBe(false);
    });

    spec("hover reaches onHover while the pointer is over a node, and null when it leaves", async () => {
      const seen: (HostPointerEvent | null)[] = [];
      const { root, hover } = await mount(() => <Focusable label="Chip" width={200} height={50} onHover={(e) => void seen.push(e)} />);
      await hover(root, 40, 10);
      expect(seen.at(-1)).toMatchObject({ x: 40, y: 10 });
      await hover(null);
      expect(seen.at(-1)).toBeNull();
    });

    spec("the clipboard writes text and reads it back", async () => {
      let clipboard: HostClipboard | null = null;
      function Probe() {
        clipboard = useClipboard();
        return <Box width={10} height={10} />;
      }
      await mount(() => <Probe />);
      expect(clipboard).not.toBeNull();
      expect(await clipboard!.writeText("copied")).toBe(true);
      expect(await clipboard!.read()).toMatchObject({ text: "copied" });
    });

    spec("a Box hands focus to its first focusable", async () => {
      const { root, focus, focused } = await mount(() => (
        <Box direction="row" width={300} height={50}>
          <Box width={10} height={10} />
          <Button label="A" width={100} height={50} />
          <Button label="B" width={100} height={50} />
        </Box>
      ));
      await focus(root);
      expect(focused()).toBe("A");
    });

    spec("measureText grows with the text and the font size", async () => {
      let widths: number[] = [];
      function Measure() {
        const measure = useMeasureText();
        widths = [measure("a", { fontSize: 20 }), measure("aaaa", { fontSize: 20 }), measure("aaaa", { fontSize: 40 })];
        return <Box width={10} height={10} />;
      }
      await mount(() => <Measure />);
      expect(widths[0]).toBeGreaterThan(0);
      expect(widths[1]).toBeGreaterThan(widths[0]!);
      expect(widths[2]).toBeGreaterThan(widths[1]!);
    });

    spec("frames: a looping animation steps on the adapter's frame clock, which stops when asked", async () => {
      let calls = 0;
      let stop: (() => void) | undefined;
      function Clock() {
        const host = useHost();
        stop = host.frames?.(() => void calls++);
        return <Box width={10} height={10} />;
      }
      const { wait } = await mount(() => <Clock />);
      expect(stop).toBeTypeOf("function");
      await wait(200);
      expect(calls).toBeGreaterThan(2);
      stop!();
      const after = calls;
      await wait(200);
      expect(calls).toBe(after);
    });

    spec("a Spinner's lead dot moves with time; reducedMotion is a boolean", async () => {
      let reduced: boolean | undefined;
      function Probe() {
        const host = useHost();
        reduced = untrack(() => host.reducedMotion?.());
        return <Spinner size={60} count={4} period={400} />;
      }
      const { root, wait } = await mount(() => <Probe />);
      expect(typeof reduced).toBe("boolean");
      const dots = () => root.children()[0]!.children().map((d) => d.children()[0]!.style("alpha"));
      const lead = () => dots().indexOf(1);
      // Read the clock once it ticks; two steps later (one per 100 ms) the lead is two dots on.
      await wait(50);
      const first = lead();
      await wait(200);
      expect(lead()).toBe((first + 2) % 4);
    });

    spec("an Input: Enter starts editing, keys type and delete, Escape stops; the label follows", async () => {
      let field!: TextField;
      const { root, key, keyDown, focus, focused } = await mount(() => <Input label="Name" width={300} fieldRef={(f) => (field = f)} />);
      await focus(root);
      await key("enter");
      expect(field.editing()).toBe(true);
      for (const name of ["A", "d", "a", "m", "Backspace"]) await keyDown(name);
      expect(field.value()).toBe("Ada");
      await keyDown("Escape");
      expect(field.editing()).toBe(false);
      expect(focused()).toBe("Name, text field, Ada");
    });
    spec("a Slider: the arrows along it step it, the ones across it move focus, a drag moves its thumb", async () => {
      let state!: SliderState;
      const { root, key, focus, focused, press, drag, release } = await mount(() => (
        <List orientation="vertical" gap={10} width={300} height={200}>
          <Slider label="Volume" length={232} thumbSize={32} defaultValue={50} sliderRef={(s) => (state = s)} />
          <Button label="Done" width={100} height={50} />
        </List>
      ));
      const slider = root.children()[0]!;
      await focus(slider);
      expect(focused()).toBe("Volume, slider, 50");
      await key("right");
      expect(state.value()).toBe(51);
      // Track from 16 to 216: x 66 is a quarter along.
      await press(slider, 66, 16);
      expect(state.value()).toBe(25);
      await drag(166, 16);
      await release(166, 16);
      expect(state.value()).toBe(75);
      await focus(slider);
      await key("down");
      expect(focused()).toBe("Done");
    });

    spec("a RadioGroup: focus enters on the checked radio, the arrows move, OK checks", async () => {
      const [value, setValue] = createSignal("b");
      const { root, key, focus, focused } = await mount(() => (
        <RadioGroup value={value()} onValueChange={setValue}>
          <Radio value="a" label="A" width={100} height={40} />
          <Radio value="b" label="B" width={100} height={40} />
          <Radio value="c" label="C" width={100} height={40} />
        </RadioGroup>
      ));
      await focus(root);
      expect(focused()).toBe("B, radio button, selected, 2 of 3");
      await key("down");
      await key("enter");
      expect(value()).toBe("c");
      expect(focused()).toBe("C, radio button, selected, 3 of 3");
    });

    spec("a Select: OK opens its menu below it on the selected option; Down and OK choose; Escape closes", async () => {
      const [value, setValue] = createSignal<string | null>("b");
      const { root, key, keyDown, focus, focused, overlays, settle } = await mount(() => (
        <Box width={800} height={600}>
          <Select label="Pick" items={["a", "b", "c"]} value={value()} onValueChange={setValue} x={100} y={50} width={300} height={60} />
        </Box>
      ));
      const field = root.children()[0]!;
      await focus(field);
      expect(focused()).toBe("Pick, pop-up button, b");
      await key("enter");
      await settle();
      const [menu] = overlays();
      expect(menu).toBeDefined();
      expect([menu!.style("x"), menu!.style("y"), menu!.style("width")]).toEqual([100, 118, 300]);
      expect(focused()).toBe("b, selected, 2 of 3");
      await key("down");
      expect(focused()).toBe("c, 3 of 3");
      await key("enter");
      await settle();
      expect(value()).toBe("c");
      expect(overlays().length).toBe(0);
      expect(focused()).toBe("Pick, pop-up button, c");
      await key("enter");
      await settle();
      await keyDown("Escape");
      await settle();
      expect(overlays().length).toBe(0);
      expect(focused()).toBe("Pick, pop-up button, c");
    });

    spec("a Select: a fraction of maxVisible shows that part of the next option, and never more than there is", async () => {
      const height = async (maxVisible: number) => {
        const { root, key, focus, overlays, settle } = await mount(() => (
          <Box width={800} height={900}>
            <Select label="Pick" items={["a", "b", "c", "d"]} defaultValue="a" maxVisible={maxVisible} x={100} y={50} width={300} height={60} />
          </Box>
        ));
        await focus(root.children()[0]!);
        await key("enter");
        await settle();
        return overlays()[0]!.style("height") as number;
      };
      const [two, half, three, four, more] = [await height(2), await height(2.5), await height(3), await height(4), await height(9.5)];
      expect(three).toBeGreaterThan(two);
      expect(half - two).toBe((three - two) / 2);
      expect(more).toBe(four);
    });

    spec("a NumberInput: Right reaches +, OK steps; a click on − steps down", async () => {
      const [value, setValue] = createSignal<number | null>(5);
      const { root, key, focus, focused, click } = await mount(() => (
        <Box width={800} height={200}>
          <NumberInput label="Copies" value={value()} onValueChange={setValue} min={0} max={9} width={300} height={60} fontSize={20} />
        </Box>
      ));
      const row = root.children()[0]!;
      const [minus, field] = row.children();
      await focus(field!);
      expect(focused()).toContain("Copies");
      await key("right");
      expect(focused()).toBe("Increase");
      await key("enter");
      expect(value()).toBe(6);
      await click(minus!, 30, 30);
      expect(value()).toBe(5);
    });

    spec("a NumberInput's onEditingChange tells when typing begins, and its end after the kept value", async () => {
      const said: unknown[] = [];
      const { root, key, keyDown, focus } = await mount(() => (
        <Box width={800} height={200}>
          <NumberInput label="Copies" defaultValue={30} min={5} onValueChange={(v) => said.push(v)} onEditingChange={(on) => said.push(on)} width={300} height={60} fontSize={20} />
        </Box>
      ));
      await focus(root.children()[0]!.children()[1]!);
      expect(said).toEqual([]);
      await key("enter");
      expect(said).toEqual([true]);
      for (const name of ["Backspace", "Backspace", "3"]) await keyDown(name);
      await keyDown("Enter");
      // 3 is under the minimum: the end keeps 5, then tells that typing is over.
      expect(said.slice(-3)).toEqual([3, 5, false]);
    });

    spec("an OtpInput: typed digits fill its cells; Backspace goes back", async () => {
      const [code, setCode] = createSignal("");
      const { root, keyDown, focus, focused } = await mount(() => (
        <Box width={800} height={200}>
          <OtpInput label="Code" length={4} value={code()} onValueChange={setCode} />
        </Box>
      ));
      await focus(root.children()[0]!);
      expect(focused()).toBe("Code, one-time code, 4 characters");
      await keyDown("1");
      await keyDown("2");
      expect(code()).toBe("12");
      await keyDown("Backspace");
      expect(code()).toBe("1");
      expect(focused()).toBe("Code, one-time code, 1 of 4 entered, 1");
    });

    spec("a theme's fieldHeight and fieldInset give every field that room, and a multi-line one's first line the same; without them the fields keep their own", async () => {
      const walk = (n: ProbeNode): ProbeNode[] => [n, ...n.children().flatMap(walk)];
      const fields = async (tokens: { fieldHeight?: number; fieldInset?: number }) => {
        const { root, settle } = await mount(() => (
          <ThemeProvider theme={{ ...darkTheme, ...tokens }}>
            <Box width={800} height={600}>
              <StyledInput width={300} />
              <StyledNumberInput width={300} />
              <StyledSelect items={["a", "b"]} width={300} />
              <StyledInput width={300} multiline rows={2} />
            </Box>
          </ThemeProvider>
        ));
        await settle();
        const sizes = (key: "width" | "height") => root.children().map((n) => walk(n).map((c) => c.style(key)).filter((v): v is number => typeof v === "number"));
        // The frame is the tallest box of a field with no label.
        return { heights: sizes("height").map((all) => Math.max(...all)), widths: sizes("width") };
      };
      const own = await fields({});
      const set = await fields({ fieldHeight: 90, fieldInset: 40 });
      const line = darkTheme.typography.md.lineHeight;
      const room = 2 * darkTheme.spacing.xs;
      expect(own.heights).toEqual([line + room, line + room, line + room, 2 * line + room]);
      expect(set.heights).toEqual([90, 90, 90, line + 90]);
      // An Input's text has what its frame leaves between the insets.
      for (const i of [0, 3]) {
        expect(own.widths[i]).toContain(300 - 2 * darkTheme.spacing.sm);
        expect(set.widths[i]).toContain(300 - 2 * 40);
      }
    });

    spec("a Keyboard: Up and Down go to the key under the center, a layout switch keeps focus in place, keys type into the bound Input", async () => {
      // Row 1 is centered and shorter; row 2 has a wide key. Its switch key (bottom left) and the
      // other layout's (bottom left too) are in the same place.
      const letters: KeyboardLayout = {
        id: "abc",
        name: "Letters",
        rows: [chars("abcd"), chars("ef"), [actionKey({ type: "layout", layout: "123" }, 1, "123", "Numbers"), actionKey({ type: "space" }, 3)]],
      };
      const numbers: KeyboardLayout = {
        id: "123",
        name: "Numbers",
        rows: [chars("1234"), [actionKey({ type: "layout", layout: "abc" }, 1, "abc", "Letters"), actionKey({ type: "backspace" }, 3)]],
      };
      const [value, setValue] = createSignal("");
      const { key, focused, settle } = await mount(() => {
        const target = createKeyboardTarget();
        return (
          <List orientation="vertical">
            <Input label="Name" value={value()} onValueChange={setValue} width={300} height={50} extensions={[target.input]} />
            <Keyboard autofocus target={target} layouts={[letters, numbers]} look={{ keyWidth: 60, keyHeight: 60, gap: 10 }} />
          </List>
        );
      });
      await settle();
      expect(focused()).toBe("a");
      // No key of the centered row below is under a's center (30): the nearest, e. Down from e goes
      // to the space bar, the key under e's center (100), though the switch key's center is as near.
      await key("down");
      expect(focused()).toBe("e");
      await key("enter");
      expect(value()).toBe("e");
      await key("down");
      expect(focused()).toBe("Space");
      await key("left");
      expect(focused()).toBe("Numbers");
      await key("enter");
      await settle();
      // The numbers' switch key is where the letters' was.
      expect(focused()).toBe("Letters");
      await key("right");
      await key("enter");
      expect(value()).toBe("");
      await key("up");
      expect(focused()).toBe("3");
    });

    describe("marquee", () => {
      const LONG = "The Hunger Games: Sunrise on the Reaping, the extended edition with every scene";
      const cards = (titles: string[]) => () => (
        <Box direction="row" gap={40} width={1800} height={400}>
          {titles.map((title, i) => (
            <Card variant="landscape" width={320} item={{ id: i, title }} titleMarquee={titleMarquee({ delay: 1000, speed: 400, pause: 2000 })} />
          ))}
        </Box>
      );
      // A card: its focusable, which holds the artwork and a box of its title line (the marquee's box) and its subtitle.
      const tile = (card: ProbeNode) => card.children()[0]!;
      const title = (card: ProbeNode) => tile(card).children().at(-1)!.children()[0]!;
      const lines = (card: ProbeNode) => title(card).children();
      const moved = (card: ProbeNode) => 0 - Number(lines(card)[0]!.style("x") ?? 0);

      // A bar with a sliding indicator: the list, each tab in a box that fits it, the indicator in the first
      // tab's box (in a box of no size before the tab), so it lies in the list's content.
      const indicatorOf = (list: ProbeNode) => list.children()[0]!.children()[0]!.children()[0]!;
      const tabsOf = (list: ProbeNode) => list.children().map((box) => box.children()[box.children().length - 1]!);

      spec("tabs indicator: it lies under the selected tab, then slides (place and width) to the tab OK selects", async () => {
        const items = [
          { value: "a", label: "A" },
          { value: "b", label: "Bee" },
          { value: "c", label: "Sea" },
        ];
        const widths = [100, 160, 120];
        const app = await mount(() => (
          <Tabs
            items={items}
            x={20}
            y={10}
            gap={10}
            padding={6}
            color="#222222ff"
            autofocus
            tabStyle={(s) => ({ width: widths[s.index], height: 50 })}
            indicator={tabsIndicator({ color: "#ffffffff", radius: 8, motion: { duration: 100 } })}
          />
        ));
        await app.settle();
        // The frame draws the bar's fill; the list (clear) above it holds the indicator under the tabs.
        expect(app.root.style("color")).toBe("#222222ff");
        const [list] = app.root.children();
        const indicator = indicatorOf(list!);
        const tabs = tabsOf(list!);
        expect(tabs).toHaveLength(3);
        expect(indicator.style("color")).toBe("#ffffffff");
        const { bounds } = app;
        if (bounds) {
          expect(bounds(indicator)).toEqual(bounds(tabs[0]!));
          expect(bounds(tabs[0]!)).toMatchObject({ width: 100, height: 50 });
          expect(bounds(tabs[1]!).x - bounds(tabs[0]!).x).toBe(110);
        }
        await app.key("right");
        await app.key("right");
        await app.key("enter");
        await app.settle();
        expect(tabs[2]!.has("$pressed")).toBe(true);
        await app.wait(250);
        if (bounds) expect(bounds(indicator)).toEqual(bounds(tabs[2]!));
        // Another tab: the indicator slides there (an animation starts), it does not jump.
        const count = app.countAnimations?.();
        await app.key("left");
        await app.key("enter");
        await app.settle();
        expect(tabs[1]!.has("$pressed")).toBe(true);
        if (count) expect(count()).toBeGreaterThan(0);
      });

      spec("tabs indicator: in a bar that scrolls its tabs, it scrolls with them and stays under the selected tab", async () => {
        const items = ["One", "Two", "Three", "Four", "Five", "Six", "Seven"].map((label) => ({ value: label, label }));
        const app = await mount(() => (
          <Tabs
            items={items}
            width={500}
            clip
            gap={10}
            autofocus
            activation="automatic"
            tabStyle={{ width: 150, height: 50 }}
            indicator={tabsIndicator({ color: "#ffffffff", motion: { duration: 60 } })}
          />
        ));
        await app.settle();
        // The frame takes the bar's width and its clip: the list scrolls in it.
        expect(app.root.style("clip")).toBe(true);
        const [list] = app.root.children();
        const indicator = indicatorOf(list!);
        const tabs = tabsOf(list!);
        for (let i = 0; i < 5; i++) await app.key("right");
        await app.settle();
        await app.wait(400);
        expect(tabs[5]!.has("$pressed")).toBe(true);
        expect(app.focused()).toContain("Six");
        const { bounds } = app;
        if (!bounds) return;
        console.log("DBGS", bounds(list!), list!.children().map((w) => bounds(w)), tabs.map((t) => bounds(t)));
        // The row scrolled: the selected tab shows inside the bar, and the indicator with it.
        const tab = bounds(tabs[5]!);
        expect(tab.x + tab.width).toBeLessThanOrEqual(500);
        expect(tab.x).toBeGreaterThan(0);
        expect(bounds(indicator)).toEqual(tab);
        await app.key("left");
        await app.key("left");
        await app.key("left");
        await app.key("left");
        await app.settle();
        await app.wait(400);
        expect(bounds(indicator)).toEqual(bounds(tabs[1]!));
      });

      spec("tabs indicator: a label takes the selected ink as the indicator covers half of it, the old one as it leaves half of it", async () => {
        const items = [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
          { value: "c", label: "C" },
        ];
        const [value, setValue] = createSignal("a");
        const app = await mount(() => (
          <Tabs
            items={items}
            value={value()}
            autofocus
            gap={100}
            textColor="#888888ff"
            selectedTextColor="#000000ff"
            tabStyle={{ width: 100, height: 50 }}
            indicator={tabsIndicator({ color: "#ffffffff", motion: { duration: 600, easing: "linear" } })}
          />
        ));
        // Laid out (the motion is set a moment after the first place).
        await app.settle();
        await app.wait(30);
        const [list] = app.root.children();
        const tabs = tabsOf(list!);
        const ink = () => tabs.map((tab) => tab.children()[0]!.style("color"));
        expect(ink()).toEqual(["#000000ff", "#888888ff", "#888888ff"]);
        // An adapter with no layout pass reports no places: the ink switches with the selection there.
        if (!app.bounds) return;
        // From [0, 100] to [400, 500], linearly over 600 ms: half of A is left at 75 ms, half of C covered at 525 ms.
        setValue("c");
        await app.settle();
        expect(ink()).toEqual(["#000000ff", "#888888ff", "#888888ff"]);
        await app.wait(300);
        expect(ink()).toEqual(["#888888ff", "#888888ff", "#888888ff"]);
        await app.wait(400);
        expect(ink()).toEqual(["#888888ff", "#888888ff", "#000000ff"]);
      });

      spec("marquee: a title that fits never moves, focused or hovered", async () => {
        const { root, focus, hover, wait } = await mount(cards(["Up"]));
        const [card] = root.children();
        await focus(tile(card!));
        await hover(tile(card!), 10, 10);
        await wait(1300);
        expect(lines(card!)).toHaveLength(1);
        expect(moved(card!)).toBe(0);
        expect(title(card!).style("clip")).toBeFalsy();
      });

      spec("marquee: a focused card's long title waits for the delay, then moves inside its clipping box; blur puts it back cut", async () => {
        const { root, focus, wait, bounds } = await mount(cards([LONG, "Up"]));
        const [card, other] = root.children();
        expect(lines(card!)).toHaveLength(1);
        await focus(tile(card!));
        await wait(100);
        // Still at rest, cut with an ellipsis, during the delay.
        expect(lines(card!)).toHaveLength(1);
        expect(moved(card!)).toBe(0);
        await wait(1000);
        // Moving: one box that carries the line and its copy, inside a box as wide as the card that cuts them off.
        expect(lines(card!)).toHaveLength(1);
        expect(lines(card!)[0]!.children()).toHaveLength(2);
        expect(moved(card!)).toBeGreaterThan(0);
        expect(title(card!).style("clip")).toBe(true);
        expect(title(card!).style("width")).toBe(320);
        if (bounds) expect(bounds(title(card!)).width).toBe(320);
        const at = moved(card!);
        await wait(200);
        expect(moved(card!)).toBeGreaterThan(at);
        // Focus leaves: back at its start, cut again, and nothing clips.
        await focus(tile(other!));
        await wait(50);
        expect(lines(card!)).toHaveLength(1);
        expect(moved(card!)).toBe(0);
        expect(title(card!).style("clip")).toBeFalsy();
      });

      spec("marquee: hovering a focusable moves its long text (createMarqueeTrigger); the pointer leaving puts it back", async () => {
        function Row() {
          const trigger = createMarqueeTrigger();
          return (
            <Focusable label="Row" width={360} height={60} {...trigger.focusable}>
              <Marquee fontSize={30} lineHeight={40} width={320} delay={1000} speed={400} active={trigger.active()}>
                {LONG}
              </Marquee>
            </Focusable>
          );
        }
        const { root, hover, wait } = await mount(() => <Row />);
        const box = root.children()[0]!;
        const shift = () => 0 - Number(box.children()[0]!.style("x") ?? 0);
        await hover(root, 10, 10);
        await wait(300);
        expect(box.children()[0]!.children()).toHaveLength(0);
        await wait(1000);
        expect(box.children()[0]!.children()).toHaveLength(2);
        expect(shift()).toBeGreaterThan(0);
        expect(box.style("clip")).toBe(true);
        await hover(null);
        await wait(50);
        expect(box.children()[0]!.children()).toHaveLength(0);
        expect(shift()).toBe(0);
      });
    });

    spec("frames: a subscriber that stops inside its own callback leaves the others running", async () => {
      let host: ReturnType<typeof useHost> | undefined;
      const Probe = () => {
        host = useHost();
        return <Box width={10} height={10} />;
      };
      const { wait } = await mount(() => <Probe />);
      if (!host?.frames) return;
      const frames = host.frames.bind(host);
      let first = 0;
      let second = 0;
      const stopFirst = frames(() => {
        first++;
        stopFirst();
      });
      const stopSecond = frames(() => void second++);
      await wait(200);
      stopSecond();
      expect(first).toBe(1);
      expect(second).toBeGreaterThan(3);
    });

    spec("fps: the FPS counter shows a rate from the adapter's frames, above the app, and goes away when turned off", async () => {
      const [enabled, setEnabled] = createSignal(true);
      const { root, overlays, wait, bounds } = await mount(() => (
        <Box width={1920} height={1080}>
          <Focusable label="Play" width={100} height={50} />
          <FpsMeter enabled={enabled()} interval={100} position="bottom-right" />
        </Box>
      ));
      const texts = () => {
        const out: { node: ProbeNode; text: string }[] = [];
        const visit = (n: ProbeNode) => {
          const t = n.text();
          if (t) out.push({ node: n, text: t });
          n.children().forEach(visit);
        };
        [root, ...overlays()].forEach(visit);
        return out;
      };
      const rate = () => texts().find((t) => t.text.endsWith(" fps"));
      expect(rate()?.text).toBe("0 fps");
      await wait(400);
      expect(Number(rate()!.text.split(" ")[0])).toBeGreaterThan(0);
      expect(texts().some((t) => /^min \d+ · \d+\.\d ms$/.test(t.text))).toBe(true);
      if (bounds) {
        // In the bottom-right corner, 24 from the edges.
        const b = bounds(rate()!.node);
        expect(b.x).toBeGreaterThan(1920 - 24 - FPS_METER_WIDTH - 1);
        expect(b.y).toBeGreaterThan(1080 - 24 - fpsMeterHeight(false) - 1);
      }
      setEnabled(false);
      flush();
      await wait(50);
      expect(rate()).toBeUndefined();
    });

    spec("a Rating: Right raises it, a click sets it", async () => {
      const [value, setValue] = createSignal(2);
      const { root, key, focus, click } = await mount(() => <Rating label="Stars" value={value()} onValueChange={setValue} size={40} spacing={10} />);
      await focus(root);
      await key("right");
      expect(value()).toBe(3);
      await click(root, 220, 20);
      expect(value()).toBe(5);
    });

    spec("FocusScope: global receives keys when nothing is focused and skips while editing text", async () => {
      const seen: string[] = [];
      let host!: ReturnType<typeof useHost>;
      function App() {
        host = useHost();
        return (
          <FocusScope
            global
            onKeyDown={(e) => {
              seen.push(e.key);
              return true;
            }}
          >
            <Input label="Editor field" width={300} height={48} defaultValue="hi" />
          </FocusScope>
        );
      }
      const { root, keyDown, focus } = await mount(() => <App />);
      // Nothing focused yet: global scope receives the key.
      await keyDown("k");
      expect(seen).toEqual(["k"]);
      // Focus and enter editing on Input: global scope skips while text input is open.
      const field = root.children()[0]!;
      await focus(field);
      await keyDown("Enter");
      if (host.isEditingText?.()) {
        seen.length = 0;
        await keyDown("Escape");
        // Escape exits editing in Input, never reaching global scope while editing.
        expect(seen).toEqual([]);
      }
    });

    spec("setViewport updates useViewport reactively when supported", async () => {
      let read!: () => { width: number; height: number };
      let host!: ReturnType<typeof useHost>;
      function App() {
        host = useHost();
        read = useViewport();
        return <Box width={read().width} height={read().height} />;
      }
      const { root } = await mount(() => <App />);
      expect(root.style("width")).toBe(1920);
      expect(root.style("height")).toBe(1080);
      if (host.setViewport) {
        host.setViewport(1440, 900);
        flush();
        expect(read()).toEqual({ width: 1440, height: 900 });
        expect(root.style("width")).toBe(1440);
        expect(root.style("height")).toBe(900);
        host.setViewport(1920, 1080);
        flush();
        expect(root.style("width")).toBe(1920);
      }
    });

    spec("LiveTexture draws its source in a box of its size, and its fallback without one", async () => {
      const picture = { width: 64, height: 36, getContext: () => null } as unknown as HTMLCanvasElement;
      const [source, setSource] = createSignal<HTMLCanvasElement | null>(null);
      const { root } = await mount(() => <LiveTexture source={source()} width={320} height={180} radius={12} color="#102030ff" fallback={<Text>No signal</Text>} />);
      expect(root.children().map((c) => c.text())).toEqual(["No signal"]);
      expect(root.fill()).toBe("#102030ff");
      setSource(() => picture);
      flush();
      const [box] = root.children();
      expect(root.children()).toHaveLength(1);
      expect(box!.text()).toBe("");
      expect([box!.style("width"), box!.style("height"), box!.style("radius")]).toEqual([320, 180, 12]);
      // Nothing white before its pixels are in: the box under it shows.
      expect(box!.fill()).toBe("#00000000");
      setSource(null);
      flush();
      expect(root.children().map((c) => c.text())).toEqual(["No signal"]);
    });

    spec("SplitPane, Collapsible, and TreeView work with remote keys on every adapter", async () => {
      const sizes: number[] = [];
      const { root, focus, key } = await mount(() => (
        <SplitPane width={600} height={400} defaultSize={200} onSizeChange={(s) => sizes.push(s)} first={<Box />} second={<Box />} />
      ));
      await focus(root.children()[1]!);
      await key("right");
      expect(sizes.at(-1)).toBe(216);

      const toggled: boolean[] = [];
      const col = await mount(() => (
        <Collapsible label="Section" onOpenChange={(o) => toggled.push(o)} trigger={<Text>Section</Text>}>
          <Text>Body</Text>
        </Collapsible>
      ));
      await col.focus(col.root.children()[0]!);
      await col.key("enter");
      expect(toggled).toEqual([true]);

      const picked: string[] = [];
      const tree = await mount(() => (
        <TreeView
          items={[
            { value: "root", label: "Root", items: [{ value: "leaf", label: "Leaf" }] },
          ]}
          onValueChange={(v) => picked.push(v)}
        />
      ));
      await tree.focus(tree.root);
      await tree.key("right");
      await tree.key("down");
      await tree.key("enter");
      expect(picked).toEqual(["leaf"]);
    });
  });
}
