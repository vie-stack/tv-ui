import { children, createEffect, createMemo, createSignal, omit, untrack, type Element } from "solid-js";
import { centerRect, type CloseReason, type DisclosureProps } from "@tv-ui/core/overlay";
import type { Color, Easing } from "@tv-ui/core";
import { type OmitProps, Box, animationFrames, useHost, useViewport, type HostLayout, type HostNode, type Motion, type Padding } from "../host";
import { useReducedMotion } from "../motion";
import { Layer, OverlayProvider, createDisclosure, createPresence, firstHostNode, type LayerProps, type OverlayControl } from "../overlay";

/** How a dialog comes in and goes: fades, grows from 96%, or slides down a little as it fades. */
export type DialogEntrance = "fade" | "scale" | "slide" | "none";

/** What a {@link DialogDrag} gets from the dialog or sheet it is on. */
export interface DialogDragControl {
  /** The panel's width and padding: the pill spans the width less the padding. */
  width(): number;
  padding(): Padding | undefined;
  /**
   * Moves the panel down by `y` from its place, with `motion` (`{ duration: 0 }` to follow a finger; none: the dialog's
   * own). `scrim`: how much of the scrim is left meanwhile, 1 (all of it, the default) to 0.
   */
  move(y: number, motion?: Motion, scrim?: number): void;
  /** How far up the panel may go with nothing showing under it: a docked one runs its corner radius past the stage's edge. */
  give(): number;
  /** The panel's height, 0 before it is measured. */
  height(): number;
  /**
   * Closes it with the reason `"dismiss"`; it leaves from where the drag left it, sliding down
   * with `motion` (or the dialog's own `motion` when none is passed) unless reduced motion is on.
   * Returns whether it closes: `onBeforeClose` (or a busy alert dialog) may keep it open.
   */
  close(motion?: Motion): boolean;
  /** Whether the user asked for reduced motion: a drag then closes and springs back at once. */
  reduced(): boolean;
}

/**
 * Drag to close: `drag={dragToClose()}` from `@tv-ui/base/dialog/drag` (or the styled one from
 * `@tv-ui/component/dialog/drag`). Opt-in: a dialog without it ships none of it.
 */
export interface DialogDrag {
  /**
   * Whether this is a touch screen: the dialog docks at the stage's bottom across its width, slides
   * up from it, and draws `pill` at its top.
   */
  readonly touch: boolean;
  /**
   * Whether a mouse is there to drag it: the dialog stays centered and draws `pill` at its top. A
   * sheet becomes a bottom sheet, as on a touch screen. With neither (a TV and its remote) nothing
   * changes.
   */
  readonly pointer: boolean;
  /** Draws the grab handle that follows the finger. */
  pill(control: DialogDragControl): Element;
  /**
   * Called in the setup of the panel inside (the styled panel): the ref that makes its title region
   * (the header's box) drag it too, or none when the adapter cannot. Optional: without it only the
   * pill drags.
   */
  grip?(control: DialogDragControl): ((node: HostNode) => void) | undefined;
}

/** What a {@link DialogResize} gets from the dialog it is on. */
export interface DialogResizeControl {
  /** The dialog's own props: its `padding`, `gap` and `motion`. */
  props: DialogProps;
  /** Whether it shows (false before its enter and from its exit on), whether it is open, and reduced motion. */
  shown(): boolean;
  open(): boolean;
  reduced(): boolean;
}

/** How a dialog's height follows its content: what the dialog asks of it, once. */
export interface DialogSize {
  /** Whether it sets the panel's height itself (the panel then has no auto height). */
  eased: boolean;
  /** The panel's height, given what the panel measured. */
  of(measured: number): number;
  /** Whether a change is under way: the panel clips its content meanwhile. */
  moving(): boolean;
  /** Puts the content where it is measured. */
  wrap(body: Element): Element;
}

/**
 * A height eased between the heights a dialog's content takes: `resize={dialogResize()}` from
 * `@tv-ui/base/dialog/resize` (or the styled one from `@tv-ui/component/dialog/resize`). Opt-in: a
 * dialog without it ships none of it.
 */
