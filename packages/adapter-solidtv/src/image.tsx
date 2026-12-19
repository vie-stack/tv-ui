/** @jsxImportSource @solidtv/solid */
// The image extension: the kit's `Image` host component, drawn by @solidtv/renderer's textures.
// Opt-in: `createRendererWith([image], options, target)`, from `@tv-ui/adapter-solidtv/image`.
import { omit, runWithOwner, type Element } from "solid-js";
import type { ElementNode, NodeProps } from "@solidtv/solid";
import type { BoxProps, HostAdapterExtension, HostImageProps } from "@tv-ui/base";
import { toNodeProps, toTextureOptions } from "./translate";

export { toTextureOptions };

/**
 * `src` as an absolute address. The renderer fetches images in a worker started from a blob, where a
 * relative address (`/images/a.jpg`, `a.jpg`) cannot be resolved: it is resolved against the page here.
 */
export function resolveSrc(src: string | undefined): string | null {
  if (!src) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(src) || typeof document === "undefined") return src;
  try {
    return new URL(src, document.baseURI).href;
  } catch {
    return src;
  }
}

interface Payload {
  type?: string;
  dimensions?: { w: number; h: number };
  error?: Error;
}

/**
 * A kit image as a @solidtv/solid `<view src>`. The renderer loads an image once its node is first
 * on screen, and reports it through the node's `loaded` and `failed` events. White is the color that
 * keeps an image's own colors: it is the default tint.
 */
export function Image(props: HostImageProps): Element {
  const rest = omit(props, "src", "fit", "svg", "onLoad", "onError", "color");
  const onEvent = {
    loaded(this: ElementNode, _node: ElementNode, payload: Payload) {
      const size = payload?.dimensions;
      if (payload?.type === "texture" && size) runWithOwner(null, () => props.onLoad?.({ width: size.w, height: size.h }));
    },
    failed(this: ElementNode, _node: ElementNode, payload: Payload) {
      runWithOwner(null, () => props.onError?.(payload?.error ?? new Error("image failed to load")));
    },
  };
  // Made once, outside the JSX: a spread call there runs again each time a prop changes.
  const native = toNodeProps(rest as BoxProps);
  return (
    <view
      {...native}
      src={resolveSrc(props.src)}
      imageType={props.svg ? "svg" : undefined}
      textureOptions={toTextureOptions(props.fit)}
      color={props.color ?? "#ffffffff"}
      onEvent={onEvent as NodeProps["onEvent"]}
    />
  );
}

/** Adds `Image`: what the kit's Image, Avatar and Icon draw pictures with. */
export const image: HostAdapterExtension = (adapter) => ({ ...adapter, Image });
