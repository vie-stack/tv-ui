// A trailer in a HeroBanner's backdrop, and the round mute button that goes with it. Opt-in:
// `video={heroVideo({ shown })}` from `@tv-ui/block/hero/video`; an app with no trailer in its banner
// ships none of it.
import { Show, createEffect, createSignal, omit, untrack, type Element } from "solid-js";
import { volume2, volumeX } from "@tv-ui/core/icons";
import { Box, useActiveNode, useHost, useTheme, type HostLayout, type HostNode, type HostPointerEvent, type Motion, type OmitProps } from "@tv-ui/component";
import { HeroButton, type HeroButtonProps } from "../button";
import type { HeroVideoContext, HeroVideoFeature, HeroVideoParts, HeroVideoText } from "../HeroBanner";

export type { HeroVideoContext, HeroVideoFeature, HeroVideoParts, HeroVideoText } from "../HeroBanner";

/** The title's size while a compact banner's text is folded: {@link HeroVideoCompact.scale}'s default. */
export const HERO_COMPACT_SCALE = 0.6;
/** How long a compact banner waits to fold again once the focus or the pointer left: {@link HeroVideoCompact.delay}'s default, in ms. */
export const HERO_COMPACT_DELAY = 1500;
/** The share of the text's scrims kept while a compact banner's text is folded: {@link HeroVideoCompact.scrim}'s default. */
export const HERO_COMPACT_SCRIM = 0.35;

/** How a compact banner folds its text while its video plays: {@link HeroVideoOptions.compact}. */
export interface HeroVideoCompact {
  /** The title's (or logo's) size while folded, from its bottom left corner. Default {@link HERO_COMPACT_SCALE}. */
  scale?: number;
  /** How long it waits to fold again once the focus left the actions or the pointer left, in ms. Default {@link HERO_COMPACT_DELAY}. */
  delay?: number;
  /** The share of the text's scrims kept while folded, so the video is not dimmed. Default {@link HERO_COMPACT_SCRIM}. */
  scrim?: number;
}

/** What {@link HeroVideoOptions.control} hands the app. */
export interface HeroVideoControl {
  /**
   * Where the backdrop shows on the stage now, in stage pixels (with the adapter's `bounds`, which its
   * `overlay` extension adds; `undefined` without it): the box an app puts a video in when the video
   * plays under a see-through stage (a web page's `<iframe>` behind the canvas).
   */
  place(): HostLayout | undefined;
  /**
   * How far the lists around the banner (the page) have scrolled it, summed, at their targets: 0 while
   * it rests where it was laid out. With the adapter's `parentNode` and `listState` (its `focusScope` and
   * `reveal` extensions); 0 without them. Read it again from the adapter's `onScroll`: an app stops a
   * video under a see-through stage once it is not 0, since that video does not move with the page.
   */
  offset(): number;
  /**
   * Tells a compact banner the pointer is over one of the app's own controls in it (`true`) or left
   * it (`false`): give it from the actions' `onHover`, so the mouse over a button unfolds the text as
   * the mouse over the text does. Nothing without `compact`.
   */
  hover(over: boolean): void;
  /** Whether a compact banner's text is folded now. */
  folded(): boolean;
}

export interface HeroVideoOptions {
  /**
   * Whether the video shows. While it is true the backdrop fades out over `fade`, and what lies under it
   * shows: `layer`, or, under a see-through stage, the page behind the canvas. When it turns false the
   * backdrop fades back in.
   */
  shown: () => boolean;
  /**
   * Drawn in the backdrop's place, under the scrims, while the video shows: a `LiveTexture` of a
   * `<video>` the app plays. Leave it out when the video plays under a see-through stage.
   */
  layer?: () => Element;
  /** How long the backdrop takes to fade, in milliseconds. Default twice the theme's `motion.duration`. Under reduced motion it changes at once. Read once. */
  fade?: number;
  /** Hands the app a {@link HeroVideoControl} once the banner is made. */
  control?: (control: HeroVideoControl) => void;
  /**
   * Folds the banner's text while the video shows, so the video is seen: the lines above the title
   * (the rank) and under it (the facts, the chips, the description) fade and fold away, the title or
   * its logo shrinks to `scale` from its bottom left corner, and the text's scrims lighten; the
   * actions and the aside stay. The focus moving onto the actions (Left or Right between them, Up or
   * Down onto them), or the pointer over the text (the swipe surface of `slides`) or over a control
   * the app reports through `control.hover`, unfolds it; `delay` after the focus or the pointer left
   * it folds again. The focus resting on the actions when the video starts does not hold it open.
   * Under reduced motion it changes at once. `true` for the defaults. Read once.
   */
  compact?: boolean | HeroVideoCompact;
}

