// A trailer in a HeroBanner's backdrop, and the round mute button that goes with it. Opt-in:
// `video={heroVideo({ shown })}` from `@tv-ui/block/hero/video`; an app with no trailer in its banner
// ships none of it.
import { Show, omit, type Element } from "solid-js";
import { volume2, volumeX } from "@tv-ui/core/icons";
import { Box, useHost, useTheme, type HostLayout, type HostNode, type OmitProps } from "@tv-ui/component";
import { HeroButton, type HeroButtonProps } from "../button";
import type { HeroVideoContext, HeroVideoFeature, HeroVideoParts } from "../HeroBanner";

export type { HeroVideoContext, HeroVideoFeature, HeroVideoParts } from "../HeroBanner";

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
  options.control?.({ place: () => (box && host.bounds ? host.bounds(box) : undefined), offset });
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
  return { wrap };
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
