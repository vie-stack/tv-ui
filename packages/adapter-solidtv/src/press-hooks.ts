// What the overlay extension tells the pointer (./pointer), and the scrolling extensions the press
// (./press), in a module of its own so neither pulls the other in: an app without them carries one
// small object.

/**
 * `click(clientX, clientY)` is false for a click that presses nothing: it ends a press that went down
 * in another layer (a dialog's scrim, the dialog gone or leaving by the time the click comes).
 */
export const pressHooks: {
  click?: (clientX: number, clientY: number) => boolean;
  /**
   * Set by the pointer (./press): takes the `$active` look off the node a press is on, when the press
   * turns into a drag, a swipe or a scroll bar's (./drag-scroll, ./touch, ./scroll) and presses nothing.
   */
  cancel?: () => void;
} = {};
