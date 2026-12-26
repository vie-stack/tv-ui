// The right-click extension: a secondary press (a right click) reaches the kit Focusable under the
// pointer as `onContextMenu`, and one it does not take the adapter's `onRightClick` listeners (an app's
// ContextMenu); when either takes it, the browser's own menu is not shown. As under
// adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [rightClick] })`, from
// `@tv-ui/adapter-viestack/right-click`.
import type { FocusableProps, HostAdapterExtension, HostNode, HostRightClick } from "@tv-ui/base";
import { call, internalOf, metas, type StagePoint } from "./kit";

/** A `contextmenu` this soon after a touch is the touch's (a phone's long press). */
const AFTER_TOUCH = 1000;

export const rightClick: HostAdapterExtension = (adapter) => {
  // Once: the `links` extension applies it too.
  if (adapter.onRightClick) return adapter;
  const k = internalOf(adapter);
  const listeners = new Set<(event: HostRightClick) => boolean | void>();
  let lastTouch = -Infinity;
  const press = (p: StagePoint): boolean => {
    const node = k.pressableAt(p.x, p.y);
    const props = node ? (metas.get(node)?.props as FocusableProps) : undefined;
    if (node && props?.onContextMenu) {
      if (k.focused() !== node) k.focusNode(node, "none");
      if (call(() => props.onContextMenu!(k.eventAt(node, p, 1))) === true) return true;
    }
    const event: HostRightClick = { x: p.x, y: p.y, node: node as HostNode | null, href: props?.href, retry: () => press(p) };
    for (const listener of [...listeners]) if (call(() => listener(event)) === true) return true;
    return false;
  };
  k.addLayer({
    order: 10,
    down(p) {
      if (p.type === "touch") lastTouch = Date.now();
    },
    menu(p) {
      if (Date.now() - lastTouch >= AFTER_TOUCH && press(p)) {
        // On a Mac, Ctrl and a click: the main button went down first, and its release is no click.
        k.dispatch("up", p, true);
        return true;
      }
    },
  });
  return {
    ...adapter,
    onRightClick(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
};
