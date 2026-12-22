// A trailer in a HeroBanner's backdrop, and the round mute button that goes with it. Opt-in:
// `video={heroVideo({ shown })}` from `@tv-ui/block/hero/video`; an app with no trailer in its banner
// ships none of it.
import { Show, createEffect, createSignal, omit, untrack, type Element } from "solid-js";
import { volume2, volumeX } from "@tv-ui/core/icons";
import { sideInset } from "@tv-ui/core";
import { Box, Text, useActiveNode, useHost, useTheme, useViewport, type HostLayout, type HostNode, type HostPointerEvent, type Motion, type OmitProps } from "@tv-ui/component";
import { textOf } from "../../shared/style";
import { heroContentWidth } from "../../shared/layout";
import { HeroButton, type HeroButtonProps } from "../button";
import type { HeroBannerProps, HeroVideoContext, HeroVideoFeature, HeroVideoParts } from "../HeroBanner";

export type { HeroVideoContext, HeroVideoFeature, HeroVideoParts } from "../HeroBanner";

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
   * (the eyebrow, the rank) and under it (the facts, the chips, the description) fade and fold away,
   * the title or its logo shrinks to `scale` from its bottom left corner, and the text's scrims
   * lighten; the actions and the aside stay. The banner's text then goes through the feature's
   * {@link HeroVideo.text}. The focus moving onto the actions (Left or Right between them, Up or Down
   * onto them), or the pointer over the text (the swipe surface of `slides`) or over a control the app
   * reports through `control.hover`, unfolds it; `delay` after the focus or the pointer left it folds
   * again. The focus resting on the actions when the video starts does not hold it open. Under reduced
   * motion it changes at once. `true` for the defaults. Read once.
   */
  compact?: boolean | HeroVideoCompact;
}

/** A value, or a function that reads it where it draws (a slide's facts). */
export type HeroVideoValue<T> = T | (() => T);

/** The banner's text, given to {@link HeroVideo.text}: the banner's props of the same names. */
export interface HeroVideoText {
  title: HeroVideoValue<string>;
  eyebrow?: HeroVideoValue<string | undefined>;
  rank?: Element;
  logo?: Element;
  meta?: HeroVideoValue<readonly string[] | undefined>;
  chips?: Element;
  description?: HeroVideoValue<string | undefined>;
  descriptionLines?: number;
}

/** The banner props {@link HeroVideo.text} gives: spread them on the `HeroBanner`. */
export type HeroVideoTextProps = Pick<HeroBannerProps, "title" | "eyebrow" | "rank" | "logo" | "meta" | "chips" | "description" | "descriptionLines">;

/** A {@link HeroVideoFeature} with what goes with it: give it as the banner's `video`. */
export interface HeroVideo extends HeroVideoFeature {
  /**
   * The banner's text as banner props, to spread on it (`<HeroBanner {...text} video={video} />`, `text`
   * made once in the component): with `compact`, the rank and the eyebrow in the banner's `rank`, the
   * title or its logo in its `logo`, the facts, the chips and the description in its `chips`, each in a
   * box that folds while the video plays; without it, the same props as given. Values given as
   * functions are read where they draw. Call it once per banner.
   */
  text(text: HeroVideoText): HeroVideoTextProps;
}

const read = <T,>(v: HeroVideoValue<T>): T => (typeof v === "function" ? (v as () => T)() : v);

/**
 * A trailer in a {@link HeroBanner}'s backdrop: give it as `video={heroVideo({ shown })}`. The banner
 * draws its picture (or its slides' pictures) as before; while `shown()` is true the picture fades out
 * and the video shows in its place, under the scrims, the text and the buttons. The video itself is the
 * app's: a `LiveTexture` given as `layer`, or a player the app puts behind a see-through stage at
 * `control`'s `place()`. Starting it after a delay, muting it, and stopping it when the slide turns, the
 * page scrolls or the app goes to the background are the app's too. Options are read once.
 */
