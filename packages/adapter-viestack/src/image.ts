// The image extension: the kit's `Image` host component (what Image, Avatar and Icon draw pictures
// with), as under adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [image] })`, from
// `@tv-ui/adapter-viestack/image`. A raster picture is the renderer's alone: it draws `fit` (`contain`,
// `cover`) and tells its own size and a failure (`onLoad`, `onError`, since stack PR #13), so the file is
// downloaded once, by the renderer's decoder, which keeps it (`imageFiles`). Before, a browser `Image`
// loaded every picture a second time to learn them: a TV, whose HTTP cache may be off, downloaded each
// twice. What the renderer cannot draw is drawn here from the browser's own load of the file: an SVG (to
// a bitmap at the box's size times the stage's pixel ratio) and a tint (into the bitmap).
import { createRenderEffect, onCleanup, untrack, type Element } from "solid-js";
import { Node } from "@js-stack/renderer";
import type { HostAdapter, HostAdapterExtension, HostImageProps } from "@tv-ui/base";
import { KitNode, call, internalOf, probeImage } from "./kit";
import { globalScope } from "@tv-ui/core";

const isPlain = (tint: string) => /^#ffffff(ff)?$/i.test(tint);

/**
 * The inline SVGs (`data:`: the kit's icons, a rank rail's numbers) loaded so far, a few small vector
 * images an app has: one drawn again by another node (a row in its skeleton's place) is there in the same
 * frame, instead of blank until the browser decodes it again.
 */
const inlineSvgs = new Map<string, HTMLImageElement>();

