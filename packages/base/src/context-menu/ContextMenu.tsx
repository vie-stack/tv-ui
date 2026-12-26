import { Show, createMemo, createSignal, flush, onCleanup, omit, untrack, type Element } from "solid-js";
import { globalScope } from "@tv-ui/core";
import { Overlay, useActiveNode, useHost, useViewport, type HostNode, type HostRightClick, type OmitProps } from "../host";
import { Menu, type MenuControl, type MenuEntry, type MenuProps } from "../menu";

/** What was right-clicked: the point on the stage, the focusable under it and that focusable's `href`. */
export type ContextMenuTarget = Pick<HostRightClick, "x" | "y" | "node" | "href">;

export interface ContextMenuProps
  extends OmitProps<MenuProps, "items" | "open" | "onClose" | "anchor" | "x" | "y" | "placement" | "offset" | "restoreFocus" | "control"> {
  /**
   * The entries for what was right-clicked: the page's, and more for a link (`target.href`). Read where
   * they draw, so a label follows the app's language while the menu is open. An empty list shows no
   * menu: the browser's own opens.
   */
  items: (target: ContextMenuTarget) => readonly MenuEntry[];
}

/** How far the wheel turns before the menu closes, in CSS pixels: two fingers put down for a right click move a trackpad's a little. */
const WHEEL_SLOP = 24;

/** The page's wheel and resize while the menu is open: either closes it. */
function CloseOnMove(props: { close: () => void }): Element {
  const page = globalScope as unknown as Partial<EventTarget>;
  let turned = 0;
  const close = () => props.close();
  const onWheel = (e: Event) => {
    const { deltaX, deltaY, deltaMode } = e as WheelEvent;
    // A wheel that counts in lines or pages moves far more than the slop in one step.
    turned += deltaMode ? WHEEL_SLOP : Math.abs(deltaX) + Math.abs(deltaY);
    if (turned >= WHEEL_SLOP) close();
  };
  page.addEventListener?.("wheel", onWheel, { capture: true, passive: true });
  page.addEventListener?.("resize", close);
  onCleanup(() => {
    page.removeEventListener?.("wheel", onWheel, { capture: true });
    page.removeEventListener?.("resize", close);
  });
  return undefined;
}

/**
 * The app's own menu on a right click, in place of the browser's. Put one in the app, beside its
 * screens: a right click anywhere on the stage opens it at the pointer, with the entries `items` gives
 * for what is under it, unless a focusable there has a menu of its own (`onContextMenu`). It is a
 * {@link Menu}: it takes the focus and gives it back where it was, moving no list. A click outside it
 * (which presses nothing there), Back, Escape, the wheel and a resize close it; a right click elsewhere
 * opens it there. Needs the adapter's `overlay` and `rightClick` extensions and a running pointer;
 * without them nothing is drawn, and the browser's menu opens.
 */
export function ContextMenu(props: ContextMenuProps): Element {
  const host = useHost();
  const viewport = useViewport();
  const [target, setTarget] = createSignal<HostRightClick | null>(null);
  const activeNode = useActiveNode();
  let menu: MenuControl | undefined;
  // What had the focus before the menu: kept when a right click elsewhere moves the menu there.
  let from: HostNode | undefined;
  const stop =
    host.Overlay &&
    host.onRightClick?.((e) => {
      if (menu) {
        const b = menu.bounds();
        // On the menu itself: nothing, and not the browser's menu over it.
        if (e.x >= b.x && e.x < b.x + b.width && e.y >= b.y && e.y < b.y + b.height) return true;
        const kept = from;
        menu.close();
        flush();
        from = kept;
        const taken = e.retry();
        if (!menu) from = undefined;
        return taken;
      }
      if (!untrack(() => props.items(e)).length) return false;
      from ??= untrack(activeNode) ?? undefined;
      setTarget(() => e);
      flush();
      return true;
    });
  onCleanup(() => stop?.());
  const rest = omit(props, "items");
  return (
    <Show when={target()} keyed>
      {(at) => {
        const items = createMemo(() => props.items(at));
        return (
          <>
            {/* Over the whole stage, under the menu: the click that closes it presses nothing behind it
                (the same anchor, so it goes on the stage before the menu). */}
            <Overlay anchor={from} x={0} y={0} width={viewport().width} height={viewport().height} />
            <Menu
              {...rest}
              open
              anchor={from}
              items={items()}
              x={at.x}
              y={at.y}
              offset={0}
              control={(c) => (menu = c)}
              onClose={() => {
                menu = from = undefined;
                setTarget(null);
              }}
            />
            <CloseOnMove close={() => menu?.close()} />
          </>
        );
      }}
    </Show>
  );
}
