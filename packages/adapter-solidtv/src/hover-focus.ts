// The hover-focus extension: the mouse (or a TV remote's pointer) gives the focus to the control it moves
// over, where that control shows: no list scrolls for it, not even one that cuts it. Only a real move
// does: a resting pointer never takes the focus back from the arrows. Opt-in, off by default (hover and
// focus stay apart without it): `createRendererWith([hoverFocus], options, target)`, from
// `@tv-ui/adapter-solidtv/hover-focus`. Without a pointer (`usePointer`), nothing of it runs.
import { Config, activeElement, type ElementNode } from "@solidtv/solid";
import { createHoverFocus, isEditingText, takesHoverFocus, type HostAdapterExtension } from "@tv-ui/base";
import { inTopLayer } from "./layer";
import { appSelected } from "./list-hooks";
import { focusableAt, pointerExtension } from "./pointer-extension";
import { focusNode } from "./press";

/**
 * Gives `node` the focus as a click does, with no list scrolled. The reveal brings a click's item into
 * view in a list whose `selected` the app sets, since the press chooses there; hovering chooses nothing,
 * so until the reveal has heard of this focus (in this task's microtasks) those lists are as any other.
 */
function focusInPlace(node: ElementNode): void {
  const lists: ElementNode[] = [];
  for (let list = node.parent; list; list = list.parent) if (appSelected.delete(list)) lists.push(list);
  focusNode(node);
  if (lists.length) setTimeout(() => lists.forEach((list) => appSelected.add(list)));
}

/**
 * Makes the pointer focus what it moves over: a mouse, or a TV's pointer remote. The next arrow goes on
 * from there. It focuses the enabled control under the pointer, at most once per `usePointer`'s
 * `throttle`, and scrolls nothing. It leaves the focus alone over no control, while a button is held, under an
 * open menu, and while text is being typed (the on-screen keyboard would close).
 */
export const hoverFocus: HostAdapterExtension = pointerExtension((root, options) => {
  const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;
  const pointer = createHoverFocus<MouseEvent>(
    (e) => {
      const hit = focusableAt(root, e.clientX, e.clientY, options.respectClipping ?? false);
      if (!hit || hit.node === activeElement() || !takesHoverFocus(hit.props) || isEditingText()) return;
      if (inTopLayer(hit.node, e.clientX / ratio(), e.clientY / ratio())) focusInPlace(hit.node);
    },
    () => options.throttle ?? 100,
  );
  const onMove = (e: MouseEvent) => {
    // A held button is a drag: the press layer's.
    if (e.buttons || options.ignoreTarget?.(e.target)) pointer.rest();
    else pointer.move(e);
  };
  const listeners: [string, EventListener][] = [
    ["mousemove", onMove as EventListener],
    ["mousedown", pointer.rest],
    ["keydown", pointer.rest],
  ];
  for (const [type, fn] of listeners) window.addEventListener(type, fn, { capture: true, passive: true });
  return () => {
    pointer.rest();
    for (const [type, fn] of listeners) window.removeEventListener(type, fn, true);
  };
});
