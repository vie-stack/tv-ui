import { Show, children, createEffect, createMemo, createSignal, omit, untrack, type Element } from "solid-js";
import type { Color } from "@tv-ui/core";
import { Box, HostImage, useHasImages, type BoxProps, type ImageFit, type ImageSize, type Motion, type OmitProps } from "../host";

export type { ImageFit, ImageSize } from "../host";

/** Where an image is: no source, on its way, drawn, or failed (a bad address, no image support). */
export type ImageStatus = "empty" | "loading" | "loaded" | "error";

export interface ImageProps extends OmitProps<BoxProps, "children"> {
  /** The image's address: a URL, a path, or a `data:` URL. */
  src?: string;
  /** How the image fills the box. Default `"cover"`: it fills the box and its edges are cropped. */
  fit?: ImageFit;
  /** The source is an SVG whose address does not end in `.svg`. */
  svg?: boolean;
  /**
   * Width over height. With a `width` and no `height`, the box takes its height from it before the
   * image arrives, so nothing around it moves. Without either, the height follows the image's own
   * proportions once it loads.
   */
  aspectRatio?: number;
  /** Tints the image: white (the default) keeps its colors, any other color multiplies them. */
  tint?: Color;
  /** What the image shows: kept for the app's own label (an Image is not focusable and is not announced). */
  alt?: string;
  /** Drawn over the box while the image loads: a spinner, a title. */
  placeholder?: Element;
  /** Drawn in place of the image when there is no source, it fails, or the adapter draws no images. */
  fallback?: Element;
  /** Fades the image in over this motion when it arrives. Default: it appears at once. */
  fadeIn?: Motion;
  /** Called with the image's own size when it loads. */
  onLoad?: (size: ImageSize) => void;
  /** Called when it cannot load. */
  onError?: (error: Error) => void;
  /** Called with each new status. */
  onStatusChange?: (status: ImageStatus) => void;
}

// A renderer loads only the pictures it could draw: not a node of opacity 0, nor one of no size. A
// picture waiting to fade in is all but transparent, and one waiting for its size is 1 pixel high.
const WAITING = 0.001;

/**
 * An image in a box of the size you give it, fitted with `fit`, with its corners rounded by `radius`.
 * The box's own `color` is drawn behind it (a placeholder while it loads); `placeholder` and `fallback`
 * are drawn over it while it loads and when it cannot. Not focusable: to press an image, put it in a
 * Button.
 */
export function Image(props: ImageProps) {
  const images = useHasImages();
  const status0 = (src: string | undefined): ImageStatus => (!src ? "empty" : images ? "loading" : "error");
  // Read as something that changes: a virtual list then knows that its card can be given another item.
  const src = createMemo(() => props.src);
  const [status, setStatus] = createSignal<ImageStatus>(status0(untrack(src)));
  const [natural, setNatural] = createSignal<ImageSize | undefined>();
  // A new source starts over (read in the compute: an effect's callback does not track). The address
  // alone: an effect runs again whenever what it reads runs again, even to the same value (a row kept by
  // its id and handed a new item with the same picture), and an adapter tells a source's load once.
  // Started over on the same address, the picture would wait for good, all but transparent with `fadeIn`.
  createEffect(
    src,
    (next) => {
      setStatus(status0(next));
      setNatural(undefined);
    },
    { defer: true },
  );
  createEffect(status, (s) => {
    props.onStatusChange?.(s);
  });
  // Resolved once each: reading an element prop again would make the element again.
  const placeholder = children(() => props.placeholder);
  const fallback = children(() => props.fallback);
  const width = () => props.width ?? props.style?.width;
  const height = () => {
    const own = props.height ?? props.style?.height;
    if (own !== undefined) return own;
    const w = width();
    if (w === undefined) return undefined;
    if (props.aspectRatio) return Math.round(w / props.aspectRatio);
    const n = natural();
    return n && n.width > 0 ? Math.round((w * n.height) / n.width) : 0;
  };
  const rest = omit(props, "src", "fit", "svg", "aspectRatio", "tint", "alt", "placeholder", "fallback", "fadeIn", "onLoad", "onError", "onStatusChange", "width", "height");
  const radius = () => props.radius ?? props.style?.radius;
  return (
    <Box {...rest} width={width()} height={height()}>
      <Show when={images && props.src}>
        <HostImage
          src={props.src}
          fit={props.fit ?? "cover"}
          svg={props.svg}
          width={width()}
          height={height() || (status() === "loading" ? 1 : 0)}
          radius={radius()}
          color={props.tint}
          alpha={props.fadeIn && status() !== "loaded" ? WAITING : 1}
          transition={props.fadeIn ? { alpha: props.fadeIn } : undefined}
          onLoad={(size) => {
            setNatural(size);
            setStatus("loaded");
            props.onLoad?.(size);
          }}
          onError={(error) => {
            setStatus("error");
            props.onError?.(error);
          }}
        />
      </Show>
      <Show when={status() === "loading"}>{placeholder()}</Show>
      <Show when={status() === "error" || status() === "empty"}>{fallback()}</Show>
    </Box>
  );
}
