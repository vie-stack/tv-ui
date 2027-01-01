/** @jsxImportSource @solidtv/solid */
import { createRenderEffect, omit, runWithOwner, untrack, type Element } from "solid-js";
import { Config, ElementNode, isFocused } from "@solidtv/solid";
import { Column, Row, VirtualColumn, VirtualRow } from "@solidtv/solid/primitives";
import { watchKeyHold, type BoxProps, type FocusableProps, type ListProps, type TextProps, type VirtualListProps } from "@tv-ui/base";
import { AXIS, OWN, heldStop } from "./held-edge";
import { placeChildren, restyle, toNodeProps } from "./translate";
import { faceOf, toHostKey, type KeyLike } from "./text";
import { textHooks } from "./text-hooks";
import { modsOf, setPressTarget, takeOffered, type PressTarget } from "./press";
import { appSelected, listHooks, ownedAlong, ownerLists } from "./list-hooks";
import { globalScope, microtask } from "@tv-ui/core";

// A later state wins, as under every adapter: the press over the hover look, the focus look over both (a
// focused control keeps its focus fill and takes the press's fade), disabled over everything.
const STATE_ORDER: `$${string}`[] = ["$hover", "$active", "$focus", "$pressed", "$disabled"];

// The focus manager and the pointer call handlers under their owner, where Solid 2.0 refuses signal
// writes; app callbacks run with none, as an ordinary event handler runs.
const call = <A extends unknown[]>(fn: ((...args: A) => void) | undefined, ...args: A) => {
  if (fn) runWithOwner(null, () => fn(...args));
};

/**
 * Focus given to a box goes to the first focusable inside it (a Focusable, or a list, which hands it
 * on), as in the kit's other adapters: a List of boxes that each wrap a control moves between the
 * controls. A box with nothing focusable inside keeps the focus itself.
 */
export const boxForwardFocus = function (this: ElementNode): boolean {
  const target = firstFocusable(this);
  if (!target) return false;
  target.setFocus();
  return true;
};

export function firstFocusable(node: ElementNode): ElementNode | undefined {
  for (const child of node.children) {
    if (!(child instanceof ElementNode) || child.skipFocus) continue;
    if (child.forwardFocus === boxForwardFocus) {
      const inner = firstFocusable(child);
      if (inner) return inner;
    } else if (child.onEnter || child.forwardFocus !== undefined) return child;
  }
  return undefined;
}

/**
 * A size the kit changes is a layout change: @solidtv/solid lays a line of boxes out again when its
 * children are added or a text resizes, not when a child's width or height is written. So after the
 * first render, a change of either lays the parent's line out again. A style sheet that changes is
 * drawn by `restyle` (@solidtv/solid takes a node's style once). Returns the ref to put on the node.
 */
function relayoutOnResize(props: BoxProps): (node: ElementNode) => void {
  let node: ElementNode | undefined;
  if (untrack(() => "style" in props)) {
    let made = false;
    createRenderEffect(
      () => props.style,
      (sheet) => {
        // The first sheet is the node's own style.
        if (made && node) restyle(node, props, sheet);
        made = true;
      },
    );
  }
  createRenderEffect(
    () => `${props.width ?? props.style?.width},${props.height ?? props.style?.height}`,
    (size, previous) => {
      if (previous === undefined) return;
      // After the node has taken its new size (the props effects run in this same flush).
      microtask(() => {
        // A size that goes back to none is the children's again.
        if (size.includes("u") && node?.rendered && node.requiresLayout()) node.updateLayout();
        const parent = node?.parent;
        if (parent && parent.rendered && parent.requiresLayout()) parent.updateLayout();
      });
    },
  );
  return (n) => {
    node = n;
    if (typeof props.ref === "function") (props.ref as (n: ElementNode) => void)(n);
  };
}

/** A kit box as a @solidtv/solid `<view>`. */
export function Box(props: BoxProps): Element {
  const ref = relayoutOnResize(props);
  // Made once, outside the JSX: a spread call there runs again each time a prop changes.
  const native = toNodeProps(props, ["ref"]);
  return <view forwardFocus={boxForwardFocus} {...native} ref={ref} />;
}

