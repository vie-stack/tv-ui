// How a focus mask gets to a new place while the page around it scrolls (part of `fixedFocus`), as under
// adapter-viestack. The mask lies in the page's box, so it draws where the page's scroll puts it. Given the
// page's own motion (its transition's settings, or the spring that glides it), from where it draws to its
// new place, the two add up: a place that ends where it was on the stage never moves there, and one that
// ends elsewhere moves by that difference alone, in step with the page. The mask keeps its own motion
// while the page rests. Nothing here runs per frame: the renderer's animations (or the spring's frames)
// move the page and the mask alike.
import { Config, type ElementNode } from "@solidtv/solid";
import type { HostAdapter, Motion } from "@tv-ui/base";
import { withoutAnimation } from "./instant";
import { listHooks } from "./list-hooks";
import { toNodeTransition } from "./translate";
import { goingTo, isList, onScroll, orientationOf } from "./view";

type Axis = "x" | "y";
type Lng = Record<Axis, number> & { animateProp?: (name: string, value: number, settings: object) => unknown };

/** A mask on its way along one axis. */
interface Slide {
  to: number;
  /** The mask's own motion, as @solidtv/solid's settings. */
  own: object;
  /** What it runs on now, and which of the page's eases it started with. */
  on?: object;
  leg?: number;
  /** How much of the page's catch-up (the reveal's `trailAtMost`) the mask took back in this key. */
  jump: number;
}

const slides = { x: new Map<ElementNode, Slide>(), y: new Map<ElementNode, Slide>() };
// What the catch-up moved each list by since the last key.
const jumps = new Map<ElementNode, number>();
// How many times each list's ease was sent on: each starts it again.
const legs = new WeakMap<ElementNode, number>();
const AT_ONCE = { duration: 0 };

const lngOf = (node: ElementNode) => node.lng as unknown as Lng;

/** The nearest list around `node` that is on its way along `axis`. */
function moving(node: ElementNode, axis: Axis): ElementNode | undefined {
  for (let p = node.parent; p; p = p.parent)
    if (isList(p) && (orientationOf(p) === "vertical") === (axis === "y") && Math.abs(goingTo(p, orientationOf(p)) - lngOf(p)?.[axis]) > 0.001) return p;
  return undefined;
}

/** The settings a list's own transition eases it with. */
function easeOf(list: ElementNode, axis: Axis): object {
  const t = list.transition as boolean | Record<string, object | boolean | undefined> | undefined;
  const own = typeof t === "object" ? t[axis] : undefined;
  return typeof own === "object" ? own : (list.animationSettings ?? AT_ONCE);
}

function send(node: ElementNode, axis: Axis, s: Slide): void {
  const lng = lngOf(node);
  const page = moving(node, axis);
  const jump = page ? (jumps.get(page) ?? 0) : s.jump;
  const jumped = jump !== s.jump;
  if (jumped) lng[axis] += s.jump - jump;
  s.jump = jump;
  // A spring the mask already runs keeps its speed, though the page has come to rest.
  if (listHooks.glide?.(node, axis, s.to, page ?? node)) {
    s.on = undefined;
    return;
  }
  const on = page ? easeOf(page, axis) : s.own;
  // One already going there the same way goes on, unless the page's own ease started again.
  const leg = page && legs.get(page);
  if (!jumped && s.on === on && s.leg === leg) return;
  s.on = on;
  s.leg = leg;
  lng.animateProp!(axis, s.to, on);
}

/** Moves a focus mask to its place (see `HostAdapter.slideMask`). */
export const slideMask: NonNullable<HostAdapter["slideMask"]> = (host, to, motion: Motion) => {
  const node = host as ElementNode;
  const lng = lngOf(node);
  for (const axis of ["x", "y"] as const) {
    const on = slides[axis];
    // The masks that got there are done.
    for (const [n, s] of on) if (n !== node && (!lngOf(n) || lngOf(n)[axis] === s.to)) on.delete(n);
    const s = on.get(node);
    if (motion.duration <= 0 || !node.rendered || !lng?.animateProp || !Config.animationsEnabled) {
      on.delete(node);
      listHooks.glide?.(node, axis, to[axis]);
      lng?.animateProp?.(axis, to[axis], AT_ONCE);
      withoutAnimation(() => (node[axis] = to[axis]));
    } else if ((s ? s.to : lng[axis]) !== to[axis]) {
      const next: Slide = { to: to[axis], own: (toNodeTransition({ x: motion }) as { x: object }).x, jump: s?.jump ?? 0 };
      on.set(node, next);
      send(node, axis, next);
    }
  }
};

const contains = (outer: ElementNode, node: ElementNode) => {
  for (let n: ElementNode | undefined = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

/** Starts hearing the lists, once for the app: a page sent on takes the masks in it along. */
export function maskSlides(): void {
  listHooks.sent = (list, by) => {
    legs.set(list, (legs.get(list) ?? 0) + 1);
    if (!by) return;
    // Until the key's task, and what it queued, is done.
    if (!jumps.size)
      setTimeout(() => {
        jumps.clear();
        for (const on of [slides.x, slides.y]) for (const s of on.values()) s.jump = 0;
      });
    jumps.set(list, (jumps.get(list) ?? 0) + by);
  };
  onScroll((lists) => {
    for (const list of lists ?? []) {
      const axis = orientationOf(list) === "vertical" ? "y" : "x";
      for (const [node, s] of slides[axis]) if (lngOf(node) && lngOf(node)[axis] !== s.to && contains(list, node)) send(node, axis, s);
    }
  });
}
