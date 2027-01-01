// What every overlay component shares: its open state, its enter and exit timing, and the layer it
// draws in (a scrim, a focus scope that hears Back and keeps the arrows in, focus taken on open and
// given back on close). Opt-in: imported by the overlay components only, so an app without one ships
// none of it.
import {
  createContext,
  createEffect,
  createSignal,
  flush,
  onCleanup,
  omit,
  untrack,
  useContext,
  type Accessor,
  type Element,
} from "solid-js";
import { disclosureState, type CloseReason, type Disclosure, type DisclosureProps } from "@tv-ui/core/overlay";
import type { Color } from "@tv-ui/core";
import { type OmitProps,
  Box,
  FocusScope,
  Overlay,
  backTo,
  focusFallback,
  focusPath,
  holdFocus,
  takesFocus,
  stillShown,
  useActiveNode,
  useAnnounce,
  useHost,
  useFocus,
  useViewport,
  type FocusScopeProps,
  type HostKeyEvent,
  type HostNode,
  type Motion,
} from "../host";
import { microtask } from "@tv-ui/core";

export type { CloseReason, DisclosureProps, Side, Align, SheetSide, Rect, Size, Placement } from "@tv-ui/core/overlay";

/** Open state from `open`, `defaultOpen` and `onOpenChange` (see {@link DisclosureProps}). */
export function createDisclosure(props: DisclosureProps): Disclosure {
  const [own, setOwn] = createSignal(untrack(() => !!props.defaultOpen));
  return disclosureState(props, { get: own, set: (v) => setOwn(v) });
}

export interface Presence {
  /** Whether it is in the tree: from the moment it opens to the end of its exit. */
  mounted: Accessor<boolean>;
  /** Whether it shows: false while it enters (one tick) and from the moment it starts closing. */
  shown: Accessor<boolean>;
}

/**
 * Enter and exit timing for an overlay. It mounts as soon as `open` turns on and shows a tick later,
 * so a transition on its alpha or position runs; it stays mounted `duration` milliseconds after
 * `open` turns off, for the exit. With a duration of 0 it shows and goes at once.
 */
export function createPresence(open: Accessor<boolean>, duration: Accessor<number>): Presence {
  const initial = untrack(open);
  const [mounted, setMounted] = createSignal(initial);
  const [shown, setShown] = createSignal(initial);
  let timer: ReturnType<typeof setTimeout> | undefined;
  createEffect(open, (on, previous) => {
    if (previous === undefined) return;
    clearTimeout(timer);
    const ms = untrack(duration);
    if (on) {
      setMounted(true);
      if (ms > 0) timer = setTimeout(() => setShown(true), 16);
      else setShown(true);
    } else {
      setShown(false);
      if (ms > 0) timer = setTimeout(() => setMounted(false), ms);
      else setMounted(false);
    }
  });
  onCleanup(() => clearTimeout(timer));
  return { mounted, shown };
}

/** What an overlay's content can do: close it. */
export interface OverlayControl {
  /** Closes the overlay around it (the dialog, the sheet, the popover). Default reason `"close"`. */
  close(reason?: CloseReason): void;
  /**
   * Set on a dialog or a sheet with drag to close: called in a panel's setup, it gives the ref for
   * the panel's title region (the header's box), which then drags it too. Absent otherwise.
   */
  grip?: () => ((node: HostNode) => void) | undefined;
  /**
   * Set on a dialog and a sheet: the most height their content may take, in stage pixels: the panel's
   * own limit (the stage less the dialog's `margin`, a sheet's depth) less its padding and the drag
   * pill's strip. A styled panel fits its body in what its header and footer leave of it, and scrolls
   * the body past that. Absent elsewhere (a popover).
   */
  room?: () => number;
}

const OverlayContext = createContext<OverlayControl | null>(null);

/**
 * The first host node an element made (a trigger's button, or the box around it), to give focus to.
 * Focus given to a box goes to the first focusable inside it.
 */
export function firstHostNode(element: Element): HostNode | undefined {
  if (Array.isArray(element)) {
    for (const item of element as unknown[]) {
      const node = firstHostNode(item as Element);
      if (node) return node;
    }
    return undefined;
  }
  return typeof element === "object" && element !== null ? (element as HostNode) : undefined;
}

/** Gives `control` to everything below it: what {@link useOverlay} returns. */
export function OverlayProvider(props: { control: OverlayControl; children?: Element }) {
  return <OverlayContext value={props.control}>{props.children}</OverlayContext>;
}

/** The nearest overlay's control, or null outside one. */
export const overlayControl = (): OverlayControl | null => useContext(OverlayContext);

/**
 * The nearest overlay's control, for a button inside a dialog, a sheet or a popover that closes it.
 * Throws outside one.
 */
