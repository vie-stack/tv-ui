/** @jsxImportSource @solidtv/solid */
// The live texture extension: the kit's `LiveTexture` host component (live pixels: a canvas, a bitmap,
// a video). Opt-in: `createRendererWith([liveTexture], options, target)`, from
// `@tv-ui/adapter-solidtv/live-texture`. @solidtv/renderer loads a texture once and has no call to
// draw into it again, so this makes one from the source's first pixels, kept out of the renderer's
// atlas and its cleanup, and then writes the next ones into it through the renderer's own backend.
import { createMemo, createRenderEffect, createSignal, omit, runWithOwner, untrack, type Element } from "solid-js";
import { getRenderer, type ElementNode, type NodeProps } from "@solidtv/solid";
import type { BoxProps, HostAdapterExtension, HostLiveTextureProps, LiveSource, LiveTextureSource } from "@tv-ui/base";
import { toNodeProps, toTextureOptions } from "./translate";

/** A texture handle of @solidtv/renderer, with the parts this reads (`id` is its record in the store). */
interface Handle {
  id: number;
  _gen: number;
  readonly state: string;
  preventCleanup: boolean;
  on(event: "loaded", listener: () => void): void;
}

/** The parts of @solidtv/renderer's `Renderer` this reaches. */
interface Stage {
  createTexture(type: "ImageTexture", props: object): Handle;
  requestRender(): void;
  on(event: "frameTick", listener: () => void): void;
  off(event: "frameTick", listener: () => void): void;
  textures: { gen: ArrayLike<number>; refCount: ArrayLike<number>; destroy(record: number): void };
  backend: { uploadSubImage?(record: number, x: number, y: number, source: TexImageSource, w: number, h: number, premultiply: boolean): void };
}

/** The source's own size, or null while it has no pixels to draw. */
function sizeOf(source: LiveTextureSource | null): [number, number] | null {
  if (!source) return null;
  let size: [number, number];
  if ("videoWidth" in source) size = source.readyState < 2 ? [0, 0] : [source.videoWidth, source.videoHeight];
  else if ("naturalWidth" in source) size = source.complete ? [source.naturalWidth, source.naturalHeight] : [0, 0];
  else size = [source.width, source.height];
  return size[0] > 0 && size[1] > 0 ? size : null;
}

/** Takes a texture no node draws any more out of the renderer. A node lets go of it when it is destroyed, or in the next frame. */
function free(stage: Stage, handle: Handle, tries = 0): void {
  const { textures } = stage;
  if (!handle.id || textures.gen[handle.id] !== handle._gen) return;
  if (textures.refCount[handle.id] === 0 && (handle.state === "loaded" || handle.state === "initial" || handle.state === "failed")) textures.destroy(handle.id);
  else if (tries < 100) setTimeout(() => free(stage, handle, tries + 1), 20);
  // Still shown or on its way after 2 s: the renderer's own cleanup takes it.
  else handle.preventCleanup = false;
}

/** One live source on the GPU, for every box that shows it. */
function createShared(stage: Stage, live: LiveSource) {
  // The size is kept beside the handle: a source of another size gets another texture.
  const [texture, setTexture] = runWithOwner(null, () => createSignal<{ handle: Handle; w: number; h: number } | null>(null))!;
  let current: { handle: Handle; w: number; h: number } | null = null;
  let copy: HTMLCanvasElement | null = null;
  let stale = false;
  let queued = false;

  // The source's pixels on a canvas of the kit's: the renderer keeps what a texture is made from (and
  // closes a bitmap), and reads the size of a video from its element.
  const snapshot = () => {
    const size = sizeOf(live.source);
    if (!size) return null;
    copy ??= document.createElement("canvas");
    [copy.width, copy.height] = size;
    copy.getContext("2d")!.drawImage(live.source!, 0, 0, size[0], size[1]);
    stale = false;
    return copy;
  };

  const show = (next: typeof current) => {
    const old = current;
    current = next;
    runWithOwner(null, () => setTexture(next));
    if (old) free(stage, old.handle);
  };

  const sync = () => {
    queued = false;
    stage.off("frameTick", sync);
    const source = live.source;
    const size = sizeOf(source);
    if (!size) {
      // A source that is not ready yet keeps the last pixels; none lets them go.
      if (!source && current) show(null);
      return;
    }
    const [w, h] = size;
    if (!current || current.w !== w || current.h !== h) {
      const handle = stage.createTexture("ImageTexture", { src: snapshot, maxRetryCount: 0 });
      handle.preventCleanup = true;
      handle.on("loaded", () => {
        if (stale) mark();
      });
      return show({ handle, w, h });
    }
    // Not on the GPU yet: what it loads is the source as it is then, or this runs again once it has.
    if (current.handle.state !== "loaded") return void (stale = true);
    if (stage.backend.uploadSubImage) stage.backend.uploadSubImage(current.handle.id, 0, 0, source as TexImageSource, w, h, true);
    // The Canvas2D build draws from the copy itself.
    else snapshot();
    stage.requestRender();
  };

  /** Uploads at the start of the next frame: once, however many updates come before it. */
  const mark = () => {
    if (queued) return;
    queued = true;
    stage.on("frameTick", sync);
    stage.requestRender();
  };

  const stop = live.subscribe(mark);
  sync();
  return {
    users: 0,
    texture: () => texture()?.handle,
    stop() {
      stop();
      stage.off("frameTick", sync);
      show(null);
    },
  };
}

/** Adds `LiveTexture`: boxes that draw a live source's pixels, one GPU texture for each source. */
export const liveTexture: HostAdapterExtension = (adapter) => {
  const sources = new Map<LiveSource, ReturnType<typeof createShared>>();
  const take = (source: LiveSource) => {
    const stage = getRenderer() as unknown as Stage | undefined;
    if (!stage?.createTexture) return undefined;
    let shared = sources.get(source);
    if (!shared) sources.set(source, (shared = createShared(stage, source)));
    shared.users++;
    return shared;
  };
  function LiveTexture(props: HostLiveTextureProps): Element {
    const rest = omit(props, "source", "fit", "color");
    const [shared, setShared] = createSignal<ReturnType<typeof createShared> | undefined>(undefined, { ownedWrite: true });
    let node: ElementNode | undefined;
    createRenderEffect(
      () => props.source,
      (source) => {
        const taken = take(source);
        setShared(() => taken);
        return () => {
          if (!taken || --taken.users) return;
          sources.delete(source);
          // The box may be gone already: its effects set nothing more.
          if (node?.lng) (node.lng as { texture?: unknown }).texture = null;
          taken.stop();
        };
      },
    );
    const texture = createMemo(() => shared()?.texture() ?? null);
    // Made once, outside the JSX: a spread call there runs again each time a prop changes.
    const native = toNodeProps(rest as BoxProps);
    return untrack(() => (
      <view
        {...native}
        ref={(n: ElementNode) => void (node = n)}
        texture={texture() as NodeProps["texture"]}
        textureOptions={toTextureOptions(props.fit)}
        // White keeps the pixels' own colors; with no texture it would paint the box white.
        color={texture() ? "#ffffffff" : "#00000000"}
      />
    ));
  }
  return { ...adapter, LiveTexture };
};