/**
 * Keeps a list's `selected` on the child that holds the focus, however it got there (a hover deep
 * inside, a `useFocus`), so the next arrow moves on from there.
 */
function followFocus(this: ElementNode, hasFocus: boolean, focused: ElementNode | undefined): void {
  if (!hasFocus || !focused) return;
  let child: ElementNode | undefined = focused;
  while (child && child.parent !== this) child = child.parent;
  if (!child) return;
  const index = this.children.indexOf(child);
  if (index >= 0 && index !== this.selected) this.selected = index;
}

/**
 * Kit text as a @solidtv/solid `<text>`: `width` is the wrap width. With the `truncate` extension,
 * text cut by `maxLines` is cut by it (`textHooks.cut`) and the renderer gets lines that each fit.
 */
export function Text(props: TextProps): Element {
  const rest = omit(props as TextProps & { maxWidth?: number }, "width", "children", "truncate", "fontWeight", "fontFamily");
  return (
    <text
      {...(rest as object)}
      fontFamily={faceOf(props.fontFamily, props.fontWeight)}
      maxWidth={props.width} contain={props.width === undefined ? undefined : "width"}>
      {(textHooks.cut ? textHooks.cut(props) : props.children) as string}
    </text>
  );
}

/**
 * A focusable kit box: Enter, or a click from the pointer (./pointer), calls `onPress`; a press it takes in
 * `onPointerDown` is followed by `onPointerMove` and `onPointerUp` (see ./press). `disabled` sets
 * @solidtv/solid's `skipFocus` (Row, Column and Grid navigation skip it) and the `$disabled` state;
 * `label` is what the announcer reads. `onKeyDown` hears every key first, through the focus
 * manager's `onEnter` and `onKeyPress`; a key it consumes is default-prevented, so a hidden text
 * input (see ./text) does not take it as well.
 */
export function Focusable(props: FocusableProps): Element {
  const rest = omit(
    props,
    "onPress",
    "disabled",
    "label",
    "onFocusChange",
    "onKeyDown",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "states",
    "onMouseClick",
    "onEnter",
    "onKeyPress",
    "onFocusChanged",
    "cursor",
    "ref",
  );
  const press = () => {
    if (!props.disabled) call(props.onPress);
  };
  const keyDown = (e: unknown): boolean => {
    const handler = props.onKeyDown;
    if (!handler || props.disabled || !e) return false;
    const handled = runWithOwner(null, () => handler(toHostKey(e as KeyLike))) === true;
    if (handled) (e as { preventDefault?: () => void }).preventDefault?.();
    return handled;
  };
  // Presses, drags and releases from the pointer layer (./press), in the node's own coordinates.
  const presses: PressTarget = {
    enabled: () => !!props.onPointerDown && !props.disabled,
    down: (e) => runWithOwner(null, () => props.onPointerDown?.(e)) === true,
    move: (e) => runWithOwner(null, () => props.onPointerMove?.(e)) === true,
    up: (e) => void runWithOwner(null, () => props.onPointerUp?.(e)),
    props,
  };
  const relayout = relayoutOnResize(props);
  const native = toNodeProps(rest);
  const ref = (node: ElementNode) => {
    setPressTarget(node, presses);
    relayout(node);
  };
  return (
    <view
      {...native}
      ref={ref}
      skipFocus={!!props.disabled}
      announce={props.label}
      states={{ ...props.states, $disabled: !!props.disabled }}
      stateOrder={STATE_ORDER}
      onEnter={function (this: ElementNode, ...args: unknown[]) {
        // A handler of the app's own (a @solidtv/solid prop) runs first and may consume Enter.
        if ((props.onEnter as Function | undefined)?.apply(this, args)) return true;
        if (keyDown(args[0]) || listHooks.key?.(this, args[0] as object, "Enter")) return true;
        press();
        return true;
      }}
      // The focus manager's fallback for every key without a handler of its own on this node.
      onKeyPress={function (this: ElementNode, ...args: unknown[]) {
        if ((props.onKeyPress as Function | undefined)?.apply(this, args)) return true;
        return keyDown(args[0]) || !!listHooks.key?.(this, args[0] as object, args[1] as string);
      }}
      // The pointer (./pointer, or an app's own useMouse) calls this for a click on the node. Pressing
      // here, not through a synthetic Enter a tick later, keeps a click synchronous.
      onMouseClick={function (this: ElementNode, event, node) {
        props.onMouseClick?.call(this, event, node);
        if (props.disabled) return;
        if (!isFocused(node)) {
          listHooks.pointerFocus?.(node);
          node.setFocus();
        }
        // A click whose press the pointer layer did not see (useMouse alone, without the kit's
        // usePointer): the press and its release, at once.
        if (props.onPointerDown && !takeOffered(node)) {
          // useMouse hit-tests in stage pixels: the client point over the stage's scale.
          const ratio = Config.rendererOptions?.deviceLogicalPixelRatio || 1;
          const mouse = event as MouseEvent;
          const at = {
            x: mouse.clientX / ratio - ((node.lng as { absX?: number }).absX ?? 0),
            y: mouse.clientY / ratio - ((node.lng as { absY?: number }).absY ?? 0),
            clicks: Math.max(1, Math.min(3, mouse.detail || 1)),
            ...modsOf(mouse),
            pointerType: "mouse" as const,
          };
          if (presses.down(at)) {
            presses.up(at);
            return;
          }
        }
        press();
      }}
      onFocusChanged={function (this: ElementNode, hasFocus, ...args) {
        props.onFocusChanged?.call(this, hasFocus, ...args);
        call(props.onFocusChange, hasFocus);
      }}
    />
  );
}