export function useOverlay(): OverlayControl {
  const control = useContext(OverlayContext);
  if (!control) throw new Error("useOverlay: not inside a Dialog, AlertDialog, Sheet or Popover");
  return control;
}

/**
 * Whether a key closes a layer: the remote's Back, Escape, or Backspace, as the app's frame goes back
 * on them (a field that is editing keeps Backspace: it takes the key before the layer hears it).
 */
export const isBackKey = (e: HostKeyEvent) => e.key === "Back" || e.key === "Escape" || e.key === "Backspace";

export interface LayerProps extends OmitProps<FocusScopeProps, "x" | "y" | "width" | "height" | "onKeyDown"> {
  /** The panel's place and size on the stage. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The panel's height follows its content (a column grows with it); `height` is then only the pointer's area. */
  autoHeight?: boolean;
  /** Moves the panel inside its area: where a slide starts from. Give `transition` an `x` or a `y` to animate it. */
  offset?: { x?: number; y?: number };
  /**
   * A full-stage fill under the panel that keeps the pointer from the app: a press, a hover, a drag, the
   * wheel or a finger over it reaches nothing behind it, from the moment the layer opens to the end of
   * its exit (`#00000000` for a modal layer that does not dim). None when unset: the layer is not modal.
   */
  scrim?: Color;
  /** The scrim's opacity, for a fade. Default 1. */
  scrimAlpha?: number;
  /** The scrim's transition. */
  scrimTransition?: Motion;
  /**
   * False while the layer leaves (its exit runs): focus has gone back and the panel lets the pointer
   * through (the scrim, when there is one, still holds it until it is gone). Default `true`.
   */
  active?: boolean;
  /** Called for Back or Escape left over inside it; the key is consumed. Without it, the key goes on. */
  onBack?: () => void;
  /** Called for a press outside the panel (on the scrim, or anywhere else). */
  onPressOutside?: () => void;
  /** Called for a key left over inside the panel, after Back. Return `true` to consume it. */
  onKeyDown?: (event: HostKeyEvent) => boolean | void;
  /**
   * Takes focus when it opens: `true` its first focusable (itself when it has none), a function the
   * node it returns. Not when a node inside already took it. Default `true`.
   */
  autofocus?: boolean | (() => HostNode | null | undefined);
  /**
   * Gives focus back to the node that had it when the layer opened, once it closes, where it shows: no
   * list moves (`focus(node, { scroll: false })`), so a page the wheel or a finger scrolled before the
   * layer opened stays where it was. When that node is gone or hidden by then (a setting the layer changed
   * made its row again), `returnFocusTo`'s node takes it, else the nearest focusable still shown where the
   * opener was (`focusFallback`: the same row or list, then the parts around it, up to the screen's
   * first): the focus never lands on nothing. Default `true`.
   */
  restoreFocus?: boolean;
  /**
   * Where focus goes back to when nothing had focus as the layer opened (one opened with the screen,
   * `defaultOpen`, before anything took focus), or when the node that had it is gone or hidden as it
   * closes. Dialog, AlertDialog and Sheet give their trigger, Popover its anchor or trigger. Without
   * either, focus goes to the nearest focusable still shown where the opener was.
   */
  returnFocusTo?: () => HostNode | null | undefined;
  /** Stacking among overlays (see {@link OverlayProps.layer}). */
  layer?: number;
  /** The pointer passes through it: it never takes a press. */
  inert?: boolean;
  /** The pointer scrolls no list behind it, wherever it is (see {@link OverlayProps.holdScroll}). */
  holdScroll?: boolean;
  /** Spoken when it opens. */
  announce?: string;
  /** Speak `announce` at once, stopping what is being said (an alert). Default `false`. */
  urgent?: boolean;
}

// Active overlay layers notify passive hints (Tooltip) when a layer opens, so tooltips hide
// immediately instead of lingering behind or over a dialog, sheet, popover or menu.
const layerListeners = new Set<() => void>();

/** Subscribes to any modal/overlay {@link Layer} becoming active. Returns the unsubscribe function. */
export function onLayerOpen(fn: () => void): () => void {
  layerListeners.add(fn);
  return () => layerListeners.delete(fn);
}

const notifyLayerOpen = () => {
  untrack(() => {
    for (const fn of [...layerListeners]) fn();
  });
};

/**
 * One overlay panel above the app: optionally a scrim under it, then a {@link FocusScope} at stage
 * coordinates holding the content. Dialog, AlertDialog, Sheet and Popover are built on it; build
 * your own overlay on it too. It takes focus when it opens, keeps the arrows inside with `trap`,
 * closes on Back through `onBack`, and gives focus back when it closes.
 */
