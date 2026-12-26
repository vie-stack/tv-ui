// What the pointer extensions (./right-click, ./hover) share: running while the pointer is on, and
// finding the kit Focusable under a point that has a given handler.
import { createEffect, getOwner, onCleanup, runWithOwner } from "solid-js";
import { Config, rootNode, type ElementNode } from "@solidtv/solid";
import type { FocusableProps, HostAdapter, HostAdapterExtension, HostPointerEvent, PointerOptions } from "@tv-ui/base";
import { hitPath, pressTarget } from "./press";

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

/** The innermost kit Focusable under a client point, when it is enabled and has `handler` (any without one); the event in its coordinates. */
export function focusableAt(root: ElementNode, clientX: number, clientY: number, respectClipping: boolean, handler?: keyof FocusableProps) {
  const x = clientX / ratio();
  const y = clientY / ratio();
  const path = hitPath(root, x, y, respectClipping);
  for (let i = path.length - 1; i >= 0; i--) {
    const node = path[i]!;
    const props = pressTarget(node)?.props;
    if (props) {
      if ((handler && !props[handler]) || props.disabled) return undefined;
      const event: HostPointerEvent = {
        x: x - ((node.lng.absX as number) || 0),
        y: y - ((node.lng.absY as number) || 0),
        clicks: 0,
        shift: false,
        pointerType: "mouse",
      };
      return { node, props, event };
    }
    if (node.onEnter || node.onMouseClick) return undefined;
  }
  return undefined;
}

/**
 * An extension that adds window listeners to the adapter's pointer: `listen(root, options)` runs
 * while `usePointer`'s `enabled` is on, and the cleanup it returns when it turns off. With `first`,
 * its listeners go on before the pointer's own, so they hear each event first (a click it takes).
 */
export function pointerExtension(listen: (root: ElementNode, options: PointerOptions) => () => void, first = false): HostAdapterExtension {
  return (adapter: HostAdapter) => ({
    ...adapter,
    usePointer(options) {
      if (!first) adapter.usePointer(options);
      const start = () => listen((options.root as ElementNode | undefined) ?? rootNode, options);
      const enabled = options.enabled ?? true;
      if (typeof enabled !== "function") {
        if (enabled) onCleanup(start());
        if (first) adapter.usePointer(options);
        return;
      }
      const owner = getOwner();
      createEffect(enabled, (on) => (on ? runWithOwner(owner, start) : undefined));
      if (first) adapter.usePointer(options);
    },
  });
}