export interface DialogResize {
  setup(control: DialogResizeControl): DialogSize;
}

/** A dialog that follows its content's height at once: what it does without `resize`. */
const AT_ONCE: DialogSize = { eased: false, of: (h) => h, moving: () => false, wrap: (b) => b };

/** What a dialog's `trigger` gets: open it, and whether it is open. */
export interface DialogTriggerControl {
  open(): void;
  opened(): boolean;
}

export interface DialogProps
  extends
    DisclosureProps,
    OmitProps<
      LayerProps,
      "x" | "y" | "width" | "height" | "autoHeight" | "offset" | "active" | "onBack" | "onPressOutside" | "scrim" | "scrimAlpha" | "scrimTransition" | "announce" | "children"
    > {
  /** What opens it, drawn in place: a button that calls `open`. Optional: `open` can come from anywhere. */
  trigger?: (control: DialogTriggerControl) => Element;
  /** The panel's width. Default: its content's. */
  width?: number;
  /** The panel's height. Default: its content's (a column grows with it). */
  height?: number;
  /** Stage position of the panel. Default: centered. */
  x?: number;
  y?: number;
  /** Puts the panel this far from the stage's top, centered across, in place of centering it. */
  top?: number;
  /** Space kept free on every side of the stage: a larger panel is cut down to fit. Default 48. */
  margin?: number;
  /** Read when it opens, with `description`. */
  title?: string;
  description?: string;
  /** Back or Escape closes it. Default `true`. */
  closeOnBack?: boolean;
  /** A press on the scrim (outside the panel) closes it. Default `true`. */
  closeOnPressOutside?: boolean;
  /** Called before it closes, with why; return `false` to keep it open (unsaved changes). */
  onBeforeClose?: (reason: CloseReason) => boolean | void;
  /** Called once it has closed, with why. */
  onClose?: (reason: CloseReason) => void;
  /** The fill behind it, over the app; `false` for none (the app still takes no pointer). Default `"#000000b3"`. */
  scrim?: Color | false;
  /** The arrows cannot leave it. Default `true`. */
  trap?: boolean;
  /**
   * Its enter and exit. Default: none, it shows at once. The size and the place follow its `easing`; over a scrim the
   * opacities take `duration` on curves of their own, the panel there before the scrim and gone after it, so the page
   * behind never darkens a light panel on its way.
   */
  motion?: Motion;
  /**
   * Eases a change of its height while it is open (a tab that shows other content, a message that
   * comes or goes) in place of a jump. Build it with `dialogResize()` from `@tv-ui/base/dialog/resize`:
   * a dialog without it ships none of it. Only with no `height`. Read once.
   */
  resize?: DialogResize;
  /** Default `"fade"`, with a `motion`. Under reduced motion it only fades. */
  entrance?: DialogEntrance;
  /**
   * Drag to close: a pill at its top that a finger or the mouse drags down. Build it with
   * `dragToClose()` from `@tv-ui/base/dialog/drag`. Read once.
   */
  drag?: DialogDrag;
  children?: Element;
}

const topOf = (p: Padding | undefined) => (p === undefined ? 0 : typeof p === "number" ? p : p[0]);
const bottomOf = (p: Padding | undefined) => (p === undefined ? 0 : typeof p === "number" ? p : p.length === 2 ? p[0] : p[2]);

/**
 * Opens and closes a dialog-like overlay: what Dialog, AlertDialog and Sheet share. `close(reason)`
 * runs `closeOnBack`, `closeOnPressOutside` and `onBeforeClose` first.
 */
