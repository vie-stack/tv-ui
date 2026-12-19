// Spring scroll, as under adapter-solidtv: the scroll a remote's key gives a list runs on a spring
// instead of the default 250 ms ease. A held key sends the spring on with the speed it has, so the list
// glides instead of stopping and jumping per key on a slow TV; each frame moves it on at most
// `SPRING_SCROLL_MAX_STEP` ms (a long frame does not make it jump), and it stops on its target instead
// of passing it. A list that lays out again while it glides (a row grows, a grid makes its rows) is sent
// on by the same spring. The wheel, a drag, touch, a scroll bar, a click, Back and `useFocus` scroll as
// they always do; so does a list with motion off. Event-driven: the renderer's animator runs the spring.
// Opt-in: `render(app, renderer, { extensions: [springScroll({ settle: 700 })] })`, from
// `@tv-ui/adapter-viestack/spring-scroll`. Without it, `springScroll` on a list is ignored.
import type { Node } from "@js-stack/renderer";
import type { Animation, SpringOptions } from "@js-stack/renderer/animation";
import type { HostAdapterExtension } from "@tv-ui/base";
import { SPRING_SCROLL_MAX_STEP, SPRING_SCROLL_PRECISION, keepInMargin, paceSpringScroll, scrollMarginOf, springScrollChase, springScrollOf, type ScrollMargin, type SpringScrollPace, type SpringScrollSettle, type SpringScrollSpring, microtask } from "@tv-ui/core";
import { contains, heldBy, internalOf, metas, type VieStackInternal } from "./kit";
import { reveal } from "./reveal";

/** The app's spring scroll. */
export interface SpringScrollOptions {
  /** How long a key's step takes to come to rest: ms, or `"soft"` (700) or `"firm"` (400). Default `"soft"`. */
  settle?: SpringScrollSettle;
  /** Every list glides unless it says `springScroll={false}`. With false, only lists that say `springScroll`. Default true. */
  all?: boolean;
  /**
   * How far, in pixels, a held key's scroll may trail the focus: the spring stiffens as keys come
   * faster, so the list stays within this of its target and rests soon after the key is let go.
   * Default 400 (`SPRING_SCROLL_MAX_LAG`, about a row of a page); `Infinity` for no bound.
   */
  maxLag?: number;
}

/**
 * Turns on the spring scroll for the remote's keys: `springScroll()` for every list at the default
 * settle time, `springScroll({ settle: 450 })` for a firmer glide, `springScroll({ all: false })` for
 * only the lists that ask (`<List springScroll>`). A list's own `springScroll` overrides the app's.
 */
