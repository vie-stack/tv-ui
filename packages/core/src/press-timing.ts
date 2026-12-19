// When a finger's press look (`$active`) shows and goes, as a phone's own controls do: a little after
// the finger comes down (a scroll that starts at once never flashes it), held while the finger stays,
// and eased out after it lifts. The mouse and the remote never show it. Both adapters' pointers use it.

/** How long a finger rests on a control before its press look shows, in ms: a swipe starts within it. */
export const PRESS_DELAY = 80;
/** How long a press look takes to go once the finger lifts or the press is cancelled, in ms. */
export const PRESS_FADE = 150;
/** How long a tap shorter than {@link PRESS_DELAY} shows its press look before it fades, in ms. */
export const PRESS_TAP = 100;

/** Whether a press of this pointer shows the press look: a finger's or a pen's, never the mouse's. */
export const showsPress = (pointerType: string | undefined): boolean => pointerType === "touch" || pointerType === "pen";

/** The timing of the press look, from the pointer's events. See {@link createPressTiming}. */
export interface PressTiming<N> {
  /** A press goes down on `node` (none: on nothing pressable). It shows only when `touch` (a finger or a pen). */
  down(node: N | undefined, touch: boolean): void;
  /** The press ends with a release: a tap that showed nothing yet shows it for {@link PRESS_TAP}, then it fades. */
  up(): void;
  /** The press ends without a press (a drag, a swipe, a second finger, a cancel): the look goes, never shown if it was not yet. */
  cancel(): void;
}

/**
 * The press look's timing for one pointer: `show(node)` puts `$active` on a node and `hide(node)` takes
 * it off (the adapter eases the look out over {@link PRESS_FADE}). Event-driven: one timer at most,
 * nothing per frame.
 */
export function createPressTiming<N>(show: (node: N) => void, hide: (node: N) => void): PressTiming<N> {
  // The node pressed, whether its look shows, and whether that is a quick tap's moment.
  let node: N | undefined;
  let on = false;
  let tap = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const off = () => {
    clearTimeout(timer);
    if (on) hide(node!);
    node = undefined;
    on = tap = false;
  };
  return {
    down(pressed, touch) {
      off();
      if (pressed === undefined || !touch) return;
      node = pressed;
      timer = setTimeout(() => {
        on = true;
        show(pressed);
      }, PRESS_DELAY);
    },
    up() {
      if (tap) return;
      if (node === undefined || on) return off();
      // A quick tap: it shows now, for a moment, then fades.
      clearTimeout(timer);
      on = tap = true;
      show(node);
      timer = setTimeout(off, PRESS_TAP);
    },
    cancel: off,
  };
}
