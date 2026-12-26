// A touch pad that a finger swipes to move the focus of another screen: how a press on it turns into steps
// (up, down, left, right), a tap or a long press. Opt-in: `@tv-ui/core/swipe-pad`. It knows no adapter: it is
// given points in CSS pixels, so a step is as long on every phone, and holds one timer while a finger is down.
import { TOUCH_SLOP } from "../swipe";

export type SwipeDirection = "up" | "down" | "left" | "right";

/** How far, in CSS pixels, the finger moves for each step after the first (about 1 cm on a phone). */
export const SWIPE_STEP = 64;
/** How far it moves for the first step, at most: a short flick is one step. */
export const SWIPE_FIRST = 24;
/** How many times further along the other way it must go to turn a corner without lifting: a thumb drifts. */
export const SWIPE_TURN = 2;
/** How long a finger rests, in ms, before a press is a long one. */
export const SWIPE_LONG = 500;
/** How long a finger rests at a swipe's end before the step repeats, then the time between two repeats: the first, and the shortest it comes down to. */
export const SWIPE_REPEAT = { delay: 450, slow: 300, fast: 90 } as const;
/** What the time between two repeats is multiplied by each time. */
const QUICKEN = 0.85;

export interface SwipePadOptions {
  /** How far a step is, in CSS pixels. Read at each move. Default {@link SWIPE_STEP}. */
  step?: () => number;
  /** One step. `repeat`: the finger rests, and the last one goes again. */
  onStep: (direction: SwipeDirection, repeat: boolean) => void;
  /** A press that moved nowhere and was let go. */
  onTap?: () => void;
  /** A press that rested {@link SWIPE_LONG} ms; its release is no tap then. Return `false` when nothing took it: the release is a tap again. */
  onLongPress?: () => boolean | void;
}

export interface SwipePadPress {
  down(x: number, y: number): void;
  move(x: number, y: number): void;
  /** The finger lifts. */
  up(): void;
  /** The press ends with nothing more: no tap, no repeat. */
  cancel(): void;
}

/**
 * The steps of one finger on a pad. A swipe keeps the axis it began along: drift across it does nothing, a clear
 * turn (a step's length, {@link SWIPE_TURN} times further across than along) takes the other. Going back takes a
 * step's length from the furthest point. A finger that rests after a step repeats it, slowly, then faster, until
 * it moves on, lifts or is cancelled.
 */
export function createSwipePad(options: SwipePadOptions): SwipePadPress {
  const length = () => options.step?.() ?? SWIPE_STEP;
  let down = false;
  /** Past the slop, or taken by a long press: no tap any more. */
  let spent = false;
  let last: SwipeDirection | undefined;
  /** Where the last step was counted, or the furthest point past it in its direction. */
  let from = { x: 0, y: 0 };
  /** The furthest point in the direction of the last step: going back is counted from there. */
  let far = { x: 0, y: 0 };
  /** Where the finger rests: a jitter around it ends no rest. */
  let rest = { x: 0, y: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;

  const wait = (ms: number, every: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // The next one is set first: a step that ends the press ends it too.
      wait(every, Math.max(SWIPE_REPEAT.fast, every * QUICKEN));
      // A move on from here starts a step's length of its own.
      from = { ...rest };
      far = { ...rest };
      options.onStep(last!, true);
    }, ms);
  };
  const step = (direction: SwipeDirection) => {
    last = direction;
    options.onStep(direction, false);
  };
  const end = () => {
    down = false;
    clearTimeout(timer);
  };

  return {
    down(x, y) {
      end();
      down = true;
      spent = false;
      last = undefined;
      from = { x, y };
      far = { x, y };
      rest = { x, y };
      timer = setTimeout(() => {
        spent = options.onLongPress !== undefined && options.onLongPress() !== false;
        // A long press is the whole press.
        if (spent) down = false;
      }, SWIPE_LONG);
    },
    move(x, y) {
      if (!down) return;
      if (!spent) {
        if (Math.hypot(x - from.x, y - from.y) <= TOUCH_SLOP) return;
        spent = true;
        clearTimeout(timer);
      }
      const size = length();
      if (last === undefined) {
        const [dx, dy] = [x - from.x, y - from.y];
        const across = Math.abs(dx) > Math.abs(dy);
        if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.min(SWIPE_FIRST, size)) return;
        // The steps after the first are counted from here.
        from = { x, y };
        far = { x, y };
        rest = { x, y };
        step(across ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        if (down) wait(SWIPE_REPEAT.delay, SWIPE_REPEAT.slow);
        return;
      }
      // One move may be worth more than one step, and a step may end the press.
      let stepped = true;
      while (stepped && down) {
        stepped = false;
        const level = last === "left" || last === "right";
        const [along, cross] = level ? (["x", "y"] as const) : (["y", "x"] as const);
        const sign: number = last === "right" || last === "down" ? 1 : -1;
        const at = { x, y };
        const on = (at[along] - from[along]) * sign;
        if ((at[along] - far[along]) * sign > 0) far[along] = at[along];
        const back = (far[along] - at[along]) * sign;
        const turn = at[cross] - from[cross];
        if (Math.abs(turn) >= size && Math.abs(turn) > SWIPE_TURN * Math.max(Math.abs(on), back)) {
          from = { ...from, [cross]: from[cross] + Math.sign(turn) * size, [along]: at[along] };
          far = { ...from };
          step(level ? (turn > 0 ? "down" : "up") : turn > 0 ? "right" : "left");
          stepped = true;
        } else if (on >= size) {
          // The drift across is forgotten with every step.
          from = { ...from, [along]: from[along] + sign * size, [cross]: at[cross] };
          step(last);
          stepped = true;
        } else if (back >= size) {
          from = { ...from, [along]: far[along] - sign * size, [cross]: at[cross] };
          far = { ...from };
          step(level ? (sign > 0 ? "left" : "right") : sign > 0 ? "up" : "down");
          stepped = true;
        }
      }
      if (!down || Math.hypot(x - rest.x, y - rest.y) <= TOUCH_SLOP) return;
      rest = { x, y };
      wait(SWIPE_REPEAT.delay, SWIPE_REPEAT.slow);
    },
    up() {
      const tap = down && !spent;
      end();
      if (tap) options.onTap?.();
    },
    cancel: end,
  };
}
