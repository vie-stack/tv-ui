// Slides for a HeroBanner: dots, a row of thumbnails, swipes and turning on by itself. Opt-in: an app
// that shows one featured title ships none of it.
import { For, Show, createEffect, createSignal, onCleanup, untrack, type Element } from "solid-js";
import { dragAxis, imageRing, isDrag, isNarrow, noImageRing, pictureHover, roundRadius, stateLabel, TOUCH_SLOP, VERTICAL_BIAS, withAlpha } from "@tv-ui/core";
import { Box, Focusable, List, useActiveNode, useFocus, useHost, useTheme, type HostNode, type HostPointerEvent } from "@tv-ui/component";
import { Artwork } from "../../card";
import { tileStyle } from "../../shared/style";
import { PressShade } from "../../shared/press-shade";
import { HeroPicture } from "../picture";
import { heroDotSize, heroThumbSize, heroThumbsWidth } from "../../shared/layout";
import type { HeroSlidesContext, HeroSlidesFeature, HeroSlidesParts } from "../HeroBanner";

export type { HeroSlidesContext, HeroSlidesFeature, HeroSlidesParts } from "../HeroBanner";

export interface HeroSlidesOptions {
  /** A finger's swipe (or a mouse's drag) sideways over the banner turns to the next or the previous slide. Default `true`. */
  swipe?: boolean;
  /**
   * One dot per slide, the current one a long pill in the accent. Default `true`. With thumbnails on a
   * TV, a desktop or a tablet, at the banner's left inset on the thumbnails' line; on a phone held upright
   * (and without thumbnails), on a line of their own under the actions and the thumbnails.
   */
  dots?: boolean;
  /** What a thumbnail announces. Default "Slide 2 of 5". The current one adds ", selected". */
  label?: (index: number, count: number) => string;
  /**
   * How long the backdrop takes to crossfade to the next slide's picture, in milliseconds, on the
   * theme's `motion.easing`, once that picture is in. `0` switches at once. Default twice the theme's
   * `motion.duration` (400 ms). Under reduced motion it always switches at once. Read once.
   */
  crossfade?: number;
}

// The mouse moves this far (stage pixels) before a press is a swipe (a finger: `TOUCH_SLOP` CSS pixels,
// where a swipe that goes up or down is the page's too), and either this far in all to turn.
const SLOP = 12;
const TURN = 64;

/**
 * Slides for a {@link HeroBanner}: give it as `slides={heroSlides()}` with the banner's `thumbnails`
 * (or `count`), `index` / `onIndexChange` and the app's props for the slide shown. Adds the dots, a
 * row of thumbnails (Down from the actions; OK or a click turns to a slide; the current one ringed in
 * the accent, the focused one in the focus ring alone), swipes, a backdrop that keeps the last picture until the next one is in, and, with the
 * banner's `interval`, turning on by itself while the focus is not in the banner (it needs the
 * adapter's `parentNode` and `activeNode`, from its `focusScope` extension, to tell; `@tv-ui/app`
 * turns it on). Options are read once.
 */
export function heroSlides(options: HeroSlidesOptions = {}): HeroSlidesFeature {
  return (c) => slidesOf(c, options);
}

/**
 * How soon, in ms after the banner is made, the first picture shows at once instead of fading in: a picture
 * already decoded (a screen made again on Back) lands as it was.
 */
export const HERO_VEIL_GRACE = 100;