export function heroVideo(options: HeroVideoOptions): HeroVideo {
  const compact = options.compact;
  const look: HeroVideoCompact = typeof compact === "object" ? compact : {};
  // Made by the banner, as it reads the feature, before it reads its text.
  let folding: Folding | undefined;
  const feature = ((c: HeroVideoContext) => {
    if (compact) {
      folding = compactOf(c, options, look.delay ?? HERO_COMPACT_DELAY);
      c.hover = folding.textHover;
    }
    return videoOf(c, options, look, folding);
  }) as HeroVideo;
  feature.text = (t) => {
    if (!compact)
      return {
        get title() {
          return read(t.title);
        },
        get eyebrow() {
          return t.eyebrow && read(t.eyebrow);
        },
        rank: t.rank,
        logo: t.logo,
        get meta() {
          return t.meta && read(t.meta);
        },
        chips: t.chips,
        get description() {
          return t.description && read(t.description);
        },
        descriptionLines: t.descriptionLines,
      };
    const lower = !!(t.meta || t.chips || t.description);
    let rank: Element, logo: Element, chips: Element;
    return {
      get title() {
        return read(t.title);
      },
      // Made once, when the banner reads them (after it read the feature).
      get rank() {
        return t.eyebrow || t.rank ? (rank ??= <FoldedRank folding={folding} text={t} />) : undefined;
      },
      get logo() {
        return (logo ??= <FoldedTitle folding={folding} text={t} scale={look.scale ?? HERO_COMPACT_SCALE} lower={lower} />);
      },
      get chips() {
        return lower ? (chips ??= <FoldedFacts folding={folding} text={t} />) : undefined;
      },
    };
  };
  return feature;
}

function videoOf(c: HeroVideoContext, options: HeroVideoOptions, look: HeroVideoCompact, folding: Folding | undefined): HeroVideoParts {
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
  options.control?.({
    place: () => (box && host.bounds ? host.bounds(box) : undefined),
    offset,
    hover: (over) => folding?.hover("control", over),
    folded: () => !!folding?.folded(),
  });
  return {
    wrap: ([backdrop, scrims]) => (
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
        {folding ? (
          // Lighter while folded, so the video is not dimmed.
          <Box alpha={folding.folded() ? (look.scrim ?? HERO_COMPACT_SCRIM) : 1} transition={folding.motion() && { alpha: folding.motion()! }}>
            {scrims}
          </Box>
        ) : (
          scrims
        )}
      </>
    ),
  };
}

type Folding = ReturnType<typeof compactOf>;

/**
 * When a compact banner folds: the video shown, and neither the focus come onto the text column's controls (the
 * actions; not the aside or the thumbnails at the row's far end) nor the pointer over the text or a control the app
 * reports. Unfolds at once, folds `delay` after.
 */
function compactOf(c: HeroVideoContext, options: HeroVideoOptions, delay: number) {
  const shown = options.shown;
  const theme = useTheme();
  const host = useHost();
  const viewport = useViewport();
  const active = useActiveNode();
  const inset = () => sideInset(theme, viewport().width);
  const column = () => heroContentWidth(theme, c.width(), c.props.contentWidth, inset());
  const motion = (): Motion | undefined => (theme.motion.reduced || host.reducedMotion?.() ? undefined : { duration: options.fade ?? 2 * theme.motion.duration, easing: theme.motion.easing });
  // The title's box: the banner's column of text and actions is the box around it.
  let title: HostNode | undefined;
  // In the content (the text and the actions' row) and, where the adapter tells, in the text's column.
  const onAction = (node: HostNode | null) => {
    const content = title && host.parentNode?.(title);
    let n = node;
    while (n && n !== content) n = host.parentNode?.(n) ?? null;
    if (!n || !node) return false;
    const b = host.bounds?.(node);
    const at = host.bounds?.(n);
    return !b || !at || b.x + b.width <= at.x + column() + 1;
  };
  const [focusOpen, setFocusOpen] = createSignal(false, { ownedWrite: true });
  const [hovers, setHovers] = createSignal<{ text: boolean; control: boolean }>({ text: false, control: false }, { ownedWrite: true });
  const [folded, setFolded] = createSignal(false, { ownedWrite: true });
  // The focus moving (never the focus resting where it was when the video started).
  let last: HostNode | null = null;
  // Where the node is is read in the compute: the banner's props (its column's width) are read there alone.
  createEffect(
    () => {
      const node = active();
      return [node, onAction(node)] as const;
    },
    ([node, on]) => {
      if (node === last) return;
      last = node;
      setFocusOpen(untrack(shown) && on);
    },
  );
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
  const hover = (which: "text" | "control", over: boolean) => {
    if (hovers()[which] !== over) setHovers({ ...hovers(), [which]: over });
  };
  return {
    folded,
    column,
    motion,
    title: (n: HostNode) => (title = n),
    hover,
    // The swipe surface spans the banner: over the video alone the pointer is not over the text.
    textHover: (e: HostPointerEvent | null) => hover("text", !!e && e.x <= inset() + column()),
  };
}