/**
 * A trailer in a {@link HeroBanner}'s backdrop: give it as `video={heroVideo({ shown })}`. The banner
 * draws its picture (or its slides' pictures) as before; while `shown()` is true the picture fades out
 * and the video shows in its place, under the scrims, the text and the buttons. The video itself is the
 * app's: a `LiveTexture` given as `layer`, or a player the app puts behind a see-through stage at
 * `control`'s `place()`. Starting it after a delay, muting it, and stopping it when the slide turns, the
 * page scrolls or the app goes to the background are the app's too. Options are read once.
 */
export function heroVideo(options: HeroVideoOptions): HeroVideoFeature {
  return (c) => videoOf(c, options);
}

function videoOf(c: HeroVideoContext, options: HeroVideoOptions): HeroVideoParts {
  const theme = useTheme();
  const host = useHost();
  // Reduced motion as `useReducedMotion` reads it (the theme's or the platform's), without its module.
  const reduced = () => !!theme.motion.reduced || !!host.reducedMotion?.();
  const fade = () => (reduced() ? 0 : (options.fade ?? 2 * theme.motion.duration));
  let box: HostNode | undefined;
  const offset = () => {
    let sum = 0;
    for (let n = box && host.parentNode?.(box); n && host.listState; n = host.parentNode!(n)) sum += Math.abs(host.listState(n)?.offset ?? 0);
    return sum;
  };
  const compact = untrack(() => options.compact);
  const look: HeroVideoCompact = typeof compact === "object" ? compact : {};
  const folding = compactOf(!!compact, options.shown, look.delay ?? HERO_COMPACT_DELAY);
  options.control?.({
    place: () => (box && host.bounds ? host.bounds(box) : undefined),
    offset,
    hover: (over) => folding?.hover("control", over),
    folded: () => !!folding?.folded(),
  });
  const wrap = (backdrop: Element): Element => (
    <>
      <Show when={options.layer && options.shown()}>
        <Box width={c.width()} height={c.backdropHeight()} clip>
          {options.layer!()}
        </Box>
      </Show>
      <Box
        ref={(n: HostNode) => (box = n)}
        width={c.width()}
        height={c.backdropHeight()}
        alpha={options.shown() ? 0 : 1}
        transition={fade() > 0 ? { alpha: { duration: fade(), easing: theme.motion.easing } } : undefined}
      >
        {backdrop}
      </Box>
    </>
  );
  if (!folding) return { wrap };
  const folded = folding.folded;
  const scale = look.scale ?? HERO_COMPACT_SCALE;
  const keep = look.scrim ?? HERO_COMPACT_SCRIM;
  const motion = () => (fade() > 0 ? { duration: fade(), easing: theme.motion.easing } : undefined);
  const text = (t: HeroVideoText): Element => (
    <Box width={t.width} direction="column">
      <Show when={t.top}>
        <Fold folded={folded()} width={t.width} motion={motion()} padding={[0, 0, theme.spacing.sm, 0]}>
          {t.top}
        </Fold>
      </Show>
      <Shrink scale={folded() ? scale : 1} width={t.width} motion={motion()}>
        {t.title}
      </Shrink>
      <Show when={t.bottom}>
        <Fold folded={folded()} width={t.width} motion={motion()} padding={[theme.spacing.sm, 0, 0, 0]}>
          {t.bottom}
        </Fold>
      </Show>
    </Box>
  );
  const scrim = () => {
    const m = motion();
    return { share: folded() ? keep : 1, transition: m && { alpha: m } };
  };
  return { wrap, text, scrim, actions: folding.actions, hover: (e: HostPointerEvent | null) => folding.hover("text", !!e) };
}