export function springScroll(options: SpringScrollOptions = {}): HostAdapterExtension {
  const all = options.all !== false;
  const app = springScrollOf(options.settle);
  const maxLag = options.maxLag;
  const applied = new WeakSet<VieStackInternal>();
  return (base) => {
    // The reveal first, whatever order the app lists them in: the spring's hooks then wrap its own, so
    // its catch-up is skipped for a gliding list.
    const adapter = reveal(base);
    const k = internalOf(adapter);
    if (applied.has(k)) return adapter;
    applied.add(k);
    // Whether the focus change running now comes from a remote key (not the wheel's arrows): a key
    // layer hears each real key just before the focus engine moves the focus for it.
    let key = false;
    // Counts the keys: one key may send a list on twice (the reveal, then its margins).
    let keys = 0;
    const counted = new WeakMap<Node, number>();
    // The focus the last key gave.
    let last: Node | null = null;
    // Where each vertical list around the focus was going when the key came: a grid's row is kept in
    // the margins from there (the reveal may since have moved the page to show the whole grid).
    const before = new Map<Node, number>();
    k.addKeyLayer(() => {
      keys++;
      if (key) return;
      key = true;
      before.clear();
      for (let list = last && k.kitParent(last); list; list = k.kitParent(list)) {
        const m = metas.get(list);
        if (m?.content && m.vertical) before.set(list, m.offset);
      }
      microtask(() => (key = false));
    });
    // The spring each list's content runs now, and how fast keys move its target.
    const gliding = new WeakMap<Node, { run: Animation; on: SpringOptions }>();
    k.spring = (content) => gliding.get(content)?.on;
    const paces = new WeakMap<Node, SpringScrollPace>();
    const springOf = (list: Node): SpringScrollSpring | null => {
      const own = metas.get(list)?.props.springScroll as boolean | SpringScrollSettle | undefined;
      if (own === undefined || own === true) return own || all ? app : null;
      return own === false ? null : springScrollOf(own);
    };
    // A list whose child holds rows of its own (a grid in a page) keeps the focused row, not only the
    // focused card, between its margins (`scrollMargin`, else its edges), as it keeps a row that is a
    // child of its own: moving as little as it takes, so a key to a row below the view moves the page by
    // that row's step (a row and its gap), as from rail to rail, and a key to a row already in full view
    // (back up the grid, along a row) moves nothing. The reveal and the margins placed the list for the
    // focused card (they may leave the row's title out); this moves it on from where they placed it.
    // The list a key moved on so, and where it keeps the focus: a layout that follows (cards made as
    // they come into view, which the reveal and the margins answer) leaves the focus there.
    let hold: { list: Node; at: number } | null = null;
    // While this extension moves a list itself: a key's glide, though the key's task is over.
    let following = false;
    const move = (list: Node, next: number) => {
      following = true;
      try {
        k.setOffset(list, next, true);
      } finally {
        following = false;
      }
    };
    const { focused: prevFocused, laidOut: prevLaidOut } = k.hooks;
    const prevSettle = k.settle;
    k.settle = () => {
      prevSettle?.();
      hold = null;
    };
    /** Puts the focus back where the key left it, once the reveal or the margins moved the list. */
    const keep = () => {
      if (!hold || !last || k.focused() !== last) return;
      const m = metas.get(hold.list)!;
      const next = Math.min(k.geometry(hold.list).max, Math.max(0, m.offset + k.placeOf(last, "vertical") - hold.at));
      if (Math.abs(next - m.offset) >= 0.5) move(hold.list, next);
    };
    k.hooks.laidOut = (list) => {
      prevLaidOut?.(list);
      // A list in it or around it laid out (the reveal may have sent it back to show the whole child).
      if (hold && (contains(list, hold.list) || contains(hold.list, list))) keep();
    };
    k.hooks.focused = (node, byPointer, instant) => {
      prevFocused?.(node, byPointer, instant);
      // The same focus given again (as a row lays out): it stays where the key left it.
      if (node && node === last && hold) return keep();
      hold = null;
      const from = last;
      last = node;
      if (!node || !from || !key || byPointer || instant) return;
      // Once every other extension placed the lists for this focus (the margins, the reveal), in
      // whatever order they were applied.
      microtask(() => {
        if (k.focused() !== node || !contains(k.app, from)) return;
        // The row: the child, nearest the focus, of a vertical list inside the gliding one.
        let row: Node | null = null;
        let inner: Node | null = null;
        for (let child = node, list = k.kitParent(node); list; child = list, list = k.kitParent(list)) {
          const m = metas.get(list);
          if (!m?.content || m.virtual || !m.vertical || !m.content.children.includes(child)) continue;
          if (!row) {
            row = child;
            inner = list;
            continue;
          }
          // A list that scrolls itself is one row of this one: the margins placed it, whole.
          if (!springOf(list) || k.geometry(inner!).max > 0) return;
          // The list's margins, read here: the margins' own module is not needed.
          const { start, end, center } = scrollMarginOf(m.props.scrollMargin as number | ScrollMargin | undefined);
          // A centred list centres the grid's row itself (the margins' extension).
          if (center) return;
          const g = k.geometry(list);
          const at = k.placeOf(row, "vertical") - k.placeOf(m.content, "vertical");
          const view = g.cut ? g.end - g.origin : g.view;
          const next = keepInMargin(before.get(list) ?? m.offset, at, row._h, view, g.max, start, end);
          if (Math.abs(next - m.offset) >= 0.5) move(list, next);
          hold = { list, at: k.placeOf(node, "vertical") };
          return;
        }
      });
    };
    // A vertical list inside a gliding one whose own box holds all its rows (a grid in a page, as tall
    // as its rows) does not scroll itself, even where the stage cuts it: the page scrolls it, row by
    // row. Else the grid would scroll its rows one way while the page glides the other. One in a clip
    // box shorter than its rows scrolls itself there.
    const prevGeometry = k.hooks.geometry;
    k.hooks.geometry = (list, measured) => {
      const g = prevGeometry ? prevGeometry(list, measured) : measured;
      const m = metas.get(list);
      if (g.max <= 0 || !m?.vertical || m.virtual) return g;
      for (let p = k.kitParent(list); p; p = k.kitParent(p)) {
        const outer = metas.get(p);
        if (outer?.content && outer.vertical && springOf(p)) return !heldBy(list, p, true, g.length) ? g : { ...g, view: list._h, max: 0, cut: false };
      }
      return g;
    };
    // A spring trails a held key by no more than its speed asks (it never falls behind on its own), so
    // it takes no catch-up jump (the reveal's `catchUp`): a jump is a throw.
    const prevEasing = k.hooks.easing;
    k.hooks.easing = (content, axis, previous, next) => {
      if (key && content.parent && springOf(content.parent)) return;
      prevEasing?.(content, axis, previous, next);
    };
    const prev = k.hooks.scroll;
    k.hooks.scroll = (list, content, axis, to, step, animator) => {
      if (prev?.(list, content, axis, to, step, animator)) return true;
      // A key's step starts a spring; a list sent on while it glides (it laid out again) keeps it.
      if (!(following || (step ? key : gliding.has(content)))) return false;
      const own = springOf(list);
      if (!own) return false;
      // A key's target sets the pace; the spring stiffens with it, so a held key never leaves it far behind.
      let pace = paces.get(content);
      if (step && key) {
        paces.set(content, (pace = paceSpringScroll(pace, to, performance.now(), counted.get(content) === keys)));
        counted.set(content, keys);
      }
      const spring = springScrollChase(own, pace?.speed ?? 0, maxLag);
      const on = { ...spring, precision: SPRING_SCROLL_PRECISION, maxStep: SPRING_SCROLL_MAX_STEP, overshoot: false };
      const run = animator.spring(content, { [axis]: to }, on);
      gliding.set(content, { run, on });
      void run.finished.then(() => gliding.get(content)?.run === run && gliding.delete(content));
      return true;
    };
    return adapter;
  };
}
