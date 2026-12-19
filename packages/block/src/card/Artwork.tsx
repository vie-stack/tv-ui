import { Show, createSignal, untrack, type Element } from "solid-js";
import { Box, Text, skeletonColor, useTheme, type BoxStyleSheet, type Color } from "@tv-ui/component";
import { imageProps, textOf } from "../shared/style";

/** What an {@link ArtworkLoading} draws over: the artwork's size, corners and placeholder color. */
export interface ArtworkLoadingProps {
  width: number;
  height: number;
  radius: number;
  color: Color;
}

/**
 * Draws over the placeholder while the image loads, and only then (not once it shows, not after it
 * failed, not when there is no image): a shimmer, from `artworkShimmer()` in
 * `@tv-ui/block/card/shimmer`.
 */
export type ArtworkLoading = (props: ArtworkLoadingProps) => Element;

export interface ArtworkProps {
  /** Image URL. Drawn over the placeholder where the adapter draws images. */
  src?: string;
  width: number;
  height: number;
  /** Corner radius. Default `radius.md`. Read once: 0 draws square corners with no shader at all, the cheapest a full-screen backdrop can be. */
  radius?: number;
  /** Shown on the placeholder when there is no image. */
  title?: string;
  /**
   * Placeholder fill, shown while the image loads, when it fails and when there is none. Default the
   * skeleton color (`skeletonColor`, `colors.secondary`), as a Skeleton and the loading state draw it.
   */
  color?: Color;
  /** Drawn over the placeholder while the image loads: `artworkShimmer()` from `@tv-ui/block/card/shimmer`. Default none (a still fill). */
  loading?: ArtworkLoading;
}

/**
 * Where the artwork's image is: `shown` once the `src` it is drawing loaded, `failed` once it could
 * not. The placeholder shows until it is shown; the loading look only while neither.
 */
function useImageState(src: () => string | undefined) {
  const [shown, setShown] = createSignal<string | undefined>(undefined, { ownedWrite: true });
  const [failed, setFailed] = createSignal<string | undefined>(undefined, { ownedWrite: true });
  const covered = () => !!src() && shown() === src();
  const loading = () => !!src() && !covered() && failed() !== src();
  const onShown = (s: string | undefined, fail?: boolean) => {
    setShown(s);
    if (fail) setFailed(src());
  };
  return { covered, loading, onShown };
}

/**
 * A picture with a placeholder: a box in the skeleton color under the image, seen while it loads
 * (never white: the image box draws nothing until its image is in), when it fails, or showing `title`
 * when there is no image. Once the image shows, the placeholder turns transparent; with `radius` 0 (a
 * backdrop) the renderer then draws one quad, the image, and no rounded shader. Used by every card;
 * useful on its own for backdrops.
 */
export function Artwork(props: ArtworkProps) {
  const theme = useTheme();
  const radius = untrack(() => props.radius ?? theme.radius.md);
  const round = radius > 0 ? { radius } : {};
  const state = useImageState(() => props.src);
  const color = () => props.color ?? skeletonColor(theme);
  return (
    <Box width={props.width} height={props.height} {...round} color={state.covered() ? "#00000000" : color()} clip>
      <Title {...props} />
      <Loading {...props} radius={radius} color={color()} when={state.loading()} />
      <Image {...props} round={round} onShown={state.onShown} />
    </Box>
  );
}

/**
 * A card's artwork: the placeholder and the image side by side in the card, which forwards them its
 * states, so each draws the card's ring and hover look from `frame`. The placeholder shows while the
 * image loads (or when there is none, or it failed) and turns transparent once it shows; it stays
 * made, so a card a rail reuses for another item makes and drops no box as its image comes. Internal
 * to the blocks.
 */
export function CardArtwork(props: ArtworkProps & { frame: BoxStyleSheet }) {
  const theme = useTheme();
  const radius = untrack(() => props.radius ?? theme.radius.md);
  const round = radius > 0 ? { radius } : {};
  const state = useImageState(() => props.src);
  const color = () => props.color ?? skeletonColor(theme);
  // A new sheet only when the theme changes (`liveTheme`): every adapter draws a sheet set again.
  const frame = () => props.frame;
  return (
    <>
      <Box width={props.width} height={props.height} {...round} color={state.covered() ? "#00000000" : color()} style={frame()}>
        <Title {...props} />
        <Loading {...props} radius={radius} color={color()} when={state.loading()} />
      </Box>
      <Image {...props} round={round} style={frame()} onShown={state.onShown} />
    </>
  );
}

/** The title on the placeholder, where there is no image. */
function Title(props: ArtworkProps) {
  const theme = useTheme();
  const pad = theme.spacing.sm;
  const text = textOf(theme, "sm", () => theme.colors.mutedForeground);
  // The renderer may draw text above images, so the title shows only where there is no image.
  return (
    <Show when={props.title && !props.src}>
      <Text {...text} x={pad} y={pad} width={props.width - 2 * pad} maxLines={3}>
        {props.title}
      </Text>
    </Show>
  );
}

/** The `loading` look over the placeholder, while the image loads: its props are the artwork's size, corners and color. */
function Loading(props: ArtworkProps & ArtworkLoadingProps & { when: boolean }) {
  return <Show when={props.loading && props.when}>{props.loading!(props)}</Show>;
}

/** The image over the placeholder; `onShown` hears which `src` shows, and whether it failed. */
function Image(props: ArtworkProps & { round: object; style?: BoxStyleSheet; onShown: (src: string | undefined, failed?: boolean) => void }) {
  return (
    <Show when={props.src}>
      <Box width={props.width} height={props.height} {...props.round} color="#ffffffff" style={props.style} {...imageProps(() => props.src, props.onShown)} />
    </Show>
  );
}
