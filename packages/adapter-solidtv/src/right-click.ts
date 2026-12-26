// The right-click extension: a secondary press (a right click) reaches the kit Focusable under the
// pointer as `onContextMenu`, and one it does not take the adapter's `onRightClick` listeners (an app's
// ContextMenu); when either takes it, the browser's own menu is not shown. Opt-in:
// `createRendererWith([rightClick], options, target)`, from `@tv-ui/adapter-solidtv/right-click`.
import { runWithOwner } from "solid-js";
import { Config, isFocused, type ElementNode } from "@solidtv/solid";
import { focusableAt, pointerExtension } from "./pointer-extension";
import { modsOf } from "./press";
import { listHooks } from "./list-hooks";
import type { HostAdapterExtension, HostNode, HostRightClick, PointerOptions } from "@tv-ui/base";

/** Mouse events this soon after a touch are the touch's (a phone's long press sends `contextmenu`). */
const AFTER_TOUCH = 1000;

type Listeners = Set<(event: HostRightClick) => boolean | void>;

const listen = (listeners: Listeners) => (root: ElementNode, options: PointerOptions) => {
  let lastTouch = -Infinity;
  const onTouch = () => void (lastTouch = Date.now());
  const press = (e: MouseEvent): boolean => {
    const hit = focusableAt(root, e.clientX, e.clientY, options.respectClipping ?? false);
    if (hit?.props.onContextMenu) {
      if (!isFocused(hit.node)) {
        listHooks.pointerFocus?.(hit.node);
        hit.node.setFocus();
      }
      const event = { ...hit.event, clicks: 1, ...modsOf(e) };
      if (runWithOwner(null, () => hit.props.onContextMenu!(event)) === true) return true;
    }
    const ratio = Config.rendererOptions?.deviceLogicalPixelRatio || 1;
    const event: HostRightClick = {
      x: e.clientX / ratio,
      y: e.clientY / ratio,
      node: (hit?.node ?? null) as HostNode | null,
      href: hit?.props.href,
      retry: () => press(e),
    };
    for (const listener of [...listeners]) if (runWithOwner(null, () => listener(event)) === true) return true;
    return false;
  };
  const onContextMenu = (e: MouseEvent) => {
    if (Date.now() - lastTouch < AFTER_TOUCH || options.ignoreTarget?.(e.target)) return;
    if (press(e)) e.preventDefault();
  };
  window.addEventListener("touchstart", onTouch, { capture: true, passive: true });
  window.addEventListener("contextmenu", onContextMenu as EventListener, true);
  return () => {
    window.removeEventListener("touchstart", onTouch, true);
    window.removeEventListener("contextmenu", onContextMenu as EventListener, true);
  };
};

/** The extension. Applied once: the `links` extension applies it too. */
export const rightClick: HostAdapterExtension = (adapter) => {
  if (adapter.onRightClick) return adapter;
  const listeners: Listeners = new Set();
  return {
    ...pointerExtension(listen(listeners))(adapter),
    onRightClick(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
};