export function Layer(props: LayerProps): Element {
  const focus = useFocus();
  const host = useHost();
  const activeNode = useActiveNode();
  const viewport = useViewport();
  const announce = useAnnounce();
  let opener = untrack(activeNode);
  // Where the opener sat, read now: once it is gone (a setting the layer changed made its row again), the
  // focus goes back to the nearest part of the screen still there.
  let path = opener ? focusPath(host, opener) : undefined;
  let scope: HostNode | undefined;
  let within = false;
  let restored = false;
  const active = () => props.active ?? true;

  const restore = () => {
    if (restored || !within || props.restoreFocus === false) return;
    if (!opener && !props.returnFocusTo) return;
    restored = true;
    microtask(() => {
      if (!restored) return;
      const root = path?.nodes[path.nodes.length - 1];
      // The opener goes back to where it shows, and no list moves: the page stays where the user left it
      // (scrolled by the wheel or a finger while the opener stayed focused), as nothing behind a layer
      // scrolls while it is open. Unless what is behind it changed meanwhile and took the opener elsewhere.
      if (opener && takesFocus(host, opener) && (!root || stillShown(host, opener, root))) return focus(opener, backTo(host, path));
      // Gone, or nothing had focus: the `returnFocusTo` node (a dialog's trigger), brought into view, then
      // the nearest focusable still shown where the opener was, up to the screen's first.
      const back = props.returnFocusTo?.();
      if (back && takesFocus(host, back) && (!root || stillShown(host, back, root))) return focus(back);
      // A layer that opened in the same update (a dialog that gives way to a sheet) takes its own focus first.
      const way = path;
      if (way)
        microtask(() =>
          microtask(() => {
            flush();
            if (activeNode() && !within) return;
            const near = focusFallback(host, way);
            if (near) focus(near);
          }),
        );
    });
  };
  // One that keeps the arrows in keeps the focus too, whatever happens behind it or in it.
  holdFocus(host, () => active() && !!props.trap, () => scope);
  createEffect(active, (on, previous) => {
    if (on) {
      notifyLayerOpen();
      if (previous !== false) return;
      // Opened again while it was still leaving: the same nodes stay, so it takes the focus as it did when they were made.
      restored = false;
      if (!within) {
        opener = untrack(activeNode);
        path = opener ? focusPath(host, opener) : undefined;
      }
      onMount();
    } else if (previous !== undefined) restore();
  });
  onCleanup(restore);

  const onMount = () => {
    if (props.announce) announce(props.announce, { interrupt: !!props.urgent });
    const auto = props.autofocus ?? true;
    if (!auto) return;
    // After the content's own autofocus, which wins.
    microtask(() => {
      if (within || !active()) return;
      const target = typeof auto === "function" ? auto() : null;
      if (target) focus(target);
      else if (scope) focus(scope);
    });
  };
  const onKeyDown = (e: HostKeyEvent) => {
    if (!active()) return true;
    if (props.onBack && isBackKey(e)) {
      props.onBack();
      return true;
    }
    return props.onKeyDown?.(e);
  };
  const rest = omit(
    props,
    "x",
    "y",
    "height",
    "autoHeight",
    "offset",
    "scrim",
    "scrimAlpha",
    "scrimTransition",
    "active",
    "onBack",
    "onPressOutside",
    "onKeyDown",
    "autofocus",
    "restoreFocus",
    "returnFocusTo",
    "layer",
    "inert",
    "holdScroll",
    "announce",
    "urgent",
    "onFocusWithin",
    "ref",
    "children",
  );
  return (
    <>
      {props.scrim !== undefined && (
        // Never inert: from the moment it opens to the end of its exit, the scrim takes every press, hover,
        // drag and wheel over the app (a dialog is modal), and a press on it reaches only `onPressOutside`.
        <Overlay x={0} y={0} width={viewport().width} height={viewport().height} layer={props.layer}>
          <Box
            width={viewport().width}
            height={viewport().height}
            color={props.scrim}
            alpha={props.scrimAlpha ?? 1}
            transition={props.scrimTransition ? { alpha: props.scrimTransition } : undefined}
          />
        </Overlay>
      )}
      <Overlay
        x={props.x}
        y={props.y}
        width={props.width}
        height={props.height}
        layer={props.layer}
        inert={!!props.inert || !active()}
        holdScroll={props.holdScroll}
        onMount={onMount}
        onPressOutside={() => active() && props.onPressOutside?.()}
      >
        <FocusScope
          align="start"
          {...rest}
          x={props.offset?.x ?? 0}
          y={props.offset?.y ?? 0}
          height={props.autoHeight ? undefined : props.height}
          ref={(node: HostNode) => {
            scope = node;
            if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(node);
          }}
          onKeyDown={onKeyDown}
          onFocusWithin={(on) => {
            within = on;
            props.onFocusWithin?.(on);
          }}
        >
          {props.children}
        </FocusScope>
      </Overlay>
    </>
  );
}
