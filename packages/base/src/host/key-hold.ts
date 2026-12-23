// Whether the key being handled is held down (the remote's repeat) or a new press. A held arrow stops
// at the end of its list (each adapter's key routing asks `keyHeld()`): only a new press leaves it for
// another part of the screen, so a held key never runs on from a rail into the menu or the top bar.

/**
 * How soon after the same key's last keydown, with no keyup between, another keydown counts as held:
 * a TV that sets no `repeat` on its repeats and sends no keyup until the key is let go.
 */
export const HELD_GAP = 250;
/**
 * How soon after the same key's keyup a keydown still counts as held: a TV that sends a keyup before
 * each repeat. A finger lets a key go and presses it again more slowly than that.
 */
export const RELEASE_GAP = 60;

/** A key event as the tracker reads it. */
export interface KeyHoldEvent {
  type: string;
  key?: string;
  keyCode?: number;
  repeat?: boolean;
  isTrusted?: boolean;
}

let held = false;
let lastKey = "";
/** The last keydown's time, or the last keyup's once the key was let go (`up`). */
let at = -1e9;
let up = true;
/** The event heard last: one event heard on the window and again on the document counts once. */
let last: unknown;
const watched: EventTarget[] = [];

/**
 * Hears a real key event (one the page made itself, as an adapter's own, is not a press), at `time`
 * (the page's clock by default).
 */
export function keyHoldEvent(e: KeyHoldEvent, time: number = performance.now()): void {
  if (e.isTrusted === false || e === last) return;
  last = e;
  const id = e.key + ":" + e.keyCode;
  if (e.type === "keyup") {
    if (id === lastKey) {
      up = true;
      at = time;
    }
    held = false;
  } else {
    held = !!e.repeat || (id === lastKey && time - at < (up ? RELEASE_GAP : HELD_GAP));
    lastKey = id;
    at = time;
    up = false;
  }
}

/** Whether the key being handled is held down: a repeat, by its `repeat` flag or by its timing. */
export const keyHeld = (): boolean => held;

/**
 * Starts hearing the keys that reach `target` (the window or the document the adapter hears keys
 * on), once per target, in the capture phase, so before the adapter's own listener. Each adapter
 * calls it as it starts.
 */
export function watchKeyHold(target: EventTarget | undefined): void {
  if (!target?.addEventListener || watched.indexOf(target) >= 0) return;
  watched.push(target);
  const hear = (e: Event) => keyHoldEvent(e as unknown as KeyHoldEvent);
  target.addEventListener("keydown", hear, true);
  target.addEventListener("keyup", hear, true);
}
