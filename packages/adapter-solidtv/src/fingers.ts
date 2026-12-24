// The finger that drives when several are down (core's `createFingers`), read once from each touch event for
// every extension that follows a drag (./drag-scroll, ./overscroll, ./pull-to-refresh), so they never
// follow two.
import { createFingers } from "@tv-ui/core/scroll-bar";

export interface TouchPoint {
  identifier: number;
  clientX: number;
  clientY: number;
}

export interface TouchTurn {
  /** The driving finger's point in this event, when it came down, moved or lifted in it. */
  at?: TouchPoint;
  /** Another finger takes over: the press under way ends, and one begins here, before `at`'s move. */
  from?: TouchPoint;
}

const fingers = createFingers<TouchPoint>();
let last: TouchEvent | undefined;
let turn: TouchTurn = {};

/** What a touch event does to the drag: the same answer to everyone who asks about the same event. */
export function touchTurn(e: TouchEvent): TouchTurn {
  if (e === last) return turn;
  last = e;
  turn = {};
  const changed = Array.from(e.changedTouches ?? []) as TouchPoint[];
  const lifted = e.type === "touchend" || e.type === "touchcancel";
  for (const t of changed) {
    if (e.type === "touchstart") fingers.down((turn.at = t).identifier, t);
    else if (lifted) {
      if (fingers.up(t.identifier)) turn.at = t;
    } else {
      const m = fingers.move(t.identifier, t);
      if (m.drives) turn = { at: t, from: m.from };
    }
  }
  // The browser's own list: a finger whose lift never came here is not on it.
  const down = (Array.from(e.touches ?? []) as TouchPoint[]).map((t) => t.identifier);
  for (const id of fingers.ids()) if (!down.includes(id)) fingers.up(id);
  return turn;
}
