// The adapter feature suite: what each opt-in extension (and the pointer of the adapter's core) does,
// as one set of specs every adapter runs, beside the conformance suite (./conformance.tsx). An
// adapter's tests call `runFeatures(name, probe)` with a probe that mounts a UI with the named
// extensions and drives the page the way a browser does: the mouse, the wheel, a finger, the remote's
// keys. A missing extension or one that behaves otherwise fails here, on either adapter. It lives
// with the repo's tests and is not published.
import { describe, expect, test, vi } from "vitest";
import { createSignal, For, onCleanup, Repeat, Show, type Element } from "solid-js";
import { Box, Button, Carousel, CarouselContent, CarouselItem, Focusable, FocusScope, HOVER_TINT, Layer, List, Marquee, Tabs, Text, Toaster, Tooltip, createMarqueeTrigger, createToaster, useCursor, usePointer, useHost, useMeasureText, useViewport, type FocusPlace, type HostAdapter, type HostAdapterExtension, type HostNode, type HostPagePlace, type HostPointerEvent, type HostScrollMetrics, type HostWheelEvent } from "@tv-ui/base";
import { ScrollBar, ScrollBarProvider, scrollBar } from "@tv-ui/base/scroll-bar";
import { ScrollBar as StyledScrollBar } from "@tv-ui/component/scroll-bar";
import { tabsIndicator } from "@tv-ui/base/tabs/indicator";
import { tabsIndicator as styledTabsIndicator } from "@tv-ui/component/tabs/indicator";
import { CardGrid } from "@tv-ui/block/grid";
import { Card } from "@tv-ui/block/card";
import { HeroBanner } from "@tv-ui/block/hero";
import { HeroButton } from "@tv-ui/block/hero/button";
import { NavLayout } from "@tv-ui/block/nav-layout";
import { NAV_RAIL_OPEN_WIDTH, NavRailButton, navRail } from "@tv-ui/block/nav-layout/rail";
import { navDrawer } from "@tv-ui/block/nav-layout/drawer";
import { SIDE_NAV_WIDTH } from "@tv-ui/block/side-nav";
import { HERO_LOGO_WAIT, HeroAside, HeroChip, HeroChips, HeroLogo, HeroRank } from "@tv-ui/block/hero/parts";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { HERO_COMPACT_DELAY, heroVideo, type HeroVideoControl } from "@tv-ui/block/hero/video";
import { PictureViewer } from "@tv-ui/block/picture-viewer";
import { useItemWindow } from "@tv-ui/block/item-window";
import { ContentRail } from "@tv-ui/block/rail";
import { SearchPanel } from "@tv-ui/block/search";
import { SearchFilters } from "@tv-ui/block/search/filters";
import { searchKeyboard } from "@tv-ui/block/search/keyboard";
import { compactLayouts } from "@tv-ui/core/keyboard-layouts";
import { CardPlace, GridSkeleton, HeroSkeleton, RailSkeleton, SearchSkeleton, TitleDetailSkeleton } from "@tv-ui/block/skeleton";
import { TitleDetail, detailLogoSize } from "@tv-ui/block/title-detail";
import { Dialog } from "@tv-ui/base/dialog";
import { PullToRefresh, type PullPhase } from "@tv-ui/base/pull-to-refresh";
import { SwipePad } from "@tv-ui/base/swipe-pad";
import { SwipeRow } from "@tv-ui/base/swipe-row";
import { Link } from "@tv-ui/base/link";
import { linkMenu } from "@tv-ui/base/link/menu";
import { LinkStatus } from "@tv-ui/base/link/status";
import { dragToClose } from "@tv-ui/base/dialog/drag";
import { forgetFocus, useFocusMemory } from "@tv-ui/app/focus-memory";
import { createNavigation, type NavigationOptions } from "@tv-ui/app/router";
import { BackButton } from "@tv-ui/app/back-button";
import { AppFrame } from "@tv-ui/app/frame";
import { FOCUS_GRACE } from "@tv-ui/app/focus-keeper";
import { createRouter } from "@solidjs/router";
import { RankRail, useRankLayout, type RankLayout } from "@tv-ui/block/rank-rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { Link as StyledLink, linkBleed, linkReach } from "@tv-ui/component/link";
import { IMAGE_RING_OVERLAP, darkTheme, lightTheme, desktopDarkTheme, Badge as StyledBadge, Dialog as StyledDialog, Menu as StyledMenu, Popover as StyledPopover, Progress as StyledProgress, Select as StyledSelect, Sheet as StyledSheet, Slider as StyledSlider, Spinner as StyledSpinner, Switch as StyledSwitch, Tabs as StyledTabs, ThemeProvider } from "@tv-ui/component";
import { dragToClose as styledDragToClose } from "@tv-ui/component/dialog/drag";
import { headerFade } from "@tv-ui/component/dialog/header-fade";
import { ELLIPSIS, PRESS_DELAY, focusRing, noRing, revealReach, PRESS_FADE, PRESS_TAP, SCROLL_LAG, boundaries, sideInset, hoverOutline, hoverRing, hoverTint, linkHoverColor, type ScrollMargin, type TextTruncate } from "@tv-ui/core";
import { Select as SelectField } from "@tv-ui/component";
import { ContextMenu } from "@tv-ui/component/context-menu";

/** The address the links specs lead to. */
const LINK_URL = "https://example.test/title/1";

/** The opt-in extensions every adapter offers, by the names they are exported under. */
export const FEATURES = [
  "arrows",
  "overlay",
  "focusScope",
  "image",
  "clipboard",
  "motion",
  "hover",
  "rightClick",
  "links",
  "pasteFiles",
  "scroll",
  "reveal",
  "dragScroll",
  "touch",
  "nearestVisible",
  "focusVisible",
  "focusVisiblePointer",
  "fixedFocus",
  "scrollPastEnd",
  "scrollMargin",
  "truncate",
  "lineBreaks",
  "springScroll",
  "overscroll",
  "overscrollTouch",
  "pullToRefresh",
  "pullToRefreshTouch",
  "liveViewport",
  "desktop",
  "pointerTarget",
  "gestures",
  "pagePlace",
] as const;
export type FeatureName = (typeof FEATURES)[number];

/** The subpath each extension is exported from, the same in every adapter package. */
export const FEATURE_MODULES: Record<FeatureName, string> = {
  arrows: "arrows",
  overlay: "overlay",
  focusScope: "focus-scope",
  image: "image",
  clipboard: "clipboard",
  motion: "motion",
  hover: "hover",
  rightClick: "right-click",
  links: "links",
  pasteFiles: "paste-files",
  scroll: "scroll",
  reveal: "reveal",
  dragScroll: "drag-scroll",
  touch: "touch",
  nearestVisible: "focus-entry",
  focusVisible: "focus-visible",
  focusVisiblePointer: "focus-visible",
  fixedFocus: "fixed-focus",
  scrollPastEnd: "scroll-past-end",
  scrollMargin: "scroll-margin",
  truncate: "truncate",
  lineBreaks: "line-breaks",
  springScroll: "spring-scroll",
  overscroll: "overscroll",
  overscrollTouch: "overscroll",
  pullToRefresh: "pull-to-refresh",
  pullToRefreshTouch: "pull-to-refresh",
  liveViewport: "live-viewport",
  desktop: "desktop",
  pointerTarget: "pointer-target",
  gestures: "gestures",
  pagePlace: "page-place",
};

/** A mounted app, driven as a browser drives it. Points are stage pixels. */
export interface FeatureApp {
  /** The adapter the app runs on, with its extensions. */
  host(): HostAdapter;
  /** The label of the focused node. */
  focused(): string | undefined;
  /** Whether a node shows its focus look (its `$focus` style). */
  focusLook(node: HostNode): boolean;
  /** Whether a node shows its hover look (`$hover`). */
  hovered(node: HostNode): boolean;
  /** Whether a node shows its press look (`$active`: a press is on it). */
  active(node: HostNode): boolean;
  /** The labels of every focusable made now. */
  labels(): string[];
  /**
   * A real remote key (`"ArrowDown"`, `"Enter"`) pressed and let go, as the page hears it; then the scrolls it starts end.
   * `modifiers` holds the keyboard's (a shortcut: Ctrl+E, Alt+Left).
   */
  key(name: string, modifiers?: { ctrl?: boolean; meta?: boolean; alt?: boolean; shift?: boolean }): Promise<void>;
  /**
   * The key again as the remote repeats it while held: the page hears it and one repeat (`ms`,
   * default 50) passes. The scroll it starts may still be running when the next one comes; a short
   * `ms` is a slow TV, whose keys come faster than its frames move the scroll.
   */
  repeat(name: string, ms?: number): Promise<void>;
  /** A node's corner radius, as the renderer draws it. */
  radius(node: HostNode): number;
  /** The color the renderer fills a node with (`#rrggbbaa`, lower case). */
  fill(node: HostNode): string;
  /** A node's own alpha, as the renderer draws it (1 opaque): a picture's hover fades it a step. */
  alpha(node: HostNode): number;
  /** Where `node` draws on the stage now, an eased scroll's step included (`bounds` may read where it is going). */
  drawn(node: HostNode): { x: number; y: number };
  /**
   * Turns on the eases of list scrolls for the rest of the spec (they land at once otherwise), where
   * the probe's renderer can run them on its clock. Optional: a probe without it lands every scroll at
   * once, and the adapter's own unit tests check its eases.
   */
  ease?(): void;
  /**
   * The next frame comes `ms` late (a long frame on a slow TV: images decoding), then it runs. Optional,
   * with `ease`: where the probe's clock runs the eases.
   */
  longFrame?(ms: number): Promise<void>;
  /**
   * Every frame from now on takes `ms` on the probe's clock (a slow TV whose frames all run long; 16 by
   * default), each still coming 16 ms apart in real time, so `wait(16)` is one frame. Optional, with `ease`.
   */
  frameTime?(ms: number): void;
  /**
   * The outer ring the renderer draws around `node` (a `border` with an `offset`), in stage pixels:
   * its outer edge and its outer corners' radius; `null` when it draws none.
   */
  ring(node: HostNode): { x: number; y: number; width: number; height: number; radius: number } | null;
  /** Whether the renderer clips `node`'s children to its box. */
  clips(node: HostNode): boolean;
  /** The text a Text node hands its renderer to draw (its lines joined by `\n`). */
  text(node: HostNode): string;
  /** Gives `node` focus through the adapter (`useFocus`, focus memory). */
  focus(node: HostNode): Promise<void>;
  /** The mouse moves to (x, y) without a button held; the hover throttle runs out. */
  mouseMove(x: number, y: number): Promise<void>;
  /** The mouse button goes down at (x, y). */
  mouseDown(x: number, y: number, time?: number): Promise<void>;
  /** The mouse moves to (x, y) with the button held, made at `time`; then `wait` ms pass (default 32: frames). */
  mouseDrag(x: number, y: number, time?: number, wait?: number): Promise<void>;
  /** The mouse button goes up at (x, y), and the click that follows. */
  mouseUp(x: number, y: number, time?: number): Promise<void>;
  /**
   * A whole click at (x, y) as a browser sends it: the button goes down and up, then `click` (the main
   * button, 0) or `auxclick` (the middle one, 1), with the keys held (`ctrl`, `meta` for Cmd, `shift`).
   * Resolves to whether the press's default was prevented (the middle button's scroll mode).
   */
  click(x: number, y: number, options?: { button?: number; ctrl?: boolean; meta?: boolean; shift?: boolean }): Promise<boolean>;
  /** A right click at (x, y): the `contextmenu` event. Resolves to whether the page's own menu was kept away. */
  contextMenu(x: number, y: number): Promise<boolean>;
  /** Two clicks of the main button at (x, y), as fast as a double click. */
  doubleClick(x: number, y: number): Promise<void>;
  /** A remote key held down for `ms` (the page hears its repeats), then let go; then the scrolls it starts end. */
  hold(name: string, ms: number): Promise<void>;
  /** The wheel turns over (x, y), by pixels, with optional modifier keys; then `ms` pass (600 by default; 16 for a gesture's events). `legacy`: the event's `wheelDelta` for each pixel (3 for a Mac's trackpad); none without it. */
  wheel(x: number, y: number, deltaX: number, deltaY: number, options?: { ctrl?: boolean; alt?: boolean; meta?: boolean; shift?: boolean; ms?: number; legacy?: number }): Promise<void>;
  /**
   * A finger (`finger`, 1 by default) touches, moves (then `ms` pass: 32 by default, two frames) and lifts, as a phone's
   * browser reports it (a tap's own mouse events too). `time` is when the browser made the event (its
   * `timeStamp`, on the page's clock, `performance.now`): a touch handed over late is older than now.
   * Default: now. The mouse's press, drag and release take one the same way.
   */
  touchStart(x: number, y: number, finger?: number, time?: number): Promise<void>;
  /** From now on a stage pixel is `scale` CSS pixels (a phone's: 0.4). A finger's points stay stage pixels. */
  cssScale(scale: number): void;
  touchMove(x: number, y: number, ms?: number, finger?: number, time?: number): Promise<void>;
  /** `ms` pass after the finger lifts: 600 by default. */
  touchEnd(x: number, y: number, finger?: number, time?: number, ms?: number): Promise<void>;
  /** The browser cancels the finger's touch at (x, y) (`touchcancel`, `pointercancel`): a system gesture took it. */
  touchCancel(x: number, y: number): Promise<void>;
  /**
   * The finger lifts, but the adapter never hears it: an app's own handler, ahead of the adapter's, kept
   * the lift to itself (a pinch of the app's own). The browser knows the finger is up.
   */
  touchLost(finger: number): Promise<void>;
  /** The canvas's mouse cursor ("" for the page's own). */
  cursor(): string;
  /** The canvas's `touch-action`. */
  touchAction(): string;
  /** Lets layout settle where a renderer would have laid the tree out (rows a grid made). */
  layout(): Promise<void>;
  /** Lets `ms` pass. */
  wait(ms: number): Promise<void>;
  dispose(): void;
}

export interface FeatureProbe {
  /** The adapter package's extensions, each from its subpath, by name. */
  extensions: Partial<Record<FeatureName, HostAdapterExtension>>;
  /** Mounts `ui` with the pointer on and the named extensions applied, in order. */
  mount(ui: () => Element, extensions: readonly FeatureName[]): Promise<FeatureApp>;
}

/** Registers the suite under `describe("features: <name>")`. `skip` names specs the adapter cannot pass yet. */
export function runFeatures(name: string, probe: FeatureProbe, options: { skip?: readonly string[] } = {}): void {
  const spec = (title: string, fn: () => Promise<void>) => (options.skip?.includes(title) ? test.skip : test)(title, fn);
  describe(`features: ${name}`, () => {
    let app: FeatureApp | undefined;
    // What a spec started that outlives it (a scroll watch): stopped with the app, even when the spec fails.
    const stops: (() => void)[] = [];
    const cleanup = () => {
      for (const stop of stops.splice(0)) stop();
      app?.dispose();
      app = undefined;
    };
    const mount = async (ui: () => Element, extensions: readonly FeatureName[] = []) => {
      cleanup();
      app = await probe.mount(ui, extensions);
      return app;
    };

    /** Follows a list's scroll through the adapter's `scroll.watch`, as a scroll bar does. */
    const metricsOf = (a: FeatureApp, list: HostNode, orientation: "vertical" | "horizontal" = "vertical") => {
      let last: HostScrollMetrics = { content: 0, viewport: 0, offset: 0 };
      const history: number[] = [];
      const stop = a.host().scroll!.watch(list, orientation, (m) => {
        last = m;
        history.push(m.offset);
      });
      stops.push(stop);
      return {
        get: () => last,
        history,
        stop,
      };
    };

    /** A 1080-tall screen with a column of five 400-tall rows (2000, 920 to scroll) and a bar at its right edge. */
    const page = (onPress = vi.fn(), drag = false, onScroll?: (offset: number) => void) => {
      const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
            {[0, 1, 2, 3, 4].map((i) => (
              <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} y={i * 400} width={1800} height={400} onPress={onPress} />
            ))}
          </List>
          <ScrollBar target={() => refs.list} x={1904} y={0} height={1080} show="always" drag={drag} onScroll={onScroll} />
        </Box>
      );
      return { refs, ui };
    };

    /** Two rails of eight cards (400 wide, 500 apart) in a page, each with a sideways bar. */
    const rails = (drag = false, onScroll?: (offset: number) => void) => {
      const refs = { lists: [] as HostNode[], cards: [[], []] as HostNode[][] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" gap={0} width={1920} height={800} scroll="edge">
            {[0, 1].map((r) => (
              <Box y={r * 400} width={1920} height={400}>
                <List ref={(n) => (refs.lists[r] = n)} gap={100} width={4000} height={400} scroll="auto">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <Button ref={(n) => (refs.cards[r]![i] = n)} label={`Card ${r}.${i}`} x={i * 500} width={400} height={400} />
                  ))}
                </List>
                <ScrollBar target={() => refs.lists[r]} orientation="horizontal" y={384} width={1920} drag={drag} onScroll={r === 0 ? onScroll : undefined} />
              </Box>
            ))}
          </List>
        </Box>
      );
      return { refs, ui };
    };

    /**
     * A row of twelve chips (200 wide, 24 apart: 2664 long) with no scroll bar, at x 64 on a 1920
     * stage, as an app's filter row: 1856 wide, scrolling at its edge. Chip 8 (1856 to 2056 on the
     * stage) is cut by the stage's right edge.
     */
    const chips = (onPress = vi.fn()) => {
      const refs = { list: undefined as HostNode | undefined, chips: [] as HostNode[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} x={64} width={1856} height={80} gap={24} scroll="edge">
            {Array.from({ length: 12 }, (_, i) => (
              <Button ref={(n) => (refs.chips[i] = n)} label={`Chip ${i}`} width={200} height={80} onPress={onPress} />
            ))}
          </List>
        </Box>
      );
      return { refs, ui };
    };
    /** Where a node shows on the stage along the row, once the lists get where they are going. */
    const shownOf = (a: FeatureApp, node: HostNode) => a.host().view!(node, "horizontal");

    spec("every extension is exported, and adds what it promises", async () => {
      for (const feature of FEATURES) expect(typeof probe.extensions[feature], feature).toBe("function");
      let host!: HostAdapter;
      const capture = () => {
        host = useHost();
        return <Box width={10} height={10} />;
      };
      const { host: get } = await mount(capture, ["overlay", "focusScope", "image", "clipboard", "motion", "scroll", "dragScroll", "focusVisible", "links"]);
      expect(get()).toBe(host);
      expect(typeof host.links?.open).toBe("function");
      expect(typeof host.Overlay).toBe("function");
      expect(typeof host.bounds).toBe("function");
      expect(typeof host.FocusScope).toBe("function");
      expect(typeof host.activeNode).toBe("function");
      expect(typeof host.hasFocusable).toBe("function");
      expect(typeof host.viewport).toBe("function");
      expect(typeof host.Image).toBe("function");
      expect(typeof host.clipboard?.writeText).toBe("function");
      expect(typeof host.frames).toBe("function");
      expect(typeof host.reducedMotion?.()).toBe("boolean");
      expect(typeof host.scroll?.watch).toBe("function");
      expect(typeof host.scroll?.drag).toBe("function");
      expect(typeof host.view).toBe("function");
      expect(typeof host.onScroll).toBe("function");
      expect(host.focusVisible?.()).toBe(true);
      // A plain adapter has none of them: an app pays only for what it lists.
      await mount(capture, []);
      expect(host.Overlay).toBeUndefined();
      expect(host.Image).toBeUndefined();
      expect(host.scroll).toBeUndefined();
      expect(host.view).toBeUndefined();
      expect(host.focusVisible).toBeUndefined();
      expect(host.clipboard).toBeUndefined();
      expect(host.links).toBeUndefined();
      expect(host.gestureTarget).toBeUndefined();
      await mount(capture, ["gestures"]);
      expect(typeof host.gestureTarget).toBe("function");
      // pasteFiles wraps the text entry.
      const plainInput = host.openTextInput;
      await mount(capture, ["pasteFiles"]);
      expect(host.openTextInput).not.toBe(plainInput);
      cleanup();
    });

    /** A link to an address out of the app (400x100 at the top left), a button below it, and the link chip. */
    const linkPage = (onPress: () => boolean | void = vi.fn(() => true), menu = true) => {
      const refs = { link: undefined as HostNode | undefined };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" gap={0} width={600} height={300}>
            <Link ref={(n: HostNode) => (refs.link = n)} href={LINK_URL} label="Title 1" text="Title 1" y={0} width={400} height={100} onPress={onPress} menu={menu ? linkMenu() : undefined} />
            <Button label="Other" y={100} width={400} height={100} />
          </List>
          <LinkStatus />
        </Box>
      );
      return { refs, ui };
    };
    const opened = () => {
      const open = vi.fn();
      (globalThis.window as unknown as { open: unknown }).open = open;
      return open;
    };
    const menuItems = (a: FeatureApp) => a.labels().filter((l) => /^(Open|Copy|Share)/.test(l));

    // The styled Select at (100, 100): its label's line, then the field below it.
    const selectPage = (onOpenChange: (open: boolean) => void) => () => (
      <ThemeProvider theme={darkTheme}>
        <Box width={1920} height={1080}>
          <SelectField x={100} y={100} label="Language" items={["English", "Deutsch"]} defaultValue="English" onOpenChange={onOpenChange} />
        </Box>
      </ThemeProvider>
    );
    const SELECT_LABEL = { x: 110, y: 100 + darkTheme.typography.sm.lineHeight / 2 };
    const SELECT_FIELD = { x: 300, y: 100 + darkTheme.typography.sm.lineHeight + darkTheme.spacing.xs + darkTheme.typography.md.lineHeight / 2 };
    const selectOpen = (a: FeatureApp) => a.labels().some((l) => l.startsWith("Deutsch"));

    for (const by of ["mouse", "touch"] as const) {
      spec(`select: a ${by === "mouse" ? "click" : "tap"} on the field or its label opens the menu and closes it again, as a web page's select; focus goes back to the field`, async () => {
        const onOpenChange = vi.fn();
        const a = await mount(selectPage(onOpenChange), by === "mouse" ? ["overlay", "focusScope"] : ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
        await a.layout();
        const press = async (at: { x: number; y: number }) => {
          if (by === "mouse") await a.click(at.x, at.y);
          else {
            await a.touchStart(at.x, at.y);
            await a.touchEnd(at.x, at.y);
          }
          await a.wait(50);
        };
        for (const [first, second] of [
          [SELECT_FIELD, SELECT_FIELD],
          [SELECT_LABEL, SELECT_LABEL],
          [SELECT_FIELD, SELECT_LABEL],
          [SELECT_LABEL, SELECT_FIELD],
        ]) {
          await press(first!);
          expect(selectOpen(a)).toBe(true);
          expect(onOpenChange).toHaveBeenLastCalledWith(true);
          await press(second!);
          expect(selectOpen(a)).toBe(false);
          expect(onOpenChange).toHaveBeenLastCalledWith(false);
          expect(a.focused()).toBe("Language, pop-up button, English");
        }
        expect(onOpenChange).toHaveBeenCalledTimes(8);
        // OK opens it and Back closes it, as before.
        await a.key("Enter");
        await a.wait(50);
        expect(selectOpen(a)).toBe(true);
        await a.key("Escape");
        expect(selectOpen(a)).toBe(false);
        expect(a.focused()).toBe("Language, pop-up button, English");
        cleanup();
      });
    }

    spec("select: its options line up with its field: the text starts where the field's does and ends where it does, the chevron's stroke as far from the edge as the text and over the end of the chosen mark, the menu as wide", async () => {
      for (const size of ["sm", "md", "lg"] as const) {
        let field: HostNode | undefined;
        const ui = () => (
          <ThemeProvider theme={lightTheme}>
            <Box width={1920} height={1080}>
              <SelectField size={size} ref={(n: HostNode) => (field = n)} x={100} y={100} width={420} items={["Auto", "A name far longer than the field it is chosen in is wide"]} defaultValue="Auto" />
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["overlay", "focusScope", "image"]);
        await a.layout();
        const host = a.host();
        await a.focus(field!);
        await a.key("Enter");
        await a.wait(50);
        await a.layout();
        const box = (node: HostNode) => ({ x: a.drawn(node).x, width: host.bounds!(node)?.width ?? 0 });
        const end = (node: HostNode) => box(node).x + box(node).width;
        // Down to a leaf by each node's first child, or its last.
        const leaf = (node: HostNode, last: boolean): HostNode => {
          // Not a focus ring, which reaches past its box.
          const inside = (host.childNodes!(node) ?? []).filter((n) => "children" in (n as object) && host.bounds!(n) && box(n).x >= 100);
          return inside.length ? leaf(inside[last ? inside.length - 1 : 0]!, last) : node;
        };
        const row = host.activeNode!()!;
        expect(a.focused()?.startsWith("Auto")).toBe(true);
        expect(box(leaf(row, false)).x).toBeCloseTo(box(leaf(field!, false)).x, 1);
        expect(box(leaf(row, false)).width).toBeCloseTo(box(leaf(field!, false)).width, 1);
        // The chevron's stroke, 2.5 wide, ends at 18 of its box's 24 units; places are whole pixels.
        const chevron = box(leaf(field!, true));
        const stroke = chevron.x + (chevron.width * (18 + 1.25)) / 24;
        const text = box(leaf(field!, false)).x;
        expect(Math.abs(520 - stroke - (text - 100))).toBeLessThanOrEqual(0.5);
        expect(Math.abs(end(leaf(row, true)) - stroke)).toBeLessThanOrEqual(0.5);
        let menu = row;
        while (host.parentNode!(menu) && box(menu).width < 420) menu = host.parentNode!(menu)!;
        expect(box(menu)).toEqual({ x: 100, width: 420 });
        cleanup();
      }
    });

    spec("select: the pointer's cursor is the hand over the field and over its label", async () => {
      const a = await mount(selectPage(() => {}), ["overlay", "focusScope"]);
      await a.layout();
      await a.mouseMove(SELECT_LABEL.x, SELECT_LABEL.y);
      expect(a.cursor()).toBe("pointer");
      await a.mouseMove(SELECT_FIELD.x, SELECT_FIELD.y);
      expect(a.cursor()).toBe("pointer");
      // Past the label's text, on its line: the page's own.
      await a.mouseMove(560, SELECT_LABEL.y);
      expect(a.cursor()).toBe("");
      cleanup();
    });

    for (const withBar of [false, true]) {
      spec(`select: a long menu opens on the chosen option and scrolls by the wheel, a drag, a swipe and the keys ${withBar ? "with the app's scroll bar beside its options" : "with no scroll bar"}; the page behind never scrolls`, async () => {
        const page = { list: undefined as HostNode | undefined, field: undefined as HostNode | undefined };
        const countries = Array.from({ length: 40 }, (_, i) => `Country ${i}`);
        const body = () => (
          <Box width={1920} height={1080}>
            <List ref={(n) => (page.list = n)} orientation="vertical" gap={0} width={1800} height={1080} scroll="edge">
              <Box width={1800} height={900}>
                <SelectField ref={(n: HostNode) => (page.field = n)} x={100} y={700} label="Region" items={countries} defaultValue="Country 20" maxVisible={8} stageHeight={1080} />
              </Box>
              <Button label="Below" width={1800} height={900} />
            </List>
            <ScrollBar target={() => page.list} x={1904} y={0} height={1080} show="always" />
          </Box>
        );
        const ui = () => <ThemeProvider theme={darkTheme}>{withBar ? <ScrollBarProvider bar={scrollBar({ drag: true, show: "always" })}>{body()}</ScrollBarProvider> : body()}</ThemeProvider>;
        const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
        await a.layout();
        const behind = metricsOf(a, page.list!);
        const host = a.host();
        // OK opens it (a click on the field opens it the same way: the specs above).
        await a.focus(page.field!);
        await a.key("Enter");
        await a.wait(50);
        await a.layout();
        // Focus is on the chosen option, and it shows within the options' view at once.
        const chosen = host.activeNode!()!;
        expect(a.focused()?.startsWith("Country 20")).toBe(true);
        const options = host.parentNode!(chosen)!;
        const view = host.bounds!(host.parentNode!(options)!);
        // Where an option is drawn, the options' scroll included.
        const inView = (node: HostNode) => {
          const top = a.drawn(node).y;
          return top >= view.y - 0.5 && top + host.bounds!(node).height <= view.y + view.height + 0.5;
        };
        expect(inView(chosen)).toBe(true);
        const rows = () => host.childNodes!(options);
        const first = rows()[0]!;
        const at = () => a.drawn(first).y;
        const start = at();
        expect(behind.get().offset).toBe(0);
        // The wheel over the options scrolls them by pixels; the page behind stays, and the focus too.
        const x = view.x + view.width / 2;
        const y = view.y + view.height / 2;
        await a.mouseMove(x, y);
        await a.wheel(x, y, 0, 120);
        await a.wait(400);
        expect(start - at()).toBeCloseTo(120, 0);
        expect(behind.get().offset).toBe(0);
        expect(a.focused()?.startsWith("Country 20")).toBe(true);
        // At their end they stop with the last option in view, and the gesture never goes on to the page.
        await a.wheel(x, y, 0, 5000);
        await a.wait(400);
        expect(inView(rows()[39]!)).toBe(true);
        await a.wait(300);
        await a.wheel(x, y, 0, 5000);
        await a.wait(400);
        expect(behind.get().offset).toBe(0);
        await a.wait(300);
        await a.wheel(x, y, 0, -100000);
        await a.wait(400);
        expect(at()).toBeCloseTo(view.y, 0);
        // A press that moves drags the options and glides on; a finger's swipe too. Neither chooses one.
        await a.mouseDown(x, y + 100);
        await a.mouseDrag(x, y + 60);
        await a.mouseDrag(x, y + 20);
        await a.mouseDrag(x, y - 20);
        await a.mouseUp(x, y - 20);
        await a.wait(1500);
        expect(view.y - at()).toBeGreaterThan(100);
        await a.wait(300);
        await a.wheel(x, y, 0, -100000);
        await a.wait(400);
        expect(at()).toBeCloseTo(view.y, 0);
        // One that starts in the menu's padding, beside the options, is not the page's either, and the menu stays.
        for (const edge of [view.x - 3, view.x + view.width + 3]) {
          for (const dy of [100, 50, 0]) await (dy === 100 ? a.touchStart(edge, y + dy) : a.touchMove(edge, y + dy));
          await a.touchEnd(edge, y);
          await a.wait(300);
          expect(behind.get().offset).toBe(0);
          expect(a.focused()?.startsWith("Country 20")).toBe(true);
        }
        await a.touchStart(x, y + 100);
        await a.touchMove(x, y + 50);
        await a.touchMove(x, y);
        await a.touchMove(x, y - 50);
        await a.touchEnd(x, y - 50);
        await a.wait(1500);
        expect(view.y - at()).toBeGreaterThan(100);
        expect(a.labels().some((l) => l.startsWith("Country 0"))).toBe(true);
        expect(behind.get().offset).toBe(0);
        // The keys keep the focused option in view: from Country 20 down to Country 35, then up to Country 5.
        for (let i = 0; i < 15; i++) await a.key("ArrowDown");
        await a.wait(400);
        expect(a.focused()?.startsWith("Country 35")).toBe(true);
        expect(inView(host.activeNode!()!)).toBe(true);
        for (let i = 0; i < 30; i++) await a.key("ArrowUp");
        await a.wait(400);
        expect(a.focused()?.startsWith("Country 5")).toBe(true);
        expect(inView(host.activeNode!()!)).toBe(true);
        expect(behind.get().offset).toBe(0);
        // Back closes it, the focus back on the field.
        await a.key("Escape");
        expect(a.focused()).toBe("Region, pop-up button, Country 20");
        // A whole click on the page: the drag above ended with no click (a browser's click after a drag
        // is the drag's), and a press with no click left in an overlay must not outlive this spec.
        await a.click(960, 1000);
        cleanup();
      });
    }

    /** A dialog taller than the stage, as an app's settings: a Select part-way down its scrolling body. */
    const settingsPage = (first = 500) => {
      const refs = { field: undefined as HostNode | undefined, first: undefined as HostNode | undefined };
      const [above, setAbove] = createSignal(0);
      const countries = Array.from({ length: 40 }, (_, i) => `Country ${i}`);
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <ScrollBarProvider bar={scrollBar({ drag: true, show: "always" })}>
            <Box width={1920} height={1080}>
              <StyledDialog open animated={false} title="Settings" width={800}>
                <List orientation="vertical" width={700}>
                  <Box width={700} height={above()} />
                  <Focusable ref={(n) => (refs.first = n)} label="First" width={700} height={first} />
                  <Box width={700} height={100}>
                    <SelectField ref={(n: HostNode) => (refs.field = n)} label="Region" items={countries} defaultValue="Country 39" maxVisible={6} />
                  </Box>
                  <Focusable label="Last" width={700} height={1500} />
                </List>
              </StyledDialog>
            </Box>
          </ScrollBarProvider>
        </ThemeProvider>
      );
      return { refs, ui, setAbove };
    };
    /** The open menu's options view on the stage, from its focused option; the menu's box is `pad` larger. */
    const optionsView = (a: FeatureApp) => {
      const host = a.host();
      return host.bounds!(host.parentNode!(host.parentNode!(host.activeNode!()!)!)!);
    };
    const settled = async (a: FeatureApp) => {
      await a.wait(50);
      await a.layout();
      await a.layout();
      await a.wait(50);
    };

    spec("select: its menu takes the focus to the chosen option over a dialog's body and the body does not scroll to it", async () => {
      // The field at several heights: the chosen option, the menu's last, comes to lie at the body's bottom edge.
      for (const first of [360, 380, 400, 420, 440, 460, 480, 500, 520, 540]) {
        const { refs, ui } = settingsPage(first);
        const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
        a.ease?.();
        await settled(a);
        await a.focus(refs.field!);
        await a.wait(400);
        await a.layout();
        const at = a.drawn(refs.field!).y;
        const height = a.host().bounds!(refs.field!).height;
        await a.key("Enter");
        await a.wait(16);
        expect(a.focused()?.startsWith("Country 39"), `first ${first}`).toBe(true);
        for (let i = 0; i < 30; i++) {
          await a.wait(16);
          expect(a.drawn(refs.field!).y, `first ${first}, frame ${i}`).toBeCloseTo(at, 0);
        }
        const view = optionsView(a);
        const gap = view.y > at ? view.y - at - height : at - view.y - view.height;
        expect(gap, `first ${first}`).toBeCloseTo(2 * darkTheme.spacing.xs, 0);
        cleanup();
      }
    });

    for (const by of ["touch", "mouse"] as const) {
      spec(`select: while its menu is open in a dialog that scrolls nothing behind it scrolls by ${by === "touch" ? "a finger that lands at the menu's edge" : "the wheel beside it or past its end"}, and the menu stays against its field`, async () => {
        const { refs, ui } = settingsPage();
        const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch", "overscroll"]);
        await settled(a);
        // The dialog's content scrolled a little first, as the owner's was.
        const f0 = a.drawn(refs.field!);
        await a.mouseMove(f0.x + 100, f0.y - 200);
        await a.wheel(f0.x + 100, f0.y - 200, 0, 300);
        await a.wait(400);
        await a.layout();
        const f = a.drawn(refs.field!);
        expect(f0.y - f.y).toBeCloseTo(300, 0);
        const field = a.host().bounds!(refs.field!);
        await a.focus(refs.field!);
        await a.wait(400);
        await a.key("Enter");
        await a.wait(50);
        await a.layout();
        expect(a.focused()?.startsWith("Country 39")).toBe(true);
        const view = optionsView(a);
        expect(view.y).toBeGreaterThan(f.y + field.height);
        expect(view.y - f.y - field.height).toBeLessThan(40);
        // A press the adapter takes as outside the menu closes it; the drag is then the dialog's, as any other.
        const isOpen = () => a.labels().some((l) => l.startsWith("Country 39"));
        const still = () => {
          if (by === "touch" && !isOpen()) return;
          expect(a.drawn(refs.field!).y).toBeCloseTo(f.y, 0);
          expect(a.focused()?.startsWith("Country 39")).toBe(true);
          expect(optionsView(a).y).toBeCloseTo(view.y, 0);
        };
        if (by === "touch") {
          // Just past the menu's right and bottom edges, within a finger's reach of its options.
          for (const [x, y] of [[view.x + view.width + darkTheme.spacing.xs + 2, view.y + view.height / 2], [view.x + 100, view.y + view.height + darkTheme.spacing.xs + 2]] as const) {
            await a.touchStart(x, y);
            for (let i = 1; i <= 6; i++) {
              await a.touchMove(x, y - 40 * i, 16);
              still();
            }
            await a.touchEnd(x, y - 240, 1, undefined, 16);
            for (let i = 0; i < 20; i++) {
              await a.wait(16);
              still();
            }
            if (!isOpen()) break;
          }
        } else {
          for (const [x, y] of [[view.x + 100, view.y + 100], [f.x + 60, f.y - 200], [view.x + view.width + 150, view.y + 100]] as const) {
            await a.mouseMove(x, y);
            for (const d of [120, 120, -120, -120]) {
              await a.wheel(x, y, 0, d, { ms: 16 });
              expect(a.drawn(refs.field!).y).toBeCloseTo(f.y, 0);
            }
            await a.wait(600);
            await a.wheel(x, y, 0, 5000);
            await a.wait(400);
            still();
          }
        }
        // Once it closed, the dialog scrolls again.
        if (isOpen()) await a.key("Escape");
        await a.wait(1500);
        const before = a.drawn(refs.field!).y;
        await a.mouseMove(f.x + 60, f.y - 200);
        await a.wheel(f.x + 60, f.y - 200, 0, -120);
        await a.wait(400);
        expect(a.drawn(refs.field!).y - before).toBeCloseTo(120, 0);
        await a.click(5, 5);
        cleanup();
      });
    }

    spec("select: its menu follows the field in every frame when the content moves it, and closes once the field no longer shows", async () => {
      const { refs, ui, setAbove } = settingsPage(100);
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await settled(a);
      await a.focus(refs.field!);
      await a.wait(400);
      await a.key("Enter");
      await a.wait(50);
      await a.layout();
      const gap = () => optionsView(a).y - a.drawn(refs.field!).y;
      const at = a.drawn(refs.field!).y;
      const start = gap();
      expect(start).toBeGreaterThan(0);
      // A row above the field grows, then the dialog's list is moved by the app.
      for (const h of [20, 40, 60, 80]) {
        setAbove(h);
        await a.layout();
        await a.wait(32);
        await a.layout();
        expect(gap()).toBeCloseTo(start, 0);
      }
      expect(a.drawn(refs.field!).y - at).toBeCloseTo(80, 0);
      setAbove(2000);
      await a.layout();
      await a.wait(50);
      expect(a.labels().some((l) => l.startsWith("Country 39"))).toBe(false);
      cleanup();
    });

    spec("select: opened on a field cut at the edge of a dialog's body, its menu stays against it while the body scrolls it into view", async () => {
      const { refs, ui } = settingsPage();
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      a.ease?.();
      await settled(a);
      const f0 = a.drawn(refs.field!);
      // Scrolled until the field is half out of the body's top.
      const top = a.drawn(refs.first!).y;
      await a.mouseMove(f0.x + 100, f0.y);
      await a.wheel(f0.x + 100, f0.y, 0, f0.y - top + 20);
      await a.wait(600);
      await a.layout();
      const f = a.drawn(refs.field!);
      expect(f.y).toBeLessThan(top);
      // The focus starts the body's scroll to the field, and OK opens the menu while it runs.
      await a.focus(refs.field!);
      await a.repeat("Enter", 16);
      expect(a.focused()?.startsWith("Country 39")).toBe(true);
      const height = a.host().bounds!(refs.field!).height;
      for (let i = 0; i < 30; i++) {
        await a.wait(16);
        expect(optionsView(a).y - a.drawn(refs.field!).y - height).toBeCloseTo(darkTheme.spacing.xs * 2, -1);
      }
      cleanup();
    });

    for (const kind of ["menu", "popover", "tooltip"] as const) {
      spec(`${kind}: open beside a button it follows the button in every frame${kind === "tooltip" ? "" : ", and the wheel beside it or over it scrolls no page behind it"}`, async () => {
        const refs = { list: undefined as HostNode | undefined, button: undefined as HostNode | undefined, popup: undefined as HostNode | undefined };
        const [open, setOpen] = createSignal(false);
        const [above, setAbove] = createSignal(0);
        const button = () => <Button ref={(n: HostNode) => (refs.button = n)} label="More" width={200} height={60} />;
        const ui = () => (
          <ThemeProvider theme={darkTheme}>
            <Box width={1920} height={1080}>
              <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={3000} scroll="edge">
                <Box width={1800} height={300 + above()} />
                <Box width={1800} height={60}>
                  {kind === "tooltip" ? (
                    <Tooltip delay={0} side="bottom" announcement="More" content={<Box ref={(n) => (refs.popup = n)} width={300} height={40} />}>
                      {button()}
                    </Tooltip>
                  ) : (
                    button()
                  )}
                </Box>
                <Box width={1800} height={2600} />
              </List>
              <ScrollBar target={() => refs.list} x={1904} y={0} height={1080} show="always" />
              {kind === "menu" ? (
                <StyledMenu items={[{ label: "Copy" }, { label: "Paste" }]} open={open()} onClose={() => setOpen(false)} anchor={refs.button} />
              ) : kind === "popover" ? (
                <StyledPopover open={open()} onOpenChange={setOpen} anchor={refs.button} width={400}>
                  <Button ref={(n: HostNode) => (refs.popup = n)} label="Copy" width={200} height={60} />
                </StyledPopover>
              ) : null}
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
        await a.layout();
        await a.focus(refs.button!);
        setOpen(true);
        await a.wait(150);
        await a.layout();
        await a.wait(32);
        await a.layout();
        const host = a.host();
        const popupNode = kind === "menu" ? host.activeNode!()! : refs.popup!;
        const popup = () => host.bounds!(popupNode).y;
        const gap = popup() - host.bounds!(refs.button!).y;
        expect(gap).toBeGreaterThan(60);
        expect(gap).toBeLessThan(140);
        const page = metricsOf(a, refs.list!);
        if (kind !== "tooltip") {
          for (const [x, y] of [[1200, 700], [60, host.bounds!(refs.button!).y + gap + 10]] as const) {
            await a.mouseMove(x, y);
            for (let i = 0; i < 3; i++) {
              await a.wheel(x, y, 0, 120, { ms: 16 });
              expect(page.get().offset).toBe(0);
            }
            await a.wait(600);
            expect(page.get().offset).toBe(0);
          }
        }
        for (const h of [20, 40, 60, 80]) {
          setAbove(h);
          await a.layout();
          await a.wait(32);
          await a.layout();
          expect(popup() - host.bounds!(refs.button!).y).toBeCloseTo(gap, 0);
        }
        if (kind === "tooltip") return cleanup();
        await a.key("Escape");
        await a.mouseMove(1200, 700);
        await a.wheel(1200, 700, 0, 120);
        await a.wait(400);
        expect(page.get().offset).toBeCloseTo(120, 0);
        await a.click(1900, 5);
        cleanup();
      });
    }

    spec("links: a middle click opens the link in a new tab, Ctrl or Cmd+click a new tab, Shift+click a new window; none presses it", async () => {
      const onPress = vi.fn(() => true);
      const { ui } = linkPage(onPress, false);
      const a = await mount(ui, ["links"]);
      const open = opened();
      // The middle button's press is kept from the browser's scroll mode.
      expect(await a.click(200, 50, { button: 1 })).toBe(true);
      expect(open).toHaveBeenLastCalledWith(LINK_URL, "_blank", "noopener");
      await a.click(200, 50, { ctrl: true });
      expect(open).toHaveBeenLastCalledWith(LINK_URL, "_blank", "noopener");
      await a.click(200, 50, { meta: true });
      expect(open).toHaveBeenLastCalledWith(LINK_URL, "_blank", "noopener");
      await a.click(200, 50, { shift: true });
      expect(open).toHaveBeenLastCalledWith(LINK_URL, "_blank", "noopener,popup");
      expect(open).toHaveBeenCalledTimes(4);
      expect(onPress).not.toHaveBeenCalled();
      // A plain click presses it, as OK does; a middle click off a link opens nothing.
      await a.click(200, 50);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(await a.click(200, 150, { button: 1 })).toBe(false);
      expect(open).toHaveBeenCalledTimes(4);
      expect(a.host().links?.windows).toBe(true);
      cleanup();
    });

    spec("links: without the extension, a middle click opens nothing and Ctrl+click presses the link", async () => {
      const onPress = vi.fn(() => true);
      const { ui } = linkPage(onPress, false);
      const a = await mount(ui);
      const open = opened();
      await a.click(200, 50, { button: 1 });
      await a.click(200, 50, { ctrl: true });
      expect(open).not.toHaveBeenCalled();
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(a.host().links).toBeUndefined();
      cleanup();
    });

    spec("links: a right click opens the link's own menu at the pointer; its items open, copy and give the focus back", async () => {
      const { ui } = linkPage();
      const a = await mount(ui, ["overlay", "focusScope", "clipboard", "links"]);
      const open = opened();
      const write = vi.spyOn(navigator.clipboard, "writeText");
      expect(await a.contextMenu(200, 50)).toBe(true);
      await a.wait(50);
      expect(menuItems(a)).toEqual(["Open link", "Open in new tab", "Open in new window", "Copy link address", "Copy link text"]);
      expect(a.focused()).toBe("Open link");
      await a.key("ArrowDown");
      await a.key("Enter");
      expect(open).toHaveBeenLastCalledWith(LINK_URL, "_blank", "noopener");
      expect(menuItems(a)).toEqual([]);
      expect(a.focused()).toBe("Title 1, link");
      await a.contextMenu(200, 50);
      await a.wait(50);
      for (let i = 0; i < 3; i++) await a.key("ArrowDown");
      await a.key("Enter");
      expect(write).toHaveBeenLastCalledWith(LINK_URL);
      await a.contextMenu(200, 50);
      await a.wait(50);
      await a.key("Escape");
      expect(menuItems(a)).toEqual([]);
      expect(a.focused()).toBe("Title 1, link");
      cleanup();
    });

    // Two links and a button with a menu of its own, over an app's right-click menu.
    const menuPage = () => {
      const pressed: string[] = [];
      const own = vi.fn(() => true);
      const chosen: string[] = [];
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <List orientation="vertical" gap={0} width={600} height={300}>
              <Button label="One" autofocus y={0} width={400} height={100} onPress={() => void pressed.push("One")} />
              <Button label="Two" href="/title/2" y={100} width={400} height={100} onPress={() => void pressed.push("Two")} />
              <Button label="Own" y={200} width={400} height={100} onContextMenu={own} />
            </List>
            <ContextMenu
              items={(t) => ["Back", "Reload", ...(t.href ? [`Copy ${t.href}`] : [])].map((label) => ({ label, disabled: label === "Back", onSelect: () => void chosen.push(label) }))}
            />
          </Box>
        </ThemeProvider>
      );
      return { ui, pressed, own, chosen, items: (a: FeatureApp) => a.labels().filter((l) => /^(Back|Reload|Copy)/.test(l)) };
    };

    spec("context menu: a right click anywhere opens the app's menu in place of the browser's, with a link's entries over a link; the focus stays where it was and goes back there", async () => {
      const { ui, own, chosen, items } = menuPage();
      const a = await mount(ui, ["overlay", "focusScope", "rightClick"]);
      await a.layout();
      expect(a.focused()).toBe("One");
      expect(await a.contextMenu(1000, 700)).toBe(true);
      await a.wait(50);
      expect(items(a)).toEqual(["Back", "Reload"]);
      // The first entry that can be chosen has the focus; Enter picks it.
      expect(a.focused()).toBe("Reload");
      await a.key("Enter");
      expect(chosen).toEqual(["Reload"]);
      expect(items(a)).toEqual([]);
      expect(a.focused()).toBe("One");
      // Over a link, which is not focused for it.
      expect(await a.contextMenu(100, 150)).toBe(true);
      await a.wait(50);
      expect(items(a)).toEqual(["Back", "Reload", "Copy /title/2"]);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Copy /title/2");
      await a.key("Escape");
      expect(items(a)).toEqual([]);
      expect(a.focused()).toBe("One");
      // A control with a menu of its own keeps it.
      expect(await a.contextMenu(100, 250)).toBe(true);
      expect(own).toHaveBeenCalledOnce();
      expect(items(a)).toEqual([]);
      cleanup();
    });

    spec("context menu: a click outside closes it and presses nothing there; a right click on another link opens that one's; near the stage's corner it stays inside", async () => {
      const { ui, pressed, items } = menuPage();
      const a = await mount(ui, ["overlay", "focusScope", "rightClick"]);
      await a.layout();
      await a.contextMenu(1000, 700);
      await a.wait(50);
      await a.click(100, 150);
      expect(items(a)).toEqual([]);
      expect(pressed).toEqual([]);
      expect(a.focused()).toBe("One");
      await a.click(100, 150);
      expect(pressed).toEqual(["Two"]);
      expect(await a.contextMenu(1000, 700)).toBe(true);
      await a.wait(50);
      expect(await a.contextMenu(100, 150)).toBe(true);
      await a.wait(50);
      expect(items(a)).toEqual(["Back", "Reload", "Copy /title/2"]);
      await a.key("Escape");
      expect(a.focused()).toBe("Two");
      await a.contextMenu(1910, 1070);
      await a.wait(150);
      const last = a.host().bounds!(a.host().activeNode!()!);
      expect(last.x + last.width).toBeLessThanOrEqual(1920);
      expect(last.y + last.height).toBeLessThanOrEqual(1080);
      cleanup();
    });

    spec("context menu: opened with the mouse no entry looks chosen, and the first arrow shows the first one; Ctrl and a click opens it and presses nothing", async () => {
      const { ui, pressed, items } = menuPage();
      const a = await mount(ui, ["overlay", "focusScope", "rightClick", "focusVisible"]);
      await a.layout();
      const fill = () => a.fill(a.host().activeNode!()!);
      await a.mouseMove(90, 140);
      // A Mac's Ctrl and click: the main button goes down, then the menu comes.
      await a.mouseDown(100, 150);
      await a.contextMenu(100, 150);
      await a.mouseUp(100, 150);
      await a.wait(50);
      expect(pressed).toEqual([]);
      expect(items(a)).toEqual(["Back", "Reload", "Copy /title/2"]);
      expect(a.focused()).toBe("Reload");
      expect(fill()).toBe("#00000000");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Reload");
      expect(fill()).toBe(darkTheme.colors.focus!.toLowerCase());
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Copy /title/2");
      await a.key("Escape");
      cleanup();
    });

    spec("context menu: without the rightClick extension the browser's own menu opens", async () => {
      const { ui, items } = menuPage();
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.layout();
      expect(await a.contextMenu(1000, 700)).toBe(false);
      expect(items(a)).toEqual([]);
      cleanup();
    });

    spec("links: OK held on a link opens its menu and presses nothing; a short OK presses it; the Menu key opens the menu", async () => {
      const onPress = vi.fn(() => true);
      const { refs, ui } = linkPage(onPress);
      const a = await mount(ui, ["overlay", "focusScope", "clipboard", "links"]);
      await a.focus(refs.link!);
      await a.key("Enter");
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(menuItems(a)).toEqual([]);
      await a.hold("Enter", 700);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(menuItems(a)[0]).toBe("Open link");
      expect(a.focused()).toBe("Open link");
      // OK on "Open link" presses the link, as OK on it does.
      await a.key("Enter");
      expect(onPress).toHaveBeenCalledTimes(2);
      expect(a.focused()).toBe("Title 1, link");
      await a.key("ContextMenu");
      await a.wait(50);
      expect(menuItems(a)[0]).toBe("Open link");
      await a.key("Escape");
      expect(a.focused()).toBe("Title 1, link");
      cleanup();
    });

    spec("links: a finger held on a link opens its menu; a tap presses it", async () => {
      const onPress = vi.fn(() => true);
      const { ui } = linkPage(onPress);
      const a = await mount(ui, ["overlay", "focusScope", "clipboard", "links"]);
      await a.touchStart(200, 50);
      await a.wait(600);
      await a.touchEnd(200, 50);
      expect(menuItems(a)[0]).toBe("Open link");
      expect(onPress).not.toHaveBeenCalled();
      await a.key("Escape");
      await a.touchStart(200, 50);
      await a.touchEnd(200, 50);
      expect(onPress).toHaveBeenCalledTimes(1);
      cleanup();
    });

    spec("links: the link under the pointer is the chip's; a key or leaving the link clears it", async () => {
      const { ui } = linkPage();
      const a = await mount(ui, ["links"]);
      expect(a.host().links?.hovered()).toBeNull();
      await a.mouseMove(200, 50);
      expect(a.host().links?.hovered()).toBe(LINK_URL);
      await a.mouseMove(200, 150);
      expect(a.host().links?.hovered()).toBeNull();
      await a.mouseMove(200, 50);
      await a.key("ArrowDown");
      expect(a.host().links?.hovered()).toBeNull();
      cleanup();
    });

    spec("hover marks the node under the mouse and moves no focus; the cursor is pointer over it; a real key clears both", async () => {
      const { refs, ui } = page();
      const a = await mount(ui);
      await a.focus(refs.rows[0]!);
      await a.mouseMove(600, 500);
      expect(a.hovered(refs.rows[1]!)).toBe(true);
      expect(a.focused()).toBe("Row 0");
      expect(a.cursor()).toBe("pointer");
      await a.key("ArrowDown");
      expect(a.hovered(refs.rows[1]!)).toBe(false);
      expect(a.cursor()).toBe("");
      expect(a.focused()).toBe("Row 1");
      cleanup();
    });

    spec("hover: under a theme with focus.hover hoverOutline the hover ring shows outside a control the focus is not on, its fill unchanged; the focused control shows its focus look alone, hovered or not", async () => {
      const theme = { ...darkTheme, focus: { ...darkTheme.focus, hover: hoverOutline } };
      const ring = hoverRing(theme);
      const sheet = { color: "#333333ff", $focus: { color: "#ffffffff" } } as const;
      const refs: HostNode[] = [];
      const Pointer = () => {
        // The theme's pointer look comes with the kit's usePointer, as in an app.
        usePointer();
        return null;
      };
      const ui = () => (
        <Box width={1920} height={1080}>
          <ThemeProvider theme={theme}>
            <Pointer />
            <List x={100} y={100} gap={40}>
              <Focusable ref={(n) => (refs[0] = n)} label="A" width={200} height={80} radius={12} style={sheet} />
              <Focusable ref={(n) => (refs[1] = n)} label="B" width={200} height={80} radius={12} style={sheet} />
            </List>
          </ThemeProvider>
        </Box>
      );
      const a = await mount(ui, ["overlay"]);
      await a.layout();
      await a.focus(refs[0]!);
      // Over B, which has no focus: the thin ring outside it, nothing inside it changes.
      await a.mouseMove(440, 140);
      expect(a.hovered(refs[1]!)).toBe(true);
      const drawn = a.ring(refs[1]!)!;
      expect(drawn.width).toBe(200 + 2 * (ring.offset! + ring.width));
      expect(a.fill(refs[1]!)).toBe("#333333ff");
      // Over A, which holds the focus: no hover look, in or out.
      await a.mouseMove(200, 140);
      expect(a.hovered(refs[0]!)).toBe(false);
      expect(a.hovered(refs[1]!)).toBe(false);
      expect(a.ring(refs[0]!)).toBeNull();
      await a.mouseMove(1500, 900);
      expect(a.hovered(refs[0]!)).toBe(false);
      expect(a.ring(refs[0]!)).toBeNull();
      // A click on B gives it the focus: its hover look goes with it, under the mouse still.
      await a.mouseMove(440, 140);
      await a.mouseDown(440, 140);
      await a.mouseUp(440, 140);
      expect(a.focused()).toBe("B");
      await a.mouseMove(442, 141);
      expect(a.hovered(refs[1]!)).toBe(false);
      expect(a.ring(refs[1]!)).toBeNull();
      // A is not focused any more: the pointer over it shows its hover ring again.
      await a.mouseMove(200, 140);
      expect(a.hovered(refs[0]!)).toBe(true);
      expect(a.ring(refs[0]!)).not.toBeNull();
      cleanup();
    });

    spec("hover: by default the hover tints a control's fill and draws no ring; a clear fill, or none, turns a faint foreground; the focused control keeps its focus look", async () => {
      const theme = desktopDarkTheme;
      const c = theme.colors;
      const refs: HostNode[] = [];
      const Pointer = () => {
        // The theme's pointer look comes with the kit's usePointer, as in an app.
        usePointer();
        return null;
      };
      const ui = () => (
        <Box width={1920} height={1080}>
          <ThemeProvider theme={theme}>
            <Pointer />
            <List x={100} y={100} gap={40}>
              <Focusable ref={(n) => (refs[0] = n)} label="A" width={200} height={80} style={{ color: c.secondary, $focus: { color: "#ffffffff" } }} />
              <Focusable ref={(n) => (refs[1] = n)} label="B" width={200} height={80} style={{ color: c.secondary, $focus: { color: "#ffffffff" } }} />
              <Focusable ref={(n) => (refs[2] = n)} label="C" width={200} height={80} style={{ color: "#00000000", $focus: { color: "#ffffffff" } }} />
              <Focusable ref={(n) => (refs[3] = n)} label="D" width={200} height={80} style={{ $focus: { color: "#ffffffff" } }} />
            </List>
          </ThemeProvider>
        </Box>
      );
      const a = await mount(ui, ["overlay"]);
      await a.layout();
      await a.focus(refs[0]!);
      const rest = a.fill(refs[1]!);
      expect(rest).toBe(c.secondary.toLowerCase());
      // Over B: its fill tints toward the foreground, and no ring is drawn outside it.
      await a.mouseMove(440, 140);
      expect(a.hovered(refs[1]!)).toBe(true);
      expect(a.fill(refs[1]!)).toBe(hoverTint(c.secondary, c.foreground, c.background, HOVER_TINT).toLowerCase());
      expect(a.ring(refs[1]!)).toBeNull();
      // Over C, a clear fill: a faint foreground, still no ring; B is back to its own fill.
      await a.mouseMove(680, 140);
      expect(a.fill(refs[2]!)).toBe(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT).toLowerCase());
      expect(a.ring(refs[2]!)).toBeNull();
      expect(a.fill(refs[1]!)).toBe(rest);
      // Over D, with no fill of its own: the same faint foreground, no ring.
      await a.mouseMove(920, 140);
      expect(a.fill(refs[3]!)).toBe(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT).toLowerCase());
      expect(a.ring(refs[3]!)).toBeNull();
      // Over A, which holds the focus: its focus fill alone, no tint and no ring.
      await a.mouseMove(200, 140);
      expect(a.hovered(refs[0]!)).toBe(false);
      expect(a.fill(refs[0]!)).toBe("#ffffffff");
      expect(a.ring(refs[0]!)).toBeNull();
      cleanup();
    });

    spec("link: a styled Link's text lines up with the text above it; its hover fill and its focus ring reach outward past the text and move nothing", async () => {
      const theme = desktopDarkTheme;
      const c = theme.colors;
      const refs: { text?: HostNode; link?: HostNode; other?: HostNode } = {};
      const Pointer = () => {
        usePointer();
        return null;
      };
      const ui = () => (
        <Box width={1920} height={1080}>
          <ThemeProvider theme={theme}>
            <Pointer />
            <Box x={100} y={100} direction="column" gap={16} align="start">
              <Text ref={(n) => (refs.text = n)} fontSize={theme.typography.sm.fontSize}>
                Data from a public catalogue
              </Text>
              <List gap={40}>
                <StyledLink ref={(n: HostNode) => (refs.link = n)} size="sm" href="/download">
                  Get the app
                </StyledLink>
                <Focusable ref={(n) => (refs.other = n)} label="Other" width={200} height={40} style={{ $focus: { color: "#ffffffff" } }} />
              </List>
            </Box>
          </ThemeProvider>
        </Box>
      );
      // overlay for the adapter's bounds, focusScope for its childNodes.
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.layout();
      await a.focus(refs.other!);
      const host = a.host();
      const link = host.bounds!(refs.link!);
      const bleed = host.childNodes!(refs.link!)[0]!;
      const reach = linkBleed(theme);
      // At rest: the link's box starts where the text above starts, the box behind it reaches past it.
      expect(link.x).toBe(host.bounds!(refs.text!).x);
      expect(host.bounds!(bleed).x).toBe(link.x - reach);
      expect(host.bounds!(bleed).width).toBe(link.width + 2 * reach);
      expect(a.ring(bleed)).toBeNull();
      // Hovered: the box behind the text takes the faint foreground, the link's own box nothing; nothing moves.
      await a.mouseMove(link.x + link.width / 2, link.y + link.height / 2);
      expect(a.hovered(refs.link!)).toBe(true);
      expect(a.fill(bleed)).toBe(hoverTint("#00000000", c.foreground, c.background, HOVER_TINT).toLowerCase());
      expect(a.ring(refs.link!)).toBeNull();
      expect(host.bounds!(refs.link!).x).toBe(link.x);
      // Focused: the theme's outer ring around the box behind the text, never on the text's own box.
      await a.focus(refs.link!);
      const ring = a.ring(bleed)!;
      const offset = theme.focus.ringOffset || -1;
      expect(ring.x).toBe(link.x - reach - offset - theme.focus.ringWidth);
      expect(ring.width).toBe(link.width + 2 * (reach + offset + theme.focus.ringWidth));
      // `linkReach` leaves the pixel the ring lies over the edge too.
      expect(link.x - ring.x).toBeLessThanOrEqual(linkReach(theme));
      expect(a.ring(refs.link!)).toBeNull();
      expect(host.bounds!(refs.link!).x).toBe(link.x);
      cleanup();
    });

    spec("hover: a focused control whose focus look the pointer hides (focusVisible) takes the hover look as any other; a click's focus keeps it under the mouse; a key shows the focus look alone again", async () => {
      const theme = desktopDarkTheme;
      const c = theme.colors;
      const refs: HostNode[] = [];
      const Pointer = () => {
        usePointer();
        return null;
      };
      const sheet = { color: c.secondary, $focus: { color: "#ffffffff" } } as const;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ThemeProvider theme={theme}>
            <Pointer />
            <List x={100} y={100} gap={40}>
              <Focusable ref={(n) => (refs[0] = n)} label="A" width={200} height={80} style={sheet} />
              <Focusable ref={(n) => (refs[1] = n)} label="B" width={200} height={80} style={sheet} />
            </List>
          </ThemeProvider>
        </Box>
      );
      const a = await mount(ui, ["overlay", "focusVisible"]);
      await a.layout();
      await a.focus(refs[0]!);
      const tinted = hoverTint(c.secondary, c.foreground, c.background, HOVER_TINT).toLowerCase();
      expect(a.fill(refs[0]!)).toBe("#ffffffff");
      // The mouse moves: A keeps the focus without its look, and over it A takes the hover tint (the More button the page gave the focus).
      await a.mouseMove(1500, 900);
      expect(a.focused()).toBe("A");
      expect(a.focusLook(refs[0]!)).toBe(false);
      expect(a.fill(refs[0]!)).toBe(c.secondary.toLowerCase());
      await a.mouseMove(200, 140);
      expect(a.hovered(refs[0]!)).toBe(true);
      expect(a.fill(refs[0]!)).toBe(tinted);
      expect(a.cursor()).toBe("pointer");
      // Off it, its own fill again; the focus stays.
      await a.mouseMove(1500, 900);
      expect(a.hovered(refs[0]!)).toBe(false);
      expect(a.fill(refs[0]!)).toBe(c.secondary.toLowerCase());
      // A click on B focuses it without the look: under the mouse it keeps the hover tint.
      await a.mouseMove(440, 140);
      await a.mouseDown(440, 140);
      await a.mouseUp(440, 140);
      expect(a.focused()).toBe("B");
      await a.mouseMove(442, 141);
      expect(a.hovered(refs[1]!)).toBe(true);
      expect(a.fill(refs[1]!)).toBe(tinted);
      // A real key: the focus look alone, no hover tint.
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("A");
      expect(a.focusLook(refs[0]!)).toBe(true);
      expect(a.hovered(refs[0]!)).toBe(false);
      expect(a.hovered(refs[1]!)).toBe(false);
      expect(a.fill(refs[0]!)).toBe("#ffffffff");
      expect(a.fill(refs[1]!)).toBe(c.secondary.toLowerCase());
      cleanup();
    });

    spec("hover: a dialog's scrolling body, which holds the focus with its look hidden, takes no hover fill and shows the default cursor", async () => {
      const Pointer = () => {
        usePointer();
        return null;
      };
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <Pointer />
            <StyledDialog defaultOpen animated={false} title="Biography" width={800} bodyHeight={400} bodyLabel="Body">
              <Box width={700} height={1000} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "focusVisible"]);
      await a.wait(50);
      await a.layout();
      expect(a.focused()).toBe("Body");
      const body = a.host().activeNode!()!;
      const b = a.host().bounds!(body);
      const rest = a.fill(body);
      await a.mouseMove(b.x + 100, b.y + 100);
      await a.mouseMove(b.x + 120, b.y + 120);
      expect(a.focusLook(body)).toBe(false);
      expect(a.fill(body)).toBe(rest);
      expect(a.cursor()).toBe("default");
      cleanup();
    });

    spec("a click focuses and presses what it lands on, and scrolls no list, not even one that cuts it", async () => {
      const onPress = vi.fn();
      const { refs, ui } = page(onPress);
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      // Row 1 shows in full: nothing scrolls.
      await a.mouseMove(600, 600);
      await a.mouseDown(600, 600);
      await a.mouseUp(600, 600);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(a.focused()).toBe("Row 1");
      await a.wait(400);
      expect(m.get().offset).toBeCloseTo(0, 0);
      // Row 2 (800 to 1200) is cut by the stage's bottom: it is focused where it shows, and the page stays.
      await a.mouseMove(600, 1000);
      await a.mouseDown(600, 1000);
      await a.mouseUp(600, 1000);
      expect(onPress).toHaveBeenCalledTimes(2);
      expect(a.focused()).toBe("Row 2");
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(0, 0);
      m.stop();
      cleanup();
    });

    spec("without a scroll bar, the wheel steps a list's focus as the arrows do", async () => {
      const { refs, ui } = page();
      const a = await mount(ui);
      await a.focus(refs.rows[0]!);
      await a.wheel(600, 300, 0, 120);
      expect(a.focused()).toBe("Row 1");
      cleanup();
    });

    spec("scroll: a bar reads its list; the wheel over the list scrolls it by pixels and keeps the focus", async () => {
      const { refs, ui } = page();
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      expect(m.get()).toEqual({ content: 2000, viewport: 1080, offset: 0 });
      await a.mouseMove(600, 300);
      await a.wheel(600, 300, 0, 300);
      expect(m.get().offset).toBeCloseTo(300, 0);
      expect(a.focused()).toBe("Row 0");
      expect(a.host().scroll!.pointerActive()).toBe(true);
      // At the end it stops where the keys stop.
      await a.wheel(600, 300, 0, 5000);
      expect(m.get().offset).toBeCloseTo(920, 0);
      m.stop();
      cleanup();
    });

    spec("scroll: dragging the bar's thumb scrolls the list; hover and the click do not reach what is under it", async () => {
      const onPress = vi.fn();
      const { refs, ui } = page(onPress);
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.mouseMove(1912, 100);
      expect(a.cursor()).toBe("pointer");
      await a.mouseDown(1912, 100);
      await a.mouseDrag(1912, 300);
      await a.mouseUp(1912, 300);
      await a.wait(100);
      expect(m.get().offset).toBeGreaterThan(300);
      expect(onPress).not.toHaveBeenCalled();
      expect(a.focused()).toBe("Row 0");
      m.stop();
      cleanup();
    });

    spec("scroll: the theme's bar is 5 pixels thick in a 16-pixel strip; hover and a drag turn only the thumb foreground, never its size", async () => {
      const refs = { list: undefined as HostNode | undefined, bar: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
            {[0, 1, 2, 3, 4].map((i) => (
              <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} y={i * 400} width={1800} height={400} />
            ))}
          </List>
          <StyledScrollBar ref={(n: HostNode) => (refs.bar = n)} target={() => refs.list} x={1904} y={0} height={1080} show="always" />
        </Box>
      );
      // overlay for the adapter's bounds, focusScope for its childNodes.
      const a = await mount(ui, ["overlay", "focusScope", "scroll"]);
      await a.focus(refs.rows[0]!);
      const host = a.host();
      const [track, thumb] = host.childNodes!(refs.bar!) as [HostNode, HostNode];
      const m = metricsOf(a, refs.list!);
      const colors = darkTheme.colors;
      const lower = (c: string) => c.toLowerCase();
      // Across the bar: the pointer's strip, and the track and thumb against its far edge.
      const across = () => [host.bounds!(refs.bar!).width, host.bounds!(track).x, host.bounds!(track).width, host.bounds!(thumb).x, host.bounds!(thumb).width];
      const still = [16, 1915, 5, 1915, 5];
      expect(across()).toEqual(still);
      expect(a.fill(track)).toBe(lower(colors.muted));
      expect(a.fill(thumb)).toBe(lower(colors.mutedForeground));
      // The strip takes the pointer left of the drawn bar too: the thumb lightens, nothing grows.
      await a.mouseMove(1908, 100);
      expect(a.cursor()).toBe("pointer");
      expect(across()).toEqual(still);
      expect(a.fill(thumb)).toBe(lower(colors.foreground));
      expect(a.fill(track)).toBe(lower(colors.muted));
      // A drag keeps it foreground, still the same size.
      await a.mouseDown(1908, 100);
      await a.mouseDrag(1908, 300);
      expect(m.get().offset).toBeGreaterThan(300);
      expect(across()).toEqual(still);
      expect(a.fill(thumb)).toBe(lower(colors.foreground));
      await a.mouseUp(1908, 300);
      expect(a.fill(thumb)).toBe(lower(colors.foreground));
      await a.mouseMove(600, 300);
      expect(across()).toEqual(still);
      expect(a.fill(thumb)).toBe(lower(colors.mutedForeground));
      m.stop();
      cleanup();
    });

    spec("scroll: after the wheel scrolled the focus away, OK brings it back into view and presses nothing", async () => {
      const onPress = vi.fn();
      const { refs, ui } = page(onPress);
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.mouseMove(600, 300);
      await a.wheel(600, 300, 0, 900);
      expect(m.get().offset).toBeCloseTo(900, 0);
      await a.key("Enter");
      expect(onPress).not.toHaveBeenCalled();
      expect(m.get().offset).toBeCloseTo(0, 0);
      expect(a.host().scroll!.pointerActive()).toBe(false);
      await a.key("Enter");
      expect(onPress).toHaveBeenCalledTimes(1);
      m.stop();
      cleanup();
    });

    spec("scroll: after the wheel, an arrow goes on from the focused item and brings the next one into view", async () => {
      const { refs, ui } = page();
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.mouseMove(600, 300);
      await a.wheel(600, 300, 0, 900);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 1");
      expect(m.get().offset).toBeCloseTo(400, 0);
      m.stop();
      cleanup();
    });

    spec("reveal: view tells what part of a node shows; focus given to a far node scrolls it into view; onScroll hears it", async () => {
      const { refs, ui } = page();
      const a = await mount(ui, ["reveal"]);
      const host = a.host();
      await a.focus(refs.rows[0]!);
      expect(host.view!(refs.rows[0]!, "vertical")).toEqual({ start: 0, end: 1080 });
      expect(host.view!(refs.rows[3]!, "vertical").end).toBeLessThanOrEqual(0);
      const heard = vi.fn();
      const stop = host.onScroll!(heard);
      await a.focus(refs.rows[3]!);
      await a.wait(400);
      const v = host.view!(refs.rows[3]!, "vertical");
      expect(v.start).toBeLessThanOrEqual(0);
      expect(v.end).toBeGreaterThanOrEqual(400);
      expect(heard).toHaveBeenCalled();
      stop();
      cleanup();
    });

    spec("reveal: the keys bring a focused node's whole ring into view, with a margin: a link at the page's very bottom, past its end, and a rail's last card", async () => {
      const refs = { page: undefined as HostNode | undefined, link: undefined as HostNode | undefined, rail: undefined as HostNode | undefined, cards: [] as HostNode[], rows: [] as HostNode[] };
      const ring = { radius: 8, border: noRing(darkTheme), $focus: { border: focusRing(darkTheme) } };
      // A rail of cards to the stage's right edge, rows, and last a footer
      // whose link sits at its very bottom: no padding after it, so its ring lies past the page's end.
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <List ref={(n) => (refs.page = n)} orientation="vertical" y={0} gap={0} width={1920} height={1600} scroll="edge">
              <Box width={1920} height={300}>
                <List ref={(n) => (refs.rail = n)} x={0} gap={24} width={1920} height={300} scroll="edge">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                    <Focusable ref={(n) => (refs.cards[i] = n)} label={`Card ${i}`} width={300} height={300} style={ring} />
                  ))}
                </List>
              </Box>
              {[0, 1, 2].map((i) => (
                <Focusable ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} y={300 + i * 400} width={1800} height={400} style={ring} />
              ))}
              <Box y={1500} width={1800} height={100}>
                <Focusable ref={(n) => (refs.link = n)} label="Get the apps" y={60} width={200} height={40} style={ring} />
              </Box>
            </List>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["scroll"]);
      const reach = revealReach(darkTheme);
      await a.layout();
      await a.focus(refs.cards[0]!);
      const page = metricsOf(a, refs.page!);
      const rail = metricsOf(a, refs.rail!, "horizontal");
      for (let i = 0; i < 9; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("Card 9");
      await a.wait(1000);
      // Card 9 ends at 9 * 324 + 300 in the rail: its ring and margin end at the stage's right edge.
      const end = 9 * 324 + 300 + reach - rail.get().offset;
      expect(end).toBeLessThanOrEqual(1920 + 0.5);
      expect(end).toBeGreaterThan(1920 - 0.5 - 24);
      for (let i = 0; i < 4; i++) await a.key("ArrowDown");
      expect(a.focused()).toBe("Get the apps");
      await a.wait(1000);
      // The link ends at 1600, the page's own end: the page goes past it for the ring and margin.
      const bottom = 1600 + reach - page.get().offset;
      expect(bottom).toBeLessThanOrEqual(1080 + 0.5);
      expect(bottom).toBeGreaterThan(1080 - 0.5 - 8);
      // Back up to the rail: the page rests at its start.
      for (let i = 0; i < 4; i++) await a.key("ArrowUp");
      expect(a.focused()).toBe("Card 9");
      await a.wait(1000);
      expect(page.get().offset).toBeCloseTo(0, 0);
      cleanup();
    });

    spec("held key: a held arrow stops at its list's end; only a new press leaves it for the menu beside the page or the bar above it, and a grid's end goes on to the page's next row", async () => {
      const refs = { cards: [] as HostNode[], grid: [] as HostNode[] };
      const card = (label: string, i: number, into: HostNode[]) => <Focusable ref={(n) => (into[i] = n)} label={label} width={200} height={200} />;
      // A menu beside the page, a bar above it, and the page in a focus scope: a rail, a grid of
      // two rows, and a row after it.
      const ui = () => (
        <List x={0} y={0} gap={20} width={1920} height={1080}>
          <Focusable label="Menu" width={100} height={100} />
          <List orientation="vertical" x={0} y={0} gap={20} width={1700} height={1080}>
            <Focusable label="Top" width={300} height={80} />
            <FocusScope width={1700} height={980}>
              <List orientation="vertical" x={0} y={0} gap={20} width={1700} height={980}>
                <Box width={1700} height={200}>
                  <List x={0} y={0} gap={20} width={1700} height={200}>
                    {[0, 1, 2].map((i) => card(`Card ${i}`, i, refs.cards))}
                  </List>
                </Box>
                <List orientation="vertical" x={0} y={0} gap={20} width={1700} height={420}>
                  {[0, 1].map((r) => (
                    <Box width={1700} height={200}>
                      <List x={0} y={0} gap={20} width={1700} height={200}>
                        {[0, 1].map((c) => card(`Grid ${r * 2 + c}`, r * 2 + c, refs.grid))}
                      </List>
                    </Box>
                  ))}
                </List>
                <Focusable label="After" width={300} height={80} />
              </List>
            </FocusScope>
          </List>
        </List>
      );
      const a = await mount(ui, ["focusScope"]);
      await a.layout();
      await a.focus(refs.cards[1]!);
      // Held Left (a press, then its repeats): to the rail's first card, then no further.
      await a.hold("ArrowLeft", 300);
      expect(a.focused()).toBe("Card 0");
      // Let go, then a new press: into the menu.
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Menu");
      // Held Up from the grid to the rail stays in the page; a new press reaches the bar.
      await a.focus(refs.grid[0]!);
      await a.hold("ArrowUp", 300);
      expect(a.focused()).toBe("Card 0");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Top");
      // Held Down through the grid goes on to the page's next row (the same axis, nothing across),
      // and stops at the page's end.
      await a.focus(refs.grid[0]!);
      await a.hold("ArrowDown", 300);
      expect(a.focused()).toBe("After");
      // Held Right at a grid row's end stops there; a single press does too (nothing to its right).
      await a.focus(refs.grid[0]!);
      await a.hold("ArrowRight", 300);
      expect(a.focused()).toBe("Grid 1");
      cleanup();
    });

    spec("reveal: a row of chips that fits never scrolls, by a key, a click or a tap; one that overflows ends its last chip its start inset from the edge", async () => {
      const page = { list: undefined as HostNode | undefined };
      const row = { list: undefined as HostNode | undefined };
      // The bar takes its chips' own width, with no room after the last: `clip` draws it in a page that clips.
      const ui = (count: number, clip: boolean) => () => {
        const [value, setValue] = createSignal("0");
        const items = Array.from({ length: count }, (_, i) => ({ value: String(i), label: `Chip ${i}` }));
        return (
          <ThemeProvider theme={darkTheme}>
            <Box width={1920} height={1080} clip={clip}>
              <List ref={(n) => (page.list = n)} x={64} orientation="vertical" gap={24} width={1792} height={1600} scroll="edge">
                <SearchFilters ref={(n: HostNode) => (row.list = n)} items={items} value={value()} onValueChange={setValue} />
                <Focusable label="Card" width={300} height={1400} style={{ radius: 8 }} />
              </List>
            </Box>
          </ThemeProvider>
        );
      };
      for (const clip of [false, true]) {
        // Three chips: far narrower than the page. Nothing cuts the last one's ring, so nothing moves.
        for (const by of ["keys", "mouse", "finger"] as const) {
          const a = await mount(ui(3, clip), ["reveal", "scroll", "dragScroll", "touch"]);
          await a.layout();
          const chips = metricsOf(a, row.list!, "horizontal");
          const down = metricsOf(a, page.list!);
          const width = chips.get().content;
          if (by === "keys") {
            await a.focus(row.list!);
            await a.key("ArrowRight");
            await a.key("ArrowRight");
            await a.key("Enter");
          } else if (by === "mouse") await a.click(64 + width - 20, 10);
          else {
            await a.touchStart(64 + width - 20, 10);
            await a.touchEnd(64 + width - 20, 10);
          }
          await a.wait(1000);
          expect(a.focused()).toContain("Chip 2");
          expect(chips.history.every((at) => at === 0)).toBe(true);
          expect(down.history.every((at) => at === 0)).toBe(true);
        }
        // Thirty: the row scrolls to its end and no further, the last chip as far in from the page's edge as the
        // first is at the start (its ring lies in that room), then back to its start.
        const a = await mount(ui(30, clip), ["reveal", "scroll"]);
        await a.layout();
        const chips = metricsOf(a, row.list!, "horizontal");
        await a.focus(row.list!);
        for (let i = 0; i < 29; i++) await a.key("ArrowRight");
        await a.wait(1000);
        expect(a.focused()).toContain("Chip 29");
        const { content, viewport, offset } = chips.get();
        expect(offset).toBeGreaterThan(0);
        expect(offset).toBeCloseTo(content - viewport, 0);
        for (let i = 0; i < 29; i++) await a.key("ArrowLeft");
        await a.wait(1000);
        expect(a.focused()).toContain("Chip 0");
        expect(chips.get().offset).toBeCloseTo(0, 0);
      }
      cleanup();
    });

    spec("scroll: a dialog's scrolling body takes the wheel, its bar, a drag, a swipe and the keys; the lists behind the dialog never scroll", async () => {
      const page = { list: undefined as HostNode | undefined };
      const rows: HostNode[] = [];
      // Behind: a page of five 400-tall rows with its bar. In front: a 400-tall body of ten 100-tall rows (1000, 600 to scroll).
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <ScrollBarProvider bar={scrollBar({ drag: true, show: "always" })}>
            <Box width={1920} height={1080}>
              <List ref={(n) => (page.list = n)} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Button label={`Page ${i}`} y={i * 400} width={1800} height={400} />
                ))}
              </List>
              <ScrollBar target={() => page.list} x={1904} y={0} height={1080} show="always" />
              <StyledDialog defaultOpen animated={false} title="Projects" width={800} bodyHeight={400} bodyLabel="Body">
                <Box direction="column" width={700}>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                    <Box ref={(n) => (rows[i] = n)} width={700} height={100} />
                  ))}
                </Box>
              </StyledDialog>
            </Box>
          </ScrollBarProvider>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.wait(50);
      await a.layout();
      const behind = metricsOf(a, page.list!);
      const top = a.drawn(rows[0]!).y;
      // A point over the body's second row, wherever the dialog lays it out.
      const at = a.host().bounds!(rows[1]!);
      const x = at.x + 300;
      const y = at.y + 50;
      const moved = () => top - a.drawn(rows[0]!).y;
      // The wheel over the body scrolls it by pixels; the page behind stays.
      await a.mouseMove(x, y);
      await a.wheel(x, y, 0, 200);
      await a.wait(400);
      expect(moved()).toBeCloseTo(200, 0);
      expect(behind.get().offset).toBe(0);
      // At its end it stops, and the gesture never goes on to the page behind.
      await a.wheel(x, y, 0, 5000);
      await a.wait(400);
      expect(moved()).toBeCloseTo(600, 0);
      await a.wait(300);
      await a.wheel(x, y, 0, 5000);
      await a.wait(400);
      expect(behind.get().offset).toBe(0);
      // Over the scrim, the wheel scrolls nothing behind the dialog either.
      await a.mouseMove(100, 100);
      await a.wheel(100, 100, 0, 300);
      await a.wait(400);
      expect(behind.get().offset).toBe(0);
      expect(a.focused()).toBe("Body");
      // The keys scroll it as before: Up a step, PageUp a view.
      await a.key("ArrowUp");
      await a.wait(400);
      expect(moved()).toBeCloseTo(520, 0);
      await a.key("PageUp");
      await a.wait(400);
      expect(moved()).toBeCloseTo(120, 0);
      // Its bar, at the body's right edge, drags it; the press reaches nothing under it.
      await a.key("PageUp");
      await a.wait(400);
      expect(moved()).toBeCloseTo(0, 0);
      // The box around the body's focus stop holds the bar, in the panel's padding at its right.
      const b = a.host().bounds!(a.host().parentNode!(a.host().activeNode!()!)!);
      await a.mouseMove(b.x + b.width - 6, b.y + 50);
      await a.mouseDown(b.x + b.width - 6, b.y + 50);
      await a.mouseDrag(b.x + b.width - 6, b.y + 110);
      await a.mouseUp(b.x + b.width - 6, b.y + 110);
      await a.wait(400);
      expect(moved()).toBeGreaterThan(100);
      expect(a.focused()).toBe("Body");
      // A press that moves drags the body itself and glides on after the release.
      await a.key("PageUp");
      await a.wait(400);
      expect(moved()).toBeCloseTo(0, 0);
      await a.mouseMove(x, y + 200);
      await a.mouseDown(x, y + 200);
      await a.mouseDrag(x, y + 150);
      await a.mouseDrag(x, y + 100);
      await a.mouseDrag(x, y + 50);
      await a.mouseUp(x, y + 50);
      await a.wait(1500);
      expect(moved()).toBeGreaterThan(150);
      // A finger's swipe scrolls it too, gliding on after the finger lifts.
      await a.key("PageUp");
      await a.key("PageUp");
      await a.wait(400);
      expect(moved()).toBeCloseTo(0, 0);
      await a.touchStart(x, y + 200);
      await a.touchMove(x, y + 140);
      await a.touchMove(x, y + 80);
      await a.touchMove(x, y + 20);
      await a.touchEnd(x, y + 20);
      await a.wait(1500);
      expect(moved()).toBeGreaterThan(180);
      expect(behind.get().offset).toBe(0);
      expect(a.focused()).toBe("Body");
      behind.stop();
      cleanup();
    });

    spec("fit body: a dialog or a sheet taller than the stage fits it, its header and footer stay put, and its body scrolls to each control the keys focus, by the wheel and as one focus stop for text alone", async () => {
      const rows: HostNode[] = [];
      let ok: HostNode | undefined;
      let words: HostNode | undefined;
      const [text, setText] = createSignal(false);
      const [sheet, setSheet] = createSignal(false);
      // Twenty 100-tall rows (2000) in a dialog on a 1080 stage: nothing set, the kit fits it.
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <ScrollBarProvider bar={scrollBar({ drag: true, show: "always" })}>
          <Box width={1920} height={1080}>
            <StyledDialog
              open={!text() && !sheet()}
              animated={false}
              title="Settings"
              width={800}
              footer={<Button ref={(n) => (ok = n)} label="OK" width={160} height={60} />}
            >
              <List orientation="vertical" width={700}>
                {Array.from({ length: 20 }, (_, i) => (
                  <Focusable ref={(n) => (rows[i] = n)} label={`Row ${i}`} width={700} height={100} />
                ))}
              </List>
            </StyledDialog>
            <StyledDialog open={text()} animated={false} title="Terms" width={800} bodyLabel="Terms text">
              <Box ref={(n) => (words = n)} direction="column" width={700} height={3000} />
            </StyledDialog>
            <StyledSheet open={sheet()} animated={false} title="Filters">
              <List orientation="vertical" width={560}>
                {Array.from({ length: 20 }, (_, i) => (
                  <Focusable ref={(n) => (rows[20 + i] = n)} label={`Filter ${i}`} width={560} height={100} />
                ))}
              </List>
            </StyledSheet>
          </Box>
          </ScrollBarProvider>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.wait(50);
      // Twice: the panel lays out again once it measured its body.
      await a.layout();
      await a.layout();
      await a.wait(50);
      expect(a.focused()).toBe("Row 0");
      const b = (n: HostNode) => a.host().bounds!(n);
      const up = (n: HostNode): HostNode[] => {
        const p = a.host().parentNode!(n);
        return p ? [p, ...up(p)] : [];
      };
      // The body's view: the nearest box that clips the rows; the panel: the box that clips it.
      const cut = (n: HostNode) => up(n).filter((p) => a.clips(p));
      // The footer's OK, with the panel's padding below it, is inside the stage; the rows end above it.
      const foot = b(ok!);
      expect(foot.y + foot.height).toBeLessThanOrEqual(1080 - 48);
      const head = b(a.host().parentNode!(rows[0]!)!);
      const top = a.drawn(rows[0]!).y;
      const view = () => ({ from: top, to: foot.y });
      // The wheel over the body scrolls it by pixels and moves no focus.
      await a.mouseMove(b(rows[2]!).x + 100, b(rows[2]!).y + 20);
      await a.wheel(b(rows[2]!).x + 100, b(rows[2]!).y + 20, 0, 300);
      await a.wait(400);
      expect(top - a.drawn(rows[0]!).y).toBeCloseTo(300, 0);
      expect(a.focused()).toBe("Row 0");
      expect(b(ok!).y).toBe(foot.y);
      // Down through every row: each focused row shows whole between the header and the footer, which stay.
      for (let i = 1; i < 20; i++) {
        await a.key("ArrowDown");
        await a.wait(400);
        expect(a.focused()).toBe(`Row ${i}`);
        const r = a.drawn(rows[i]!);
        expect(r.y).toBeGreaterThanOrEqual(view().from - 1);
        expect(r.y + 100).toBeLessThanOrEqual(view().to + 1);
        expect(b(ok!).y).toBe(foot.y);
      }
      expect(a.drawn(rows[0]!).y).toBeLessThan(head.y);
      // The view runs through the gaps to the header above it and to the footer below it: the rows scroll
      // under them both, never cut at a box inside the panel's gaps.
      const shown = b(cut(rows[0]!)[0]!);
      // (The first row rested the theme's gap below the header: the view starts at the header.)
      expect(shown.y).toBeCloseTo(top - darkTheme.spacing.md, 0);
      expect(shown.y + shown.height).toBeCloseTo(foot.y, 0);
      // Down again goes on to the footer; Up comes back to the last row, in view.
      await a.key("ArrowDown");
      await a.wait(400);
      expect(a.focused()).toBe("OK");
      await a.key("ArrowUp");
      await a.wait(400);
      expect(a.focused()).toMatch(/^Row/);
      // Text alone: the body is one focus stop that Down scrolls.
      setText(true);
      await a.wait(50);
      // Twice: the panel lays out again once it measured its body.
      await a.layout();
      await a.layout();
      await a.wait(50);
      expect(a.focused()).toBe("Terms text");
      const start = a.drawn(words!).y;
      await a.key("ArrowDown");
      await a.wait(400);
      expect(start - a.drawn(words!).y).toBeCloseTo(80, 0);
      // A sheet does the same, along the stage's whole height.
      setText(false);
      setSheet(true);
      await a.wait(50);
      // Twice: the panel lays out again once it measured its body.
      await a.layout();
      await a.layout();
      await a.wait(50);
      expect(a.focused()).toBe("Filter 0");
      for (let i = 1; i < 20; i++) await a.key("ArrowDown");
      await a.wait(600);
      expect(a.focused()).toBe("Filter 19");
      const last = a.drawn(rows[39]!);
      expect(last.y + 100).toBeLessThanOrEqual(1080);
      expect(last.y).toBeGreaterThanOrEqual(0);
      // Scrolled to its end, the last row rests the panel's padding above the panel's edge, no more: the
      // view runs through that padding to the edge.
      // A sheet from a side spans the stage's height.
      const sheetView = b(cut(rows[39]!)[0]!);
      expect(sheetView.y + sheetView.height).toBeCloseTo(1080, 0);
      expect(1080 - (last.y + 100)).toBeCloseTo(darkTheme.spacing.lg, 0);
      cleanup();
    });

    spec("fit body: the wheel, a finger's fling and the keys all stop a body's content with just the panel's padding after its last row, as a box around its list clips", async () => {
      const rows: HostNode[] = [];
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <ScrollBarProvider bar={scrollBar({ drag: true, show: "always" })}>
            <Box width={1920} height={1080}>
              <StyledDialog open animated={false} title="Settings" width={800}>
                <List orientation="vertical" width={700}>
                  {Array.from({ length: 20 }, (_, i) => (
                    <Focusable ref={(n) => (rows[i] = n)} label={`Row ${i}`} width={700} height={100} />
                  ))}
                </List>
              </StyledDialog>
            </Box>
          </ScrollBarProvider>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.wait(50);
      // Twice: the panel lays out again once it measured its body.
      await a.layout();
      await a.layout();
      await a.wait(50);
      const b = (n: HostNode) => a.host().bounds!(n);
      const up = (n: HostNode): HostNode[] => {
        const p = a.host().parentNode!(n);
        return p ? [p, ...up(p)] : [];
      };
      // The panel: the outermost box that clips the rows.
      const clips = up(rows[0]!).filter((p) => a.clips(p));
      const edge = () => {
        const box = b(clips[clips.length - 1]!);
        return box.y + box.height;
      };
      const gap = () => edge() - (a.drawn(rows[19]!).y + 100);
      const x = b(rows[2]!).x + 100;
      const y = b(rows[2]!).y + 20;
      await a.mouseMove(x, y);
      for (let i = 0; i < 20; i++) await a.wheel(x, y, 0, 400);
      await a.wait(800);
      expect(gap()).toBeCloseTo(darkTheme.spacing.lg, 0);
      // Back to the start, then a finger's flings: they glide to the same end.
      await a.wheel(x, y, 0, -100000);
      await a.wait(800);
      for (let f = 0; f < 6; f++) {
        await a.touchStart(x, y + 300);
        await a.touchMove(x, y + 200);
        await a.touchMove(x, y + 100);
        await a.touchMove(x, y);
        await a.touchEnd(x, y);
        await a.wait(1500);
      }
      expect(gap()).toBeCloseTo(darkTheme.spacing.lg, 0);
      // The keys end there too.
      for (let i = 1; i < 20; i++) await a.key("ArrowDown");
      await a.wait(800);
      expect(a.focused()).toBe("Row 19");
      expect(gap()).toBeCloseTo(darkTheme.spacing.lg, 0);
      cleanup();
    });

    spec("fit body: content that gets shorter while it is scrolled, dragged or gliding is never left above its panel", async () => {
      // Rows that fit, and room under them that comes and goes (what a phone's keyboard covers): with it they do not.
      const sheet = async (first: number) => {
        const [room, setRoom] = createSignal(900);
        const [rows, setRows] = createSignal(first);
        const nodes: HostNode[] = [];
        let last: HostNode | undefined;
        const a = await mount(
          () => (
            <ThemeProvider theme={darkTheme}>
              <ScrollBarProvider bar={scrollBar({ drag: true, show: "always" })}>
                <Box width={1920} height={1080}>
                  <StyledDialog open animated={false} title="Apps" width={800} drag={styledDragToClose({ touch: true })}>
                    <List orientation="vertical" width={700}>
                      <Repeat count={rows()}>{(i) => <Focusable ref={(n) => (nodes[i] = n)} label={`Row ${i}`} width={700} height={100} />}</Repeat>
                      <Focusable ref={(n) => (last = n)} label="Field" width={700} height={100} />
                      <Show when={room()}>
                        <Box width={700} height={room()} />
                      </Show>
                    </List>
                  </StyledDialog>
                </Box>
              </ScrollBarProvider>
            </ThemeProvider>
          ),
          ["overlay", "focusScope", "scroll", "dragScroll", "touch", "overscroll"],
        );
        const settle = async () => {
          await a.wait(50);
          for (let i = 0; i < 3; i++) await a.layout();
          await a.wait(50);
        };
        await settle();
        return { a, settle, setRoom, setRows, top: () => a.drawn(nodes[0]!).y, last: () => last!, x: a.drawn(nodes[2]!).x + 100 };
      };
      type Sheet = Awaited<ReturnType<typeof sheet>>;
      const swipe = async ({ a, x }: Sheet, lift: boolean) => {
        await a.touchStart(x, 900);
        for (const y of [800, 700, 600, 500]) await a.touchMove(x, y);
        if (lift) await a.touchEnd(x, 500);
      };
      const ways: Record<string, [(s: Sheet) => Promise<unknown>, ((s: Sheet) => Promise<unknown>)?]> = {
        "the wheel": [async ({ a, x }) => (await a.mouseMove(x, 700), await a.wheel(x, 700, 0, 500), a.wait(400))],
        "a glide": [(s) => swipe(s, true)],
        "a spring past its end": [async (s) => (await swipe(s, true), await s.a.wait(1500), await swipe(s, true), s.a.wait(32))],
        "a drag still down": [(s) => swipe(s, false), async ({ a, x }) => (await a.touchMove(x, 480), a.touchEnd(x, 480))],
      };
      const rest = await sheet(5);
      rest.setRoom(0);
      await rest.settle();
      await rest.a.wait(1500);
      await rest.settle();
      const fits = rest.top();
      cleanup();
      for (const [way, [scroll, after]] of Object.entries(ways)) {
        const s = await sheet(5);
        const top = s.top();
        await scroll(s);
        expect([way, s.top() < top - 50]).toEqual([way, true]);
        // The room goes, the keyboard closed: every row fits, so the first is under the title again.
        s.setRoom(0);
        await s.settle();
        await after?.(s);
        await s.a.wait(1500);
        await s.settle();
        expect([way, Math.round(s.top())]).toEqual([way, Math.round(fits)]);
        cleanup();
      }
      // Fewer rows, still more than fit: it rests at its new end, not past it.
      const s = await sheet(30);
      s.setRoom(0);
      await s.settle();
      s.a.host().focus(s.last());
      await s.a.wait(600);
      const end = s.a.drawn(s.last()).y;
      s.setRows(14);
      await s.settle();
      await s.a.wait(600);
      expect(Math.round(s.a.drawn(s.last()).y)).toBe(Math.round(end));
      cleanup();
    });

    spec("fit body: docked at the bottom, a panel runs its corners past the stage's edge, and its body still ends its padding above that edge", async () => {
      const rows: HostNode[] = [];
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open animated={false} title="Settings" drag={styledDragToClose({ touch: true })}>
              <List orientation="vertical" width={1800}>
                {Array.from({ length: 20 }, (_, i) => (
                  <Focusable ref={(n) => (rows[i] = n)} label={`Row ${i}`} width={1800} height={100} />
                ))}
              </List>
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.wait(50);
      // Twice: the panel lays out again once it measured its body.
      await a.layout();
      await a.layout();
      await a.wait(50);
      expect(a.focused()).toBe("Row 0");
      for (let i = 1; i < 20; i++) {
        await a.key("ArrowDown");
        await a.wait(50);
        await a.layout();
      }
      expect(a.focused()).toBe("Row 19");
      // The last row rests the panel's padding above the stage's bottom edge: the corner radius the panel
      // runs past that edge is no part of it.
      expect(1080 - (a.drawn(rows[19]!).y + 100)).toBeCloseTo(darkTheme.spacing.lg, 0);
      cleanup();
    });

    spec("fit body: with headerFade the content of a dialog that scrolls ends in a fade below its title, and rests where it rests without", async () => {
      const open = async (rows: number, faded: boolean) => {
        let first: HostNode | undefined;
        let size: { width: () => number; height: () => number; past: () => number } | undefined;
        const fade = headerFade();
        const ui = () => (
          <ThemeProvider theme={darkTheme}>
            <Box width={1920} height={1080}>
              <StyledDialog open animated={false} title="Settings" width={800} headerFade={faded ? { ...fade, draw: (s) => ((size = s), fade.draw(s)) } : undefined}>
                <List orientation="vertical" width={700}>
                  {Array.from({ length: rows }, (_, i) => (
                    <Focusable ref={(n) => i || (first = n)} label={`Row ${i}`} width={700} height={100} />
                  ))}
                </List>
              </StyledDialog>
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["overlay", "focusScope", "scroll"]);
        await a.wait(50);
        // Twice: the panel lays out again once it measured its body.
        await a.layout();
        await a.layout();
        await a.wait(50);
        let cut: HostNode | null | undefined = first;
        while (cut && !a.clips(cut)) cut = a.host().parentNode!(cut);
        const y = a.drawn(first!).y;
        const seen = { y, above: cut ? y - a.drawn(cut).y : 0, fade: size && [size.width() > 700, size.height(), size.past()] };
        cleanup();
        return seen;
      };
      const [plain, faded, short] = [await open(20, false), await open(20, true), await open(2, true)];
      const { sm, md } = darkTheme.spacing;
      expect([plain.above, plain.fade]).toEqual([md, undefined]);
      expect([faded.above, faded.fade]).toEqual([sm, [true, sm, 0]]);
      expect(faded.y).toBeCloseTo(plain.y, 0);
      // It fits: nothing is drawn.
      expect(short.fade).toBeUndefined();
    });

    spec("fit body: with headerFade a focused control is scrolled clear of the fade, which comes in with the scroll", async () => {
      const rows: HostNode[] = [];
      let past: (() => number) | undefined;
      const fade = headerFade();
      const a = await mount(
        () => (
          <ThemeProvider theme={darkTheme}>
            <Box width={1920} height={1080}>
              <StyledDialog open animated={false} title="Settings" width={800} headerFade={{ ...fade, draw: (s) => ((past = s.past), fade.draw(s)) }}>
                <List orientation="vertical" width={700} scroll="none">
                  {Array.from({ length: 20 }, (_, i) => (
                    <Focusable ref={(n) => (rows[i] = n)} label={`Row ${i}`} width={700} height={100} />
                  ))}
                </List>
              </StyledDialog>
            </Box>
          </ThemeProvider>
        ),
        ["overlay", "focusScope", "scroll"],
      );
      await a.wait(50);
      await a.layout();
      await a.layout();
      await a.wait(50);
      expect(past!()).toBe(0);
      const rest = a.drawn(rows[0]!).y;
      a.host().focus(rows[15]!);
      await a.wait(400);
      expect(past!()).toBeGreaterThan(0);
      a.host().focus(rows[6]!);
      await a.wait(400);
      // Its top is where the fade ends, or below: the view starts `spacing.sm` over the first row's place at rest.
      const { sm, lg } = darkTheme.spacing;
      expect(a.drawn(rows[6]!).y).toBeGreaterThanOrEqual(rest - sm + lg + sm - 1);
      a.host().focus(rows[0]!);
      await a.wait(400);
      expect(past!()).toBeCloseTo(0, 0);
    });

    spec("fit body: without the adapter's scroll the body moves its content itself, so the keys still bring each focused control into view", async () => {
      const rows: HostNode[] = [];
      let ok: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open animated={false} title="Settings" width={800} footer={<Button ref={(n) => (ok = n)} label="OK" width={160} height={60} />}>
              <List orientation="vertical" width={700}>
                {Array.from({ length: 20 }, (_, i) => (
                  <Focusable ref={(n) => (rows[i] = n)} label={`Row ${i}`} width={700} height={100} />
                ))}
              </List>
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.wait(50);
      // Twice: the panel lays out again once it measured its body.
      await a.layout();
      await a.layout();
      await a.wait(50);
      expect(a.focused()).toBe("Row 0");
      const top = a.drawn(rows[0]!).y;
      const foot = a.host().bounds!(ok!).y;
      for (let i = 1; i < 20; i++) {
        await a.key("ArrowDown");
        await a.wait(400);
        await a.layout();
        expect(a.focused()).toBe(`Row ${i}`);
        const r = a.drawn(rows[i]!);
        expect(r.y).toBeGreaterThanOrEqual(top - 1);
        expect(r.y + 100).toBeLessThanOrEqual(foot + 1);
      }
      cleanup();
    });

    spec("modal: under an open dialog the pointer reaches nothing behind it: no click, hover, cursor, right click, tap, drag or wheel; the arrows stay in it", async () => {
      const page = { list: undefined as HostNode | undefined, rail: undefined as HostNode | undefined, rows: [] as HostNode[], chips: [] as HostNode[] };
      const pressed = vi.fn();
      const menu = vi.fn();
      const [open, setOpen] = createSignal(true);
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <List ref={(n) => (page.list = n)} orientation="vertical" gap={0} width={1800} height={2400} scroll="edge">
              <List ref={(n) => (page.rail = n)} gap={0} width={4000} height={400} scroll="auto">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <Button ref={(n) => (page.chips[i] = n)} label={`Chip ${i}`} width={500} height={400} onPress={pressed} onContextMenu={menu} />
                ))}
              </List>
              {[0, 1, 2, 3, 4].map((i) => (
                <Button ref={(n) => (page.rows[i] = n)} label={`Row ${i}`} width={1800} height={400} onPress={pressed} onContextMenu={menu} />
              ))}
            </List>
            <StyledDialog open={open()} onOpenChange={setOpen} closeOnPressOutside={false} animated={false} title="Settings" width={600}>
              <Button label="Inside" autofocus width={400} height={80} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch", "rightClick", "hover"]);
      await a.wait(50);
      await a.layout();
      const behind = metricsOf(a, page.list!);
      const rail = metricsOf(a, page.rail!, "horizontal");
      expect(a.focused()).toBe("Inside");
      // (100, 200): over a chip of the rail behind the scrim, left of the panel.
      const [x, y] = [100, 200];
      await a.mouseMove(x, y);
      expect(a.hovered(page.chips[0]!)).toBe(false);
      expect(a.cursor()).toBe("");
      await a.click(x, y);
      await a.wait(50);
      expect(pressed).not.toHaveBeenCalled();
      expect(a.focused()).toBe("Inside");
      await a.contextMenu(x, y);
      expect(menu).not.toHaveBeenCalled();
      await a.touchStart(x, y);
      await a.touchEnd(x, y);
      await a.wait(50);
      expect(pressed).not.toHaveBeenCalled();
      expect(a.focused()).toBe("Inside");
      // A drag and a swipe over the scrim move neither list behind it.
      await a.mouseDown(x, 700);
      await a.mouseDrag(x, 650);
      await a.mouseDrag(x, 550);
      await a.mouseDrag(x, 450);
      await a.mouseUp(x, 450);
      await a.touchStart(x, 200);
      await a.touchMove(x + 0, 200);
      await a.touchMove(x + 100, 200);
      await a.touchMove(x + 200, 200);
      await a.touchEnd(x + 200, 200);
      await a.mouseMove(x, 700);
      await a.wheel(x, 700, 0, 400);
      await a.wait(1200);
      expect(behind.get().offset).toBe(0);
      expect(rail.get().offset).toBe(0);
      expect(pressed).not.toHaveBeenCalled();
      expect(a.focused()).toBe("Inside");
      // The arrows stay in the dialog: its button and its close button.
      for (const k of ["ArrowUp", "ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown", "ArrowDown", "ArrowLeft"]) {
        await a.key(k);
        expect(["Inside", "Close"]).toContain(a.focused());
      }
      expect(behind.get().offset).toBe(0);
      // Closed, the page is where it was and takes the pointer again.
      setOpen(false);
      await a.wait(100);
      expect(behind.get().offset).toBe(0);
      await a.click(x, y);
      await a.wait(50);
      expect(pressed).toHaveBeenCalledTimes(1);
      behind.stop();
      rail.stop();
      cleanup();
    });

    /** A page of buttons behind a modal: each press counted by label. */
    const modalPage = () => {
      const pressed: string[] = [];
      const page = { list: undefined as HostNode | undefined };
      const behind = () => (
        <List ref={(n) => (page.list = n)} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
          {[0, 1, 2, 3, 4].map((i) => (
            <Button label={`Row ${i}`} width={1800} height={400} onPress={() => pressed.push(`Row ${i}`)} />
          ))}
        </List>
      );
      return { pressed, page, behind };
    };

    for (const animated of [false, true]) {
      spec(`modal: a click or a tap on the scrim closes the dialog and presses nothing behind it${animated ? ", while it leaves too" : ""}; a right click does neither`, async () => {
        const { pressed, page, behind } = modalPage();
        const [open, setOpen] = createSignal(true);
        const menu = vi.fn();
        // A slow exit (2 s), so a click lands while it runs.
        const theme = animated ? { ...darkTheme, motion: { ...darkTheme.motion, duration: 2000 } } : darkTheme;
        const ui = () => (
          <ThemeProvider theme={theme}>
            <Box width={1920} height={1080}>
              {behind()}
              <StyledDialog open={open()} onOpenChange={setOpen} animated={animated} title="Settings" width={600}>
                <Button label="Inside" autofocus width={400} height={80} onContextMenu={menu} />
              </StyledDialog>
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch", "rightClick"]);
        const settle = animated ? 2200 : 300;
        await a.wait(settle);
        await a.layout();
        const list = metricsOf(a, page.list!);
        expect(a.focused()).toBe("Inside");
        // A right click on the scrim (over Row 0) keeps the dialog open and opens no menu behind it.
        await a.mouseMove(100, 200);
        await a.contextMenu(100, 200);
        await a.wait(50);
        expect(open()).toBe(true);
        // A click there closes it; the click presses nothing behind it.
        await a.click(100, 200);
        await a.wait(50);
        expect(open()).toBe(false);
        expect(pressed).toEqual([]);
        if (animated) {
          // While it leaves, its scrim still holds the pointer: a second click presses nothing either.
          await a.click(100, 200);
          await a.wait(50);
          expect(pressed).toEqual([]);
        }
        await a.wait(settle);
        // Gone, the page takes the pointer again; it has not scrolled.
        expect(list.get().offset).toBe(0);
        setOpen(true);
        await a.wait(settle);
        await a.layout();
        expect(a.focused()).toBe("Inside");
        await a.touchStart(100, 200);
        await a.touchEnd(100, 200);
        await a.wait(50);
        expect(open()).toBe(false);
        expect(pressed).toEqual([]);
        await a.wait(settle);
        await a.click(100, 200);
        await a.wait(50);
        expect(pressed).toEqual(["Row 0"]);
        expect(list.get().offset).toBe(0);
        list.stop();
        cleanup();
      });
    }

    spec("modal: a dialog over a sheet: a click on the dialog's scrim closes the dialog alone, then one on the sheet's scrim the sheet; nothing behind is pressed", async () => {
      const { pressed, behind } = modalPage();
      const [sheet, setSheet] = createSignal(true);
      const [dialog, setDialog] = createSignal(false);
      let inSheet: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            {behind()}
            <StyledSheet open={sheet()} onOpenChange={setSheet} animated={false} side="right" title="Filters" size={600}>
              <Button ref={(n) => (inSheet = n)} label="In sheet" autofocus width={400} height={80} onPress={() => setDialog(true)} />
            </StyledSheet>
            <StyledDialog open={dialog()} onOpenChange={setDialog} animated={false} title="Confirm" width={500}>
              <Button label="In dialog" autofocus width={300} height={80} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "touch"]);
      await a.wait(50);
      await a.layout();
      expect(a.focused()).toBe("In sheet");
      await a.key("Enter");
      await a.wait(50);
      await a.layout();
      expect(a.focused()).toBe("In dialog");
      // Over Row 0, on the dialog's scrim (the sheet's below it): only the dialog closes.
      await a.click(100, 200);
      await a.wait(50);
      expect(dialog()).toBe(false);
      expect(sheet()).toBe(true);
      expect(pressed).toEqual([]);
      // A tap does the same.
      await a.focus(inSheet!);
      await a.key("Enter");
      await a.wait(50);
      await a.layout();
      expect(dialog()).toBe(true);
      await a.touchStart(100, 200);
      await a.touchEnd(100, 200);
      await a.wait(50);
      expect(dialog()).toBe(false);
      expect(sheet()).toBe(true);
      expect(pressed).toEqual([]);
      await a.touchStart(100, 200);
      await a.touchEnd(100, 200);
      await a.wait(50);
      expect(sheet()).toBe(false);
      expect(pressed).toEqual([]);
      cleanup();
    });

    spec("modal: a popover is not modal: a press outside closes it and goes on to what is under it, as before", async () => {
      const { pressed, behind } = modalPage();
      const [open, setOpen] = createSignal(true);
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            {behind()}
            <StyledPopover open={open()} onOpenChange={setOpen} point={{ x: 1000, y: 100 }}>
              <Button label="In popover" autofocus width={300} height={80} />
            </StyledPopover>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll"]);
      await a.wait(300);
      await a.layout();
      await a.click(100, 200);
      await a.wait(50);
      expect(open()).toBe(false);
      expect(pressed).toEqual(["Row 0"]);
      cleanup();
    });

    spec("scroll: a tab the app selects out of a scrolled bar's view is scrolled into it, the sliding indicator with it", async () => {
      const items = Array.from({ length: 10 }, (_, i) => ({ value: `t${i}`, label: `Tab ${i}` }));
      const [value, setValue] = createSignal("t0");
      let list: HostNode | undefined;
      const ui = () => (
        <Tabs
          ref={(n: HostNode) => (list = n)}
          items={items}
          value={value()}
          autofocus
          width={800}
          clip
          gap={0}
          tabStyle={{ width: 200, height: 60 }}
          indicator={tabsIndicator({ color: "#ffffffff", motion: { duration: 100 } })}
        />
      );
      // @tv-ui/app's defaults: the kit's tree (focusScope), where a node shows (reveal) and scrollTo (scroll).
      const a = await mount(ui, ["focusScope", "reveal", "scroll"]);
      const host = a.host();
      await a.layout();
      await a.wait(50);
      const boxes = host.childNodes!(list!);
      expect(boxes).toHaveLength(10);
      const indicator = host.childNodes!(host.childNodes!(boxes[0]!)[0]!)[0]!;
      expect(host.view!(boxes[8]!, "horizontal").end).toBeLessThanOrEqual(0);
      setValue("t8");
      await a.wait(600);
      const v = host.view!(boxes[8]!, "horizontal");
      expect(v.start).toBeLessThanOrEqual(0);
      expect(v.end).toBeGreaterThanOrEqual(200);
      // The focus stays where it was, and the indicator lies under the tab where it shows.
      expect(a.focused()).toContain("Tab 0");
      expect(host.view!(indicator, "horizontal")).toEqual(v);
      cleanup();
    });

    spec("reveal: a long Card Grid makes only the rows near the view", async () => {
      const items = Array.from({ length: 70 }, (_, i) => ({ id: `t${i}`, title: `Title ${i}` }));
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" y={0} gap={0} width={1920} scroll="edge">
            <CardGrid flat autofocus items={items} columns={7} cardWidth={200} rowGap={40} />
          </List>
        </Box>
      );
      const a = await mount(ui, ["reveal"]);
      await a.layout();
      await a.wait(400);
      await a.layout();
      const made = a.labels().filter((l) => l.startsWith("Title"));
      expect(made.length).toBeGreaterThan(0);
      expect(made.length).toBeLessThan(70);
      expect(made).toContain("Title 0");
      expect(made).not.toContain("Title 69");
      cleanup();
    });

    /** A 1920-wide screen with one rail of `count` 200-wide cards at x 64. */
    const rail = (count: number) => {
      const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ id: `t${from + i}`, title: `Title ${from + i}` }));
      const [items, setItems] = createSignal(page(0, count));
      const refs = { list: undefined as HostNode | undefined };
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} autofocus items={items()} cardWidth={200} ref={(n: HostNode) => (refs.list = n)} />
        </Box>
      );
      const more = (n: number) => setItems((all) => [...all, ...page(all.length, n)]);
      return { refs, ui, more };
    };
    const settle = async (a: FeatureApp) => {
      await a.layout();
      await a.wait(400);
      await a.layout();
    };
    /** Whether the focused node shows in full along the row. */
    const inView = (a: FeatureApp) => {
      const node = a.host().activeNode!()!;
      const v = a.host().view!(node, "horizontal");
      return v.start <= 0 && v.end >= 200;
    };

    spec("reveal: a long Content Rail makes only the cards near the view", async () => {
      const { ui } = rail(100);
      const a = await mount(ui, ["reveal"]);
      await settle(a);
      const made = a.labels().filter((l) => l.startsWith("Title"));
      expect(made).toContain("Title 0");
      expect(made.length).toBeGreaterThan(5);
      expect(made.length).toBeLessThan(30);
      expect(made).not.toContain("Title 99");
      cleanup();
    });

    spec("reveal: Right through a long Content Rail focuses each card in turn and keeps it in view", async () => {
      const { ui } = rail(60);
      const a = await mount(ui, ["reveal", "focusScope"]);
      await settle(a);
      expect(a.focused()).toBe("Title 0");
      for (let i = 1; i < 60; i++) {
        await a.key("ArrowRight");
        expect(a.focused()).toBe(`Title ${i}`);
        expect(inView(a)).toBe(true);
      }
      await settle(a);
      const made = a.labels().filter((l) => l.startsWith("Title"));
      expect(made).toContain("Title 59");
      expect(made).not.toContain("Title 0");
      cleanup();
    });

    spec("reveal: Right in one Content Rail reads nothing of the others; a page scroll still moves their window", async () => {
      const make = (prefix: string) => Array.from({ length: 40 }, (_, i) => ({ id: `${prefix}${i}`, title: `${prefix} ${i}` }));
      const refs = { rails: [] as HostNode[] };
      const ui = () => (
        <List orientation="vertical" width={1920} height={1080} gap={40} scroll="edge">
          <Box width={1920} height={700} />
          <ContentRail x={64} width={1856} title="Rail A" autofocus items={make("A")} cardWidth={200} ref={(n: HostNode) => (refs.rails[0] = n)} />
          <ContentRail x={64} width={1856} title="Rail B" items={make("B")} cardWidth={200} ref={(n: HostNode) => (refs.rails[1] = n)} />
        </List>
      );
      const a = await mount(ui, ["reveal", "focusScope"]);
      await settle(a);
      const host = a.host();
      const view = host.view!;
      const inB = (node: HostNode) => {
        for (let n: HostNode | null = node; n; n = host.parentNode!(n)) if (n === refs.rails[1]) return true;
        return false;
      };
      let readB = 0;
      host.view = (node, o) => {
        if (inB(node)) readB++;
        return view(node, o);
      };
      for (let i = 0; i < 10; i++) await a.key("ArrowRight");
      await settle(a);
      expect(a.focused()).toBe("A 10");
      // A layout of the page around them may read them (two rows each time), the keys do not.
      expect(readB).toBeLessThan(10);
      const before = readB;
      await a.key("ArrowDown");
      await settle(a);
      expect(readB).toBeGreaterThan(before);
      expect(a.labels()).toContain("B 0");
      host.view = view;
      cleanup();
    });

    spec("reveal: items appended to a Content Rail keep the focused card where it is", async () => {
      const { ui, more } = rail(20);
      const a = await mount(ui, ["reveal", "focusScope"]);
      await settle(a);
      for (let i = 0; i < 12; i++) await a.key("ArrowRight");
      const node = a.host().activeNode!()!;
      const before = a.host().view!(node, "horizontal");
      more(50);
      await settle(a);
      expect(a.host().activeNode!()).toBe(node);
      expect(a.focused()).toBe("Title 12");
      expect(a.host().view!(node, "horizontal")).toEqual(before);
      expect(a.labels()).not.toContain("Title 69");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Title 13");
      cleanup();
    });

    spec("reveal: focus given at once to a far card's stand-in makes the card, focused and in view", async () => {
      const { refs, ui } = rail(100);
      const a = await mount(ui, ["reveal", "focusScope"]);
      await settle(a);
      const host = a.host();
      expect(a.labels()).not.toContain("Title 80");
      // What focus memory does on Back: the way to the far card ends at its stand-in.
      const standIn = host.childNodes!(host.childNodes!(refs.list!)[80]!)[0]!;
      host.focus(standIn, { instant: true });
      await settle(a);
      expect(a.focused()).toBe("Title 80");
      expect(inView(a)).toBe(true);
      cleanup();
    });

    /**
     * A 1920x1080 page of `count` rows drawn by the app itself through `useItemWindow`, in a List under a focus
     * mask: a column the page scrolls, or a ContentRail's `renderItem`. `drawn` counts the rows ever made.
     */
    const itemWindow = (orientation: "vertical" | "horizontal", count: number) => {
      const page = (from: number, n: number, name = "Row") => Array.from({ length: n }, (_, i) => ({ id: from + i, title: `${name} ${from + i}` }));
      const [items, setItems] = createSignal(page(0, count));
      const refs = { list: undefined as HostNode | undefined, drawn: 0 };
      const size = orientation === "vertical" ? { width: 800, height: 200 } : { width: 600, height: 300 };
      const Rows = () => {
        const row = useItemWindow<{ id: number; title: string }>({
          orientation,
          count: () => items().length,
          width: () => size.width,
          height: () => size.height,
          render: (item, _index, focus) => {
            refs.drawn++;
            return <Focusable {...size} label={item().title} {...focus} />;
          },
        });
        const ref = (n: HostNode) => (refs.list = n);
        if (orientation === "horizontal") return <ContentRail x={64} width={1856} autofocus items={items()} height={size.height} renderItem={(item, i) => row(() => items()[i()] ?? item, i)} fixedFocus scrollPastEnd focusMask={focusMask()} ref={ref} />;
        return focusMask()({
          list: (fixed) => (
            <List orientation="vertical" autofocus gap={20} {...fixed} ref={ref}>
              <For each={items()} keyed={(item) => item.id}>
                {row}
              </For>
            </List>
          ),
          frame: { width: 1920, get height() { return items().length * 220 - 20; } },
        });
      };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" width={1920} scroll="edge" scrollMargin={{ start: 96, end: 160 }}>
            <Rows />
          </List>
        </Box>
      );
      return { refs, ui, more: (n: number) => setItems((all) => [...all, ...page(all.length, n)]), rename: () => setItems((all) => page(0, all.length, "Other")) };
    };

    for (const orientation of ["vertical", "horizontal"] as const) {
      const [on, back] = orientation === "vertical" ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
      const long = orientation === "vertical" ? 200 : 600;
      const rows = (a: FeatureApp) => a.labels().filter((l) => /^(Row|Other) /.test(l));
      const whole = (a: FeatureApp) => {
        const v = a.host().view!(a.host().activeNode!()!, orientation);
        return v.start <= 0.5 && v.end >= long - 0.5;
      };

      spec(`item window: a long ${orientation} list of an app's own rows makes only those near the view, and every key lands on a whole row`, async () => {
        const { refs, ui } = itemWindow(orientation, 100);
        const a = await mount(ui, ["reveal", "focusScope", "scrollPastEnd", "scrollMargin"]);
        await settle(a);
        expect(a.focused()).toBe("Row 0");
        expect(rows(a).length).toBeLessThan(12);
        for (let i = 1; i < 100; i++) {
          await a.key(on);
          expect(a.focused()).toBe(`Row ${i}`);
          expect(whole(a)).toBe(true);
        }
        // Past the last row nothing moves, and the focus stays.
        await a.key(on);
        expect(a.focused()).toBe("Row 99");
        for (let i = 98; i >= 90; i--) {
          await a.key(back);
          expect(a.focused()).toBe(`Row ${i}`);
        }
        await settle(a);
        expect(rows(a)).not.toContain("Row 0");
        // The rows were used again: a hundred rows walked through made about a screen of them.
        expect(refs.drawn).toBeLessThan(20);
        cleanup();
      });

      spec(`item window: focus given to a far row of a ${orientation} list makes it, focused and in view; rows appended and rows with new content keep the focus`, async () => {
        const { refs, ui, more, rename } = itemWindow(orientation, 100);
        const a = await mount(ui, ["reveal", "focusScope", "scrollPastEnd", "scrollMargin"]);
        await settle(a);
        const host = a.host();
        expect(rows(a)).not.toContain("Row 80");
        host.focus(host.childNodes!(host.childNodes!(refs.list!)[80]!)[0]!, { instant: true });
        await settle(a);
        expect(a.focused()).toBe("Row 80");
        expect(whole(a)).toBe(true);
        const node = host.activeNode!()!;
        more(20);
        await settle(a);
        expect(host.activeNode!()).toBe(node);
        rename();
        await settle(a);
        expect(host.activeNode!()).toBe(node);
        expect(a.focused()).toBe("Other 80");
        await a.key(on);
        expect(a.focused()).toBe("Other 81");
        cleanup();
      });
    }

    spec("card title: a click or a tap on a card's title opens the card; a drag or a swipe of the row that starts on the title opens nothing; the mouse turns the title the link color, a finger never", async () => {
      const opened = vi.fn();
      const refs: { list?: HostNode } = {};
      const items = Array.from({ length: 8 }, (_, i) => ({ id: i, title: `Movie ${i}`, subtitle: "2024" }));
      const a = await mount(
        () => <ContentRail x={64} y={100} variant="landscape" cardWidth={400} items={items} onSelect={(item) => opened(item.id)} ref={(n: HostNode) => (refs.list = n)} />,
        ["overlay", "focusScope", "hover", "scroll", "dragScroll", "touch"],
      );
      await a.layout();
      await a.focus(refs.list!);
      const host = a.host();
      const card = host.activeNode!()!;
      const box = host.bounds!(card);
      // The focusable holds the artwork (225 tall) and, under it, the title and the subtitle.
      expect(box.height).toBeGreaterThan(225 + 2 * 24);
      const title = host.childNodes!(card).at(-1)!;
      const line = host.childNodes!(title)[0]!;
      const titleBox = host.bounds!(line);
      expect(titleBox.y).toBeGreaterThanOrEqual(box.y + 225);
      const [x, y] = [box.x + 100, titleBox.y + titleBox.height / 2];
      const ink = a.fill(line);
      // The mouse over the title: the link color, and the pointer cursor; it leaves, the title is back.
      await a.mouseMove(x, y);
      expect(a.fill(line)).toBe(linkHoverColor(darkTheme).toLowerCase());
      expect(a.cursor()).toBe("pointer");
      await a.mouseMove(x, 1000);
      expect(a.fill(line)).toBe(ink);
      await a.click(x, y);
      expect(opened.mock.calls).toEqual([[0]]);
      // A drag that starts on the title scrolls the row and opens nothing.
      await a.wait(1000);
      await a.mouseMove(x, y);
      await a.mouseDown(x, y);
      await a.mouseDrag(x - 10, y);
      await a.mouseDrag(x - 300, y);
      await a.mouseUp(x - 300, y);
      expect(opened).toHaveBeenCalledTimes(1);
      await a.wait(2000);
      await a.mouseMove(x, 1000);
      // A finger's swipe from a title opens nothing; its tap opens the card under it, and leaves no link color.
      await a.touchStart(x, y);
      await a.touchMove(x - 300, y);
      await a.touchEnd(x - 300, y);
      expect(opened).toHaveBeenCalledTimes(1);
      await a.wait(2000);
      await a.touchStart(x, y);
      await a.touchEnd(x, y);
      expect(opened).toHaveBeenCalledTimes(2);
      for (const node of host.childNodes!(refs.list!)) {
        const kids = host.childNodes!(node);
        const focusable = kids.length ? kids[0]! : node;
        const text = host.childNodes!(focusable).at(-1);
        const first = text && host.childNodes!(text)[0];
        if (first) expect(a.fill(first)).not.toBe(linkHoverColor(darkTheme).toLowerCase());
      }
      cleanup();
    });

    spec("drag-scroll: a press that moves drags the list, presses nothing and moves no focus; the cursor grabs", async () => {
      const onPress = vi.fn();
      const { refs, ui } = page(onPress, true);
      const a = await mount(ui, ["scroll", "dragScroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.mouseMove(600, 700);
      await a.mouseDown(600, 700);
      await a.mouseDrag(600, 690);
      await a.mouseDrag(600, 400);
      expect(a.cursor()).toBe("grabbing");
      // The list follows the mouse on the frames, a sample behind it: it is there once the mouse rests.
      await a.wait(64);
      expect(m.get().offset).toBeCloseTo(300, 0);
      await a.mouseUp(600, 400);
      expect(onPress).not.toHaveBeenCalled();
      expect(a.focused()).toBe("Row 0");
      expect(m.get().offset).toBeGreaterThanOrEqual(300);
      // A press that does not move still clicks.
      await a.wait(2000);
      await a.mouseDown(600, 300);
      await a.mouseUp(600, 300);
      expect(onPress).toHaveBeenCalledTimes(1);
      m.stop();
      cleanup();
    });

    spec("drag-scroll: a row with no scroll bar drags too; the drag presses nothing and moves no focus", async () => {
      const onPress = vi.fn();
      const { refs, ui } = chips(onPress);
      const a = await mount(ui, ["scroll", "dragScroll"]);
      await a.layout();
      await a.focus(refs.chips[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(m.get().offset).toBe(0);
      await a.mouseMove(1000, 40);
      expect(a.cursor()).toBe("pointer");
      await a.mouseDown(1000, 40);
      await a.mouseDrag(990, 40);
      await a.mouseDrag(700, 40);
      expect(a.cursor()).toBe("grabbing");
      // The list follows the mouse on the frames, a sample behind it: it is there once the mouse rests.
      await a.wait(64);
      expect(m.get().offset).toBeCloseTo(300, 0);
      await a.mouseUp(700, 40);
      expect(onPress).not.toHaveBeenCalled();
      expect(a.focused()).toBe("Chip 0");
      await a.wait(1000);
      expect(m.get().offset).toBeGreaterThanOrEqual(300);
      // It stops at the end the keys stop at: the last chip 64 before the stage's right edge.
      await a.mouseDown(1000, 40);
      await a.mouseDrag(990, 40);
      await a.mouseDrag(-2000, 40);
      await a.mouseUp(-2000, 40);
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(2664 + 64 - 1856, 0);
      expect(onPress).not.toHaveBeenCalled();
      // A press that does not move still clicks.
      await a.wait(2000);
      await a.mouseDown(1000, 40);
      await a.mouseUp(1000, 40);
      expect(onPress).toHaveBeenCalledTimes(1);
      cleanup();
    });

    spec("search: a new results title (another query, another language) changes the heading in place and keeps the grid, its cards and the focus, with filters or without", async () => {
      const items = Array.from({ length: 15 }, (_, i) => ({ id: i, title: `M ${i}` }));
      for (const filters of [false, true]) {
        const [title, setTitle] = createSignal("Popular");
        const ui = () => (
          <Box width={1920} height={1080}>
            <Box x={64} y={40}>
              <SearchPanel
                width={1792}
                height={1000}
                query=""
                onQueryChange={() => {}}
                results={items}
                resultsTitle={title()}
                keyboard={searchKeyboard(compactLayouts)}
                filters={filters ? <SearchFilters items={[{ value: "all", label: "All" }, { value: "movie", label: "Movies" }]} value="all" /> : undefined}
              />
            </Box>
          </Box>
        );
        const a = await mount(ui, ["focusScope", "overlay"]);
        await a.layout();
        // Space is the first key; Right along the action row to the results (their chips first), then a card of the second row.
        for (let i = 0; i < 4; i++) await a.key("ArrowRight");
        if (filters) await a.key("ArrowDown");
        expect(a.focused()).toBe("M 0");
        await a.key("ArrowDown");
        await a.key("ArrowRight");
        await a.layout();
        expect(a.focused()).toBe("M 6");
        const node = a.host().activeNode!()!;
        const label = a.focused();
        const where = a.host().bounds!(node);
        setTitle("Phổ biến");
        await a.layout();
        expect(a.host().activeNode!()).toBe(node);
        expect(a.focused()).toBe(label);
        expect(a.host().bounds!(node)).toEqual(where);
        expect(a.labels()).toContain("M 0");
      }
      cleanup();
    });

    spec("focus scope: Left from the search results' first column lands on the compact keyboard's key at the same height", async () => {
      const items = Array.from({ length: 15 }, (_, i) => ({ id: i, title: `M ${i}` }));
      const ui = () => (
        <Box width={1920} height={1080}>
          <Box x={64} y={40}>
            <SearchPanel width={1792} height={1000} query="" onQueryChange={() => {}} results={items} keyboard={searchKeyboard(compactLayouts)} />
          </Box>
        </Box>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      // Space is the first key; Right along the action row, then the results.
      for (let i = 0; i < 4; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("M 0");
      for (const row of [1, 2]) {
        await a.key("ArrowDown");
        await a.layout();
        expect(a.focused()).toBe(`M ${row * 5}`);
        const card = a.host().bounds!(a.host().activeNode!()!);
        await a.key("ArrowLeft");
        const key = a.host().bounds!(a.host().activeNode!()!);
        // The key whose row is nearest the card's middle, at the end of that row: the last row for a
        // card below the keyboard.
        const middle = card.y + card.height / 2;
        if (middle > key.y + key.height) expect(a.focused()).toBe("0");
        else expect(Math.abs(key.y + key.height / 2 - middle)).toBeLessThanOrEqual(key.height);
        expect(["f", "l", "r", "x", "4", "0"]).toContain(a.focused());
        await a.key("ArrowRight");
        await a.layout();
      }
      cleanup();
    });

    spec("reveal: a click on a chip the stage cuts at the right focuses it where it shows and scrolls nothing; the next key scrolls as it always did", async () => {
      const onPress = vi.fn();
      const { refs, ui } = chips(onPress);
      const a = await mount(ui, ["scroll"]);
      await a.layout();
      await a.focus(refs.chips[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(shownOf(a, refs.chips[8]!).end).toBeCloseTo(64, 0);
      await a.mouseMove(1880, 40);
      await a.mouseDown(1880, 40);
      await a.mouseUp(1880, 40);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(a.focused()).toBe("Chip 8");
      await a.wait(1000);
      // Chip 8 stays cut by the stage's edge: the row does not move for the pointer.
      expect(m.get().offset).toBe(0);
      expect(shownOf(a, refs.chips[8]!).end).toBeCloseTo(64, 0);
      // A key moves the row as before (`edge`: as little as it takes): Chip 9 shows in full.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Chip 9");
      await a.wait(1000);
      expect(m.get().offset).toBeGreaterThan(9 * 224 + 200 - 1856 - 0.5);
      expect(shownOf(a, refs.chips[9]!).end).toBeGreaterThanOrEqual(200 - 0.5);
      cleanup();
    });

    spec("reveal: a tap on a chip the stage cuts at the right, or a click on one it cuts at the left, focuses it where it shows and scrolls nothing", async () => {
      const onPress = vi.fn();
      const { refs, ui } = chips(onPress);
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.focus(refs.chips[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      // Chip 8 (1856 to 2056 on the stage) is cut at the right: a tap focuses it there.
      await a.touchStart(1890, 40);
      await a.touchEnd(1890, 40);
      expect(a.focused()).toBe("Chip 8");
      expect(onPress).toHaveBeenCalledTimes(1);
      await a.wait(1000);
      expect(m.get().offset).toBe(0);
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 300);
      await a.wait(1500);
      await a.layout();
      expect(m.get().offset).toBeCloseTo(300, 0);
      // Chip 1 shows from -12 to 188: the stage cuts it.
      expect(shownOf(a, refs.chips[1]!).start).toBeCloseTo(12, 0);
      await a.mouseMove(100, 40);
      await a.mouseDown(100, 40);
      await a.mouseUp(100, 40);
      expect(a.focused()).toBe("Chip 1");
      expect(onPress).toHaveBeenCalledTimes(2);
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(300, 0);
      cleanup();
    });

    /**
     * The chip row of `chips`, as a page of genres or filters shows it: the app sets its `selected`
     * (the chip shown), which a press on a chip changes. `made` false keeps it off the stage until it
     * turns true (a page whose data comes after the app started).
     */
    const choices = (first = 0, made = true) => {
      const refs = { list: undefined as HostNode | undefined, chips: [] as HostNode[] };
      const [chosen, choose] = createSignal(first);
      const [shown, show] = createSignal(made);
      const ui = () => (
        <Box width={1920} height={1080}>
          <Show when={shown()}>
            <List ref={(n) => (refs.list = n)} x={64} width={1856} height={80} gap={24} scroll="edge" selected={chosen()}>
              {Array.from({ length: 12 }, (_, i) => (
                <Button ref={(n) => (refs.chips[i] = n)} label={`Chip ${i}`} width={200} height={80} autofocus={i === first} onPress={() => choose(i)} />
              ))}
            </List>
          </Show>
        </Box>
      );
      return { refs, ui, chosen, show };
    };

    spec("reveal: a click or a tap on a chip the stage cuts, in a row whose selected the app sets (a genre, a filter), chooses it and brings it into view", async () => {
      const { refs, ui, chosen } = choices();
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.focus(refs.chips[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(m.get().offset).toBe(0);
      // Chip 8 (1856 to 2056 on the stage) is cut at the right: a click chooses it and the row shows it whole.
      await a.mouseMove(1880, 40);
      await a.mouseDown(1880, 40);
      await a.mouseUp(1880, 40);
      expect(a.focused()).toBe("Chip 8");
      expect(chosen()).toBe(8);
      await a.wait(1000);
      expect(m.get().offset).toBeGreaterThan(0);
      expect(shownOf(a, refs.chips[8]!).start).toBeLessThanOrEqual(0.5);
      expect(shownOf(a, refs.chips[8]!).end).toBeGreaterThanOrEqual(200 - 0.5);
      // Chip 1, cut at the left, comes into view the same way for a tap.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 300);
      await a.wait(1500);
      await a.layout();
      expect(shownOf(a, refs.chips[1]!).start).toBeCloseTo(12, 0);
      await a.touchStart(100, 40);
      await a.touchEnd(100, 40);
      expect(a.focused()).toBe("Chip 1");
      expect(chosen()).toBe(1);
      await a.wait(1000);
      expect(shownOf(a, refs.chips[1]!).start).toBeLessThanOrEqual(0.5);
      // The next key goes on from it.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Chip 2");
      m.stop();
      cleanup();
    });

    spec("reveal: a row of tabs in a page that clips, run to the stage's edge, rests a tab the keys, a click or a tap scroll to as far in from the edge as the row starts", async () => {
      const refs = { list: undefined as HostNode | undefined, tabs: [] as HostNode[] };
      const [chosen, choose] = createSignal(0);
      // A phone's movie page: the page clips at the stage, the tabs start at its 32 inset and run to its right edge.
      const ui = () => (
        <Box width={1920} height={1080} clip>
          <List ref={(n) => (refs.list = n)} x={32} width={1888} height={80} gap={24} scroll="edge" selected={chosen()}>
            {Array.from({ length: 12 }, (_, i) => (
              <Button ref={(n) => (refs.tabs[i] = n)} label={`Tab ${i}`} width={200} height={80} autofocus={i === 0} onPress={() => choose(i)} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["scroll", "dragScroll", "touch", "overlay"]);
      await a.layout();
      await a.focus(refs.tabs[0]!);
      const left = (i: number) => a.drawn(refs.tabs[i]!).x;
      const gap = (i: number) => 1920 - (left(i) + 200);
      expect(left(0)).toBe(32);
      // The keys to the last tab: it ends 32 before the edge, not flush against it.
      for (let i = 0; i < 11; i++) await a.key("ArrowRight");
      await a.wait(1000);
      expect(a.focused()).toBe("Tab 11");
      expect(gap(11)).toBeCloseTo(32, 0);
      // Back to the first: it rests at its 32 again.
      for (let i = 0; i < 11; i++) await a.key("ArrowLeft");
      await a.wait(1000);
      expect(left(0)).toBeCloseTo(32, 0);
      // Tab 8 (1824 to 2024 on the stage) is cut at the right: a click chooses it and it rests at least 32 in.
      await a.mouseMove(1880, 40);
      await a.mouseDown(1880, 40);
      await a.mouseUp(1880, 40);
      expect(chosen()).toBe(8);
      await a.wait(1000);
      expect(gap(8)).toBeGreaterThanOrEqual(32 - 0.5);
      expect(gap(8)).toBeLessThanOrEqual(32 + 24 + 0.5);
      // A tap on the last tab, cut at the edge, rests it 32 in.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 600);
      await a.wait(1500);
      await a.layout();
      const at = left(11) + 20;
      expect(at).toBeLessThan(1920);
      await a.touchStart(at, 40);
      await a.touchEnd(at, 40);
      expect(chosen()).toBe(11);
      await a.wait(1000);
      expect(gap(11)).toBeCloseTo(32, 0);
      // A tap on the first tab, cut at the left, rests it at 32.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 60);
      await a.wait(1500);
      await a.layout();
      expect(left(0)).toBeLessThan(0);
      await a.touchStart(10, 40);
      await a.touchEnd(10, 40);
      expect(chosen()).toBe(0);
      await a.wait(1000);
      expect(left(0)).toBeCloseTo(32, 0);
      cleanup();
    });

    spec("reveal: a row whose selected the app sets, made with that chip focused (a page loaded or reloaded on it), shows the chip on its first frame, with no scroll animation", async () => {
      const { refs, ui, show } = choices(10, false);
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      a.ease?.();
      await a.wait(50);
      // The page's data comes: the row is made, chip 10 (2304 to 2504 on the stage at rest) focused.
      show(true);
      await a.wait(16);
      expect(a.focused()).toBe("Chip 10");
      const first = a.drawn(refs.chips[10]!).x;
      expect(first).toBeGreaterThanOrEqual(-0.5);
      expect(first + 200).toBeLessThanOrEqual(1920 + 0.5);
      // Nothing moves after it.
      await a.wait(500);
      expect(a.drawn(refs.chips[10]!).x).toBeCloseTo(first, 0);
      cleanup();
    });

    spec("scroll: the wheel, a drag, its glide and a swipe's glide stop with a row's last item as far from the stage's end as its first item is from its start, as the keys do", async () => {
      const { refs, ui: row } = chips();
      // The row with its bar under it, which takes the wheel.
      const ui = () => (
        <Box width={1920} height={1080}>
          {row()}
          <ScrollBar target={() => refs.list} orientation="horizontal" x={64} y={80} width={1856} />
        </Box>
      );
      const a = await mount(ui, ["scroll", "dragScroll", "touch", "overlay"]);
      await a.layout();
      await a.focus(refs.chips[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      // The gap before the first chip, which the last one keeps before the stage's end.
      const lead = a.drawn(refs.chips[0]!).x;
      expect(lead).toBe(64);
      const gap = () => 1920 - (a.drawn(refs.chips[11]!).x + 200);
      // The end: chip 11 ends 64 before the stage's edge, as far in as the row starts.
      const end = 12 * 224 - 24 + 64 - 1856;
      await a.mouseMove(600, 40);
      await a.wheel(600, 40, 5000, 0);
      expect(m.get().offset).toBeCloseTo(end, 0);
      expect(gap()).toBeCloseTo(lead, 0);
      expect(shownOf(a, refs.chips[11]!).end).toBeCloseTo(264, 0);
      await a.wheel(600, 40, 300, 0);
      expect(m.get().offset).toBeCloseTo(end, 0);
      // A fast drag toward the end, then its glide.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 0);
      await a.wait(100);
      await a.mouseDown(1800, 40);
      await a.mouseDrag(1400, 40);
      await a.mouseDrag(600, 40);
      await a.mouseUp(600, 40);
      for (let i = 0; i < 100; i++) {
        await a.wait(16);
        expect(m.get().offset).toBeLessThanOrEqual(end + 0.5);
      }
      expect(m.get().offset).toBeCloseTo(end, 0);
      // A swipe and its glide.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 0);
      await a.wait(1500);
      await a.touchStart(1800, 40);
      await a.touchMove(1400, 40);
      await a.touchMove(600, 40);
      await a.touchEnd(600, 40);
      for (let i = 0; i < 100; i++) {
        await a.wait(16);
        expect(m.get().offset).toBeLessThanOrEqual(end + 0.5);
      }
      expect(m.get().offset).toBeCloseTo(end, 0);
      expect(gap()).toBeCloseTo(lead, 0);
      expect(a.focused()).toBe("Chip 0");
      // The keys stop at the same end.
      await a.wait(1500);
      for (let i = 0; i < 11; i++) await a.key("ArrowRight");
      await a.wait(1000);
      expect(a.focused()).toBe("Chip 11");
      expect(m.get().offset).toBeCloseTo(end, 0);
      cleanup();
    });

    spec("scroll: scrolled to its end by a drag, its glide, a swipe or the wheel, a row leaves after its last item the gap it leaves before its first: its padding on both sides, in a clipping box too", async () => {
      const items = Array.from({ length: 30 }, (_, i) => ({ id: `g${i}`, title: `G ${i}` }));
      // Each row and where its view starts and ends on the stage.
      const rows: Record<string, { ui: (ref: (n: HostNode) => void) => Element; from: number; to: number }> = {
        // The page's gutter as the row's own padding, the row as wide as the stage.
        padded: {
          ui: (ref) => (
            <List ref={(n) => ref(n)} width={1920} height={200} padding={[0, 64]} gap={24} scroll="auto">
              {items.map((item) => (
                <Button label={item.title} width={200} height={200} />
              ))}
            </List>
          ),
          from: 0,
          to: 1920,
        },
        // A title page's rail: in its page, 64 in from the clipping box the page scrolls in.
        clipped: {
          ui: (ref) => (
            <Box width={1920} height={1080} clip>
              <List orientation="vertical" x={64} y={64} width={1792} scroll="auto">
                <ContentRail width={1856} items={items} cardWidth={200} ref={(n: HostNode) => ref(n)} />
              </List>
            </Box>
          ),
          from: 0,
          to: 1920,
        },
        // The same in a clipping box that does not start at the stage's edge.
        boxed: {
          ui: (ref) => (
            <Box x={100} width={1700} height={1080} clip>
              <List orientation="vertical" x={64} y={64} width={1572} scroll="auto">
                <ContentRail width={1636} items={items} cardWidth={200} ref={(n: HostNode) => ref(n)} />
              </List>
            </Box>
          ),
          from: 100,
          to: 1800,
        },
      };
      for (const [name, row] of Object.entries(rows)) {
        let list: HostNode | undefined;
        const a = await mount(() => <Box width={1920} height={1080}>{row.ui((n) => (list = n))}</Box>, ["scroll", "dragScroll", "touch", "overlay", "focusScope"]);
        await a.layout();
        const kids = a.host().childNodes!(list!);
        const first = kids[0]!;
        const last = kids[kids.length - 1]!;
        // The space before the first item, from where the row's view starts.
        const lead = a.host().bounds!(first).x - row.from;
        expect(lead, name).toBeGreaterThan(0);
        const y = a.host().bounds!(first).y + 50;
        const m = metricsOf(a, list!, "horizontal");
        const gap = () => row.to - (a.drawn(last).x + a.host().bounds!(last).width);
        // A fast drag toward the end, then its glide, again and again: the last item never comes further in than the gap.
        for (let i = 0; i < 6; i++) {
          await a.mouseDown(row.to - 100, y);
          await a.mouseDrag(row.to - 500, y);
          await a.mouseDrag(row.to - 1300, y);
          await a.mouseUp(row.to - 1300, y);
          for (let f = 0; f < 60; f++) {
            await a.wait(16);
            expect(gap(), name).toBeLessThanOrEqual(lead + 0.5);
          }
        }
        expect(gap(), name).toBeCloseTo(lead, 0);
        const end = m.get().offset;
        // A swipe and its glide stop at the same place.
        a.host().scroll!.scrollTo(list!, "horizontal", 0);
        await a.wait(1500);
        for (let i = 0; i < 6; i++) {
          await a.touchStart(row.to - 100, y);
          await a.touchMove(row.to - 500, y);
          await a.touchMove(row.to - 1300, y);
          await a.touchEnd(row.to - 1300, y);
          await a.wait(1000);
        }
        expect(m.get().offset, name).toBeCloseTo(end, 0);
        expect(gap(), name).toBeCloseTo(lead, 0);
        cleanup();
      }
    });

    spec("reveal: a click on a chip in full view, or a row in full view, scrolls nothing", async () => {
      const { refs, ui } = chips();
      const a = await mount(ui, ["scroll"]);
      await a.layout();
      await a.focus(refs.chips[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      // Chip 7 ends at 1832, inside the 64 the row keeps at its end: it shows in full.
      await a.mouseMove(1700, 40);
      await a.mouseDown(1700, 40);
      await a.mouseUp(1700, 40);
      expect(a.focused()).toBe("Chip 7");
      await a.wait(1000);
      expect(m.get().offset).toBe(0);
      await a.mouseDown(600, 40);
      await a.mouseUp(600, 40);
      expect(a.focused()).toBe("Chip 2");
      await a.wait(1000);
      expect(m.get().offset).toBe(0);
      cleanup();
    });

    spec("reveal: a click on a button in full view inside a group wider than the row scrolls nothing", async () => {
      // A transport bar: one row that scrolls, holding a group of four buttons and a long label (2400 wide).
      const refs = { list: undefined as HostNode | undefined, buttons: [] as HostNode[] };
      const onPress = vi.fn();
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} width={1920} height={100} gap={0} scroll="auto">
            <List gap={20} width={2400} height={100} scroll="none">
              {[0, 1, 2, 3].map((i) => (
                <Button ref={(n) => (refs.buttons[i] = n)} label={`Button ${i}`} width={100} height={100} onPress={onPress} />
              ))}
              <Box width={1920} height={100} />
            </List>
          </List>
        </Box>
      );
      const a = await mount(ui, ["scroll"]);
      await a.layout();
      const m = metricsOf(a, refs.list!, "horizontal");
      await a.mouseMove(300, 50);
      await a.mouseDown(300, 50);
      await a.mouseUp(300, 50);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(a.focused()).toBe("Button 2");
      await a.wait(1000);
      expect(m.get().offset).toBe(0);
      cleanup();
    });

    spec("drag-scroll: monotonic vertical and horizontal drags (including glide) never jump backwards", async () => {
      // Each event's own time (`timeStamp`), 16 ms apart, for releaseVelocity: made a while before the
      // page handles it (each drag step lets two frames pass), as a browser hands over queued events.
      let clock = 0;
      const made = () => (clock += 16);
      {
        // Vertical page drag + glide.
        {
          const { refs, ui } = page(vi.fn(), true);
          const a = await mount(ui, ["scroll", "dragScroll"]);
          await a.focus(refs.rows[0]!);
          const m = metricsOf(a, refs.list!, "vertical");
          m.history.length = 0;
          clock = performance.now();
          await a.mouseDown(600, 800, clock);
          for (let i = 1; i <= 15; i++) {
            await a.mouseDrag(600, 800 - i * 20, made());
          }
          await a.mouseUp(600, 500, made());
          await a.wait(400);
          expect(m.history.length).toBeGreaterThan(15);
          // Dragged 300 px and glided further without a single back-jump.
          expect(m.get().offset).toBeGreaterThan(350);
          for (let i = 1; i < m.history.length; i++) expect(m.history[i]).toBeGreaterThanOrEqual(m.history[i - 1]!);
          m.stop();
        }
        // Horizontal rail drag + glide.
        {
          const { refs, ui } = rails(true);
          const a = await mount(ui, ["scroll", "dragScroll"]);
          await a.focus(refs.cards[0]![0]!);
          const m = metricsOf(a, refs.lists[0]!, "horizontal");
          m.history.length = 0;
          clock = performance.now();
          await a.mouseDown(1200, 200, clock);
          for (let i = 1; i <= 15; i++) {
            await a.mouseDrag(1200 - i * 30, 200, made());
          }
          await a.mouseUp(750, 200, made());
          await a.wait(400);
          expect(m.history.length).toBeGreaterThan(15);
          // Dragged 450 px and glided further without a single back-jump.
          expect(m.get().offset).toBeGreaterThan(500);
          for (let i = 1; i < m.history.length; i++) expect(m.history[i]).toBeGreaterThanOrEqual(m.history[i - 1]!);
          m.stop();
        }
      }
      cleanup();
    });

    spec("drag-scroll: a glide slows down smoothly, its step falling every frame, and rests on a whole pixel", async () => {
      // Each event's own time (`timeStamp`), 16 ms apart, for releaseVelocity: made a while before the
      // page handles it (each drag step lets two frames pass), as a browser hands over queued events.
      let clock = 0;
      const made = () => (clock += 16);
      /** Each frame's offset the bar asks for (`onScroll`), with the frame it came in (`motion` gives the clock). */
      const follow = (a: FeatureApp) => {
        const offsets: number[] = [];
        let frame = 0;
        let asked = 0;
        const stop = a.host().frames!(() => frame++);
        stops.push(stop);
        return {
          offsets,
          stop,
          onScroll(offset: number) {
            // One offset a frame: a frame that asked twice (two tickers) or skipped one shows as a step.
            if (frame === asked && offsets.length > 0) offsets[offsets.length - 1] = offset;
            else offsets.push(offset);
            asked = frame;
          },
        };
      };
      /** Checks the per-frame steps of a glide: no frame stands still or jumps while it moves, none speeds up. */
      const smooth = (offsets: number[]) => {
        const steps = offsets.slice(1).map((at, i) => at - offsets[i]!);
        const first = steps.findIndex((s) => s !== 0);
        let last = steps.length - 1;
        while (last > first && steps[last] === 0) last--;
        const moving = steps.slice(first, last + 1);
        expect(moving.length).toBeGreaterThan(30);
        for (let i = 1; i < moving.length; i++) {
          const [before, step] = [moving[i - 1]!, moving[i]!];
          // Never still, never backwards, never faster than the frame before.
          expect(step, `frame ${i} of ${moving.length}`).toBeGreaterThan(0);
          expect(step, `frame ${i} of ${moving.length}`).toBeLessThanOrEqual(before + 1e-6);
          // A small part slower than the frame before (5% while fast, 0.05 px at the end), never a step.
          expect(before - step, `frame ${i} of ${moving.length}`).toBeLessThan(Math.max(0.1 * before, 0.1));
        }
        // It comes to rest: the last frame that moves moves a few hundredths of a pixel.
        expect(moving[moving.length - 1]!).toBeLessThan(0.1);
        // On a whole pixel, where a renderer that draws a still list on whole pixels snaps nothing.
        const end = offsets[offsets.length - 1]!;
        expect(Math.abs(end - Math.round(end))).toBeLessThan(1e-3);
      };
      {
        // Vertical page drag + glide.
        {
          let f!: ReturnType<typeof follow>;
          const { refs, ui } = page(vi.fn(), true, (offset) => f?.onScroll(offset));
          const a = await mount(ui, ["scroll", "dragScroll", "motion"]);
          const m = metricsOf(a, refs.list!, "vertical");
          await a.focus(refs.rows[0]!);
          clock = performance.now();
          await a.mouseDown(600, 800, clock);
          for (let i = 1; i <= 15; i++) {
            await a.mouseDrag(600, 800 - i * 20, made());
          }
          // The drag's last offset, then every frame of the glide.
          f = follow(a);
          f.onScroll(m.get().offset);
          await a.mouseUp(600, 500, made());
          await a.wait(2500);
          f.stop();
          expect(f.offsets[f.offsets.length - 1]).toBeGreaterThan(500);
          smooth(f.offsets);
          // The list got there.
          expect(m.get().offset).toBeCloseTo(f.offsets[f.offsets.length - 1]!, 0);
          m.stop();
        }
        // Horizontal rail drag + glide.
        {
          let f!: ReturnType<typeof follow>;
          const { refs, ui } = rails(true, (offset) => f?.onScroll(offset));
          const a = await mount(ui, ["scroll", "dragScroll", "motion"]);
          const m = metricsOf(a, refs.lists[0]!, "horizontal");
          await a.focus(refs.cards[0]![0]!);
          clock = performance.now();
          await a.mouseDown(1200, 200, clock);
          for (let i = 1; i <= 15; i++) {
            await a.mouseDrag(1200 - i * 30, 200, made());
          }
          f = follow(a);
          f.onScroll(m.get().offset);
          await a.mouseUp(750, 200, made());
          await a.wait(2500);
          f.stop();
          expect(f.offsets[f.offsets.length - 1]).toBeGreaterThan(700);
          smooth(f.offsets);
          expect(m.get().offset).toBeCloseTo(f.offsets[f.offsets.length - 1]!, 0);
          m.stop();
        }
      }
      cleanup();
    });

    spec("drag-scroll: a finger's touches that come off the frames' beat move the list by an even step each frame", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.focus(refs.cards[0]![0]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      // The page's clock is the frames' (the probe's); a touch that comes `late` ms after a frame reads that much later.
      const probeNow = vi.isMockFunction(performance.now) ? vi.mocked(performance.now).getMockImplementation()! : performance.now.bind(performance);
      let late = 0;
      const spy = vi.spyOn(performance, "now").mockImplementation(() => probeNow() + late);
      try {
        // A finger at 1.2 px/ms whose touches come about 16.7 ms apart, a few ms early or late, on no
        // frame's beat: some frames get two of them, some none.
        const at = (j: number) => 10 + j * 16.7 + [0, 6, -5, 4, -6, 3][j % 6]!;
        const t0 = probeNow();
        await a.touchStart(1200, 200);
        let j = 0;
        const counts: number[] = [];
        const offsets: number[] = [];
        for (let f = 0; f < 24; f++) {
          const frame = probeNow() - t0;
          let n = 0;
          for (; at(j) < frame + 16; j++, n++) {
            late = at(j) - frame;
            await a.touchMove(1200 - 1.2 * at(j), 200, 0);
          }
          late = 0;
          counts.push(n);
          await a.wait(16);
          offsets.push(m.get().offset);
        }
        // The touches came unevenly: a frame with none, and one with two.
        expect(counts.slice(2)).toContain(0);
        expect(counts.slice(2)).toContain(2);
        // The list moved by about the finger's 19.2 px every frame, none still and none twice as far.
        const steps = offsets.slice(5).map((o, i) => o - offsets[i + 4]!);
        for (const step of steps) {
          expect(step).toBeGreaterThan(19.2 * 0.6);
          expect(step).toBeLessThan(19.2 * 1.4);
        }
        await a.touchEnd(1200 - 1.2 * at(j - 1), 200);
      } finally {
        spy.mockImplementation(probeNow);
      }
      m.stop();
      cleanup();
    });

    spec("drag-scroll: a mouse's moves that come off the frames' beat move the list by an even step each frame, never still between two that moved", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "dragScroll"]);
      await a.focus(refs.cards[0]![0]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      // A mouse at 1.2 px/ms whose moves are made 11 ms apart (their `timeStamp`: a 90 Hz mouse a browser
      // hands over as they come, on no frame's beat): one frame gets two of them, the next one.
      const t0 = performance.now();
      const made = (j: number) => t0 + 10 + j * 11;
      await a.mouseDown(1200, 200, t0);
      let j = 0;
      const counts: number[] = [];
      const offsets: number[] = [];
      for (let f = 0; f < 24; f++) {
        const now = performance.now();
        let n = 0;
        for (; made(j) <= now; j++, n++) await a.mouseDrag(1200 - 1.2 * (made(j) - t0), 200, made(j), 0);
        counts.push(n);
        await a.wait(16);
        offsets.push(m.get().offset);
      }
      expect(counts.slice(2)).toContain(1);
      expect(counts.slice(2)).toContain(2);
      // The list moved by about the mouse's 19.2 px every frame: none still, none twice as far.
      const steps = offsets.slice(5).map((o, i) => o - offsets[i + 4]!);
      for (const step of steps) {
        expect(step).toBeGreaterThan(19.2 * 0.7);
        expect(step).toBeLessThan(19.2 * 1.3);
      }
      await a.mouseUp(1200 - 1.2 * (made(j - 1) - t0), 200, made(j - 1));
      m.stop();
      cleanup();
    });

    spec("drag-scroll: touches that each reach the page more than a frame after they were made still move the list by an even step each frame", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.focus(refs.cards[0]![0]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      // A finger at 0.6 px/ms whose touches are made every 33 ms (their `timeStamp`) and each reach the page
      // 40 ms after it was made, as a browser that hands them over before a frame does when it is behind:
      // one frame gets a touch, the next none.
      const t0 = performance.now();
      const made = (j: number) => t0 + 10 + j * 33;
      await a.touchStart(1200, 200, 1, t0);
      let j = 0;
      const counts: number[] = [];
      const offsets: number[] = [];
      for (let f = 0; f < 30; f++) {
        const now = performance.now();
        let n = 0;
        for (; made(j) + 40 <= now; j++, n++) await a.touchMove(1200 - 0.6 * (made(j) - t0), 200, 0, 1, made(j));
        counts.push(n);
        await a.wait(16);
        offsets.push(m.get().offset);
      }
      expect(counts.slice(4)).toContain(0);
      expect(counts.slice(4)).toContain(1);
      // Once the touches move it, the list moves by about the finger's 9.6 px every frame, none still.
      const steps = offsets.slice(12).map((o, i) => o - offsets[i + 11]!);
      for (const step of steps) {
        expect(step).toBeGreaterThan(9.6 * 0.6);
        expect(step).toBeLessThan(9.6 * 1.4);
      }
      await a.touchEnd(1200 - 0.6 * (made(j - 1) - t0), 200, 1, made(j - 1));
      m.stop();
      cleanup();
    });

    spec("drag-scroll: a finger's touches that reach the page late, together after a long frame, keep their own times: the list moves by an even step each frame", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.focus(refs.cards[0]![0]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      // A finger at 1.2 px/ms whose touches are made every 16.7 ms (their `timeStamp`); every fourth
      // frame's work runs long (a picture's upload on a phone), so the touches made meanwhile reach the
      // page together after it, two in one frame, each with the time it was made.
      const t0 = performance.now();
      const made = (j: number) => t0 + 10 + j * 16.7;
      await a.touchStart(1200, 200, 1, t0);
      let j = 0;
      const counts: number[] = [];
      const offsets: number[] = [];
      for (let f = 0; f < 24; f++) {
        const now = performance.now();
        let n = 0;
        if (f % 4 !== 3) for (; made(j) <= now; j++, n++) await a.touchMove(1200 - 1.2 * (made(j) - t0), 200, 0, 1, made(j));
        counts.push(n);
        await a.wait(16);
        offsets.push(m.get().offset);
      }
      // Frames that got none, and frames that got two at once.
      expect(counts.slice(2)).toContain(0);
      expect(counts.slice(2)).toContain(2);
      // Once it has seen a long frame or two, it reads the finger far enough back: the list moves by
      // about the finger's 19.2 px every frame, none still and none twice as far.
      const steps = offsets.slice(14).map((o, i) => o - offsets[i + 13]!);
      for (const step of steps) {
        expect(step).toBeGreaterThan(19.2 * 0.7);
        expect(step).toBeLessThan(19.2 * 1.3);
      }
      await a.touchEnd(1200 - 1.2 * (made(j - 1) - t0), 200, 1, made(j - 1));
      m.stop();
      cleanup();
    });

    /**
     * A 1080-tall page of five 400-tall rows (2000: 920 to scroll) with no bar, and in it a rail of eight
     * cards (400 wide, 500 apart: 3900 long, 1980 to scroll on a 1920 stage), for the overscroll specs.
     */
    const bouncePage = (own?: boolean) => {
      const refs = { page: undefined as HostNode | undefined, rail: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.page = n)} orientation="vertical" gap={0} width={1920} height={2000} scroll="edge" overscroll={own}>
            {[0, 1, 2, 3, 4].map((i) =>
              i === 1 ? (
                <Box y={400} width={1920} height={400}>
                  <List ref={(n) => (refs.rail = n)} gap={100} width={3900} height={400} scroll="auto">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                      <Button label={`Card ${c}`} x={c * 500} width={400} height={400} />
                    ))}
                  </List>
                </Box>
              ) : (
                <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} y={i * 400} width={1920} height={400} />
              ),
            )}
          </List>
        </Box>
      );
      return { refs, ui };
    };
    /** Every offset after the largest is closer to `end` than the one before: a spring back with no swing and no jump. */
    const springsBack = (offsets: number[], end: number) => {
      const out = offsets.reduce((best, o, i) => (Math.abs(o - end) > Math.abs(offsets[best]! - end) ? i : best), 0);
      const back = offsets.slice(out);
      for (let i = 1; i < back.length; i++) {
        expect(Math.abs(back[i]! - end), `frame ${i}`).toBeLessThanOrEqual(Math.abs(back[i - 1]! - end) + 1e-6);
        // Never past the end on the way back.
        expect(Math.sign(back[i]! - end) * Math.sign(back[0]! - end)).toBeGreaterThanOrEqual(0);
      }
      expect(back[back.length - 1]).toBeCloseTo(end, 3);
      return Math.abs(offsets[out]! - end);
    };

    spec("overscroll: a finger pulls a page past its end as a rubber band, showing empty room, and on release it springs back to the end, every frame closer, with no jump", async () => {
      const { refs, ui } = bouncePage();
      const a = await mount(ui, ["scroll", "dragScroll", "touch", "overscroll", "motion"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.page!);
      await a.touchStart(960, 1000);
      // 920 to the end, then 400 further: the content goes on past the end by less than the finger.
      const pulls: number[] = [];
      for (let i = 1; i <= 33; i++) {
        await a.touchMove(960, 1000 - i * 40, 32);
        if (i * 40 > 960) pulls.push(m.get().offset - 920);
      }
      await a.wait(64);
      const over = m.get().offset - 920;
      expect(over).toBeGreaterThan(60);
      expect(over).toBeLessThan(400);
      // The OVERSCROLL_LIMIT share of the view at most.
      expect(over).toBeLessThan(1080 * 0.25);
      // The further it pulls, the less each step moves it.
      for (let i = 2; i < pulls.length; i++) expect(pulls[i]! - pulls[i - 1]!).toBeLessThanOrEqual(pulls[i - 1]! - pulls[Math.max(0, i - 2)]! + 1);
      m.history.length = 0;
      await a.touchEnd(960, 1000 - 33 * 40);
      await a.wait(900);
      expect(m.get().offset).toBeCloseTo(920, 3);
      springsBack([920 + over, ...m.history], 920);
      expect(a.focused()).toBe("Row 0");
      cleanup();
    });

    spec("overscroll: two fingers at once (one holds or drags while the other swipes, lifted in either order): the second ends the first's drag, which lets go there, one drives at a time and none presses; the list never jumps and settles within its ends", async () => {
      type Step = ["down" | "up", number, number, number] | ["move", number, number, number];
      // Finger 1 at the bottom, finger 2 beside it; the page has 920 to scroll.
      const swipeUp = (finger: number, x: number, from: number, steps: number): Step[] =>
        Array.from({ length: steps }, (_, i) => ["move", finger, x, from - (i + 1) * 60] as Step);
      const cases: Record<string, Step[]> = {
        "1 pulls past the end, 2 swipes, 1 lifts, 2 lifts": [["down", 1, 960, 1000], ...swipeUp(1, 960, 1000, 18), ["down", 2, 400, 1000], ...swipeUp(2, 400, 1000, 12), ["up", 1, 960, -80], ...swipeUp(2, 400, 280, 3), ["up", 2, 400, 100]],
        "1 pulls past the end, 2 swipes, 2 lifts, 1 lifts": [["down", 1, 960, 1000], ...swipeUp(1, 960, 1000, 18), ["down", 2, 400, 1000], ...swipeUp(2, 400, 1000, 12), ["up", 2, 400, 280], ...swipeUp(1, 960, -80, 2), ["up", 1, 960, -200]],
        "1 holds, 2 swipes past the end, 1 lifts, 2 lifts": [["down", 1, 960, 900], ["down", 2, 400, 1000], ...swipeUp(2, 400, 1000, 16), ["up", 1, 960, 900], ...swipeUp(2, 400, 40, 4), ["up", 2, 400, -200]],
        "1 holds, 2 swipes past the end, 2 lifts, 1 lifts": [["down", 1, 960, 900], ["down", 2, 400, 1000], ...swipeUp(2, 400, 1000, 16), ["up", 2, 400, 40], ["up", 1, 960, 900]],
        "both swipe up together, 1 lifts first": [["down", 1, 960, 1000], ["down", 2, 400, 1000], ...swipeUp(1, 960, 1000, 10).flatMap((s, i) => [s, swipeUp(2, 400, 1000, 10)[i]!]), ["up", 1, 960, 400], ...swipeUp(2, 400, 400, 6), ["up", 2, 400, 40]],
      };
      for (const [name, steps] of Object.entries(cases)) {
        const { refs, ui } = bouncePage();
        const a = await mount(ui, ["scrollPastEnd", "scroll", "dragScroll", "touch", "overscroll", "motion"]);
        await a.focus(refs.rows[0]!);
        const m = metricsOf(a, refs.page!);
        for (const [kind, finger, x, y] of steps) {
          if (kind === "down") await a.touchStart(x, y, finger);
          else if (kind === "move") await a.touchMove(x, y, 32, finger);
          else await a.touchEnd(x, y, finger);
        }
        await a.wait(1500);
        const offset = m.get().offset;
        expect(offset, `${name}: rests within its ends`).toBeGreaterThanOrEqual(-0.5);
        expect(offset, `${name}: rests within its ends`).toBeLessThanOrEqual(920.5);
        // Never further past an end than a rubber band goes, and never a jump.
        for (const o of m.history) expect(o, `${name}: past the end`).toBeLessThan(920 + 1080 * 0.25);
        for (let i = 1; i < m.history.length; i++) expect(Math.abs(m.history[i]! - m.history[i - 1]!), `${name}: a jump at ${i}`).toBeLessThan(200);
        expect(a.focused(), name).toBe("Row 0");
        cleanup();
      }
    });

    spec("drag-scroll: two fingers on a rail (one drags or holds while the other swipes, lifted in either order) never move it from one finger to the other: no jump, and it rests within its ends", async () => {
      type Step = ["down" | "up" | "move", number, number, number];
      const swipeLeft = (finger: number, from: number, y: number, steps: number): Step[] =>
        Array.from({ length: steps }, (_, i) => ["move", finger, from - (i + 1) * 80, y] as Step);
      const cases: Record<string, Step[]> = {
        "1 drags, 2 swipes, 1 lifts, 2 lifts": [["down", 1, 1800, 600], ...swipeLeft(1, 1800, 600, 8), ["down", 2, 1700, 700], ...swipeLeft(2, 1700, 700, 15), ["up", 1, 1160, 600], ...swipeLeft(2, 500, 700, 4), ["up", 2, 180, 700]],
        "1 holds, 2 swipes, 2 lifts, 1 lifts": [["down", 1, 1000, 600], ["down", 2, 1800, 700], ...swipeLeft(2, 1800, 700, 20), ["up", 2, 200, 700], ["up", 1, 1000, 600]],
      };
      for (const [name, steps] of Object.entries(cases)) {
        const { refs, ui } = bouncePage();
        const a = await mount(ui, ["scroll", "dragScroll", "touch", "overscroll", "motion"]);
        await a.focus(refs.rows[0]!);
        const rail = metricsOf(a, refs.rail!, "horizontal");
        const page = metricsOf(a, refs.page!);
        for (const [kind, finger, x, y] of steps) {
          if (kind === "down") await a.touchStart(x, y, finger);
          else if (kind === "move") await a.touchMove(x, y, 32, finger);
          else await a.touchEnd(x, y, finger);
        }
        await a.wait(2500);
        const offset = rail.get().offset;
        expect(offset, `${name}: rests within its ends`).toBeGreaterThanOrEqual(-0.5);
        expect(offset, `${name}: rests within its ends`).toBeLessThanOrEqual(1980.5);
        for (let i = 1; i < rail.history.length; i++) expect(Math.abs(rail.history[i]! - rail.history[i - 1]!), `${name}: a jump at ${i}`).toBeLessThan(300);
        expect(page.get().offset, name).toBeCloseTo(0, 3);
        cleanup();
      }
    });

    spec("touch: a finger whose lift the adapter never heard (an app's own pinch kept it) holds no later touch: one finger then drags a control's own handlers, a list, and a tap presses", async () => {
      for (const lost of [1, 2]) {
        const seen = { down: 0, moves: 0, up: 0 };
        let pressed = 0;
        let rail: HostNode | undefined;
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              <Focusable
                label="Pad"
                x={0}
                y={0}
                width={1920}
                height={400}
                onPointerDown={() => {
                  seen.down++;
                  return true;
                }}
                onPointerMove={() => {
                  seen.moves++;
                  return true;
                }}
                onPointerUp={(e) => {
                  // The press of the finger lost ends as a cancel when the next one comes down.
                  if (!e.canceled) seen.up++;
                  return true;
                }}
              />
              <Button label="Go" x={0} y={420} width={300} height={160} onPress={() => pressed++} />
              <Box y={600} width={1920} height={400}>
                <List ref={(n) => (rail = n)} gap={100} width={3900} height={400} scroll="auto">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                    <Button label={`Card ${c}`} x={c * 500} width={400} height={400} />
                  ))}
                </List>
              </Box>
            </Box>
          ),
          ["scroll", "dragScroll", "touch", "overscroll", "motion"],
        );
        await a.layout();
        // Two fingers on the pad (a pinch); the app keeps one finger's lift to itself, the other lifts as usual.
        await a.touchStart(800, 200, 1);
        await a.touchStart(1100, 200, 2);
        await a.touchMove(700, 200, 32, 1);
        await a.touchMove(1200, 200, 32, 2);
        await a.touchLost(lost);
        await a.touchEnd(lost === 1 ? 1200 : 700, 200, 3 - lost);
        const before = { ...seen };
        // One finger on the pad reaches its own handlers.
        await a.touchStart(900, 200, 3);
        for (let i = 1; i <= 6; i++) await a.touchMove(900 + i * 30, 200 - i * 10, 16, 3);
        await a.touchEnd(1080, 140, 3);
        expect(seen.down - before.down, `lost ${lost}: the press`).toBe(1);
        expect(seen.moves - before.moves, `lost ${lost}: the moves`).toBeGreaterThanOrEqual(6);
        expect(seen.up - before.up, `lost ${lost}: the lift`).toBe(1);
        // A tap presses.
        await a.touchStart(150, 500, 4);
        await a.touchEnd(150, 500, 4);
        expect(pressed, `lost ${lost}: the tap`).toBe(1);
        // One finger drags the rail.
        const m = metricsOf(a, rail!, "horizontal");
        await a.touchStart(1600, 800, 5);
        for (let i = 1; i <= 8; i++) await a.touchMove(1600 - i * 80, 800, 16, 5);
        await a.touchEnd(960, 800, 5);
        expect(m.get().offset, `lost ${lost}: the rail`).toBeGreaterThan(300);
        cleanup();
      }
    });

    /** A swipe: from (x, y) along `by`'s steps (each from the start, in stage pixels), then the finger lifts. */
    const swipe = async (a: FeatureApp, x: number, y: number, by: [number, number][], finger = 1) => {
      await a.touchStart(x, y, finger);
      for (const [dx, dy] of by) await a.touchMove(x + dx, y + dy, 16, finger);
      const [dx, dy] = by[by.length - 1]!;
      await a.wait(200);
      await a.touchEnd(x + dx, y + dy, finger);
    };
    /** A thumb's arc: its first steps go to (`dx`, `dy`), then 300 up. */
    const arc = (dx: number, dy: number): [number, number][] => [[dx / 2, dy / 2], [dx, dy], ...[60, 120, 180, 240, 300].map((up): [number, number] => [dx, dy - up])];

    spec("drag-scroll: a finger's flick that comes as one move, or only with its lift, glides on as one of many moves does; one that rested first, too; a finger that rests before it lifts, or a tap, glides nowhere", async () => {
      /** Flicks up 48 px in 48 ms in `moves` moves after `rest` ms still; returns how far the page went. */
      const flick = async (extensions: FeatureName[], moves: number, rest = 0, end: "lift" | "cancel" = "lift") => {
        const { refs, ui } = bouncePage();
        const a = await mount(ui, extensions);
        await a.focus(refs.rows[0]!);
        const m = metricsOf(a, refs.page!);
        await a.touchStart(960, 900);
        await a.wait(rest);
        for (let i = 1; i <= moves; i++) await a.touchMove(960, 900 - (48 * i) / moves, 48 / moves);
        if (moves === 0) await a.wait(48);
        if (end === "lift") await a.touchEnd(960, 852);
        else await a.touchCancel(0, 0);
        await a.wait(3000);
        const { offset } = m.get();
        expect(a.focused()).toBe("Row 0");
        for (let i = 1; i < m.history.length; i++) expect(m.history[i]!).toBeGreaterThanOrEqual(m.history[i - 1]! - 1e-6);
        cleanup();
        return offset;
      };
      for (const extensions of [["scroll", "dragScroll", "touch", "motion"], ["scroll", "dragScroll", "touch", "overscroll", "motion"]] as FeatureName[][]) {
        const many = await flick(extensions, 3);
        expect(many).toBeGreaterThan(400);
        expect(many).toBeLessThan(900);
        for (const [name, went] of [
          ["one move", await flick(extensions, 1)],
          ["two moves", await flick(extensions, 2)],
          ["with its lift", await flick(extensions, 0)],
          ["one move after a rest", await flick(extensions, 1, 500)],
          // The browser took the finger mid-swipe: the page keeps its speed, whatever place the event says.
          ["cancelled", await flick(extensions, 1, 0, "cancel")],
        ] as const)
          expect(went, `${extensions.length} ${name}`).toBeGreaterThan(many * 0.6);
      }
      // Rested before it lifted: the page stays where the finger left it. A tap moves nothing.
      const { refs, ui } = bouncePage();
      const a = await mount(ui, ["scroll", "dragScroll", "touch", "motion"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.page!);
      await a.touchStart(960, 900);
      await a.touchMove(960, 780, 150);
      await a.touchEnd(960, 780);
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(120, 0);
      await a.touchStart(960, 900);
      await a.touchEnd(960, 897);
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(120, 0);
      cleanup();
    });

    spec("drag-scroll: a window that turns shorter while a finger drags, or while the page glides on (a phone's bars coming back), never stops it nor moves it back", async () => {
      const { refs, ui } = bouncePage();
      const a = await mount(ui, ["scrollPastEnd", "scroll", "scrollMargin", "dragScroll", "touch", "overscroll", "motion", "liveViewport"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.page!);
      m.history.length = 0;
      await a.touchStart(960, 900);
      for (let i = 1; i <= 4; i++) {
        await a.touchMove(960, 900 - i * 12, 16);
        if (i === 2) a.host().setViewport!(1920, 1000);
      }
      await a.touchEnd(960, 852, 1, undefined, 64);
      const lifted = m.get().offset;
      a.host().setViewport!(1920, 1060);
      await a.wait(3000);
      expect(lifted).toBeGreaterThan(48);
      expect(m.get().offset).toBeGreaterThan(lifted + 200);
      a.host().setViewport!(1920, 1080);
      for (let i = 1; i < m.history.length; i++) expect(m.history[i]!).toBeGreaterThanOrEqual(m.history[i - 1]! - 1e-6);
      cleanup();
    });

    spec("drag-scroll: a finger's swipe up that starts in an arc scrolls the page, from a card and from a row's title (nothing scrolls sideways there); one clearly sideways scrolls the rail alone, whatever it does next", async () => {
      const run = async (y: number, by: [number, number][]) => {
        const { refs, ui } = bouncePage();
        const a = await mount(ui, ["scroll", "dragScroll", "touch", "overscroll", "motion"]);
        const page = metricsOf(a, refs.page!);
        const rail = metricsOf(a, refs.rail!, "horizontal");
        await swipe(a, 960, y, by);
        const out = { page: page.get().offset, rail: rail.get().offset, pages: page.history.slice(), rails: rail.history.slice() };
        cleanup();
        return out;
      };
      // The first pixels at 45 to 55 degrees from straight up, on a card of the rail.
      for (const [dx, dy] of [[-9, -9], [-8.6, -7], [-10, -7.1], [9, -7]] as const) {
        const r = await run(600, arc(dx, dy));
        expect(r.page, `card ${dx},${dy}`).toBeGreaterThan(290);
        expect(r.rails.every((o) => Math.abs(o) < 1e-6), `card ${dx},${dy}: the rail`).toBe(true);
      }
      // Where no list scrolls sideways even a level start is no reason to drop the swipe.
      for (const [dx, dy] of [[-8.6, -7], [-14, -2], [-30, 0]] as const) {
        const r = await run(200, arc(dx, dy));
        expect(r.page, `title ${dx},${dy}`).toBeGreaterThan(280);
      }
      // One sideways: the rail's for good, though the finger then goes up. A page never moves with a rail.
      const side = await run(600, [[-10, -2], [-60, -10], [-120, -20], [-200, -60], [-220, -200]]);
      expect(side.rail).toBeGreaterThan(190);
      expect(side.pages.every((o) => Math.abs(o) < 1e-6)).toBe(true);
      // One up: the page's for good, though the finger then goes sideways.
      const up = await run(600, [[0, -20], [0, -100], [-100, -120], [-300, -130]]);
      expect(up.page).toBeGreaterThan(110);
      expect(up.rails.every((o) => Math.abs(o) < 1e-6)).toBe(true);
    });

    spec("drag-scroll: a swipe that begins on a list the page's end cuts, inside the page's own list, scrolls the page: the inner list is whole in its own box and stays in its place", async () => {
      for (const mode of ["none", "auto", "edge"] as const) {
        const refs: { page?: HostNode; inner?: HostNode } = {};
        const a = await mount(
          () => (
            <Box width={1920} height={1080}><List ref={(n) => void (refs.page = n)} orientation="vertical" width={1920} height={2100} gap={0} scroll="edge">
              <Focusable width={400} height={800} label="top" />
              <List ref={(n) => void (refs.inner = n)} orientation="vertical" y={800} width={800} height={1000} gap={0} scroll={mode}>
                {[0, 1, 2, 3, 4].map((i) => <Focusable y={i * 200} width={400} height={200} label={`row ${i}`} />)}
              </List>
              <Focusable y={1800} width={400} height={300} label="end" />
            </List></Box>
          ),
          ["scroll", "dragScroll", "touch", "overscroll", "motion"],
        );
        const page = metricsOf(a, refs.page!);
        const inner = metricsOf(a, refs.inner!);
        await swipe(a, 100, 1000, [[0, -40], [0, -150], [0, -300]]);
        expect(page.get().offset, `${mode}: the page`).toBeGreaterThan(280);
        expect(inner.history.every((o) => Math.abs(o) < 1e-6), `${mode}: the inner list`).toBe(true);
        cleanup();
      }
    });

    spec("drag-scroll: a finger's slop is counted in CSS pixels, on a phone's stage too", async () => {
      const { refs, ui } = bouncePage();
      const a = await mount(ui, ["scroll", "dragScroll", "touch", "overscroll", "motion"]);
      a.cssScale(0.4);
      const m = metricsOf(a, refs.page!);
      // 24 stage pixels are 9.6 CSS pixels: a tap that jitters still.
      await swipe(a, 960, 600, [[0, -12], [0, -24]]);
      expect(m.get().offset).toBe(0);
      await swipe(a, 960, 600, [[0, -12], [0, -24], [0, -40]]);
      expect(m.get().offset).toBeGreaterThan(30);
      cleanup();
    });

    spec("touch: a second finger holds no scroll back: one that lands while the first is down, or beside one that rests, scrolls on; one that rests gives way to one that moves, and none presses", async () => {
      const page = async (extensions: FeatureName[] = ["scroll", "dragScroll", "touch", "overscroll", "motion"]) => {
        const { refs, ui } = bouncePage();
        const a = await mount(ui, extensions);
        await a.focus(refs.rows[0]!);
        return { a, m: metricsOf(a, refs.page!) };
      };
      // Thumbs that take turns: the second lands before the first lifts.
      {
        const { a, m } = await page();
        await a.touchStart(600, 900, 1);
        for (let i = 1; i <= 5; i++) await a.touchMove(600, 900 - i * 40, 16, 1);
        await a.touchStart(1300, 900, 2);
        await a.touchMove(1300, 880, 16, 2);
        const before = m.get().offset;
        await a.touchEnd(600, 700, 1, undefined, 16);
        for (let i = 2; i <= 15; i++) await a.touchMove(1300, 900 - i * 20, 16, 2);
        await a.wait(200);
        expect(m.get().offset - before, "the second thumb").toBeGreaterThan(260);
        await a.touchEnd(1300, 600, 2);
        for (let i = 1; i < m.history.length; i++) expect(Math.abs(m.history[i]! - m.history[i - 1]!), `a jump at ${i}`).toBeLessThan(90);
        expect(a.focused()).toBe("Row 0");
        cleanup();
      }
      // A finger rests on the edge while the other swipes, then swipes again.
      {
        const { a, m } = await page();
        await a.touchStart(1900, 1000, 1);
        for (let n = 1; n <= 2; n++) {
          const before = m.get().offset;
          await a.touchStart(600, 900, 2);
          for (let i = 1; i <= 10; i++) await a.touchMove(600, 900 - i * 30, 16, 2);
          await a.wait(200);
          await a.touchEnd(600, 600, 2);
          expect(m.get().offset - before, `swipe ${n} beside a resting finger`).toBeGreaterThan(280);
        }
        await a.touchEnd(1900, 1000, 1);
        expect(a.focused()).toBe("Row 0");
        cleanup();
      }
      // A palm lands during a swipe and rests: the swipe goes on.
      {
        const { a, m } = await page();
        await a.touchStart(600, 1000, 1);
        for (let i = 1; i <= 4; i++) await a.touchMove(600, 1000 - i * 40, 16, 1);
        await a.touchStart(1900, 1000, 2);
        const before = m.get().offset;
        for (let i = 5; i <= 14; i++) await a.touchMove(600, 1000 - i * 40, 16, 1);
        await a.wait(200);
        expect(m.get().offset - before, "the swipe under a palm").toBeGreaterThan(350);
        await a.touchEnd(600, 440, 1);
        await a.touchEnd(1900, 1000, 2);
        expect(a.focused()).toBe("Row 0");
        cleanup();
      }
    });

    /** A long page (rows of 400) that begins with a surface `top` tall which takes every press and keeps none of its moves (a hero's swipe surface), a rail under it, and a scroll bar. */
    const surfacePage = (top = 800) => {
      const refs = { page: undefined as HostNode | undefined, rail: undefined as HostNode | undefined, presses: [] as string[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.page = n)} orientation="vertical" gap={0} width={1920} height={12000} scroll="edge">
            <Focusable label="Surface" width={1920} height={top} onPointerDown={() => true} onPointerMove={() => false} onPointerUp={() => {}} />
            <Box y={top} width={1920} height={400}>
              <List ref={(n) => (refs.rail = n)} gap={100} width={5900} height={400} scroll="auto">
                {Array.from({ length: 12 }, (_, c) => (
                  <Button label={`Card ${c}`} x={c * 500} width={400} height={400} onPress={() => refs.presses.push(`Card ${c}`)} />
                ))}
              </List>
            </Box>
            {Array.from({ length: 27 }, (_, i) => (
              <Button label={`Row ${i}`} y={top + 400 + i * 400} width={1920} height={400} onPress={() => refs.presses.push(`Row ${i}`)} />
            ))}
          </List>
          <ScrollBar target={() => refs.page} x={1904} y={0} height={1080} show="always" drag />
        </Box>
      );
      return { refs, ui };
    };
    const phoneExtensions: FeatureName[] = ["scroll", "dragScroll", "touch", "overscroll", "motion"];

    spec("drag-scroll: every press stops a glide, one a control takes (a hero's surface) too, and no glide outlives the next: fingers that take turns between the surface and the rows leave the page still under the next press", async () => {
      const { refs, ui } = surfacePage();
      const a = await mount(ui, phoneExtensions);
      const m = metricsOf(a, refs.page!);
      const flick = async (x: number, y: number, by: number, finger = 1) => {
        await a.touchStart(x, y, finger);
        for (let i = 1; i <= 4; i++) await a.touchMove(x, y + (by * i) / 4, 16, finger);
        await a.touchEnd(x, y + by, finger);
      };
      /** A finger on (x, y) that holds still, then goes 200 up: the page holds still, then goes 200. */
      const holds = async (what: string, x: number, y: number) => {
        await a.touchStart(x, y, 1);
        await a.wait(32);
        const from = m.get().offset;
        await a.wait(300);
        expect(m.get().offset, `${what}: held`).toBeCloseTo(from, 3);
        for (let i = 1; i <= 10; i++) await a.touchMove(x, y - i * 20, 16, 1);
        await a.wait(200);
        expect(m.get().offset - from, `${what}: dragged`).toBeCloseTo(200, 0);
        await a.touchEnd(x, y - 200, 1);
      };
      // The page glides, and the finger lands on the surface.
      await flick(960, 900, -80);
      await a.wait(32);
      expect(m.get().offset).toBeLessThan(600);
      await holds("the surface", 960, 200);
      // One finger drags, the other lands on the surface before it lifts and flicks: two glides, one after the other.
      a.host().scroll!.scrollTo(refs.page!, "vertical", 0, false);
      await a.wait(100);
      await a.touchStart(400, 1000, 1);
      for (let i = 1; i <= 5; i++) await a.touchMove(400, 1000 - i * 40, 16, 1);
      await a.touchStart(1300, 300, 2);
      await a.touchEnd(400, 800, 1);
      for (let i = 1; i <= 4; i++) await a.touchMove(1300, 300 - i * 20, 16, 2);
      await a.touchEnd(1300, 220, 2);
      await a.wait(32);
      await holds("after fingers that took turns", 960, 1000);
      cleanup();
    });

    spec("drag-scroll: a finger's swipe that starts on a scroll bar scrolls the list as one beside it does (a thumb along the edge)", async () => {
      const { refs, ui } = surfacePage();
      const a = await mount(ui, phoneExtensions);
      const m = metricsOf(a, refs.page!);
      for (const x of [1900, 1910, 1918]) {
        const from = m.get().offset;
        await swipe(a, x, 900, [[0, -40], [0, -120], [0, -200]]);
        expect(m.get().offset - from, `from ${x}`).toBeCloseTo(200, 0);
      }
      cleanup();
    });

    spec("drag-scroll: a tap on a row while a rail elsewhere glides on presses it and stops the rail; one on the gliding rail only stops it", async () => {
      for (const [y, pressed] of [[1040, ["Row 0"]], [600, []]] as const) {
        const { refs, ui } = surfacePage(400);
        const a = await mount(ui, phoneExtensions);
        await a.layout();
        const rail = metricsOf(a, refs.rail!, "horizontal");
        await a.touchStart(1200, 600);
        for (let i = 1; i <= 4; i++) await a.touchMove(1200 - i * 40, 600, 16);
        await a.touchEnd(1040, 600);
        await a.wait(32);
        await a.touchStart(500, y);
        await a.wait(32);
        const at = rail.get().offset;
        expect(at).toBeGreaterThan(160);
        await a.touchEnd(500, y);
        await a.wait(500);
        expect(rail.get().offset).toBeCloseTo(at, 3);
        expect(refs.presses).toEqual(pressed);
        cleanup();
      }
    });

    spec("reveal: a page put back where it was stays there as rows come above the focus, and a finger that rests on the screen keeps it still too", async () => {
      for (const by of ["Back", "a finger"]) {
        const [more, setMore] = createSignal(0);
        let page: HostNode | undefined;
        let row: HostNode | undefined;
        const ui = () => (
          <Box width={1920} height={1080}>
            <List ref={(n) => (page = n)} orientation="vertical" gap={0} width={1920} height={5200 + more()} scroll="auto">
              <Box width={1920} height={400 + more()} />
              {Array.from({ length: 12 }, (_, i) => (
                <Button ref={(n: HostNode) => i === 2 && (row = n)} label={`Row ${i}`} width={1920} height={400} />
              ))}
            </List>
          </Box>
        );
        const a = await mount(ui, phoneExtensions);
        await a.layout();
        a.host().focus(row!, { instant: true });
        await a.layout();
        if (by === "Back") a.host().restoreList!(page!, { offset: 500, selected: 3 });
        await a.wait(100);
        if (by !== "Back") await a.touchStart(960, 700);
        const at = a.host().listState!(page!)!.offset;
        if (by === "Back") expect(at).toBe(500);
        setMore(900);
        await a.layout();
        await a.wait(100);
        expect(a.host().listState!(page!)!.offset, by).toBeCloseTo(at, 3);
        cleanup();
      }
    });

    spec("overscroll: swipes that follow one another at a list's end, each pressed while the last springs back (a finger of each hand), never move its end: it settles there, with scrollPastEnd on too", async () => {
      /** Quick swipes along `o` toward the end, one finger then the other, each a moment after the last lifted. */
      const swipes = async (a: FeatureApp, m: ReturnType<typeof metricsOf>, end: number, at: [number, number][], o: "vertical" | "horizontal") => {
        for (let s = 0; s < 24; s++) {
          const finger = 1 + (s % 2);
          const [x, y] = at[finger - 1]!;
          const step = [40, 70, 140][s % 3]!;
          const to = (i: number): [number, number] => (o === "vertical" ? [x, y - i * step] : [x - i * step, y]);
          await a.touchStart(x, y, finger);
          for (let i = 1; i <= 7; i++) await a.touchMove(...to(i), 16, finger);
          await a.touchEnd(...to(7), finger, undefined, [16, 60, 120, 250][s % 4]!);
          // Never further than a rubber band goes.
          expect(m.get().offset, `swipe ${s}`).toBeLessThan(end + m.get().viewport * 0.25 + 1);
        }
        await a.wait(1500);
        expect(m.get().offset).toBeCloseTo(end, 3);
        expect(m.get().content - m.get().viewport).toBeCloseTo(end, 3);
      };
      for (const extensions of [["scroll", "dragScroll", "touch", "overscroll", "motion"], ["scrollPastEnd", "scroll", "dragScroll", "touch", "overscroll", "motion"]] as const) {
        const { refs, ui } = bouncePage();
        const a = await mount(ui, extensions);
        await a.focus(refs.rows[0]!);
        const m = metricsOf(a, refs.page!);
        // To the end (920).
        await a.touchStart(960, 1000);
        for (let i = 1; i <= 25; i++) await a.touchMove(960, 1000 - i * 40, 16);
        await a.touchEnd(960, 0);
        await a.wait(1500);
        expect(m.get().offset).toBeCloseTo(920, 3);
        await swipes(a, m, 920, [[960, 1000], [400, 1000]], "vertical");
        cleanup();
      }
      // A row with fixed focus that the keys run past its end: the pointer's own end (1180) holds the same.
      const { refs, ui } = fixedRow(true);
      const a = await mount(ui, ["scrollPastEnd", "scroll", "dragScroll", "touch", "overscroll", "motion"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 1180);
      await a.wait(500);
      expect(m.get().offset).toBeCloseTo(1180, 0);
      await swipes(a, m, 1180, [[900, 100], [600, 60]], "horizontal");
      cleanup();
    });

    spec("overscroll: a mouse drags a rail past its start and it springs back; only the rail bounces, the page does not move", async () => {
      const { refs, ui } = bouncePage();
      const a = await mount(ui, ["scroll", "dragScroll", "overscroll", "motion"]);
      await a.focus(refs.rows[0]!);
      const page = metricsOf(a, refs.page!);
      const rail = metricsOf(a, refs.rail!, "horizontal");
      await a.mouseDown(600, 600);
      for (let i = 1; i <= 10; i++) await a.mouseDrag(600 + i * 40, 600 + i * 4);
      await a.wait(32);
      expect(rail.get().offset).toBeLessThan(-40);
      expect(page.get().offset).toBe(0);
      rail.history.length = 0;
      await a.mouseUp(1000, 640);
      await a.wait(900);
      expect(rail.get().offset).toBeCloseTo(0, 3);
      springsBack(rail.history, 0);
      expect(page.history.every((o) => o === 0)).toBe(true);
      cleanup();
    });

    spec("overscroll: a fling that runs into the end bounces past it a little and settles at the end", async () => {
      const { refs, ui } = bouncePage();
      const a = await mount(ui, ["scroll", "dragScroll", "touch", "overscroll", "motion"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.page!);
      // A quick flick up from near the end: the glide carries the page into its end.
      await a.touchStart(960, 900);
      for (let i = 1; i <= 8; i++) await a.touchMove(960, 900 - i * 100, 16);
      m.history.length = 0;
      await a.touchEnd(960, 100);
      await a.wait(2500);
      const most = Math.max(...m.history);
      expect(most).toBeGreaterThan(925);
      expect(most - 920).toBeLessThanOrEqual(1080 * 0.25 * 0.5 + 1);
      expect(m.get().offset).toBeCloseTo(920, 3);
      springsBack(m.history.slice(m.history.indexOf(most)), 920);
      cleanup();
    });

    spec("overscroll: a trackpad pulls a page past its end and it springs back once its events stop; a mouse's wheel, on Windows or a Mac, never pulls it, nor one not told apart", async () => {
      const { refs, ui } = bouncePage();
      // The page takes the wheel through its (hidden) bar.
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            {ui()}
            <ScrollBar target={() => refs.page} x={1904} y={0} height={1080} show="never" />
          </Box>
        ),
        ["scroll", "dragScroll", "overscroll", "motion"],
      );
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.page!);
      // A trackpad (the legacy delta three times the pixels) to the end and on: past it, then back once the events stop.
      for (let i = 0; i < 40; i++) await a.wheel(960, 200, 0, 37 + (i % 3), { ms: 16, legacy: 3 });
      await a.wait(1000);
      const most = Math.max(...m.history);
      expect(most).toBeGreaterThan(925);
      expect(most).toBeLessThan(920 + 1080 * 0.25);
      springsBack(m.history.slice(m.history.lastIndexOf(Math.max(...m.history.slice(-40)))), 920);
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(920, 3);
      // A mouse's wheel spun at the end does nothing: Windows, Chrome and Safari on a Mac, and an event with no legacy delta.
      m.history.length = 0;
      for (const [by, legacy] of [[100, 1.2], [4.000244140625, 30], [95.999755859375, 1.25], [3.9996337890625, 3], [95.999755859375, 3], [120, undefined], [37, undefined]] as const)
        for (let i = 0; i < 6; i++) await a.wheel(960, 200, 0, by * (1 + (i % 2)), { ms: 16, legacy });
      await a.wait(200);
      expect(m.history.every((o) => Math.abs(o - 920) < 1e-3)).toBe(true);
      // One the other way scrolls at once.
      await a.wheel(960, 200, 0, -100, { legacy: 1.2 });
      expect(m.get().offset).toBeCloseTo(820, 0);
      cleanup();
    });

    spec("overscroll: a trackpad's momentum that runs into the end bounces once and the page rests there while its events go on, a sideways wobble moves no rail, and a swipe along the rail pulls the rail alone", async () => {
      const { refs, ui } = bouncePage();
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            {ui()}
            <ScrollBar target={() => refs.page} x={1904} y={0} height={1080} show="never" />
            <ScrollBar target={() => refs.rail} orientation="horizontal" x={0} y={796} width={1920} show="never" />
          </Box>
        ),
        ["scroll", "dragScroll", "overscroll", "motion"],
      );
      await a.focus(refs.rows[0]!);
      const page = metricsOf(a, refs.page!);
      const rail = metricsOf(a, refs.rail!, "horizontal");
      // Along the rail, past its start: the rail alone.
      for (let i = 0; i < 8; i++) await a.wheel(960, 600, -30.5, 2, { ms: 16, legacy: 3 });
      expect(rail.get().offset).toBeLessThan(-30);
      await a.wait(1000);
      expect(rail.get().offset).toBeCloseTo(0, 3);
      expect(page.history.every((o) => o === 0)).toBe(true);
      rail.history.length = 0;
      // Over the rail: fingers, then the momentum, whose events get smaller and smaller, each fourth with a sideways wobble.
      for (let i = 0; i < 6; i++) await a.wheel(960, 600, 1, 50.5, { ms: 16, legacy: 3 });
      const ends: number[] = [];
      for (let d = 60, i = 0; d > 0.5; d *= 0.95, i++) {
        await a.wheel(960, 300, i % 4 === 3 ? -d : -1, i % 4 === 3 ? 1 : d + 0.01, { ms: 16, legacy: 3 });
        ends.push(page.get().offset);
      }
      const most = Math.max(...ends);
      expect(most).toBeGreaterThan(930);
      expect(most).toBeLessThan(920 + 1080 * 0.25);
      // Back at the end well before the momentum's last event, and still there.
      const back = ends.findIndex((o, i) => i > ends.indexOf(most) && Math.abs(o - 920) < 1e-3);
      expect(back).toBeGreaterThan(0);
      expect(ends.length - back).toBeGreaterThan(15);
      expect(ends.slice(back).every((o) => Math.abs(o - 920) < 1e-3)).toBe(true);
      expect(rail.history.every((o) => o === 0)).toBe(true);
      cleanup();
    });

    spec("overscroll: a page back and on in one frame from past its end is never left there; a mouse's wheel back takes it home, then scrolls; with input touch a trackpad stops at the end", async () => {
      const at = async (extension: FeatureName) => {
        const { refs, ui } = bouncePage();
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              {ui()}
              <ScrollBar target={() => refs.page} x={1904} y={0} height={1080} show="never" />
            </Box>
          ),
          ["scroll", "dragScroll", extension, "motion"],
        );
        await a.focus(refs.rows[0]!);
        return { a, m: metricsOf(a, refs.page!) };
      };
      const p = await at("overscroll");
      const swipe = async () => {
        for (let i = 0; i < 6; i++) await p.a.wheel(960, 200, 0, 40.5 + (i % 2), { ms: 16, legacy: 3 });
        expect(p.m.get().offset).toBeGreaterThan(950);
      };
      await p.a.wheel(960, 200, 0, 1200);
      await swipe();
      await p.a.wheel(960, 200, 0, -400.5, { ms: 0, legacy: 3 });
      await p.a.wheel(960, 200, 0, -3.5, { ms: 0, legacy: 3 });
      await p.a.wait(600);
      expect(p.m.get().offset).toBeLessThanOrEqual(920.001);
      // A mouse's wheel while it springs back: on, it goes on back; back, it is home first, and the next scrolls it.
      await p.a.wheel(960, 200, 0, 1200);
      await swipe();
      await p.a.wait(180);
      const out = p.m.get().offset;
      expect(out).toBeGreaterThan(921);
      await p.a.wheel(960, 200, 0, 100, { ms: 16, legacy: 1.2 });
      expect(p.m.get().offset).toBeLessThanOrEqual(out);
      await p.a.wheel(960, 200, 0, -100, { ms: 200, legacy: 1.2 });
      expect(p.m.get().offset).toBeCloseTo(920, 3);
      await p.a.wheel(960, 200, 0, -100, { legacy: 1.2 });
      expect(p.m.get().offset).toBeCloseTo(820, 0);
      cleanup();
      const t = await at("overscrollTouch");
      for (let i = 0; i < 6; i++) await t.a.wheel(960, 200, 0, -20.5 - i, { ms: 16, legacy: 3 });
      expect(t.m.history.every((o) => o === 0)).toBe(true);
      cleanup();
    });

    spec("overscroll: off without the extension, on a list with overscroll={false}, and for a mouse with input touch; a key puts a list past its end back at once", async () => {
      const pull = async (extensions: FeatureName[], own?: boolean, touch = true) => {
        const { refs, ui } = bouncePage(own);
        const a = await mount(ui, extensions);
        await a.focus(refs.rows[0]!);
        const m = metricsOf(a, refs.page!);
        if (touch) await a.touchStart(960, 1000);
        else await a.mouseDown(960, 1000);
        for (let i = 1; i <= 30; i++) await (touch ? a.touchMove(960, 1000 - i * 40, 32) : a.mouseDrag(960, 1000 - i * 40));
        await a.wait(32);
        const release = () => (touch ? a.touchEnd(960, 1000 - 30 * 40) : a.mouseUp(960, 1000 - 30 * 40));
        return { a, m, release };
      };
      for (const [extensions, own, touch] of [
        [["scroll", "dragScroll", "touch"], undefined, true],
        [["scroll", "dragScroll", "touch", "overscroll"], false, true],
        [["scroll", "dragScroll", "overscrollTouch"], undefined, false],
      ] as const) {
        const p = await pull([...extensions], own, touch);
        expect(p.m.get().offset, extensions.join()).toBeCloseTo(920, 3);
        await p.release();
      }
      const t = await pull(["scroll", "dragScroll", "touch", "overscrollTouch"]);
      expect(t.m.get().offset).toBeGreaterThan(940);
      // A remote key while the finger holds it past the end: back at the end at once.
      await t.a.key("ArrowDown");
      await t.a.wait(16);
      expect(t.m.get().offset).toBeLessThanOrEqual(920 + 1e-3);
      await t.release();
      await t.a.wait(600);
      expect(t.m.get().offset).toBeLessThanOrEqual(920 + 1e-3);
      cleanup();
    });

    /**
     * The overscroll page (./bouncePage) in a pull to refresh 1080 tall whose indicator is 120 (its
     * threshold), with `onRefresh` resolved by the spec, for the pull to refresh specs.
     */
    const refreshPage = () => {
      const { refs, ui: page } = bouncePage();
      const done: (() => void)[] = [];
      const phases: PullPhase[] = [];
      const onRefresh = vi.fn(() => new Promise<void>((resolve) => done.push(resolve)));
      const ui = () => (
        <PullToRefresh width={1920} height={1080} indicatorHeight={120} onRefresh={onRefresh} onPhaseChange={(p) => phases.push(p)} dot={{ color: "#ffffffff" }}>
          {page()}
        </PullToRefresh>
      );
      return { refs, ui, done, phases, onRefresh };
    };
    /** Where row 0 draws on the stage: the page's top, which the pull moves down. */
    const pageTop = (a: FeatureApp, refs: { rows: HostNode[] }) => a.drawn(refs.rows[0]!).y;

    spec("pull to refresh: a finger pulls a page at its top down, the page following it less and less; let go past the threshold it refreshes, held at the indicator's height until onRefresh settles, then springs back; nothing is pressed and the page does not scroll", async () => {
      const r = refreshPage();
      const a = await mount(r.ui, ["overlay", "scroll", "dragScroll", "touch", "pullToRefresh", "motion"]);
      await a.focus(r.refs.rows[0]!);
      const m = metricsOf(a, r.refs.page!);
      expect(pageTop(a, r.refs)).toBe(0);
      await a.touchStart(960, 200);
      const tops: number[] = [];
      for (let i = 1; i <= 15; i++) {
        await a.touchMove(960, 200 + i * 20, 32);
        tops.push(pageTop(a, r.refs));
      }
      await a.wait(64);
      const top = pageTop(a, r.refs);
      // 300 down: past the threshold (120), short of 2.5 times it, less than the finger.
      expect(top).toBeGreaterThan(120);
      expect(top).toBeLessThan(300);
      for (let i = 1; i < tops.length; i++) expect(tops[i]!).toBeGreaterThanOrEqual(tops[i - 1]!);
      expect(r.phases).toContain("armed");
      // The page list never scrolled: the pull moved it.
      expect(m.history.every((o) => Math.abs(o) < 1e-6)).toBe(true);
      await a.touchEnd(960, 500);
      expect(r.onRefresh).toHaveBeenCalledTimes(1);
      await a.wait(900);
      expect(pageTop(a, r.refs)).toBeCloseTo(120, 3);
      expect(a.focused()).toBe("Row 0");
      // Done: it springs back, every frame closer to the top.
      for (const resolve of r.done) resolve();
      await a.wait(0);
      const back: number[] = [];
      for (let i = 0; i < 50; i++) {
        await a.wait(16);
        back.push(pageTop(a, r.refs));
      }
      for (let i = 1; i < back.length; i++) expect(back[i]!).toBeLessThanOrEqual(back[i - 1]! + 1e-6);
      expect(back[back.length - 1]).toBeCloseTo(0, 3);
      expect(r.phases.slice(-3)).toEqual(["refreshing", "settle", "idle"]);
      cleanup();
    });

    spec("pull to refresh: a pull let go short of the threshold springs back and refreshes nothing; a mouse's drag pulls too", async () => {
      const r = refreshPage();
      const a = await mount(r.ui, ["overlay", "scroll", "dragScroll", "pullToRefresh", "motion"]);
      await a.mouseDown(960, 200);
      for (let i = 1; i <= 6; i++) await a.mouseDrag(960, 200 + i * 10);
      await a.wait(32);
      const top = pageTop(a, r.refs);
      expect(top).toBeGreaterThan(30);
      expect(top).toBeLessThan(120);
      await a.mouseUp(960, 260);
      await a.wait(900);
      expect(pageTop(a, r.refs)).toBeCloseTo(0, 3);
      expect(r.onRefresh).not.toHaveBeenCalled();
      cleanup();
    });

    spec("pull to refresh: no pull from a page scrolled down, from a drag up or sideways (a rail drags), without the extension, or for a mouse with input touch", async () => {
      const drag = async (extensions: FeatureName[], from: [number, number], to: [number, number], scrolled = false, touch = true) => {
        const r = refreshPage();
        const a = await mount(r.ui, extensions);
        const m = metricsOf(a, r.refs.page!);
        if (scrolled) await a.focus(r.refs.rows[2]!);
        await a.wait(32);
        const before = m.get().offset;
        const steps = 10;
        if (touch) await a.touchStart(...from);
        else await a.mouseDown(...from);
        for (let i = 1; i <= steps; i++) {
          const x = from[0] + ((to[0] - from[0]) * i) / steps;
          const y = from[1] + ((to[1] - from[1]) * i) / steps;
          await (touch ? a.touchMove(x, y, 32) : a.mouseDrag(x, y));
        }
        // At rest before the release: no glide runs on into the next mount.
        await a.wait(200);
        const shown = pageTop(a, r.refs) + m.get().offset;
        if (touch) await a.touchEnd(...to);
        else await a.mouseUp(...to);
        return { r, a, before, m, shown };
      };
      const all: FeatureName[] = ["overlay", "scroll", "dragScroll", "touch", "pullToRefresh", "motion"];
      // Scrolled down: the drag scrolls the page back up, no pull.
      const down = await drag(all, [960, 300], [960, 600], true);
      expect(down.before).toBeGreaterThan(0);
      expect(down.m.get().offset).toBeLessThan(down.before);
      expect(down.r.phases).toEqual([]);
      // Up: the page scrolls.
      const up = await drag(all, [960, 900], [960, 500]);
      expect(up.m.get().offset).toBeGreaterThan(0);
      expect(up.r.phases).toEqual([]);
      // Sideways over the rail: the rail drags, nothing pulls.
      const side = await drag(all, [600, 600], [200, 640]);
      expect(side.r.phases).toEqual([]);
      expect(side.shown).toBe(0);
      // Without the extension, and a mouse with input touch.
      for (const [extensions, touch] of [
        [["overlay", "scroll", "dragScroll", "touch", "motion"], true],
        [["overlay", "scroll", "dragScroll", "pullToRefreshTouch", "motion"], false],
      ] as const) {
        const p = await drag([...extensions], [960, 200], [960, 500], false, touch);
        expect(p.r.phases, extensions.join()).toEqual([]);
        expect(pageTop(p.a, p.r.refs)).toBe(0);
      }
      const t = await drag(["overlay", "scroll", "dragScroll", "touch", "pullToRefreshTouch", "motion"], [960, 200], [960, 500]);
      expect(t.r.phases).toContain("armed");
      cleanup();
    });

    spec("pull to refresh: with overscroll on, the pull takes the page's top (the list never goes past its start) and overscroll keeps its end", async () => {
      for (const order of [
        ["overlay", "scroll", "dragScroll", "touch", "overscroll", "pullToRefresh", "motion"],
        ["overlay", "scroll", "dragScroll", "touch", "pullToRefresh", "overscroll", "motion"],
      ] as FeatureName[][]) {
        const r = refreshPage();
        const a = await mount(r.ui, order);
        const m = metricsOf(a, r.refs.page!);
        await a.touchStart(960, 200);
        for (let i = 1; i <= 15; i++) await a.touchMove(960, 200 + i * 20, 32);
        await a.wait(64);
        expect(pageTop(a, r.refs), order.join()).toBeGreaterThan(120);
        expect(m.history.every((o) => o >= -1e-6), order.join()).toBe(true);
        await a.touchEnd(960, 500);
        for (const resolve of r.done) resolve();
        await a.wait(1200);
        expect(pageTop(a, r.refs)).toBeCloseTo(0, 3);
        // The end still bounces: 920 to the end, then on.
        await a.touchStart(960, 1000);
        for (let i = 1; i <= 33; i++) await a.touchMove(960, 1000 - i * 40, 32);
        await a.wait(64);
        expect(m.get().offset, order.join()).toBeGreaterThan(925);
        await a.touchEnd(960, 1000 - 33 * 40);
        await a.wait(900);
        expect(m.get().offset).toBeCloseTo(920, 3);
      }
      cleanup();
    });

    spec("pull to refresh: a pull whose finger goes back above its start scrolls the page on from there, with overscroll on or off; nothing refreshes and no rail moves", async () => {
      for (const extensions of [
        ["overlay", "scroll", "dragScroll", "touch", "pullToRefresh", "motion"],
        ["overlay", "scroll", "dragScroll", "touch", "overscroll", "pullToRefresh", "motion"],
        ["overlay", "scroll", "dragScroll", "touch", "pullToRefresh", "overscroll", "motion"],
      ] as FeatureName[][]) {
        const r = refreshPage();
        const a = await mount(r.ui, extensions);
        const m = metricsOf(a, r.refs.page!);
        const rail = metricsOf(a, r.refs.rail!, "horizontal");
        await a.touchStart(960, 600);
        // 30 down (a pull), drifting sideways, then up past where it began by 300.
        for (const [dx, y] of [[4, 610], [10, 620], [20, 630], [30, 610], [30, 590], [30, 540], [30, 460], [30, 380], [30, 300]] as const) await a.touchMove(960 + dx, y, 16);
        expect(r.phases, extensions.join()).toContain("pull");
        await a.wait(400);
        expect(m.get().offset, extensions.join()).toBeCloseTo(300, 0);
        expect(pageTop(a, r.refs) + m.get().offset, `${extensions.join()}: the indicator is put away`).toBeCloseTo(0, 0);
        await a.touchEnd(990, 300);
        expect(r.onRefresh).not.toHaveBeenCalled();
        expect(rail.history.every((o) => Math.abs(o) < 1e-6)).toBe(true);
        // The next pull is a pull again.
        a.host().scroll!.scrollTo(r.refs.page!, "vertical", 0, false);
        await a.wait(100);
        await a.touchStart(960, 200);
        for (let i = 1; i <= 15; i++) await a.touchMove(960, 200 + i * 20, 32);
        await a.touchEnd(960, 500);
        expect(r.onRefresh, extensions.join()).toHaveBeenCalledTimes(1);
        cleanup();
      }
    });

    /** A column of five 200-tall pressable rows in a list that drags (1000 long in an 600-tall view), each with a press look of its own. */
    const pressRows = (onPress = vi.fn()) => {
      const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const sheet = { color: "#333333ff", alpha: 1, $focus: { color: "#ffffffff" }, $active: { alpha: 0.5 } } as const;
      const ui = () => (
        <Box width={1920} height={1080}>
          <Box y={100} width={1200} height={600} clip>
            <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1200} height={1000} scroll="edge">
              {[0, 1, 2, 3, 4].map((i) => (
                <Focusable ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} width={1200} height={200} style={sheet} onPress={onPress} />
              ))}
            </List>
          </Box>
        </Box>
      );
      return { refs, ui };
    };

    spec("press: a finger that rests shows the press look a moment after it comes down (PRESS_DELAY), focused or not, and lifting or a cancel takes it off", async () => {
      const onPress = vi.fn();
      const { refs, ui } = pressRows(onPress);
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      // Row 1, not focused: nothing yet as the finger goes down (a swipe may be starting), then pressed.
      await a.touchStart(600, 400);
      expect(a.active(refs.rows[1]!)).toBe(false);
      await a.wait(PRESS_DELAY + 16);
      expect(a.active(refs.rows[1]!)).toBe(true);
      expect(a.active(refs.rows[0]!)).toBe(false);
      await a.touchEnd(600, 400);
      expect(a.active(refs.rows[1]!)).toBe(false);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(a.focused()).toBe("Row 1");
      await a.wait(1500);
      // The focused row shows the press too.
      await a.touchStart(600, 400);
      await a.wait(PRESS_DELAY + 16);
      expect(a.active(refs.rows[1]!)).toBe(true);
      // The browser cancels the touch: the look goes, and nothing is pressed.
      await a.touchCancel(600, 400);
      expect(a.active(refs.rows[1]!)).toBe(false);
      expect(onPress).toHaveBeenCalledTimes(1);
      // A quick tap (lifted before PRESS_DELAY) presses, and leaves nothing pressed after it.
      await a.touchStart(600, 600);
      await a.touchEnd(600, 600);
      await a.wait(PRESS_TAP + PRESS_FADE);
      expect(onPress).toHaveBeenCalledTimes(2);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      cleanup();
    });

    spec("press: a finger that moves past the slop is a swipe: the press look goes (or never shows), it scrolls, presses nothing and leaves no row pressed", async () => {
      const onPress = vi.fn();
      const { refs, ui } = pressRows(onPress);
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.touchStart(600, 600);
      await a.wait(PRESS_DELAY + 16);
      expect(a.active(refs.rows[2]!)).toBe(true);
      // A jitter within the slop keeps it.
      await a.touchMove(600, 597);
      expect(a.active(refs.rows[2]!)).toBe(true);
      await a.touchMove(600, 500);
      expect(a.active(refs.rows[2]!)).toBe(false);
      await a.touchMove(600, 300);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      await a.touchEnd(600, 300);
      await a.wait(1500);
      expect(m.get().offset).toBeGreaterThan(0);
      expect(onPress).not.toHaveBeenCalled();
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      // A swipe that starts at once never flashes the look, during it or after it.
      await a.touchStart(600, 600);
      await a.touchMove(600, 560, 16);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      await a.touchMove(600, 400);
      await a.wait(PRESS_DELAY * 2);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      await a.touchEnd(600, 400);
      // A finger that only stops the glide shows nothing pressed either, before or after.
      await a.touchStart(600, 600);
      await a.touchMove(600, 400);
      await a.touchMove(600, 200);
      await a.touchEnd(600, 200);
      await a.touchStart(600, 400);
      await a.touchEnd(600, 400);
      await a.wait(PRESS_TAP + PRESS_FADE);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      m.stop();
      cleanup();
    });

    spec("press: a finger's press shows the sheet's press fill, and a focused control keeps its focus fill under it", async () => {
      const refs: HostNode[] = [];
      const sheet = { color: "#00000000", alpha: 1, $focus: { color: "#ffffffff" }, $active: { color: "#444444ff" } } as const;
      const ui = () => (
        <Box width={1920} height={1080}>
          <List x={100} y={100} gap={40}>
            <Focusable ref={(n) => (refs[0] = n)} label="A" width={200} height={80} style={sheet} />
            <Focusable ref={(n) => (refs[1] = n)} label="B" width={200} height={80} style={sheet} />
          </List>
        </Box>
      );
      const a = await mount(ui, ["touch"]);
      await a.layout();
      await a.focus(refs[0]!);
      // B, not focused: the press fill.
      await a.touchStart(440, 140);
      await a.wait(PRESS_DELAY + 16);
      expect(a.active(refs[1]!)).toBe(true);
      expect(a.fill(refs[1]!)).toBe("#444444ff");
      await a.touchEnd(440, 140);
      await a.wait(1500);
      expect(a.focused()).toBe("B");
      expect(a.fill(refs[1]!)).toBe("#ffffffff");
      // B, focused: the focus fill stays under the press.
      await a.touchStart(440, 140);
      await a.wait(PRESS_DELAY + 16);
      expect(a.active(refs[1]!)).toBe(true);
      expect(a.fill(refs[1]!)).toBe("#ffffffff");
      await a.touchEnd(440, 140);
      await a.wait(PRESS_FADE + 50);
      expect(a.active(refs[1]!)).toBe(false);
      expect(a.fill(refs[1]!)).toBe("#ffffffff");
      cleanup();
    });

    spec("press: a tab over a sliding indicator shows the press fill before the finger lifts, and with pressFill off none", async () => {
      for (const pressFill of [undefined, true, false]) {
        const inner: HostNode[] = [];
        const ui = () => (
          <ThemeProvider theme={darkTheme}>
            <Box width={1920} height={1080}>
              <StyledTabs
                variant="segmented"
                indicator={styledTabsIndicator()}
                pressFill={pressFill}
                items={[{ value: "a", label: "Home" }, { value: "b", label: "My list" }]}
                defaultValue="a"
                tab={() => <Box ref={(n) => inner.push(n)} width={200} height={40} />}
              />
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["focusScope", "overlay", "touch"]);
        await a.layout();
        const tab = a.host().parentNode!(inner[1]!)!;
        const rest = a.fill(tab);
        const b = a.drawn(inner[1]!);
        await a.touchStart(b.x + 100, b.y + 20);
        await a.wait(PRESS_DELAY + 16);
        expect(a.active(tab)).toBe(true);
        if (pressFill !== false) expect(a.fill(tab)).not.toBe(rest);
        else expect(a.fill(tab)).toBe(rest);
        await a.touchEnd(b.x + 100, b.y + 20);
        cleanup();
      }
    });

    spec("press: a finger's press darkens a card's picture under a black shade, in a dark and a light theme, and the mouse never does", async () => {
      for (const theme of [darkTheme, lightTheme]) {
        let card!: HostNode;
        const ui = () => (
          <ThemeProvider theme={theme}>
            <Box width={1920} height={1080}>
              <Card ref={(n: HostNode) => (card = n)} x={100} y={100} item={{ id: 1, title: "Harbor Lights" }} onPress={() => {}} />
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["focusScope", "touch"]);
        await a.layout();
        const shadeFill = () => a.host().childNodes!(card).map((n) => a.fill(n)).find((f) => f.startsWith("#000000"));
        expect(shadeFill()).toBe("#00000000");
        await a.mouseMove(200, 200);
        await a.mouseDown(200, 200);
        await a.wait(PRESS_DELAY * 2);
        expect(shadeFill()).toBe("#00000000");
        await a.mouseUp(200, 200);
        await a.wait(PRESS_FADE * 2);
        await a.touchStart(200, 200);
        await a.wait(PRESS_DELAY + 16);
        expect(shadeFill()).toBe("#0000003d");
        await a.touchEnd(200, 200);
        await a.wait(PRESS_FADE * 2);
        expect(shadeFill()).toBe("#00000000");
        cleanup();
      }
    });

    spec("press: the mouse and the remote never show the press look: a held button, a click, a drag, OK", async () => {
      const onPress = vi.fn();
      const { refs, ui } = pressRows(onPress);
      const a = await mount(ui, ["scroll", "dragScroll"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      await a.mouseMove(600, 400);
      await a.mouseDown(600, 400);
      await a.wait(PRESS_DELAY * 3);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      await a.mouseUp(600, 400);
      await a.wait(PRESS_TAP);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      expect(onPress).toHaveBeenCalledTimes(1);
      // OK on the remote presses the focused row and shows no press look.
      await a.key("Enter");
      expect(onPress).toHaveBeenCalledTimes(2);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      // A press that turns into a drag of the list: nothing either, and no click.
      await a.mouseMove(600, 600);
      await a.mouseDown(600, 600);
      await a.mouseDrag(600, 580);
      await a.mouseDrag(600, 450);
      await a.mouseUp(600, 450);
      expect(onPress).toHaveBeenCalledTimes(2);
      for (const row of refs.rows) expect(a.active(row)).toBe(false);
      cleanup();
    });

    spec("touch: the canvas takes every gesture, a tap presses and shows no hover, a swipe scrolls a list that drags", async () => {
      const onPress = vi.fn();
      const { refs, ui } = page(onPress, true);
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.touchStart(600, 500);
      await a.touchEnd(600, 500);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(a.focused()).toBe("Row 1");
      expect(a.hovered(refs.rows[1]!)).toBe(false);
      expect(a.touchAction()).toBe("none");
      await a.wait(1500);
      await a.touchStart(600, 800);
      await a.touchMove(600, 700);
      await a.touchMove(600, 500);
      await a.touchEnd(600, 500);
      expect(m.get().offset).toBeGreaterThanOrEqual(300);
      expect(onPress).toHaveBeenCalledTimes(1);
      m.stop();
      cleanup();
    });

    spec("touch: a tap beside a small button presses it (the nearer of two), none past reach, and a swipe over a list that does not scroll presses nothing", async () => {
      const pressed: string[] = [];
      const ui = () => (
        <Box width={1920} height={1080}>
          <Button label="A" x={100} y={100} width={40} height={40} onPress={() => pressed.push("A")} />
          <Button label="B" x={160} y={100} width={40} height={40} onPress={() => pressed.push("B")} />
          <List orientation="vertical" y={400} width={1200} height={300} gap={0}>
            {[0, 1, 2].map((i) => (
              <Button label={`Row ${i}`} width={1200} height={100} onPress={() => pressed.push(`Row ${i}`)} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      const tap = async (x: number, y: number) => {
        await a.touchStart(x, y);
        await a.touchEnd(x, y);
      };
      // 6 pixels right of A, 14 left of B.
      await tap(146, 120);
      expect(pressed).toEqual(["A"]);
      // 15 right of A, 5 left of B.
      await tap(155, 120);
      expect(pressed).toEqual(["A", "B"]);
      expect(a.focused()).toBe("B");
      // 20 below A: past reach.
      await tap(120, 160);
      expect(pressed).toEqual(["A", "B"]);
      // A swipe up from Row 2 to Row 0: the rows fit, nothing scrolls, and nothing is pressed.
      await a.touchStart(600, 650);
      await a.touchMove(600, 600);
      await a.touchMove(600, 450);
      await a.touchEnd(600, 450);
      expect(pressed).toEqual(["A", "B"]);
      expect(a.focused()).toBe("B");
      // The mouse is no finger: a click beside A, a while after the last touch, presses nothing.
      await a.wait(1500);
      const later = Date.now() + 5000;
      const now = vi.spyOn(Date, "now").mockImplementation(() => later);
      try {
        await a.mouseMove(146, 120);
        await a.mouseDown(146, 120);
        await a.mouseUp(146, 120);
        expect(pressed).toEqual(["A", "B"]);
      } finally {
        now.mockRestore();
      }
      cleanup();
    });

    spec("touch: a tap on a disabled button, or nearer one than an enabled neighbour, presses nothing", async () => {
      const pressed: string[] = [];
      const ui = () => (
        <Box width={1920} height={1080}>
          <Button label="Undo" x={100} y={100} width={40} height={40} onPress={() => pressed.push("Undo")} />
          <Button label="Redo" disabled x={160} y={100} width={40} height={40} onPress={() => pressed.push("Redo")} />
          <Button label="Add" x={220} y={100} width={40} height={40} onPress={() => pressed.push("Add")} />
        </Box>
      );
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      const tap = async (x: number, y: number) => {
        await a.touchStart(x, y);
        await a.touchEnd(x, y);
      };
      // On Redo, which is disabled: its neighbours are within reach of the point, and neither is pressed.
      await tap(162, 120);
      await tap(198, 120);
      expect(pressed).toEqual([]);
      // 15 right of Undo, 5 left of Redo: Redo is nearer, so nothing.
      await tap(155, 120);
      expect(pressed).toEqual([]);
      // 6 right of Undo, 14 left of Redo: Undo.
      await tap(146, 120);
      expect(pressed).toEqual(["Undo"]);
      // 14 right of Redo, 6 left of Add: Add.
      await tap(214, 120);
      expect(pressed).toEqual(["Undo", "Add"]);
      cleanup();
    });

    spec("touch: in an open dialog a tap beside its small button presses it, and one past reach presses nothing", async () => {
      const pressed: string[] = [];
      let small: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <Button label="Behind" width={1920} height={1080} onPress={() => pressed.push("Behind")} />
            <StyledDialog open closeOnPressOutside={false} animated={false} title="Settings" width={600}>
              <Box width={400} height={120}>
                <Button ref={(n) => (small = n)} label="Small" x={180} y={40} width={40} height={40} onPress={() => pressed.push("Small")} />
              </Box>
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.wait(50);
      await a.layout();
      const b = a.host().bounds!(small!);
      const tap = async (x: number, y: number) => {
        await a.touchStart(x, y);
        await a.touchEnd(x, y);
      };
      // 8 pixels below the button, inside the panel: it presses the button.
      await tap(b.x + b.width / 2, b.y + b.height + 8);
      expect(pressed).toEqual(["Small"]);
      // 30 pixels below it: past reach, on the panel: nothing.
      await tap(b.x + b.width / 2, b.y + b.height + 30);
      expect(pressed).toEqual(["Small"]);
      cleanup();
    });

    /**
     * An app on @tv-ui/app's navigation over a browser's history (a stand-in that fires `popstate` as
     * a browser does, after the step): Home with three cards, each opening /title/<n>, whose "More"
     * opens a Dialog. `exit` and `confirmExit` are the navigation's.
     */
    const backApp = async (options: Pick<NavigationOptions, "exit" | "confirmExit"> = {}, page: { backButton?: boolean; start?: string; extensions?: readonly FeatureName[] } = {}) => {
      const url = new URL(page.start ?? "/", "http://tv.test/");
      const stack: { state: unknown; href: string }[] = [{ state: null, href: url.href }];
      let at = 0;
      const browser = {
        get state() {
          return stack[at]!.state;
        },
        get length() {
          return stack.length;
        },
        pushState(state: unknown, _: string, to?: string) {
          stack.splice(at + 1);
          if (to !== undefined) url.href = new URL(to, url).href;
          stack.push({ state, href: url.href });
          at++;
        },
        replaceState(state: unknown, _: string, to?: string) {
          if (to !== undefined) url.href = new URL(to, url).href;
          stack[at] = { state, href: url.href };
        },
        go(n: number) {
          const next = Math.max(0, Math.min(stack.length - 1, at + n));
          if (next === at) return;
          at = next;
          url.href = stack[at]!.href;
          setTimeout(() => (window as unknown as EventTarget).dispatchEvent(Object.assign(new Event("popstate"), { state: stack[at]!.state })), 0);
        },
        back() {
          this.go(-1);
        },
        forward() {
          this.go(1);
        },
      };
      // The focus memory is the app's, kept across mounts: each spec starts with none for Home.
      forgetFocus("0 /");
      let nav!: ReturnType<typeof createNavigation>;
      const Home = () => (
        <List width={1920} height={200}>
          {[1, 2, 3].map((n) => (
            <Button label={`Card ${n}`} width={200} height={100} autofocus={n === 1} onPress={() => nav.push(`/title/${n}`)} />
          ))}
        </List>
      );
      const Title = () => (
        <Box width={1920} height={1080}>
          <Dialog width={800} height={400} trigger={(d) => <Button label="More" y={300} width={200} height={100} autofocus onPress={d.open} />}>
            <Button label="Close" width={200} height={100} />
          </Dialog>
          {page.backButton !== undefined && <BackButton nav={nav} show={page.backButton} ratio={1} />}
        </Box>
      );
      // The extensions of an app's start that Back needs: layers, and lists that select the focus given back.
      const a = await mount(() => {
        // The router reads the window's history and location: the stand-ins, on the probe's window
        // (stubbed here: the probe's mount stubs its own globals first).
        vi.stubGlobal("history", browser);
        vi.stubGlobal("location", url);
        Object.assign(window, { history: browser, location: url, scrollTo() {} });
        nav = createNavigation({ root: "/", match: (path) => Router.match(path), ...options });
        const Router = createRouter({
          base: "/",
          scrollRestoration: false,
          routes: [
            { path: "/", component: Home },
            { path: "/title/:id", component: Title, info: { parent: () => "" } },
          ],
        });
        return <Router>{(p) => <nav.Frame scrollBar={null}>{p.children}</nav.Frame>}</Router>;
      }, page.extensions ?? ["overlay", "focusScope", "reveal"]);
      /** Opens Card 2's title and its dialog. */
      const open = async () => {
        await a.wait(50);
        expect(a.focused()).toBe("Card 1");
        await a.key("ArrowRight");
        await a.key("Enter");
        await a.wait(50);
        expect(url.pathname).toBe("/title/2");
        expect(a.focused()).toBe("More");
        await a.key("Enter");
        await a.wait(50);
        expect(a.focused()).toBe("Close");
      };
      /** After one Back: the dialog closed, the title still shown. After a second: Home, on the card that was opened. */
      const closedThenHome = async (back: () => Promise<unknown>) => {
        await back();
        await a.wait(50);
        expect(a.focused()).toBe("More");
        expect(url.pathname).toBe("/title/2");
        expect(at).toBe(1);
        await back();
        await a.wait(50);
        expect(url.pathname).toBe("/");
        expect(at).toBe(0);
        expect(a.focused()).toBe("Card 2");
      };
      /** A keydown on the document as a browser sends it; returns whether the app took it (default-prevented). */
      const keyDown = (key: string, keyCode = 0, mods: Partial<Record<"altKey" | "metaKey", boolean>> = {}, target: EventTarget = document) => {
        const e = Object.assign(new Event("keydown", { cancelable: true, bubbles: true }), { key, keyCode, ...mods });
        Object.defineProperty(e, "isTrusted", { value: true });
        target.dispatchEvent(e);
        return e.defaultPrevented;
      };
      return { a, nav, browser, url, open, closedThenHome, keyDown, at: () => at };
    };

    for (const [title, key, keyCode] of [
      ["LG webOS's Back (GoBack, 461)", "GoBack", 461],
      ["LG webOS's Back on an old engine (keyCode 461 alone)", "Unidentified", 461],
      ["Samsung Tizen's Return (XF86Back, 10009)", "XF86Back", 10009],
      ["Escape (Android's Back from a phone shell, a keyboard)", "Escape", 27],
      ["Backspace on a keyboard", "Backspace", 8],
    ] as const)
      spec(`back: ${title} closes an open dialog first, then goes back a screen, the focus on the card that was opened`, async () => {
        const b = await backApp();
        await b.open();
        let taken: boolean[] = [];
        await b.closedThenHome(async () => {
          taken.push(b.keyDown(key, keyCode));
          await b.a.wait(50);
        });
        // The adapter default-prevents what it took, so a platform (a phone shell) does nothing more.
        expect(taken).toEqual([true, true]);
        // The rail goes on from the card focus came back to.
        await b.a.key("ArrowRight");
        expect(b.a.focused()).toBe("Card 3");
        taken = [];
        cleanup();
      });

    for (const by of ["mouse", "touch"] as const)
      spec(`back button: a ${by === "mouse" ? "click" : "tap"} on the Back button of a page with no menu bar goes back a screen, the focus on the card that was opened; the remote never stops on it`, async () => {
        const b = await backApp({}, { backButton: true, extensions: by === "mouse" ? ["overlay", "focusScope", "reveal"] : ["overlay", "focusScope", "reveal", "scroll", "dragScroll", "touch"] });
        await b.a.wait(50);
        await b.a.key("ArrowRight");
        await b.a.key("Enter");
        await b.a.wait(50);
        expect(b.url.pathname).toBe("/title/2");
        expect(b.a.labels()).toContain("Back");
        expect(b.a.focused()).toBe("More");
        for (const key of ["ArrowLeft", "ArrowUp", "ArrowLeft"]) await b.a.key(key);
        expect(b.a.focused()).toBe("More");
        await b.a.layout();
        const r = b.a.host().bounds!(b.a.host().activeNode!()!);
        expect(r.y).toBe(300);
        // At the side inset (64 on a 1920 stage), at least 44 CSS pixels.
        const x = 64 + 22;
        const y = 64 + 22;
        if (by === "mouse") {
          // The mouse over it: the hand cursor.
          await b.a.mouseMove(x, y);
          await b.a.wait(150);
          expect(b.a.cursor()).toBe("pointer");
          await b.a.click(x, y);
        } else {
          await b.a.touchStart(x, y);
          await b.a.touchEnd(x, y);
        }
        await b.a.wait(50);
        expect(b.url.pathname).toBe("/");
        expect(b.at()).toBe(0);
        expect(b.a.focused()).toBe("Card 2");
        cleanup();
      });

    spec("back button: on a page opened directly (a deep link, a reload) a click goes to the first screen in place, never out of the app", async () => {
      const b = await backApp({}, { backButton: true, start: "/title/2" });
      await b.a.wait(50);
      expect(b.url.pathname).toBe("/title/2");
      expect(b.a.focused()).toBe("More");
      await b.a.layout();
      await b.a.click(64 + 22, 64 + 22);
      await b.a.wait(50);
      expect(b.url.pathname).toBe("/");
      // The entry was replaced: nothing before it, nothing after.
      expect(b.at()).toBe(0);
      expect(b.browser.length).toBe(1);
      expect(b.a.labels()).toContain("Card 1");
      cleanup();
    });

    spec("back button: on a TV (show false) it draws nothing, takes no focus and no press; Back still goes back", async () => {
      const b = await backApp({}, { backButton: false });
      await b.a.wait(50);
      await b.a.key("ArrowRight");
      await b.a.key("Enter");
      await b.a.wait(50);
      expect(b.url.pathname).toBe("/title/2");
      expect(b.a.labels()).not.toContain("Back");
      await b.a.layout();
      await b.a.click(64 + 22, 64 + 22);
      await b.a.wait(50);
      expect(b.url.pathname).toBe("/title/2");
      expect(b.keyDown("Escape", 27)).toBe(true);
      await b.a.wait(50);
      expect(b.url.pathname).toBe("/");
      expect(b.a.focused()).toBe("Card 2");
      cleanup();
    });

    for (const by of ["wheel", "keys", "touch"] as const)
      spec(`back button: it slides out of the way as the page beside it scrolls down (${by}), takes no press while hidden, and comes back on a scroll up and at the top`, async () => {
        const onPress = vi.fn();
        const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1920} height={3200} scroll="edge" scrollMargin={by === "keys" ? 100 : undefined}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} x={300} y={i * 400} width={1500} height={400} />
                ))}
              </List>
              <ScrollBar target={() => refs.list} x={1904} y={0} height={1080} />
              <BackButton onPress={onPress} show ratio={1} />
            </Box>
          ),
          by === "touch" ? ["focusScope", "reveal", "scroll", "dragScroll", "touch"] : by === "keys" ? ["focusScope", "reveal", "scroll", "scrollMargin"] : ["focusScope", "reveal", "scroll", "dragScroll"],
        );
        await a.wait(50);
        await a.layout();
        let presses = 0;
        /** Whether a press on the button's place reaches it. */
        const shows = async () => {
          await a.wait(400);
          const focused = a.host().activeNode!();
          if (by === "touch") {
            await a.touchStart(64 + 22, 64 + 22);
            await a.touchEnd(64 + 22, 64 + 22);
          } else await a.click(64 + 22, 64 + 22);
          await a.wait(50);
          // The keys go on from the row they were on.
          if (by === "keys" && focused) await a.focus(focused);
          const pressed = onPress.mock.calls.length > presses;
          presses = onPress.mock.calls.length;
          return pressed;
        };
        /** Scrolls the page by `dy` (down when positive). */
        const scroll = async (dy: number) => {
          if (by === "wheel") await a.wheel(1000, 500, 0, dy);
          else if (by === "touch") {
            await a.touchStart(1000, 600);
            for (let i = 1; i <= 10; i++) await a.touchMove(1000, 600 - (dy * i) / 10, 16);
            await a.wait(200);
            await a.touchEnd(1000, 600 - dy);
          } else for (let i = 0; i < Math.abs(dy) / 400; i++) await a.key(dy > 0 ? "ArrowDown" : "ArrowUp");
          await a.wait(100);
        };
        if (by === "keys") await a.focus(refs.rows[0]!);
        else expect(await shows()).toBe(true);
        // Down: it hides, and a press where it was reaches nothing.
        await scroll(by === "keys" ? 1600 : 600);
        expect(await shows()).toBe(false);
        // A jitter down and up of a few pixels changes nothing.
        if (by === "wheel") {
          await scroll(4);
          await scroll(-4);
          expect(await shows()).toBe(false);
        }
        // Up a little: it comes back.
        await scroll(by === "keys" ? -800 : -100);
        expect(await shows()).toBe(true);
        // Down again, then all the way to the top: it shows.
        await scroll(by === "keys" ? 1600 : 600);
        expect(await shows()).toBe(false);
        await scroll(by === "keys" ? -3200 : -5000);
        expect(await shows()).toBe(true);
        cleanup();
      });

    spec("back: the browser's Back (its button, a phone's Back gesture: popstate) closes an open dialog first and keeps the entry, then goes back a screen", async () => {
      const b = await backApp();
      await b.open();
      await b.closedThenHome(async () => {
        b.browser.back();
        await b.a.wait(50);
      });
      // Forward again: the title, as the browser keeps it.
      b.browser.forward();
      await b.a.wait(50);
      expect(b.url.pathname).toBe("/title/2");
      cleanup();
    });

    spec("back: the mouse's back button closes an open dialog first, then goes back a screen; the browser's own Back for it is held back", async () => {
      const b = await backApp();
      await b.open();
      const prevented: boolean[] = [];
      await b.closedThenHome(async () => {
        const up = Object.assign(new Event("mouseup", { cancelable: true }), { button: 3 });
        (window as unknown as EventTarget).dispatchEvent(up);
        prevented.push(up.defaultPrevented);
        await b.a.wait(10);
        // A browser that went back anyway: that step is undone.
        if (prevented.length === 1) b.browser.back();
        await b.a.wait(50);
      });
      expect(prevented).toEqual([true, true]);
      cleanup();
    });

    spec("back: the desktop's Back shortcut (Alt+Left) closes an open dialog first, then goes back a screen; Left alone moves the focus", async () => {
      const b = await backApp();
      await b.open();
      await b.closedThenHome(async () => {
        expect(b.keyDown("ArrowLeft", 37, { altKey: true }, window as unknown as EventTarget)).toBe(true);
        await b.a.wait(50);
      });
      await b.a.key("ArrowRight");
      await b.a.key("ArrowLeft");
      expect(b.a.focused()).toBe("Card 2");
      cleanup();
    });

    spec("back: on the first screen Back asks before the app exits, the focus on Cancel; Back again or Cancel keeps the app open and gives the focus back; Right then OK on Exit leaves", async () => {
      const exit = vi.fn(() => true);
      const b = await backApp({ exit, confirmExit: () => ({ title: "Thoát", description: "Bạn có chắc muốn thoát?", exit: "Thoát", cancel: "Hủy" }) });
      await b.a.wait(50);
      await b.a.key("ArrowRight");
      expect(b.a.focused()).toBe("Card 2");
      // Back: the question, on Cancel.
      expect(b.keyDown("GoBack", 461)).toBe(true);
      await b.a.wait(50);
      expect(exit).not.toHaveBeenCalled();
      expect(b.a.focused()).toBe("Hủy");
      // Back again closes it: the focus goes back to the card.
      expect(b.keyDown("GoBack", 461)).toBe(true);
      await b.a.wait(300);
      expect(b.a.focused()).toBe("Card 2");
      // Cancel closes it too; Right goes to Exit, and OK on it leaves.
      b.keyDown("Escape", 27);
      await b.a.wait(50);
      expect(b.a.focused()).toBe("Hủy");
      await b.a.key("Enter");
      await b.a.wait(300);
      expect(b.a.focused()).toBe("Card 2");
      expect(exit).not.toHaveBeenCalled();
      b.keyDown("Backspace", 8);
      await b.a.wait(50);
      await b.a.key("ArrowRight");
      expect(b.a.focused()).toBe("Thoát");
      await b.a.key("Enter");
      expect(exit).toHaveBeenCalledTimes(1);
      expect(b.url.pathname).toBe("/");
      cleanup();
    });

    spec("back: the exit question shows where the app can exit (webOS, Tizen); in a browser Back on the first screen goes on to the browser, unasked", async () => {
      const g = globalThis as { webOS?: { platformBack: () => void } };
      const b = await backApp();
      await b.a.wait(50);
      // A browser: no platform to exit to, nothing asks.
      expect(b.keyDown("Escape", 27)).toBe(false);
      await b.a.wait(50);
      expect(b.a.focused()).toBe("Card 1");
      cleanup();
      const platformBack = vi.fn();
      g.webOS = { platformBack };
      try {
        const tv = await backApp();
        await tv.a.wait(50);
        expect(tv.keyDown("GoBack", 461)).toBe(true);
        await tv.a.wait(50);
        expect(tv.a.focused()).toBe("Cancel");
        await tv.a.key("ArrowRight");
        expect(tv.a.focused()).toBe("Exit");
        await tv.a.key("Enter");
        expect(platformBack).toHaveBeenCalledTimes(1);
      } finally {
        delete g.webOS;
      }
      cleanup();
    });

    spec("back: with confirmExit false Back on the first screen calls the navigation's exit at once; when it does not take it the key goes on to the platform", async () => {
      let takes = true;
      const exit = vi.fn(() => takes);
      const b = await backApp({ exit, confirmExit: false });
      await b.a.wait(50);
      expect(b.keyDown("GoBack", 461)).toBe(true);
      expect(exit).toHaveBeenCalledTimes(1);
      takes = false;
      expect(b.keyDown("Escape", 27)).toBe(false);
      expect(exit).toHaveBeenCalledTimes(2);
      expect(b.url.pathname).toBe("/");
      cleanup();
    });

    spec("dialog drag to close: a finger drags the pill down; a short drag springs back, a long one closes and focus goes back", async () => {
      let opener: HostNode | undefined;
      const onOpenChange = vi.fn();
      // Docked at the bottom: the panel spans 560..1360 across and 680..1080 down; its pill row is its top 28.
      const ui = () => (
        <Box width={1920} height={1080}>
          <Dialog
            width={800}
            height={400}
            drag={dragToClose({ touch: true })}
            onOpenChange={onOpenChange}
            trigger={(d) => <Button ref={(n) => (opener = n)} label="Open" width={200} height={100} onPress={d.open} />}
          >
            <Button label="Inside" width={200} height={100} />
          </Dialog>
        </Box>
      );
      const a = await mount(ui, ["overlay", "focusScope", "touch"]);
      await a.focus(opener!);
      await a.key("Enter");
      await a.wait(50);
      expect(a.focused()).toBe("Inside");
      onOpenChange.mockClear();
      await a.touchStart(960, 700);
      await a.touchMove(960, 740);
      await a.wait(100);
      await a.touchMove(960, 740);
      await a.touchEnd(960, 740);
      await a.wait(400);
      expect(onOpenChange).not.toHaveBeenCalled();
      await a.touchStart(960, 700);
      await a.touchMove(960, 800);
      await a.touchMove(960, 1000);
      await a.touchEnd(960, 1000);
      await a.wait(400);
      expect(onOpenChange).toHaveBeenCalledWith(false, "dismiss");
      expect(a.focused()).toBe("Open");
      cleanup();
    });

    spec("dialog drag to close: a quick flick down closes it, though the last move before the finger lifts is a short one; a slow drag as long springs back", async () => {
      const [open, setOpen] = createSignal(true);
      const ui = () => (
        <Box width={1920} height={1080}>
          <Dialog width={800} height={400} open={open()} onOpenChange={setOpen} drag={dragToClose({ touch: true })}>
            <Button label="Inside" width={200} height={100} />
          </Dialog>
        </Box>
      );
      const a = await mount(ui, ["overlay", "focusScope", "touch"]);
      await a.wait(400);
      const swipe = async (ms: number) => {
        await a.touchStart(960, 700);
        for (const by of [40, 80, 118, 120]) await a.touchMove(960, 700 + by, ms / 4);
        await a.touchEnd(960, 820);
        await a.wait(400);
      };
      await swipe(600);
      expect(open()).toBe(true);
      await swipe(60);
      expect(open()).toBe(false);
      cleanup();
    });

    spec("dialog drag to close with the mouse: centered, the mouse drags the pill down; a short drag springs back, a long one closes", async () => {
      let opener: HostNode | undefined;
      const onOpenChange = vi.fn();
      // Centered: the panel spans 560..1360 across and 340..740 down; its pill row is its top 28.
      const ui = () => (
        <Box width={1920} height={1080}>
          <Dialog
            width={800}
            height={400}
            drag={dragToClose({ touch: false, pointer: true })}
            onOpenChange={onOpenChange}
            trigger={(d) => <Button ref={(n) => (opener = n)} label="Open" width={200} height={100} onPress={d.open} />}
          >
            <Button label="Inside" width={200} height={100} />
          </Dialog>
        </Box>
      );
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.focus(opener!);
      await a.key("Enter");
      await a.wait(50);
      expect(a.focused()).toBe("Inside");
      onOpenChange.mockClear();
      await a.mouseMove(960, 360);
      await a.mouseDown(960, 360);
      await a.mouseMove(960, 400);
      await a.wait(100);
      await a.mouseMove(960, 400);
      await a.mouseUp(960, 400);
      await a.wait(400);
      expect(onOpenChange).not.toHaveBeenCalled();
      await a.mouseMove(960, 360);
      await a.mouseDown(960, 360);
      await a.mouseMove(960, 460);
      await a.mouseMove(960, 660);
      await a.mouseUp(960, 660);
      await a.wait(400);
      expect(onOpenChange).toHaveBeenCalledWith(false, "dismiss");
      expect(a.focused()).toBe("Open");
      cleanup();
    });

    spec("styled Dialog with titleAlign=\"center\" centers the title horizontally across the dialog with and without closeButton, and works with dragToClose under zero-radius theme", async () => {
      const zeroRadius = { ...darkTheme, radius: { sm: 0, md: 0, lg: 0, full: 0 } };
      for (const closeButton of [true, false]) {
        const [open, setOpen] = createSignal(true);
        let bodyNode: HostNode | undefined;
        const ui = () => (
          <ThemeProvider theme={zeroRadius}>
            <Box width={1920} height={1080}>
              <StyledDialog
                open={open()}
                onOpenChange={setOpen}
                animated={false}
                width={800}
                title="Settings"
                description="Short note"
                titleAlign="center"
                closeButton={closeButton}
                drag={styledDragToClose({ touch: false, pointer: true })}
              >
                <Button ref={(n) => (bodyNode = n)} label="Inside" width={200} height={60} />
              </StyledDialog>
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["overlay", "focusScope"]);
        await a.wait(50);
        // Walk up from bodyNode to the Panel's root FocusScope: bodyNode -> bodyScope -> panelScope.
        // The body's part holds its FitBody: its box, the clip box, the List, the padding box and the content's scope.
        const bodyScope = [1, 2, 3, 4, 5].reduce((n) => a.host().parentNode!(n)!, a.host().parentNode!(bodyNode!)!);
        const panelScope = a.host().parentNode!(bodyScope)!;
        const headerScope = a.host().childNodes!(panelScope)[0]!;
        const headerBounds = a.host().bounds!(headerScope);
        // The title's row, then the description under it.
        const [titleRow, descPart] = a.host().childNodes!(headerScope);
        const titlePart = a.host().childNodes!(a.host().childNodes!(titleRow!)[closeButton ? 1 : 0]!)[0]!;
        // Each part is a column of lines, each line centered on its own: read the first line.
        const [titleNode, descNode] = [titlePart, descPart!].map((part) => a.host().childNodes!(part)[0]!);
        const titleBounds = a.host().bounds!(titleNode!);
        const descBounds = a.host().bounds!(descNode!);
        const headerCenter = headerBounds.x + headerBounds.width / 2;
        expect(titleBounds.width).toBeGreaterThan(0);
        expect(titleBounds.x + titleBounds.width / 2).toBeCloseTo(headerCenter, 0);
        expect(descBounds.width).toBeGreaterThan(0);
        expect(descBounds.x + descBounds.width / 2).toBeCloseTo(headerCenter, 0);
        // Drag the pill above the header down to close the dialog.
        const pillY = headerBounds.y - 24;
        await a.mouseMove(headerCenter, pillY);
        await a.mouseDown(headerCenter, pillY);
        await a.mouseMove(headerCenter, pillY + 120);
        await a.mouseMove(headerCenter, pillY + 320);
        await a.mouseUp(headerCenter, pillY + 320);
        await a.wait(300);
        expect(open()).toBe(false);
        cleanup();
      }
    });

    spec("a theme with square corners (radius.full 0) draws the drag pill and every round shape square", async () => {
      const square = { ...desktopDarkTheme, radius: { sm: 0, md: 0, lg: 0, full: 0 } };
      for (const theme of [desktopDarkTheme, square]) {
        let root: HostNode | undefined;
        let bodyNode: HostNode | undefined;
        const ui = () => (
          <ThemeProvider theme={theme}>
            <Box ref={(n: HostNode) => (root = n)} width={1920} height={1080} direction="column" gap={16}>
              <StyledSlider label="Volume" defaultValue={40} width={300} />
              <StyledSwitch label="Loop" defaultPressed />
              <StyledProgress value={50} width={300} />
              <StyledBadge>New</StyledBadge>
              <StyledSpinner />
              <StyledDialog open width={560} title="Projects" drag={styledDragToClose({ touch: true })}>
                <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={32} />
              </StyledDialog>
            </Box>
          </ThemeProvider>
        );
        const a = await mount(ui, ["overlay", "focusScope"]);
        await a.wait(50);
        const host = a.host();
        const walk = (n: HostNode): HostNode[] => [n, ...(host.childNodes!(n) ?? []).flatMap(walk)];
        let top = bodyNode!;
        while (host.parentNode!(top)) top = host.parentNode!(top)!;
        const nodes = [...walk(root!), ...walk(top)];
        const pill = nodes.find((n) => host.bounds!(n).width === 36 * 2 || host.bounds!(n).width === 36);
        const radii = nodes.map((n) => a.radius(n));
        if (theme === square) expect(radii.filter((r) => r > 0)).toEqual([]);
        // With round corners the pill keeps its round ends, and the round shapes theirs.
        else expect(radii.some((r) => r > 0)).toBe(true);
        expect(pill).toBeDefined();
        cleanup();
      }
    });

    spec("styled Dialog under desktopDarkTheme uses a slim 36x4 pill close above the title and slides down on drag close", async () => {
      const [open, setOpen] = createSignal(true);
      let bodyNode: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={desktopDarkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog
              open={open()}
              onOpenChange={setOpen}
              width={560}
              title="Inspector"
              drag={styledDragToClose({ touch: false, pointer: true })}
            >
              <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={32} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.wait(50);
      // The body's part holds its FitBody: its box, the clip box, the List, the padding box and the content's scope.
        const bodyScope = [1, 2, 3, 4, 5].reduce((n) => a.host().parentNode!(n)!, a.host().parentNode!(bodyNode!)!);
      const panelScope = a.host().parentNode!(bodyScope)!;
      const contentBox = a.host().parentNode!(panelScope)!;
      const surface = a.host().parentNode!(contentBox)!;
      const [pillStrip] = a.host().childNodes!(surface);
      const [pillBar] = a.host().childNodes!(pillStrip!);
      const surfaceBounds = a.host().bounds!(surface);
      const headerScope = a.host().childNodes!(panelScope)[0]!;
      const headerBounds = a.host().bounds!(headerScope);
      const pillBarBounds = a.host().bounds!(pillBar!);
      const pillStripBounds = a.host().bounds!(pillStrip!);
      expect(pillBarBounds.width).toBe(36);
      expect(pillBarBounds.height).toBe(4);
      // The pill 2 units below the top edge, the header half a unit below the pill: the title sits right under it.
      expect(pillBarBounds.y - surfaceBounds.y).toBe(2 * desktopDarkTheme.spacing.xs);
      expect(headerBounds.y - (pillBarBounds.y + pillBarBounds.height)).toBe(desktopDarkTheme.spacing.xs / 2);
      const cx = pillStripBounds.x + pillStripBounds.width / 2;
      const cy = pillStripBounds.y + pillStripBounds.height / 2;
      await a.mouseMove(cx, cy);
      await a.mouseDown(cx, cy);
      await a.mouseMove(cx, cy + 80);
      await a.mouseMove(cx, cy + 160);
      await a.mouseUp(cx, cy + 160);
      await a.wait(300);
      expect(open()).toBe(false);
      cleanup();
    });

    spec("drag to close: the strip shows grab, grabbing while dragged and grab again once let go; the rest of the dialog keeps its own cursor", async () => {
      const [open, setOpen] = createSignal(true);
      let bodyNode: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={desktopDarkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open={open()} onOpenChange={setOpen} width={560} height={240} title="Unsaved code" closeButton drag={styledDragToClose({ touch: false, pointer: true })}>
              <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={32} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      // `desktop` holds the drag's cursor wherever the mouse goes while it drags.
      const a = await mount(ui, ["overlay", "focusScope", "desktop"]);
      await a.layout();
      const host = a.host();
      // The strip is the surface's first child: the surface is the ancestor of the body 240 high.
      let surface = bodyNode!;
      while (host.bounds!(surface).height !== 240) surface = host.parentNode!(surface)!;
      const p = host.bounds!(host.childNodes!(surface)[0]!);
      const [sx, sy] = [p.x + 40, p.y + p.height / 2];
      await a.mouseMove(sx, sy);
      expect(a.cursor()).toBe("grab");
      // Lower in the dialog, off its controls: not the strip's grab.
      await a.mouseMove(sx, p.y + 200);
      expect(a.cursor()).not.toMatch(/grab/);
      // Dragged a little (not far enough to close): grabbing while it moves, grab again once let go.
      await a.mouseMove(sx, sy);
      await a.mouseDown(sx, sy);
      await a.mouseDrag(sx, sy + 20);
      expect(a.cursor()).toBe("grabbing");
      await a.mouseDrag(sx, sy + 30);
      await a.mouseUp(sx, sy + 30);
      await a.wait(400);
      expect(open()).toBe(true);
      await a.mouseMove(sx, sy + 1);
      expect(a.cursor()).toBe("grab");
      // Away from the dialog: the page's own cursor.
      await a.mouseMove(10, 10);
      expect(a.cursor()).toBe("");
      // A drag ends with no click, so the overlay still holds its press: a click away ends it (and
      // closes the dialog), or the next spec's first click, on a page with no overlay, would end it.
      await a.mouseDown(10, 10);
      await a.mouseUp(10, 10);
      await a.wait(600);
      cleanup();
    });

    spec("pointerTarget: the dialog's title region drags it like its pill (grab, grabbing), a tap there closes nothing, and the header's × keeps its own press and cursor", async () => {
      const [open, setOpen] = createSignal(true);
      let bodyNode: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={desktopDarkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open={open()} onOpenChange={setOpen} width={560} height={240} title="Unsaved code" closeButton drag={styledDragToClose({ touch: false, pointer: true })}>
              <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={32} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "desktop", "pointerTarget"]);
      await a.layout();
      const host = a.host();
      let surface = bodyNode!;
      while (host.bounds!(surface).height !== 240) surface = host.parentNode!(surface)!;
      // The panel's header: the first part of the panel in the box after the pill's strip.
      const header = host.childNodes!(host.childNodes!(host.childNodes!(surface)[1]!)[0]!)[0]!;
      const close = host.childNodes!(host.childNodes!(header)[0]!).at(-1)!;
      const h = host.bounds!(header);
      const x = host.bounds!(close);
      const [tx, ty] = [h.x + 40, h.y + h.height / 2];
      const top = a.drawn(surface).y;
      await a.mouseMove(tx, ty);
      expect(a.cursor()).toBe("grab");
      expect(a.hovered(close)).toBe(false);
      await a.mouseMove(x.x + x.width / 2, x.y + x.height / 2);
      expect(a.cursor()).toBe("pointer");
      // A short drag on the title: the panel follows, grabbing, and springs back once let go.
      await a.mouseMove(tx, ty);
      await a.mouseDown(tx, ty);
      await a.mouseDrag(tx, ty + 20);
      await a.mouseDrag(tx, ty + 30);
      expect(a.cursor()).toBe("grabbing");
      expect(a.drawn(surface).y).toBeGreaterThan(top + 20);
      await a.mouseUp(tx, ty + 30);
      await a.wait(400);
      expect(open()).toBe(true);
      expect(a.drawn(surface).y).toBe(top);
      await a.mouseMove(tx, ty + 1);
      expect(a.cursor()).toBe("grab");
      // A tap on the title closes nothing; a drag past the distance closes it.
      await a.mouseDown(tx, ty);
      await a.mouseUp(tx, ty);
      await a.wait(400);
      expect(open()).toBe(true);
      await a.mouseDown(tx, ty);
      for (let dy = 20; dy <= 200; dy += 20) await a.mouseDrag(tx, ty + dy);
      await a.mouseUp(tx, ty + 200);
      await a.wait(400);
      expect(open()).toBe(false);
      cleanup();
    });

    spec("pointerTarget: an elastic sheet's scrim fades as its title is dragged down and comes back with it; upwards it gives a little, never more than what lies past the stage's edge", async () => {
      const [open, setOpen] = createSignal(true);
      let bodyNode: HostNode | undefined;
      const said: number[] = [];
      const drag = styledDragToClose({ touch: true, elastic: true, onScrim: (left) => said.push(left) });
      const ui = () => (
        <ThemeProvider theme={darkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open={open()} onOpenChange={setOpen} animated={false} title="Settings" closeButton drag={drag}>
              <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={300} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "pointerTarget", "scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.wait(600);
      const host = a.host();
      let surface = bodyNode!;
      while (host.bounds!(surface).width !== 1920) surface = host.parentNode!(surface)!;
      const top = a.drawn(surface).y;
      const height = host.bounds!(surface).height;
      const header = host.bounds!(host.childNodes!(host.childNodes!(host.childNodes!(surface)[1]!)[0]!)[0]!);
      const ty = header.y + header.height / 2;
      await a.touchStart(400, ty);
      await a.touchMove(400, ty - 400, 100);
      const up = a.drawn(surface).y;
      expect(up).toBeLessThan(top);
      expect(top - up).toBeLessThanOrEqual(darkTheme.radius.lg);
      await a.touchMove(400, ty + height / 4, 100);
      expect(a.drawn(surface).y).toBeCloseTo(top + height / 4, 0);
      expect(said.at(-1)).toBeCloseTo(0.75, 1);
      await a.touchMove(400, ty + 20, 200);
      await a.wait(200);
      await a.touchEnd(400, ty + 20);
      await a.wait(400);
      expect([open(), a.drawn(surface).y, said.at(-1)]).toEqual([true, top, 1]);
      await a.touchStart(400, ty);
      await a.touchMove(400, ty + 150, 100);
      await a.touchMove(400, ty + 300, 100);
      await a.touchEnd(400, ty + 300);
      await a.wait(400);
      expect(open()).toBe(false);
      cleanup();
    });

    spec("pointerTarget: a press on the ×, in the dialog's title region, is the ×'s: it closes the dialog and drags nothing", async () => {
      const [open, setOpen] = createSignal(true);
      let bodyNode: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={desktopDarkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open={open()} onOpenChange={setOpen} width={560} height={240} title="Unsaved code" closeButton drag={styledDragToClose({ touch: false, pointer: true })}>
              <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={32} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "desktop", "pointerTarget"]);
      await a.layout();
      const host = a.host();
      let surface = bodyNode!;
      while (host.bounds!(surface).height !== 240) surface = host.parentNode!(surface)!;
      const header = host.childNodes!(host.childNodes!(host.childNodes!(surface)[1]!)[0]!)[0]!;
      const x = host.bounds!(host.childNodes!(host.childNodes!(header)[0]!).at(-1)!);
      const top = a.drawn(surface).y;
      const [cx, cy] = [x.x + x.width / 2, x.y + x.height / 2];
      await a.mouseMove(cx, cy);
      await a.mouseDown(cx, cy);
      await a.mouseDrag(cx, cy + 4);
      expect(a.drawn(surface).y).toBe(top);
      await a.mouseUp(cx, cy + 4);
      await a.wait(400);
      expect(open()).toBe(false);
      cleanup();
    });

    spec("pointerTarget: a finger's tap in the title region beside the × presses the ×, and drags nothing", async () => {
      const [open, setOpen] = createSignal(true);
      let bodyNode: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={desktopDarkTheme}>
          <Box width={1920} height={1080}>
            <StyledDialog open={open()} onOpenChange={setOpen} width={560} height={240} title="Unsaved code" closeButton drag={styledDragToClose({ touch: false, pointer: true })}>
              <Button ref={(n) => (bodyNode = n)} label="Inside" width={120} height={32} />
            </StyledDialog>
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope", "desktop", "pointerTarget", "scroll", "dragScroll", "touch"]);
      await a.layout();
      const host = a.host();
      let surface = bodyNode!;
      while (host.bounds!(surface).height !== 240) surface = host.parentNode!(surface)!;
      const header = host.childNodes!(host.childNodes!(host.childNodes!(surface)[1]!)[0]!)[0]!;
      const x = host.bounds!(host.childNodes!(host.childNodes!(header)[0]!).at(-1)!);
      // 8 pixels left of the ×, in the title region the pointer target drags.
      const [tx, ty] = [x.x - 8, x.y + x.height / 2];
      await a.touchStart(tx, ty);
      await a.touchEnd(tx, ty);
      await a.wait(400);
      expect(open()).toBe(false);
      cleanup();
    });

    spec("gestures: a finger's swipe turns a Picture Viewer's picture and a short one springs back; two fingers pinch it; a tap on its close button closes it", async () => {
      const [index, setIndex] = createSignal(0);
      const zooms: number[] = [];
      let closed = 0;
      const pictures = [0, 1, 2].map((i) => ({ src: `p${i}.jpg`, width: 1280, height: 720 }));
      const ui = () => (
        <Box width={1920} height={1080}>
          <PictureViewer pictures={pictures} width={1920} height={1080} index={index()} onIndexChange={setIndex} onZoomChange={(z) => zooms.push(z)} onClose={() => closed++} autofocus />
        </Box>
      );
      const a = await mount(ui, ["gestures", "motion"]);
      await a.layout();
      // The remote's keys as before.
      await a.key("ArrowRight");
      expect(index()).toBe(1);
      await a.key("ArrowLeft");
      expect(index()).toBe(0);
      // A short swipe springs back.
      await a.touchStart(1200, 500);
      for (const x of [1150, 1100, 1050, 1000]) await a.touchMove(x, 500);
      await a.wait(100);
      await a.touchEnd(1000, 500);
      await a.wait(400);
      expect(index()).toBe(0);
      // Past a third of the width it turns; nothing under it is pressed and no list moves.
      await a.touchStart(1600, 500);
      for (const x of [1500, 1350, 1200, 1050, 900, 800]) await a.touchMove(x, 500, 16);
      await a.touchEnd(800, 500);
      await a.wait(400);
      expect(index()).toBe(1);
      // Two fingers apart: it zooms in about them.
      await a.touchStart(900, 500, 1);
      await a.touchStart(1020, 500, 2);
      for (let d = 1; d <= 6; d++) {
        await a.touchMove(900 - 20 * d, 500, 0, 1);
        await a.touchMove(1020 + 20 * d, 500, 16, 2);
      }
      await a.wait(64);
      await a.touchEnd(1140, 500, 2);
      await a.touchEnd(780, 500, 1);
      await a.wait(400);
      expect(Math.max(...zooms)).toBeGreaterThan(2);
      expect(index()).toBe(1);
      // The close button shows to the finger, and a tap on it is its own.
      await a.touchStart(1920 - 64 - 12, 64 + 12);
      await a.touchEnd(1920 - 64 - 12, 64 + 12);
      await a.wait(100);
      expect(closed).toBe(1);
      cleanup();
    });

    spec("gestures: a finger whose lift the page never heard leaves the target free: the next finger elsewhere scrolls and taps as before", async () => {
      const heard: string[] = [];
      let page: HostNode | undefined;
      let pressed = 0;
      const Pad = () => {
        const host = useHost();
        let off: (() => void) | undefined;
        onCleanup(() => off?.());
        return (
          <Box
            width={1920}
            height={400}
            ref={(n: HostNode) => (off = host.gestureTarget?.(n, { onDown: () => (heard.push("down"), true), onUp: (_p, canceled) => void heard.push(canceled ? "canceled" : "up") }))}
          />
        );
      };
      const ui = () => (
        <Box width={1920} height={1080}>
          <Pad />
          <Box y={400} width={1920} height={680} clip>
            <List ref={(n) => (page = n)} orientation="vertical" gap={0} width={1920} height={4000} scroll="edge">
              {Array.from({ length: 10 }, (_, i) => (
                <Button label={`Row ${i}`} width={1920} height={400} onPress={() => pressed++} />
              ))}
            </List>
          </Box>
        </Box>
      );
      const a = await mount(ui, ["gestures", "scroll", "dragScroll", "touch", "motion"]);
      await a.layout();
      const m = metricsOf(a, page!);
      await a.touchStart(900, 200, 1);
      await a.touchMove(900, 180, 16, 1);
      await a.touchLost(1);
      await a.touchStart(900, 1000, 2);
      for (let i = 1; i <= 5; i++) await a.touchMove(900, 1000 - i * 40, 16, 2);
      await a.wait(200);
      await a.touchEnd(900, 800, 2);
      expect(heard).toEqual(["down", "canceled"]);
      expect(m.get().offset).toBeGreaterThan(180);
      await a.touchStart(900, 900, 3);
      await a.touchEnd(900, 900, 3);
      expect(pressed).toBe(1);
      cleanup();
    });

    spec("gestures: the mouse drags a Picture Viewer's picture to the next, a double click zooms in and out, and Ctrl and the wheel zoom", async () => {
      const [index, setIndex] = createSignal(0);
      let zoom = 1;
      const pictures = [0, 1, 2].map((i) => ({ src: `p${i}.jpg`, width: 1280, height: 720 }));
      const ui = () => (
        <Box width={1920} height={1080}>
          <PictureViewer pictures={pictures} width={1920} height={1080} index={index()} onIndexChange={setIndex} onZoomChange={(z) => (zoom = z)} autofocus />
        </Box>
      );
      const a = await mount(ui, ["gestures", "motion"]);
      await a.layout();
      await a.mouseDown(1500, 500);
      for (const x of [1400, 1200, 1000, 800]) await a.mouseDrag(x, 500);
      await a.mouseUp(800, 500);
      await a.wait(400);
      expect(index()).toBe(1);
      await a.doubleClick(1300, 500);
      await a.wait(400);
      expect(zoom).toBeCloseTo(2.5, 1);
      await a.doubleClick(1300, 500);
      await a.wait(400);
      expect(zoom).toBe(1);
      await a.wheel(960, 500, 0, -80, { ctrl: true });
      expect(zoom).toBeGreaterThan(1.5);
      expect(index()).toBe(1);
      cleanup();
    });

    spec("gestures: with wheelZoom a Picture Viewer's plain wheel zooms about the pointer, eased, and never turns the picture", async () => {
      const [index, setIndex] = createSignal(1);
      let zoom = 1;
      const pictures = [0, 1, 2].map((i) => ({ src: `p${i}.jpg`, width: 1280, height: 720 }));
      const ui = () => (
        <Box width={1920} height={1080}>
          <PictureViewer pictures={pictures} width={1920} height={1080} index={index()} onIndexChange={setIndex} onZoomChange={(z) => (zoom = z)} defaultInput="mouse" wheelZoom maxZoom={3} autofocus />
        </Box>
      );
      const a = await mount(ui, ["gestures", "motion"]);
      await a.layout();
      for (let i = 0; i < 3; i++) await a.wheel(1300, 400, 0, -100);
      await a.wait(400);
      expect(zoom).toBeCloseTo(Math.exp(0.75), 1);
      for (let i = 0; i < 20; i++) await a.wheel(1300, 400, 0, -100);
      await a.wait(400);
      expect(zoom).toBeCloseTo(3, 2);
      for (let i = 0; i < 30; i++) await a.wheel(1300, 400, 0, 100);
      await a.wait(400);
      expect(zoom).toBe(1);
      // A sideways wheel at rest turns nothing either.
      await a.wheel(960, 500, 300, 0);
      await a.wait(400);
      expect(index()).toBe(1);
      cleanup();
    });

    spec("gestures: the wheel over a target is the target's, even over a list that scrolls the same way; beside it the list scrolls", async () => {
      const onWheel = vi.fn(() => true);
      const refs = { list: undefined as HostNode | undefined };
      const Target = () => {
        const host = useHost();
        return <Box ref={(n: HostNode) => host.gestureTarget?.(n, { onDown: () => false, onWheel })} width={1800} height={400} />;
      };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
            {/* The target in the first row's place, the rows after it. */}
            <Target />
            {[1, 2, 3, 4].map((i) => (
              <Button label={`Row ${i}`} y={i * 400} width={1800} height={400} />
            ))}
          </List>
          {/* A bar makes the list scroll by pixels under the wheel, as a page with its scroll bar does. */}
          <ScrollBar target={() => refs.list} x={1904} y={0} height={1080} show="always" />
        </Box>
      );
      const a = await mount(ui, ["gestures", "scroll"]);
      await a.layout();
      const m = metricsOf(a, refs.list!);
      await a.wheel(600, 200, 0, 100);
      await a.wait(400);
      expect(onWheel).toHaveBeenCalledTimes(1);
      expect(m.get().offset).toBeCloseTo(0, 0);
      await a.wheel(600, 600, 0, 100);
      await a.wait(400);
      expect(onWheel).toHaveBeenCalledTimes(1);
      expect(m.get().offset).toBeGreaterThan(0);
      m.stop();
      cleanup();
    });

    spec("a menu's item under the mouse shows its hover look and the pointer cursor; the focus stays put", async () => {
      // An item's content by its label: the last drawn (the menu draws its items again as it opens).
      const inner = new Map<string, HostNode>();
      const ui = () => (
        <ThemeProvider theme={desktopDarkTheme}>
          <Box width={1920} height={1080}>
            <StyledMenu
              open
              x={400}
              y={300}
              width={200}
              label="Layer"
              onClose={() => {}}
              items={[{ label: "Hide" }, { label: "Delete", destructive: true }]}
              item={(item) => <Box ref={(n) => inner.set(item.label, n)} width={120} height={20} />}
            />
          </Box>
        </ThemeProvider>
      );
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.layout();
      const host = a.host();
      const [hide, del] = ["Hide", "Delete"].map((label) => host.parentNode!(inner.get(label)!)!);
      const b = host.bounds!(del!);
      await a.mouseMove(b.x + b.width / 2, b.y + b.height / 2);
      expect(a.hovered(del!)).toBe(true);
      expect(a.hovered(hide!)).toBe(false);
      expect(a.cursor()).toBe("pointer");
      expect(a.focused()).toBe("Hide");
      cleanup();
    });

    spec("focus-visible: the mouse hides the focus look and keeps the focus; a key shows it again and moves on", async () => {
      const { refs, ui } = page();
      const a = await mount(ui, ["focusVisible"]);
      await a.focus(refs.rows[0]!);
      expect(a.focusLook(refs.rows[0]!)).toBe(true);
      await a.mouseMove(1500, 900);
      expect(a.focused()).toBe("Row 0");
      expect(a.focusLook(refs.rows[0]!)).toBe(false);
      expect(a.host().focusVisible!()).toBe(false);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 1");
      expect(a.focusLook(refs.rows[1]!)).toBe(true);
      expect(a.host().focusVisible!()).toBe(true);
      cleanup();
    });

    spec("focus-visible started from the pointer: the focus given at start shows no look until a key, which shows it and moves on", async () => {
      const refs: HostNode[] = [];
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
            {[0, 1, 2].map((i) => (
              <Button ref={(n) => (refs[i] = n)} label={`Row ${i}`} y={i * 400} width={1800} height={400} autofocus={i === 0} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["focusVisiblePointer"]);
      // The first frame: the focus is given, its look is not.
      expect(a.focused()).toBe("Row 0");
      expect(a.focusLook(refs[0]!)).toBe(false);
      expect(a.host().focusVisible!()).toBe(false);
      await a.layout();
      expect(a.focusLook(refs[0]!)).toBe(false);
      // Focus given later without a key (a screen that opens, a language or theme switch) lands without it too.
      await a.focus(refs[1]!);
      expect(a.focusLook(refs[1]!)).toBe(false);
      // A modifier alone keeps the pointer's mode; a real key shows the look and moves on.
      await a.key("Shift");
      expect(a.focusLook(refs[1]!)).toBe(false);
      await a.key("ArrowDown");
      const now = refs[Number(a.focused()!.slice(4))]!;
      expect(now).not.toBe(refs[0]);
      expect(a.focusLook(now)).toBe(true);
      expect(a.host().focusVisible!()).toBe(true);
      cleanup();
    });

    spec("without focus-visible, the mouse leaves the focus look on", async () => {
      const { refs, ui } = page();
      const a = await mount(ui);
      await a.focus(refs.rows[0]!);
      await a.mouseMove(1500, 900);
      expect(a.focusLook(refs.rows[0]!)).toBe(true);
      cleanup();
    });

    spec("a key into a rail the wheel scrolled focuses the card it remembered, scrolled to where keys rest it", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.cards[0]![0]!);
      await a.mouseMove(960, 600);
      await a.wheel(960, 600, 1200, 0);
      expect(a.host().view!(refs.cards[1]![0]!, "horizontal").start).toBeCloseTo(1200, 0);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Card 1.0");
      expect(a.host().view!(refs.cards[1]![0]!, "horizontal").start).toBeCloseTo(0, 0);
      cleanup();
    });

    spec("nearestVisible: the key focuses the card that shows nearest the focus, and the rail stays where the wheel left it", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "nearestVisible"]);
      await a.focus(refs.cards[0]![0]!);
      await a.mouseMove(960, 600);
      await a.wheel(960, 600, 1200, 0);
      await a.key("ArrowDown");
      // Cards 3 to 5 show in full; card 3 is the nearest to card 0 above.
      expect(a.focused()).toBe("Card 1.3");
      const v = a.host().view!(refs.cards[1]![3]!, "horizontal");
      expect(v.start).toBeCloseTo(-300, 0);
      expect(v.end).toBeCloseTo(1620, 0);
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Card 1.4");
      cleanup();
    });

    spec("nearestVisible: an arrow from a row the wheel scrolled out of view focuses the nearest row that shows in full", async () => {
      const { refs, ui } = page();
      const a = await mount(ui, ["scroll", "nearestVisible"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.mouseMove(600, 300);
      await a.wheel(600, 300, 0, 900);
      await a.key("ArrowDown");
      // Rows 3 (1200 - 900 = 300) shows in full; row 2 is cut at the top.
      expect(a.focused()).toBe("Row 3");
      expect(m.get().offset).toBeCloseTo(900, 0);
      m.stop();
      cleanup();
    });

    /** Whether a 400-wide card shows in full along its rail. */
    const fullyShown = (a: FeatureApp, card: HostNode) => {
      const v = a.host().view!(card, "horizontal");
      return v.start <= 0.5 && v.end >= 399.5;
    };

    spec("nearestVisible: an arrow along a rail the wheel scrolled lands on the card that shows in full nearest the focus, and the rail stays", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "nearestVisible"]);
      await a.focus(refs.cards[0]![0]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      await a.mouseMove(960, 200);
      await a.wheel(960, 200, 1200, 0);
      expect(m.get().offset).toBeCloseTo(1200, 0);
      // Card 0 went off to the left; cards 3 to 5 show in full, and card 3 is the nearest. The key
      // lands there and goes no further, and the rail stays where the wheel left it.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Card 0.3");
      expect(m.get().offset).toBeCloseTo(1200, 0);
      // The next key moves on from there, as keys always do.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Card 0.4");
      m.stop();
      cleanup();
    });

    spec("nearestVisible: an arrow against the way the wheel scrolled lands on what shows too", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "nearestVisible"]);
      await a.focus(refs.cards[0]![7]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      const end = m.get().offset;
      await a.mouseMove(960, 200);
      await a.wheel(960, 200, -1500, 0);
      expect(m.get().offset).toBeCloseTo(end - 1500, 0);
      // Card 7 went off to the right: the last card in full is the nearest.
      await a.key("ArrowLeft");
      const shown = a.focused()!;
      const i = Number(shown.split(".")[1]);
      expect(i).toBeLessThan(7);
      expect(fullyShown(a, refs.cards[0]![i]!)).toBe(true);
      expect(fullyShown(a, refs.cards[0]![i + 1]!)).toBe(false);
      expect(m.get().offset).toBeCloseTo(end - 1500, 0);
      m.stop();
      cleanup();
    });

    spec("nearestVisible: an arrow along a rail a drag scrolled lands on what shows, and the rail stays", async () => {
      const { refs, ui } = rails(true);
      const a = await mount(ui, ["scroll", "dragScroll", "nearestVisible"]);
      await a.focus(refs.cards[0]![0]!);
      const m = metricsOf(a, refs.lists[0]!, "horizontal");
      await a.mouseDown(1600, 200);
      await a.mouseDrag(1500, 200);
      await a.mouseDrag(1000, 200);
      await a.mouseDrag(600, 200);
      await a.mouseUp(600, 200);
      await a.wait(1000);
      expect(a.focused()).toBe("Card 0.0");
      const offset = m.get().offset;
      expect(offset).toBeGreaterThan(700);
      await a.key("ArrowRight");
      const i = Number(a.focused()!.split(".")[1]);
      expect(i).toBeGreaterThan(0);
      expect(fullyShown(a, refs.cards[0]![i]!)).toBe(true);
      expect(fullyShown(a, refs.cards[0]![i - 1]!)).toBe(false);
      expect(m.get().offset).toBeCloseTo(offset, 0);
      m.stop();
      cleanup();
    });

    spec("nearestVisible: with the focused card still in full view after the wheel, keys move as they always do", async () => {
      const { refs, ui } = rails();
      const a = await mount(ui, ["scroll", "nearestVisible"]);
      await a.focus(refs.cards[0]![1]!);
      await a.mouseMove(960, 200);
      await a.wheel(960, 200, 300, 0);
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Card 0.2");
      await a.key("ArrowDown");
      expect(a.focused()).toMatch(/^Card 1\./);
      cleanup();
    });

    spec("nearestVisible: an arrow in a Card Grid the wheel scrolled lands on the row that shows in full, in the focus's column", async () => {
      const items = Array.from({ length: 80 }, (_, i) => ({ id: `g${i}`, title: `G ${i}` }));
      let grid: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <CardGrid x={64} y={40} width={1792} height={760} columns={4} variant="landscape" autofocus items={items} scrollBar={scrollBar()} ref={(n: HostNode) => (grid = n)} />
        </Box>
      );
      const a = await mount(ui, ["scroll", "nearestVisible", "focusScope", "overlay"]);
      await a.layout();
      await a.wait(400);
      await a.key("ArrowRight");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("G 2");
      const offset = () => a.host().listState!(grid!)!.offset;
      await a.mouseMove(600, 500);
      await a.wheel(600, 500, 0, 1500);
      await a.layout();
      const wheeled = offset();
      expect(wheeled).toBeGreaterThan(1000);
      await a.key("ArrowLeft");
      await a.layout();
      // The first row that shows in full, in column 2; the rows stay where the wheel left them.
      const focused = Number(a.focused()!.split(" ")[1]);
      expect(focused % 4).toBe(2);
      expect(focused).toBeGreaterThan(4);
      const card = a.host().bounds!(a.host().activeNode!()!);
      const clip = a.host().bounds!(a.host().parentNode!(grid!)!);
      expect(card.y).toBeGreaterThanOrEqual(clip.y - 0.5);
      expect(card.y + card.height).toBeLessThanOrEqual(clip.y + clip.height + 0.5);
      expect(offset()).toBeCloseTo(wheeled, 0);
      await a.key("ArrowLeft");
      expect(a.focused()).toBe(`G ${focused - 1}`);
      cleanup();
    });

    spec("focus given with instant places the lists at once, with no scroll animation", async () => {
      const { refs, ui } = page();
      const a = await mount(ui, ["scroll"]);
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      a.host().focus(refs.rows[4]!, { instant: true });
      await a.wait(20);
      expect(a.focused()).toBe("Row 4");
      expect(m.get().offset).toBeCloseTo(920, 0);
      m.stop();
      cleanup();
    });

    spec("a focused node taken off the stage leaves nothing focused: activeNode is null", async () => {
      const [shown, setShown] = createSignal(true);
      let button: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <Show when={shown()}>
            <Button ref={(n) => (button = n)} label="Gone" width={200} height={100} />
          </Show>
          <Button label="Stays" y={200} width={200} height={100} />
        </Box>
      );
      const a = await mount(ui, ["overlay", "focusScope"]);
      await a.focus(button!);
      expect(a.focused()).toBe("Gone");
      setShown(false);
      await a.wait(50);
      expect(a.host().activeNode!()).toBeNull();
      expect(a.focused()).toBeUndefined();
      cleanup();
    });

    /**
     * A row of ten 200-wide items, 20 apart (2180 long), with `fixedFocus` at its second place, in a
     * 1000-wide clipping box (1180 to scroll), above a button; with a bar that drags, for the pointer.
     */
    const fixedRow = (pastEnd?: boolean) => {
      const refs = { list: undefined as HostNode | undefined, items: [] as HostNode[], below: undefined as HostNode | undefined };
      const places: (FocusPlace | null)[] = [];
      // A plain signal, as an app keeps the place for its mask: the adapter calls outside any owner.
      const [shown, setShown] = createSignal<FocusPlace | null>(null);
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" gap={100} width={1920} height={1080} scroll="none">
            <Box width={1000} height={200} clip>
              <List ref={(n) => (refs.list = n)} gap={20} height={200} fixedFocus={1} scrollPastEnd={pastEnd} onFocusPlace={(p) => (places.push(p), setShown(p))}>
                {Array.from({ length: 10 }, (_, i) => (
                  <Button ref={(n) => (refs.items[i] = n)} label={`Item ${i}`} width={200} height={200} />
                ))}
              </List>
              <ScrollBar target={() => refs.list} orientation="horizontal" y={184} width={1000} drag />
            </Box>
            <Button ref={(n) => (refs.below = n)} label="Below" width={200} height={80} />
          </List>
        </Box>
      );
      return { refs, places, ui, shown, last: () => places[places.length - 1] };
    };

    spec("fixedFocus: the focus holds its place while the row scrolls under it, and moves only at the row's ends", async () => {
      const { refs, places, ui, shown, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(last()).toMatchObject({ x: 0, y: 0, width: 200, height: 200 });
      expect(shown()).toMatchObject({ x: 0 });
      // To its place: the focus moves, the row does not.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 1");
      expect(last()).toMatchObject({ x: 220, instant: false });
      expect(shown()).toMatchObject({ x: 220 });
      expect(m.get().offset).toBeCloseTo(0, 0);
      // Past it: the row scrolls one item each key, and the place stays.
      for (let i = 2; i <= 6; i++) {
        const before = places.length;
        await a.key("ArrowRight");
        expect(a.focused()).toBe(`Item ${i}`);
        expect(m.get().offset).toBeCloseTo((i - 1) * 220, 0);
        for (const place of places.slice(before)) expect(place).toMatchObject({ x: 220, width: 200 });
      }
      // At the end the row cannot scroll further: the focus moves on along it.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 7");
      expect(m.get().offset).toBeCloseTo(1180, 0);
      expect(last()).toMatchObject({ x: 7 * 220 - 1180, instant: false });
      await a.key("ArrowRight");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 9");
      expect(last()!.x).toBeCloseTo(9 * 220 - 1180, 0);
      // Back to the start: the place again, then the focus moves to the first item.
      for (let i = 0; i < 9; i++) await a.key("ArrowLeft");
      expect(a.focused()).toBe("Item 0");
      expect(m.get().offset).toBeCloseTo(0, 0);
      expect(last()).toMatchObject({ x: 0 });
      cleanup();
    });

    spec("fixedFocus: focus entering the row is brought to its place, leaving it reports none, and focus given at once is instant", async () => {
      const { refs, ui, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll", "focusScope"]);
      await a.layout();
      await a.focus(refs.items[4]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      // Given from outside, the focus lands at the row's place.
      expect(a.focused()).toBe("Item 4");
      expect(m.get().offset).toBeCloseTo(3 * 220, 0);
      expect(last()).toMatchObject({ x: 220 });
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Below");
      expect(last()).toBeNull();
      // A key back into the row enters on its remembered item, at its place.
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Item 4");
      expect(last()).toMatchObject({ x: 220 });
      // Focus given at once (Back): the row is placed and the place is reported as instant.
      await a.key("ArrowDown");
      a.host().focus(refs.items[8]!, { instant: true });
      await a.wait(20);
      expect(a.focused()).toBe("Item 8");
      expect(m.get().offset).toBeCloseTo(1180, 0);
      expect(last()).toMatchObject({ x: 8 * 220 - 1180, instant: true });
      cleanup();
    });

    spec("fixedFocus: the wheel and a drag scroll the row under the focus; the next key brings it back to its place", async () => {
      const { refs, ui, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll", "dragScroll"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      for (let i = 0; i < 3; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 3");
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(m.get().offset).toBeCloseTo(440, 0);
      // The wheel scrolls the row and keeps the focus; the place follows the focused item at once.
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 300, 0);
      expect(a.focused()).toBe("Item 3");
      expect(m.get().offset).toBeCloseTo(740, 0);
      await a.wait(20);
      expect(last()).toMatchObject({ x: 660 - 740, instant: true });
      // The next key goes on from the focused item, back at the place.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 4");
      expect(m.get().offset).toBeCloseTo(660, 0);
      expect(last()).toMatchObject({ x: 220 });
      // A drag moves the row and presses nothing; the next key puts the focus back at its place.
      await a.mouseDown(600, 100);
      await a.mouseDrag(500, 100);
      await a.mouseDrag(300, 100);
      await a.mouseUp(300, 100);
      await a.wait(1000);
      expect(a.focused()).toBe("Item 4");
      expect(m.get().offset).toBeGreaterThan(700);
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Item 3");
      expect(m.get().offset).toBeCloseTo(440, 0);
      expect(last()).toMatchObject({ x: 220 });
      cleanup();
    });

    spec("fixedFocus: a layer that closes gives the focus back where it shows: a row the wheel scrolled stays, and the next key brings it back to its place", async () => {
      const { refs, ui, last } = fixedRow();
      const [open, setOpen] = createSignal(false);
      const app = () => (
        <Box width={1920} height={1080}>
          {ui()}
          <Show when={open()}>
            <Layer x={0} y={0} width={1920} height={1080} trap onBack={() => setOpen(false)}>
              <Button label="Close" width={200} height={100} />
            </Layer>
          </Show>
        </Box>
      );
      const a = await mount(app, ["fixedFocus", "scroll", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      for (let i = 0; i < 3; i++) await a.key("ArrowRight");
      const m = metricsOf(a, refs.list!, "horizontal");
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 300, 0);
      await a.wait(20);
      expect(a.focused()).toBe("Item 3");
      expect(m.get().offset).toBeCloseTo(740, 0);
      // A layer opens over the row (Item 3 holds the focus) and Back closes it.
      setOpen(true);
      await a.wait(20);
      expect(a.focused()).toBe("Close");
      await a.key("Escape");
      await a.wait(400);
      // Item 3 has the focus where it shows: the row is not brought back to its place, and the place reported is the item's.
      expect(a.focused()).toBe("Item 3");
      expect(m.get().offset).toBeCloseTo(740, 0);
      expect(last()).toMatchObject({ x: 660 - 740 });
      // The next key goes on from it, back at the place.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 4");
      expect(m.get().offset).toBeCloseTo(660, 0);
      cleanup();
    });

    spec("fixedFocus: a click or a tap focuses an item where it shows: the row stays and the mask goes to it; the next key brings the focus back to the place", async () => {
      const { refs, ui, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      // Item 3 shows at 660: the click focuses it there, and the row does not move.
      await a.mouseMove(700, 100);
      await a.mouseDown(700, 100);
      await a.mouseUp(700, 100);
      expect(a.focused()).toBe("Item 3");
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(0, 0);
      expect(last()).toMatchObject({ x: 660 });
      // Item 4 (880 to 1080) is cut by the row's clip box: a tap focuses it, and the row stays.
      await a.touchStart(950, 100);
      await a.touchEnd(950, 100);
      expect(a.focused()).toBe("Item 4");
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(0, 0);
      expect(last()).toMatchObject({ x: 880 });
      // A key: Item 5 comes to the place, as before.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 5");
      await a.wait(1000);
      expect(m.get().offset).toBeCloseTo(4 * 220, 0);
      expect(last()).toMatchObject({ x: 220 });
      cleanup();
    });

    spec("scrollPastEnd: the focus keeps its place to the row's last item, and the row scrolls past its end", async () => {
      const { refs, places, ui, last } = fixedRow(true);
      const a = await mount(ui, ["scrollPastEnd", "scroll"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 1");
      expect(m.get().offset).toBeCloseTo(0, 0);
      // Every key on to the last item moves the row by one item; the place never moves.
      const before = places.length;
      for (let i = 2; i <= 9; i++) {
        await a.key("ArrowRight");
        expect(a.focused()).toBe(`Item ${i}`);
        expect(m.get().offset).toBeCloseTo((i - 1) * 220, 0);
      }
      for (const place of places.slice(before)) expect(place).toMatchObject({ x: 220, width: 200 });
      // Past its natural end (1180): the last item sits at the place, with empty space after it.
      expect(m.get().offset).toBeCloseTo(1760, 0);
      expect(a.host().listState!(refs.list!)!.max).toBeCloseTo(1760, 0);
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 9");
      // Back: the row scrolls back under the place; only at the start does the focus move.
      for (let i = 8; i >= 1; i--) {
        await a.key("ArrowLeft");
        expect(m.get().offset).toBeCloseTo((i - 1) * 220, 0);
        expect(last()).toMatchObject({ x: 220 });
      }
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Item 0");
      expect(last()).toMatchObject({ x: 0 });
      cleanup();
    });

    spec("scrollPastEnd: focus entering the row, or given at once, lands at its place at the row's end too", async () => {
      const { refs, ui, last } = fixedRow(true);
      const a = await mount(ui, ["scrollPastEnd", "scroll", "focusScope"]);
      await a.layout();
      await a.focus(refs.items[9]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(a.focused()).toBe("Item 9");
      expect(m.get().offset).toBeCloseTo(8 * 220, 0);
      expect(last()).toMatchObject({ x: 220 });
      await a.key("ArrowDown");
      expect(last()).toBeNull();
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Item 9");
      expect(last()).toMatchObject({ x: 220 });
      await a.key("ArrowDown");
      a.host().focus(refs.items[8]!, { instant: true });
      await a.wait(20);
      expect(a.focused()).toBe("Item 8");
      expect(m.get().offset).toBeCloseTo(7 * 220, 0);
      expect(last()).toMatchObject({ x: 220, instant: true });
      cleanup();
    });

    spec("scrollPastEnd: the wheel, a drag, a swipe's glide and the bar stop at the row's own end, the last item against it; only the keys run past it", async () => {
      const { refs, ui, last } = fixedRow(true);
      const a = await mount(ui, ["scrollPastEnd", "scroll", "dragScroll", "touch"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      // The row's own end: item 9 (1980 to 2180) against the clip box's end (1000).
      const end = 2180 - 1000;
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 300, 0);
      expect(m.get().offset).toBeCloseTo(300, 0);
      await a.wheel(500, 100, 5000, 0);
      expect(m.get().offset).toBeCloseTo(end, 0);
      expect(m.get().content - m.get().viewport).toBeCloseTo(end, 0);
      expect(a.focused()).toBe("Item 0");
      // A drag and its glide toward the end stop there too, and press nothing.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 0);
      await a.wait(100);
      await a.mouseDown(900, 100);
      await a.mouseDrag(700, 100);
      await a.mouseDrag(100, 100);
      await a.mouseDrag(-500, 100);
      await a.mouseUp(-500, 100);
      for (let i = 0; i < 100; i++) {
        await a.wait(16);
        expect(m.get().offset).toBeLessThanOrEqual(end + 0.5);
      }
      expect(m.get().offset).toBeCloseTo(end, 0);
      expect(a.focused()).toBe("Item 0");
      // The bar's thumb dragged to the end.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 0);
      await a.wait(1500);
      await a.mouseMove(100, 192);
      await a.mouseDown(100, 192);
      await a.mouseDrag(600, 192);
      await a.mouseDrag(1900, 192);
      await a.mouseUp(1900, 192);
      await a.wait(500);
      expect(m.get().offset).toBeCloseTo(end, 0);
      expect(a.focused()).toBe("Item 0");
      // A swipe and its glide.
      a.host().scroll!.scrollTo(refs.list!, "horizontal", 0);
      await a.wait(1500);
      await a.touchStart(900, 100);
      await a.touchMove(700, 100);
      await a.touchMove(100, 100);
      await a.touchMove(-500, 100);
      await a.touchEnd(-500, 100);
      for (let i = 0; i < 100; i++) {
        await a.wait(16);
        expect(m.get().offset).toBeLessThanOrEqual(end + 0.5);
      }
      expect(m.get().offset).toBeCloseTo(end, 0);
      // The keys still run past it: item 8 comes to the place.
      await a.wait(1500);
      for (let i = 0; i < 8; i++) await a.key("ArrowRight");
      await a.wait(1000);
      expect(a.focused()).toBe("Item 8");
      expect(m.get().offset).toBeCloseTo(7 * 220, 0);
      expect(last()).toMatchObject({ x: 220 });
      // From past the end, the wheel goes no further, and back toward the start as before.
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 500, 0);
      expect(m.get().offset).toBeCloseTo(7 * 220, 0);
      await a.wheel(500, 100, -500, 0);
      expect(m.get().offset).toBeCloseTo(7 * 220 - 500, 0);
      await a.wheel(500, 100, 2000, 0);
      expect(m.get().offset).toBeCloseTo(end, 0);
      cleanup();
    });

    spec("scrollPastEnd: a Content Rail's focus mask holds still to its last card, and Back puts it there at once", async () => {
      const items = Array.from({ length: 20 }, (_, i) => ({ id: `e${i}`, title: `E ${i}` }));
      const [entry, setEntry] = createSignal("home");
      forgetFocus("home");
      forgetFocus("detail");
      let frame: HostNode | undefined;
      let rail: HostNode | undefined;
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) =>
                screen === "home" ? (
                  <ContentRail x={64} autofocus items={items} cardWidth={200} fixedFocus scrollPastEnd focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
                ) : (
                  <Button autofocus label="Detail" width={200} height={80} />
                )
              }
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, ["scrollPastEnd", "reveal", "focusScope", "overlay"]);
      await settle(a);
      expect(a.focused()).toBe("E 0");
      const maskOf = () => a.host().childNodes!(a.host().parentNode!(rail!)!)[1]!;
      const held = a.host().bounds!(maskOf()).x;
      expect(a.host().bounds!(a.host().activeNode!()!).x).toBeCloseTo(held, 0);
      // Every key to the last card: the mask never moves, the cards move under it.
      for (let i = 1; i < 20; i++) {
        await a.key("ArrowRight");
        expect(a.focused()).toBe(`E ${i}`);
        await a.layout();
        expect(a.host().bounds!(maskOf()).x).toBeCloseTo(held, 0);
      }
      await settle(a);
      expect(a.host().bounds!(a.host().activeNode!()!).x).toBeCloseTo(held, 0);
      expect(a.host().bounds!(maskOf()).x).toBeCloseTo(held, 0);
      const saved = a.host().listState!(rail!)!.offset;
      expect(saved).toBeCloseTo(a.host().listState!(rail!)!.max, 0);
      setEntry("detail");
      await a.layout();
      expect(a.focused()).toBe("Detail");
      setEntry("home");
      await a.layout();
      await a.wait(0);
      await a.layout();
      // Back: the last card at the start, the rail past its end, the mask on it, on the first frame.
      expect(a.focused()).toBe("E 19");
      expect(a.host().listState!(rail!)!.offset).toBeCloseTo(saved, 0);
      expect(a.host().bounds!(maskOf()).x).toBeCloseTo(held, 0);
      expect(a.host().bounds!(a.host().activeNode!()!).x).toBeCloseTo(held, 0);
      forgetFocus("home");
      forgetFocus("detail");
      cleanup();
    });

    spec("rank rail: the focus mask hugs each poster beside its number, still from 2 to 9 and to the last one", async () => {
      const items = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, title: `R ${i + 1}` }));
      let rail: HostNode | undefined;
      let layout!: () => RankLayout;
      const ui = () => {
        layout = useRankLayout(() => undefined);
        return (
          <Box width={1920} height={1080}>
            <RankRail x={64} autofocus items={items} fixedFocus scrollPastEnd focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
          </Box>
        );
      };
      const a = await mount(ui, ["scrollPastEnd", "reveal", "focusScope", "overlay"]);
      await settle(a);
      const bounds = (n: HostNode) => a.host().bounds!(n);
      const mask = () => bounds(a.host().childNodes!(a.host().parentNode!(rail!)!)[1]!);
      for (let rank = 1; rank <= 10; rank++) {
        if (rank > 1) await a.key("ArrowRight");
        await settle(a);
        expect(a.focused()).toBe(`${rank}, R ${rank}`);
        const item = bounds(a.host().activeNode!()!);
        const ring = mask();
        // The item keeps its place; the ring is its poster's box, at its right end.
        expect(item.x).toBeCloseTo(64, 0);
        expect(item.width).toBeCloseTo(layout().room(rank) + 240, 0);
        expect([ring.x, ring.width, ring.height].map(Math.round)).toEqual([Math.round(64 + layout().room(rank)), 240, 360]);
      }
      cleanup();
    });

    spec("rank rail: a press on a number opens its title, as one on the poster does", async () => {
      const items = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, title: `R ${i + 1}` }));
      const opened: string[] = [];
      let layout!: () => RankLayout;
      const ui = () => {
        layout = useRankLayout(() => undefined);
        return <RankRail x={64} items={items} onSelect={(item) => opened.push(item.title)} />;
      };
      const a = await mount(ui, ["overlay", "focusScope", "hover", "scroll"]);
      await a.layout();
      const { left, room } = layout();
      await a.click(64 + left(2) + 20, 300);
      await a.click(64 + left(3) + room(3) + 100, 100);
      expect(opened).toEqual(["R 2", "R 3"]);
      cleanup();
    });

    spec("scrollPastEnd: holding Left or Right through a Content Rail to its end leaves no empty place, and its mask holds still", async () => {
      const items = Array.from({ length: 40 }, (_, i) => ({ id: `s${i}`, title: `S ${i}` }));
      let rail: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} autofocus items={items} cardWidth={200} fixedFocus scrollPastEnd focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
        </Box>
      );
      const a = await mount(ui, ["scrollPastEnd", "reveal", "focusScope", "overlay"]);
      await settle(a);
      const mask = () => a.host().childNodes!(a.host().parentNode!(rail!)!)[1]!;
      const held = a.host().bounds!(mask()).x;
      const boxes = a.host().childNodes!(rail!);
      const start = a.host().bounds!(boxes[0]!).x;
      const step = a.host().bounds!(boxes[1]!).x - start;
      const width = a.host().bounds!(boxes[0]!).width;
      const hold = async (key: string, times: number) => {
        const sent = [a.host().listState!(rail!)!.offset];
        // Where the row's first card draws at the offset it starts from.
        const origin = a.drawn(boxes[0]!).x + sent[0]!;
        for (let i = 0; i < times; i++) {
          await a.repeat(key);
          sent.unshift(a.host().listState!(rail!)!.offset);
          // The row shows between the last SCROLL_LAG + 1 places it was sent to (the scroll trails by at most SCROLL_LAG steps).
          const last = sent.slice(0, SCROLL_LAG + 1);
          const [lo, hi] = [Math.min(...last), Math.max(...last)];
          const shown = origin - a.drawn(boxes[0]!).x;
          expect(shown).toBeGreaterThanOrEqual(lo - 0.5);
          expect(shown).toBeLessThanOrEqual(hi + 0.5);
          const made = new Set(a.labels());
          const missing = items.filter((_, c) => start + c * step - hi < 1920 && start + c * step + width - lo > 0 && !made.has(`S ${c}`));
          expect(missing.map((item) => item.title)).toEqual([]);
          expect(a.host().bounds!(mask()).x).toBeCloseTo(held, 0);
        }
        await settle(a);
      };
      await hold("ArrowRight", 39);
      expect(a.focused()).toBe("S 39");
      expect(a.host().bounds!(a.host().activeNode!()!).x).toBeCloseTo(held, 0);
      await hold("ArrowLeft", 20);
      expect(a.focused()).toBe("S 19");
      await hold("ArrowRight", 20);
      expect(a.focused()).toBe("S 39");
      await hold("ArrowLeft", 39);
      expect(a.focused()).toBe("S 0");
      expect(a.host().bounds!(mask()).x).toBeCloseTo(held, 0);
      cleanup();
    });

    spec("fixedFocus: a Content Rail's focus mask holds still while the rail scrolls, and Back puts it in place at once", async () => {
      const items = Array.from({ length: 30 }, (_, i) => ({ id: `f${i}`, title: `F ${i}` }));
      const [entry, setEntry] = createSignal("home");
      forgetFocus("home");
      forgetFocus("detail");
      let frame: HostNode | undefined;
      let rail: HostNode | undefined;
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) =>
                screen === "home" ? (
                  <ContentRail x={64} autofocus items={items} cardWidth={200} fixedFocus={1} focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
                ) : (
                  <Button autofocus label="Detail" width={200} height={80} />
                )
              }
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      expect(a.focused()).toBe("F 0");
      // The mask: the box the rail draws after its row, with the theme's ring, at the focused card.
      const maskOf = () => a.host().childNodes!(a.host().parentNode!(rail!)!)[1]!;
      const maskX = () => a.host().bounds!(maskOf()).x;
      await a.key("ArrowRight");
      await a.wait(400);
      await a.layout();
      const held = maskX();
      const gap = a.host().bounds!(a.host().activeNode!()!).x - held;
      expect(gap).toBeCloseTo(0, 0);
      for (let i = 2; i < 12; i++) {
        await a.key("ArrowRight");
        expect(a.focused()).toBe(`F ${i}`);
        await a.layout();
        // No slide: the mask is where it was, at once, while the cards move under it.
        expect(maskX()).toBeCloseTo(held, 0);
      }
      await a.wait(400);
      await a.layout();
      expect(a.host().bounds!(a.host().activeNode!()!).x).toBeCloseTo(held, 0);
      const saved = a.host().listState!(rail!)!.offset;
      setEntry("detail");
      await a.layout();
      expect(a.focused()).toBe("Detail");
      setEntry("home");
      await a.layout();
      await a.wait(0);
      await a.layout();
      expect(a.focused()).toBe("F 11");
      expect(a.host().listState!(rail!)!.offset).toBeCloseTo(saved, 0);
      expect(maskX()).toBeCloseTo(held, 0);
      forgetFocus("home");
      forgetFocus("detail");
      cleanup();
    });

    spec("fixedFocus: a Content Rail's focus mask hugs the focused card: its bounds plus the ring less its overlap, its corners concentric", async () => {
      const items = Array.from({ length: 30 }, (_, i) => ({ id: `h${i}`, title: `H ${i}` }));
      let rail: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} y={100} autofocus items={items} fixedFocus={1} focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      const ring = darkTheme.focus.ringWidth - IMAGE_RING_OVERLAP;
      const mask = () => a.host().childNodes!(a.host().parentNode!(rail!)!)[1]!;
      for (let i = 0; i < 5; i++) {
        const card = a.host().activeNode!()!;
        // The artwork: the card's first child, whose corners the ring follows.
        const art = a.host().childNodes!(card)[0]!;
        const b = a.host().bounds!(card);
        const drawn = a.ring(mask())!;
        expect(drawn).not.toBeNull();
        expect(drawn.x).toBeCloseTo(b.x - ring, 0);
        expect(drawn.y).toBeCloseTo(b.y - ring, 0);
        expect(drawn.width).toBeCloseTo(b.width + 2 * ring, 0);
        expect(drawn.height).toBeCloseTo(b.height + 2 * ring, 0);
        expect(a.radius(art)).toBeGreaterThan(0);
        expect(a.radius(mask())).toBe(a.radius(art));
        expect(drawn.radius).toBe(a.radius(art) + ring);
        await a.key("ArrowRight");
        await settle(a);
      }
      cleanup();
    });

    spec("fixedFocus: holding Left or Right through a long Content Rail leaves no empty place in its view", async () => {
      const items = Array.from({ length: 80 }, (_, i) => ({ id: `r${i}`, title: `R ${i}` }));
      let rail: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} autofocus items={items} cardWidth={200} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      // Each card's box: where it starts in the row, and its width.
      const boxes = a.host().childNodes!(rail!);
      const start = a.host().bounds!(boxes[0]!).x;
      const step = a.host().bounds!(boxes[1]!).x - start;
      const width = a.host().bounds!(boxes[0]!).width;
      /**
       * A held key sends the row's scroll on before it gets where it was going: from frame to frame it
       * shows anywhere between the offsets it was sent to since the key went down. Every card that
       * shows at one of them, or between two, must be made.
       */
      const hold = async (key: string, times: number) => {
        const sent = [a.host().listState!(rail!)!.offset];
        // Where the row's first card draws at the offset it starts from.
        const origin = a.drawn(boxes[0]!).x + sent[0]!;
        for (let i = 0; i < times; i++) {
          await a.repeat(key);
          sent.unshift(a.host().listState!(rail!)!.offset);
          // The row shows between the last SCROLL_LAG + 1 places it was sent to (the scroll trails by at most SCROLL_LAG steps).
          const last = sent.slice(0, SCROLL_LAG + 1);
          const [lo, hi] = [Math.min(...last), Math.max(...last)];
          const shown = origin - a.drawn(boxes[0]!).x;
          expect(shown).toBeGreaterThanOrEqual(lo - 0.5);
          expect(shown).toBeLessThanOrEqual(hi + 0.5);
          const made = new Set(a.labels());
          const missing = items.filter((_, c) => start + c * step - hi < 1920 && start + c * step + width - lo > 0 && !made.has(`R ${c}`));
          expect(missing.map((item) => item.title)).toEqual([]);
        }
        await settle(a);
      };
      await hold("ArrowRight", 40);
      expect(a.focused()).toBe("R 40");
      await hold("ArrowLeft", 30);
      expect(a.focused()).toBe("R 10");
      await hold("ArrowRight", 50);
      await hold("ArrowLeft", 60);
      expect(a.focused()).toBe("R 0");
      // The rail holds no more cards than its window needed, not every card the focus passed: the
      // cards it left behind were given to the ones that came into view.
      expect(a.labels().length).toBeLessThan(30);
      cleanup();
    });

    spec("fixedFocus: a held key's scroll trails the focus by at most SCROLL_LAG cards, and catches up at once when let go", async () => {
      const items = Array.from({ length: 80 }, (_, i) => ({ id: `l${i}`, title: `L ${i}` }));
      let rail: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} autofocus items={items} cardWidth={200} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      a.ease?.();
      const boxes = a.host().childNodes!(rail!);
      const step = a.host().bounds!(boxes[1]!).x - a.host().bounds!(boxes[0]!).x;
      const origin = a.drawn(boxes[0]!).x;
      const shown = () => origin - a.drawn(boxes[0]!).x;
      // A slow TV: the keys come faster than its frames move the row.
      for (let i = 0; i < 30; i++) {
        await a.repeat("ArrowRight", 5);
        const target = a.host().listState!(rail!)!.offset;
        expect(target - shown()).toBeLessThanOrEqual(SCROLL_LAG * step + 0.5);
        expect(target - shown()).toBeGreaterThanOrEqual(-0.5);
      }
      expect(a.focused()).toBe("L 30");
      // Let go: the row is where the focus is once one scroll has run.
      await a.wait(300);
      expect(shown()).toBeCloseTo(a.host().listState!(rail!)!.offset, 0);
      cleanup();
    });

    spec("a Content Rail reuses its cards: a held key moves them to the cards coming into view and makes none", async () => {
      const items = Array.from({ length: 80 }, (_, i) => ({ id: `u${i}`, title: `U ${i}` }));
      let rail: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} autofocus items={items} cardWidth={200} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      const boxes = a.host().childNodes!(rail!);
      // The cards made now: each box's child with a size (a box without its card holds a stand-in of none).
      const cards = () => boxes.flatMap((box) => a.host().childNodes!(box).filter((n) => a.host().bounds!(n).width > 0));
      const hold = async (times: number) => {
        for (let i = 0; i < times; i++) await a.repeat("ArrowRight");
        await settle(a);
      };
      // The window takes its size once.
      await hold(10);
      const made = new Set(cards());
      for (let i = 0; i < 40; i++) {
        await a.repeat("ArrowRight");
        for (const card of cards()) expect(made.has(card)).toBe(true);
      }
      await settle(a);
      expect(a.focused()).toBe("U 50");
      // Each card shows its own item where it now is.
      for (const [c, box] of boxes.entries()) {
        const card = a.host().childNodes!(box).find((n) => made.has(n));
        if (card) expect(a.labels()).toContain(`U ${c}`);
      }
      expect(cards().length).toBe(made.size);
      cleanup();
    });

    spec("fixedFocus: a page appended while the focus is at the rail's end keeps the row and the focus where they show; the next key moves on", async () => {
      const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${from + i}`, title: `P ${from + i}` }));
      const [items, setItems] = createSignal(page(0, 12));
      let rail: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <ContentRail x={64} autofocus items={items()} cardWidth={200} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (rail = n)} />
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      for (let i = 0; i < 11; i++) await a.key("ArrowRight");
      await settle(a);
      expect(a.focused()).toBe("P 11");
      const card = a.host().activeNode!()!;
      const before = a.host().bounds!(card).x;
      const offset = a.host().listState!(rail!)!.offset;
      const mask = a.host().childNodes!(a.host().parentNode!(rail!)!)[1]!;
      const maskX = a.host().bounds!(mask).x;
      setItems((all) => [...all, ...page(all.length, 20)]);
      await settle(a);
      // Nothing moves: the row, the focused card and the mask stay where they show.
      expect(a.host().activeNode!()).toBe(card);
      expect(a.host().listState!(rail!)!.offset).toBeCloseTo(offset, 0);
      expect(a.host().bounds!(card).x).toBeCloseTo(before, 0);
      expect(a.host().bounds!(mask).x).toBeCloseTo(maskX, 0);
      // The next key brings the next card to the slot, the cards it shows made.
      await a.key("ArrowRight");
      await settle(a);
      expect(a.focused()).toBe("P 12");
      const start = a.host().bounds!(a.host().childNodes!(rail!)[0]!).x + a.host().listState!(rail!)!.offset;
      expect(a.host().bounds!(a.host().activeNode!()!).x).toBeCloseTo(start, 0);
      expect(a.host().bounds!(mask).x).toBeCloseTo(start, 0);
      for (let c = 12; c < 19; c++) expect(a.labels()).toContain(`P ${c}`);
      cleanup();
    });

    /**
     * The mask a `focusMask()` feature draws for `list`: the List's sibling, or, when its frame clips,
     * the node in the box beside the clip box (the clip cuts the List only).
     */
    const maskOf = (a: FeatureApp, list: HostNode) => {
      const host = a.host();
      const parent = host.parentNode!(list)!;
      const kids = host.childNodes!(parent);
      if (kids.length > 1) return kids[1]!;
      return host.childNodes!(host.childNodes!(host.parentNode!(parent)!)[1]!)[0]!;
    };

    /**
     * A vertical list of ten rows, each a 240x135 thumbnail (a focusable) with a 600-wide text box
     * beside it, 20 apart, three rows shown in a clipping box: the rows a "Coming soon" list draws. Its
     * focus mask comes from `focusMask()`, the list at 8, 8 in the clip box the mask shares with it.
     */
    const thumbList = () => {
      const refs = { list: undefined as HostNode | undefined, thumbs: [] as HostNode[], below: undefined as HostNode | undefined };
      const places: (FocusPlace | null)[] = [];
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" gap={40} width={1920} height={1080} scroll="none">
            {focusMask({ radius: 12 })({
              list: (fixed) => (
                <List
                  ref={(n) => (refs.list = n)}
                  orientation="vertical"
                  x={8}
                  y={8}
                  gap={20}
                  fixedFocus={fixed.fixedFocus}
                  onFocusPlace={(p) => (places.push(p), fixed.onFocusPlace(p))}
                >
                  {Array.from({ length: 10 }, (_, i) => (
                    <Box direction="row" gap={24} align="center" width={864} height={135}>
                      <Button ref={(n) => (refs.thumbs[i] = n)} label={`Row ${i}`} width={240} height={135} radius={12} />
                      <Box direction="column" gap={8} width={600}>
                        <Text fontSize={36}>{`Title ${i}`}</Text>
                        <Text fontSize={28}>A line beside the thumbnail.</Text>
                      </Box>
                    </Box>
                  ))}
                </List>
              ),
              x: 8,
              y: 8,
              radius: 12,
              frame: { x: 64, y: 100, width: 880, height: 461, clip: true },
            })}
            <Button ref={(n) => (refs.below = n)} label="Below" width={200} height={80} />
          </List>
        </Box>
      );
      const mask = (a: FeatureApp) => maskOf(a, refs.list!);
      return { refs, places, ui, mask, last: () => places[places.length - 1] };
    };

    /** The mask rings `node` with no gap: its bounds plus the ring, less what lies over its edge; its corners concentric. */
    const expectRinged = (a: FeatureApp, mask: HostNode, node: HostNode, radius: number) => {
      const ring = darkTheme.focus.ringWidth - IMAGE_RING_OVERLAP;
      const b = a.host().bounds!(node);
      const drawn = a.ring(mask)!;
      expect(drawn).not.toBeNull();
      expect(drawn.x).toBeCloseTo(b.x - ring, 0);
      expect(drawn.y).toBeCloseTo(b.y - ring, 0);
      expect(drawn.width).toBeCloseTo(b.width + 2 * ring, 0);
      expect(drawn.height).toBeCloseTo(b.height + 2 * ring, 0);
      expect(a.radius(mask)).toBe(radius);
      expect(drawn.radius).toBe(radius + ring);
    };

    spec("fixedFocus: a vertical list's focus mask rings only the focused row's thumbnail, holds still while the rows scroll, and slides at the list's ends", async () => {
      const { refs, places, ui, mask, last } = thumbList();
      const a = await mount(ui, ["fixedFocus", "scroll", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.thumbs[0]!);
      await settle(a);
      const m = metricsOf(a, refs.list!);
      // The thumbnail's own box, not the row's: the text beside it stays out of the ring.
      expect(last()).toMatchObject({ x: 0, y: 0, width: 240, height: 135 });
      expectRinged(a, mask(a), refs.thumbs[0]!, 12);
      const held = a.host().bounds!(mask(a)).y;
      // Past the first place the rows scroll one each key and the place does not change: no slide.
      for (let i = 1; i <= 6; i++) {
        const before = places.length;
        await a.key("ArrowDown");
        expect(a.focused()).toBe(`Row ${i}`);
        expect(m.get().offset).toBeCloseTo(i * 155, 0);
        for (const place of places.slice(before)) expect(place).toMatchObject({ x: 0, y: 0, width: 240 });
        await a.layout();
        expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held, 0);
      }
      await settle(a);
      expectRinged(a, mask(a), refs.thumbs[6]!, 12);
      // At the end the list cannot scroll further (its end is where the rows stop): the place moves
      // on, and the mask slides to it.
      await a.key("ArrowDown");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 8");
      const end = m.get().offset;
      expect(end).toBeLessThan(8 * 155);
      expect(last()).toMatchObject({ x: 0, instant: false });
      expect(last()!.y).toBeCloseTo(8 * 155 - end, 0);
      await a.key("ArrowDown");
      await settle(a);
      expect(m.get().offset).toBeCloseTo(end, 0);
      expect(last()!.y).toBeCloseTo(9 * 155 - end, 0);
      expectRinged(a, mask(a), refs.thumbs[9]!, 12);
      // Leaving hides it; a key back in enters on the remembered row, at its place.
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Below");
      expect(last()).toBeNull();
      await a.key("ArrowUp");
      await settle(a);
      expect(a.focused()).toBe("Row 9");
      expectRinged(a, mask(a), refs.thumbs[9]!, 12);
      cleanup();
    });

    /**
     * The ring `mask` draws shows whole: every clipping box around the mask holds it, so no edge or
     * corner is cut.
     */
    const expectUncut = (a: FeatureApp, mask: HostNode) => {
      const drawn = a.ring(mask)!;
      expect(drawn).not.toBeNull();
      for (let n = a.host().parentNode!(mask); n; n = a.host().parentNode!(n)) {
        if (!a.clips(n)) continue;
        const box = a.host().bounds!(n);
        expect(drawn.x).toBeGreaterThanOrEqual(box.x - 0.5);
        expect(drawn.y).toBeGreaterThanOrEqual(box.y - 0.5);
        expect(drawn.x + drawn.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
        expect(drawn.y + drawn.height).toBeLessThanOrEqual(box.y + box.height + 0.5);
      }
    };

    spec("fixedFocus: the focus mask's ring is drawn above the list's clip box, whole at either end of a vertical list, and the list scrolls as it does without a mask", async () => {
      const { refs, ui, mask } = thumbList();
      const a = await mount(ui, ["fixedFocus", "scroll", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.thumbs[0]!);
      await settle(a);
      const clip = () => a.host().bounds!(a.host().parentNode!(refs.list!)!);
      expect(a.clips(a.host().parentNode!(refs.list!)!)).toBe(true);
      expectUncut(a, mask(a));
      // Down to the last row, a key at a time: the ring shows whole on every row.
      for (let i = 1; i <= 9; i++) {
        await a.key("ArrowDown");
        await settle(a);
        expectRinged(a, mask(a), refs.thumbs[i]!, 12);
        expectUncut(a, mask(a));
      }
      expect(a.focused()).toBe("Row 9");
      // The list's own end does not change: scrolled to its end, its last row ends at the clip box's
      // end (its parent), so the ring there is wider than the clip box and is drawn above it.
      const thumb = a.host().bounds!(refs.thumbs[9]!);
      expect(clip().y + clip().height - (thumb.y + thumb.height)).toBeCloseTo(0, 0);
      expect(a.ring(mask(a))!.y + a.ring(mask(a))!.height).toBeGreaterThan(clip().y + clip().height);
      // Held both ways: whole at the top and back at the bottom.
      for (let i = 0; i < 9; i++) await a.repeat("ArrowUp");
      await settle(a);
      expect(a.focused()).toBe("Row 0");
      expectUncut(a, mask(a));
      for (let i = 0; i < 9; i++) await a.repeat("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("Row 9");
      expectRinged(a, mask(a), refs.thumbs[9]!, 12);
      expectUncut(a, mask(a));
      cleanup();
    });

    /** A 4-column grid of landscape cards with a height (it scrolls its rows itself), a focus mask and fixed focus. */
    const maskGrid = (count: number, more: Record<string, unknown> = {}) => {
      const items = Array.from({ length: count }, (_, i) => ({ id: `g${i}`, title: `G ${i}` }));
      const refs = { grid: undefined as HostNode | undefined };
      const grid = () => (
        <CardGrid x={64} y={40} width={1792} height={760} columns={4} variant="landscape" autofocus items={items} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (refs.grid = n)} {...more} />
      );
      const mask = (a: FeatureApp) => maskOf(a, refs.grid!);
      return { items, refs, grid, mask };
    };

    spec("fixedFocus: a Card Grid's focus mask slides between columns, holds its row while Up and Down scroll the rows, and slides at the grid's ends", async () => {
      const { refs, grid, mask } = maskGrid(40);
      const a = await mount(() => <Box width={1920} height={1080}>{grid()}</Box>, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      expect(a.focused()).toBe("G 0");
      // The ring hugs the artwork (the card's first child), not the title under it.
      const art = () => a.host().childNodes!(a.host().activeNode!()!)[0]!;
      const radius = a.radius(art());
      expect(radius).toBeGreaterThan(0);
      expectRinged(a, mask(a), art(), radius);
      // Left and Right: the rows stay, the mask goes to the next column.
      const xs: number[] = [];
      for (let c = 1; c < 4; c++) {
        await a.key("ArrowRight");
        await settle(a);
        expect(a.focused()).toBe(`G ${c}`);
        expectRinged(a, mask(a), art(), radius);
        xs.push(a.host().bounds!(mask(a)).x);
      }
      expect(new Set(xs).size).toBe(3);
      expect(a.host().listState!(refs.grid!)!.offset).toBeCloseTo(0, 0);
      // Up and Down: the rows scroll one each key under a mask that holds still, in the same column.
      const held = a.host().bounds!(mask(a));
      for (let r = 1; r <= 5; r++) {
        await a.key("ArrowDown");
        expect(a.focused()).toBe(`G ${r * 4 + 3}`);
        await a.layout();
        expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held.y, 0);
        expect(a.host().bounds!(mask(a)).x).toBeCloseTo(held.x, 0);
        expect(a.host().listState!(refs.grid!)!.offset).toBeGreaterThan(0);
      }
      await settle(a);
      expectRinged(a, mask(a), art(), radius);
      // Near the last rows the grid cannot scroll further: the mask slides down to the focused row.
      for (let r = 6; r < 10; r++) await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("G 39");
      expect(a.host().bounds!(mask(a)).y).toBeGreaterThan(held.y + 100);
      expectRinged(a, mask(a), art(), radius);
      expectUncut(a, mask(a));
      await a.key("ArrowLeft");
      await settle(a);
      expect(a.focused()).toBe("G 38");
      expectRinged(a, mask(a), art(), radius);
      // Back up to the first row: the rows scroll back, and the mask ends on the first row again.
      for (let r = 0; r < 9; r++) await a.key("ArrowUp");
      await settle(a);
      expect(a.focused()).toBe("G 2");
      expect(a.host().listState!(refs.grid!)!.offset).toBeCloseTo(0, 0);
      expectRinged(a, mask(a), art(), radius);
      expectUncut(a, mask(a));
      cleanup();
    });

    spec("fixedFocus: holding any arrow through a long Card Grid with a focus mask leaves no empty place in its view", async () => {
      const { items, refs, grid } = maskGrid(240);
      const a = await mount(() => <Box width={1920} height={1080}>{grid()}</Box>, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      const rows = a.host().childNodes!(refs.grid!);
      const offsetNow = () => a.host().listState!(refs.grid!)!.offset;
      const start = a.host().bounds!(rows[0]!).y + offsetNow();
      const step = a.host().bounds!(rows[1]!).y - a.host().bounds!(rows[0]!).y;
      const height = a.host().bounds!(rows[0]!).height;
      // The clip box the rows show in.
      const clip = a.host().bounds!(a.host().parentNode!(refs.grid!)!);
      /** A held key: every card of a row that shows at an offset it was sent to, or between two, is made. */
      const hold = async (key: string, times: number) => {
        let lo = offsetNow();
        let hi = lo;
        for (let i = 0; i < times; i++) {
          await a.repeat(key);
          lo = Math.min(lo, offsetNow());
          hi = Math.max(hi, offsetNow());
          const made = new Set(a.labels());
          const missing = items.filter((_, c) => {
            const top = start + Math.floor(c / 4) * step;
            return top - lo < clip.y + clip.height && top + height - hi > clip.y && !made.has(`G ${c}`);
          });
          expect(missing.map((item) => item.title)).toEqual([]);
        }
        await settle(a);
      };
      await hold("ArrowDown", 30);
      expect(a.focused()).toBe("G 120");
      await hold("ArrowRight", 3);
      expect(a.focused()).toBe("G 123");
      await hold("ArrowUp", 20);
      expect(a.focused()).toBe("G 43");
      await hold("ArrowLeft", 3);
      expect(a.focused()).toBe("G 40");
      await hold("ArrowDown", 50);
      await hold("ArrowUp", 60);
      expect(a.focused()).toBe("G 0");
      expect(a.labels()).not.toContain("G 160");
      cleanup();
    });

    spec("fixedFocus: Back puts a Card Grid's rows and its focus mask in place at once", async () => {
      const { refs, grid, mask } = maskGrid(120);
      const [entry, setEntry] = createSignal("home");
      forgetFocus("home");
      forgetFocus("detail");
      let frame: HostNode | undefined;
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) => (screen === "home" ? grid() : <Button autofocus label="Detail" width={200} height={80} />)}
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      for (let r = 0; r < 12; r++) await a.key("ArrowDown");
      await a.key("ArrowRight");
      await a.key("ArrowRight");
      await settle(a);
      expect(a.focused()).toBe("G 50");
      const saved = a.host().listState!(refs.grid!)!.offset;
      const place = a.host().bounds!(mask(a));
      expect(saved).toBeGreaterThan(0);
      setEntry("detail");
      await a.layout();
      expect(a.focused()).toBe("Detail");
      setEntry("home");
      await a.layout();
      await a.wait(0);
      await a.layout();
      // The row made for the focus lays its cards out as that frame is drawn: the mask takes the card's place then.
      await a.layout();
      // The first frame: the rows where they were, the focused card and the mask on it, nothing sliding.
      expect(a.focused()).toBe("G 50");
      expect(a.host().listState!(refs.grid!)!.offset).toBeCloseTo(saved, 0);
      expect(a.host().bounds!(mask(a)).x).toBeCloseTo(place.x, 0);
      expect(a.host().bounds!(mask(a)).y).toBeCloseTo(place.y, 0);
      const art = a.host().childNodes!(a.host().activeNode!()!)[0]!;
      expectRinged(a, mask(a), art, a.radius(art));
      forgetFocus("home");
      forgetFocus("detail");
      cleanup();
    });

    spec("fixedFocus: the wheel and a drag scroll a Card Grid's rows under the focus, the mask follows its card, and the next key brings it back", async () => {
      // With a bar that drags: the wheel and a drag scroll the rows through it.
      const { refs, grid, mask } = maskGrid(80, { scrollBar: scrollBar({ drag: true }) });
      const a = await mount(() => <Box width={1920} height={1080}>{grid()}</Box>, ["fixedFocus", "scroll", "dragScroll", "focusScope", "overlay"]);
      await settle(a);
      for (let r = 0; r < 4; r++) await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("G 16");
      const held = a.host().bounds!(mask(a)).y;
      const before = a.host().listState!(refs.grid!)!.offset;
      await a.mouseMove(600, 500);
      await a.wheel(600, 500, 0, 200);
      await settle(a);
      expect(a.focused()).toBe("G 16");
      expect(a.host().listState!(refs.grid!)!.offset).toBeCloseTo(before + 200, 0);
      // The mask stays on its card, which the wheel moved.
      const art = () => a.host().childNodes!(a.host().activeNode!()!)[0]!;
      expectRinged(a, mask(a), art(), a.radius(art()));
      await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("G 20");
      expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held, 0);
      // A drag moves the rows and presses nothing; the next key puts the focus back at its place.
      await a.mouseDown(600, 600);
      await a.mouseDrag(600, 500);
      await a.mouseDrag(600, 300);
      await a.mouseUp(600, 300);
      await a.wait(1000);
      expect(a.focused()).toBe("G 20");
      await a.key("ArrowUp");
      await settle(a);
      expect(a.focused()).toBe("G 16");
      expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held, 0);
      expectRinged(a, mask(a), art(), a.radius(art()));
      cleanup();
    });

    spec("scrollPastEnd: a Card Grid's rows scroll past the last row, so the mask holds its row to the end", async () => {
      const { refs, grid, mask } = maskGrid(40, { scrollPastEnd: true });
      const a = await mount(() => <Box width={1920} height={1080}>{grid()}</Box>, ["scrollPastEnd", "reveal", "focusScope", "overlay"]);
      await settle(a);
      const held = a.host().bounds!(mask(a));
      for (let r = 1; r < 10; r++) {
        await a.key("ArrowDown");
        expect(a.focused()).toBe(`G ${r * 4}`);
        await a.layout();
        expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held.y, 0);
      }
      await settle(a);
      expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held.y, 0);
      const art = a.host().childNodes!(a.host().activeNode!()!)[0]!;
      expectRinged(a, mask(a), art, a.radius(art));
      expect(a.host().listState!(refs.grid!)!.offset).toBeCloseTo(a.host().listState!(refs.grid!)!.max, 0);
      for (let r = 0; r < 9; r++) await a.key("ArrowUp");
      await settle(a);
      expect(a.focused()).toBe("G 0");
      expect(a.host().listState!(refs.grid!)!.offset).toBeCloseTo(0, 0);
      expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held.y, 0);
      cleanup();
    });

    spec("nearestVisible: in a row with fixedFocus the wheel scrolled, an arrow lands on the item at the focus's place, and the mask slides there", async () => {
      const { refs, ui, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll", "nearestVisible"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      for (let i = 0; i < 3; i++) await a.key("ArrowRight");
      const m = metricsOf(a, refs.list!, "horizontal");
      expect(m.get().offset).toBeCloseTo(440, 0);
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 600, 0);
      expect(m.get().offset).toBeCloseTo(1040, 0);
      // Item 3 went off to the left. The place is 220 to 420 in the row's box: item 6 (280 to 480)
      // is the nearest to it, so the focus lands there and the row moves only the 60 that put it at
      // the place, not back to item 3.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 6");
      expect(m.get().offset).toBeCloseTo(1100, 0);
      expect(last()).toMatchObject({ x: 220, instant: false });
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Item 7");
      m.stop();
      cleanup();
    });

    spec("nearestVisible: in a row with fixedFocus a drag scrolled, an arrow lands on the item at the focus's place", async () => {
      const { refs, ui, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll", "dragScroll", "nearestVisible"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      const m = metricsOf(a, refs.list!, "horizontal");
      await a.mouseDown(900, 100);
      await a.mouseDrag(800, 100);
      await a.mouseDrag(500, 100);
      await a.mouseDrag(300, 100);
      await a.mouseUp(300, 100);
      await a.wait(1000);
      expect(a.focused()).toBe("Item 0");
      const offset = m.get().offset;
      expect(offset).toBeGreaterThan(400);
      await a.key("ArrowLeft");
      const i = Number(a.focused()!.split(" ")[1]);
      // The item whose center is nearest the place's (320 in the row's box), put at the place.
      expect(Math.abs(i * 220 - offset + 100 - 320)).toBeLessThanOrEqual(110);
      expect(m.get().offset).toBeCloseTo(Math.max(0, (i - 1) * 220), 0);
      expect(last()).toMatchObject({ x: i === 0 ? 0 : 220 });
      m.stop();
      cleanup();
    });

    /**
     * A 1080-tall page: a column of ten 300-tall rows (3000, 1920 to scroll) that keeps 200 above the
     * focused row and 150 below it, with a bar at its right edge for the wheel.
     */
    const marginPage = (scroll: "edge" | "auto" = "edge", margin: number | { start?: number; end?: number } = { start: 200, end: 150 }, fixed = false) => {
      const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={3000} scroll={scroll} scrollMargin={margin} fixedFocus={fixed || undefined}>
            {Array.from({ length: 10 }, (_, i) => (
              <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} width={1800} height={300} />
            ))}
          </List>
          <ScrollBar target={() => refs.list} x={1904} y={0} height={1080} show="always" />
        </Box>
      );
      return { refs, ui };
    };

    spec("reveal: in a page that ends with a grid longer than the stage, every key shows the focused row whole, down to the end and back up", async () => {
      for (const scroll of ["edge", "auto"] as const) {
        const refs = { page: undefined as HostNode | undefined, grid: undefined as HostNode | undefined };
        const row = (i: number) => (
          <List gap={24} width={1800} height={418}>
            {[0, 1, 2].map((j) => (
              <Button label={`R${i}C${j}`} width={280} height={418} />
            ))}
          </List>
        );
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              <List ref={(n) => (refs.page = n)} orientation="vertical" gap={40} width={1920} scroll={scroll}>
                {row(0)}
                {row(1)}
                <List ref={(n) => (refs.grid = n)} orientation="vertical" gap={40} width={1800}>
                  {[2, 3, 4, 5, 6].map(row)}
                </List>
              </List>
            </Box>
          ),
          ["reveal", "focusScope", "overlay", "scroll"],
        );
        await a.layout();
        let first = a.host().childNodes!(refs.page!)[0]!;
        while (!a.host().childNodes!(first).length || a.host().listState!(first) === null) first = a.host().childNodes!(first)[0]!;
        await a.focus(a.host().childNodes!(first)[0]!);
        const shown = async (label: string) => {
          await a.layout();
          expect(a.focused()).toBe(label);
          const r = a.host().bounds!(a.host().activeNode!()!)!;
          expect({ scroll, label, y: r.y, shown: r.y >= -0.5 && r.y + r.height <= 1080.5 }).toMatchObject({ shown: true });
          // The page alone scrolls: the grid is as long as its rows.
          expect(a.host().listState!(refs.grid!)!.offset).toBe(0);
        };
        for (let i = 1; i <= 6; i++) {
          await a.key("ArrowDown");
          await shown(`R${i}C0`);
        }
        for (let i = 5; i >= 0; i--) {
          await a.key("ArrowUp");
          await shown(`R${i}C0`);
        }
        cleanup();
      }
    });

    spec("scrollMargin: Down stops the focused row `end` before the view's bottom, and Up `start` after its top", async () => {
      const { refs, ui } = marginPage();
      const a = await mount(ui, ["scrollMargin", "scroll"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      // Down: rows 1 and 2 end before 930 (1080 less 150) and nothing moves; from row 3 on, as little as it takes.
      const down = [0, 0, 270, 570, 870];
      for (let i = 1; i <= 5; i++) {
        await a.key("ArrowDown");
        expect(a.focused()).toBe(`Row ${i}`);
        expect(m.get().offset).toBeCloseTo(down[i - 1]!, 0);
      }
      // Up: row 4 starts 330 below the view's top and stays; then each row starts 200 below it.
      const up = [870, 700, 400, 100, 0];
      for (let i = 4; i >= 0; i--) {
        await a.key("ArrowUp");
        expect(a.focused()).toBe(`Row ${i}`);
        expect(m.get().offset).toBeCloseTo(up[4 - i]!, 0);
      }
      // At the page's end the clamp wins: the last row ends at the view's end.
      for (let i = 1; i <= 9; i++) await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 9");
      expect(m.get().offset).toBeCloseTo(1920, 0);
      cleanup();
    });

    spec("overlay: a dialog opened again while it is still leaving takes the focus again, and gives it back", async () => {
      const [open, setOpen] = createSignal(false);
      const ui = () => (
        <Box width={1920} height={1080}>
          <Button label="Opener" width={300} height={100} autofocus onPress={() => setOpen(true)} />
          <Dialog open={open()} onOpenChange={setOpen} x={400} y={200} width={600} height={400} motion={{ duration: 3000, easing: "linear" }}>
            <Button label="Inside" width={200} height={100} />
          </Dialog>
        </Box>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      for (let round = 0; round < 3; round++) {
        await a.key("Enter");
        await a.wait(20);
        expect(a.focused()).toBe("Inside");
        await a.key("Escape");
        await a.wait(20);
        expect(a.focused()).toBe("Opener");
      }
      await a.wait(400);
      expect(a.focused()).toBe("Opener");
      cleanup();
    });

    spec("select: a choice that makes the page longer leaves the page where it is, also when it was opened from a place a little down", async () => {
      const page = { list: undefined as HostNode | undefined, field: undefined as HostNode | undefined };
      const [end, setEnd] = createSignal("off");
      const body = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (page.list = n)} orientation="vertical" gap={0} width={1800} height={1080} scroll="edge">
            <Box width={1800} height={end() === "later" ? 1338 : 1098}>
              <Button label="Top" width={1800} height={700} />
              <SelectField ref={(n: HostNode) => (page.field = n)} x={0} y={700} label="At the end" items={["off", "later"]} value={end()} onValueChange={(v: string | null) => v && setEnd(v)} stageHeight={1080} />
              <Button label="Last" y={end() === "later" ? 1036 : 796} width={1800} height={302} />
            </Box>
            <Button label="Below" width={1800} height={900} />
          </List>
        </Box>
      );
      const ui = () => <ThemeProvider theme={darkTheme}>{body()}</ThemeProvider>;
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.layout();
      const m = metricsOf(a, page.list!);
      const host = a.host();
      const tap = async (x: number, y: number) => {
        await a.touchStart(x, y);
        await a.touchEnd(x, y);
        await a.wait(400);
        await a.layout();
      };
      for (const from of [0, 1, 40]) {
        host.scroll!.scrollTo(page.list!, "vertical", from);
        await a.wait(300);
        for (const to of ["later", "off"]) {
          const at = m.get().offset;
          const field = { ...host.bounds!(page.field!)!, ...a.drawn(page.field!) };
          await tap(field.x + 60, field.y + field.height / 2);
          const chosen = host.activeNode!()!;
          const b = host.bounds!(chosen)!;
          expect(a.focused()).toContain(end());
          // The other option: under the chosen one, or over it.
          await tap(b.x + 20, b.y + b.height * (to === "off" ? -0.5 : 1.5));
          await a.wait(2500);
          expect(end()).toBe(to);
          expect(`${from} ${to} ${m.get().offset}`).toBe(`${from} ${to} ${at}`);
        }
      }
      cleanup();
    });

    spec("overlay: a layer that closes gives the focus back where it shows: a page the wheel scrolled stays where it was", async () => {
      // A page as a title page lays out: a header with its button, then rows, with margins.
      const refs = { page: undefined as HostNode | undefined, button: undefined as HostNode | undefined };
      const [open, setOpen] = createSignal(false);
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.page = n)} orientation="vertical" gap={0} width={1800} height={2400} scroll="auto" scrollMargin={{ start: 96, end: 160 }}>
            <Box width={1800} height={600}>
              <Button ref={(n) => (refs.button = n)} label="Trailer" y={450} width={300} height={100} onPress={() => setOpen(true)} />
            </Box>
            {[1, 2, 3].map((i) => (
              <Button label={`Row ${i}`} width={1800} height={600} />
            ))}
          </List>
          <ScrollBar target={() => refs.page} x={1904} y={0} height={1080} show="always" />
          <Show when={open()}>
            <Layer x={0} y={0} width={1920} height={1080} trap onBack={() => setOpen(false)}>
              <Button label="Close" width={200} height={100} onPress={() => setOpen(false)} />
            </Layer>
          </Show>
        </Box>
      );
      const a = await mount(ui, ["scrollMargin", "nearestVisible", "scroll", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.button!);
      const page = metricsOf(a, refs.page!);
      expect(page.get().offset).toBe(0);
      // The wheel scrolls the page 300 down: the button still focused, 150 from the top, inside the margin.
      await a.wheel(960, 700, 0, 300);
      await a.wait(400);
      const scrolled = page.get().offset;
      expect(scrolled).toBeGreaterThan(200);
      expect(a.focused()).toBe("Trailer");
      // The layer opens over it (the button's press, a click on it); Escape closes it: the focus is back on the button and the page has not moved.
      const open_ = async () => {
        setOpen(true);
        await a.wait(20);
      };
      await open_();
      expect(a.focused()).toBe("Close");
      await a.key("Escape");
      await a.wait(400);
      expect(a.focused()).toBe("Trailer");
      expect(page.get().offset).toBe(scrolled);
      // Its own close button the same.
      await open_();
      await a.key("Enter");
      await a.wait(400);
      expect(a.focused()).toBe("Trailer");
      expect(page.get().offset).toBe(scrolled);
      cleanup();
    });

    spec("overlay: a layer whose opener is gone or hidden as it closes gives the focus to the nearest focusable still shown: the same row, then the page", async () => {
      // A setting the layer changed made the opener's row again (LinkFim's "Watch region" button, gone once a region is chosen).
      const [opener, setOpener] = createSignal(true);
      const [row, setRow] = createSignal(true);
      const [hide, setHide] = createSignal(false);
      const [open, setOpen] = createSignal(false);
      let openerRef: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <List orientation="vertical" gap={20} width={1800} height={1000}>
            <Button label="First" width={300} height={100} />
            <Show when={row()}>
              <Box hidden={hide()} width={1800} height={100}>
                <List orientation="horizontal" gap={20} width={1800} height={100}>
                  <Show when={opener()}>
                    <Button ref={(n) => (openerRef = n)} label="Opener" width={300} height={100} onPress={() => setOpen(true)} />
                  </Show>
                  <Button label="Beside" width={300} height={100} />
                </List>
              </Box>
            </Show>
            <Button label="Last" width={300} height={100} />
          </List>
          <Show when={open()}>
            <Layer x={0} y={0} width={1920} height={1080} trap onBack={() => setOpen(false)}>
              <Button label="Close" width={200} height={100} />
            </Layer>
          </Show>
        </Box>
      );
      const a = await mount(ui, ["reveal", "focusScope", "overlay"]);
      await a.layout();
      const round = async (change: () => void, expected: string) => {
        await a.focus(openerRef!);
        expect(a.focused()).toBe("Opener");
        setOpen(true);
        await a.wait(20);
        expect(a.focused()).toBe("Close");
        change();
        await a.wait(20);
        await a.key("Escape");
        await a.wait(100);
        expect(a.focused()).toBe(expected);
      };
      // The opener gone: the button beside it in the same row.
      await round(() => setOpener(false), "Beside");
      setOpener(true);
      await a.wait(20);
      // Its whole row gone: the page's list, on what now stands in the row's place.
      await round(() => setRow(false), "Last");
      setRow(true);
      await a.wait(20);
      // Its row hidden (a page kept behind another): never into it, the page's first that shows.
      await round(() => setHide(true), "First");
      cleanup();
    });

    spec("focus keeper: a focused node taken off the stage gives the focus to the nearest focusable still shown, and a key that comes while nothing has it lands it first", async () => {
      const [gone, setGone] = createSignal(false);
      let card: HostNode | undefined;
      const ui = () => (
        <AppFrame keepFocus>
          <List orientation="vertical" gap={20} width={1800} height={1000}>
            <Button label="First" width={300} height={100} />
            <List orientation="horizontal" gap={20} width={1800} height={100}>
              <Show when={!gone()}>
                <Button ref={(n) => (card = n)} label="Card" width={300} height={100} />
              </Show>
              <Button label="Beside" width={300} height={100} />
            </List>
          </List>
        </AppFrame>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      await a.focus(card!);
      expect(a.focused()).toBe("Card");
      setGone(true);
      await a.wait(FOCUS_GRACE + 50);
      // Given back after the grace where the adapter tells the loss, else by the next key, which does nothing more.
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Beside");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("First");
      cleanup();
    });

    spec("focus keeper: a click that focuses a button and opens another screen in the same update never gives the focus back to that button, so Back reaches the new screen", async () => {
      const [edit, setEdit] = createSignal(false);
      const seen: string[] = [];
      const ui = () => (
        <AppFrame keepFocus onBack={() => (seen.push("back"), true)}>
          <Show
            when={edit()}
            fallback={
              <Box width={1800} height={1000}>
                <Button label="Edit" width={300} height={100} onPress={() => setEdit(true)} />
              </Box>
            }
          >
            <Box width={1800} height={1000}>
              <Button label="Name" y={200} width={300} height={100} />
            </Box>
          </Show>
        </AppFrame>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      await a.click(100, 50);
      await a.wait(FOCUS_GRACE + 50);
      await a.key("Escape");
      expect(a.focused()).toBe("Name");
      expect(seen).toEqual(["back"]);
      cleanup();
    });

    spec("focus keeper: a key that lands the lost focus does nothing more only when it is an arrow or OK; any other key, and one with Ctrl, Cmd or Alt, goes on to the app", async () => {
      const [gone, setGone] = createSignal(false);
      const heard: string[] = [];
      const pressed: string[] = [];
      let card: HostNode | undefined;
      const ui = () => (
        <AppFrame keepFocus>
          <FocusScope
            global
            onKeyDown={(e) => {
              if (e.key.length !== 1) return false;
              heard.push(`${e.ctrl ? "Ctrl+" : ""}${e.meta ? "Cmd+" : ""}${e.alt ? "Alt+" : ""}${e.key}`);
              return true;
            }}
          >
            <List orientation="vertical" gap={20} width={1800} height={1000}>
              <Button label="First" width={300} height={100} onPress={() => pressed.push("First")} />
              <List orientation="horizontal" gap={20} width={1800} height={100}>
                <Show when={!gone()}>
                  <Button ref={(n) => (card = n)} label="Card" width={300} height={100} />
                </Show>
                <Button label="Beside" width={300} height={100} onPress={() => pressed.push("Beside")} />
              </List>
            </List>
          </FocusScope>
        </AppFrame>
      );
      const a = await mount(ui, ["focusScope", "overlay", "desktop"]);
      await a.layout();
      /** The card focused, then taken off the stage, then `send`'s key while nothing has the focus. */
      const lose = async (send: () => Promise<void>) => {
        setGone(false);
        await a.layout();
        await a.focus(card!);
        expect(a.focused()).toBe("Card");
        setGone(true);
        await a.layout();
        await send();
      };
      // A shortcut lands the focus and reaches the app's own keys (an editor's Ctrl+E opens its export).
      await lose(() => a.key("e", { ctrl: true }));
      expect(heard).toEqual(["Ctrl+e"]);
      expect(a.focused()).toBe("Beside");
      await lose(() => a.key("e", { meta: true }));
      expect(heard).toEqual(["Ctrl+e", "Cmd+e"]);
      // So does a plain letter.
      await lose(() => a.key("p"));
      expect(heard).toEqual(["Ctrl+e", "Cmd+e", "p"]);
      expect(a.focused()).toBe("Beside");
      // An arrow only lands it, and OK presses nothing: the next ones move and press from there.
      await lose(() => a.key("ArrowUp"));
      expect(a.focused()).toBe("Beside");
      await lose(() => a.key("Enter"));
      expect(a.focused()).toBe("Beside");
      expect(pressed).toEqual([]);
      await a.key("Enter");
      expect(pressed).toEqual(["Beside"]);
      await a.key("ArrowUp");
      expect(a.focused()).toBe("First");
      cleanup();
    });

    spec("focus keeper: a layer that closes with nothing to give the focus back to (opened before anything had it, or from a layer gone too) leaves it on the app, whose keys work at once", async () => {
      const [first, setFirst] = createSignal(false);
      const [second, setSecond] = createSignal(false);
      const heard: string[] = [];
      let copy: HostNode | undefined;
      const ui = () => (
        <AppFrame keepFocus>
          <FocusScope
            global
            onKeyDown={(e) => {
              if (e.key.length !== 1) return false;
              heard.push(`${e.ctrl ? "Ctrl+" : ""}${e.key}`);
              return true;
            }}
          >
            <List orientation="vertical" gap={20} width={1800} height={1000}>
              <Button label="First" width={300} height={100} />
              <Button label="Second" width={300} height={100} />
            </List>
          </FocusScope>
          <Show when={first()}>
            <Layer x={0} y={0} width={1920} height={1080} scrim="#000000cc" trap onBack={() => setFirst(false)}>
              <Button ref={(n) => (copy = n)} label="Open a copy" width={300} height={100} />
            </Layer>
          </Show>
          <Show when={second()}>
            <Layer x={0} y={0} width={1920} height={1080} trap onBack={() => setSecond(false)}>
              <Button label="Close" width={300} height={100} />
            </Layer>
          </Show>
        </AppFrame>
      );
      // Right after it closed (a shortcut comes at once), and once the grace has passed.
      for (const later of [0, FOCUS_GRACE + 50]) {
        const a = await mount(ui, ["focusScope", "overlay", "desktop"]);
        await a.layout();
        heard.length = 0;
        // Opened with the screen, before anything had the focus: a studio's first visit.
        setFirst(true);
        await a.wait(20);
        expect(a.focused()).toBe("Open a copy");
        setFirst(false);
        await a.wait(20 + later);
        await a.key("e", { ctrl: true });
        expect(heard).toEqual(["Ctrl+e"]);
        expect(a.focused()).toBe("First");
        await a.key("ArrowDown");
        expect(a.focused()).toBe("Second");
        // A layer opened from a layer that is gone by the time it closes.
        setFirst(true);
        await a.wait(20);
        await a.focus(copy!);
        setSecond(true);
        await a.wait(20);
        expect(a.focused()).toBe("Close");
        setFirst(false);
        await a.wait(20);
        setSecond(false);
        await a.wait(20 + later);
        await a.key("p");
        expect(heard).toEqual(["Ctrl+e", "p"]);
        expect(["First", "Second"]).toContain(a.focused());
        cleanup();
      }
    });

    spec("focus keeper: a toast on the screen as a layer closes never takes the lost focus, and closing that toast gives it to the app", async () => {
      const [open, setOpen] = createSignal(false);
      const toaster = createToaster({ duration: false });
      let dismiss: HostNode | undefined;
      const ui = () => (
        <AppFrame keepFocus>
          <List orientation="vertical" gap={20} width={1800} height={1000}>
            <Button label="First" width={300} height={100} />
          </List>
          <Show when={open()}>
            <Layer x={0} y={0} width={1920} height={1080} trap onBack={() => setOpen(false)}>
              <Button label="Open a copy" width={300} height={100} />
            </Layer>
          </Show>
          <Toaster toaster={toaster} render={(_, control) => <Button ref={(n) => (dismiss = n)} label="Dismiss" width={300} height={60} onPress={control.dismiss} />} />
        </AppFrame>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      setOpen(true);
      await a.wait(20);
      expect(a.focused()).toBe("Open a copy");
      // "Project opened", said while the dialog still has the focus.
      toaster.show({ title: "Opened" });
      await a.wait(20);
      setOpen(false);
      await a.wait(FOCUS_GRACE + 50);
      await a.key("ArrowRight");
      expect(a.focused()).toBe("First");
      // The toast's own button (a click), whose way back was the dialog now gone.
      await a.focus(dismiss!);
      expect(a.focused()).toBe("Dismiss");
      await a.key("Enter");
      await a.wait(50);
      expect(a.focused()).toBe("First");
      cleanup();
    });

    // A page of 20 rows, 300 tall, whose margins rest each focused row at the top: each key is a 300 px step.
    const springPage = (springScroll?: boolean | number, margin: ScrollMargin = { start: 0, end: 780 }) => {
      const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={6000} scroll="edge" scrollMargin={margin} springScroll={springScroll}>
            {Array.from({ length: 20 }, (_, i) => (
              <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} width={1800} height={300} />
            ))}
          </List>
        </Box>
      );
      return { refs, ui };
    };

    spec("springScroll: a held key glides the page: no still frame and no throw per key, and once let go it rests on the focused row without passing it", async () => {
      for (const ms of [100, 50]) {
        const { refs, ui } = springPage();
        const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
        await a.layout();
        await a.focus(refs.rows[0]!);
        const eases = !!a.ease;
        a.ease?.();
        const shown = () => -a.drawn(refs.rows[0]!).y;
        const offset = () => a.host().listState!(refs.list!)!.offset;
        const held: number[] = [];
        for (let i = 0; i < 8; i++) {
          await a.repeat("ArrowDown", 0);
          for (let t = 0; t < ms; t += 16) {
            await a.wait(16);
            held.push(shown());
          }
        }
        const target = offset();
        expect(target).toBeCloseTo(8 * 300, 0);
        const after: number[] = [];
        for (let t = 0; t < 2000; t += 16) {
          await a.wait(16);
          after.push(shown());
        }
        expect(after.at(-1)!).toBeCloseTo(target, 0);
        if (!eases) {
          cleanup();
          continue;
        }
        const frames = [...held, ...after];
        // Every frame while the key is held moves the page on, and none jumps: a 300 px step every
        // 50 ms is 96 px a frame, at most.
        for (let i = 1; i < held.length; i++) {
          expect(held[i]! - held[i - 1]!).toBeGreaterThan(0.5);
          expect(held[i]! - held[i - 1]!).toBeLessThan(150);
        }
        // Let go, it slows down to the focused row and never passes it.
        for (let i = 1; i < frames.length; i++) expect(frames[i]!).toBeGreaterThanOrEqual(frames[i - 1]! - 0.01);
        expect(Math.max(...frames)).toBeLessThanOrEqual(target + 0.5);
        cleanup();
      }
    });

    spec("springScroll: a long frame moves the page no further than two frames would", async () => {
      const { refs, ui } = springPage();
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      if (!a.ease || !a.longFrame) return void cleanup();
      a.ease();
      const shown = () => -a.drawn(refs.rows[0]!).y;
      await a.repeat("ArrowDown", 0);
      for (let i = 0; i < 4; i++) await a.wait(16);
      const before = shown();
      await a.wait(16);
      const frame = shown() - before;
      const from = shown();
      await a.longFrame(250);
      const long = shown() - from;
      // 34 ms of the spring at most, where an uncapped one would move 250 ms of it.
      expect(frame).toBeGreaterThan(1);
      expect(long).toBeLessThan(frame * 2.5);
      await a.wait(1500);
      expect(shown()).toBeCloseTo(300, 0);
      cleanup();
    });

    spec("springScroll: on a slow TV (100 ms frames) a held key keeps the page within maxLag of the focus, moving every frame with no throw, and it rests soon after the key is let go", async () => {
      const { refs, ui } = springPage();
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      if (!a.ease || !a.frameTime) return void cleanup();
      a.ease();
      a.frameTime(100);
      const shown = () => -a.drawn(refs.rows[0]!).y;
      const offset = () => a.host().listState!(refs.list!)!.offset;
      const lags: number[] = [];
      const held: number[] = [];
      // 16 keys 50 ms apart: two in each 100 ms frame.
      for (let i = 0; i < 8; i++) {
        const before = shown();
        await a.repeat("ArrowDown", 0);
        await a.repeat("ArrowDown", 0);
        expect(shown()).toBeCloseTo(before, 1); // no throw: a key moves nothing before a frame
        await a.wait(16);
        held.push(shown());
        lags.push(offset() - shown());
      }
      const target = offset();
      expect(target).toBeCloseTo(16 * 300, 0);
      // The app's maxLag is the default, 400. The pace of the keys is known from the second frame of
      // keys on: until then the page trails by at most the bound plus that frame's two keys, then by
      // no more than the bound.
      expect(Math.max(...lags)).toBeLessThanOrEqual(400 + 2 * 300);
      for (const lag of lags.slice(2)) expect(lag).toBeLessThanOrEqual(400);
      for (let i = 1; i < held.length; i++) expect(held[i]! - held[i - 1]!).toBeGreaterThan(0.5);
      let frames = 0;
      while (Math.abs(shown() - target) > 0.5 && frames < 40) {
        await a.wait(16);
        frames++;
      }
      // Rested within half a second (frames of 100 ms), and never past the focused row.
      expect(frames).toBeLessThanOrEqual(5);
      expect(shown()).toBeLessThanOrEqual(target + 0.5);
      a.frameTime(16);
      cleanup();
    });

    spec("springScroll: a list's own springScroll overrides the app's, and the wheel's steps keep the default ease", async () => {
      const run = async (own: boolean | number | undefined, wheel = false) => {
        const { refs, ui } = springPage(own);
        const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
        await a.layout();
        await a.focus(refs.rows[0]!);
        a.ease?.();
        const shown = () => -a.drawn(refs.rows[0]!).y;
        if (wheel) await a.wheel(600, 300, 0, 120);
        else await a.repeat("ArrowDown", 0);
        await a.wait(wheel ? 200 : 320);
        const at = shown();
        await a.wait(own === 3000 ? 5000 : 1500);
        expect(shown()).toBeCloseTo(300, 0);
        cleanup();
        return { eases: !!a.ease, at };
      };
      const app = await run(undefined);
      const slow = await run(3000);
      // The default 250 ms ease is there by now; a 700 ms spring is still a few pixels short, a 100 ms one is there.
      expect((await run(false)).at).toBeCloseTo(300, 0);
      expect((await run(100)).at).toBeCloseTo(300, 0);
      // The wheel steps the focus as an arrow does, with the default ease: a 3 s spring would still be on its way.
      expect((await run(3000, true)).at).toBeCloseTo(300, 0);
      if (app.eases) expect(app.at).toBeLessThan(299);
      if (slow.eases) expect(slow.at).toBeLessThan(200);
    });

    // Rails 400 tall, a grid of 3 rows 237 tall (as tall as its rows: the page scrolls it), rails again;
    // the page's gap and the grid's are 40, its margins 96 and 160, as on a TV app's Home. Row i's first
    // button is `R{i}C0`; rows 3 to 5 are the grid's.
    const gridPage = (margin: ScrollMargin = { start: 96, end: 160 }) => {
      const refs = { list: undefined as HostNode | undefined, first: [] as HostNode[] };
      // A row of 6 buttons; `first` keeps each row's first one.
      const row = (i: number, height: number) => (
        <List orientation="horizontal" gap={24} width={1920} height={height}>
          {Array.from({ length: 6 }, (_, j) => (
            <Button ref={(n) => j === 0 && (refs.first[i] = n)} label={`R${i}C${j}`} width={280} height={height} />
          ))}
        </List>
      );
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.list = n)} orientation="vertical" gap={40} width={1920} height={6000} scroll="edge" scrollMargin={margin}>
            {row(0, 400)}
            {row(1, 400)}
            {row(2, 400)}
            <List orientation="vertical" gap={40} width={1920} height={3 * 237 + 2 * 40}>
              {row(3, 237)}
              {row(4, 237)}
              {row(5, 237)}
            </List>
            {row(6, 400)}
            {row(7, 400)}
            {row(8, 400)}
          </List>
        </Box>
      );
      return { refs, ui };
    };

    spec("springScroll: rails, then a grid whose rows fit the view, then rails: every key down moves the page on, and a held key glides through with no still frame and no throw", async () => {
      const { refs, ui } = gridPage();
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.first[0]!);
      const offset = () => a.host().listState!(refs.list!)!.offset;
      // One key at a time: each one moves the page's target on, into, through and out of the grid.
      const steps: number[] = [];
      for (let i = 1; i <= 7; i++) {
        const from = offset();
        await a.key("ArrowDown");
        expect(a.focused()).toBe(`R${i}C0`);
        steps.push(offset() - from);
      }
      for (const step of steps.slice(2)) expect(step).toBeGreaterThan(50);
      for (let i = 6; i >= 1; i--) {
        const from = offset();
        await a.key("ArrowUp");
        expect(a.focused()).toBe(`R${i}C0`);
        // Back up, the page moves only for a row above the margin: never the other way.
        expect(from - offset()).toBeGreaterThanOrEqual(-0.5);
      }
      await a.key("ArrowUp");
      // Held: every frame moves on, none jumps, and it rests where the focus is, never past it.
      const eases = !!a.ease;
      a.ease?.();
      const shown = () => -a.drawn(refs.first[0]!).y;
      const held: number[] = [];
      for (let i = 0; i < 7; i++) {
        await a.repeat("ArrowDown", 0);
        for (let t = 0; t < 100; t += 16) {
          await a.wait(16);
          held.push(shown());
        }
      }
      const target = offset();
      const after: number[] = [];
      for (let t = 0; t < 2000; t += 16) {
        await a.wait(16);
        after.push(shown());
      }
      expect(a.focused()).toBe("R7C0");
      if (eases) {
        const first = held.findIndex((y, i) => i > 0 && y - held[i - 1]! > 0.5);
        for (let i = Math.max(1, first); i < held.length; i++) {
          expect(held[i]! - held[i - 1]!).toBeGreaterThan(0.5);
          expect(held[i]! - held[i - 1]!).toBeLessThan(150);
        }
        const frames = [...held, ...after];
        for (let i = 1; i < frames.length; i++) expect(frames[i]!).toBeGreaterThanOrEqual(frames[i - 1]! - 0.01);
        expect(after.at(-1)!).toBeCloseTo(target, 0);
        expect(Math.max(...frames)).toBeLessThanOrEqual(target + 0.5);
      }
      cleanup();
    });

    // Rows start at 0, 440 and 880; the grid's at 1320, 1597 and 1874 (277 apart: a row and its gap);
    // row 6 at 2151. Each key, the row it focuses and where the page goes: a row is kept between 96 from
    // the view's top and 160 from its bottom, moving as little as it takes, as the rails are.
    const gridMoves: [string, string, number][] = [
      ["ArrowDown", "R1C0", 0],
      ["ArrowDown", "R2C0", 360],
      // Into the grid and through it: one row's step each.
      ["ArrowDown", "R3C0", 637],
      ["ArrowDown", "R4C0", 914],
      // Down, Up, Down, Up: both rows show in full between the margins, so nothing moves.
      ["ArrowUp", "R3C0", 914],
      ["ArrowDown", "R4C0", 914],
      ["ArrowUp", "R3C0", 914],
      ["ArrowDown", "R4C0", 914],
      // Down, Down, then Up: the last grid row, out of the grid, and back up into it in full view.
      ["ArrowDown", "R5C0", 1191],
      ["ArrowDown", "R6C0", 1631],
      ["ArrowUp", "R5C0", 1631],
      // Up, Up: rows above the margin come in by as little as it takes, then a rail as before.
      ["ArrowUp", "R4C0", 1501],
      ["ArrowUp", "R3C0", 1224],
      ["ArrowUp", "R2C0", 784],
      ["ArrowDown", "R3C0", 784],
      // Right, Right, Left, Left in a grid row: the page stays.
      ["ArrowRight", "R3C1", 784],
      ["ArrowRight", "R3C2", 784],
      ["ArrowLeft", "R3C1", 784],
      ["ArrowLeft", "R3C0", 784],
      ["ArrowDown", "R4C0", 914],
    ];

    spec("springScroll: in a grid in a gliding page, keys 1 s apart keep the focused row between the margins as rails do: a row out of them is one row's step, a row in full view moves nothing, a turn never moves the page the wrong way, Left and Right never move it", async () => {
      const { refs, ui } = gridPage();
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.first[0]!);
      const offset = () => a.host().listState!(refs.list!)!.offset;
      for (const [key, focused, to] of gridMoves) {
        await a.key(key);
        expect(a.focused()).toBe(focused);
        expect(offset()).toBeCloseTo(to, 0);
      }
      cleanup();
    });

    spec("springScroll: in a grid in a gliding page, keys 300 ms apart (each sent while the last one's glide runs) go to the same places: no key sends the page against it, Left and Right do not move it, and every frame moves toward the target, never past it", async () => {
      const { refs, ui } = gridPage();
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.first[0]!);
      const offset = () => a.host().listState!(refs.list!)!.offset;
      const eases = !!a.ease;
      a.ease?.();
      const shown = () => -a.drawn(refs.first[0]!).y;
      let target = offset();
      for (const [key, focused, to] of gridMoves) {
        const sign = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
        await a.repeat(key, 0);
        expect(a.focused()).toBe(focused);
        expect(offset()).toBeCloseTo(to, 0);
        if (sign) expect((to - target) * sign).toBeGreaterThanOrEqual(-0.5);
        else expect(to).toBeCloseTo(target, 0);
        target = to;
        let prev = shown();
        for (let t = 0; t < 300; t += 16) {
          await a.wait(16);
          const now = shown();
          if (eases) expect(Math.abs(to - now)).toBeLessThanOrEqual(Math.abs(to - prev) + 0.01);
          prev = now;
        }
      }
      await a.wait(2000);
      expect(shown()).toBeCloseTo(914, 0);
      cleanup();
    });

    // The grid page centred: each row's middle at the view's (540), never before 0, and never further
    // than the margins (96, 160) rest the last row (`NaN` below: where the margins alone rest it, at most
    // 3431 - 920, read from the same page without centring). Rows 0 to 2 start at 0, 440, 880 (400 tall); the grid's at
    // 1320, 1597, 1874 (237); rows 6 to 8 at 2151, 2591, 3031.
    const centred: ScrollMargin = { start: 96, end: 160, align: "center" };
    const centreMoves: [string, string, number][] = [
      ["ArrowDown", "R1C0", 100],
      ["ArrowDown", "R2C0", 540],
      // Into the grid and through it: each grid row centred, a row and its gap apart.
      ["ArrowDown", "R3C0", 898.5],
      ["ArrowDown", "R4C0", 1175.5],
      // Left and Right in a row: the page stays.
      ["ArrowRight", "R4C1", 1175.5],
      ["ArrowRight", "R4C2", 1175.5],
      ["ArrowLeft", "R4C1", 1175.5],
      ["ArrowLeft", "R4C0", 1175.5],
      // Down Up Down: one row each way.
      ["ArrowDown", "R5C0", 1452.5],
      ["ArrowUp", "R4C0", 1175.5],
      ["ArrowDown", "R5C0", 1452.5],
      // Out of the grid, rows of their own height centred, to the end: the last row is not pulled up.
      ["ArrowDown", "R6C0", 1811],
      ["ArrowDown", "R7C0", 2251],
      ["ArrowDown", "R8C0", NaN],
      ["ArrowUp", "R7C0", 2251],
      ["ArrowUp", "R6C0", 1811],
      ["ArrowUp", "R5C0", 1452.5],
      ["ArrowUp", "R4C0", 1175.5],
      ["ArrowUp", "R3C0", 898.5],
      ["ArrowUp", "R2C0", 540],
      ["ArrowUp", "R1C0", 100],
      // At the top the page stays at its start.
      ["ArrowUp", "R0C0", 0],
    ];

    spec("scrollMargin: centred, a first row that fits in the view (a billboard) keeps the page at its start while the focus moves in it", async () => {
      const refs = { page: undefined as HostNode | undefined, top: undefined as HostNode | undefined };
      const buttons = (label: string, height: number, ref?: (n: HostNode) => void) => (
        <List orientation="horizontal" gap={24} width={1800} height={height}>
          {Array.from({ length: 3 }, (_, j) => (
            <Button ref={(n) => j === 0 && ref?.(n)} label={`${label}.${j}`} width={280} height={height} />
          ))}
        </List>
      );
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.page = n)} orientation="vertical" gap={40} width={1920} height={4000} scroll="edge" scrollMargin={centred}>
            {/* An 860 tall billboard: its actions and its thumbnails low in it, in a vertical list of their own. */}
            <Box width={1920} height={860}>
              <List orientation="vertical" y={600} gap={24} width={1800}>
                {buttons("Action", 64, (n) => (refs.top = n))}
                {buttons("Thumb", 90)}
              </List>
            </Box>
            {buttons("R1", 400)}
            {buttons("R2", 400)}
            {buttons("R3", 400)}
          </List>
        </Box>
      );
      const a = await mount(ui, ["scrollMargin", "scroll"]);
      await a.layout();
      await a.focus(refs.top!);
      const m = metricsOf(a, refs.page!);
      // In the billboard the page stays at its start: its rows would each be centred past it otherwise.
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Thumb.0");
      expect(m.get().offset).toBeCloseTo(0, 0);
      await a.key("ArrowRight");
      expect(m.get().offset).toBeCloseTo(0, 0);
      // The rows after it are centred as always (R1 at 900, 400 tall: its middle at 540).
      await a.key("ArrowDown");
      expect(a.focused()).toMatch(/^R1\./);
      expect(m.get().offset).toBeCloseTo(560, 0);
      await a.key("ArrowUp");
      expect(a.focused()).toMatch(/^Thumb\./);
      expect(m.get().offset).toBeCloseTo(0, 0);
      cleanup();
    });

    // Rails (0 and 440, 400 tall), a list of 10 rows (135 tall, 16 apart) with no height of its own in a
    // clip box that shows 4 of them (880 to 1468), a grid of 3 rows (1508, 1785 and 2062, 237 tall), and
    // rails again (2339 and on). The list scrolls itself in its box, by at most 906: 6 rows.
    const clippedPage = (margin: ScrollMargin, fixed: boolean) => {
      const refs = { page: undefined as HostNode | undefined, list: undefined as HostNode | undefined, clip: undefined as HostNode | undefined, first: undefined as HostNode | undefined };
      const row = (label: string, height: number, ref?: (n: HostNode) => void) => (
        <List orientation="horizontal" gap={24} width={1800} height={height}>
          {Array.from({ length: 3 }, (_, j) => (
            <Button ref={(n) => j === 0 && ref?.(n)} label={j ? `${label}.${j}` : label} width={280} height={height} />
          ))}
        </List>
      );
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.page = n)} orientation="vertical" gap={40} width={1920} height={6000} scroll="edge" scrollMargin={margin}>
            {row("R0", 400, (n) => (refs.first = n))}
            {row("R1", 400)}
            <Box ref={(n) => (refs.clip = n)} width={1800} height={4 * 151 - 16} clip>
              <List ref={(n) => (refs.list = n)} orientation="vertical" y={0} gap={16} scroll={fixed ? "edge" : "always"} fixedFocus={fixed || undefined}>
                {Array.from({ length: 10 }, (_, i) => row(`L${i}`, 135))}
              </List>
            </Box>
            <List orientation="vertical" gap={40} width={1920} height={3 * 237 + 2 * 40}>
              {row("G0", 237)}
              {row("G1", 237)}
              {row("G2", 237)}
            </List>
            {row("R2", 400)}
            {row("R3", 400)}
            {row("R4", 400)}
          </List>
        </Box>
      );
      return { refs, ui };
    };
    // Each key, the row it focuses, where the page goes and where the list does.
    type ClippedMove = [key: string, focused: string, page: number, list: number];
    const clippedMoves = (center: boolean, fixed: boolean): ClippedMove[] => {
      const moves: ClippedMove[] = [];
      const go = (key: string, focused: string, page: number, list: number) => moves.push([key, focused, page, list]);
      // Fixed focus keeps the row at the box's start until the list is at its end (row 6), and the focus
      // then moves along the box; without it, `scroll="always"` brings every row to the box's start.
      const at = (i: number) => (fixed ? Math.min(906, i * 151) : i * 151);
      // Centred, the page follows the place the focused row shows at in the box; between margins the box
      // is one row of the page, brought in whole, once: its end at 920 from above, its start at 96 from below.
      const page = (i: number, offset: number, whole: number) => (center ? 880 + i * 151 - offset + 67.5 - 540 : whole);
      go("ArrowDown", "R1", center ? 100 : 0, 0);
      for (let i = 0; i <= 3; i++) go("ArrowDown", `L${i}`, page(i, at(i), 548), at(i));
      // A turn in the list, and Right and Left in a row of it.
      go("ArrowUp", "L2", page(2, at(2), 548), at(2));
      go("ArrowDown", "L3", page(3, at(3), 548), at(3));
      go("ArrowRight", "L3.1", page(3, at(3), 548), at(3));
      go("ArrowLeft", "L3", page(3, at(3), 548), at(3));
      for (let i = 4; i <= 9; i++) go("ArrowDown", `L${i}`, page(i, at(i), 548), at(i));
      // Out of it, through the grid, and back up into it on its last row.
      const grid = center ? [1086.5, 1363.5, 1640.5, 1999, 1640.5, 1363.5, 1086.5] : [825, 1102, 1379, 1819, 1819, 1689, 1412];
      ["G0", "G1", "G2", "R2", "G2", "G1", "G0"].forEach((focused, i) => go(i < 4 ? "ArrowDown" : "ArrowUp", focused, grid[i]!, at(9)));
      for (let i = 9; i >= 0; i--) go("ArrowUp", `L${i}`, page(i, at(i), 784), at(i));
      go("ArrowUp", "R1", center ? 100 : 344, 0);
      go("ArrowUp", "R0", 0, 0);
      return moves;
    };

    for (const center of [true, false]) {
      for (const fixed of [true, false]) {
        for (const spring of [false, true]) {
          // With fixed focus, the margins applied after it and before it: the order does not matter.
          for (const first of fixed ? [false, true] : [false]) {
            const extensions: FeatureName[] = [...(first ? (["springScroll", "scrollMargin"] as const) : []), ...(fixed ? (["fixedFocus"] as const) : []), "scrollMargin", ...(spring ? (["springScroll"] as const) : []), "reveal", "focusScope", "overlay"];
            if (first && !spring) extensions.shift();
            const margin: ScrollMargin = center ? centred : { start: 96, end: 160 };
            const name = `${spring ? "springScroll" : "scrollMargin"}: a list in a clip box in a page (${center ? "centred" : "margins"}${fixed ? ", fixed focus" : ""}${first ? ", the margins applied first" : ""})`;
            // Without the spring, a grid between margins is brought in whole, which is not this spec's matter.
            const exact = (focused: string) => center || spring || focused.startsWith("L");
            for (const pace of [1000, 300]) {
              spec(`${name} scrolls itself and the page goes where the focused row shows, never to one the box hides; no key sends the page against it: keys ${pace} ms apart`, async () => {
                const { refs, ui } = clippedPage(margin, fixed);
                const a = await mount(ui, extensions);
                await a.layout();
                await a.focus(refs.first!);
                const state = (n: HostNode) => a.host().listState!(n)!.offset;
                a.ease?.();
                let target = 0;
                const got: ClippedMove[] = [];
                const moves = clippedMoves(center, fixed);
                for (const [key, focused, page] of moves) {
                  await a.repeat(key, 0);
                  await a.wait(pace);
                  const now = state(refs.page!);
                  got.push([key, a.focused()!, exact(focused) ? Math.round(now * 2) / 2 : page, Math.round(state(refs.list!))]);
                }
                expect(got).toEqual(moves);
                for (const [key, , now] of got) {
                  if (key === "ArrowDown") expect(now).toBeGreaterThanOrEqual(target - 0.5);
                  else if (key === "ArrowUp") expect(now).toBeLessThanOrEqual(target + 0.5);
                  else expect(now).toBeCloseTo(target, 0);
                  target = now;
                }
                cleanup();
              });
            }
            spec(`${name}: a held key goes through it, the page never turning back, and rests where single keys do`, async () => {
              const { refs, ui } = clippedPage(margin, fixed);
              const a = await mount(ui, extensions);
              await a.layout();
              await a.focus(refs.first!);
              const eases = !!a.ease;
              a.ease?.();
              const shown = () => -a.drawn(refs.first!).y;
              const moves = clippedMoves(center, fixed);
              const run = async (key: string, times: number, focused: string) => {
                const sign = key === "ArrowDown" ? 1 : -1;
                let prev = shown();
                for (let i = 0; i < times; i++) {
                  await a.repeat(key, 0);
                  for (let t = 0; t < 100; t += 16) {
                    await a.wait(16);
                    const now = shown();
                    if (eases) expect((now - prev) * sign).toBeGreaterThanOrEqual(-0.5);
                    prev = now;
                  }
                }
                await a.wait(2000);
                expect(a.focused()).toBe(focused);
                const [, , page, list] = moves.filter((m) => m[0] === key && m[1] === focused).at(-1)!;
                if (exact(focused)) expect(shown()).toBeCloseTo(page, 0);
                expect(a.host().listState!(refs.list!)!.offset).toBeCloseTo(list, 0);
              };
              await run("ArrowDown", 11, "L9");
              await run("ArrowDown", 4, "R2");
              await run("ArrowUp", 13, "L0");
              await run("ArrowUp", 2, "R0");
              cleanup();
            });
          }
        }
      }
    }

    // A page of chips and a long Card Grid, which makes only the rows near the view: a held key reaches rows
    // not made yet, whose stand-ins take the focus and hand it to the row's card once made.
    const longGrid = (margin: ScrollMargin, bar = false) => {
      const refs = { page: undefined as HostNode | undefined, chip: undefined as HostNode | undefined, grid: undefined as HostNode | undefined };
      const cards = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ id: `t${from + i}`, title: `Title ${from + i}` }));
      const [items, setItems] = createSignal(cards(0, 160));
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (refs.page = n)} orientation="vertical" gap={24} width={1920} scroll="edge" scrollMargin={margin}>
            <List orientation="horizontal" height={48}>
              <Button ref={(n) => (refs.chip = n)} label="Chip" width={200} height={48} />
            </List>
            <CardGrid ref={(n: HostNode) => (refs.grid = n)} x={64} width={1792} columns={7} items={items()} fixedFocus focusMask={focusMask()} />
          </List>
          {bar && <ScrollBar target={() => refs.page} x={1904} y={0} height={1080} show="always" />}
        </Box>
      );
      return { refs, ui, more: (n: number) => setItems((all) => [...all, ...cards(all.length, n)]) };
    };

    for (const center of [true, false]) {
      for (const pace of [100, 50]) {
        spec(`springScroll: a key held ${pace} ms apart down a long Card Grid glides over rows not made yet, and as more come, with no jump, and rests on the focused row (${center ? "centred" : "margins"})`, async () => {
          const { refs, ui, more } = longGrid(center ? centred : { start: 96, end: 160 });
          const a = await mount(ui, ["fixedFocus", "scrollMargin", "springScroll", "reveal", "focusScope", "overlay"]);
          await settle(a);
          await a.focus(refs.chip!);
          await a.key("ArrowDown");
          await settle(a);
          expect(a.focused()).toBe("Title 0");
          const eases = !!a.ease;
          a.ease?.();
          const shown = () => -a.drawn(refs.chip!).y;
          const offset = () => a.host().listState!(refs.page!)!.offset;
          const start = shown();
          let prev = start;
          const steps: number[] = [];
          const frame = async () => {
            await a.wait(16);
            const now = shown();
            steps.push(now - prev);
            prev = now;
          };
          for (let i = 0; i < 14; i++) {
            await a.repeat("ArrowDown", 0);
            if (i === 6) more(40);
            for (let t = 0; t < pace; t += 16) await frame();
          }
          for (let t = 0; t < 2000; t += 16) await frame();
          expect(a.focused()).toBe("Title 98");
          expect(shown() - start).toBeCloseTo(offset(), 0);
          if (eases) {
            // A held key moves the page about a row per key: far less than a row in any one frame.
            expect(Math.max(...steps)).toBeLessThan(240);
            expect(Math.min(...steps)).toBeGreaterThanOrEqual(-0.5);
          }
          cleanup();
        });
      }
    }

    for (const spring of [true, false]) {
      const extensions: FeatureName[] = ["fixedFocus", "scrollMargin", ...(spring ? (["springScroll"] as const) : []), "reveal", "focusScope", "overlay", "scroll"];
      const on = spring ? "the spring" : "the default ease";

      spec(`fixedFocus: a page that scrolls a grid under its focus mask keeps the mask still on the stage, and moves it only as far as its place there changes (${on})`, async () => {
        const { refs, ui } = longGrid(centred);
        const a = await mount(ui, extensions);
        await settle(a);
        await a.focus(refs.chip!);
        await a.key("ArrowDown");
        await settle(a);
        const eases = !!a.ease;
        a.ease?.();
        const mask = maskOf(a, refs.grid!);
        const ring = () => ({ x: a.drawn(mask).x, y: a.drawn(mask).y });
        const card = () => a.drawn(a.host().activeNode!() as HostNode);
        const page = () => -a.drawn(refs.chip!).y;
        let path: { x: number; y: number }[] = [];
        const frames = async (ms: number) => {
          for (let t = 0; t < ms; t += 16) {
            await a.wait(16);
            path.push(ring());
          }
        };
        /** Presses `key` `times`, `gap` ms apart, then rests: the ring's path, from where it was. */
        const go = async (key: string, times: number, gap: number) => {
          path = [ring()];
          for (let i = 0; i < times; i++) {
            await a.repeat(key, 0);
            await frames(gap);
          }
          await frames(1500);
          // At rest it is around the focused card.
          expect(ring().y).toBeCloseTo(card().y, 0);
          expect(ring().x).toBeCloseTo(card().x, 0);
          return path;
        };
        const still = (of: { y: number }[]) => Math.max(...of.map((p) => Math.abs(p.y - of[0]!.y)));
        /** It went from its first place to its last one with no step back and none past it. */
        const straight = (of: { y: number }[]) => {
          const way = Math.sign(of.at(-1)!.y - of[0]!.y);
          for (let i = 1; i < of.length; i++) expect((of[i]!.y - of[i - 1]!.y) * way).toBeGreaterThanOrEqual(-0.01);
        };

        // Row 1 to row 2 (the page starts to centre): straight to its new place, in more than a frame or two.
        const second = await go("ArrowDown", 1, 1000);
        if (eases) {
          straight(second);
          expect(Math.max(...second.slice(1).map((p, i) => Math.abs(p.y - second[i]!.y)))).toBeLessThan(Math.max(60, Math.abs(second.at(-1)!.y - second[0]!.y) / 2));
        }
        await go("ArrowDown", 3, 100);
        // In the middle, whatever the pace and however long the frames: not a pixel.
        for (const [key, times, gap, ms] of [
          ["ArrowDown", 2, 1000, 16],
          ["ArrowDown", 3, 300, 16],
          ["ArrowUp", 3, 300, 16],
          ["ArrowDown", 6, 100, 16],
          ["ArrowUp", 6, 50, 16],
          ["ArrowDown", 5, 48, 70],
        ] as const) {
          a.frameTime?.(ms);
          const from = page();
          const held = await go(key, times, gap);
          a.frameTime?.(16);
          expect(Math.abs(page() - from)).toBeGreaterThan(200);
          expect(still(held)).toBeLessThan(0.01);
        }
        // A turn on the way, and a move along the row: only sideways.
        path = [ring()];
        await a.repeat("ArrowDown", 64);
        await frames(64);
        await a.repeat("ArrowUp", 0);
        await frames(80);
        await a.repeat("ArrowRight", 0);
        await frames(48);
        await a.repeat("ArrowDown", 0);
        await frames(1500);
        expect(still(path)).toBeLessThan(0.01);
        expect(path.at(-1)!.x - path[0]!.x).toBeGreaterThan(100);
        expect(ring().x).toBeCloseTo(card().x, 0);

        // To the grid's end, where the page stops and the ring goes on alone.
        const end = await go("ArrowDown", 30, 50);
        if (eases) straight(end);
        // And back to its start.
        const back = await go("ArrowUp", 22, 50);
        if (eases) straight(back);
        cleanup();
      });

      spec(`fixedFocus: the wheel takes the focus mask along with its card, at rest and on the way (${on})`, async () => {
        const { refs, ui } = longGrid(centred, true);
        const a = await mount(ui, extensions);
        await settle(a);
        await a.focus(refs.chip!);
        for (let i = 0; i < 6; i++) await a.key("ArrowDown");
        await settle(a);
        a.ease?.();
        const mask = maskOf(a, refs.grid!);
        const off = () => a.drawn(mask).y - a.drawn(a.host().activeNode!() as HostNode).y;
        await a.mouseMove(900, 500);
        const at = a.drawn(mask).y;
        await a.wheel(900, 500, 0, 150);
        expect(Math.abs(a.drawn(mask).y - at)).toBeGreaterThan(50);
        expect(off()).toBeCloseTo(0, 0);
        // A key, then the wheel before its glide is over.
        await a.repeat("ArrowDown", 64);
        await a.wheel(900, 500, 0, -120);
        await a.wait(800);
        expect(off()).toBeCloseTo(0, 0);
        cleanup();
      });
    }

    spec("fixedFocus: between margins the mask moves on the stage only until its row rests at the margin", async () => {
      const { refs, ui } = longGrid({ start: 96, end: 160 });
      const a = await mount(ui, ["fixedFocus", "scrollMargin", "springScroll", "reveal", "focusScope", "overlay"]);
      await settle(a);
      await a.focus(refs.chip!);
      await a.key("ArrowDown");
      await settle(a);
      a.ease?.();
      const mask = maskOf(a, refs.grid!);
      const run = async (key: string, times: number, gap: number) => {
        const path = [a.drawn(mask).y];
        for (let i = 0; i < times; i++) {
          await a.repeat(key, 0);
          for (let t = 0; t < gap; t += 16) {
            await a.wait(16);
            path.push(a.drawn(mask).y);
          }
        }
        for (let t = 0; t < 1500; t += 16) {
          await a.wait(16);
          path.push(a.drawn(mask).y);
        }
        expect(a.drawn(mask).y).toBeCloseTo(a.drawn(a.host().activeNode!() as HostNode).y, 0);
        return path;
      };
      await run("ArrowDown", 4, 300);
      const down = await run("ArrowDown", 5, 100);
      expect(Math.max(...down) - Math.min(...down)).toBeLessThan(0.01);
      // Turned back, it first crosses the view, then holds at the other margin.
      const up = await run("ArrowUp", 4, 300);
      for (let i = 1; i < up.length; i++) expect(up[i]! - up[i - 1]!).toBeLessThanOrEqual(0.01);
      const on = await run("ArrowUp", 4, 100);
      expect(Math.max(...on) - Math.min(...on)).toBeLessThan(0.01);
      cleanup();
    });

    /** Every card made in the rows of a windowed grid, with its place and the title it draws. */
    const gridCards = (a: FeatureApp, grid: HostNode) => {
      const kids = (n: HostNode) => a.host().childNodes!(n);
      const title = (n: HostNode): string => a.text(n) || kids(n).map(title).find(Boolean) || "";
      // A row's box holds its stand-in and its row (a flat grid's first one its title too).
      return kids(grid).flatMap((box, r) => kids(kids(box).at(-1)!).map((card, c) => ({ card, r, c, title: title(card) })));
    };

    for (const flat of [false, true]) {
      spec(`a long Card Grid${flat ? " (flat)" : ""} reuses its rows: a held key makes no card, down or up, with a page appended or past a short last row, and every card shows its own title`, async () => {
        const cards = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ id: `t${from + i}`, title: `Title ${from + i}` }));
        const [items, setItems] = createSignal(cards(0, 130));
        let grid: HostNode | undefined;
        const pressed: string[] = [];
        const more = { columns: 7, cardWidth: 200, showText: true, autofocus: true, onSelect: (item: { title: string }) => pressed.push(item.title) };
        const ui = () => (
          <Box width={1920} height={1080}>
            {flat ? (
              <List ref={(n) => (grid = n)} orientation="vertical" width={1920} height={1080} scroll="auto">
                <CardGrid flat items={items()} {...more} />
              </List>
            ) : (
              <CardGrid x={64} width={1792} height={1000} items={items()} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (grid = n)} {...more} />
            )}
          </Box>
        );
        const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
        await settle(a);
        // At rest the grid makes the rows a held key needs, a card a frame.
        await a.wait(1500);
        await a.layout();
        const made = new Set(gridCards(a, grid!).map((x) => x.card));
        expect(made.size).toBeGreaterThan(20);
        expect(made.size).toBeLessThan(80);
        const check = () => {
          for (const { card, r, c, title } of gridCards(a, grid!)) {
            expect(made.has(card)).toBe(true);
            if (r * 7 + c < items().length) expect(title).toBe(`Title ${r * 7 + c}`);
          }
        };
        for (let i = 0; i < 4; i++) await a.key("ArrowRight");
        for (let i = 1; i <= 33; i++) {
          // Then 33 full rows and 3 cards in the last one.
          if (i === 10) setItems((all) => [...all, ...cards(all.length, 104)]);
          await a.repeat("ArrowDown");
          check();
          expect(a.focused()).toBe(`Title ${i < 33 ? i * 7 + 4 : 233}`);
        }
        await settle(a);
        await a.key("Enter");
        expect(pressed).toEqual(["Title 233"]);
        // The short last row: Right goes no further, and Up comes back to full rows.
        await a.key("ArrowRight");
        expect(a.focused()).toBe("Title 233");
        for (let i = 32; i >= 0; i--) {
          await a.repeat("ArrowUp");
          check();
          expect(a.focused()).toBe(`Title ${i * 7 + 2}`);
        }
        await settle(a);
        check();
        cleanup();
      });
    }

    for (const flat of [false, true]) {
      spec(`a long Card Grid${flat ? " (flat)" : ""} where a card is slow to make: a key brings a row's places with the card the focus lands on, Left and Right find theirs, and the others follow`, async () => {
        const items = Array.from({ length: 140 }, (_, i) => ({ id: `t${i}`, title: `Title ${i}` }));
        let grid: HostNode | undefined;
        const more = { items, columns: 7, cardWidth: 200, showText: true, autofocus: true };
        const ui = () => (
          <Box width={1920} height={1080}>
            {flat ? (
              <List ref={(n) => (grid = n)} orientation="vertical" width={1920} height={1080} scroll="auto">
                <CardGrid flat {...more} />
              </List>
            ) : (
              <CardGrid x={64} width={1792} height={1000} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (grid = n)} {...more} />
            )}
          </Box>
        );
        const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
        await a.layout();
        // Every look at the clock takes 20 ms, so a card does too, and a row of 7 more than two frames.
        const now = performance.now;
        let spent = 0;
        performance.now = () => now.call(performance) + (spent += 20);
        // Just shown: the spare rows have not filled yet.
        await a.wait(400);
        const row = (r: number) => gridCards(a, grid!).filter((x) => x.r === r);
        let places = 0;
        for (let r = 1; r <= 8; r++) {
          await a.repeat("ArrowDown");
          expect(a.focused()).toBe(`Title ${r * 7}`);
          const cards = row(r);
          expect(cards).toHaveLength(7);
          // A card is its own or a place, never another row's.
          for (const { c, title } of cards) expect(["", `Title ${r * 7 + c}`]).toContain(title);
          places += cards.filter((x) => !x.title).length;
        }
        expect(places).toBeGreaterThan(6);
        // Along the row, on cards that may not be there yet.
        for (let c = 1; c < 7; c++) {
          await a.repeat("ArrowRight");
          expect(a.focused()).toBe(`Title ${56 + c}`);
        }
        // Then down and up in that column.
        await a.repeat("ArrowDown");
        expect(a.focused()).toBe("Title 69");
        await a.repeat("ArrowUp");
        expect(a.focused()).toBe("Title 62");
        // Once the focus rests every place has its card.
        await a.wait(2500);
        await a.layout();
        for (const r of [7, 8, 9]) expect(row(r).map((x) => x.title)).toEqual(Array.from({ length: 7 }, (_, c) => `Title ${r * 7 + c}`));
        performance.now = now;
        cleanup();
      });
    }

    // Where the margins alone rest the grid page's last row.
    const lastRest = async (extensions: readonly FeatureName[]) => {
      const { refs, ui } = gridPage();
      const a = await mount(ui, extensions);
      await a.layout();
      await a.focus(refs.first[0]!);
      for (let i = 0; i < 8; i++) await a.key("ArrowDown");
      expect(a.focused()).toBe("R8C0");
      const end = a.host().listState!(refs.list!)!.offset;
      cleanup();
      return end;
    };

    for (const spring of [false, true]) {
      spec(`scrollMargin: align "center" puts each focused row, a rail or a grid's row, at the view's middle${spring ? " with springScroll" : ""}: never before the page's start or past where the margins rest the last row, Left and Right never move it, a turn is one row each way`, async () => {
        const extensions: FeatureName[] = spring ? ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"] : ["scrollMargin", "reveal", "focusScope", "overlay"];
        const end = await lastRest(extensions);
        expect(end).toBeLessThanOrEqual(3431 - 920 + 0.5);
        const { refs, ui } = gridPage(centred);
        const a = await mount(ui, extensions);
        await a.layout();
        await a.focus(refs.first[0]!);
        const offset = () => a.host().listState!(refs.list!)!.offset;
        expect(offset()).toBeCloseTo(0, 0);
        for (const [key, focused, to] of centreMoves) {
          await a.key(key);
          expect(a.focused()).toBe(focused);
          expect(offset()).toBeCloseTo(Number.isNaN(to) ? end : to, 0);
        }
        // Where the page is going is where it draws once the scroll ends.
        await a.wait(2000);
        expect(-a.drawn(refs.first[0]!).y).toBeCloseTo(0, 0);
        cleanup();
      });
    }

    for (const spring of [false, true]) {
      spec(`scrollMargin: align "center" keeps the focused grid row in the middle when the grid lays out after the key (its rows grow), not where the reveal shows the whole grid${spring ? " with springScroll" : ""}`, async () => {
        const first: HostNode[] = [];
        let list: HostNode | undefined;
        const [tall, setTall] = createSignal(200);
        const row = (i: number, height: () => number) => (
          <List orientation="horizontal" gap={24} width={1920} height={height()}>
            {Array.from({ length: 4 }, (_, j) => (
              <Button ref={(n) => j === 0 && (first[i] = n)} label={`R${i}C${j}`} width={280} height={height()} />
            ))}
          </List>
        );
        const ui = () => (
          <Box width={1920} height={1080}>
            <List ref={(n) => (list = n)} orientation="vertical" gap={40} width={1920} height={6000} scroll="edge" scrollMargin={centred}>
              {row(0, () => 400)}
              {row(1, () => 400)}
              {row(2, () => 400)}
              <List orientation="vertical" gap={40} width={1920} height={3 * tall() + 2 * 40}>
                {row(3, tall)}
                {row(4, tall)}
                {row(5, tall)}
              </List>
              {row(6, () => 400)}
              {row(7, () => 400)}
            </List>
          </Box>
        );
        const a = await mount(ui, spring ? ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"] : ["scrollMargin", "reveal", "focusScope", "overlay"]);
        await a.layout();
        await a.focus(first[0]!);
        const offset = () => a.host().listState!(list!)!.offset;
        for (let i = 0; i < 3; i++) await a.key("ArrowDown");
        expect(a.focused()).toBe("R3C0");
        // The grid starts at 1320; its first row, 200 tall, centred.
        expect(offset()).toBeCloseTo(1320 + 100 - 540, 0);
        setTall(237);
        await a.layout();
        await a.wait(1000);
        expect(a.focused()).toBe("R3C0");
        expect(offset()).toBeCloseTo(1320 + 118.5 - 540, 0);
        cleanup();
      });
    }

    spec('springScroll: with align "center" keys 300 ms apart go to the same places, no key sends the page against it, and every frame moves toward the target, never past it', async () => {
      const end = await lastRest(["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      const { refs, ui } = gridPage(centred);
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.first[0]!);
      const offset = () => a.host().listState!(refs.list!)!.offset;
      const eases = !!a.ease;
      a.ease?.();
      const shown = () => -a.drawn(refs.first[0]!).y;
      let target = offset();
      for (const [key, focused, at] of centreMoves) {
        const to = Number.isNaN(at) ? end : at;
        const sign = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
        await a.repeat(key, 0);
        expect(a.focused()).toBe(focused);
        expect(offset()).toBeCloseTo(to, 0);
        if (sign) expect((to - target) * sign).toBeGreaterThanOrEqual(-0.5);
        else expect(to).toBeCloseTo(target, 0);
        target = to;
        let prev = shown();
        for (let t = 0; t < 300; t += 16) {
          await a.wait(16);
          const now = shown();
          if (eases) expect(Math.abs(to - now)).toBeLessThanOrEqual(Math.abs(to - prev) + 0.01);
          prev = now;
        }
      }
      cleanup();
    });

    spec('springScroll: with align "center" on a slow TV (100 ms frames) a held key keeps the page within maxLag of the focus, moving every frame with no throw, and it rests soon after the key is let go', async () => {
      const { refs, ui } = springPage(undefined, { align: "center" });
      const a = await mount(ui, ["springScroll", "scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      if (!a.ease || !a.frameTime) return void cleanup();
      a.ease();
      a.frameTime(100);
      const shown = () => -a.drawn(refs.rows[0]!).y;
      const offset = () => a.host().listState!(refs.list!)!.offset;
      const lags: number[] = [];
      const held: number[] = [];
      for (let i = 0; i < 8; i++) {
        const before = shown();
        await a.repeat("ArrowDown", 0);
        await a.repeat("ArrowDown", 0);
        expect(shown()).toBeCloseTo(before, 1);
        await a.wait(16);
        held.push(shown());
        lags.push(offset() - shown());
      }
      const target = offset();
      // Row 16 (at 4800, 300 tall) centred: 4800 + 150 - 540.
      expect(target).toBeCloseTo(16 * 300 + 150 - 540, 0);
      expect(Math.max(...lags)).toBeLessThanOrEqual(400 + 2 * 300);
      for (const lag of lags.slice(2)) expect(lag).toBeLessThanOrEqual(400);
      // Each frame moves on once the page leaves its start (rows 1 and 2 are centred at 0 and 60).
      for (let i = 2; i < held.length; i++) expect(held[i]! - held[i - 1]!).toBeGreaterThan(0.5);
      let frames = 0;
      while (Math.abs(shown() - target) > 0.5 && frames < 40) {
        await a.wait(16);
        frames++;
      }
      expect(frames).toBeLessThanOrEqual(5);
      expect(shown()).toBeLessThanOrEqual(target + 0.5);
      a.frameTime(16);
      cleanup();
    });

    spec("scrollMargin: a key eases the page all the way to the margin, and so does a row that grows on the way: it never jumps", async () => {
      let list: HostNode | undefined;
      const rows: HostNode[] = [];
      const [grown, setGrown] = createSignal(0);
      // A margin much smaller than a row: the margin's own part of the scroll is not a step of its own.
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (list = n)} orientation="vertical" gap={0} width={1800} scroll="edge" scrollMargin={60}>
            {Array.from({ length: 10 }, (_, i) => (
              <Button ref={(n) => (rows[i] = n)} label={`Row ${i}`} width={1800} height={i === 5 ? 300 + grown() : 300} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["scrollMargin", "reveal", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(rows[0]!);
      for (let i = 1; i <= 3; i++) await a.key("ArrowDown");
      const eases = !!a.ease;
      a.ease?.();
      const shown = () => -a.drawn(rows[0]!).y;
      const offset = () => a.host().listState!(list!)!.offset;
      const press = async (key: string, to: number) => {
        const from = shown();
        await a.repeat(key, 17);
        expect(offset()).toBeCloseTo(to, 0);
        // Where no clock runs the eases, the page is there at once.
        if (eases) expect(shown()).toBeCloseTo(from, 0);
        await a.wait(48);
        if (eases) expect(Math.abs(shown() - to)).toBeGreaterThan(20);
      };
      await press("ArrowDown", 480);
      await a.wait(400);
      expect(shown()).toBeCloseTo(480, 0);
      await press("ArrowDown", 780);
      // Row 5 grows on the way: the page goes on to its new end from where it draws.
      const from = shown();
      setGrown(20);
      await a.wait(33);
      expect(offset()).toBeCloseTo(800, 0);
      if (eases) expect(shown() - from).toBeLessThan(120);
      await a.wait(400);
      expect(shown()).toBeCloseTo(800, 0);
      for (let i = 4; i >= 3; i--) await a.key("ArrowUp");
      await press("ArrowUp", 540);
      await a.wait(400);
      expect(shown()).toBeCloseTo(540, 0);
      cleanup();
    });

    spec("scrollMargin: a number keeps the same room at both ends, and with scroll auto the focused row rests `start` below the top", async () => {
      const { refs, ui } = marginPage("auto", 120);
      const a = await mount(ui, ["scrollMargin", "scroll"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      for (let i = 1; i <= 4; i++) {
        await a.key("ArrowDown");
        expect(m.get().offset).toBeCloseTo(i * 300 - 120, 0);
      }
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Row 3");
      expect(m.get().offset).toBeCloseTo(780, 0);
      cleanup();
    });

    spec("scrollMargin: focus given at once (Back) to a far row lands between the margins on the first frame", async () => {
      const { refs, ui } = marginPage();
      const a = await mount(ui, ["scrollMargin", "scroll", "focusScope", "overlay"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      a.host().focus(refs.rows[6]!, { instant: true });
      await a.wait(20);
      expect(a.focused()).toBe("Row 6");
      // Row 6 (1800 to 2100) ends 150 before the view's end.
      expect(m.get().offset).toBeCloseTo(1170, 0);
      await a.layout();
      const b = a.host().bounds!(refs.rows[6]!);
      expect(b.y + b.height).toBeCloseTo(930, 0);
      cleanup();
    });

    spec("scrollMargin: the wheel scrolls as always, and the next arrow lands on the row that shows between the margins", async () => {
      const { refs, ui } = marginPage();
      const a = await mount(ui, ["scrollMargin", "scroll", "nearestVisible"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      await a.mouseMove(900, 500);
      await a.wheel(900, 500, 0, 500);
      expect(m.get().offset).toBeCloseTo(500, 0);
      expect(a.focused()).toBe("Row 0");
      // Row 2 (600 to 900) shows in full but starts within the 200 kept at the top: row 3 is the first between the margins.
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 3");
      expect(m.get().offset).toBeCloseTo(500, 0);
      cleanup();
    });

    spec("scrollMargin: a click on a row that shows in full moves nothing, even within the margins", async () => {
      const { refs, ui } = marginPage();
      const a = await mount(ui, ["scrollMargin", "scroll"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      for (let i = 1; i <= 3; i++) await a.key("ArrowDown");
      expect(m.get().offset).toBeCloseTo(270, 0);
      await a.wait(400);
      // Row 1 shows at 30 to 330, within the 200 kept at the top.
      await a.layout();
      await a.mouseMove(900, 100);
      await a.mouseDown(900, 100);
      await a.mouseUp(900, 100);
      expect(a.focused()).toBe("Row 1");
      await a.wait(400);
      expect(m.get().offset).toBeCloseTo(270, 0);
      // The next key goes on as always, between the margins.
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Row 0");
      expect(m.get().offset).toBeCloseTo(0, 0);
      cleanup();
    });

    spec("scrollMargin: a list with fixedFocus keeps its place and ignores the margins", async () => {
      const { refs, ui } = marginPage("edge", { start: 200, end: 150 }, true);
      const a = await mount(ui, ["scrollMargin", "fixedFocus", "scroll"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      const m = metricsOf(a, refs.list!);
      for (let i = 1; i <= 3; i++) {
        await a.key("ArrowDown");
        expect(m.get().offset).toBeCloseTo(i * 300, 0);
      }
      cleanup();
    });

    spec("scrollMargin: rails with a focus mask in a page with margins: the mask rings the focused card as the page scrolls", async () => {
      const items = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, title: `M ${i}` }));
      const rails: HostNode[] = [];
      let page: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (page = n)} orientation="vertical" gap={40} width={1920} scroll="edge" scrollMargin={{ start: 160, end: 120 }}>
            {Array.from({ length: 6 }, (_, r) => (
              <ContentRail x={64} autofocus={r === 0} items={items} cardWidth={200} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (rails[r] = n)} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["scrollMargin", "fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      expect(a.focused()).toBe("M 0");
      const ring = darkTheme.focus.ringWidth - IMAGE_RING_OVERLAP;
      for (let r = 1; r < 6; r++) {
        await a.key("ArrowDown");
        await settle(a);
        const card = a.host().bounds!(a.host().activeNode!()!);
        // The focused card stays between the margins, or the page is at its end.
        expect(card.y).toBeGreaterThanOrEqual(160 - 0.5);
        const state = a.host().listState!(page!)!;
        if (state.offset < state.max - 0.5) expect(card.y + card.height).toBeLessThanOrEqual(1080 - 120 + 0.5);
        const drawn = a.ring(maskOf(a, rails[r]!))!;
        expect(drawn).not.toBeNull();
        expect(drawn.y).toBeCloseTo(card.y - ring, 0);
        expect(drawn.x).toBeCloseTo(card.x - ring, 0);
      }
      cleanup();
    });

    spec("nearestVisible: with scrollPastEnd, the wheel stops at the row's own end; an arrow then lands on the item in full view nearest the place, and the keys run on past the end", async () => {
      const { refs, ui, last } = fixedRow(true);
      const a = await mount(ui, ["scrollPastEnd", "scroll", "nearestVisible"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      await a.key("ArrowRight");
      const m = metricsOf(a, refs.list!, "horizontal");
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 3000, 0);
      // The row's own end: item 9 against the clip box's end.
      expect(m.get().offset).toBeCloseTo(2180 - 1000, 0);
      // Item 6 (140 to 340) is the item in full view nearest the place (220 to 420): it comes there.
      await a.key("ArrowLeft");
      await a.wait(1000);
      expect(a.focused()).toBe("Item 6");
      expect(m.get().offset).toBeCloseTo(5 * 220, 0);
      expect(last()).toMatchObject({ x: 220 });
      await a.key("ArrowLeft");
      await a.wait(1000);
      expect(a.focused()).toBe("Item 5");
      expect(m.get().offset).toBeCloseTo(4 * 220, 0);
      // The keys take the last item to the place, past the row's own end.
      for (let i = 0; i < 4; i++) await a.key("ArrowRight");
      await a.wait(1000);
      expect(a.focused()).toBe("Item 9");
      expect(m.get().offset).toBeCloseTo(8 * 220, 0);
      expect(last()).toMatchObject({ x: 220 });
      m.stop();
      cleanup();
    });

    spec("nearestVisible: Up into a row with fixedFocus the wheel scrolled enters on the item at the place, not the one it remembered", async () => {
      const { refs, ui, last } = fixedRow();
      const a = await mount(ui, ["fixedFocus", "scroll", "nearestVisible"]);
      await a.layout();
      await a.focus(refs.items[0]!);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Below");
      const m = metricsOf(a, refs.list!, "horizontal");
      await a.mouseMove(500, 100);
      await a.wheel(500, 100, 600, 0);
      expect(m.get().offset).toBeCloseTo(600, 0);
      // Item 4 (280 to 480) is the nearest to the place (220 to 420): the row moves 60, not back to item 0.
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Item 4");
      expect(m.get().offset).toBeCloseTo(660, 0);
      expect(last()).toMatchObject({ x: 220 });
      m.stop();
      cleanup();
    });

    spec("nearestVisible: in a column with fixedFocus the wheel scrolled, an arrow lands on the row at the place, not at the view's far edge", async () => {
      const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const places: (FocusPlace | null)[] = [];
      const ui = () => (
        <Box width={1920} height={1080}>
          <Box width={1920} height={1000} clip>
            <List ref={(n) => (refs.list = n)} orientation="vertical" gap={20} width={1920} fixedFocus={1} onFocusPlace={(p) => places.push(p)}>
              {Array.from({ length: 12 }, (_, i) => (
                <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} width={1800} height={200} />
              ))}
            </List>
          </Box>
          <ScrollBar target={() => refs.list} x={1904} y={0} height={1000} />
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "scroll", "nearestVisible"]);
      await a.layout();
      await a.focus(refs.rows[0]!);
      for (let i = 0; i < 6; i++) await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 6");
      const m = metricsOf(a, refs.list!);
      expect(m.get().offset).toBeCloseTo(1100, 0);
      // The wheel runs the column back 800: row 6 goes off below. The place is 220 to 420 down;
      // row 2 (140 to 340) is the nearest to it, so the focus lands there and the column moves only
      // the 80 that put it at the place, not to the last row in view (row 5, 800 to 1000).
      await a.mouseMove(960, 500);
      await a.wheel(960, 500, 0, -800);
      expect(m.get().offset).toBeCloseTo(300, 0);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 2");
      expect(m.get().offset).toBeCloseTo(220, 0);
      expect(places[places.length - 1]).toMatchObject({ y: 220 });
      m.stop();
      cleanup();
    });

    spec("nearestVisible: in a Card Grid with fixedFocus the wheel scrolled, an arrow lands on the row at the focus's place, and the mask goes there", async () => {
      const { refs, grid, mask } = maskGrid(80, { scrollBar: scrollBar() });
      const a = await mount(() => <Box width={1920} height={1080}>{grid()}</Box>, ["fixedFocus", "scroll", "nearestVisible", "focusScope", "overlay"]);
      await settle(a);
      for (let r = 0; r < 10; r++) await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("G 40");
      const held = a.host().bounds!(mask(a)).y;
      const rows = a.host().childNodes!(refs.grid!);
      const step = a.host().bounds!(rows[1]!).y - a.host().bounds!(rows[0]!).y;
      const offset = () => a.host().listState!(refs.grid!)!.offset;
      const before = offset();
      // The wheel runs the rows back by three rows and a bit: row 10 goes off below, row 7 shows 30
      // down from the top (the place), and row 8 shows in full under it.
      await a.mouseMove(600, 500);
      await a.wheel(600, 500, 0, -(3 * step + 30));
      await settle(a);
      const wheeled = offset();
      expect(wheeled).toBeCloseTo(before - 3 * step - 30, 0);
      expect(a.focused()).toBe("G 40");
      // The key lands on the row at the place (the grid's top), in the focus's column: the rows move
      // the 30 that put it there, not on to the last row that shows.
      await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("G 28");
      expect(offset()).toBeCloseTo(wheeled + 30, 0);
      expect(a.host().bounds!(mask(a)).y).toBeCloseTo(held, 0);
      const art = a.host().childNodes!(a.host().activeNode!()!)[0]!;
      expectRinged(a, mask(a), art, a.radius(art));
      cleanup();
    });

    spec("a block's skeleton has its cards, keys and buttons exactly where the block puts them", async () => {
      const items = Array.from({ length: 14 }, (_, i) => ({ id: `s${i}`, title: `S ${i}`, subtitle: "2026" }));
      const button = () => (
        <Button label="Go" autofocus width={180} height={56}>
          <Text>Go</Text>
        </Button>
      );
      const pairs: Record<string, [() => Element, () => Element]> = {
        rail: [() => <ContentRail x={64} width={1856} title="Rail" items={items} variant="landscape" />, () => <RailSkeleton x={64} width={1856} title="Rail" variant="landscape" />],
        grid: [() => <CardGrid x={64} width={1792} title="Grid" columns={7} items={items} showText />, () => <GridSkeleton x={64} width={1792} title="Grid" columns={7} rows={2} showText />],
        hero: [
          () => <HeroBanner width={1920} height={600} title="Title" meta={["2026"]} description="One line" actions={button()} />,
          () => <HeroSkeleton width={1920} height={600} lines={1} actions={[180]} />,
        ],
        slides: [
          () => (
            <HeroBanner
              width={1920}
              height={1080}
              title="Title"
              rank={<HeroRank badge="TOP 10">#1 today</HeroRank>}
              logo={<HeroLogo src="logo.png" title="Title" />}
              meta={["2026"]}
              chips={
                <HeroChips>
                  <HeroChip>4K</HeroChip>
                </HeroChips>
              }
              description="One line"
              actions={button()}
              slides={heroSlides()}
              thumbnails={["a.jpg", "b.jpg", "c.jpg"]}
            />
          ),
          () => <HeroSkeleton width={1920} height={1080} lines={1} actions={[180]} rank logo chips thumbnails={3} />,
        ],
        // A phone held upright: the thumbnails under the buttons from the left, the dots under them.
        "slides narrow": [
          () => <HeroBanner width={960} height={1080} title="Title" meta={["2026"]} description="One line" actions={button()} slides={heroSlides()} thumbnails={["a.jpg", "b.jpg", "c.jpg"]} />,
          () => <HeroSkeleton width={960} height={1080} lines={1} actions={[180]} thumbnails={3} />,
        ],
        title: [
          () => <TitleDetail width={1920} height={1080} poster="p.jpg" title="Title" meta={["2026"]} tags={["Action"]} description="One line" credits="Somebody" actions={button()} />,
          () => <TitleDetailSkeleton width={1920} height={1080} title="Title" meta={["2026"]} tags={["Action"]} description="One line" actions={[180]} />,
        ],
        // Room for a Back button over the page's top left corner (`top`).
        "title top": [
          () => <TitleDetail width={1920} height={1080} top={180} poster="p.jpg" title="Title" meta={["2026"]} tags={["Action"]} description="One line" credits="Somebody" actions={button()} />,
          () => <TitleDetailSkeleton width={1920} height={1080} top={180} title="Title" meta={["2026"]} tags={["Action"]} description="One line" actions={[180]} />,
        ],
        // The title's logo in its place: its box (`detailLogoSize`), the title known resting on its bottom edge.
        "title logo": [
          () => (
            <TitleDetail
              width={1920}
              height={1080}
              poster="p.jpg"
              title="Title"
              // No logo (yet): the title in the logo's box, where the skeleton puts it.
              logo={<HeroLogo title="Title" keepBox {...detailLogoSize(darkTheme, 1920, true)} />}
              meta={["2026"]}
              tags={["Action"]}
              description="One line"
              credits="Somebody"
              actions={button()}
            />
          ),
          () => <TitleDetailSkeleton width={1920} height={1080} title="Title" logo meta={["2026"]} tags={["Action"]} description="One line" actions={[180]} />,
        ],
        "title logo narrow": [
          () => (
            <TitleDetail
              width={960}
              height={1080}
              backdrop="b.jpg"
              poster="p.jpg"
              title="Title"
              logo={<HeroLogo title="Title" keepBox {...detailLogoSize(darkTheme, 960, true, 64 /* the stage's inset: the page is 960 wide in a 1920 stage */)} />}
              meta={["2026"]}
              tags={["Action"]}
              description="One line"
              credits="Somebody"
              actions={button()}
            />
          ),
          () => <TitleDetailSkeleton width={960} height={1080} title="Title" logo meta={["2026"]} tags={["Action"]} description="One line" actions={[180]} />,
        ],
        // A phone's page: the backdrop across the top, the poster beside the title, the rest across the page.
        "title narrow": [
          () => <TitleDetail width={960} height={1080} backdrop="b.jpg" poster="p.jpg" title="Title" meta={["2026"]} tags={["Action"]} description="One line" credits="Somebody" actions={button()} />,
          () => <TitleDetailSkeleton width={960} height={1080} title="Title" meta={["2026"]} tags={["Action"]} description="One line" actions={[180]} />,
        ],
        search: [() => <SearchPanel width={1792} height={900} query="" onQueryChange={() => {}} results={items} />, () => <SearchSkeleton width={1792} height={900} placeholder="Search titles" resultsTitle="Popular" />],
        "search with filters": [
          () => (
            <SearchPanel
              width={1792}
              height={900}
              query=""
              onQueryChange={() => {}}
              results={items}
              filters={<SearchFilters items={["All", "Movies", "TV shows"].map((label) => ({ value: label, label }))} defaultValue="All" />}
            />
          ),
          () => <SearchSkeleton width={1792} height={900} placeholder="Search titles" resultsTitle="Popular" filters={["All", "Movies", "TV shows"]} />,
        ],
      };
      for (const [name, [real, skeleton]] of Object.entries(pairs)) {
        let [block, places]: (HostNode | undefined)[] = [];
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              <Box ref={(n: HostNode) => (block = n)}>{real()}</Box>
              <Box ref={(n: HostNode) => (places = n)}>{skeleton()}</Box>
            </Box>
          ),
          ["focusScope", "reveal", "overlay", ...(name.startsWith("slides") || name.startsWith("title logo") ? (["image"] as const) : [])],
        );
        await settle(a);
        // A string in a text is a child too, with no children and no place of its own.
        const all = (node: HostNode): HostNode[] => {
          const inside = a.host().childNodes!(node) as readonly HostNode[] | undefined;
          return inside ? [node, ...inside.flatMap(all)] : [];
        };
        // A page longer than the stage came up scrolled to its focused button: read from its top, as its skeleton stands.
        for (const n of all(block!)) if (a.host().listState!(n)?.offset) a.host().restoreList!(n, { offset: 0 });
        const rects = all(block!).map((n) => a.host().bounds!(n));
        // A column of text has no places where the test's renderer gives a wrapped text no height.
        if ((name === "hero" || name.startsWith("slides") || name.startsWith("title")) && rects.some((r) => r.width > 0 && r.height === 0)) continue;
        // Its solid places: a card's picture, a key, a button. The bars stand for lines of text.
        const solid = all(places!)
          .filter((n) => !a.host().childNodes!(n)?.length)
          .map((n) => a.host().bounds!(n))
          .filter((r) => r.height >= 48 && r.width >= 48 && r.width < 1000);
        expect(solid.length, name).toBeGreaterThan(0);
        for (const r of solid) {
          const off = Math.min(...rects.map((b) => Math.max(Math.abs(b.x - r.x), Math.abs(b.y - r.y), Math.abs(b.width - r.width), Math.abs(b.height - r.height))));
          expect(off, `${name}: a place at ${r.x},${r.y} of ${r.width}x${r.height}`).toBeLessThanOrEqual(1);
        }
        cleanup();
      }
    });

    spec("a card's place takes the focus on the way through a row not made yet, exactly where the row's first card will be", async () => {
      let [row, place]: (HostNode | undefined)[] = [];
      const items = [{ id: "c", title: "Card" }];
      const a = await mount(
        () => (
          <List orientation="vertical" width={1920} height={1080} scroll="none">
            <Button label="Before" autofocus width={180} height={56}>
              <Text>Before</Text>
            </Button>
            <Box ref={(n: HostNode) => (place = n)} width={1920} height={360}>
              <RailSkeleton x={64} width={1856} />
              <CardPlace x={64} width={240} height={360} label="On its way" />
            </Box>
            <Box ref={(n: HostNode) => (row = n)} width={1920} height={360}>
              <ContentRail x={64} width={1856} items={items} />
            </Box>
          </List>
        ),
        ["focusScope", "reveal", "overlay"],
      );
      await settle(a);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("On its way");
      const at = (under: HostNode) => {
        const focused = a.host().activeNode!()!;
        const [box, from] = [a.host().bounds!(focused), a.host().bounds!(under)];
        return [box.x - from.x, box.y - from.y, box.width, box.height].map(Math.round);
      };
      const before = at(place!);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Card");
      expect(at(row!)).toEqual(before);
    });

    spec("fixedFocus: a Card Grid without a height keeps its whole height in its page, and its mask slides from row to row", async () => {
      const items = Array.from({ length: 12 }, (_, i) => ({ id: `q${i}`, title: `Q ${i}` }));
      let page: HostNode | undefined;
      let grid: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n: HostNode) => (page = n)} orientation="vertical" width={1920} height={1080} gap={24} scroll="none">
            <Button autofocus label="Top" width={200} height={100} />
            <CardGrid x={64} width={1600} columns={6} variant="landscape" items={items} fixedFocus focusMask={focusMask()} ref={(n: HostNode) => (grid = n)} />
          </List>
        </Box>
      );
      const a = await mount(ui, ["fixedFocus", "reveal", "focusScope", "overlay"]);
      await settle(a);
      // The page measures the grid by all its rows (the mask's box is as large as they are), so a page
      // that scrolls brings the grid into view as it would without a mask.
      const block = a.host().childNodes!(page!)[1]!;
      expect(a.host().bounds!(block).height).toBeGreaterThanOrEqual(a.host().bounds!(grid!).height - 1);
      expect(a.host().bounds!(grid!).height).toBeGreaterThan(400);
      const mask = () => a.host().childNodes!(a.host().parentNode!(grid!)!)[1]!;
      const art = () => a.host().childNodes!(a.host().activeNode!()!)[0]!;
      await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("Q 0");
      expectRinged(a, mask(), art(), a.radius(art()));
      const first = a.host().bounds!(mask()).y;
      // The grid does not scroll by itself: Down moves the focus to the next row, and the mask slides there.
      await a.key("ArrowDown");
      await settle(a);
      expect(a.focused()).toBe("Q 6");
      expect(a.host().listState!(grid!)!.offset).toBeCloseTo(0, 0);
      expectRinged(a, mask(), art(), a.radius(art()));
      expect(a.host().bounds!(mask()).y).toBeGreaterThan(first + 100);
      await a.key("ArrowRight");
      await settle(a);
      expect(a.focused()).toBe("Q 7");
      expectRinged(a, mask(), art(), a.radius(art()));
      cleanup();
    });

    spec("back restores every windowed rail and the page scroll on the first frame", async () => {
      const makeItems = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, title: `${prefix} ${i}` }));
      const [entry, setEntry] = createSignal("home");
      const [heroReady, setHeroReady] = createSignal(true);
      forgetFocus("home");
      forgetFocus("detail");
      let frame: HostNode | undefined;
      const refs = { page: undefined as HostNode | undefined, rails: [] as HostNode[] };
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) =>
                screen === "home" ? (
                  <List orientation="vertical" y={0} gap={40} width={1920} height={1080} scroll="edge" ref={(n: HostNode) => (refs.page = n)}>
                    <Box width={1920} height={420}>
                      <Show when={heroReady()}>
                        <Button autofocus label="Hero" width={200} height={80} />
                      </Show>
                    </Box>
                    <ContentRail x={64} width={1856} title="Rail A" items={makeItems("A", 40)} cardWidth={200} scrollBar={scrollBar()} ref={(n: HostNode) => (refs.rails[0] = n)} />
                    <ContentRail x={64} width={1856} title="Rail B" items={makeItems("B", 40)} cardWidth={200} scrollBar={scrollBar()} ref={(n: HostNode) => (refs.rails[1] = n)} />
                    <ContentRail x={64} width={1856} title="Rail C" items={makeItems("C", 40)} cardWidth={200} scrollBar={scrollBar()} ref={(n: HostNode) => (refs.rails[2] = n)} />
                  </List>
                ) : (
                  <Box width={1920} height={1080}>
                    <Button autofocus label="Detail Back" width={200} height={80} />
                  </Box>
                )
              }
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, ["focusScope", "scroll"]);
      await settle(a);
      expect(a.focused()).toBe("Hero");
      // Move to rail A and scroll to item 20.
      await a.key("ArrowDown");
      expect(a.focused()).toBe("A 0");
      for (let i = 0; i < 20; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("A 20");
      // Move to rail B and scroll to item 12.
      await a.key("ArrowDown");
      for (let i = 0; i < 12; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("B 12");
      // Move to rail C and scroll to item 4 (page scrolls vertically too).
      await a.key("ArrowDown");
      for (let i = 0; i < 4; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("C 4");
      await settle(a);

      const host = a.host();
      const savedPage = host.listState!(refs.page!)!;
      const savedA = host.listState!(refs.rails[0]!)!;
      const savedB = host.listState!(refs.rails[1]!)!;
      const savedC = host.listState!(refs.rails[2]!)!;
      expect(savedA.offset).toBeGreaterThan(2000);
      expect(savedB.offset).toBeGreaterThan(1000);
      expect(savedC.offset).toBeGreaterThan(400);
      expect(savedPage.offset).toBeGreaterThan(0);

      // Navigate away to detail screen, then Back to home (hero actions mount late with autofocus).
      setEntry("detail");
      setHeroReady(false);
      await a.layout();
      expect(a.focused()).toBe("Detail Back");

      setEntry("home");
      // First frame: layout settles without waiting for any scroll animation.
      await a.layout();
      await a.wait(0);
      expect(a.focused()).toBe("C 4");
      expect(host.listState!(refs.page!)!.offset).toBeCloseTo(savedPage.offset, 0);
      expect(host.listState!(refs.rails[0]!)!.offset).toBeCloseTo(savedA.offset, 0);
      expect(host.listState!(refs.rails[1]!)!.offset).toBeCloseTo(savedB.offset, 0);
      expect(host.listState!(refs.rails[2]!)!.offset).toBeCloseTo(savedC.offset, 0);

      // A late-mounting `autofocus` (like an async hero banner) must not steal focus or scroll the page back.
      setHeroReady(true);
      await a.layout();
      await a.wait(0);
      expect(a.focused()).toBe("C 4");
      expect(host.listState!(refs.page!)!.offset).toBeCloseTo(savedPage.offset, 0);

      // Windowed rails built only nearby cards at their restored positions.
      const madeA = a.labels().filter((l) => l.startsWith("A "));
      const madeB = a.labels().filter((l) => l.startsWith("B "));
      expect(madeA).toContain("A 20");
      expect(madeA).not.toContain("A 39");
      expect(madeA.length).toBeLessThan(25);
      expect(madeB).toContain("B 12");
      expect(madeB).not.toContain("B 39");
      expect(madeB.length).toBeLessThan(25);

      // Arrow keys back up into rail B and rail A land on their remembered items without jumping back to 0.
      await a.key("ArrowUp");
      expect(a.focused()).toBe("B 12");
      expect(host.listState!(refs.rails[1]!)!.offset).toBeCloseTo(savedB.offset, 0);
      await a.key("ArrowUp");
      expect(a.focused()).toBe("A 20");
      expect(host.listState!(refs.rails[0]!)!.offset).toBeCloseTo(savedA.offset, 0);

      // Wheel-scrolling an unfocused rail (without moving focus) is restored on Back too.
      await a.layout();
      const beforeWheelB = host.listState!(refs.rails[1]!)!.offset;
      const railBY = -host.view!(refs.rails[1]!, "vertical").start + 100;
      await a.wheel(600, railBY, 700, 0);
      const afterWheelB = host.listState!(refs.rails[1]!)!.offset;
      expect(afterWheelB).toBeGreaterThan(beforeWheelB + 400);
      setEntry("detail");
      await a.layout();
      setEntry("home");
      await a.layout();
      await a.wait(0);
      expect(a.focused()).toBe("A 20");
      expect(host.listState!(refs.rails[1]!)!.offset).toBeCloseTo(afterWheelB, 0);

      forgetFocus("home");
      forgetFocus("detail");
      cleanup();
    });

    spec("back to a page whose rows moved meanwhile (a message shown above them): the focus lands in what now stands there, a list or a box, and the restoring ends", async () => {
      const [entry, setEntry] = createSignal("home");
      const [said, setSaid] = createSignal(false);
      forgetFocus("home");
      forgetFocus("detail");
      let frame: HostNode | undefined;
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) =>
                screen === "home" ? (
                  <List orientation="vertical" gap={40} width={1920} height={1080}>
                    <Show when={said()}>
                      <Box width={600} height={80} />
                    </Show>
                    <Button autofocus label="First" width={600} height={80} />
                    <List gap={40} width={600} height={80}>
                      <Button label="Pause" width={280} height={80} />
                      <Button label="Add" width={280} height={80} />
                    </List>
                    <Box width={600} height={80}>
                      <Button label="Boxed" width={600} height={80} />
                    </Box>
                    <Button label="Edit" width={600} height={80} />
                  </List>
                ) : (
                  <Button autofocus label="Detail" width={200} height={80} />
                )
              }
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, ["focusScope", "scroll"]);
      await a.layout();
      const host = a.host();
      const focus = host.focus;
      let given = 0;
      // Without an end it never gives the page back: this one breaks it off.
      host.focus = (node, o) => {
        if (++given > 200) throw new Error("the focus is given without end");
        focus.call(host, node, o);
      };
      const leaveAndBack = async () => {
        setEntry("detail");
        await a.layout();
        await a.wait(0);
        expect(a.focused()).toBe("Detail");
        given = 0;
        setSaid((v) => !v);
        setEntry("home");
        await a.layout();
        await a.wait(0);
        expect(given).toBeLessThan(20);
      };
      for (let i = 0; i < 3; i++) await a.key("ArrowDown");
      expect(a.focused()).toBe("Edit");
      // One row on: the box's button stands there now.
      await leaveAndBack();
      expect(a.focused()).toBe("Boxed");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Pause");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("First");
      // One row back: the first row's place is taken by the row of two.
      await leaveAndBack();
      expect(a.focused()).toBe("Pause");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Add");
      host.focus = focus;
      forgetFocus("home");
      forgetFocus("detail");
    });

    spec("back after a click or a tap: the item it opened is focused where it showed, cut at the row's edge or not, and every row, the focus mask and the page are where they were", async () => {
      const [entry, setEntry] = createSignal("home");
      forgetFocus("home");
      forgetFocus("detail");
      let frame: HostNode | undefined;
      const refs = { page: undefined as HostNode | undefined, a: undefined as HostNode | undefined, b: undefined as HostNode | undefined };
      const places: (FocusPlace | null)[] = [];
      const open = vi.fn(() => setEntry("detail"));
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) =>
                screen === "home" ? (
                  <List orientation="vertical" gap={80} width={1920} height={1080} scroll="none" ref={(n: HostNode) => (refs.page = n)}>
                    <Box width={1920} height={200}>
                      <List x={64} width={1856} height={200} gap={24} scroll="auto" ref={(n: HostNode) => (refs.a = n)}>
                        {Array.from({ length: 12 }, (_, i) => (
                          <Button label={`A ${i}`} width={300} height={200} onPress={open} />
                        ))}
                      </List>
                      <ScrollBar target={() => refs.a} orientation="horizontal" x={64} y={184} width={1856} />
                    </Box>
                    <Box x={64} width={1792} height={200} clip>
                      <List gap={24} height={200} fixedFocus={1} onFocusPlace={(p) => places.push(p)} ref={(n: HostNode) => (refs.b = n)}>
                        {Array.from({ length: 12 }, (_, i) => (
                          <Button label={`B ${i}`} width={300} height={200} onPress={open} />
                        ))}
                      </List>
                    </Box>
                  </List>
                ) : (
                  <Button autofocus label="Detail" width={200} height={80} />
                )
              }
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, ["fixedFocus", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.layout();
      const host = a.host();
      const back = async () => {
        await a.layout();
        expect(a.focused()).toBe("Detail");
        setEntry("home");
        await a.layout();
        await a.wait(0);
      };
      await a.focus(host.childNodes!(refs.a!)[0]!);
      // Row A, scrolled by the wheel; then A 7, which the stage cuts at the right (1832 to 2132), clicked.
      await a.mouseMove(600, 100);
      await a.wheel(600, 100, 500, 0);
      expect(host.listState!(refs.a!)!.offset).toBeCloseTo(500, 0);
      await a.layout();
      await a.mouseDown(1880, 100);
      await a.mouseUp(1880, 100);
      expect(open).toHaveBeenCalledTimes(1);
      await back();
      expect(a.focused()).toBe("A 7");
      expect(host.listState!(refs.a!)!.offset).toBeCloseTo(500, 0);
      expect(host.listState!(refs.b!)!.offset).toBeCloseTo(0, 0);
      expect(host.listState!(refs.page!)!.offset).toBeCloseTo(0, 0);
      // The keys go on from there as they always did: Right brings A 8 in.
      await a.key("ArrowRight");
      expect(a.focused()).toBe("A 8");
      await a.wait(1000);
      expect(host.listState!(refs.a!)!.offset).toBeGreaterThan(500);
      const offsetA = host.listState!(refs.a!)!.offset;
      // Row B, fixed focus: the keys bring B 3 to the place, then a tap opens B 6 where it shows.
      await a.key("ArrowDown");
      for (let i = 0; i < 3; i++) await a.key("ArrowRight");
      await a.wait(1000);
      expect(a.focused()).toBe("B 3");
      expect(host.listState!(refs.b!)!.offset).toBeCloseTo(2 * 324, 0);
      expect(places[places.length - 1]).toMatchObject({ x: 324 });
      await a.wait(1500);
      await a.layout();
      // B 6 shows at 6 * 324 - 648 = 1296 in the row, at 1360 on the stage; row B is at 280 to 480.
      await a.touchStart(1500, 380);
      await a.touchEnd(1500, 380);
      expect(open).toHaveBeenCalledTimes(2);
      await back();
      expect(a.focused()).toBe("B 6");
      expect(host.listState!(refs.b!)!.offset).toBeCloseTo(2 * 324, 0);
      expect(host.listState!(refs.a!)!.offset).toBeCloseTo(offsetA, 0);
      expect(places[places.length - 1]).toMatchObject({ x: 1296 });
      // The next key brings the focus back to the place.
      await a.key("ArrowRight");
      await a.wait(1000);
      expect(a.focused()).toBe("B 7");
      expect(host.listState!(refs.b!)!.offset).toBeCloseTo(6 * 324, 0);
      expect(places[places.length - 1]).toMatchObject({ x: 324 });
      forgetFocus("home");
      forgetFocus("detail");
      cleanup();
    });

    spec("back restores a windowed rail past its first page once load-more pages arrive", async () => {
      const pageOf = (prefix: string, from: number, n: number) =>
        Array.from({ length: n }, (_, i) => ({ id: `${prefix}${from + i}`, title: `${prefix} ${from + i}` }));
      const [entry, setEntry] = createSignal("home-paged");
      forgetFocus("home-paged");
      forgetFocus("detail-paged");
      let frame: HostNode | undefined;
      const refs = { rails: [] as HostNode[] };
      let loadSecondPage: (() => void) | undefined;
      let pagesLoaded = 1;

      const Home = () => {
        const [itemsA, setItemsA] = createSignal(pageOf("A", 0, 20));
        const loadMoreA = () => {
          if (itemsA().length >= 40) return;
          pagesLoaded = 2;
          setItemsA((all) => [...all, ...pageOf("A", 20, 20)]);
        };
        loadSecondPage = loadMoreA;
        return (
          <List orientation="vertical" y={0} gap={40} width={1920} height={1080} scroll="edge">
            <ContentRail
              x={64}
              width={1856}
              autofocus
              title="Rail A"
              items={itemsA()}
              cardWidth={200}
              onSelectedChange={(i: number) => i >= itemsA().length - 6 && loadMoreA()}
              ref={(n: HostNode) => (refs.rails[0] = n)}
            />
            <ContentRail x={64} width={1856} title="Rail B" items={pageOf("B", 0, 30)} cardWidth={200} ref={(n: HostNode) => (refs.rails[1] = n)} />
            <ContentRail x={64} width={1856} title="Rail C" items={pageOf("C", 0, 20)} cardWidth={200} ref={(n: HostNode) => (refs.rails[2] = n)} />
          </List>
        );
      };

      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box width={1920} height={1080} ref={(n: HostNode) => (frame = n)}>
            <Show when={entry()} keyed>
              {(screen) => (screen === "home-paged" ? <Home /> : <Button autofocus label="Detail" width={200} height={80} />)}
            </Show>
          </Box>
        );
      };

      const a = await mount(ui, ["focusScope", "scroll"]);
      await settle(a);
      // Scroll rail A to item 25: triggers loadMoreA (page 2 -> 40 items) and scrolls well past page 1's max.
      for (let i = 0; i < 25; i++) {
        await a.key("ArrowRight");
        if (i === 14) await a.layout();
      }
      expect(pagesLoaded).toBe(2);
      expect(a.focused()).toBe("A 25");
      await a.key("ArrowDown");
      for (let i = 0; i < 12; i++) await a.key("ArrowRight");
      expect(a.focused()).toBe("B 12");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("C 0");
      await settle(a);

      const host = a.host();
      const savedA = host.listState!(refs.rails[0]!)!;
      const savedB = host.listState!(refs.rails[1]!)!;
      // Saved offset of rail A (item 25) is past what page 1 (20 items) can scroll to.
      expect(savedA.offset).toBeGreaterThan(4500);

      // Navigate away and come back: Home mounts with page 1 (20 items) first.
      setEntry("detail-paged");
      await a.layout();
      expect(a.focused()).toBe("Detail");

      setEntry("home-paged");
      await a.layout();
      expect(a.focused()).toBe("C 0");
      expect(host.listState!(refs.rails[1]!)!.offset).toBeCloseTo(savedB.offset, 0);
      // Page 1 alone cannot reach item 25 yet; once page 2 loads and lays out, rail A lands at savedA.offset.
      expect(host.listState!(refs.rails[0]!)!.max).toBeLessThan(savedA.offset);

      loadSecondPage!();
      await a.layout();
      await a.wait(0);
      expect(host.listState!(refs.rails[0]!)!.offset).toBeCloseTo(savedA.offset, 0);
      expect(host.listState!(refs.rails[0]!)!.selected).toBe(25);
      const madeA = a.labels().filter((l) => l.startsWith("A "));
      expect(madeA).toContain("A 25");
      expect(madeA.length).toBeLessThan(25);

      forgetFocus("home-paged");
      forgetFocus("detail-paged");
      cleanup();
    });
    // truncate: text cut by maxLines keeps every character that fits before the ellipsis, measured
    // by the adapter's own measure (the renderer's font).
    const cutText = async (text: string, width: number, maxLines: number, options: { truncate?: TextTruncate } = {}) => {
      let measure: (s: string) => number = () => 0;
      let node: HostNode | undefined;
      function Measure() {
        const m = useMeasureText();
        measure = (s) => m(s, { fontSize: 30 });
        return null;
      }
      const a = await mount(
        () => (
          <Box width={800} height={400}>
            <Measure />
            <Text ref={(n) => (node = n)} width={width} maxLines={maxLines} fontSize={30} truncate={options.truncate}>
              {text}
            </Text>
          </Box>
        ),
        ["truncate"],
      );
      await a.layout();
      return { shown: a.text(node!), measure };
    };
    /** The cut line fits, and the next character that shows would not fit beside the ellipsis. */
    const expectTightCut = (text: string, line: string, width: number, measure: (s: string) => number) => {
      expect(line.endsWith(ELLIPSIS)).toBe(true);
      expect(line).not.toMatch(/\s…$/);
      expect(measure(line)).toBeLessThanOrEqual(width);
      const head = line.slice(0, -ELLIPSIS.length);
      const at = text.indexOf(head) + head.length;
      expect(boundaries(text)).toContain(at);
      let end = at;
      for (const stop of boundaries(text).filter((b) => b > at)) {
        end = stop;
        if (text.slice(at, stop).trim() !== "") break;
      }
      expect(measure((head + text.slice(at, end)).trimEnd() + ELLIPSIS)).toBeGreaterThan(width);
    };

    spec("truncate: text cut by maxLines keeps every character that fits before the ellipsis", async () => {
      const text = "A Charlie Brown Christmas";
      for (const width of [200, 260, 330]) {
        const { shown, measure } = await cutText(text, width, 1);
        expectTightCut(text, shown, width, measure);
        expect(shown).not.toContain("\n");
      }
    });

    spec("truncate: no space is left before the ellipsis", async () => {
      // A width where the cut falls right after "Brown ": the space goes, the ellipsis follows "Brown".
      const { measure } = await cutText("x", 100, 1);
      const width = Math.floor(measure("A Charlie Brown " + ELLIPSIS));
      const { shown } = await cutText("A Charlie Brown Christmas", width, 1);
      expect(shown).toBe("A Charlie Brown" + ELLIPSIS);
    });

    spec("truncate: on many lines, whole words before the last line and the ellipsis on the last only", async () => {
      const text = "Holiday Ever After: A Disney World Wish Come True, a story told again";
      const { shown, measure } = await cutText(text, 360, 2);
      const lines = shown.split("\n");
      expect(lines).toHaveLength(2);
      expect(lines[0]!.includes(ELLIPSIS)).toBe(false);
      expect(text.startsWith(lines[0]!)).toBe(true);
      expect(measure(lines[0]!)).toBeLessThanOrEqual(360);
      expect(measure(lines[0] + " " + text.slice(lines[0]!.length + 1).split(" ")[0])).toBeGreaterThan(360);
      expectTightCut(text, lines[1]!, 360, measure);
    });

    spec("truncate: a cut never splits a character, Vietnamese accents precomposed or combining", async () => {
      const text = "Những người khốn khổ ở Hà Nội";
      for (const form of [text, text.normalize("NFD")]) {
        for (const width of [180, 250, 310]) {
          const { shown, measure } = await cutText(form, width, 1);
          expectTightCut(form, shown, width, measure);
        }
      }
    });

    spec("truncate: a Select's long value is cut tight inside its field, before the chevron", async () => {
      const value = "examples/a-very-long-folder-name/another-folder/scene-with-a-long-name.ts";
      const width = 220;
      const type = darkTheme.typography.sm;
      let measure: (s: string) => number = () => 0;
      let field: HostNode | undefined;
      function Measure() {
        const m = useMeasureText();
        measure = (s) => m(s, { fontFamily: darkTheme.typography.fontFamily, fontSize: type.fontSize });
        return null;
      }
      const a = await mount(
        () => (
          <ThemeProvider theme={darkTheme}>
            <Box width={800} height={200}>
              <Measure />
              <StyledSelect ref={(n: HostNode) => (field = n)} size="sm" width={width} items={[value, "short.ts"]} value={value} />
            </Box>
          </ThemeProvider>
        ),
        ["focusScope", "overlay", "truncate"],
      );
      await a.layout();
      const [text, chevron] = a.host().childNodes!(field!);
      const shown = a.text(text!);
      expect(shown).not.toContain("\n");
      expect(shown.endsWith(ELLIPSIS)).toBe(true);
      expect(value.startsWith(shown.slice(0, -ELLIPSIS.length))).toBe(true);
      // The cut line ends before the chevron starts, and the field still announces the whole value.
      expect(a.drawn(text!).x + measure(shown)).toBeLessThanOrEqual(a.drawn(chevron!).x);
      expect(a.drawn(chevron!).x).toBeLessThan(a.drawn(field!).x + width);
      expect(a.labels().some((l) => l.endsWith(value))).toBe(true);
    });

    spec("truncate: a Select's label shows whole when the field holds it, and is cut only at the field's width", async () => {
      const width = 240;
      const short = "Length";
      const long = "Frames per second of the whole exported video file";
      const type = darkTheme.typography.sm;
      let measure: (s: string) => number = () => 0;
      const fields: HostNode[] = [];
      function Measure() {
        const m = useMeasureText();
        measure = (s) => m(s, { fontFamily: darkTheme.typography.fontFamily, fontSize: type.fontSize });
        return null;
      }
      const a = await mount(
        () => (
          <ThemeProvider theme={darkTheme}>
            <Box width={800} height={400}>
              <Measure />
              <List orientation="vertical" gap={40}>
                <StyledSelect ref={(n: HostNode) => fields.push(n)} width={width} label={short} items={["30 s", "60 s"]} value="30 s" />
                <StyledSelect ref={(n: HostNode) => fields.push(n)} width={width} label={long} items={["30", "60"]} value="30" />
              </List>
            </Box>
          </ThemeProvider>
        ),
        ["focusScope", "overlay", "truncate"],
      );
      await a.layout();
      const labelText = (field: HostNode) => {
        const [, label] = a.host().childNodes!(a.host().parentNode!(field)!);
        return a.host().childNodes!(label!)[0]!;
      };
      // The short label is laid out at the field's width, not at its own measure: a screen that draws the
      // font a touch wider than it measures (a phone's browser) still shows it whole.
      const shortText = labelText(fields[0]!);
      expect(a.text(shortText)).toBe(short);
      expect(a.host().bounds!(shortText).width).toBe(width);
      // The long one is cut on one line at the field's width, tight before the ellipsis.
      const longText = labelText(fields[1]!);
      const shown = a.text(longText);
      expect(shown).not.toContain("\n");
      expectTightCut(long, shown, width, measure);
    });

    spec("truncate: a marquee at rest is cut tight before the ellipsis; while it moves its line shows the whole title", async () => {
      const title = "The Hunger Games: Sunrise on the Reaping";
      const width = 300;
      let measure: (s: string) => number = () => 0;
      let wrap: HostNode | undefined;
      let row: HostNode | undefined;
      let other: HostNode | undefined;
      function Row() {
        const m = useMeasureText();
        measure = (s) => m(s, { fontSize: 30 });
        const trigger = createMarqueeTrigger();
        return (
          <List orientation="vertical" gap={20}>
            <Focusable ref={(n) => (row = n)} label="Row" width={340} height={60} {...trigger.focusable}>
              <Box ref={(n) => (wrap = n)} width={width} height={40}>
                <Marquee fontSize={30} lineHeight={40} width={width} delay={300} speed={200} active={trigger.active()}>
                  {title}
                </Marquee>
              </Box>
            </Focusable>
            <Focusable ref={(n) => (other = n)} label="Other" width={340} height={60} />
          </List>
        );
      }
      const a = await mount(() => <Row />, ["truncate", "motion", "focusScope"]);
      const lines = () => a.host().childNodes!(a.host().childNodes!(wrap!)[0]!);
      await a.layout();
      // At rest: one line, cut after every character that fits before the ellipsis.
      expect(lines()).toHaveLength(1);
      expectTightCut(title, a.text(lines()[0]!), width, measure);
      // Focused, after the delay: the moving line (and its copy) hold the whole title.
      await a.focus(row!);
      await a.wait(800);
      const moving = a.host().childNodes!(lines()[0]!);
      expect(moving).toHaveLength(2);
      for (const line of moving) expect(a.text(line)).toBe(title);
      // The focus leaves: back to the tight cut.
      await a.focus(other!);
      await a.layout();
      expect(lines()).toHaveLength(1);
      expectTightCut(title, a.text(lines()[0]!), width, measure);
      cleanup();
    });

    spec("truncate: a word wider than its line is cut between characters inside the width, also when the text fits in maxLines", async () => {
      // An item's title beside a poster: its first word alone is wider than the column (the owner's
      // report: "CoComelon:" ran past the card's padding to its edge).
      const text = "CoComelon: The Movie";
      const { measure } = await cutText("x", 100, 1);
      const width = Math.floor(measure("CoComelon:") * 0.8);
      const { shown } = await cutText(text, width, 3);
      const lines = shown.split("\n");
      expect(lines.length).toBeGreaterThan(1);
      expect(lines.length).toBeLessThanOrEqual(3);
      for (const line of lines) expect(measure(line)).toBeLessThanOrEqual(width);
      expect(shown.includes(ELLIPSIS)).toBe(false);
      expect(lines.join("").replace(/ /g, "")).toBe(text.replace(/ /g, ""));
    });

    spec("truncate: text that fits is not cut, and truncate=\"word\" keeps the renderer's cut", async () => {
      expect((await cutText("Short title", 600, 1)).shown).toBe("Short title");
      expect((await cutText("A Charlie Brown Christmas", 260, 1, { truncate: "word" })).shown).toBe("A Charlie Brown Christmas");
    });

    spec("lineBreaks: Chinese, Japanese and Thai wrap at the width with no space to wrap at, with and without maxLines; other text is left alone", async () => {
      const texts = {
        zh: "这部电影讲述一位老船长的故事，他最后一次出海。请打开字幕，然后重新播放。",
        ja: "この映画は古い港町の物語です。字幕を表示して、もう一度ご覧ください。",
        th: "ภาพยนตร์เรื่องนี้ เล่าเรื่องของกัปตันเรือที่ออกทะเลเป็นครั้งสุดท้าย",
      };
      const vi = "Phim kể về một thuyền trưởng già. Bật phụ đề rồi xem lại.";
      const nodes: Record<string, HostNode> = {};
      let measure: (s: string) => number = () => 0;
      const Lines = () => {
        const m = useMeasureText();
        measure = (s) => m(s, { fontSize: 30 });
        return Object.entries({ ...texts, vi }).map(([name, text]) => [
          <Text ref={(n) => (nodes[name] = n)} width={180} fontSize={30}>{text}</Text>,
          <Text ref={(n) => (nodes[`${name} cut`] = n)} width={180} maxLines={2} fontSize={30}>{text}</Text>,
        ]);
      };
      const a = await mount(() => <Box width={800} height={400}><Lines /></Box>, ["truncate", "lineBreaks"]);
      await a.layout();
      for (const [name, text] of Object.entries(texts)) {
        const lines = a.text(nodes[name]!).split("\n");
        expect(lines.length).toBeGreaterThan(2);
        for (const line of lines) {
          expect(measure(line)).toBeLessThanOrEqual(180);
          expect("、。，").not.toContain(line[0]);
        }
        expect(lines.join("").replace(/ /g, "")).toBe(text.replace(/ /g, ""));
        const cut = a.text(nodes[`${name} cut`]!).split("\n");
        expect(cut.length).toBe(2);
        expect(cut[0]).toBe(lines[0]);
        expect(cut[1]!.endsWith(ELLIPSIS)).toBe(true);
      }
      expect(a.text(nodes["vi"]!)).toBe(vi);
    });

    spec("desktop: Focusable cursor overrides pointer on hover, and useCursor holds and releases a drag cursor", async () => {
      let hold!: (cursor?: string) => void;
      function App() {
        hold = useCursor();
        return (
          <Box width={1920} height={1080}>
            <Focusable label="Handle" cursor="col-resize" x={100} y={100} width={80} height={200} />
            <Focusable label="Plain" x={300} y={100} width={80} height={200} />
          </Box>
        );
      }
      const a = await mount(() => <App />, ["desktop"]);
      await a.layout();
      await a.mouseMove(140, 150);
      expect(a.cursor()).toBe("col-resize");
      await a.mouseMove(340, 150);
      expect(a.cursor()).toBe("pointer");
      hold("ew-resize");
      expect(a.cursor()).toBe("ew-resize");
      // Modifier-only keys (Shift/Alt while scrubbing) keep the held drag cursor intact.
      await a.key("Shift");
      await a.key("Alt");
      expect(a.cursor()).toBe("ew-resize");
      hold(undefined);
      expect(a.cursor()).toBe("pointer");
    });

    spec("liveViewport: updates mounted useViewport() reactively even alongside overlay", async () => {
      let boxRef: HostNode | undefined;
      function App() {
        const vp = useViewport();
        return <Box ref={(n) => (boxRef = n)} width={vp().width} height={vp().height} />;
      }
      const a = await mount(() => <App />, ["liveViewport", "overlay"]);
      await a.layout();
      expect(a.host().bounds!(boxRef!).width).toBe(1920);
      a.host().setViewport!(1280, 720);
      await a.layout();
      expect(a.host().bounds!(boxRef!).width).toBe(1280);
      expect(a.host().bounds!(boxRef!).height).toBe(720);
      a.host().setViewport!(1920, 1080);
      await a.layout();
    });

    spec("pointer and wheel: modifiers and coordinates reach onPointerDown and HostScroll.wheel({ ctrl: true })", async () => {
      let downEvent: HostPointerEvent | undefined;
      let wheelSeen: { delta: number; event?: HostWheelEvent } | undefined;
      let listRef: HostNode | undefined;
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List ref={(n) => (listRef = n)} orientation="vertical" x={100} y={100} width={600} height={400}>
              <Focusable
                label="Canvas item"
                x={0}
                y={0}
                width={600}
                height={400}
                onPointerDown={(e) => {
                  downEvent = e;
                  return true;
                }}
              />
            </List>
          </Box>
        ),
        ["scroll"],
      );
      await a.layout();
      const stopWheel = a.host().scroll!.wheel(
        listRef!,
        "vertical",
        (delta, _smooth, event) => {
          wheelSeen = { delta, event };
          return true;
        },
        { ctrl: true },
      );
      stops.push(stopWheel);
      await a.click(200, 150, { ctrl: true, shift: true });
      expect(downEvent?.ctrl).toBe(true);
      expect(downEvent?.shift).toBe(true);
      expect(downEvent?.button).toBe(0);

      await a.wheel(250, 220, 0, -100, { ctrl: true, shift: true });
      expect(wheelSeen?.event?.ctrl).toBe(true);
      expect(wheelSeen?.event?.shift).toBe(true);
      expect(wheelSeen?.event?.x).toBe(250);
      expect(wheelSeen?.event?.y).toBe(220);
    });

    spec("tooltip hover: hovering a trigger opens Tooltip without moving focus and leaving closes it", async () => {
      const states: boolean[] = [];
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Tooltip hover x={400} y={300} content="Inspect" delay={50} closeDelay={30} width={160} height={40} onOpenChange={(o) => states.push(o)}>
              <Button label="Inspect button" width={120} height={50} />
            </Tooltip>
          </Box>
        ),
        ["overlay", "focusScope", "desktop"],
      );
      await a.layout();
      await a.mouseMove(440, 320);
      await a.wait(100);
      expect(states).toEqual([true]);
      expect(a.focused()).toBeUndefined();
      // Hovering away hides it.
      await a.mouseMove(10, 10);
      await a.wait(100);
      expect(states).toEqual([true, false]);
      expect(a.focused()).toBeUndefined();
    });

    spec("tooltip hover: clicking the hovered trigger to open a Dialog hides the Tooltip immediately", async () => {
      const states: boolean[] = [];
      const [dialogOpen, setDialogOpen] = createSignal(false);
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Tooltip hover x={400} y={300} content="Shortcuts" delay={40} closeDelay={200} motion={{ duration: 150 }} width={160} height={40} onOpenChange={(o) => states.push(o)}>
              <Button label="Help" width={120} height={50} onPress={() => setDialogOpen(true)} />
            </Tooltip>
            <Dialog open={dialogOpen()} onOpenChange={setDialogOpen} width={400} height={240}>
              <Button label="Inside" width={120} height={50} />
            </Dialog>
          </Box>
        ),
        ["overlay", "focusScope", "desktop"],
      );
      await a.layout();
      await a.mouseMove(440, 320);
      await a.wait(80);
      expect(states).toEqual([true]);
      // Click the hovered button without moving the mouse: Dialog opens and Tooltip hides at once.
      await a.click(440, 320);
      await a.wait(20);
      expect(dialogOpen()).toBe(true);
      expect(states).toEqual([true, false]);
      setDialogOpen(false);
      await a.wait(20);
      cleanup();
    });

    spec("tooltip hover: clicking a toggle button that keeps focus hides the Tooltip and keeps it hidden until a fresh hover-in", async () => {
      const states: boolean[] = [];
      const [toggled, setToggled] = createSignal(false);
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Tooltip hover x={400} y={300} content={toggled() ? "Hide list" : "Show list"} delay={40} closeDelay={200} motion={{ duration: 150 }} width={160} height={40} onOpenChange={(o) => states.push(o)}>
              <Button label="Toggle list" width={120} height={50} onPress={() => setToggled((v) => !v)} />
            </Tooltip>
          </Box>
        ),
        ["overlay", "focusScope", "desktop"],
      );
      await a.layout();
      await a.mouseMove(440, 320);
      await a.wait(80);
      expect(states).toEqual([true]);
      // Click toggles the button and keeps focus on it; Tooltip hides immediately.
      await a.click(440, 320);
      await a.wait(20);
      expect(toggled()).toBe(true);
      expect(a.focused()).toBe("Toggle list");
      expect(states).toEqual([true, false]);
      // Small mouse jiggle on the same button does NOT pop the Tooltip back open.
      await a.mouseMove(442, 321);
      await a.wait(100);
      expect(states).toEqual([true, false]);
      // Moving mouse off while still focused keeps it hidden.
      await a.mouseMove(10, 10);
      await a.wait(100);
      expect(states).toEqual([true, false]);
      // Fresh hover-in shows it again after delay.
      await a.mouseMove(440, 320);
      await a.wait(80);
      expect(states).toEqual([true, false, true]);
      cleanup();
    });

    spec("desktop: a global FocusScope hears keys when nothing is focused, and leaves them to a text field", async () => {
      const keys: string[] = [];
      const a = await mount(
        () => (
          <FocusScope
            global
            onKeyDown={(e) => {
              keys.push(e.key);
              return true;
            }}
          >
            <Button label="Idle" x={100} y={100} width={120} height={48} />
          </FocusScope>
        ),
        ["focusScope", "desktop"],
      );
      await a.layout();
      expect(a.focused()).toBeUndefined();
      await a.key("p");
      expect(keys).toEqual(["p"]);
      // While a text field of the page has its focus, the key is the field's.
      const page = globalThis.document;
      Object.defineProperty(globalThis, "document", { value: Object.create(page ?? null, { activeElement: { value: { tagName: "INPUT" } } }), configurable: true, writable: true });
      try {
        await a.key("q");
      } finally {
        Object.defineProperty(globalThis, "document", { value: page, configurable: true, writable: true });
      }
      expect(keys).toEqual(["p"]);
      await a.key("r");
      expect(keys).toEqual(["p", "r"]);
    });
    spec("hero: an aside with nothing to focus (the age rating alone) leaves Right on the last action", async () => {
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <HeroBanner
              width={1920}
              height={1080}
              title="Title"
              autofocus
              actions={
                <>
                  <HeroButton label="Watch now">Watch now</HeroButton>
                  <HeroButton label="Details">Details</HeroButton>
                </>
              }
              aside={<HeroAside ageRating="18+" />}
            />
          </Box>
        ),
        ["focusScope"],
      );
      await a.layout();
      expect(a.focused()).toBe("Watch now");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Details");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Details");
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Watch now");
      cleanup();
    });

    spec("hero logo: a logo that has not come after HERO_LOGO_WAIT leaves the title in the banner, inside the text column", async () => {
      let banner: HostNode | undefined;
      const a = await mount(
        () => (
          <Box ref={(n: HostNode) => (banner = n)} width={1920} height={1080}>
            <HeroBanner width={1920} height={1080} title="The Glass Orchard" logo={<HeroLogo src="never-comes.png" title="The Glass Orchard" height={160} />} meta={["2026"]} />
          </Box>
        ),
        ["image", "focusScope", "overlay"],
      );
      await a.layout();
      await a.wait(HERO_LOGO_WAIT + 100);
      await a.layout();
      const walk = (n: HostNode): HostNode[] => [n, ...(a.host().childNodes!(n) ?? []).flatMap(walk)];
      const title = walk(banner!).find((n) => a.text(n) === "The Glass Orchard");
      expect(title).toBeTruthy();
      const meta = walk(banner!).find((n) => a.text(n) === "2026")!;
      // Above the facts line, in the banner's text column.
      const at = a.drawn(title!);
      expect(at.y).toBeLessThan(a.drawn(meta).y);
      expect(at.x).toBeGreaterThanOrEqual(0);
      expect(at.y).toBeGreaterThanOrEqual(0);
      cleanup();
    });

    spec("hero slides: a click or a tap on the header's controls over the banner presses them and focuses them; the slides still turn while the focus is there", async () => {
      const [index, setIndex] = createSignal(0);
      const pressed: string[] = [];
      const item = (label: string) => <HeroButton label={label} onPress={() => void pressed.push(label)}>{label}</HeroButton>;
      const ui = () => (
        <Box width={1920} height={1080}>
          <HeroBanner
            width={1920}
            height={1080}
            title={`Title ${index()}`}
            slides={heroSlides()}
            thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
            index={index()}
            onIndexChange={setIndex}
            interval={600}
            header={
              <List height={88} align="center" gap={24}>
                {item("Home")}
                {item("Explore")}
                {item("Settings")}
              </List>
            }
            autofocus
            actions={<HeroButton label="Watch now">Watch now</HeroButton>}
          />
        </Box>
      );
      const a = await mount(ui, ["focusScope", "overlay", "touch"]);
      await a.layout();
      expect(a.focused()).toBe("Watch now");
      // Each item's middle, where the adapter lays it out, read with the remote's focus on it.
      const places = new Map<string, { x: number; y: number }>();
      await a.key("ArrowUp");
      for (const label of ["Home", "Explore", "Settings"]) {
        expect(a.focused()).toBe(label);
        const box = a.host().bounds!(a.host().activeNode!()!);
        places.set(label, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
        await a.key("ArrowRight");
      }
      const middle = (label: string) => places.get(label)!;
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Watch now");
      for (const label of ["Explore", "Settings", "Home"]) {
        const at = middle(label);
        await a.click(at.x, at.y);
        await a.layout();
        expect(pressed.pop()).toBe(label);
        expect(a.focused()).toBe(label);
      }
      const at = middle("Explore");
      await a.wait(1100);
      await a.touchStart(at.x, at.y);
      await a.touchEnd(at.x, at.y);
      await a.layout();
      expect(pressed.pop()).toBe("Explore");
      expect(a.focused()).toBe("Explore");
      // The header's focus is not the banner's: the slides go on turning.
      const before = index();
      await a.wait(700);
      expect(index()).not.toBe(before);
      cleanup();
    });

    spec("carousel: dragged past its first or last item the track follows the finger and springs back; with rubberBand it gives less and less", async () => {
      for (const rubberBand of [true, false]) {
        const [index, setIndex] = createSignal(0);
        let first: HostNode | undefined;
        const ui = () => (
          <Carousel count={2} selected={index()} onSelectedChange={setIndex} rubberBand={rubberBand} width={1000} height={400} autofocus>
            <CarouselContent width={1000} height={400} motion={false}>
              <CarouselItem ref={(n: HostNode) => (first = n)} />
              <CarouselItem />
            </CarouselContent>
          </Carousel>
        );
        const a = await mount(ui, ["overlay", "scroll", "dragScroll", "touch"]);
        await a.layout();
        const at = () => a.drawn(first!).x || 0;
        const pull = async (from: number, to: number) => {
          await a.touchStart(from, 200);
          await a.touchMove(from + (to - from) / 2, 200, 100);
          await a.touchMove(to, 200, 100);
          return at();
        };
        const start = await pull(300, 700);
        if (!rubberBand) expect(start).toBeCloseTo(400);
        else {
          expect(start).toBeGreaterThan(100);
          expect(start).toBeLessThan(250);
        }
        await a.wait(200);
        await a.touchEnd(700, 200);
        expect([index(), at()]).toEqual([0, 0]);
        if (rubberBand) {
          setIndex(1);
          await a.layout();
          const end = await pull(700, 300);
          expect(end).toBeLessThan(-1100);
          expect(end).toBeGreaterThan(-1250);
          await a.wait(200);
          await a.touchEnd(300, 200);
          expect([index(), at()]).toEqual([1, -1000]);
        }
        cleanup();
      }
    });

    spec("carousel: a finger's tap that jitters up to 10 CSS pixels presses the item, never drags the track; a drag taken back presses nothing; a swipe selects the next", async () => {
      const [index, setIndex] = createSignal(0);
      const log: string[] = [];
      const ui = () => (
        <Carousel count={3} selected={index()} onSelectedChange={setIndex} orientation="vertical" width={1000} height={800} onPress={(i) => log.push(`press ${i}`)} autofocus>
          <CarouselContent width={1000} height={800} motion={false} onDragChange={(on) => log.push(on ? "drag" : "rest")}>
            {[0, 1, 2].map(() => (
              <CarouselItem />
            ))}
          </CarouselContent>
        </Carousel>
      );
      const a = await mount(ui, ["scroll", "dragScroll", "touch"]);
      await a.layout();
      // A phone's stage: 2.5 stage pixels are one CSS pixel.
      a.cssScale(0.4);
      for (const css of [0, 4, 9]) {
        log.length = 0;
        await a.touchStart(500, 600);
        if (css) await a.touchMove(500, 600 - css / 0.4);
        await a.touchEnd(500, 600 - css / 0.4);
        expect(log, `${css} CSS pixels`).toEqual(["press 0"]);
      }
      log.length = 0;
      await a.touchStart(500, 600);
      for (const y of [560, 500, 560, 600]) await a.touchMove(500, y, 100);
      await a.touchEnd(500, 600);
      expect(log).toEqual(["drag", "rest"]);
      expect(index()).toBe(0);
      log.length = 0;
      await a.touchStart(500, 600);
      for (const y of [500, 400, 200]) await a.touchMove(500, y);
      await a.touchEnd(500, 200);
      expect(log).toEqual(["drag", "rest"]);
      expect(index()).toBe(1);
      // Held still before it lifts, so by its distance alone: 40 CSS pixels spring back, 60 turn the item.
      for (const [css, item] of [[40, 1], [60, 2]] as const) {
        await a.touchStart(500, 600);
        for (const part of [0.5, 1]) await a.touchMove(500, 600 - (css * part) / 0.4, 100);
        await a.wait(200);
        await a.touchEnd(500, 600 - css / 0.4);
        expect(index(), `${css} CSS pixels`).toBe(item);
      }
      cleanup();
    });

    spec("swipe pad: a finger's swipe steps by its distance and never scrolls the page, its rest repeats until it lifts, a tap and OK press", async () => {
      const log: string[] = [];
      let page: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (page = n)} orientation="vertical" width={1920} height={1080} scroll="edge">
            <SwipePad width={1000} height={600} label="Pad" autofocus onStep={(way, repeat) => log.push(repeat ? `${way}+` : way)} onPress={() => log.push("press")} onPoint={(at) => at || log.push("off")} />
            {Array.from({ length: 12 }, (_, i) => (
              <Button width={400} height={150} label={`b${i}`} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["overlay", "scroll", "dragScroll", "touch", "focusScope", "focusVisible"]);
      await a.layout();
      const offset = () => a.host().listState!(page!)!.offset;
      await a.touchStart(500, 400);
      for (const y of [380, 340, 300, 250, 200]) await a.touchMove(505, y, 20);
      // 200 pixels up: one for the first 24, the others 64 apart.
      expect(log).toEqual(["up", "up", "up"]);
      expect(Math.abs(offset())).toBe(0);
      await a.wait(500);
      expect(log.slice(3)).toEqual(["up+"]);
      await a.touchEnd(505, 200);
      const held = log.length;
      await a.wait(1500);
      expect(log.slice(held - 1)).toEqual(["off"]);
      expect(Math.abs(offset())).toBe(0);
      log.length = 0;
      await a.touchStart(500, 300);
      await a.touchEnd(503, 302);
      expect(log).toEqual(["press", "off"]);
      log.length = 0;
      await a.touchStart(500, 300);
      await a.touchMove(560, 300, 20);
      await a.touchCancel(560, 300);
      await a.wait(1500);
      expect(log).toEqual(["right", "off"]);
      log.length = 0;
      await a.key("Enter");
      expect(log).toEqual(["press"]);
      cleanup();
    });

    // Three swipe rows in a page of buttons that scrolls.
    const swipeRows = async (log: string[]) => {
      let page: HostNode | undefined;
      const rows: HostNode[] = [];
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (page = n)} orientation="vertical" width={1920} height={1080} scroll="edge">
            {["A", "B", "C"].map((name, i) => (
              <SwipeRow
                ref={(n: HostNode) => (rows[i] = n)}
                width={1000}
                height={100}
                label={name}
                autofocus={i === 0}
                actionLabel={`Delete ${name}`}
                actionWidth={200}
                action={<Text>Delete</Text>}
                onPress={() => log.push(`press ${name}`)}
                onAction={() => log.push(`delete ${name}`)}
                onOpenChange={(on) => log.push(`${on ? "open" : "close"} ${name}`)}
              />
            ))}
            {Array.from({ length: 12 }, (_, i) => (
              <Button width={400} height={150} label={`b${i}`} />
            ))}
          </List>
        </Box>
      );
      const a = await mount(ui, ["overlay", "scroll", "dragScroll", "touch", "focusScope", "focusVisible"]);
      await a.layout();
      const at = (i: number) => a.drawn(rows[i]!).x;
      const swipe = async (y: number, ...xs: number[]) => {
        await a.touchStart(xs[0]!, y);
        for (const x of xs.slice(1)) await a.touchMove(x, y, 100);
        await a.wait(200);
        await a.touchEnd(xs[xs.length - 1]!, y);
        await a.wait(300);
        await a.layout();
      };
      const tap = async (x: number, y: number) => {
        await a.touchStart(x, y);
        await a.touchEnd(x, y);
      };
      return { a, at, swipe, tap, page: () => page! };
    };

    spec("swipe row: a finger's swipe past a third of the action opens it and a shorter one springs back; the row never presses, and the action does its work", async () => {
      const log: string[] = [];
      const { a, at, swipe, tap } = await swipeRows(log);
      await swipe(50, 800, 780, 730);
      expect(at(0)).toBe(0);
      expect(log).toEqual([]);
      await a.touchStart(800, 50);
      await a.touchMove(780, 50, 100);
      await a.touchMove(700, 50, 100);
      // It follows the finger from where the drag began.
      expect(at(0)).toBe(-80);
      await a.touchMove(640, 50, 100);
      await a.wait(200);
      await a.touchEnd(640, 50);
      await a.wait(300);
      await a.layout();
      expect(at(0)).toBe(-200);
      expect(log).toEqual(["open A"]);
      await tap(900, 50);
      await a.wait(300);
      expect(log).toEqual(["open A", "close A", "delete A"]);
      expect(at(0)).toBe(0);
      cleanup();
    });

    spec("swipe row: one row is open at a time; a tap on it or on another row only closes it, and a flick opens", async () => {
      const log: string[] = [];
      const { a, at, swipe, tap } = await swipeRows(log);
      await swipe(50, 800, 780, 600);
      await swipe(150, 800, 780, 600);
      expect([at(0), at(1)]).toEqual([0, -200]);
      expect(log).toEqual(["open A", "close A", "open B"]);
      log.length = 0;
      await tap(300, 150);
      await a.wait(300);
      expect(log).toEqual(["close B"]);
      await swipe(150, 800, 780, 600);
      await tap(300, 250);
      await a.wait(300);
      expect(log).toEqual(["close B", "open B", "close B"]);
      await tap(300, 250);
      expect(log.at(-1)).toBe("press C");
      // Quick and short of a third.
      await a.touchStart(800, 50);
      await a.touchMove(785, 50, 16);
      await a.touchMove(765, 50, 16);
      await a.touchMove(735, 50, 16);
      await a.touchEnd(735, 50);
      await a.wait(300);
      expect(at(0)).toBe(-200);
      cleanup();
    });

    spec("swipe row: a swipe up or down scrolls the page and presses nothing; a scroll closes an open row, and so does Back", async () => {
      const log: string[] = [];
      const { a, at, swipe, page } = await swipeRows(log);
      const offset = () => a.host().listState!(page())!.offset;
      await a.touchStart(500, 250);
      for (const y of [230, 200, 150, 100]) await a.touchMove(505, y, 100);
      await a.wait(200);
      await a.touchEnd(505, 100);
      expect(Math.abs(offset())).toBeGreaterThan(50);
      expect(log).toEqual([]);
      await a.touchStart(1500, 300);
      for (const y of [400, 600, 700]) await a.touchMove(1500, y, 100);
      await a.wait(200);
      await a.touchEnd(1500, 700);
      expect(Math.abs(offset())).toBe(0);
      await swipe(50, 800, 780, 600);
      expect(at(0)).toBe(-200);
      await a.wheel(1500, 500, 0, 60);
      await a.wait(300);
      expect(log).toEqual(["open A", "close A"]);
      await a.wheel(1500, 500, 0, -600);
      await swipe(50, 800, 780, 600);
      await a.key("Escape");
      await a.wait(300);
      expect(log.slice(2)).toEqual(["open A", "close A"]);
      cleanup();
    });

    spec("swipe row: Right shows the action with the focus on it, OK does it, Left and Back close it with the focus back, and Delete does it at once", async () => {
      const log: string[] = [];
      const { a, at } = await swipeRows(log);
      expect(a.focused()).toBe("A");
      await a.key("ArrowRight");
      await a.wait(300);
      expect(a.focused()).toBe("Delete A");
      expect(at(0)).toBe(-200);
      await a.key("ArrowLeft");
      await a.wait(300);
      expect(a.focused()).toBe("A");
      expect(at(0)).toBe(0);
      await a.key("ArrowRight");
      await a.wait(50);
      await a.key("Enter");
      await a.wait(300);
      expect(log).toEqual(["open A", "close A", "open A", "close A", "delete A"]);
      expect(a.focused()).toBe("A");
      await a.key("ArrowRight");
      await a.key("ArrowDown");
      await a.wait(300);
      expect(a.focused()).toBe("B");
      expect(at(0)).toBe(0);
      log.length = 0;
      await a.key("Delete");
      expect(log).toEqual(["delete B"]);
      cleanup();
    });

    spec("hero slides: a finger's vertical drag over the banner scrolls the page, and its sideways swipe still turns the slide; the wheel over it scrolls the page", async () => {
      const [index, setIndex] = createSignal(0);
      let list: HostNode | undefined;
      const ui = () => (
        <Box width={1920} height={1080}>
          <List ref={(n) => (list = n)} orientation="vertical" gap={0} width={1920} height={2260} scroll="edge">
            <HeroBanner
              width={1920}
              height={860}
              title={`Title ${index()}`}
              slides={heroSlides()}
              thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
              index={index()}
              onIndexChange={setIndex}
              autofocus
              actions={<HeroButton label="Watch now">Watch now</HeroButton>}
            />
            <Box y={860} width={1920} height={1400}>
              <Button label="Below" width={300} height={100} />
            </Box>
          </List>
          <ScrollBar target={() => list} x={1904} y={0} height={1080} show="always" />
        </Box>
      );
      const a = await mount(ui, ["overlay", "focusScope", "scroll", "dragScroll", "touch"]);
      await a.layout();
      expect(a.focused()).toBe("Watch now");
      const m = metricsOf(a, list!);
      // Sideways over the backdrop: the next slide, and the page stays.
      await a.touchStart(1500, 400);
      await a.touchMove(1400, 405);
      await a.touchMove(1300, 410);
      await a.touchEnd(1300, 410);
      await a.wait(100);
      expect(index()).toBe(1);
      expect(m.get().offset).toBe(0);
      // The wheel over the banner scrolls the page.
      await a.wheel(1500, 400, 0, 300);
      await a.wait(600);
      expect(m.get().offset).toBeGreaterThan(0);
      a.host().scroll!.scrollTo(list!, "vertical", 0, false);
      await a.wait(100);
      expect(m.get().offset).toBe(0);
      // Up over the backdrop: the page follows the finger (and glides on), and the slide stays.
      await a.wait(1100);
      await a.touchStart(1500, 500);
      for (const y of [490, 460, 400, 340, 300]) await a.touchMove(1500, y);
      expect(m.get().offset).toBeGreaterThanOrEqual(150);
      await a.touchEnd(1500, 300);
      await a.wait(4000);
      expect(index()).toBe(1);
      expect(m.get().offset).toBeGreaterThanOrEqual(200);
      // A finger that comes down on a banner scrolled part-way leaves the page where it is, whatever held the focus.
      for (const from of ["Watch now", "Below"]) {
        if (from === "Below") {
          await a.key("ArrowDown");
          await a.key("ArrowDown");
          expect(a.focused()).toBe("Below");
        }
        a.host().scroll!.scrollTo(list!, "vertical", 400, false);
        await a.wait(100);
        await a.touchStart(1500, 200);
        await a.wait(100);
        expect(m.get().offset, `pressed, the focus on ${from}`).toBe(400);
        for (let i = 1; i <= 5; i++) await a.touchMove(1500, 200 - i * 20, 16);
        await a.wait(200);
        await a.touchEnd(1500, 100);
        expect(m.get().offset, `dragged, the focus on ${from}`).toBeCloseTo(500, 0);
      }
      // On a phone's stage, thumbs that swipe up in an arc whose first CSS pixels go sideways: the page's.
      a.cssScale(0.4);
      for (const [dx, dy] of [[5, 3], [6, 5.5], [8.6, 7], [14, 4], [24, 8]] as const) {
        a.host().scroll!.scrollTo(list!, "vertical", 0, false);
        await a.wait(100);
        expect(m.get().offset).toBe(0);
        const [x, y] = [1000 - dx / 0.4, 700 - dy / 0.4];
        await a.touchStart(1000, 700);
        await a.touchMove(x, y, 16);
        for (let i = 1; i <= 10; i++) await a.touchMove(x, y - i * 40, 16);
        // It rests before it lifts, so no glide moves the page as the next one starts.
        await a.wait(200);
        await a.touchEnd(x, y - 400);
        expect(m.get().offset, `arc ${dx},${dy}`).toBeGreaterThan(380);
        expect(index(), `arc ${dx},${dy}`).toBe(1);
      }
      // A swipe sideways still turns the slide, and the page stays, though it ends going up.
      a.host().scroll!.scrollTo(list!, "vertical", 0, false);
      await a.wait(100);
      await a.touchStart(1000, 700);
      for (const [dx, dy] of [[20, 5], [60, 15], [100, 40], [120, 160]] as const) await a.touchMove(1000 - dx, 700 - dy, 16);
      await a.touchEnd(880, 540);
      expect(index()).toBe(2);
      expect(m.get().offset).toBe(0);
      m.stop();
      cleanup();
    });

    spec("hero video compact: the text folds while the video shows and the actions keep their place; the focus moving onto them, the mouse over the text or over a button unfolds it, and it folds again after the delay", async () => {
      const [shown, setShown] = createSignal(false);
      let control: HeroVideoControl | undefined;
      const hover = (e: unknown) => control?.hover(!!e);
      const video = heroVideo({ shown, compact: true, control: (c) => (control = c) });
      const ui = () => {
        const text = video.text({ title: "Title", rank: <Text>TOP 10</Text>, meta: ["2024", "PG"], description: "One line of overview" });
        return (
        <Box width={1920} height={1080}>
          <HeroBanner
            {...text}
            width={1920}
            height={860}
            slides={heroSlides()}
            thumbnails={["t0.jpg", "t1.jpg"]}
            video={video}
            autofocus
            actions={
              <>
                <HeroButton label="Watch now" onHover={hover}>Watch now</HeroButton>
                <HeroButton label="Details" variant="secondary" onHover={hover}>Details</HeroButton>
              </>
            }
            aside={<HeroButton label="Mute">Mute</HeroButton>}
          />
        </Box>
        );
      };
      const a = await mount(ui, ["focusScope", "overlay", "hover"]);
      await a.layout();
      expect(a.focused()).toBe("Watch now");
      const watch = a.host().activeNode!()!;
      const before = a.host().bounds!(watch);
      setShown(true);
      await a.wait(1000);
      expect(control!.folded()).toBe(true);
      // The buttons stay where they were.
      expect(a.host().bounds!(watch)).toEqual(before);
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Details");
      expect(control!.folded()).toBe(false);
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Mute");
      await a.wait(HERO_COMPACT_DELAY + 500);
      expect(control!.folded()).toBe(true);
      // The mouse over the text's column unfolds it; over the video alone it folds again.
      await a.mouseMove(300, 500);
      expect(control!.folded()).toBe(false);
      await a.mouseMove(1500, 300);
      await a.wait(HERO_COMPACT_DELAY + 500);
      expect(control!.folded()).toBe(true);
      // Over a button the app reports.
      const box = a.host().bounds!(watch);
      await a.mouseMove(box.x + box.width / 2, box.y + box.height / 2);
      expect(control!.folded()).toBe(false);
      setShown(false);
      await a.wait(1000);
      expect(control!.folded()).toBe(false);
      cleanup();
    });

    spec("hero slides: the mouse over a thumbnail marks it (no focus moved, the pointer cursor), and a click turns to its slide", async () => {
      const [index, setIndex] = createSignal(0);
      const ui = () => (
        <Box width={1920} height={1080}>
          <HeroBanner
            width={1920}
            height={1080}
            title={`Title ${index()}`}
            slides={heroSlides()}
            thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
            index={index()}
            onIndexChange={setIndex}
            autofocus
            actions={<HeroButton label="Watch now">Watch now</HeroButton>}
          />
        </Box>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      await a.key("ArrowDown");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Slide 2 of 3, not selected");
      const thumb = a.host().activeNode!()!;
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Watch now");
      // The thumbnail's middle, where the adapter lays it out.
      const box = a.host().bounds!(thumb);
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await a.mouseMove(at.x, at.y);
      expect(a.hovered(thumb)).toBe(true);
      expect(a.focused()).toBe("Watch now");
      expect(a.cursor()).toBe("pointer");
      expect(index()).toBe(0);
      await a.click(at.x, at.y);
      expect(index()).toBe(1);
      cleanup();
    });

    spec("hero slides: on a TV, a desktop or a tablet the thumbnails rest at the right end of the actions' row on the banner's bottom inset, the dots at its left on their line; on a phone held upright both go under the buttons from the left", async () => {
      const accent = "#ff0000ff";
      const inset = darkTheme.spacing.xl;
      const dot = darkTheme.spacing.xs;
      let outer: HostNode | undefined;
      const banner = (width: number) => (
        <Box ref={(n: HostNode) => (outer = n)} width={1920} height={1080}>
          <HeroBanner
            width={width}
            height={1080}
            title="Title"
            description="One line"
            slides={heroSlides()}
            thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
            accent={accent}
            autofocus
            actions={
              <>
                <HeroButton label="Watch now">Watch now</HeroButton>
                <HeroButton label="Details" variant="secondary">
                  Details
                </HeroButton>
              </>
            }
          />
        </Box>
      );
      for (const width of [1920, 960]) {
        const a = await mount(() => banner(width), ["focusScope", "overlay", "image"]);
        await a.layout();
        const host = a.host();
        const first = host.bounds!(host.activeNode!()!);
        expect(a.focused()).toBe("Watch now");
        // Down from the buttons goes to the current slide's thumbnail, Right along them, Up back.
        await a.key("ArrowDown");
        expect(a.focused()).toBe("Slide 1 of 3, selected");
        const t0 = host.bounds!(host.activeNode!()!);
        await a.key("ArrowRight");
        await a.key("ArrowRight");
        expect(a.focused()).toBe("Slide 3 of 3, not selected");
        const t2 = host.bounds!(host.activeNode!()!);
        await a.key("ArrowUp");
        expect(a.focused()).toBe("Watch now");
        // The current dot: the accent's pill, three dots wide. A string in a text is a child too, with no place of its own.
        const all = (node: HostNode): HostNode[] => {
          const inside = host.childNodes!(node) as readonly HostNode[] | undefined;
          return inside ? [node, ...inside.flatMap(all)] : [];
        };
        const pill = all(outer!).find((n) => {
          const r = host.bounds!(n);
          return r.width === 3 * dot && r.height === dot && a.fill(n) === accent;
        });
        expect(pill).toBeDefined();
        const d = host.bounds!(pill!);
        expect(t0.y).toBeGreaterThan(first.y + first.height);
        expect(t2.y).toBe(t0.y);
        if (width === 1920) {
          // The last thumbnail ends at the row's right inset, the row on the banner's bottom inset, the dots at the left inset beside them.
          expect(t2.x + t2.width).toBeCloseTo(width - inset, 0);
          expect(t0.y + t0.height).toBeCloseTo(1080 - inset, 0);
          expect(t0.x).toBeGreaterThan(width / 2);
          expect(d.x).toBeCloseTo(inset, 0);
          expect(d.y + d.height / 2).toBeCloseTo(t0.y + t0.height / 2, 0);
        } else {
          // From the left inset under the buttons, the dots on a line of their own under them.
          expect(t0.x).toBeCloseTo(first.x, 0);
          expect(d.x).toBeCloseTo(first.x, 0);
          expect(d.y).toBeGreaterThan(t0.y + t0.height);
          expect(d.y + d.height).toBeCloseTo(1080 - inset, 0);
        }
        cleanup();
      }
    });

    spec("hero slides: the remote goes from the actions to the controls and down to the thumbnails; OK, a swipe and a drag turn the slide; a tap keeps the focus", async () => {
      const [index, setIndex] = createSignal(0);
      const ui = () => (
        <Box width={1920} height={1080}>
          <HeroBanner
            width={1920}
            height={1080}
            title={`Title ${index()}`}
            description="One line"
            slides={heroSlides()}
            thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
            index={index()}
            onIndexChange={setIndex}
            autofocus
            actions={
              <>
                <HeroButton label="Watch now">Watch now</HeroButton>
                <HeroButton label="Details" variant="secondary">
                  Details
                </HeroButton>
              </>
            }
            aside={
              <HeroAside ageRating="18+">
                <HeroButton label="Sound" variant="secondary" />
              </HeroAside>
            }
          />
        </Box>
      );
      const a = await mount(ui, ["focusScope", "touch"]);
      await a.layout();
      expect(a.focused()).toBe("Watch now");
      await a.key("ArrowRight");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Sound");
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Details");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Slide 1 of 3, selected");
      await a.key("ArrowRight");
      await a.key("Enter");
      expect(index()).toBe(1);
      expect(a.focused()).toBe("Slide 2 of 3, selected");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Details");
      // The mouse drags: to the right, the slide before.
      await a.mouseDown(1300, 300);
      await a.mouseDrag(1400, 300);
      await a.mouseDrag(1500, 300);
      await a.mouseUp(1500, 300);
      expect(index()).toBe(0);
      await a.layout();
      expect(a.focused()).toBe("Details");
      await a.mouseDown(1500, 300);
      await a.mouseDrag(1400, 300);
      await a.mouseDrag(1300, 300);
      await a.mouseUp(1300, 300);
      expect(index()).toBe(1);
      // A finger's swipe to the left, over the backdrop and over the text: the next slide.
      await a.touchStart(1500, 300);
      await a.touchMove(1400, 305);
      await a.touchMove(1300, 310);
      await a.touchEnd(1300, 310);
      expect(index()).toBe(2);
      await a.wait(1100);
      await a.touchStart(300, 600);
      await a.touchMove(400, 600);
      await a.touchMove(500, 600);
      await a.touchEnd(500, 600);
      expect(index()).toBe(1);
      // A tap on the backdrop turns nothing and leaves the focus where it was.
      await a.wait(1100);
      await a.touchStart(1500, 300);
      await a.touchEnd(1500, 300);
      await a.layout();
      expect(index()).toBe(1);
      expect(a.focused()).toBe("Details");
      // A mostly vertical move is not a swipe.
      await a.touchStart(1500, 300);
      await a.touchMove(1490, 400);
      await a.touchMove(1480, 500);
      await a.touchEnd(1480, 500);
      expect(index()).toBe(1);
      cleanup();
    });
    spec("nav rail: it opens over the page and never moves it; Left, a click or a tap on its toggle open it, a click on the scrim closes it and presses nothing behind, Right and Escape give the focus back", async () => {
      const pressed: string[] = [];
      let page: HostNode | undefined;
      const ui = () => (
        <NavLayout position="left" rail={navRail({ expandLabel: "Open", collapseLabel: "Close" })} items={[{ id: "home", label: "Home" }, { id: "search", label: "Search" }]} active="home">
          <Button ref={(n) => (page = n)} autofocus label="Play" width={400} height={100} onPress={() => void pressed.push("Play")} />
          <Button label="More" width={400} height={100} onPress={() => void pressed.push("More")} />
        </NavLayout>
      );
      const a = await mount(ui, ["focusScope", "overlay", "touch"]);
      await a.layout();
      const host = a.host();
      expect(a.focused()).toBe("Play");
      const at = host.bounds!(page!);
      expect(at.x).toBe(SIDE_NAV_WIDTH);
      // The rail's width, read from its panel: the scope that clips.
      const toggle = () => {
        const box = host.bounds!(host.activeNode!()!);
        return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
      };
      await a.key("ArrowDown");
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Home, current");
      await a.layout();
      expect(host.bounds!(host.activeNode!()!).width).toBe(NAV_RAIL_OPEN_WIDTH - 2 * 16);
      expect(host.bounds!(page!).x).toBe(at.x);
      await a.key("ArrowDown");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Close");
      const open = toggle();
      await a.key("ArrowRight");
      await a.layout();
      expect(a.focused()).toBe("More");
      // Collapsed: the toggle shows its icon alone; a click on it opens the rail on the current item.
      const closed = { x: SIDE_NAV_WIDTH / 2, y: open.y };
      await a.click(closed.x, closed.y);
      await a.layout();
      expect(a.focused()).toBe("Home, current");
      // A click on the scrim over the page closes it and presses nothing there.
      await a.click(at.x + 350, at.y + 50);
      await a.layout();
      expect(pressed).toEqual([]);
      expect(a.focused()).toBe("More");
      await a.click(at.x + 350, at.y + 50);
      expect(pressed).toEqual(["Play"]);
      expect(a.focused()).toBe("Play");
      // A tap on the toggle opens it; Escape gives the focus back.
      await a.touchStart(closed.x, closed.y);
      await a.touchEnd(closed.x, closed.y);
      await a.layout();
      expect(a.focused()).toBe("Home, current");
      await a.key("Escape");
      expect(a.focused()).toBe("Play");
      cleanup();
    });
    spec("nav rail: with backToMenu, Back from the page (Escape, Backspace, a webOS or a Tizen remote's Back) opens the rail on the current item; Back from there goes on to the app", async () => {
      const ui = () => (
        <NavLayout position="left" rail={navRail({ expandLabel: "Open", collapseLabel: "Close", backToMenu: true })} items={[{ id: "home", label: "Home" }, { id: "search", label: "Search" }]} active="search">
          <Button autofocus label="Row 1" width={400} height={400} />
          <Button label="Row 2" width={400} height={400} />
        </NavLayout>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      for (const key of ["Escape", "Backspace", "GoBack", "XF86Back"]) {
        await a.key("ArrowDown");
        expect(a.focused()).toBe("Row 2");
        await a.key(key);
        expect(a.focused()).toBe("Search, current");
        // Back again is the app's: the rail stays as it is (here nothing above takes it).
        await a.key(key);
        expect(a.focused()).toBe("Search, current");
        await a.key("ArrowRight");
        expect(a.focused()).toBe("Row 2");
        await a.key("ArrowUp");
      }
      cleanup();
    });

    spec("nav rail: closing it gives the focus back where it shows: a page the wheel scrolled stays where it was, whether the toggle, the scrim, Escape or Right closes it", async () => {
      let first: HostNode | undefined;
      const ui = () => (
        <NavLayout position="left" rail={navRail({ expandLabel: "Open", collapseLabel: "Close" })} items={[{ id: "home", label: "Home" }, { id: "search", label: "Search" }]} active="home" scrollBar={scrollBar()}>
          <Button ref={(n) => (first = n)} autofocus label="Row 1" width={400} height={400} />
          <Button label="Row 2" width={400} height={400} />
          <Button label="Row 3" width={400} height={400} />
          <Button label="Row 4" width={400} height={400} />
          <Button label="Row 5" width={400} height={400} />
        </NavLayout>
      );
      const a = await mount(ui, ["scroll", "reveal", "nearestVisible", "focusScope", "overlay", "touch"]);
      await a.layout();
      const host = a.host();
      // The page's list: the first list around its rows.
      let list = host.parentNode!(first!);
      while (list && !host.listState?.(list)) list = host.parentNode!(list);
      const page = metricsOf(a, list!);
      const top = () => -page.get().offset;
      const start = top();
      // The toggle's place, read once the keys reach it: Left opens the rail, Down twice is its toggle, Right closes it.
      await a.key("ArrowLeft");
      await a.key("ArrowDown");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Close");
      const box = host.bounds!(host.activeNode!()!);
      const toggle = { x: SIDE_NAV_WIDTH / 2, y: box.y + box.height / 2 };
      await a.key("ArrowRight");
      await a.wait(400);
      expect(a.focused()).toBe("Row 1");
      expect(top()).toBe(start);
      // The wheel scrolls the page 600 down; Row 1 keeps the focus, out of view. The rail, opened by a click
      // on its toggle and closed in each way, gives the focus back and moves no list (it once brought Row 1
      // back into view: the page jumped to its top).
      await a.wheel(1000, 500, 0, 600);
      await a.wait(400);
      const scrolled = top();
      expect(scrolled).toBeLessThan(start - 300);
      expect(a.focused()).toBe("Row 1");
      const closes: ["toggle" | "scrim" | "Escape" | "Right", () => Promise<unknown>][] = [
        ["toggle", () => a.click(toggle.x, toggle.y)],
        ["scrim", () => a.click(1500, 500)],
        ["Escape", () => a.key("Escape")],
        ["Right", () => a.key("ArrowRight")],
      ];
      for (const [how, close] of closes) {
        await a.click(toggle.x, toggle.y);
        await a.layout();
        expect(a.focused(), how).toBe("Home, current");
        await close();
        await a.wait(400);
        await a.layout();
        // The pointer leaves the focus on Row 1, out of view; a key lands on the row in view (nearestVisible).
        expect(a.focused(), how).toBe(how === "toggle" || how === "scrim" ? "Row 1" : "Row 3");
        expect(top(), how).toBe(scrolled);
      }
      cleanup();
    });
    spec("nav rail: on a stage shorter than its parts only the items scroll, between the logo at the top and the end and the toggle at the bottom: the keys keep the focused item in view, the wheel and a drag scroll them, Up from the end comes back to the last item", async () => {
      const items = Array.from({ length: 16 }, (_, i) => ({ id: `s${i + 1}`, label: `Item ${i + 1}` }));
      let logo: HostNode | undefined;
      const ui = () => (
        <NavLayout
          position="left"
          rail={navRail({ expandLabel: "Open", collapseLabel: "Close" })}
          items={items}
          active="s1"
          start={<Box ref={(n) => (logo = n)} width={64} height={64} />}
          end={<NavRailButton icon="S" label="Settings" onPress={() => {}} />}
        >
          <Button autofocus label="Play" width={400} height={100} />
        </NavLayout>
      );
      const a = await mount(ui, ["scroll", "reveal", "dragScroll", "focusScope", "overlay"]);
      await a.layout();
      const host = a.host();
      const at = () => host.bounds!(host.activeNode!()!);
      await a.key("ArrowLeft");
      await a.layout();
      expect(a.focused()).toBe("Item 1, current");
      // The items' list: the first list around an item.
      let list = host.parentNode!(host.activeNode!()!);
      while (list && !host.listState?.(list)) list = host.parentNode!(list);
      const shown = metricsOf(a, list!);
      await a.layout();
      expect(shown.get().content).toBeGreaterThan(shown.get().viewport);
      const logoAt = host.bounds!(logo!);
      expect(logoAt.y).toBeGreaterThanOrEqual(0);
      // Down through every item: the list keeps the focused one in view; the logo stays where it was.
      for (let i = 1; i < items.length; i++) await a.key("ArrowDown");
      await a.wait(400);
      await a.layout();
      expect(a.focused()).toBe(`Item ${items.length}`);
      expect(shown.get().offset).toBeGreaterThan(0);
      const last = at();
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Settings");
      const settings = at();
      expect(last.y + last.height).toBeLessThanOrEqual(settings.y);
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Close");
      const toggle = at();
      // The toggle at the bottom of the stage, the end right above it, both inside it; the logo where it was.
      expect(toggle.y + toggle.height).toBeLessThanOrEqual(1080);
      expect(toggle.y + toggle.height).toBeGreaterThan(1080 - 64);
      expect(settings.y + settings.height).toBeLessThanOrEqual(toggle.y);
      expect(host.bounds!(logo!).y).toBe(logoAt.y);
      // Up from the end lands on the last item, not on the current section.
      await a.key("ArrowUp");
      await a.key("ArrowUp");
      expect(a.focused()).toBe(`Item ${items.length}`);
      // The wheel over the items scrolls them back to their start; nothing else moves, the focus stays.
      await a.wheel(SIDE_NAV_WIDTH / 2, 500, 0, -2000);
      await a.wait(400);
      expect(shown.get().offset).toBeLessThan(1);
      expect(a.focused()).toBe(`Item ${items.length}`);
      expect(host.bounds!(logo!).y).toBe(logoAt.y);
      // A drag up scrolls them on again.
      await a.mouseDown(SIDE_NAV_WIDTH / 2, 700);
      await a.mouseDrag(SIDE_NAV_WIDTH / 2, 600);
      await a.mouseDrag(SIDE_NAV_WIDTH / 2, 500);
      await a.mouseUp(SIDE_NAV_WIDTH / 2, 500);
      await a.wait(600);
      expect(shown.get().offset).toBeGreaterThan(100);
      // Down from the last item still reaches the end, which never moved.
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Settings");
      expect(at().y).toBe(settings.y);
      cleanup();
    });
    spec("nav layout: the bar at the top stays fixed while the page scrolls under it; Up from the first row reaches it, Down goes back, and a click on a tab over the page presses the tab", async () => {
      const pressed: string[] = [];
      let first: HostNode | undefined;
      let menu: HostNode | undefined;
      const ui = () => (
        <NavLayout navRef={(n) => (menu = n)} items={[{ id: "home", label: "Home" }, { id: "search", label: "Search" }]} active="home" onActivate={(id) => void pressed.push(id)}>
          <Button ref={(n) => (first = n)} autofocus label="Row 1" width={400} height={400} onPress={() => void pressed.push("Row 1")} />
          <Button label="Row 2" width={400} height={400} />
          <Button label="Row 3" width={400} height={400} />
          <Button label="Row 4" width={400} height={400} />
        </NavLayout>
      );
      const a = await mount(ui, ["focusScope", "overlay", "reveal"]);
      await a.layout();
      const host = a.host();
      const bar = () => host.bounds!(menu!);
      const top = bar().y;
      // The page starts under the bar: its first row below it.
      expect(host.bounds!(first!).y).toBeGreaterThanOrEqual(top + bar().height);
      await a.key("ArrowDown");
      await a.key("ArrowDown");
      await a.key("ArrowDown");
      await a.layout();
      expect(a.focused()).toBe("Row 4");
      // The page scrolled; the bar did not.
      expect(host.bounds!(first!).y).toBeLessThan(top);
      expect(bar().y).toBe(top);
      // A click on the bar's first tab, over the page, presses the tab.
      await a.click(bar().x + 20, bar().y + bar().height / 2);
      expect(pressed).toEqual(["home"]);
      // Down goes back where the focus was in the page.
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 4");
      await a.key("ArrowUp");
      await a.key("ArrowUp");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Row 1");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Home, current");
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Row 1");
      cleanup();
    });
    spec("nav layout: with scrollBarFull the page's scroll bar runs from the stage's top edge, drawn over the fixed bar, and the mouse drags it there; without it the bar is drawn over its top", async () => {
      for (const full of [true, false]) {
        let first: HostNode | undefined;
        let menu: HostNode | undefined;
        let track: HostNode | undefined;
        const ui = () => (
          <NavLayout
            navRef={(n) => (menu = n)}
            items={[{ id: "home", label: "Home" }]}
            active="home"
            scrollBar={(slot) => <StyledScrollBar ref={(n: HostNode) => (track = n)} target={slot.target} drag x={1904} y={slot.y} height={slot.height} show="always" />}
            scrollBarFull={full}
          >
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Button ref={(n) => i === 1 && (first = n)} autofocus={i === 1} label={`Row ${i}`} width={400} height={400} />
            ))}
          </NavLayout>
        );
        const a = await mount(ui, ["focusScope", "overlay", "scroll", "dragScroll"]);
        await a.layout();
        const host = a.host();
        // The scroll bar spans the stage's whole height from its top edge.
        expect(host.bounds!(track!)).toMatchObject({ y: 0, height: 1080 });
        // Drawn after the fixed bar (above it) with scrollBarFull, before it (under it) without.
        const path = (n: HostNode) => {
          const up = [n];
          for (let p = host.parentNode!(n); p; p = host.parentNode!(p)) up.unshift(p);
          return up;
        };
        const barPath = path(track!);
        const navPath = path(menu!);
        let i = 0;
        while (barPath[i] === navPath[i]) i++;
        const siblings = host.childNodes!(barPath[i - 1]!);
        expect(siblings.indexOf(barPath[i]!) > siblings.indexOf(navPath[i]!)).toBe(full);
        if (full) {
          // Its thumb starts at the stage's top, beside the bar's icons: a press there drags the page.
          const bar = host.bounds!(menu!);
          const start = host.bounds!(first!).y;
          const y = bar.y + bar.height / 2;
          // The first move puts the pointer in use; the bar takes the next.
          await a.mouseMove(1912, y + 10);
          await a.mouseMove(1912, y);
          expect(a.cursor()).toBe("pointer");
          await a.mouseDown(1912, y);
          await a.mouseDrag(1912, y + 200);
          await a.mouseUp(1912, y + 200);
          await a.layout();
          expect(host.bounds!(first!).y).toBeLessThan(start - 200);
        }
        cleanup();
      }
    });
    spec("nav layout: endAt edge puts the bar's end against its right edge, Right from the last tab reaches it", async () => {
      let gear: HostNode | undefined;
      const ui = () => (
        <NavLayout endAt="edge" items={[{ id: "home", label: "Home" }]} active="home" end={[<Button label="Search" width={60} height={60} />, <Button ref={(n) => (gear = n)} label="Settings" width={60} height={60} />]}>
          <Button autofocus label="Play" width={400} height={400} />
        </NavLayout>
      );
      const a = await mount(ui, ["focusScope", "overlay"]);
      await a.layout();
      const box = a.host().bounds!(gear!);
      // At the edge, less the bar's side inset (64 at 1920).
      expect(box.x + box.width).toBe(1920 - 64);
      await a.key("ArrowUp");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Search");
      await a.key("ArrowRight");
      expect(a.focused()).toBe("Settings");
      await a.key("ArrowLeft");
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Home, current");
      // With no tab current (the section the end's first button opens), Up lands on that button.
      const b = await mount(
        () => (
          <NavLayout endAt="edge" items={[{ id: "home", label: "Home" }, { id: "films", label: "Films" }]} active="search" end={[<Button label="Search" width={60} height={60} />, <Button label="Settings" width={60} height={60} />]}>
            <Button autofocus label="Play" width={400} height={400} />
          </NavLayout>
        ),
        ["focusScope", "overlay"],
      );
      await b.layout();
      await b.key("ArrowUp");
      expect(b.focused()).toBe("Search");
      // Left from the end lands on the tab beside it, the last.
      await b.key("ArrowLeft");
      expect(b.focused()).toBe("Films");
      cleanup();
    });
    spec("nav layout: endAt edge keeps the end inside the bar's right edge at every stage width, after a resize wide then narrow and after longer tab labels", async () => {
      let gear: HostNode | undefined;
      const [labels, setLabels] = createSignal(["Home", "Explore", "Genres"]);
      const ui = () => (
        <NavLayout
          endAt="edge"
          items={labels().map((label, i) => ({ id: String(i), label }))}
          active="0"
          start={<Box width={180} height={50} color="#ff0000ff" />}
          end={[<Button label="Search" width={56} height={56} />, <Button ref={(n) => (gear = n)} label="Settings" width={56} height={56} />]}
        >
          <Button autofocus label="Play" width={400} height={400} />
        </NavLayout>
      );
      const a = await mount(ui, ["focusScope", "overlay", "liveViewport"]);
      const host = a.host();
      // The gear's right edge: the stage's width less the bar's side inset, whatever happened before.
      const edge = async (width: number, height: number) => {
        host.setViewport!(width, height);
        // The bar's list takes its width from the wordmark's measured width (its onLayout): lay out once more, as the next frame does.
        await a.layout();
        await a.layout();
        const box = host.bounds!(gear!);
        expect(box.x + box.width).toBe(width - sideInset(darkTheme, width));
      };
      await edge(1920, 1080);
      await edge(3000, 1080);
      await edge(2560, 1080);
      // Narrower than before: the room between the tabs and the end shrinks again.
      await edge(1440, 1080);
      await edge(1920, 1080);
      // Longer labels (another language) after the bar was laid out: the end stays at the edge.
      setLabels(["Trang chủ dài hơn nhiều", "Khám phá thêm nữa", "Thể loại phim hay"]);
      await edge(1920, 1080);
      setLabels(["Home", "Explore", "Genres"]);
      await edge(2560, 1080);
      await edge(1920, 1080);
      cleanup();
    });
    spec("nav layout: a click or a tap on the bar's wordmark (onStartPress) presses it, the mouse shows the hand and the hover look over it, and the remote never stops on it", async () => {
      const pressed: string[] = [];
      let logo: HostNode | undefined;
      const ui = () => (
        <NavLayout
          endAt="edge"
          items={[{ id: "home", label: "Home" }, { id: "films", label: "Films" }]}
          active="films"
          start={<Box ref={(n: HostNode) => (logo = n)} width={200} height={50} color="#ff0000ff" />}
          onStartPress={() => void pressed.push("home")}
          end={[<Button label="Settings" width={60} height={60} />]}
        >
          <Button autofocus label="Play" width={400} height={400} />
        </NavLayout>
      );
      const a = await mount(ui, ["focusScope", "overlay", "touch"]);
      await a.layout();
      const host = a.host();
      const box = host.bounds!(logo!);
      // The tabs start after it.
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Films, current");
      expect(host.bounds!(host.activeNode!()!).x).toBeGreaterThan(box.x + box.width);
      await a.key("ArrowLeft");
      await a.key("ArrowLeft");
      expect(a.focused()).toBe("Home");
      await a.mouseMove(box.x + 100, box.y + 25);
      expect(a.cursor()).toBe("pointer");
      // The wordmark's own focusable, around the app's logo, takes the hover look as every control does.
      const mark = host.parentNode!(logo!)!;
      expect(a.hovered(mark)).toBe(true);
      expect(a.alpha(mark)).toBeCloseTo(1 - HOVER_TINT, 3);
      await a.click(box.x + 100, box.y + 25);
      expect(pressed).toEqual(["home"]);
      await a.touchStart(box.x + 50, box.y + 25);
      await a.touchEnd(box.x + 50, box.y + 25);
      await a.layout();
      expect(pressed).toEqual(["home", "home"]);
      cleanup();
    });
    spec("nav drawer: on a narrow stage the bar's menu button opens the items in a drawer from the left; a tap on an item activates it and closes the drawer, a drag to the left pulls it with the finger, past a third of its width (from the drawer or the scrim) closes it, a tap on the scrim closes it, and nothing behind is pressed", async () => {
      const pressed: string[] = [];
      // A theme whose stage of 1920 is narrow, as a phone held upright is.
      const phone = { ...darkTheme, spacing: { ...darkTheme.spacing, lg: 80 } };
      const ui = () => (
        <ThemeProvider theme={phone}>
          <NavLayout drawer={navDrawer({ menuLabel: "Menu", closeLabel: "Close menu", width: 600 })} items={[{ id: "home", label: "Home" }, { id: "genres", label: "Genres" }]} active="home" onActivate={(id) => void pressed.push(id)}>
            <Button autofocus label="Play" width={1800} height={600} onPress={() => void pressed.push("Play")} />
          </NavLayout>
        </ThemeProvider>
      );
      const a = await mount(ui, ["focusScope", "overlay", "touch"]);
      await a.layout();
      const host = a.host();
      expect(a.labels()).not.toContain("Home, current");
      await a.key("ArrowUp");
      expect(a.focused()).toBe("Menu");
      const button = host.bounds!(host.activeNode!()!);
      // The menu button is at the bar's right edge.
      expect(button.x + button.width).toBeGreaterThan(1920 - 200);
      const tap = async (x: number, y: number) => {
        await a.touchStart(x, y);
        await a.touchEnd(x, y);
        await a.layout();
        await a.wait(400);
      };
      const center = (b: { x: number; y: number; width: number; height: number }) => [b.x + b.width / 2, b.y + b.height / 2] as const;
      await tap(...center(button));
      expect(a.focused()).toBe("Home, current");
      const genres = () => {
        const rows = a.labels();
        return rows.includes("Genres");
      };
      expect(genres()).toBe(true);
      // A tap on the scrim closes it and presses nothing behind.
      await tap(1500, 700);
      expect(genres()).toBe(false);
      expect(pressed).toEqual([]);
      // A tap on an item activates it and closes the drawer.
      await tap(...center(button));
      await a.key("ArrowDown");
      expect(a.focused()).toBe("Genres");
      const row = host.bounds!(host.activeNode!()!);
      await tap(...center(row));
      expect(pressed).toEqual(["genres"]);
      expect(genres()).toBe(false);
      // A swipe to the left over the drawer closes it, and presses nothing.
      expect(a.focused()).toBe("Menu");
      await a.key("Enter");
      await a.layout();
      await a.wait(400);
      expect(genres()).toBe(true);
      // A drag short of a third of its width pulls it with the finger and lets it ease back.
      await a.key("ArrowDown");
      const home = host.activeNode!()!;
      await a.key("ArrowUp");
      const rest = host.bounds!(home).x;
      // Slowly: a quick one is a fling, which closes it.
      await a.touchStart(400, 900);
      await a.wait(150);
      await a.touchMove(350, 905);
      await a.wait(150);
      await a.touchMove(300, 910);
      await a.layout();
      expect(host.bounds!(home).x).toBe(rest - 100);
      await a.touchEnd(300, 910);
      await a.layout();
      await a.wait(600);
      await a.layout();
      expect(genres()).toBe(true);
      expect(host.bounds!(home).x).toBe(rest);
      // Past a third (200 of 600), from the scrim, it closes, and presses nothing.
      await a.touchStart(1500, 900);
      await a.touchMove(1400, 905);
      await a.touchMove(1250, 910);
      await a.touchEnd(1250, 910);
      await a.layout();
      await a.wait(400);
      expect(genres()).toBe(false);
      expect(pressed).toEqual(["genres"]);
      cleanup();
    });
    spec("nav drawer: on a screen too short for its items they scroll under its header: it opens with the current one in view, the keys keep the focused one in view, a finger's swipe up or down on a row scrolls them and presses nothing", async () => {
      const pressed: string[] = [];
      const phone = { ...darkTheme, spacing: { ...darkTheme.spacing, lg: 80 } };
      const items = Array.from({ length: 24 }, (_, i) => ({ id: `s${i + 1}`, label: `Item ${i + 1}` }));
      let logo: HostNode | undefined;
      const ui = () => (
        <ThemeProvider theme={phone}>
          <NavLayout drawer={navDrawer({ menuLabel: "Menu", width: 600, header: () => <Box ref={(n) => (logo = n)} width={200} height={64} /> })} items={items} active="s24" onActivate={(id) => void pressed.push(id)}>
            <Button autofocus label="Play" width={1800} height={600} />
          </NavLayout>
        </ThemeProvider>
      );
      const a = await mount(ui, ["scroll", "reveal", "dragScroll", "focusScope", "overlay", "touch"]);
      await a.layout();
      const host = a.host();
      // Another key first: an Up right after the last spec's would be the same key held, which stops at its list's end.
      await a.key("ArrowDown");
      await a.key("ArrowUp");
      await a.key("Enter");
      await a.wait(600);
      await a.layout();
      expect(a.focused()).toBe("Item 24, current");
      let list = host.parentNode!(host.activeNode!()!);
      while (list && !host.listState?.(list)) list = host.parentNode!(list);
      const box = host.bounds!(host.parentNode!(list!)!);
      const header = host.bounds!(logo!);
      expect(box.y).toBeGreaterThanOrEqual(header.y + header.height);
      expect(box.y + box.height).toBeLessThanOrEqual(1080);
      const inView = () => {
        const row = host.activeNode!()!;
        const v = host.view!(row, "vertical");
        return v.start <= 1 && v.end >= host.bounds!(row).height - 1;
      };
      expect(inView()).toBe(true);
      const shown = metricsOf(a, list!);
      await a.layout();
      expect(shown.get().content).toBeGreaterThan(shown.get().viewport);
      const end = shown.get().offset;
      expect(end).toBeGreaterThan(0);
      // A finger down over the rows brings the first ones back; nothing is pressed, the drawer stays.
      await a.touchStart(300, 400);
      await a.wait(50);
      await a.touchMove(302, 500);
      await a.wait(50);
      await a.touchMove(304, 700);
      await a.wait(150);
      await a.touchEnd(304, 700);
      await a.wait(800);
      await a.layout();
      expect(shown.get().offset).toBeLessThan(end - 100);
      expect(pressed).toEqual([]);
      expect(a.labels()).toContain("Item 1");
      expect(host.bounds!(logo!).y).toBe(header.y);
      // The keys reach every item, the focused one in view.
      for (let i = 0; i < 2 * items.length && a.focused() !== "Item 1"; i++) {
        await a.key("ArrowUp");
        await a.wait(300);
        await a.layout();
        expect(inView(), a.focused()).toBe(true);
      }
      expect(a.focused()).toBe("Item 1");
      expect(shown.get().offset).toBeLessThan(1);
      await a.key("Escape");
      expect(a.labels()).not.toContain("Item 1");
      cleanup();
    });
    spec("pagePlace: a node's place on the page follows its list's scroll, cut by the box that clips it, null off the stage or under a layer above it, and stops when asked", async () => {
      const refs = { list: undefined as HostNode | undefined, rows: [] as HostNode[] };
      const [layer, setLayer] = createSignal<"none" | "corner" | "full">("none");
      const app = () => (
        <Box width={1920} height={1080}>
          <Box y={100} width={1920} height={600} clip>
            <List ref={(n) => (refs.list = n)} orientation="vertical" gap={0} width={1800} height={2000} scroll="edge">
              {[0, 1, 2, 3, 4].map((i) => (
                <Button ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} y={i * 400} width={1800} height={400} />
              ))}
            </List>
            <ScrollBar target={() => refs.list} x={1904} y={0} height={600} show="always" />
          </Box>
          <Show when={layer() !== "none"}>
            <Layer x={0} y={0} width={layer() === "full" ? 1920 : 200} height={layer() === "full" ? 1080 : 100} onBack={() => setLayer("none")}>
              <Button label="Close" width={200} height={100} />
            </Layer>
          </Show>
        </Box>
      );
      const a = await mount(app, ["pagePlace", "scroll", "focusScope", "overlay"]);
      await a.layout();
      const host = a.host();
      const seen: (HostPagePlace | null)[] = [];
      const off: (HostPagePlace | null)[] = [];
      const stop = host.pagePlace!(refs.rows[1]!, (p) => seen.push(p));
      stops.push(stop);
      stops.push(host.pagePlace!(refs.rows[4]!, (p) => off.push(p)));
      const last = () => seen[seen.length - 1];
      // Row 1 starts at 500 in a box that clips at 700: its whole box, and the part that shows.
      expect(last()).toEqual({ box: { x: 0, y: 500, width: 1800, height: 400 }, clip: { x: 0, y: 500, width: 1800, height: 200 } });
      // Row 4 lies below the clipping box: it shows nothing.
      expect(off).toEqual([null]);
      const calls = seen.length;
      await a.wait(50);
      // Nothing moved: nothing is called again.
      expect(seen.length).toBe(calls);
      // The wheel scrolls the list 300 up: the place follows, now whole inside the box.
      await a.mouseMove(500, 300);
      await a.wheel(500, 300, 0, 300);
      await a.wait(400);
      await a.layout();
      await a.wait(50);
      expect(last()).toEqual({ box: { x: 0, y: 200, width: 1800, height: 400 }, clip: { x: 0, y: 200, width: 1800, height: 400 } });
      // A layer in the corner, away from the row, hides nothing; one over the row hides it.
      setLayer("corner");
      await a.wait(50);
      expect(last()).not.toBeNull();
      setLayer("none");
      await a.wait(50);
      setLayer("full");
      await a.wait(50);
      expect(last()).toBeNull();
      setLayer("none");
      await a.wait(50);
      expect(last()).toEqual({ box: { x: 0, y: 200, width: 1800, height: 400 }, clip: { x: 0, y: 200, width: 1800, height: 400 } });
      // A band at the stage's top the element stays out of (a fixed bar): the part of the row under it is cut off.
      const banded: (HostPagePlace | null)[] = [];
      stops.push(host.pagePlace!(refs.rows[1]!, (p) => banded.push(p), { inset: { top: 300 } }));
      expect(banded[banded.length - 1]).toEqual({ box: { x: 0, y: 200, width: 1800, height: 400 }, clip: { x: 0, y: 300, width: 1800, height: 300 } });
      // Stopped, it is called no more, whatever moves.
      stop();
      const stopped = seen.length;
      await a.wheel(500, 300, 0, -300);
      await a.wait(400);
      await a.layout();
      await a.wait(50);
      expect(seen.length).toBe(stopped);
      cleanup();
    });

    /** What the focus rules need of an adapter: the arrows by what is drawn, layers, and lists that scroll. */
    const DRAWN: readonly FeatureName[] = ["overlay", "focusScope", "reveal", "scroll", "focusVisible", "arrows"];
    const RINGED = { color: "#333333ff", $focus: { color: "#ffffffff" } } as const;
    type At = [label: string, x: number, y: number, width?: number, height?: number];
    /** Buttons where `keys` puts them. */
    const Keys = (props: { keys: At[]; refs?: Record<string, HostNode> }) => (
      <>
        {props.keys.map(([label, x, y, width = 200, height = 80]) => (
          <Button ref={(n: HostNode) => props.refs && (props.refs[label] = n)} label={label} x={x} y={y} width={width} height={height} />
        ))}
      </>
    );
    /** Presses each arrow of `steps` ("right two": Right leads to "two"). */
    const steps = async (a: FeatureApp, ...way: string[]) => {
      for (const step of way) {
        const [arrow, ...to] = step.split(" ");
        await a.key(`Arrow${arrow![0]!.toUpperCase()}${arrow!.slice(1)}`);
        await a.layout();
        expect(`${arrow} ${a.focused()}`).toBe(`${arrow} ${to.join(" ")}`);
      }
    };
    /** Whether `node` shows whole on the stage. */
    const whole = (a: FeatureApp, node: HostNode) => {
      const b = a.host().bounds!(node);
      return b.y >= -0.5 && b.y + b.height <= 1080.5 && b.x >= -0.5 && b.x + b.width <= 1920.5;
    };

    spec("arrows: with no list around them, an arrow goes to what is drawn in line on its side, else to the nearest thing further that way, and the opposite one comes back", async () => {
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Keys
              refs={refs}
              keys={[
                ["one", 100, 100],
                ["two", 400, 100],
                ["far", 1500, 700],
                ["under", 100, 300],
              ]}
            />
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.one!);
      // Nothing is in line with "under" on its right: the nearest that way, in another column; back where it came from.
      await steps(a, "right two", "left one", "down under", "right two", "left under", "right two", "right far", "left two");
      // Nothing at all lies that way.
      await steps(a, "up two", "left under", "left under");
      cleanup();
    });

    spec("arrows: two columns side by side, each a list, are one screen: Right enters the other at the row beside, and Left comes back to the row it left", async () => {
      const refs: Record<string, HostNode> = {};
      const column = (name: string, x: number, height: number, count: number) => (
        <List orientation="vertical" x={x} y={100} width={400} height={count * (height + 20)} gap={20}>
          {Array.from({ length: count }, (_, i) => (
            <Button ref={(n: HostNode) => (refs[`${name}${i}`] = n)} label={`${name}${i}`} width={400} height={height} />
          ))}
        </List>
      );
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            {column("a", 100, 80, 6)}
            {column("b", 900, 180, 3)}
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.a5!);
      await steps(a, "right b2", "left a5", "up a4", "right b2", "up b1", "left a2", "right b1");
      cleanup();
    });

    spec("arrows: beside something as tall as the page, Down goes row by row and leaves none out", async () => {
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Keys
              refs={refs}
              keys={[
                ["top", 100, 20, 1700],
                ["bar", 900, 140, 20, 800],
                ["row 1", 100, 140],
                ["row 2", 100, 260],
                ["row 3", 100, 380],
              ]}
            />
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs["row 1"]!);
      await steps(a, "up top", "down row 1", "down row 2", "down row 3", "right bar", "left row 3");
      cleanup();
    });

    spec("arrows: a control that shows nothing of the focus (the name over a field, for a finger alone) is no stop", async () => {
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List orientation="vertical" x={100} y={100} width={400} gap={20}>
              <Button ref={(n: HostNode) => (refs.one = n)} label="one" width={400} height={80} style={RINGED} />
              <Focusable label="name" width={400} height={40} onPress={() => {}} />
              <Button label="field" width={400} height={80} style={RINGED} />
            </List>
            <Focusable label="aside" x={900} y={100} width={400} height={80} style={{ color: "#333333ff" }} onPress={() => {}} />
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.one!);
      await steps(a, "right one", "down field", "up one");
      cleanup();
    });

    spec("arrows: a row wider than a dialog's scrolling body (a switch whose fill runs into the padding) shows whole at its sides, with its ring", async () => {
      const refs: { row?: HostNode } = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <StyledDialog defaultOpen animated={false} title="Limits" width={800} bodyHeight={300}>
              <StyledSwitch ref={(n: HostNode) => (refs.row = n)} x={-16} width={732} label="on" />
              <Box width={700} height={600} />
            </StyledDialog>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.layout();
      const host = a.host();
      const row = host.bounds!(refs.row!)!;
      let cuts = 0;
      for (let n = host.parentNode!(refs.row!); n; n = host.parentNode!(n)) {
        if (!a.clips(n)) continue;
        cuts++;
        const box = host.bounds!(n)!;
        expect(box.x).toBeLessThanOrEqual(row.x - 4);
        expect(box.x + box.width).toBeGreaterThanOrEqual(row.x + row.width + 4);
      }
      expect(cuts).toBeGreaterThan(0);
      cleanup();
    });

    spec("nav layout: a menu on the left opens when the focus goes straight to its end, no item before it", async () => {
      const refs: { end?: HostNode } = {};
      const [position, setPosition] = createSignal<"top" | "left">("top");
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <NavLayout position={position()} items={[]} active="home" end={<Button ref={(n: HostNode) => (refs.end = n)} label="Settings" width={200} height={60} style={RINGED} />}>
              <Button autofocus label="play" width={200} height={80} style={RINGED} />
            </NavLayout>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      setPosition("left");
      await a.layout();
      await a.wait(600);
      const host = a.host();
      const nav = () => {
        for (let n = host.parentNode!(refs.end!); n; n = host.parentNode!(n)) if (a.clips(n)) return host.bounds!(n)!.width;
      };
      expect(nav()).toBeLessThan(200);
      await steps(a, "left Settings");
      await a.wait(600);
      await a.layout();
      expect(a.focused()).toBe("Settings");
      expect(nav()).toBeGreaterThan(300);
      cleanup();
    });

    spec("arrows: a held key stops at the end of its part of the screen, and the next press goes on", async () => {
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List orientation="vertical" x={100} y={100} width={300} height={300} gap={20}>
              <Keys refs={refs} keys={[["one", 0, 0], ["two", 0, 100], ["three", 0, 200]]} />
            </List>
            <Keys keys={[["below", 1200, 800]]} />
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.one!);
      await a.key("ArrowDown");
      for (let i = 0; i < 5; i++) await a.repeat("ArrowDown");
      expect(a.focused()).toBe("three");
      await a.wait(600);
      await steps(a, "down below");
      cleanup();
    });

    spec("arrows: a held key stops at the end of a column on a page with no list too, and the next press goes on", async () => {
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Keys refs={refs} keys={[["one", 100, 100], ["two", 100, 200], ["below", 1200, 800]]} />
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.one!);
      await a.key("ArrowDown");
      for (let i = 0; i < 5; i++) await a.repeat("ArrowDown");
      expect(a.focused()).toBe("two");
      await a.wait(600);
      await steps(a, "down below");
      cleanup();
    });

    spec("arrows: text nobody can focus is read by steps on the way, the page rests at its very ends, and the way back shows it again", async () => {
      const refs = { page: undefined as HostNode | undefined, keys: {} as Record<string, HostNode> };
      const text = (height: number) => <Box width={1800} height={height} />;
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List ref={(n: HostNode) => (refs.page = n)} orientation="vertical" gap={0} width={1920} height={3900} scroll="edge">
              {text(300)}
              <Button ref={(n: HostNode) => (refs.keys.first = n)} label="first" width={300} height={100} />
              {text(2600)}
              <Button ref={(n: HostNode) => (refs.keys.last = n)} label="last" width={300} height={100} />
              {text(800)}
            </List>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.keys.first!);
      const offset = () => a.host().listState!(refs.page!)!.offset;
      const run = async (key: string) => {
        const seen = [offset()];
        for (let i = 0; i < 20; i++) {
          await a.key(key);
          await a.layout();
          if (offset() === seen[seen.length - 1]) break;
          seen.push(offset());
        }
        return seen;
      };
      const down = await run("ArrowDown");
      expect(a.focused()).toBe("last");
      // Never more than a view at once, and the last stop is the page's very end.
      for (let i = 1; i < down.length; i++) expect(down[i]! - down[i - 1]!).toBeLessThanOrEqual(1080);
      expect(down[down.length - 1]).toBeCloseTo(3900 - 1080, 0);
      const up = await run("ArrowUp");
      expect(a.focused()).toBe("first");
      expect(up[up.length - 1]).toBeCloseTo(0, 0);
      cleanup();
    });

    spec("arrows: landing on a page's first or last thing shows the little that stands before or after it at once", async () => {
      const refs = { page: undefined as HostNode | undefined, keys: {} as Record<string, HostNode> };
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List ref={(n: HostNode) => (refs.page = n)} orientation="vertical" gap={0} width={1920} height={2000} scroll="edge">
              <Box width={1800} height={200} />
              {["one", "two", "three", "four"].map((name) => (
                <Button ref={(n: HostNode) => (refs.keys[name] = n)} label={name} width={300} height={400} />
              ))}
              <Box width={1800} height={200} />
            </List>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.keys.one!);
      const offset = () => a.host().listState!(refs.page!)!.offset;
      for (const [key, name, at] of [
        ["ArrowDown", "four", 2000 - 1080],
        ["ArrowUp", "one", 0],
      ] as const) {
        for (let i = 0; i < 3; i++) {
          await a.key(key);
          await a.layout();
        }
        expect(a.focused()).toBe(name);
        expect(offset()).toBeCloseTo(at, 0);
      }
      cleanup();
    });

    spec("arrows: a step to a row that went meanwhile is no way back: Down from an opened row's action goes to the row below", async () => {
      const refs: Record<string, HostNode> = {};
      const [rows, setRows] = createSignal(["one", "two", "three"], { ownedWrite: true });
      const a = await mount(
        () => (
          <AppFrame>
            <List orientation="vertical" gap={12} width={880} height={300}>
              <For each={rows()}>{(name) => <SwipeRow ref={(n: HostNode) => (refs[name] = n)} width={880} height={80} label={name} actionLabel={`Delete ${name}`} actionWidth={180} onAction={() => setRows((all) => all.filter((one) => one !== name))} />}</For>
            </List>
          </AppFrame>
        ),
        DRAWN,
      );
      const press = async (key: string) => {
        await a.key(key);
        await a.wait(700);
        await a.layout();
      };
      await a.layout();
      await a.focus(refs.two!);
      // Up to the first row, which is then deleted: the focus is on the second again.
      for (const key of ["ArrowUp", "ArrowRight", "Enter"]) await press(key);
      expect(a.focused()).toBe("two");
      await press("ArrowRight");
      expect(a.focused()).toBe("Delete two");
      await press("ArrowDown");
      expect(a.focused()).toBe("three");
      cleanup();
    });

    spec("arrows: a page of text beside what has the focus is read by Up and Down, and one with something to focus is read as far as that, which then has it", async () => {
      for (const still of [true, false]) {
        const refs = { side: undefined as HostNode | undefined, keys: {} as Record<string, HostNode> };
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              <Keys refs={refs.keys} keys={[["menu", 40, 500]]} />
              <Box x={400} y={0} width={1500} height={1080} clip>
                <List ref={(n: HostNode) => (refs.side = n)} orientation="vertical" gap={0} width={1500} height={1080} scroll="edge">
                  <Box width={1500} height={1500} />
                  {still ? <Box width={300} height={100} /> : <Button label="inside" width={300} height={100} />}
                  <Box width={1500} height={1500} />
                </List>
              </Box>
            </Box>
          ),
          DRAWN,
        );
        await a.layout();
        await a.focus(refs.keys.menu!);
        await a.key("ArrowDown");
        await a.wait(700);
        await a.layout();
        expect(a.host().listState!(refs.side!)!.offset).toBeGreaterThan(300);
        for (let i = 0; i < 6 && a.focused() === "menu"; i++) {
          await a.key("ArrowDown");
          await a.wait(700);
          await a.layout();
        }
        expect(a.focused()).toBe(still ? "menu" : "inside");
        cleanup();
      }
    });

    spec("arrows: a row that is as wide as the page and moves by itself alone (scroll none) is never moved by them", async () => {
      const refs = { row: undefined as HostNode | undefined, keys: {} as Record<string, HostNode> };
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List ref={(n: HostNode) => (refs.row = n)} scroll="none" gap={0} width={1920} height={500}>
              <Keys refs={refs.keys} keys={[["menu", 0, 0, 324, 100], ["page", 324, 0, 1700, 100]]} />
            </List>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.keys.menu!);
      const x = a.host().bounds!(refs.keys.menu!).x;
      await steps(a, "right page");
      expect(a.host().bounds!(refs.keys.menu!).x).toBe(x);
      await steps(a, "left menu");
      cleanup();
    });

    spec("arrows: a scope that takes one itself (onKeyDown) has it before what lies outside, and one that traps keeps them all", async () => {
      const refs: Record<string, HostNode> = {};
      const own = vi.fn((e: { key: string }) => e.key === "ArrowRight");
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <Keys refs={refs} keys={[["out", 900, 100]]} />
            <FocusScope x={100} y={100} width={420} height={80} onKeyDown={own}>
              <Keys refs={refs} keys={[["one", 0, 0], ["two", 220, 0]]} />
            </FocusScope>
            <FocusScope trap x={100} y={400} width={420} height={80}>
              <Keys refs={refs} keys={[["held", 0, 0], ["too", 220, 0]]} />
            </FocusScope>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.focus(refs.one!);
      await steps(a, "right two", "right two");
      expect(own).toHaveBeenCalled();
      await a.focus(refs.held!);
      await steps(a, "up held", "right too", "right too", "left held");
      cleanup();
    });

    spec("arrows: what has the focus stays whole in view as the page changes around it, unless the pointer is in use", async () => {
      for (const pointer of [false, true]) {
        const [tall, setTall] = createSignal(false);
        const refs: Record<string, HostNode> = {};
        const a = await mount(
          () => (
            <Box width={1920} height={1080}>
              <List orientation="vertical" gap={0} width={1920} height={tall() ? 2600 : 2000} scroll="edge">
                <Box width={1800} height={tall() ? 900 : 300} />
                <Button ref={(n: HostNode) => (refs.row = n)} label="row" width={300} height={200} />
                <Box width={1800} height={1500} />
              </List>
            </Box>
          ),
          DRAWN,
        );
        await a.layout();
        await a.focus(refs.row!);
        await a.key("ArrowRight");
        if (pointer) await a.mouseMove(1000, 700);
        expect(whole(a, refs.row!)).toBe(true);
        setTall(true);
        await a.wait(50);
        await a.layout();
        await a.wait(50);
        expect({ pointer, whole: whole(a, refs.row!) }).toEqual({ pointer, whole: !pointer });
        cleanup();
      }
    });

    spec("arrows: an open dialog keeps the focus whatever takes it behind, and gives it to the nearest thing in it when its own goes or is disabled", async () => {
      const [off, setOff] = createSignal(false);
      const [gone, setGone] = createSignal(false);
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <AppFrame>
            <Keys refs={refs} keys={[["behind", 100, 900]]} />
            <Dialog defaultOpen width={800}>
              <List orientation="vertical" gap={20} width={700} height={400}>
                <Button label="one" width={300} height={80} />
                <Show when={!gone()}>
                  <Button ref={(n: HostNode) => (refs.two = n)} label="two" width={300} height={80} />
                </Show>
                <Button ref={(n: HostNode) => (refs.three = n)} label="three" disabled={off()} width={300} height={80} />
              </List>
            </Dialog>
          </AppFrame>
        ),
        DRAWN,
      );
      await a.wait(100);
      await a.layout();
      expect(a.focused()).toBe("one");
      await a.focus(refs.two!);
      await a.wait(50);
      // The page behind asks for the focus.
      await a.focus(refs.behind!);
      await a.wait(50);
      expect(a.focused()).toBe("two");
      await a.focus(refs.three!);
      setOff(true);
      await a.wait(1000);
      expect(a.focused()).toBe("two");
      setGone(true);
      await a.wait(1000);
      expect(a.focused()).toBe("one");
      cleanup();
    });

    spec("arrows: a dialog that closes brings the opener back into view when the page changed under it, and moves no list when it did not", async () => {
      for (const changed of [false, true]) {
        const [open, setOpen] = createSignal(false);
        const [more, setMore] = createSignal(0);
        const refs = { page: undefined as HostNode | undefined, keys: {} as Record<string, HostNode> };
        const a = await mount(
          () => (
            <AppFrame>
              <List ref={(n: HostNode) => (refs.page = n)} orientation="vertical" gap={0} width={1920} height={2600 + more()} scroll="edge">
                <Box width={1800} height={500 + more()} />
                <Button ref={(n: HostNode) => (refs.keys.opener = n)} label="opener" width={300} height={100} onPress={() => setOpen(true)} />
                <Box width={1800} height={2000} />
              </List>
              <Dialog open={open()} onOpenChange={setOpen} width={600}>
                <Button label="close" width={300} height={80} onPress={() => setOpen(false)} />
              </Dialog>
            </AppFrame>
          ),
          DRAWN,
        );
        await a.layout();
        await a.focus(refs.keys.opener!);
        await a.key("Enter");
        await a.layout();
        expect(a.focused()).toBe("close");
        const at = a.host().listState!(refs.page!)!.offset;
        if (changed) setMore(900);
        await a.layout();
        await a.key("Enter");
        await a.wait(100);
        await a.layout();
        expect(a.focused()).toBe("opener");
        expect(whole(a, refs.keys.opener!)).toBe(true);
        if (!changed) expect(a.host().listState!(refs.page!)!.offset).toBe(at);
        cleanup();
      }
    });

    spec("arrows: a styled Dialog of a set height keeps its controls' focus order, and each shows whole as it takes the focus", async () => {
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <StyledDialog defaultOpen animated={false} title="Projects" width={800} bodyHeight={300} footer={<Button label="done" width={200} height={80} />}>
              <List orientation="vertical" gap={0} width={700} height={800}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <Button ref={(n: HostNode) => (refs[`row ${i}`] = n)} label={`row ${i}`} width={700} height={100} />
                ))}
              </List>
            </StyledDialog>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      await a.layout();
      await a.focus(refs["row 0"]!);
      const top = a.host().bounds!(refs["row 0"]!).y;
      for (let i = 1; i < 8; i++) {
        await steps(a, `down row ${i}`);
        await a.wait(300);
        const y = a.host().bounds!(refs[`row ${i}`]!).y;
        expect(y).toBeGreaterThanOrEqual(top - 10);
        expect(y + 100).toBeLessThanOrEqual(top + 310);
      }
      await steps(a, "down done", "up row 7");
      cleanup();
    });

    spec("arrows: what had the focus is disabled: the nearest thing still there has it, and the first key of a page that gave it to nothing lands on its first", async () => {
      const [off, setOff] = createSignal(false);
      const refs: Record<string, HostNode> = {};
      const a = await mount(
        () => (
          <AppFrame>
            <List x={100} y={100} gap={20} width={900} height={80}>
              <Button label="one" width={200} height={80} />
              <Button label="two" width={200} height={80} />
              <Button ref={(n: HostNode) => (refs.three = n)} label="three" disabled={off()} width={200} height={80} />
            </List>
          </AppFrame>
        ),
        DRAWN,
      );
      await a.layout();
      await a.key("ArrowDown");
      expect(a.focused()).toBe("one");
      await a.focus(refs.three!);
      setOff(true);
      await a.wait(1000);
      expect(a.focused()).toBe("two");
      cleanup();
    });

    spec("arrows: a long grid is walked row by row, every row on the way, and back", async () => {
      const refs = { grid: undefined as HostNode | undefined };
      const items = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, title: `Card ${i}` }));
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <List ref={(n: HostNode) => (refs.grid = n)} orientation="vertical" gap={0} width={1920} scroll="edge">
              <Button label="top" width={300} height={80} autofocus style={RINGED} />
              <CardGrid items={items} columns={5} cardWidth={200} gap={20} />
            </List>
          </Box>
        ),
        DRAWN,
      );
      await a.layout();
      for (let row = 0; row < 12; row++) {
        await a.key("ArrowDown");
        await a.layout();
        expect(a.focused()).toBe(`Card ${row * 5}`);
      }
      for (let row = 10; row >= 0; row--) {
        await a.key("ArrowUp");
        await a.layout();
        expect(a.focused()).toBe(`Card ${row * 5}`);
      }
      await steps(a, "up top");
      cleanup();
    });
  });
}