interface FoldedProps {
  folding: Folding | undefined;
  text: HeroVideoText;
}

/** The eyebrow and the rank, folded away while the video plays. */
function FoldedRank(props: FoldedProps) {
  const theme = useTheme();
  const t = props.text;
  return (
    <Fold folding={props.folding}>
      <Show when={t.eyebrow && read(t.eyebrow)}>{(e) => <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{e().toUpperCase()}</Text>}</Show>
      {t.rank}
    </Fold>
  );
}

/** The facts, the chips and the description, folded away while the video plays. */
function FoldedFacts(props: FoldedProps) {
  const theme = useTheme();
  const t = props.text;
  const width = () => props.folding?.column();
  return (
    <Fold folding={props.folding}>
      <Show when={t.meta && read(t.meta)?.length}>
        <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{read(t.meta!)!.join(" · ")}</Text>
      </Show>
      {t.chips}
      <Show when={t.description && read(t.description)}>
        <Text {...textOf(theme, "md")} width={width()} maxLines={t.descriptionLines ?? 3}>
          {read(t.description!)}
        </Text>
      </Show>
    </Fold>
  );
}

/** A part of the text that fades and folds to no height (its height followed as it lays out). */
function Fold(props: { folding: Folding | undefined; children: Element }) {
  const theme = useTheme();
  const f = props.folding;
  const folded = () => !!f?.folded();
  const width = () => f?.column();
  const [height, setHeight] = createSignal<number | undefined>(undefined, { ownedWrite: true });
  // Eased only while it folds or unfolds: a slide's other text takes its height at once.
  const [moving, setMoving] = createSignal(false, { ownedWrite: true });
  createEffect(folded, (_, before) => {
    if (before === undefined) return;
    setMoving(true);
    const timer = setTimeout(() => setMoving(false), (f?.motion()?.duration ?? 0) + 50);
    return () => clearTimeout(timer);
  });
  const transition = () => {
    const m = f?.motion();
    return m ? { alpha: m, ...(moving() ? { height: m } : {}) } : undefined;
  };
  return (
    <Box width={width()} height={folded() ? 0 : height()} alpha={folded() ? 0 : 1} clip transition={transition()}>
      <Box width={width()} direction="column" gap={theme.spacing.sm} onLayout={(l: HostLayout) => setHeight(l.height)}>
        {props.children}
      </Box>
    </Box>
  );
}

/**
 * The title, or its logo, scaled from its bottom left corner while the video plays: its box takes the scaled
 * height, so what is under it moves up with it, less the gap the folded facts under it leave.
 */
function FoldedTitle(props: FoldedProps & { scale: number; lower: boolean }) {
  const theme = useTheme();
  const f = props.folding;
  const t = props.text;
  const width = () => f?.column() ?? 0;
  const [height, setHeight] = createSignal<number | undefined>(undefined, { ownedWrite: true });
  const s = () => (f?.folded() ? props.scale : 1);
  const h = () => height() ?? 0;
  const transition = () => {
    const m = f?.motion();
    return m ? { x: m, y: m, scale: m, height: m } : undefined;
  };
  return (
    <Box ref={(n: HostNode) => f?.title(n)} width={width()} height={height() === undefined ? undefined : Math.max(0, h() * s() - (props.lower && s() < 1 ? theme.spacing.sm : 0))} transition={transition()}>
      {/* Scaled about its center: moved by half of what it loses each way, so its top left corner stays. */}
      <Box width={width()} height={height()} x={(-width() * (1 - s())) / 2} y={(-h() * (1 - s())) / 2} scale={s()} transition={transition()}>
        <Box width={width()} direction="column" onLayout={(l: HostLayout) => setHeight(l.height)}>
          <Show
            when={t.logo}
            fallback={
              <Text {...textOf(theme, "display")} width={width()} maxLines={2}>
                {read(t.title)}
              </Text>
            }
          >
            {t.logo}
          </Show>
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
