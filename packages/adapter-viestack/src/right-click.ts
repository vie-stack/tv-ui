// The right-click extension: a secondary press (a right click) reaches the kit Focusable under the
// pointer as `onContextMenu`; when it takes it, the browser's own menu is not shown. As under
// adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [rightClick] })`, from
// `@tv-ui/adapter-viestack/right-click`.
import type { FocusableProps, HostAdapterExtension } from "@tv-ui/base";
import { call, internalOf, metas } from "./kit";

/** A `contextmenu` this soon after a touch is the touch's (a phone's long press). */
const AFTER_TOUCH = 1000;

export const rightClick: HostAdapterExtension = (adapter) => {
  // Once: the `links` extension applies it too.
  if ((adapter as { rightClick?: true }).rightClick) return adapter;
  const k = internalOf(adapter);
  let lastTouch = -Infinity;
  k.addLayer({
    order: 10,
    down(p) {
      if (p.type === "touch") lastTouch = Date.now();
    },
    menu(p) {
      if (Date.now() - lastTouch < AFTER_TOUCH) return;
      const node = k.pressableAt(p.x, p.y);
      const props = node ? (metas.get(node)?.props as FocusableProps) : undefined;
      if (!node || !props?.onContextMenu) return;
      if (k.focused() !== node) k.focusNode(node, "none");
      return call(() => props.onContextMenu!(k.eventAt(node, p, 1))) === true;
    },
  });
  return { ...adapter, rightClick: true } as typeof adapter;
};
