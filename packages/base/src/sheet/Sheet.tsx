import { createEffect, createSignal, omit, type Element } from "solid-js";
import { sheetRect, type SheetSide } from "@tv-ui/core/overlay";
import { type Motion, type OmitProps, useViewport } from "../host";

/** No motion: a drag's moves show at once. */
const AT_ONCE: Motion = { duration: 0 };
import { Layer, OverlayProvider } from "../overlay";
import { DIALOG_OWN, createDialogState, type DialogProps } from "../dialog";

export interface SheetProps extends OmitProps<DialogProps, "x" | "y" | "width" | "height" | "top" | "margin" | "entrance"> {
  /** The edge it slides in from. Default `"right"`. */
  side?: SheetSide;
  /** Its width (left, right) or height (top, bottom). Default 640 across, 400 down. */
  size?: number;
  /**
   * Its exit, when it leaves on another curve or in another time than it came (speeding off its edge
   * after it slowed into place). Set on the panel once it is in. Default: `motion`.
   */
  exitMotion?: Motion;
  /** The scrim's fade, both ways. Default: the panel's own motion. */
  scrimMotion?: Motion;
  /**
   * A drag that pulls the open panel back toward its edge (a finger or the mouse on a drawer): the
   * panel moves `by` pixels toward its edge and the scrim fades with it. See {@link SheetPull}.
   */
  pull?: SheetPull;
}

/**
 * Where a drag holds an open {@link Sheet}. While `held` the panel follows the pointer at once, its
 * scrim fading with it (gone at `across` pixels, default the panel's size). Let go with `back`, it
 * eases back into place on its enter motion; let go without it, its next move is on its own motion
 * (set `held: false` a frame before closing it, so it leaves from where it was on its exit).
 */
export interface SheetPull {
  /** How far the panel is pulled toward its edge, in pixels. */
  by: number;
  /** The pointer holds it: no motion, the panel and the scrim follow it at once. */
  held?: boolean;
  /** Let go short of closing: it eases back on its enter motion. */
  back?: boolean;
  /** How far a pull takes the scrim to nothing. Default: the panel's size along its axis. */
  across?: number;
}

/**
 * An unstyled sheet: a panel along one edge of the stage, the whole of it, over a scrim. Like a
 * {@link Dialog} it takes the focus, keeps the arrows in, and closes on Back or a press outside it;
 * with a `motion` it slides in from its edge and back out (under reduced motion it fades). With
 * `drag={dragToClose()}` on a touch screen or with a mouse it is a bottom sheet with a pill to drag it down.
 */
export function Sheet(props: SheetProps): Element {
  const viewport = useViewport();
  const state = createDialogState(props);
  // With the pill (a touch screen, or a mouse to drag it): a bottom sheet.
  const docked = state.handle;
  const rest = omit(props as SheetProps & DialogProps, ...DIALOG_OWN, "side", "size", "exitMotion", "scrimMotion", "pull");
  // Docked: a bottom sheet, its size kept off the stage's top.
  const side = () => (docked ? "bottom" : (props.side ?? "right"));
  const own = () => props.size ?? (side() === "left" || side() === "right" ? 640 : 400);
  const size = () => (docked ? Math.min(own(), viewport().height - 48) : own());
  const rect = () => sheetRect(side(), size(), viewport());
  // The most its content may take: its own height, less the padding and the pill.
  state.control.room = () => state.roomIn(rect().height);
  const slides = () => !!props.motion && !state.reduced();
  // Where it slides from: a drag-dismiss's fall, else its own depth past the edge, inside its area; then down by a drag.
  const offset = () => {
    const d = state.drag();
    if (!state.presence.shown() && d.dismiss) return { x: 0, y: d.y + (rect().height || viewport().height) };
    if (state.presence.shown() || !slides()) {
      // Pulled toward its edge by a drag.
      const by = (state.presence.shown() && props.pull?.by) || 0;
      const s = side();
      return { x: s === "left" ? 0 - by : s === "right" ? by : 0, y: d.y + (s === "top" ? 0 - by : s === "bottom" ? by : 0) };
    }
    const r = rect();
    const s = side();
    return { x: s === "left" ? -r.width : s === "right" ? r.width : 0, y: (s === "top" ? -r.height : s === "bottom" ? r.height : 0) + d.y };
  };
  // In once its enter has run: from then on it is eased by its exit, set before it leaves, so every
  // adapter takes the exit's curve with the move (a transition set in the same flush as the value it
  // eases may be applied after it). Back to its enter as it opens, a frame before it shows.
  const [entered, setEntered] = createSignal(false);
  createEffect(state.disclosure.open, (on) => {
    if (on) setEntered(false);
  });
  createEffect(state.presence.shown, (on) => {
    if (!on || !props.exitMotion) return;
    const timer = setTimeout(() => setEntered(true), props.motion?.duration ?? 0);
    return () => clearTimeout(timer);
  });
  /** The panel's motion now: its enter until it is in, then its exit. */
  const motion = (): Motion => (entered() && props.exitMotion) || props.motion || { duration: 0 };
  const held = () => !!props.pull?.held && state.presence.shown();
  const transition = () => {
    // Held by a drag: at once; let go short of closing: back on its enter.
    const m = held() ? AT_ONCE : (props.pull?.back && state.presence.shown() && props.motion) || motion();
    const own = !props.motion ? undefined : slides() ? { x: m, y: m } : { alpha: m };
    const dragged = state.drag().motion;
    return own || dragged || props.transition ? { ...own, ...(dragged && { y: dragged }), ...props.transition } : undefined;
  };
  // What a pull leaves of the scrim.
  const scrimLeft = () => {
    const by = props.pull?.by ?? 0;
    if (by <= 0) return 1;
    const across = props.pull?.across ?? (side() === "left" || side() === "right" ? rect().width : rect().height);
    return Math.max(0, 1 - by / Math.max(1, across));
  };
  const announce = () => [props.title, props.description].filter(Boolean).join(", ") || undefined;
  return (
    <>
      {state.trigger()}
      {state.presence.mounted() && (
        <OverlayProvider control={state.control}>
          <Layer
            direction="column"
            {...rest}
            x={rect().x}
            y={rect().y}
            width={rect().width}
            height={rect().height}
            offset={offset()}
            scrim={props.scrim === false ? "#00000000" : (props.scrim ?? "#000000b3")}
            scrimAlpha={state.presence.shown() ? scrimLeft() : 0}
            scrimTransition={held() ? AT_ONCE : state.drag().dismiss && state.drag().motion ? state.drag().motion : (props.motion && props.scrimMotion) || motion()}
            active={state.disclosure.open()}
            returnFocusTo={state.returnFocusTo}
            trap={props.trap ?? true}
            announce={announce()}
            onBack={() => state.close("back")}
            onPressOutside={() => state.close("outside")}
            alpha={!props.motion || slides() || state.presence.shown() ? 1 : 0}
            transition={transition()}
            autofocus={state.autofocus()}
          >
            {state.body(() => rect().width)}
          </Layer>
        </OverlayProvider>
      )}
    </>
  );
}
