// The overlay extension: content drawn above the whole app (menus, popovers), and where a node is on
// the stage. Opt-in, as under adapter-solidtv: `render(app, renderer, { extensions: [overlay] })`,
// from `@tv-ui/adapter-viestack/overlay`.
import { onCleanup, untrack, type Element } from "solid-js";
import { insert } from "@js-stack/renderer/solid";
import type { HostAdapterExtension, HostLayout, OverlayProps } from "@tv-ui/base";
import { KitNode, call, internalOf, metas } from "./kit";
import { microtask } from "@tv-ui/core";

// The adapters whose pointer already has the overlays' layer: an app may apply the extension twice
// (a start's defaults, then its own `add`).
const layered = new WeakSet<object>();

/** Adds `Overlay`, `bounds`, `layerOf` and `viewport`: what menus, an Input's menus and token previews draw with. */
export const overlay: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  /**
   * Draws its children on the adapter's overlay layer, above the app, at stage coordinates: hit
   * first by the pointer, and a press outside its box calls `onPressOutside`. Higher `layer`s stack above.
   */
  function Overlay(props: OverlayProps): Element {
    untrack(() => {
      const node = new KitNode();
      const m = k.made("overlay", props as Record<string, unknown>, node);
      k.styleBox(node, m, props as Record<string, unknown>);
      insert(node, () => props.children);
      const layer = props.layer ?? 0;
      const above = k.overlayRoot.children.find((o) => (metas.get(o)?.props.layer ?? 0) > layer);
      k.overlayRoot.insert(node, above);
      onCleanup(() => k.overlayRoot.remove(node));
      if (props.onMount) microtask(() => call(() => props.onMount?.()));
    });
    return undefined;
  }
  const isInert = (o: KitNode) => !!metas.get(o)?.props.inert;
  const over = (o: KitNode, x: number, y: number) => {
    const r = k.rect(o);
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  };
  /**
   * The overlay a press at (x, y) lands in: the topmost that takes presses and holds the point (or a
   * finger's nearest control within reach, ./touch), else `null` (the app).
   */
  const layerAt = (x: number, y: number): KitNode | null => {
    const overlays = k.overlayRoot.children as KitNode[];
    for (let i = overlays.length - 1; i >= 0; i--) {
      const o = overlays[i]!;
      if (!isInert(o) && (k.hitIn(o, x, y) || over(o, x, y) || k.reach?.(o, x, y))) return o;
    }
    return null;
  };
  // The layer the press under way went down on, from its `down` to its click: the click lands in that
  // layer only. A dialog a press on its scrim closes lets the pointer through by the time the button
  // comes up (its panel inert, or gone): that click must not press the app behind it.
  let pressed: KitNode | null | undefined;
  if (!layered.has(k)) {
    layered.add(k);
    k.addLayer({
      order: 5,
      // A press outside an overlay's box reaches its `onPressOutside`: each overlay above the one the
      // press lands in, topmost first (every one when it lands in none). An overlay behind it (a sheet
      // behind a dialog's scrim) does not hear it: the layer in front holds the pointer.
      down(p) {
        const layer = (pressed = layerAt(p.x, p.y));
        const overlays = [...k.overlayRoot.children] as KitNode[];
        for (let i = overlays.length - 1; i >= 0 && overlays[i] !== layer; i--) {
          const o = overlays[i]!;
          if (!isInert(o)) call(() => metas.get(o)?.props.onPressOutside?.());
        }
      },
    });
    k.hooks.click = (x, y) => {
      const layer = pressed;
      pressed = undefined;
      if (layer === undefined) return k.pressableAt(x, y);
      if (layer === null) return layerAt(x, y) ? null : k.pressableAt(x, y);
      return layer.parent === k.overlayRoot ? k.hitIn(layer, x, y) : null;
    };
  }
  const bounds = (node: unknown): HostLayout => {
    const r = k.rect(node as KitNode);
    return { x: r.x, y: r.y, width: r.w, height: r.h };
  };
  const layerOf = (node: unknown) => {
    let n = node as KitNode | null;
    while (n && metas.get(n)?.kind !== "overlay") n = n.parent as KitNode | null;
    return n;
  };
  return { ...adapter, Overlay, bounds, layerOf, viewport: () => k.viewport() };
};