/** Adds `Image`: what the kit's Image, Avatar and Icon draw pictures with. */
export const image: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  // The SVGs shown: drawn again for another pixel ratio (`liveViewport`: a browser zoom, a pinch).
  const drawn = new Set<() => void>();
  const before = k.hooks.ratio;
  k.hooks.ratio = () => {
    before?.();
    drawn.forEach((paint) => paint());
  };
  function Image(props: HostImageProps & Record<string, any>): Element {
    return untrack(() => {
      const node = new KitNode();
      const picture = new Node();
      const m = k.made("image", props, node);
      node.insert(picture);
      k.styleBox(node, m, props);
      let natural: { width: number; height: number } | null = null;
      let fitMode: "fill" | "contain" | "cover" = "fill";
      let current: string | undefined;
      let isSvg = false;
      // Whether this source's load (or failure) was told: once per source, however many bitmaps a tint draws.
      let told = false;
      const fit = () => {
        picture.radius = node._radius;
        // A raster picture: the renderer fits it in the box itself.
        if (!isSvg) {
          node.clip = false;
          picture.fit = fitMode;
          return picture.set({ x: 0, y: 0, w: node._w, h: node._h });
        }
        picture.fit = "fill";
        node.clip = fitMode === "cover";
        if (!natural || fitMode === "fill") return picture.set({ x: 0, y: 0, w: node._w, h: node._h });
        const s = (fitMode === "contain" ? Math.min : Math.max)(node._w / natural.width, node._h / natural.height);
        const w = natural.width * s;
        const h = natural.height * s;
        picture.set({ x: (node._w - w) / 2, y: (node._h - h) / 2, w, h });
      };
      const loadedOnce = (src: string, size: { width: number; height: number }) => {
        if (current !== src || told) return;
        told = true;
        natural = size;
        call(() => props.onLoad?.(size));
      };
      const failedOnce = (src: string) => {
        if (current !== src || told) return;
        told = true;
        call(() => props.onError?.(new Error(`image failed to load: ${src}`)));
      };
      // A node's color is a fill drawn under its image, never a tint: the picture keeps no color (a
      // tinted icon would show a square), and a tint is drawn into the bitmap here.
      let loaded: { img: HTMLImageElement; src: string } | null = null;
      let probing: string | undefined;
      let tint = "#ffffffff";
      // What the bitmap was drawn for: nothing is drawn again while it holds.
      let made = "";
      /** The browser's own load of `src`, for an SVG or a tint, made once per source. */
      const probe = (src: string) => {
        if (probing === src) return;
        probing = src;
        const got = (img: HTMLImageElement) => {
          if (isSvg && src.startsWith("data:")) inlineSvgs.set(src, img);
          if (current !== src) return;
          loaded = { img, src };
          if (isSvg) {
            natural = { width: img.naturalWidth || node._w, height: img.naturalHeight || node._h };
            fit();
            loadedOnce(src, natural);
          }
          paint();
        };
        const known = inlineSvgs.get(src);
        // Not in the effect that asks: `onLoad` may write a signal. Before the next frame all the same.
        if (known) void Promise.resolve(known).then(got);
        else probeImage(src, got, () => failedOnce(src));
      };
      const paint = () => {
        const src = current;
        if (!src) return;
        const plain = isPlain(tint);
        if (!isSvg && plain) {
          picture.src = src;
          return;
        }
        if (!loaded || loaded.src !== src) return probe(src);
        const { img } = loaded;
        // An SVG is drawn at its box's size times the device pixels per stage pixel (never below 1),
        // as @solidtv/renderer draws one, so thin strokes stay sharp on a high-density screen.
        const ratio = isSvg ? Math.max(1, k.stage.ratio ?? globalScope.devicePixelRatio ?? 1) : 1;
        const key = `${src} ${tint} ${picture._w}x${picture._h}@${ratio}`;
        if (key === made) return;
        made = key;
        picture.src = rasterize(img, isSvg ? Math.ceil(picture._w * ratio) : img.naturalWidth || picture._w, isSvg ? Math.ceil(picture._h * ratio) : img.naturalHeight || picture._h, plain ? null : tint) ?? src;
      };
      createRenderEffect(
        () => [props.src, !!props.svg, props.width ?? props.style?.width, props.height ?? props.style?.height, props.fit ?? "fill"] as const,
        ([src, svg, , , mode]) => {
          if (src !== current) {
            made = "";
            told = false;
            natural = null;
            loaded = null;
            probing = undefined;
            picture.src = null;
          }
          current = src;
          fitMode = mode;
          isSvg = !!src && (svg || /\.svg(\?|#|$)/i.test(src) || src.startsWith("data:image/svg"));
          fit();
          if (!src) return;
          paint();
        },
      );
      // The renderer's own events, for a raster picture (a tinted one too: the bitmap drawn from it).
      picture.onLoad = (_, size) => {
        if (!isSvg && current) loadedOnce(current, size);
      };
      picture.onError = () => {
        if (!isSvg && current) failedOnce(current);
      };
      createRenderEffect(
        () => (props.color ?? props.style?.color ?? "#ffffffff") as string,
        (color) => {
          if (color === tint) return;
          tint = color;
          paint();
        },
      );
      drawn.add(paint);
      onCleanup(() => drawn.delete(paint));
      return node as unknown as Element;
    });
  }
  return { ...adapter, Image: Image as HostAdapter["Image"] };
};

/**
 * Draws `img` to a bitmap of `w` by `h`, multiplied by `tint` when one is given (its alpha kept), as
 * a data URL. Null when the canvas cannot be read back (a cross-origin image without CORS).
 */
function rasterize(img: HTMLImageElement, w: number, h: number, tint: string | null = null): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const g = canvas.getContext("2d");
  if (!g) return null;
  // Some Android web views hand out a new canvas with an earlier canvas's pixels still in it.
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (tint) {
    // The tint multiplies the colors, then the image's own alpha (times the tint's) cuts it out again.
    g.globalCompositeOperation = "multiply";
    g.fillStyle = tint.length === 9 ? tint.slice(0, 7) : tint;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = tint.length === 9 ? Number.parseInt(tint.slice(7), 16) / 255 : 1;
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  try {
    return canvas.toDataURL();
  } catch {
    return null;
  }
}
