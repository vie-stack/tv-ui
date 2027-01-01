// Where an arrow key leads, by the places things are drawn at: the arithmetic alone, over plain rectangles.
// The walk through a page's lists, scopes and overlays that uses it is `arrowKeys` in @tv-ui/base.

/** A box on the stage, in stage pixels. */
export interface ArrowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** An arrow key, by its way. */
export type ArrowWay = "left" | "right" | "up" | "down";

/** Something an arrow may lead to. */
export interface ArrowPlace {
  rect: ArrowRect;
}

/** Boxes that touch, or overlap by less than this, lie beside each other and not over each other. */
export const ARROW_TOUCH = 4;

/** The way back. */
export const ARROW_BACK: Record<ArrowWay, ArrowWay> = { left: "right", right: "left", up: "down", down: "up" };

/** The way of a key by its name, or undefined for another key. */
export const arrowWay = (key: string): ArrowWay | undefined =>
  key === "ArrowLeft" ? "left" : key === "ArrowRight" ? "right" : key === "ArrowUp" ? "up" : key === "ArrowDown" ? "down" : undefined;

/** Whether the way goes up or down. */
export const arrowVertical = (way: ArrowWay): boolean => way === "up" || way === "down";

const overlap = (a: number, aSize: number, b: number, bSize: number) => Math.min(a + aSize, b + bSize) - Math.max(a, b);
const overX = (a: ArrowRect, b: ArrowRect) => overlap(a.x, a.width, b.x, b.width);
const overY = (a: ArrowRect, b: ArrowRect) => overlap(a.y, a.height, b.y, b.height);
const middleY = (r: ArrowRect) => r.y + r.height / 2;

/** The space from `from` to `to` along the way: negative when `to` begins before `from` ends. */
export const arrowGap = (way: ArrowWay, from: ArrowRect, to: ArrowRect): number =>
  way === "right" ? to.x - (from.x + from.width) : way === "left" ? from.x - (to.x + to.width) : way === "down" ? to.y - (from.y + from.height) : from.y - (to.y + to.height);

/** Whether `to` lies on the way's side of `from`. */
export const arrowAhead = (way: ArrowWay, from: ArrowRect, to: ArrowRect): boolean => arrowGap(way, from, to) > -ARROW_TOUCH;

/** Whether the two stand in one row: they share half of the lower one's height. */
export const arrowInRow = (a: ArrowRect, b: ArrowRect): boolean => overY(a, b) >= Math.min(a.height, b.height) / 2;

/** The least of `all` by `score`, the first of equals. */
function least<T>(all: readonly T[], score: (one: T) => number): T | undefined {
  let best: T | undefined;
  let low = Infinity;
  for (const one of all) {
    const s = score(one);
    if (s < low) {
      low = s;
      best = one;
    }
  }
  return best;
}

/** How far `column` lies outside a box, across. */
const off = (r: ArrowRect, column: number) => Math.max(0, r.x - column, column - (r.x + r.width));

/**
 * The one of the nearest row of `all`, on the way (`up` or `down`), that stands in `column` or nearest it; without a
 * column, the row's first. `all` lies on that side already.
 */
export function arrowRow<T extends ArrowPlace>(way: ArrowWay, all: readonly T[], column: number | undefined): T | undefined {
  const edge = least(all, ({ rect: r }) => (way === "down" ? r.y : -(r.y + r.height)));
  if (!edge) return undefined;
  // Beside something tall (a splitter, a poster) whole rows stand one under another: the first of them.
  const beside = all.filter((one) => arrowInRow(one.rect, edge.rect));
  const first = least(beside, ({ rect: r }) => (way === "down" ? r.y + r.height : -r.y))!;
  const row = beside.filter((one) => arrowInRow(one.rect, first.rect));
  return least(row, ({ rect: r }) => (column === undefined ? r.x : off(r, column)));
}

/** The nearest of `all` in the row of `from`, on the way (`left` or `right`). */
export const arrowBeside = <T extends ArrowPlace>(way: ArrowWay, from: ArrowRect, all: readonly T[]): T | undefined =>
  least(
    all.filter(({ rect }) => arrowAhead(way, from, rect) && arrowInRow(rect, from)),
    // Of two as near, the one whose middle is nearer.
    ({ rect }) => arrowGap(way, from, rect) + Math.abs(middleY(rect) - middleY(from)) / 1000,
  );

/**
 * Up or down to what stands in line: the nearest row, unless it is neither under (`column`, or some of `from`'s width)
 * nor `stacked` with it, and something further on is.
 */
export function arrowColumn<T extends ArrowPlace>(way: ArrowWay, from: ArrowRect, all: readonly T[], column: number | undefined, stacked: (one: T) => boolean): T | undefined {
  const ahead = all.filter(({ rect }) => arrowAhead(way, from, rect));
  const to = arrowRow(way, ahead, column);
  const under = ({ rect: r }: T) => column === undefined || off(r, column) === 0 || overX(r, from) > ARROW_TOUCH;
  return !to || under(to) || stacked(to) ? to : arrowRow(way, ahead.filter(under), column);
}

/** The nearest of `all` further on the way, whatever row or column it stands in. */
export const arrowBeyond = <T extends ArrowPlace>(way: ArrowWay, from: ArrowRect, all: readonly T[]): T | undefined =>
  least(
    all.filter(({ rect }) => arrowAhead(way, from, rect)),
    ({ rect }) => {
      const x = Math.max(0, -overX(rect, from));
      const y = Math.max(0, -overY(rect, from));
      return Math.sqrt(x * x + y * y) + Math.abs(middleY(rect) - middleY(from)) / 1000;
    },
  );

/** The most steps kept for the way back. */
const MOST_STEPS = 32;

/**
 * The way back for a component whose arrows are its own (a keyboard, a grid of tiles): `step(way, at, next)` gives where
 * the arrow leads from `at`, which is where the last one came from when this one is its opposite, else `next()`. Any
 * other move of the focus forgets the steps. `there` tells whether a place still takes the focus.
 */
export function createWayBack<T>(there: (place: T) => boolean) {
  let steps: { from: T; to: T; way: ArrowWay }[] = [];
  return (way: ArrowWay, at: T, next: () => T | null): T | null => {
    const last = steps[steps.length - 1];
    if (last && last.to !== at) steps = [];
    else if (last && last.way === ARROW_BACK[way] && there(last.from)) {
      steps.pop();
      return last.from;
    }
    const to = next();
    if (to !== null) {
      steps.push({ from: at, to, way });
      if (steps.length > MOST_STEPS) steps.shift();
    }
    return to;
  };
}

/** How much of what a list shows one arrow scrolls where there is only text to read. */
export const ARROW_STEP = 0.6;
/** A strip this much of the view, or less, passed over unseen is no text to stop at (a gap, a title's edge). */
const UNSEEN = 0.1;

/**
 * Where a list that shows `length` pixels from `at` goes for one arrow (`forward` or not) on its way to `target`: a
 * step when what lies between would pass unseen (past `seen`, the far edge of what is known to be read), else null.
 */
export function readingStep(at: number, length: number, target: number, forward: boolean, seen: number): number | null {
  const edge = forward ? Math.max(at + length, seen) : Math.min(at, seen);
  const unseen = forward ? target - edge : edge - (target + length);
  if (unseen <= length * UNSEEN) return null;
  return forward ? Math.min(target, at + length * ARROW_STEP) : Math.max(target, at - length * ARROW_STEP);
}