/** When a compact banner folds: the video shown, and neither the focus come onto the actions nor the pointer over it. */
function compactOf(on: boolean, shown: () => boolean, delay: number) {
  if (!on) return undefined;
  const host = useHost();
  const active = useActiveNode();
  let actions: HostNode | undefined;
  const within = (node: HostNode | null) => {
    for (let n = node; n; n = host.parentNode?.(n) ?? null) if (n === actions) return true;
    return false;
  };
  const [focusOpen, setFocusOpen] = createSignal(false, { ownedWrite: true });
  const [hovers, setHovers] = createSignal<{ text: boolean; control: boolean }>({ text: false, control: false }, { ownedWrite: true });
  const [folded, setFolded] = createSignal(false, { ownedWrite: true });
  // The focus moving (never the focus resting where it was when the video started).
  let last: HostNode | null = null;
  createEffect(active, (node) => {
    if (node === last) return;
    last = node;
    setFocusOpen(untrack(shown) && within(node));
  });
  createEffect(shown, () => {
    setFocusOpen(false);
  });
  const open = () => focusOpen() || hovers().text || hovers().control;
  createEffect(
    () => [shown(), open()] as const,
    ([on, held], before) => {
      if (!on || held) {
        setFolded(false);
        return;
      }
      // Folds as the video starts, and `delay` after the focus or the pointer left it.
      if (!before?.[1]) {
        setFolded(true);
        return;
      }
      const timer = setTimeout(() => setFolded(true), delay);
      return () => clearTimeout(timer);
    },
  );
  return {
    folded,
    actions: (n: HostNode) => (actions = n),
    hover: (which: "text" | "control", over: boolean) => {
      if (hovers()[which] !== over) setHovers({ ...hovers(), [which]: over });
    },
  };
}

/** A part of the text that fades and folds to no height (its height followed as it lays out). */
function Fold(props: { folded: boolean; width: number; motion?: Motion; padding: [number, number, number, number]; children: Element }) {
  const theme = useTheme();
  const [height, setHeight] = createSignal<number | undefined>(undefined, { ownedWrite: true });
  // Eased only while it folds or unfolds: a slide's other text takes its height at once.
  const [moving, setMoving] = createSignal(false, { ownedWrite: true });
  createEffect(
    () => props.folded,
    (_, before) => {
      if (before === undefined) return;
      setMoving(true);
      const timer = setTimeout(() => setMoving(false), (props.motion?.duration ?? 0) + 50);
      return () => clearTimeout(timer);
    },
  );
  const transition = () => {
    const m = props.motion;
    return m ? { alpha: m, ...(moving() ? { height: m } : {}) } : undefined;
  };
  return (
    <Box width={props.width} height={props.folded ? 0 : height()} alpha={props.folded ? 0 : 1} clip transition={transition()}>
      <Box width={props.width} direction="column" gap={0} padding={props.padding} onLayout={(l: HostLayout) => setHeight(l.height)}>
        <Box width={props.width} direction="column" gap={theme.spacing.sm}>
          {props.children}
        </Box>
      </Box>
    </Box>
  );
}

/** The title, scaled from its bottom left corner: its box takes the scaled height, so what is under it moves up with it. */
function Shrink(props: { scale: number; width: number; motion?: Motion; children: Element }) {
  const [height, setHeight] = createSignal<number | undefined>(undefined, { ownedWrite: true });
  const s = () => props.scale;
  const h = () => height() ?? 0;
  const transition = () => {
    const m = props.motion;
    return m ? { x: m, y: m, scale: m, height: m } : undefined;
  };
  return (
    <Box width={props.width} height={height() === undefined ? undefined : h() * s()} transition={transition()}>
      {/* Scaled about its center: moved by half of what it loses each way, so its top left corner stays. */}
      <Box width={props.width} height={height()} x={(-props.width * (1 - s())) / 2} y={(-h() * (1 - s())) / 2} scale={s()} transition={transition()}>
        <Box width={props.width} direction="column" onLayout={(l: HostLayout) => setHeight(l.height)}>
          {props.children}
        </Box>
      </Box>
    </Box>
  );
}

export interface HeroMuteButtonProps extends OmitProps<HeroButtonProps, "children" | "icon" | "iconFill" | "label"> {
  /** Whether the video is muted: the icon shows the sound off, and OK turns it on. */
  muted: boolean;
  /** What a screen reader says: "Sound on" while muted, "Sound off" while not. */
  label: string;
}

/**
 * The banner's mute button: a round `HeroButton` (a `secondary` one by default) with the sound's icon,
 * crossed out while `muted`. Put it in the banner's `aside` (a `HeroAside`'s controls), shown while the
 * video plays; OK calls `onPress`, which mutes or unmutes the app's player.
 */
export function HeroMuteButton(props: HeroMuteButtonProps) {
  const rest = omit(props, "muted");
  return <HeroButton variant="secondary" {...rest} icon={props.muted ? volumeX : volume2} />;
}
