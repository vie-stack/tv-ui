// The arrows by what is drawn, shared by both browser adapters' `arrows` extension. An arrow goes to what
// stands in line on its side, else to the nearest thing further that way; the opposite arrow comes back; a
// held key stops at the end of its part of the screen; text nobody can focus is scrolled past by steps; and
// a page's first and last things bring its very ends. No renderer: each adapter gives an `ArrowPlatform`.
import { createEffect, createRoot, runWithOwner } from "solid-js";
import {
  ARROW_BACK,
  ARROW_STEP,
  ARROW_TOUCH,
  arrowAhead,
  arrowVertical,
  arrowWay,
  arrowBeside,
  arrowBeyond,
  arrowColumn,
  arrowInRow,
  arrowRow,
  readingStep,
  type ArrowRect,
  type ArrowWay,
} from "@tv-ui/core";
import { keyHeld } from "./key-hold";
import type { HostAdapter, HostKeyEvent, HostNode, HostView } from "./types";

/** A list that has more than it shows, along its axis, where its scroll is going. */
export interface ArrowView {
  /** How far it has scrolled, and the most it can. */
  at: number;
  max: number;
  /** Where the part that shows starts on the stage, and how long it is. */
  origin: number;
  length: number;
  /** Something else says where it rests for the focus (a fixed slot, scroll margins): its ends are left to that. */
  placed: boolean;
}

/**
 * Whether a focusable with these props has a look for the focus: a `$focus` style, a part that takes its states, or a
 * component that hears of it. One with none (the name over a field, which a finger presses) is no stop for the arrows.
 */
export const showsFocus = (props: { style?: unknown; forwardStates?: unknown; onFocusChange?: unknown }): boolean =>
  !!((props.style as { $focus?: unknown } | undefined)?.$focus || props.forwardStates || props.onFocusChange);

/** What {@link arrowKeys} needs of an adapter's tree and its focus. */
export interface ArrowPlatform {
  parent(node: HostNode): HostNode | null | undefined;
  children(node: HostNode): readonly HostNode[];
  /** Nothing in it is for the arrows: hidden, disabled, inert, `skipFocus`. */
  out(node: HostNode): boolean;
  focusable(node: HostNode): boolean;
  /** A focusable that would show nothing of the focus ({@link showsFocus}): for a finger or the mouse alone. One of no size (the stand-in of a row not made yet) is none. */
  mute(node: HostNode): boolean;
  /** A list's axis: whether it is vertical; undefined for any other node. */
  vertical(node: HostNode): boolean | undefined;
  /** A list that moves by itself along its axis (a virtual list, one that wraps, which a held key does not take around): `step` moves it. */
  own(node: HostNode, held: boolean): boolean;
  step(node: HostNode, way: ArrowWay): boolean;
  /** The child a list is entered at from outside, whatever place the arrow comes from; undefined for the nearest. */
  chosen(node: HostNode): HostNode | undefined;
  /** A focus scope: `trap` when it keeps the arrows, else `open`. */
  scope(node: HostNode): "trap" | "open" | undefined;
  overlay(node: HostNode): boolean;
  /** Its box in its parent, once every scroll is where it is going. */
  box(node: HostNode): ArrowRect;
  clips(node: HostNode): boolean;
  stage(): { width: number; height: number };
  /** A list that has more than it shows, else null. */
  view(node: HostNode): ArrowView | null;
  scrollTo(list: HostNode, offset: number): void;
  /** Gives `to` the focus as a key does. Lists around it that do not hold `from` are entered, and scroll only to show it. */
  focus(to: HostNode, from: HostNode): void;
  /** Brings the focused node back into view. */
  reveal(node: HostNode): void;
  /** Lets the node's own key handler (an app's, a scope's) take the key. */
  ask(node: HostNode, event: HostKeyEvent): boolean;
}

interface Place {
  node: HostNode;
  /** What shows of it, on the stage. */
  rect: ArrowRect;
  /** Some of it does not show: a list or a clip box around it cuts it. */
  cut: boolean;
}

/** A node and all it lies in, up to the top: a row made again elsewhere (a window that reuses its cards) is told by it. */
type Path = HostNode[];