export function createDialogState(props: DialogProps & { exitMotion?: Motion; scrimMotion?: Motion }, panel: { give?: () => number; height?: () => number } = {}) {
  const disclosure = createDisclosure({
    get open() {
      return props.open;
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChange: (open, reason) => {
      props.onOpenChange?.(open, reason);
      if (!open) props.onClose?.(reason ?? "close");
    },
  });
  // Mounted through the exit (the panel's and the scrim's), or through a drag's fall when that is longer.
  const presence = createPresence(disclosure.open, () =>
    Math.max(props.motion ? Math.max((props.exitMotion ?? props.motion).duration, props.scrimMotion?.duration ?? 0) : 0, drag().motion?.duration ?? 0),
  );
  // Where a drag left the panel (down from its place), and how it gets there.
  const [drag, setDrag] = createSignal<{ y: number; motion?: Motion; dismiss?: boolean; scrim?: number }>({ y: 0 });
  createEffect(disclosure.open, (on) => {
    if (on) setDrag({ y: 0 });
  });
  // In once its enter has run: from then on it is eased by its exit, set before it leaves, so every
  // adapter takes the exit's curve with the move (a transition set in the same flush as the value it
  // eases may be applied after it). Back to its enter as it opens, a frame before it shows.
  const [entered, setEntered] = createSignal(false);
  createEffect(disclosure.open, (on) => {
    if (on) setEntered(false);
  });
  createEffect(presence.shown, (on) => {
    if (!on || !props.motion) return;
    const timer = setTimeout(() => setEntered(true), props.motion.duration);
    return () => clearTimeout(timer);
  });
  const reduced = useReducedMotion();
  const docked = untrack(() => !!props.drag?.touch);
  // The pill shows docked, and on a centered dialog wherever a mouse can drag it.
  const handle = untrack(() => docked || !!props.drag?.pointer);
  /** What a drag feature gets, for a panel `width` wide. */
  const dragControl = (width: () => number): DialogDragControl => ({
    width,
    padding: () => props.padding,
    move: (y, motion, scrim) => setDrag({ y, motion, scrim }),
    give: () => panel.give?.() ?? 0,
    height: () => panel.height?.() ?? 0,
    // A signal's new value shows only after the next flush: report the request, not the state.
    close: (fall) => {
      if (!close("dismiss")) return false;
      const exit = fall ?? ((props.motion?.duration ?? 0) > 0 ? props.motion : undefined);
      if (!reduced() && exit) setDrag((d) => ({ y: d.y, motion: exit, dismiss: true }));
      return true;
    },
    reduced,
  });
  /** Asks to close; returns whether the request went through (`onBeforeClose` may refuse it). */
  const close = (reason: CloseReason = "close"): boolean => {
    if (reason === "back" && props.closeOnBack === false) return false;
    if (reason === "outside" && props.closeOnPressOutside === false) return false;
    if (props.onBeforeClose?.(reason) === false) return false;
    disclosure.set(false, reason);
    return true;
  };
  // The pill's control, made with the body; the title region shares it.
  let pillControl: DialogDragControl | undefined;
  const grip = handle && props.drag!.grip;
  const control: OverlayControl = grip ? { close, grip: () => grip(pillControl!) } : { close };
  // Where the content starts below the panel's top (its padding, and the pill's strip with the pill).
  const [contentTop, setContentTop] = createSignal(0, { ownedWrite: true });
  /** What the content may take of a panel `most` tall: `most` less the padding and the pill's strip. */
  const roomIn = (most: number) => Math.max(0, most - (handle ? contentTop() : topOf(props.padding)) - bottomOf(props.padding));
  const trigger = children(() =>
    props.trigger?.({
      open: () => disclosure.set(true),
      opened: disclosure.open,
    }),
  );
  /** Where focus goes when it closes and nothing had focus as it opened (`defaultOpen`): the trigger. */
  const returnFocusTo = () => props.returnFocusTo?.() ?? firstHostNode(untrack(trigger));
  // With the pill, it comes first and the content after it, in a box that takes the first focus.
  let content: HostNode | undefined;
  const body = (width: () => number): Element =>
    handle ? (
      <>
        {props.drag!.pill((pillControl = dragControl(width)))}
        <Box ref={(n: HostNode) => (content = n)} direction="column" gap={props.gap} onLayout={(l: HostLayout) => setContentTop(l.y)}>
          {props.children}
        </Box>
      </>
    ) : (
      props.children
    );
  const autofocus = () => props.autofocus ?? (handle ? () => content : undefined);
  return { disclosure, presence, entered, close, control, trigger: trigger as () => Element, returnFocusTo, drag, docked, handle, reduced, body, autofocus, roomIn };
}

// A panel fades over its scrim: with both on one curve they are half there together, and what is behind the panel
// shows dark through it, so a light panel over a light page goes dark and back (a flash) each way. The panel is there
// before the scrim is, and leaves after it.
const PANEL_IN: Easing = [0.2, 0.8, 0.2, 1];
const PANEL_OUT: Easing = [0.8, 0, 0.8, 0.2];
const SCRIM: Easing = "ease-in-out";

/** The props {@link Layer} takes from a dialog's own: everything a dialog does not use itself. */
export const DIALOG_OWN = [
  "open",
  "returnFocusTo",
  "defaultOpen",
  "onOpenChange",
  "trigger",
  "x",
  "y",
  "width",
  "height",
  "top",
  "margin",
  "title",
  "description",
  "closeOnBack",
  "closeOnPressOutside",
  "onBeforeClose",
  "onClose",
  "scrim",
  "motion",
  "resize",
  "entrance",
  "drag",
  "children",
] as const;

/**
 * An unstyled modal dialog: a panel centered above the app, over a scrim. It takes the remote's
 * focus when it opens (its first focusable), keeps the arrows inside, and closes on Back or Escape
 * and on a press outside it; focus then goes back to where it was. Content gets
 * {@link useOverlay}`().close()`. Open state is controlled with `open` or kept with `defaultOpen`.
 */
export function Dialog(props: DialogProps): Element {
  const viewport = useViewport();
  const state = createDialogState(props, { give: () => sunk(), height: () => rect().height });
  const docked = state.docked;
  const [size, setSize] = createSignal({ width: 0, height: 0 });
  const rest = omit(props, ...DIALOG_OWN);
  const height = untrack(() =>
    props.resize && props.height === undefined
      ? props.resize.setup({ props, shown: state.presence.shown, open: state.disclosure.open, reduced: state.reduced })
      : AT_ONCE,
  );
  const rect = () => {
    const own = { width: props.width ?? size().width, height: props.height ?? height.of(size().height) };
    const margin = props.margin ?? 48;
    if (docked) {
      // Docked at the bottom, the stage's whole width, like a phone's bottom sheet; it runs its
      // corner radius past the edge, so only its top corners are round.
      const v = viewport();
      const height = Math.min(own.height, v.height - margin);
      const bleed = typeof props.radius === "number" ? props.radius : 0;
      return { x: 0, y: v.height - height + bleed, width: v.width, height };
    }
    const r = centerRect(own, viewport(), margin, props.top);
    return { x: props.x ?? r.x, y: props.y ?? r.y, width: r.width, height: r.height };
  };
  // Docked, the panel runs its corner radius past the stage's bottom edge: its content keeps that much more
  // padding below it, so what shows below the content is its own padding, never less.
  const sunk = () => (docked && typeof props.radius === "number" ? props.radius : 0);
  const padding = (): Padding | undefined => {
    const p = props.padding;
    if (!sunk()) return p;
    const [t, r, b, l] = p === undefined ? [0, 0, 0, 0] : typeof p === "number" ? [p, p, p, p] : p.length === 2 ? [p[0], p[1], p[0], p[1]] : p;
    return [t, r, b + sunk(), l];
  };
  // The most its content may take: the stage less the margins (one, docked), less the padding and the pill.
  state.control.room = () => {
    const margin = props.margin ?? 48;
    const v = viewport();
    const most = props.height ?? (docked ? v.height - margin : v.height - 2 * margin - (props.top === undefined ? 0 : Math.max(0, props.top - margin)));
    return Math.max(0, state.roomIn(most) - sunk());
  };
  // Its width alone, for the pill: a new height (each layout) must not set the pill's width again.
  const width = createMemo(() => rect().width);
  const shown = () => state.presence.shown();
  const entrance = () => (!props.motion ? "none" : state.reduced() ? "fade" : docked ? "dock" : (props.entrance ?? "fade"));
  const motion = () => props.motion ?? { duration: 0 };
  // A docked panel's place follows its height at once and only its offset is eased, so it waits just past the stage's
  // edge, unseen, until its height is known and a frame left it as it was (content that measures itself in turn); then
  // its motion is set, and in the update after it comes up. Once up it stays so until it is unmounted.
  const [rise, setRise] = createSignal<"wait" | "set" | "up">(untrack(shown) || !docked ? "up" : "wait");
  if (docked) {
    const host = useHost();
    const frames = host.frames ? host.frames.bind(host) : animationFrames;
    createEffect(
      () => (!state.presence.mounted() ? 0 : rise() === "wait" ? (shown() && rect().height) || 0 : rise() === "set" ? "up" : undefined),
      (next) => {
        if (next === 0) setRise("wait");
        else if (next === "up") setRise("up");
        else if (next !== undefined) {
          let count = 0;
          const stop = frames(() => {
            if (++count < 2) return;
            stop();
            setRise("set");
          });
          return stop;
        }
      },
    );
  }
  /** The panel comes and goes by its opacity, over a scrim. */
  const fades = () => props.scrim !== false && (entrance() === "fade" || entrance() === "scale" || entrance() === "slide");
  const fade = (): Motion => (fades() ? { duration: motion().duration, easing: state.entered() ? PANEL_OUT : PANEL_IN } : motion());
  const announce = () => [props.title, props.description].filter(Boolean).join(", ") || undefined;
  // How far down a drag-dismiss slides from where the pill was let go: off the bottom when docked,
  // or a smooth drop while fading out on a centered dialog.
  const drop = () => {
    const h = rect().height;
    const vh = viewport().height;
    return docked ? h || vh : Math.min(h || Math.round(vh * 0.25), Math.round(vh * 0.35));
  };
  // Down from its place: a drag-dismiss's fall, a slide's start, a docked panel's start below the stage, and a drag.
  const offsetY = () => {
    const d = state.drag();
    if (!shown() && d.dismiss) return d.y + drop();
    const e = entrance();
    // Not measured yet, a docked panel has no height and stands at the stage's edge already: it never starts lower.
    const from = shown() && (e !== "dock" || rise() === "up") ? 0 : e === "slide" ? -40 : e === "dock" ? rect().height : 0;
    return from + d.y;
  };
  const transition = () => {
    const e = entrance();
    const own = e === "none" ? undefined : { alpha: fade(), scale: motion(), ...((e !== "dock" || rise() !== "wait") && { y: motion() }) };
    const d = state.drag();
    const exit = d.motion ? (d.dismiss && !docked ? { y: d.motion, alpha: d.motion } : { y: d.motion }) : undefined;
    return own || exit || props.transition ? { ...own, ...exit, ...props.transition } : undefined;
  };
  return (
    <>
      {state.trigger()}
      {state.presence.mounted() && (
        <OverlayProvider control={state.control}>
          <Layer
            direction="column"
            {...rest}
            padding={padding()}
            x={rect().x}
            y={rect().y}
            width={rect().width}
            height={rect().height}
            autoHeight={props.height === undefined && !height.eased}
            clip={props.clip || height.moving()}
            offset={{ y: offsetY() }}
            onLayout={(l: HostLayout) => {
              setSize({ width: l.width, height: l.height });
              props.onLayout?.(l);
            }}
            scrim={props.scrim === false ? "#00000000" : (props.scrim ?? "#000000b3")}
            scrimAlpha={shown() ? (state.drag().scrim ?? 1) : 0}
            scrimTransition={(state.drag().dismiss || (shown() && state.drag().scrim !== undefined)) && state.drag().motion ? state.drag().motion : fades() ? { duration: motion().duration, easing: SCRIM } : motion()}
            active={state.disclosure.open()}
            returnFocusTo={state.returnFocusTo}
            trap={props.trap ?? true}
            announce={announce()}
            onBack={() => state.close("back")}
            onPressOutside={() => state.close("outside")}
            alpha={shown() ? 1 : state.drag().dismiss ? (docked ? 1 : 0) : entrance() === "none" || entrance() === "dock" ? 1 : 0}
            scale={entrance() === "scale" && !shown() && !state.drag().dismiss ? 0.96 : 1}
            transition={transition()}
            autofocus={state.autofocus()}
          >
            {height.wrap(state.body(width))}
          </Layer>
        </OverlayProvider>
      )}
    </>
  );
}
