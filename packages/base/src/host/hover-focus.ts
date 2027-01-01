// What both browser adapters' opt-in `hoverFocus` extension shares: when the pointer really moved, and
// which focusables take the focus from it. Plain values: no renderer, no DOM.
import type { FocusableProps } from "./types";

/** Where a pointer event was, in the page's (CSS) pixels. */
interface PagePoint {
  clientX: number;
  clientY: number;
}

/**
 * Tells a moving pointer from a resting one: `take` runs for a move to another place on the page, at once
 * and then at most once per `throttle` ms. The first event only says where the pointer is, and one at
 * the same place (what a browser sends as the page under it changes) is no move. `rest` drops a move
 * still waiting, so a pointer that stopped as a key came takes nothing afterwards.
 */
export function createHoverFocus<P extends PagePoint>(take: (point: P) => void, throttle: () => number): { move(point: P): void; rest(): void } {
  let last: PagePoint | undefined;
  let waiting: P | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    timer = undefined;
    const point = waiting;
    waiting = undefined;
    if (!point) return;
    timer = setTimeout(run, throttle());
    take(point);
  };
  return {
    move(point) {
      const from = last;
      last = { clientX: point.clientX, clientY: point.clientY };
      if (!from || (from.clientX === last.clientX && from.clientY === last.clientY)) return;
      waiting = point;
      if (timer === undefined) run();
    },
    rest: () => void (waiting = undefined),
  };
}

/**
 * Whether a focusable takes the focus from the pointer over it: a control the remote can stop on. Not one
 * kept out of the arrows' way (`skipFocus`: a wordmark, a Back button, from which no arrow would lead on),
 * not text that only scrolls (`cursor="default"`), nor a surface that takes swipes (no label, no press).
 */
export const takesHoverFocus = (props: FocusableProps): boolean =>
  !(props as { skipFocus?: boolean }).skipFocus && props.cursor !== "default" && !!(props.label || props.onPress);
