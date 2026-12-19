// The backdrop extension: the kit's `Backdrop` host component (a box drawn as a blur of what is drawn
// behind it), drawn by @js-stack/renderer/backdrop. Opt-in:
// `render(app, renderer, { extensions: [backdrop] })`, from `@tv-ui/adapter-viestack/backdrop`.
import { createRenderEffect, onCleanup, untrack, type Element } from "solid-js";
import { createBackdrop } from "@js-stack/renderer/backdrop";
import type { BackdropFallback, HostAdapterExtension, HostBackdropProps } from "@tv-ui/base";
import { microtask } from "@tv-ui/core";
import { KitNode, internalOf } from "./kit";

/** Adds `Backdrop`: boxes drawn as a blurred, tinted copy of what is behind them; their `color` where the GPU cannot. */
export const backdrop: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  function Backdrop(props: HostBackdropProps): Element {
    return untrack(() => {
      const node = new KitNode();
      const m = k.made("box", props, node);
      k.styleBox(node, m, props);
      let said: boolean | null = null;
      let gone = false;
      // Told after the effects, so the app may write its own state in onActive.
      const tell = () => {
        if (gone) return;
        const active = blur.active;
        if (active === said) return;
        said = active;
        props.onActive?.(active, blur.fallback as BackdropFallback | null);
      };
      const blur = createBackdrop({
        blur: props.blur,
        tint: props.tint,
        enabled: props.enabled !== false,
        // The renderer draws the node's fill from its next frame.
        onFallback: () => microtask(tell),
      });
      node.texture = blur;
      createRenderEffect(
        () => [props.blur, props.tint, props.enabled !== false] as const,
        ([b, t, on]) => {
          blur.blur = b;
          blur.tint = t;
          blur.enabled = on;
          microtask(tell);
        },
      );
      onCleanup(() => {
        gone = true;
        blur.destroy();
      });
      return node as unknown as Element;
    });
  }
  return { ...adapter, Backdrop };
};
