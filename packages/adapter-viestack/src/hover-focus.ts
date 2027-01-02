// The hover-focus extension: the mouse (or a TV remote's pointer) gives the focus to the control it moves
// over, where that control shows: no list scrolls for it, not even one that cuts it, as under
// adapter-solidtv. Only a real move does: a resting pointer never takes the focus back from the arrows.
// Opt-in, off by default (hover and focus stay apart without it): `render(app, renderer, { extensions:
// [hoverFocus] })`, from `@tv-ui/adapter-viestack/hover-focus`. Without a pointer (`usePointer`), nothing
// of it runs.
import type { Node } from "@js-stack/renderer";
import { createHoverFocus, isEditingText, takesHoverFocus, type FocusableProps, type HostAdapterExtension } from "@tv-ui/base";
import { internalOf, metas, onPointer, type StagePoint } from "./kit";

/**
 * Makes the pointer focus what it moves over: a mouse, or a TV's pointer remote. The next arrow goes on
 * from there. It focuses the enabled control under the pointer, at most once per `usePointer`'s
 * `throttle`, and scrolls nothing. It leaves the focus alone over no control, while a button is held, under an
 * open menu, and while text is being typed (the on-screen keyboard would close).
 */
export const hoverFocus: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  let throttle = 100;
  /** Whether an open menu (an overlay that holds the scroll) lies over the layer `node` is in. */
  const underMenu = (node: Node): boolean => {
    let layer = node;
    while (layer.parent && layer.parent !== k.overlayRoot) layer = layer.parent;
    const overlays = k.overlayRoot.children;
    return overlays.slice(overlays.indexOf(layer) + 1).some((o) => metas.get(o)?.props.holdScroll && !metas.get(o)?.props.inert);
  };
  /**
   * Gives `node` the focus as a click does, with no list scrolled. The reveal brings a click's item into
   * view in a list whose `selected` the app sets, since the press chooses there; hovering chooses nothing,
   * so the lists hold still while the focus moves.
   */
  const focusInPlace = (node: Node) => {
    const { setOffset } = k;
    k.setOffset = () => {};
    try {
      k.focusNode(node, "none");
    } finally {
      k.setOffset = setOffset;
    }
  };
  const pointer = createHoverFocus<StagePoint>(
    (p) => {
      const node = k.pressableAt(p.x, p.y);
      if (!node || node === k.focused() || !takesHoverFocus(metas.get(node)!.props as FocusableProps) || isEditingText()) return;
      if (!underMenu(node)) focusInPlace(node);
    },
    () => throttle,
  );
  k.addLayer({
    order: 0,
    move(p) {
      // A held button is a drag; a finger does not hover.
      if (p.buttons || p.type !== "mouse") pointer.rest();
      else pointer.move(p);
    },
    down: pointer.rest,
    leave: pointer.rest,
  });
  k.addKeyLayer(pointer.rest);
  onPointer(k, (options) => {
    throttle = options.throttle ?? 100;
    return pointer.rest;
  });
  return adapter;
};