interface Step {
  from: Path;
  to: Path;
  way: ArrowWay;
  /** The column Up and Down kept as it left. */
  column: number | undefined;
}

/** The steps kept for the way back. */
const MOST_STEPS = 32;

interface Clip {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const inside = (p: ArrowPlatform, outer: HostNode, node: HostNode) => {
  for (let n: HostNode | null | undefined = node; n; n = p.parent(n)) if (n === outer) return true;
  return false;
};

/**
 * What an adapter's `arrows` extension runs on each key the focused node's own `onKeyDown` left: returns whether the
 * key ends there. Arrows with a modifier, and every key but the arrows and OK, are left alone.
 */
export function arrowKeys(p: ArrowPlatform): (event: HostKeyEvent, node: HostNode) => boolean {
  const { parent } = p;

  const rectOf = (node: HostNode): ArrowRect => {
    const { width, height } = p.box(node);
    let x = 0;
    let y = 0;
    for (let n: HostNode | null | undefined = node; n; n = parent(n)) {
      const b = p.box(n);
      x += b.x;
      y += b.y;
    }
    return { x, y, width, height };
  };
  /** The place a node takes: a stand-in of no size (a row not made yet) takes that of what it lies in, each way it has none; one right in a page or a layer has none. */
  const placeOf = (node: HostNode): ArrowRect => {
    const r = rectOf(node);
    for (let up = parent(node); up && !(r.width && r.height) && !p.scope(up) && !p.overlay(up); up = parent(up)) {
      const o = rectOf(up);
      if (!r.width) { r.x = o.x; r.width = o.width; }
      if (!r.height) { r.y = o.y; r.height = o.height; }
    }
    return r;
  };

  // The steps the arrows alone made to where the focus is, for the opposite ones: another move forgets them.
  let trail: Step[] = [];
  // The column Up and Down keep, as long as they alone move the focus.
  let column: number | undefined;
  // Where the last step of reading left a list: from there the opposite arrow reads back.
  let reading: { list: HostNode; at: number } | undefined;
  const readTo = (list: HostNode, offset: number) => {
    p.scrollTo(list, offset);
    reading = { list, at: offset };
  };
  /** What the focus lies in, itself included, for the key being handled. */
  let around = new Set<HostNode>();
  const look = (node: HostNode) => {
    around = new Set();
    for (let n: HostNode | null | undefined = node; n; n = parent(n)) around.add(n);
  };
  /** What has the focus shows nothing of it. */
  let loose = false;
  /** The key held down has moved the focus: it leaves this part of the screen no more. */
  let ran = false;

  const pathOf = (node: HostNode): Path => {
    const path: Path = [];
    for (let n: HostNode | null | undefined = node; n; n = parent(n)) path.push(n);
    return path;
  };
  /** The deepest of `path` that is still where it was: the node itself, or the box a card made again somewhere else stood in. */
  const still = (path: Path): HostNode => {
    let at = path.length - 1;
    while (at > 0 && parent(path[at - 1]!) === path[at]) at--;
    return path[at]!;
  };
  /** Whether the focus still is where the step ended (a stand-in hands it on to the row it stood for). */
  const arrived = (step: Step, node: HostNode) => {
    if (step.to[0] === node) return true;
    const box = still(step.to);
    return box !== step.to[0] ? around.has(box) : around.has(step.to[1]!) && p.out(box);
  };

  /** What shows no focus is passed by, unless what has it now shows none either: a page with no looks at all still moves. */
  const silent = (node: HostNode) => !loose && p.mute(node);

  /**
   * What the arrows may land on under `under`, less what is in `except`. What a list or a clip box that does not hold
   * the focus cuts off is left out, unless it lies on the arrow's way there (`way`): that list then scrolls to it.
   * `all`: also what shows by less than half, or not at all.
   */
  function collect(under: HostNode, except: HostNode, way: ArrowWay, all: boolean): Place[] {
    const found: Place[] = [];
    const visit = (node: HostNode, x: number, y: number, clip: Clip): boolean => {
      if (node === except) return false;
      const holds = around.has(node);
      if (!holds && p.out(node)) return false;
      const { width, height } = p.box(node);
      let cut = clip;
      const v = p.vertical(node) !== undefined ? p.view(node) : null;
      // A list around the focus scrolls to what lies past its edges.
      if (holds && v) cut = p.vertical(node) ? { ...cut, y0: -Infinity, y1: Infinity } : { ...cut, x0: -Infinity, x1: Infinity };
      else if (!holds) {
        if (v) {
          const end = v.origin + v.length;
          cut = p.vertical(node) ? { ...cut, y0: Math.max(cut.y0, v.origin), y1: Math.min(cut.y1, end) } : { ...cut, x0: Math.max(cut.x0, v.origin), x1: Math.min(cut.x1, end) };
        } else if (p.clips(node)) cut = { x0: Math.max(cut.x0, x), x1: Math.min(cut.x1, x + width), y0: Math.max(cut.y0, y), y1: Math.min(cut.y1, y + height) };
      }
      let any = false;
      for (const child of p.children(node)) {
        const b = p.box(child);
        if (visit(child, x + b.x, y + b.y, cut)) any = true;
      }
      // One that holds others (a surface a finger swipes) is theirs.
      if (any || holds || !p.focusable(node)) return any;
      if (silent(node)) return false;
      const rect = width || height ? { x, y, width, height } : placeOf(node);
      if (!rect.width || !rect.height) return false;
      const seen = shows(rect, cut, way, all);
      if (seen) found.push({ node, rect: seen, cut: seen.width < rect.width - 1 || seen.height < rect.height - 1 });
      return !!seen;
    };
    const at = rectOf(under);
    visit(under, at.x, at.y, clipAround(under));
    // One that others lie on (a card with buttons in it) ends where the first of them begins.
    if (found.length < 100)
      for (const one of found) {
        const r = one.rect;
        for (const { rect: o } of found)
          if (o !== r && o.y > r.y && o.width * o.height < r.width * r.height && o.x >= r.x && o.x + o.width <= r.x + r.width && o.y + o.height <= r.y + r.height)
            one.rect = { ...one.rect, height: Math.min(one.rect.height, o.y - r.y) };
      }
    return found;
  }

  /** The stage, open along each axis a list around the focus scrolls (what lies past its edge there is reached by it), less what the other lists around `node` do not show. */
  const clipAround = (node: HostNode): Clip => {
    const stage = p.stage();
    const clip = { x0: 0, x1: stage.width, y0: 0, y1: stage.height };
    for (let n: HostNode | null | undefined = node; n; n = parent(n)) {
      const vertical = p.vertical(n);
      const v = vertical === undefined ? null : p.view(n);
      if (!v) continue;
      const [from, till] = around.has(n) ? [-Infinity, Infinity] : [v.origin, v.origin + v.length];
      if (vertical) { clip.y0 = from; clip.y1 = till; }
      else { clip.x0 = from; clip.x1 = till; }
    }
    return clip;
  };

  /** What `clip` leaves of `r`, or undefined when that is too little to aim at. */
  const shows = (r: ArrowRect, clip: Clip, way: ArrowWay, all: boolean): ArrowRect | undefined => {
    let [x0, x1, y0, y1] = [Math.max(r.x, clip.x0), Math.min(r.x + r.width, clip.x1), Math.max(r.y, clip.y0), Math.min(r.y + r.height, clip.y1)];
    // Past the edge the arrow goes toward: it counts as standing at that edge.
    const past = (from: boolean, on: boolean) => on && (from || all);
    if (x1 - x0 < Math.min(r.width, clip.x1 - clip.x0) / 2) {
      if (past(way === "right", r.x + r.width / 2 > clip.x0) && r.x >= clip.x0) { x0 = Math.min(x0, clip.x1); x1 = Math.max(x0, x1); }
      else if (past(way === "left", r.x < clip.x1)) { x1 = Math.max(x1, clip.x0); x0 = Math.min(x0, x1); }
      else return undefined;
    }
    if (y1 - y0 < Math.min(r.height, clip.y1 - clip.y0) / 2) {
      if (past(way === "down", r.y + r.height / 2 > clip.y0) && r.y >= clip.y0) { y0 = Math.min(y0, clip.y1); y1 = Math.max(y0, y1); }
      else if (past(way === "up", r.y < clip.y1)) { y1 = Math.max(y1, clip.y0); y0 = Math.min(y0, y1); }
      else return undefined;
    }
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  };

  /** `pick` among `all`; one that shows only in part gives way to one of its row that shows whole. */
  const whole = (all: readonly Place[], pick: (all: readonly Place[]) => Place | undefined): Place | undefined => {
    const to = pick(all);
    if (!to?.cut) return to;
    const other = pick(all.filter((one) => !one.cut && arrowInRow(one.rect, to.rect)));
    return other ?? to;
  };

  /** The nearest place in a list's next child on the way: along a list everything in that child is in line. */
  const inChild = (way: ArrowWay, from: ArrowRect, all: readonly Place[]): Place | undefined => {
    if (arrowVertical(way)) return whole(all, (some) => arrowRow(way, some, column));
    const row = all.filter(({ rect }) => arrowInRow(rect, from));
    if (row.length) return row.reduce((a, b) => ((way === "right" ? b.rect.x < a.rect.x : b.rect.x > a.rect.x) ? b : a));
    const middle = ({ rect: r }: Place) => Math.abs(r.y + r.height / 2 - from.y - from.height / 2);
    return all.length ? all.reduce((a, b) => (middle(b) < middle(a) ? b : a)) : undefined;
  };

  /** The next child of `list` on the way that has something to land on, from the one that holds `held`. */
  const along = (list: HostNode, held: HostNode, node: HostNode, way: ArrowWay, from: ArrowRect): Place | undefined => {
    const kids = p.children(list);
    const step = way === "down" || way === "right" ? 1 : -1;
    for (let i = kids.indexOf(held) + step; i >= 0 && i < kids.length; i += step) {
      const all = collect(kids[i]!, node, way, true);
      const to = inChild(way, from, all);
      if (to) return to;
    }
    return undefined;
  };

  /** Whether `to` stands under or over `node` as parts of a page do: the branches they lie on, where their ways part, follow one another and share some width. */
  const stacked = (node: HostNode, to: HostNode, way: ArrowWay): boolean => {
    let b = to;
    for (let up = parent(b); up && !around.has(up); up = parent(b)) b = up;
    const common = parent(b);
    let a = node;
    for (let up = parent(a); up && up !== common; up = parent(a)) a = up;
    if (a === common) return false;
    const from = rectOf(a);
    const rect = rectOf(b);
    return arrowAhead(way, from, rect) && Math.min(from.x + from.width, rect.x + rect.width) - Math.max(from.x, rect.x) > ARROW_TOUCH;
  };

  /** Whether a held key on its way from `node` to `to` would leave its part of the screen. */
  const leaves = (node: HostNode, to: HostNode, vertical: boolean): boolean => {
    let edge = false;
    let crossed = false;
    // A part of the screen that scrolls on its own, left behind: the next one is another, even right beside it.
    let area = false;
    for (let n = parent(node); n; n = parent(n)) {
      const axis = p.vertical(n);
      const holds = inside(p, n, to);
      if (!holds && axis && p.view(n)) area = true;
      if (axis === vertical) {
        if (edge && crossed) return true;
        if (holds) return area && !vertical;
        edge = true;
      } else if (axis !== undefined) {
        if (holds) return true;
        if (edge) crossed = true;
      }
      if (holds) return area;
      if (p.scope(n)) return true;
    }
    return true;
  };

  /** Where the arrow lands for `to`: a list it enters across its axis whose chosen child the app sets is entered at that one. */
  const landing = (to: HostNode, node: HostNode, vertical: boolean, way: ArrowWay): HostNode => {
    for (let n = parent(to); n && !around.has(n); n = parent(n)) {
      if (p.vertical(n) === vertical || p.vertical(n) === undefined) continue;
      const child = p.chosen(n);
      if (!child || inside(p, child, to)) continue;
      const found = collect(child, node, way, true)[0];
      if (found) return found.node;
    }
    return to;
  };

  /** Scrolls the vertical list `list` by a step when something before `target` would pass unread. */
  const read = (list: HostNode, v: ArrowView, target: number, down: boolean, seen: number): boolean => {
    const next = readingStep(v.at, v.length, Math.max(0, Math.min(v.max, target)), down, seen);
    if (next === null || Math.abs(next - v.at) < 1) return false;
    readTo(list, next);
    return true;
  };
  /** Shows the rest of `list` that way before the focus leaves it. */
  const toEnd = (list: HostNode, down: boolean): boolean => {
    const v = p.view(list);
    if (!v || v.placed) return false;
    // What it holds, less the room it keeps at its ends.
    const kids = p.children(list);
    if (!kids.length) return false;
    const edge = rectOf(kids[down ? kids.length - 1 : 0]!);
    const target = down ? Math.min(v.max, edge.y + edge.height - v.origin + v.at - v.length) : Math.max(0, edge.y - v.origin + v.at);
    const next = readingStep(v.at, v.length, target, down, down ? 0 : Infinity);
    if (next === null) return false;
    // The last step goes on to the very end.
    readTo(list, next !== target ? next : down ? v.max : 0);
    return true;
  };
  /** Text on the way to `to`, in a list around it. */
  const readFirst = (to: HostNode, from: ArrowRect, down: boolean): boolean => {
    for (let n = parent(to); n; n = parent(n)) {
      const v = p.vertical(n) ? p.view(n) : null;
      if (!v) continue;
      const r = placeOf(to);
      const at = r.y - v.origin + v.at;
      const own = around.has(n);
      const edge = (down ? from.y + from.height : from.y) - v.origin + v.at;
      // The least it scrolls to show `to` whole.
      const target = down ? Math.min(at, at + r.height - v.length) : at;
      if (read(n, v, target, down, own ? edge : down ? 0 : Infinity)) return true;
      if (own) break;
    }
    return false;
  };
  /** Whether anything in `under` takes the focus. */
  const lands = (under: HostNode): boolean => !p.out(under) && ((p.focusable(under) && !silent(under)) || p.children(under).some(lands));
  /** A page with nothing to land on, beside what has the focus: read by steps. */
  const readBeside = (under: HostNode, down: boolean): boolean => {
    if (p.out(under) && !around.has(under)) return false;
    if (p.vertical(under) && !around.has(under)) {
      const stage = p.stage();
      const r = rectOf(under);
      if (r.x < stage.width && r.x + r.width > 0 && r.y < stage.height && r.y + r.height > 0 && !lands(under) && toEnd(under, down)) return true;
    }
    for (const child of p.children(under)) if (readBeside(child, down)) return true;
    return false;
  };

  /** Where the lists around what has the focus stand, before it moves. */
  let stood = new Map<HostNode, number>();
  /** The first thing of a page shows all that stands before it, and the last all that comes after it, unless some of it would pass unread. */
  const ends = (to: HostNode): void => {
    look(to);
    let child = to;
    for (let list = parent(to); list; child = list, list = parent(list)) {
      const vertical = p.vertical(list);
      const v = vertical === undefined ? null : p.view(list);
      if (!v || v.placed) continue;
      const kids = p.children(list);
      const at = kids.indexOf(child);
      const r = placeOf(to);
      const start = (vertical ? r.y : r.x) - v.origin + v.at;
      const end = start + (vertical ? r.height : r.width);
      const empty = (from: number, till: number, way: ArrowWay) => {
        for (let i = from; i < till; i++) if (collect(kids[i]!, to, way, true).length) return false;
        // In its own child, something that stands wholly before or after it.
        return !collect(child, to, way, true).some((o) => arrowAhead(way, r, o.rect));
      };
      const room = Math.min(8, v.length / 8);
      // More than a view of text between: the next arrows read it.
      const unread = (offset: number) => Math.abs(offset - (stood.get(list!) ?? v.at)) > v.length;
      if (v.at > 0 && end + room <= v.length && !unread(0) && empty(0, at, vertical ? "up" : "left")) p.scrollTo(list, 0);
      else if (v.at < v.max && start - room >= v.max && !unread(v.max) && empty(at + 1, kids.length, vertical ? "down" : "right")) p.scrollTo(list, v.max);
    }
  };

  /** Nothing lies that way: the little that is left of the page shows, as long as `node` stays in view. */
  const rest = (node: HostNode, down: boolean) => {
    for (let n = parent(node); n; n = parent(n)) {
      const v = p.vertical(n) ? p.view(n) : null;
      if (!v || v.placed) continue;
      const to = down ? v.max : 0;
      const r = placeOf(node);
      if (r.y + v.at - to >= v.origin && r.y + r.height + v.at - to <= v.origin + v.length) p.scrollTo(n, to);
    }
  };

  const go = (way: ArrowWay, event: HostKeyEvent, node: HostNode): void => {
    const vertical = arrowVertical(way);
    const down = way === "down";
    const held = keyHeld();
    loose = p.mute(node);
    if (!held) ran = false;
    // A layer with nothing to focus holds the keys itself.
    if (p.scope(node) === "trap") return;
    look(node);
    stood = new Map();
    around.forEach((n) => {
      const v = p.vertical(n) === undefined ? null : p.view(n);
      if (v) stood.set(n, v.at);
    });
    const from = placeOf(node);

    // Read on past what has the focus: the way back to it is read again first.
    const was = vertical && reading && around.has(reading.list) ? reading : undefined;
    const v = was && p.view(was.list);
    if (was && v && Math.abs(v.at - was.at) < 1) {
      // How much of the way to it does not show, and a view's step of it.
      const target = down ? from.y + from.height - v.origin - v.length + v.at : from.y - v.origin + v.at;
      const step = v.length * ARROW_STEP;
      if (down ? target > v.at + 1 : target < v.at - 1) return readTo(was.list, down ? Math.min(target, v.at + step) : Math.max(target, v.at - step));
    }
    reading = undefined;

    if (trail.length && !arrived(trail[trail.length - 1]!, node)) {
      trail = [];
      column = undefined;
    }
    const left = column;
    if (vertical) {
      let wide: HostNode | null | undefined;
      for (let n = parent(node); n && !wide; n = parent(n)) if (p.vertical(n) || p.overlay(n) || !parent(n)) wide = n;
      // Through something as wide as the page the column goes on; anything else is a column of its own.
      if (column === undefined || column < from.x || column > from.x + from.width)
        column = from.width > 0.75 * ((wide && p.box(wide).width) || p.stage().width) ? undefined : from.x + from.width / 2;
    } else column = undefined;

    const lead = (to: HostNode): void => {
      if (vertical && readFirst(to, from, down)) return;
      const on = landing(to, node, vertical, way);
      trail.push({ from: pathOf(node), to: pathOf(on), way, column: left });
      if (trail.length > MOST_STEPS) trail.shift();
      ran = true;
      p.focus(on, node);
      ends(on);
    };

    // Straight back to where it came from, whatever else stands on that side.
    const last = trail[trail.length - 1];
    if (last && last.way === ARROW_BACK[way] && around.has(last.from[last.from.length - 1]!)) {
      const home = still(last.from);
      const back = around.has(home) ? undefined : inChild(way, from, collect(home, node, way, false));
      // A step to what went meanwhile is a way back only to what lies that way: all may stand elsewhere now, even right here.
      if (back && (still(last.to) === last.to[0] || arrowAhead(way, from, back.rect)) && !(held && leaves(node, back.node, vertical))) {
        if (vertical && readFirst(back.node, from, down)) return;
        trail.pop();
        ran = true;
        p.focus(back.node, node);
        ends(back.node);
        column = last.column;
        return;
      }
    }

    /** What stands in line that way under `under`, less what is in `except`. */
    const inLine = (under: HostNode, except: HostNode) =>
      whole(collect(under, except, way, false), (some) => (vertical ? arrowColumn(way, from, some, column, (one) => stacked(node, one.node, way)) : arrowBeside(way, from, some)));

    let edge = false;
    let crossed = false;
    let passed = node;
    let child = node;
    for (let n = parent(node); n; child = n, n = parent(n)) {
      const axis = p.vertical(n);
      const scope = p.scope(n);
      const top = p.overlay(n) || !parent(n);
      if (!scope && p.ask(n, event)) return;
      if (axis === vertical) {
        if (held && edge && crossed) return;
        if (p.own(n, held)) {
          if (p.step(n, way)) {
            trail = [];
            ran = true;
            return;
          }
        } else {
          // First what else stands that way in the list's own child (a row's button over its cards).
          const to = (child !== passed && inLine(child, passed)) || along(n, child, node, way, from);
          if (to) return held && leaves(node, to.node, vertical) ? undefined : lead(to.node);
        }
        if (vertical && toEnd(n, down)) return;
        edge = true;
        passed = n;
      } else if (axis !== undefined && edge) crossed = true;
      if (scope || top) {
        const to = inLine(n, passed);
        if (to && !(held && leaves(node, to.node, vertical))) return lead(to.node);
        passed = n;
        if (scope) {
          if (held && (edge || ran)) return;
          if (p.ask(n, event)) return;
        }
        if (!top && scope !== "trap") continue;
        if (held) return;
        if (vertical && readBeside(n, down)) return;
        const far = aside(way, from, node, n);
        if (far) lead(far.node);
        else if (vertical) rest(node, down);
        return;
      }
    }
  };

  /** Nothing is in line: what stands beside the smallest group around the focus that has something there, else whatever lies further that way. */
  const aside = (way: ArrowWay, from: ArrowRect, node: HostNode, top: HostNode): Place | undefined => {
    const places = collect(top, node, way, false);
    if (!arrowVertical(way))
      for (let n = parent(node); n && n !== top; n = parent(n)) {
        const group = n;
        const r = rectOf(group);
        const to = arrowBeyond(way, from, places.filter((o) => o.rect.y < r.y + r.height - ARROW_TOUCH && o.rect.y + o.rect.height > r.y + ARROW_TOUCH && !inside(p, group, o.node)));
        if (to) return to;
      }
    return arrowBeyond(way, from, places);
  };

  return (event, node) => {
    if (event.ctrl || event.alt || event.meta || event.shift) return false;
    const way = arrowWay(event.key);
    if (way) {
      go(way, event, node);
      return true;
    }
    if (event.key !== "Enter") return false;
    // Nothing out of sight is pressed: it comes back into view first.
    const r = placeOf(node);
    for (let n = parent(node); n && !p.overlay(n); n = parent(n)) {
      const v = p.vertical(n) === undefined ? null : p.view(n);
      const start = p.vertical(n) ? r.y : r.x;
      const size = p.vertical(n) ? r.height : r.width;
      if (!v || (start + size > v.origin && start < v.origin + v.length)) continue;
      p.reveal(node);
      return true;
    }
    return false;
  };
}

/**
 * Keeps what has the focus whole in view when the page changes around it: rows that come before it, a longer label in
 * another language, a tile made larger, a list grown shorter than how far it had scrolled. `host` is the adapter with
 * `reveal`; `focused` gives the focused node while its focus look shows, else null (the pointer is in use: it stays where
 * it is). Nothing moves back what a scroll took away. Returns what an adapter calls after each key.
 */
export function keepInView(host: Pick<HostAdapter, "view" | "onScroll" | "listState">, p: Pick<ArrowPlatform, "parent" | "box" | "reveal">, focused: () => HostNode | null | undefined): () => void {
  let last: { node: HostNode; at: string; whole: boolean } | undefined;
  const read = (node: HostNode) => {
    const at: number[] = [];
    for (let n = p.parent(node); n; n = p.parent(n)) at.push(Math.round(host.listState!(n)?.offset ?? 0));
    const { width, height } = p.box(node);
    const x = host.view!(node, "horizontal");
    const y = host.view!(node, "vertical");
    // One larger than its view is seen as whole as it can be.
    const shown = (v: HostView, size: number) => (v.start < 1 && v.end > size - 1) || size > v.end - v.start;
    return { node, at: at.join(), whole: shown(x, width) && shown(y, height) };
  };
  const note = () => {
    const node = focused();
    last = node ? read(node) : undefined;
  };
  // For the app's whole life, outside the screen that happens to run this.
  runWithOwner(null, () => createRoot(() => createEffect(focused, note)));
  host.onScroll!(() => {
    const was = last;
    note();
    if (!last || !was || was.node !== last.node || !was.whole || last.whole || was.at !== last.at) return;
    p.reveal(last.node);
    note();
  });
  return note;
}