function slidesOf(c: HeroSlidesContext, options: HeroSlidesOptions): HeroSlidesParts {
  const theme = useTheme();
  const host = useHost();
  const active = useActiveNode();
  const focus = useFocus();
  const props = c.props;
  const [own, setOwn] = createSignal(untrack(() => props.defaultIndex ?? 0));
  const count = () => props.count ?? props.thumbnails?.length ?? 0;
  const index = () => Math.max(0, Math.min(count() - 1, props.index ?? own()));
  const select = (i: number) => {
    if (i === index() || i < 0 || i >= count()) return;
    setOwn(i);
    props.onIndexChange?.(i);
  };
  const step = (by: 1 | -1) => count() > 1 && select((index() + by + count()) % count());

  let root: HostNode | undefined;
  let last: HostNode | undefined;
  // Inside the banner, the header (the menu bar over it) left out: its focus does not stop the slides.
  const within = (node: HostNode | null) => {
    const header = c.header();
    for (let n = node; n; n = host.parentNode?.(n) ?? null) {
      if (n === root) return true;
      if (n === header) return false;
    }
    return false;
  };
  const [pressed, setPressed] = createSignal(false, { ownedWrite: true });
  const focused = () => within(active());
  // The focus last held inside, given back when a press on the swipe surface takes it.
  createEffect(active, (node) => {
    if (node && node !== root && within(node)) last = node;
  });
  // Turns on by itself, from the last turn, while nobody is in the banner.
  createEffect(
    () => (props.interval && count() > 1 && !focused() && !pressed() ? [props.interval, index()] : null),
    (run) => {
      if (!run) return;
      const timer = setTimeout(() => step(1), run[0]);
      return () => clearTimeout(timer);
    },
  );

  const thumb = heroThumbSize(theme);
  // A phone held upright (`isNarrow` of the banner's width), as the `portrait` feature reads it.
  const narrow = () => isNarrow(theme, c.width());
  const label = (i: number) => stateLabel(options.label?.(i, count()) ?? `Slide ${i + 1} of ${count()}`, i === index(), "selected");
  // One look at a time: the focus ring on the focused thumbnail, else the hover look under the pointer
  // (the thumbnail fades a step; with an outline hover theme, a thin ring), else the accent ring on the
  // current slide's. Each ring is the picture's own, tight to it, in one style sheet, so two never show together.
  const sheet = (current: boolean) => ({ ...tileStyle(theme, { border: current ? imageRing(theme, c.accent()) : noImageRing(theme) }), $hover: pictureHover(theme), $active: {} });
  const thumbnails = () => (
    <List align="center" gap={theme.spacing.sm} width={narrow() ? c.rowWidth() : Math.min(c.rowWidth(), heroThumbsWidth(theme, props.thumbnails?.length ?? 0))} height={thumb.height} selected={index()}>
      <For each={props.thumbnails}>
        {(src, i) => (
          <Focusable width={thumb.width} height={thumb.height} radius={theme.radius.sm} style={sheet(i() === index())} label={label(i())} onPress={() => select(i())} {...({ forwardStates: true } as object)}>
            <Artwork src={src} width={thumb.width} height={thumb.height} radius={theme.radius.sm} />
            <PressShade width={thumb.width} height={thumb.height} radius={theme.radius.sm} />
          </Focusable>
        )}
      </For>
    </List>
  );
  const dot = heroDotSize(theme);
  const dots = () => (
    <Box direction="row" align="center" gap={dot} height={dot}>
      <For each={Array.from({ length: count() }, (_, i) => i)}>
        {(i) => <Box width={i === index() ? 3 * dot : dot} height={dot} radius={roundRadius(theme, dot / 2)} color={i === index() ? c.accent() : withAlpha(theme.colors.foreground, 0.4)} />}
      </For>
    </Box>
  );
  // Under the actions (Down goes to the thumbnails). On a TV, a desktop or a tablet: one line as wide
  // as the actions' row, the dots at its left inset and the thumbnails at its right end, resting on the
  // banner's bottom inset. On a phone held upright the row is too narrow for both: the thumbnails from
  // the left inset, and the dots on a line of their own under them.
  const actions = (row: Element): Element => (
    <Show
      when={props.thumbnails?.length}
      fallback={
        <>
          {row}
          <Show when={options.dots ?? true}>{dots()}</Show>
        </>
      }
    >
      <Show
        when={narrow()}
        fallback={
          <List orientation="vertical" gap={theme.spacing.md}>
            {row}
            <Box direction="row" align="center" justify={(options.dots ?? true) ? "space-between" : "end"} width={c.rowWidth()} height={thumb.height}>
              <Show when={options.dots ?? true}>{dots()}</Show>
              {thumbnails()}
            </Box>
          </List>
        }
      >
        <List orientation="vertical" gap={theme.spacing.md}>
          {row}
          {thumbnails()}
        </List>
        <Show when={options.dots ?? true}>{dots()}</Show>
      </Show>
    </Show>
  );

  // The backdrop: at most two pictures, the one shown and the next under it. The next one loads under
  // the one shown, which hides it (a renderer asks for no picture of a box at alpha 0, so it is never
  // hidden that way); once it is in, the one shown fades out over it (a crossfade with no frame of the
  // fill between them) and then goes. A slide picked while a fade runs waits for it to end; one picked
  // while the next is still loading takes its place.
  // Reduced motion as `useReducedMotion` reads it (the theme's or the platform's), without its module.
  const reduced = () => !!theme.motion.reduced || !!host.reducedMotion?.();
  const crossfade = untrack(() => options.crossfade);
  const fadeTime = () => (reduced() ? 0 : (crossfade ?? 2 * theme.motion.duration));
  interface Picture {
    id: number;
    src: string;
    /** `"wait"` until its picture is in, `"in"` while it shows, `"out"` while it fades out over the next one. */
    state: "wait" | "in" | "out";
  }
  // In drawing order: the next one (waiting) first, under the one shown.
  const [pictures, setPictures] = createSignal<Picture[]>([], { ownedWrite: true });
  let made = 0;
  let failed: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The first picture fades in once it is in, under a veil of the backdrop's fill that fades out over it (a box
  // at alpha 0 asks for no picture, so the picture itself is never the one faded): one fade, then the veil goes.
  // A picture in within HERO_VEIL_GRACE (already decoded: the screen made again on Back) shows at once.
  const [veil, setVeil] = createSignal<"on" | "out" | "gone">("on", { ownedWrite: true });
  let late = false;
  let veilTimer: ReturnType<typeof setTimeout> | undefined = setTimeout(() => (late = true), HERO_VEIL_GRACE);
  onCleanup(() => {
    clearTimeout(timer);
    clearTimeout(veilTimer);
  });
  const unveil = () => {
    if (veil() !== "on") return;
    clearTimeout(veilTimer);
    if (!late || fadeTime() <= 0) return setVeil("gone");
    setVeil("out");
    veilTimer = setTimeout(() => setVeil("gone"), fadeTime());
  };
  const advance = () => {
    const src = untrack(c.image);
    const list = pictures();
    const top = list[list.length - 1];
    if (!src || src === failed || top?.state === "out") return;
    if (!top) {
      setPictures([{ id: ++made, src, state: "wait" }]);
      return;
    }
    if (top.state === "wait") {
      // The first picture, still loading: the new one takes its place.
      if (top.src !== src) setPictures([{ id: ++made, src, state: "wait" }]);
      return;
    }
    if (src === top.src) {
      if (list.length > 1) setPictures([top]);
      return;
    }
    if (list.length > 1 && list[0]!.src === src) return;
    setPictures([{ id: ++made, src, state: "wait" }, top]);
  };
  createEffect(
    c.image,
    () => advance(),
  );
  const shown = (picture: Picture, src: string | undefined) => {
    const list = pictures();
    if (picture.state !== "wait" || !list.some((p) => p.id === picture.id)) return;
    if (!src) {
      // It failed: the one shown stays.
      failed = picture.src;
      setPictures(list.filter((p) => p.id !== picture.id));
      return;
    }
    failed = undefined;
    unveil();
    c.props.onImageShown?.(src);
    const top = list[list.length - 1]!;
    const now = { ...picture, state: "in" as const };
    if (top.id === picture.id || fadeTime() <= 0) {
      setPictures([now]);
      advance();
      return;
    }
    setPictures([now, { ...top, state: "out" }]);
    clearTimeout(timer);
    timer = setTimeout(() => {
      setPictures((list) => (list[0]?.id === picture.id ? [list[0]!] : list));
      advance();
    }, fadeTime());
  };
  const backdrop = (
    <Box width={c.width()} height={c.backdropHeight()} color={theme.colors.surface}>
      <For each={pictures()} keyed={(p) => p.id}>
        {(picture) => (
          <HeroPicture
            src={picture().src}
            width={c.width()}
            height={c.backdropHeight()}
            position={c.position()}
            shape={c.shape()}
            alpha={picture().state === "out" ? 0 : 1}
            transition={fadeTime() > 0 ? { duration: fadeTime(), easing: theme.motion.easing } : undefined}
            onSize={(w, h) => picture().state !== "out" && c.onBackdropSize(w, h)}
            onShown={(src) => shown(picture(), src)}
          />
        )}
      </For>
      <Show when={veil() !== "gone"}>
        <Box width={c.width()} height={c.backdropHeight()} color={theme.colors.surface} alpha={veil() === "on" ? 1 : 0} transition={{ alpha: { duration: fadeTime(), easing: theme.motion.easing } }} />
      </Show>
    </Box>
  );

  let press: { x: number; y: number; moved: boolean } | null = null;
  const wrap = (content: Element): Element => (
    <Focusable
      ref={(n: HostNode) => (root = n)}
      width={c.width()}
      height={c.height()}
      // A press on the surface takes the focus on some adapters: it goes back where it was.
      onFocusChange={(on) => {
        if (on) queueFocus();
      }}
      onHover={c.hover}
      onPointerDown={(e: HostPointerEvent) => {
        if (options.swipe === false) return false;
        press = { x: e.x, y: e.y, moved: false };
        setPressed(true);
        return true;
      }}
      onPointerMove={(e: HostPointerEvent) => {
        if (!press) return false;
        const dx = e.x - press.x;
        const dy = e.y - press.y;
        const touch = e.pointerType !== undefined && e.pointerType !== "mouse";
        if (!press.moved && !(touch ? isDrag(dx, dy, TOUCH_SLOP * (e.scale ?? 1)) : Math.abs(dx) >= SLOP || Math.abs(dy) >= SLOP)) return false;
        // Mostly up or down: the page scrolling, not a swipe. Nothing moves with a swipe until it turns the
        // slide, so one that began sideways and goes on up or down is still the page's, short of a turn.
        if ((!press.moved || Math.abs(dx) < TURN) && dragAxis(dx, dy, touch ? VERTICAL_BIAS : 1) === "vertical") {
          press = null;
          setPressed(false);
          return false;
        }
        press.moved = true;
        return true;
      }}
      onPointerUp={(e) => {
        const p = press;
        press = null;
        setPressed(false);
        if (!p || !p.moved || e.canceled) return;
        const dx = e.x - p.x;
        if (Math.abs(dx) >= TURN) step(dx < 0 ? 1 : -1);
      }}
    >
      {content}
    </Focusable>
  );
  // Without scrolling: a finger that comes down on a banner scrolled part-way must not move the page under it.
  const queueFocus = () => {
    const to = last && within(last) ? last : undefined;
    if (to) focus(to, { instant: true, scroll: false });
    else if (root) {
      const inside = host.childNodes?.(root)?.[0];
      if (inside) focus(inside, { instant: true, scroll: false });
    }
  };

  return { backdrop, actions, wrap };
}
