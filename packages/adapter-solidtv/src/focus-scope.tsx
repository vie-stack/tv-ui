/** @jsxImportSource @solidtv/solid */
// The focus-scope extension: what dialogs, sheets, popovers, tooltips and notifications need on top
// of the overlay: a box that hears the keys its focused nodes leave (Back closes a layer) and keeps
// the arrows in, the stage's size, and the focused node (to give focus back). It also gives the kit's
// tree (`parentNode`, `childNodes`) and the instant focus an app's focus memory uses. Opt-in:
// `createRendererWith([overlay, focusScope], options, target)`, from
// `@tv-ui/adapter-solidtv/focus-scope`.
import { omit, runWithOwner, type Element } from "solid-js";
import { ElementNode, activeElement } from "@solidtv/solid";
import type { FocusOptions, FocusScopeProps, HostAdapterExtension } from "@tv-ui/base";
import { Box, boxForwardFocus, firstFocusable } from "./host";
import { toHostKey, type KeyLike } from "./text";
import { viewport } from "./viewport";
import { instantly } from "./instant";
import { listHooks } from "./list-hooks";
import { SCOPE } from "./held-edge";

export { viewport };

const ARROWS = new Set(["Left", "Right", "Up", "Down"]);

/**
 * A box that holds focus for a layer: the focus manager bubbles a key up the focus path, so its
 * `onKeyPress` hears every key the nodes inside it left, and with `trap` it keeps the arrows (a
 * list at its end would otherwise hand them on). Focus entering or leaving it reaches
 * `onFocusChanged`, as on every node of the focus path.
 */
export function FocusScope(props: FocusScopeProps): Element {
  const rest = omit(props, "trap", "onKeyDown", "onFocusWithin", "onKeyPress", "onFocusChanged");
  const onKeyPress = Object.assign(
    function (this: ElementNode, e: unknown, mapped?: string, ...args: unknown[]) {
      if ((props.onKeyPress as Function | undefined)?.call(this, e, mapped, ...args)) return true;
      if (props.onKeyDown && e && runWithOwner(null, () => props.onKeyDown!(toHostKey(e as KeyLike))) === true) {
        (e as { preventDefault?: () => void }).preventDefault?.();
        return true;
      }
      if (listHooks.key?.(this, e as object, mapped)) return true;
      return !!props.trap && ARROWS.has(mapped ?? "");
    },
    // Where a part of the screen begins: a held arrow at a list's end inside stops here.
    { [SCOPE]: () => !!props.trap },
  );
  return (
    <Box
      {...rest}
      onKeyPress={onKeyPress}
      onFocusChanged={function (this: ElementNode, hasFocus: boolean, ...args: unknown[]) {
        (props.onFocusChanged as Function | undefined)?.call(this, hasFocus, ...args);
        if (props.onFocusWithin) runWithOwner(null, () => props.onFocusWithin!(hasFocus));
      }}
    />
  );
}

/**
 * The focused node, or null. A node taken off the stage (its card went while focused) keeps
 * `activeElement` until something else takes the focus, but no longer has it: null then.
 */
export const activeNode = () => {
  const node = activeElement();
  for (let n = node; n?.parent; n = n.parent) if (!n.parent.children.includes(n)) return null;
  return node ?? null;
};

/** Whether focusing the node lands on a focusable: the node itself (a Focusable, a list), or one inside a box. */
export function hasFocusable(node: unknown): boolean {
  const n = node as ElementNode;
  if (n.skipFocus) return false;
  if (n.forwardFocus === boxForwardFocus) return !!firstFocusable(n);
  return !!(n.onEnter || n.forwardFocus !== undefined);
}

/** The node above `node`: @solidtv/solid's tree is the kit's. */
export const parentNode = (node: unknown) => (node as ElementNode).parent ?? null;

/** Whether the node itself is hidden (`hidden`). */
export const isHidden = (node: unknown) => !!(node as ElementNode).hidden;

/** The nodes under `node`, in order. */
export const childNodes = (node: unknown) => (node as ElementNode).children as readonly ElementNode[];

/**
 * Moves the focus; with `instant`, at once: no transition runs, and the reveal (when the app has it)
 * places the lists around the node at once too, now and when they lay out. With `scroll: false`, as a
 * click's focus: no list around it moves.
 */
export function focus(node: unknown, options?: FocusOptions): void {
  const n = node as ElementNode;
  // `scroll: false` gives the focus as a click does: the lists around it stay where they are.
  if (options?.scroll === false) listHooks.pointerFocus?.(n);
  if (!options?.instant) return n.setFocus();
  instantly(() => {
    listHooks.instant?.(n);
    n.setFocus();
  });
}

/** Adds `FocusScope`, `viewport`, `activeNode`, `hasFocusable`, `parentNode`, `childNodes`, `isHidden`, and `focus` with `instant`. */
export const focusScope: HostAdapterExtension = (adapter) => ({ ...adapter, FocusScope, viewport, activeNode, hasFocusable, parentNode, childNodes, isHidden, focus });
