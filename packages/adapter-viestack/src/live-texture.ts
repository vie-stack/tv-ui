// The live texture extension: the kit's `LiveTexture` host component (live pixels: a canvas, a bitmap,
// a video), drawn by @js-stack/renderer/dynamic-texture. Opt-in:
// `render(app, renderer, { extensions: [liveTexture] })`, from `@tv-ui/adapter-viestack/live-texture`.
import { createRenderEffect, untrack, type Element } from "solid-js";
import { createDynamicTexture, type DynamicTexture } from "@js-stack/renderer/dynamic-texture";
import type { HostAdapterExtension, HostLiveTextureProps, LiveSource } from "@tv-ui/base";
import { KitNode, internalOf } from "./kit";

interface Shared {
  texture: DynamicTexture;
  users: number;
  stop(): void;
}

/** Adds `LiveTexture`: boxes that draw a live source's pixels, one GPU texture for each source. */
export const liveTexture: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const sources = new Map<LiveSource, Shared>();
  const take = (source: LiveSource): DynamicTexture => {
    let shared = sources.get(source);
    if (!shared) {
      const texture = createDynamicTexture(source.source);
      sources.set(source, (shared = { texture, users: 0, stop: source.subscribe(() => texture.update(source.source)) }));
    }
    shared.users++;
    return shared.texture;
  };
  const release = (source: LiveSource) => {
    const shared = sources.get(source)!;
    if (--shared.users) return;
    shared.stop();
    sources.delete(source);
    // Off every node, and its WebGL texture deleted now.
    shared.texture.destroy();
  };
  function LiveTexture(props: HostLiveTextureProps): Element {
    return untrack(() => {
      const node = new KitNode();
      const m = k.made("image", props, node);
      k.styleBox(node, m, props);
      createRenderEffect(
        () => props.fit ?? "fill",
        (fit) => void (node.fit = fit),
      );
      createRenderEffect(
        () => props.source,
        (source) => {
          node.texture = take(source);
          return () => {
            node.texture = null;
            release(source);
          };
        },
      );
      return node as unknown as Element;
    });
  }
  return { ...adapter, LiveTexture };
};
