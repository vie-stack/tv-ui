// How a focus mask gets to a new place while the page around it scrolls (part of `fixedFocus`). The mask
// lies in the page's content, so it draws where the page's scroll puts it. Given the page's own motion
// (the same ease, or the same spring), from where it draws to its new place, the two add up: a place that
// ends where it was on the stage never moves there, and one that ends elsewhere moves by that difference
// alone, in step with the page. The mask keeps its own motion while the page rests (Left and Right, the
// page's end). Nothing here runs per frame: the renderer's animator runs the page and the mask alike.
import type { Node } from "@js-stack/renderer";
import { createAnimator, type Animation, type Animator, type SpringOptions } from "@js-stack/renderer/animation";
import type { HostAdapter, Motion } from "@tv-ui/base";
import { easingToFunction } from "@tv-ui/core";
import { contains, metas, type VieStackInternal } from "./kit";

/** A mask on its way along one axis. */
interface Slide {
  to: number;
  motion: Motion;
  run?: Animation;
  /** The page's spring, while the mask runs on it. */
  spring?: SpringOptions;
  /** The tween's length, and where the page was going as it started. */
  ms?: number;
  page?: number;
  /** How much of the page's catch-up (`hooks.easing`) the mask took back since the last frame. */
  jump: number;
}

/** Wraps the list hooks to send each moving mask on with its page; returns the adapter's `slideMask`. */
export function maskSlides(k: VieStackInternal): NonNullable<HostAdapter["slideMask"]> {
  const slides = { x: new Map<Node, Slide>(), y: new Map<Node, Slide>() };
  // What the reveal's catch-up moved each list's content by since the last frame, and from where.
  const jumps = new Map<Node, { from: number; by: number }>();
  // The core's animator, which runs the lists' springs, and one for the tweens here.
  let springs: Animator | undefined;
  let tweens: Animator | undefined;

  /** The content of the nearest list around `node` that is on its way along `axis`. */
  const moving = (node: Node, axis: "x" | "y") => {
    for (let n: Node | null = node; n?.parent; n = n.parent) {
      const m = metas.get(n.parent);
      if (m?.content === n && m.vertical === (axis === "y") && n[axis] !== -m.offset) return n;
    }
    return null;
  };

  const send = (node: Node, axis: "x" | "y", s: Slide) => {
    const page = moving(node, axis);
    const jump = page ? (jumps.get(page)?.by ?? 0) : s.jump;
    const jumped = jump !== s.jump;
    if (jumped) node[axis] += s.jump - jump;
    s.jump = jump;
    // A spring the mask already runs keeps its speed, though the page has come to rest.
    const going = page ? metas.get(page.parent!)!.offset : undefined;
    const spring = page ? k.spring?.(page) : s.spring;
    const ms = spring ? undefined : page ? (k.options.scrollDuration ?? 250) : s.motion.duration;
    let run: Animation;
    if (spring && springs) {
      tweens?.stop(node, axis);
      run = springs.spring(node, { [axis]: s.to }, spring);
    } else {
      springs?.stop(node, axis);
      tweens ??= createAnimator(k.stage as never);
      // One already going there goes on, unless the page's own ease started again (it was sent
      // elsewhere, maybe there and back by one key).
      if (jumped || ms !== s.ms || going !== s.page) tweens.stop(node, axis);
      run = tweens.tween(node, { [axis]: s.to }, { duration: ms!, easing: page || s.motion.easing === undefined ? undefined : easingToFunction(s.motion.easing) });
    }
    s.spring = spring;
    s.ms = ms;
    s.page = going;
    s.run = run;
    void run.finished.then(() => s.run === run && slides[axis].get(node) === s && slides[axis].delete(node));
  };

  /** What the masks took back is drawn (or the next key starts from it). */
  const taken = () => {
    for (const on of [slides.x, slides.y]) for (const s of on.values()) s.jump = 0;
  };

  const { scrolled: prevScrolled, easing: prevEasing, scroll: prevScroll } = k.hooks;
  k.hooks.easing = (content, axis, previous, next) => {
    const from = content[axis];
    prevEasing?.(content, axis, previous, next);
    const by = content[axis] - from;
    const before = jumps.get(content);
    if (!before && !by) return;
    // Called again from the same start, the same key sends the list on further; from another, a new key.
    if (before && before.from !== from) taken();
    if (!jumps.size) {
      const stop = k.frames(() => {
        stop();
        jumps.clear();
        taken();
      });
    }
    jumps.set(content, { from, by });
  };
  k.hooks.scroll = (list, content, axis, to, step, animator) => {
    springs = animator;
    return !!prevScroll?.(list, content, axis, to, step, animator);
  };
  // The page was sent on (by the key that moved the mask, a margin, a layout): so are the masks in it.
  k.hooks.scrolled = (list) => {
    prevScrolled?.(list);
    const m = list && metas.get(list);
    if (!m?.content) return;
    const axis = m.vertical ? "y" : "x";
    for (const [node, s] of [...slides[axis]]) if (contains(list!, node)) send(node, axis, s);
  };

  return (host, to, motion) => {
    const node = host as Node;
    for (const axis of ["x", "y"] as const) {
      const on = slides[axis];
      const s = on.get(node);
      if (motion.duration <= 0 || k.options.animate === false || !("canvas" in k.stage)) {
        on.delete(node);
        springs?.stop(node, axis);
        tweens?.stop(node, axis);
        node[axis] = to[axis];
      } else if (s ? s.to !== to[axis] : node[axis] !== to[axis]) {
        const next: Slide = s ?? { to: 0, motion, jump: 0 };
        next.to = to[axis];
        next.motion = motion;
        on.set(node, next);
        send(node, axis, next);
      }
    }
  };
}
