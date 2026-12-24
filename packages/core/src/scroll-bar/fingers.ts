// Which finger drives when several are down. One at a time, so no list follows two fingers or jumps from
// one to the other, and never none: a thumb that rests on the glass, or lands before the other lifts, does
// not hold the page still. Pure; part of `@tv-ui/core/scroll-bar`.
import { isDrag, TOUCH_SLOP } from "../swipe";

/** What a finger's move does ({@link Fingers.move}). */
export interface FingerMove<P> {
  /** The finger drives: the move is the drag's. The others' moves are no one's. */
  drives: boolean;
  /** The finger drives from now on: its press begins here (where it rested), before the move. */
  from?: P;
  /** The finger that drove until now, where it last was: its press ends first. */
  ended?: P;
}

/** The fingers down, and the one that drives. */
export interface Fingers<P> {
  /** A finger came down: it drives. Returns where the one that drove until now last was: its press ends first. */
  down(id: number, at: P): P | undefined;
  /** A finger moved. One that does not drive takes over past the slop, unless the driving one moved past it first. */
  move(id: number, at: P): FingerMove<P>;
  /** A finger lifted (or was taken away). Returns whether it drove; none drives then until another moves or comes down. */
  up(id: number): boolean;
  /** Forgets every finger. Returns where the one that drove last was: its press ends. */
  clear(): P | undefined;
  /** The fingers down. */
  ids(): number[];
}

/**
 * Follows the fingers on the screen, whose points are CSS pixels. The newest one down drives; a finger
 * that rests gives way to one that moves past {@link TOUCH_SLOP}, and once the driving finger moved that
 * far itself the others wait until it lifts, so two that move together (a pinch) never take turns.
 */
export function createFingers<P extends { clientX: number; clientY: number }>(): Fingers<P> {
  // Each finger's point now, and where it was when the driving one last changed.
  const down = new Map<number, { at: P; from: P }>();
  let driver: number | undefined;
  let moved = false;
  const far = (f: { at: P; from: P }) => isDrag(f.at.clientX - f.from.clientX, f.at.clientY - f.from.clientY, TOUCH_SLOP);
  const drive = (id: number | undefined) => {
    const was = driver === undefined ? undefined : down.get(driver)?.at;
    driver = id;
    moved = false;
    down.forEach((f) => (f.from = f.at));
    return was;
  };
  return {
    down(id, at) {
      const was = drive(id);
      down.set(id, { at, from: at });
      return was;
    },
    move(id, at) {
      const f = down.get(id);
      if (!f) return { drives: false };
      f.at = at;
      if (id === driver) {
        moved = moved || far(f);
        return { drives: true };
      }
      if (moved || !far(f)) return { drives: false };
      const from = f.from;
      const ended = drive(id);
      moved = true;
      return { drives: true, from, ended };
    },
    up(id) {
      const drove = id === driver;
      if (drove) drive(undefined);
      down.delete(id);
      return drove;
    },
    clear() {
      const was = drive(undefined);
      down.clear();
      return was;
    },
    ids: () => Array.from(down.keys()),
  };
}
