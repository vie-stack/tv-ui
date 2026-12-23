// The canvas's mouse cursor, as a web page shows it: `pointer` over what a click presses (a kit
// Focusable, a scroll bar), `grab` over a list the drag-scroll extension drags, `grabbing` while it
// drags, and the page's own cursor anywhere else. Only the pointer's own handlers set it (the hover
// tick, a scroll bar's move, a drag), on the canvas the mouse is over, and only when it changes: a TV
// with no mouse never runs any of it.

type Styled = { tagName?: string; style: { cursor: string } };

// The canvas whose cursor was last set, and the cursor set on it. Another canvas the mouse left keeps
// what it showed, unseen: the next set on it writes again.
let canvas: unknown;
let shown = "";
// What hover asks for, and what a scroll bar under the mouse or a drag holds over it.
let hovered = "";
let held: string | undefined;

function show(target: unknown, cursor: string): void {
  if ((target as Styled | null)?.tagName !== "CANVAS" || (target === canvas && cursor === shown)) return;
  canvas = target;
  shown = cursor;
  (target as Styled).style.cursor = cursor;
}

/**
 * The hover's cursor on `target` when it is a canvas ("" gives the page's own back), unless one is
 * held. Writes the style only when the canvas or the cursor changes.
 */
export function setCursor(target: unknown, cursor: string): void {
  hovered = cursor;
  show(target, held ?? cursor);
}

/**
 * Holds `cursor` on `target` over whatever hover asks for, until it is called with none: a scroll
 * bar while the mouse is over it, a drag while it lasts. Hover's own comes back then.
 */
export function holdCursor(target: unknown, cursor?: string): void {
  held = cursor;
  show(target, cursor ?? hovered);
}

/** The canvas's own cursor again, held or not: a real key, or the mouse leaving the page. */
export function clearCursor(): void {
  held = undefined;
  setCursor(canvas, "");
}

/**
 * The cursor over a stage point no pressable covers, from an extension while the pointer is on
 * (drag-scroll's `grab` over a list that drags); "" for none.
 */
export const cursorArea: { at?: (x: number, y: number) => string } = {};

/**
 * The wheel over a gesture target, asked before the lists' wheel (./scroll) reads an event: the gestures
 * extension sets it, and it returns true when a target took the event. The target lies over the lists under
 * it, and every extension's window listener hears the wheel in the order the extensions were added.
 */
export const wheelFirst: { take?: (e: WheelEvent) => boolean } = {};