/**
 * @solidtv/solid's focus scrolling for a list, kept off (`scroll="none"`) while its children fit
 * where it shows: before the end of its clipping parent, else of the stage, from where the list
 * rests. Its first scroll (on layout, with `selected` above 0) puts the selected child at the start
 * even when nothing overflows, which slid a top nav whose selected tab is not the first. Runs just
 * before that scrolling, on layout and on each selection, so a list that grows past its viewport
 * scrolls again with its own `scroll`.
 *
 * It also sets where that scrolling stops (`endOffset`, the space it leaves between the list's box
 * and the stage's end), so the end mirrors the start: against the stage, the last child ends as far
 * before the stage's end as the list rests in from its start (a rail at the safe area ends at the
 * safe area); in a clipping parent, at the parent's end. Without it the list stopped two gaps before
 * the stage's end. `listView` in ./view reads the same end for the pointer: keep the two in step.
 */
function holdWhileFits(node: ElementNode, vertical: boolean, scroll: ListProps["scroll"]): void {
  const [axis, size, abs] = vertical ? (["y", "height", "absY"] as const) : (["x", "width", "absX"] as const);
  const last = node.children[node.children.length - 1] as ElementNode | undefined;
  const parent = node.parent;
  // The parent's place on the stage (the list's scrolling never moves it), and where the list rests in it.
  const from = ((parent?.lng[abs] as number) || 0);
  const at = from + ((node as { _initialPosition?: number })._initialPosition ?? node[axis] ?? 0);
  const root = (node.lng as { stage?: { root?: { w: number; h: number } } }).stage?.root;
  const stage = (vertical ? root?.h : root?.w) ?? (vertical ? 1080 : 1920);
  const end = parent?.clipping ? from + (parent[size] ?? 0) : stage;
  // How far its children reach in it (a flex list's last child reaches furthest).
  const content = last ? (last[axis] ?? 0) + (last[size] ?? 0) : 0;
  // A list as long as its rows inside one its owner moves (`scroll="none"`, a dialog's fitted body) is that list's to scroll.
  const next = at + content <= end + 0.5 || (content <= (node[size] ?? 0) + 0.5 && ownedAlong(node, vertical, content)) ? "none" : scroll;
  if (node.scroll !== next) node.scroll = next;
  // At its end it leaves its inset from where its view starts: the stage's start, or for a row its
  // clipping parent's (a row of tabs in a page that clips ends as far in as it starts).
  (node as { endOffset?: number }).endOffset = stage - end + Math.max(0, at - (parent?.clipping ? (vertical ? at : from) : 0)) + Math.max(0, content - (node[size] ?? 0));
}

