// The focus-scope extension: what dialogs, sheets, popovers, tooltips and notifications need on top
// of the overlay: a box that hears the keys its focused nodes leave (Back closes a layer) and keeps
// the arrows in, the stage's size, and the focused node (to give focus back). Opt-in, as under
// adapter-solidtv: `render(app, renderer, { extensions: [overlay, focusScope] })`, from
// `@tv-ui/adapter-viestack/focus-scope`.
import type { Node } from "@js-stack/renderer";
import type { HostAdapter, HostAdapterExtension } from "@tv-ui/base";
import { internalOf, metas } from "./kit";

/** Adds `FocusScope`, `viewport`, `activeNode`, `hasFocusable` and `isHidden`. */
export const focusScope: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  return {
    ...adapter,
    FocusScope: k.boxOf("scope") as HostAdapter["FocusScope"],
    viewport: () => k.viewport(),
    activeNode: () => k.active(),
    isHidden: (node) => !!(node as Node)._hidden,
    hasFocusable: (node) => {
      const n = node as Node;
      return metas.get(n)?.kind === "overlay" ? n.children.some(k.canTakeFocus) : k.canTakeFocus(n);
    },
  };
};
