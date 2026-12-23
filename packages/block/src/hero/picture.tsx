// The hero's backdrop picture: it covers the banner with its own shape kept, cut where it overflows,
// the part at `position` kept in view. Drawn the same on every adapter: a box of the picture's shape,
// as large as covering takes, in a box that clips; no renderer's own crop, which only centers.
import { createSignal, type Element } from "solid-js";
import { Box, type BoxProps, type Motion } from "@tv-ui/component";

/** The point of a picture that stays in view when it is cut: `x` 0 its left edge, 1 its right; `y` 0 its top, 1 its bottom. */
export interface HeroImagePosition {
  x: number;
  y: number;
}

/** Top right: the faces and the subject of a film's still, away from the text on the left. */
export const HERO_IMAGE_POSITION: HeroImagePosition = { x: 1, y: 0 };

/**
 * Where a picture `nw` x `nh` goes to cover a box `w` x `h` with its shape kept: as large as it takes
 * for both sides to fill the box, moved so the point at `position` stays in view.
 */
export function coverRect(nw: number, nh: number, w: number, h: number, position: HeroImagePosition = HERO_IMAGE_POSITION): { x: number; y: number; width: number; height: number } {
  const k = nw > 0 && nh > 0 ? Math.max(w / nw, h / nh) : 0;
  const width = k ? Math.ceil(nw * k) : w;
  const height = k ? Math.ceil(nh * k) : h;
  return { x: Math.round((w - width) * position.x) || 0, y: Math.round((h - height) * position.y) || 0, width, height };
}

/** What a renderer's `loaded` event says of a picture's size: `width`/`height`, or `w`/`h` under @solidtv/renderer. */
interface Loaded {
  dimensions?: { width?: number; height?: number; w?: number; h?: number };
}

export interface HeroPictureProps {
  src?: string;
  width: number;
  height: number;
  /** The point kept in view. Default {@link HERO_IMAGE_POSITION}. */
  position?: HeroImagePosition;
  /**
   * The picture's shape (`[width, height]`) until its own size is known: a poster's `[2, 3]`. Default 16:9,
   * a film's still. A renderer that decodes a picture at the size its box draws it decodes it once when this
   * is right, instead of a second time at its own shape once it is in.
   */
  shape?: [number, number];
  /** Hears which `src` shows once it is in, `undefined` (and `true`) when it failed. */
  onShown?: (src: string | undefined, failed?: boolean) => void;
  /** Hears the picture's own size once it is in: what a banner reaching as far down as its picture reads. */
  onSize?: (width: number, height: number) => void;
  /** The picture's opacity, 0 to 1. Default 1. */
  alpha?: number;
  /** How `alpha` moves to a new value: a crossfade between slides. */
  transition?: Motion;
}

/** The shape a hero's picture is taken to have until its size is known: a film's still. */
export const HERO_IMAGE_SHAPE: [number, number] = [16, 9];

/**
 * A backdrop picture that covers `width` x `height`, its shape kept. Until its size is known it is
 * taken as `shape` (16:9, a film's still, by default), so the common case is placed right on the first frame.
 */
export function HeroPicture(props: HeroPictureProps): Element {
  const [known, setSize] = createSignal<[number, number] | undefined>(undefined, { ownedWrite: true });
  const size = () => known() ?? props.shape ?? HERO_IMAGE_SHAPE;
  const rect = () => coverRect(size()[0], size()[1], props.width, props.height, props.position);
  const image = {
    get src() {
      return props.src;
    },
    onEvent: {
      loaded: (_node: unknown, e?: Loaded) => {
        const d = e?.dimensions;
        const w = d?.width ?? d?.w;
        const h = d?.height ?? d?.h;
        if (w && h && (!known() || w * size()[1] !== h * size()[0])) setSize([w, h]);
        if (w && h) props.onSize?.(w, h);
        props.onShown?.(props.src);
      },
      failed: () => props.onShown?.(undefined, true),
    },
  } as unknown as BoxProps;
  return (
    <Box width={props.width} height={props.height} clip alpha={props.alpha ?? 1} transition={props.transition ? { alpha: props.transition } : undefined}>
      <Box x={rect().x} y={rect().y} width={rect().width} height={rect().height} color="#ffffffff" {...image} />
    </Box>
  );
}