/** A kit list as @solidtv/solid's `Row` (horizontal) or `Column` (vertical). */
export function List(props: ListProps): Element {
  listHooks.made?.();
  // Read once: a list is a Row or a Column for good.
  const vertical = untrack(() => props.orientation === "vertical");
  const rest = omit(props, "orientation", "onSelectedChange", "onSelectedChanged", "onFocusChanged", "ref");
  const native = toNodeProps(rest as BoxProps, [], vertical ? "column" : "row");
  const onSelectedChanged = function (this: ElementNode, index: number, ...args: unknown[]) {
    (props.onSelectedChanged as Function | undefined)?.call(this, index, ...args);
    call(props.onSelectedChange, index);
    holdWhileFits(this, vertical, props.scroll);
    // After @solidtv/solid's scrolling, which runs next: the grids that create rows near the view hear it.
    listHooks.selected?.(this);
  };
  const onLayout = function (this: ElementNode, node: ElementNode, ...args: unknown[]) {
    // The kit's onLayout, as toNodeProps translated it.
    ((native as { onLayout?: Function }).onLayout)?.call(this, node, ...args);
    holdWhileFits(node, vertical, props.scroll);
    // Its children now know where they are: those with a kit onLayout hear it.
    placeChildren(node);
    listHooks.laidOut?.(node);
  };
  const onFocusChanged = function (this: ElementNode, hasFocus: boolean, focused: ElementNode | undefined, ...args: unknown[]) {
    (props.onFocusChanged as Function | undefined)?.call(this, hasFocus, focused, ...args);
    followFocus.call(this, hasFocus, focused);
  };
  const relayout = relayoutOnResize(props as BoxProps);
  const sets = untrack(() => props.selected !== undefined);
  const ref = (node: ElementNode) => {
    if (sets) appSelected.add(node);
    (node as unknown as Record<string, unknown>)[AXIS] = vertical ? "v" : "h";
    (node as unknown as Record<string, unknown>)[OWN] = native;
    if (untrack(() => props.scroll) === "none") ownerLists.add(node);
    relayout(node);
  };
  // A held arrow at the list's end stops there when the way on leaves this part of the screen; the
  // app's own onLeft/onRight (onUp/onDown) still run first.
  const own = native as Record<string, Function | undefined>;
  const [backKey, forwardKey] = vertical ? ["onUp", "onDown"] : ["onLeft", "onRight"];
  const back = function (this: ElementNode, ...args: unknown[]) {
    return own[backKey!]?.apply(this, args) === true || heldStop(this, -1);
  };
  const forward = function (this: ElementNode, ...args: unknown[]) {
    return own[forwardKey!]?.apply(this, args) === true || heldStop(this, 1);
  };
  watchKeyHold(globalScope.window);
  return vertical ? (
    <Column {...native} ref={ref} onUp={back} onDown={forward} onLayout={onLayout} onSelectedChanged={onSelectedChanged} onFocusChanged={onFocusChanged} />
  ) : (
    <Row {...native} ref={ref} onLeft={back} onRight={forward} onLayout={onLayout} onSelectedChanged={onSelectedChanged} onFocusChanged={onFocusChanged} />
  );
}

/** A kit virtual list as @solidtv/solid's `VirtualRow` or `VirtualColumn`. */
export function VirtualList<T>(props: VirtualListProps<T>): Element {
  // Read once: a virtual list is a VirtualRow or a VirtualColumn for good.
  const vertical = untrack(() => props.orientation === "vertical");
  const rest = omit(props, "orientation", "onSelectedChange", "onSelectedChanged");
  const native = toNodeProps(rest as unknown as BoxProps) as unknown as Parameters<typeof VirtualRow<T>>[0];
  const onSelectedChanged = function (this: ElementNode, index: number, ...args: unknown[]) {
    (props.onSelectedChanged as Function | undefined)?.call(this, index, ...args);
    call(props.onSelectedChange, index);
    holdWhileFits(this, vertical, props.scroll);
  };
  return vertical ? (
    <VirtualColumn {...native} onSelectedChanged={onSelectedChanged} />
  ) : (
    <VirtualRow {...native} onSelectedChanged={onSelectedChanged} />
  );
}
