// The touch extension: a finger on a phone or a tablet works the app as it works a native app, as
// under adapter-solidtv. A tap presses what it lands on, or the control nearest it within reach
// (`TOUCH_REACH`), and shows no hover look (a finger's pointer events never hover here); a finger that
// moves past the slop before it lifts is a swipe, which presses nothing; every gesture on the canvas is
// the app's (no page pan, no pinch or double-tap zoom, no pull to refresh); and with `scroll` and
// `dragScroll`, a swipe scrolls the list under it and glides on (./drag-scroll). Opt-in, after them:
// `render(app, renderer, { extensions: [scroll, dragScroll, touch] })`, from
// `@tv-ui/adapter-viestack/touch`. Nothing runs until the pointer starts. One finger drives a press or
// a drag at a time, the newest or the one that moves (the core's `hooks.input`).
import type { Node } from "@js-stack/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import { createPressTiming, nearestWithin, PRESS_FADE, pressStyle, showsPress, TOUCH_REACH, type ReachBox } from "@tv-ui/core";
import { createFingers, isDrag, TOUCH_SLOP } from "@tv-ui/core/scroll-bar";
import { internalOf, isDisabled, metas, onPointer, type PointerLayer, type StagePoint } from "./kit";

/**
 * Makes a finger work the app as it works a native app, while the pointer is on: the canvas takes
 * every gesture (`touch-action: none`: no page pan, no pinch or double-tap zoom), and Safari's own
 * pinch is kept from the page. A tap presses the node under it, or when it lands on none the enabled
 * focusable nearest it within `TOUCH_REACH` CSS pixels (in the overlay or the app it lands in), and
 * never shows the hover look. A finger that moves more than `TOUCH_SLOP` CSS pixels presses nothing.
 */
export const touch: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  // The finger down now: where it touched (page pixels) and the stage pixels per page pixel. A swipe
  // and the tap's own click forget it.
  let finger: { cx: number; cy: number; scale: number; near: Node | null } | undefined;
  let wrapped = false;

  /**
   * The focusable nearest (x, y) within reach under `scope`, its box cut by its clipping parents:
   * undefined when none is in reach, null when the nearest is disabled (a tap on a disabled control,
   * or nearer one than any other, presses nothing).
   */
  const within = (scope: Node, x: number, y: number): Node | null | undefined => {
    const nodes: Node[] = [];
    const boxes: ReachBox[] = [];
    const visit = (node: Node, clip: ReachBox | null) => {
      if (node._hidden || node._alpha === 0) return;
      const r = k.rect(node);
      let box: ReachBox = { x: r.x, y: r.y, width: r.w, height: r.h };
      if (clip) {
        const x0 = Math.max(box.x, clip.x);
        const y0 = Math.max(box.y, clip.y);
        box = { x: x0, y: y0, width: Math.min(box.x + box.width, clip.x + clip.width) - x0, height: Math.min(box.y + box.height, clip.y + clip.height) - y0 };
      }
      if (box.width < 0 || box.height < 0) return;
      if (metas.get(node)?.kind === "focusable") {
        nodes.push(node);
        boxes.push(box);
      }
      for (const child of node.children) visit(child, node._clip ? box : clip);
    };
    visit(scope, null);
    const i = nearestWithin(boxes, x, y, TOUCH_REACH * (finger?.scale ?? 1));
    return i < 0 ? undefined : isDisabled(metas.get(nodes[i]!)!) ? null : nodes[i]!;
  };
  // The overlay extension asks `reach` for the layer a press lands in (a docked panel's controls may
  // reach past its overlay's box), the pointer target `near` before it takes a press.
  k.near = () => finger?.near ?? null;
  k.reach = (scope, x, y) => (finger ? (within(scope, x, y) ?? null) : null);

  /**
   * Where a tap that pressed nothing goes: the overlays topmost first, down to the first whose box
   * holds the point (a modal's scrim, which holds no control, ends it there), else the app.
   */
  const nearAt = (x: number, y: number): Node | null => {
    const overlays = k.overlayRoot.children;
    for (let i = overlays.length - 1; i >= 0; i--) {
      const o = overlays[i]!;
      if (metas.get(o)?.props.inert) continue;
      const near = within(o, x, y);
      if (near !== undefined) return near;
      const r = k.rect(o);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return null;
    }
    return within(k.app, x, y) ?? null;
  };

  /** Whether `node` still takes presses: on the stage, enabled, in no layer that lets presses through. */
  const live = (node: Node): boolean => {
    const m = metas.get(node);
    if (!m || isDisabled(m)) return false;
    for (let n: Node | null = node; n; n = n.parent) {
      if (n.parent === k.overlayRoot && metas.get(n)?.props.inert) return false;
      if (n === k.stage.root) return true;
    }
    return false;
  };

  // A finger's (or a pen's) press shows `$active` on the focusable it is on a moment after it comes
  // down (core's `createPressTiming`), until it lifts, is cancelled, or a drag or a swipe takes it
  // (`cancelClick`); then its look eases out (`pressMotion`, read by the core's `styleBox`). The mouse never
  // shows it.
  const look = createPressTiming<Node>(
    (node) => metas.get(node)?.setPressedOn?.(true),
    (node) => metas.get(node)?.setPressedOn?.(false),
  );
  // The boxes whose press look showed at their style's last run: when it goes, its keys ease back.
  const shown = new WeakSet<object>();
  const ease = { duration: PRESS_FADE, easing: "ease-out" };
  k.pressMotion = (node, active, look, transition) => {
    const went = !active && shown.has(node) && look;
    if (active) shown.add(node);
    else shown.delete(node);
    if (!went) return transition;
    const out: Record<string, unknown> = { ...(transition as object) };
    for (const key in look as object) out[key] = ease;
    return out;
  };
  const cancelClick = k.cancelClick;
  k.cancelClick = () => {
    cancelClick();
    look.cancel();
  };
  // One finger drives at a time, as under adapter-solidtv (core's `createFingers`): the newest one down, or
  // one that moves while that one rests. When another takes over, the press of the one before ends for every
  // layer as a cancel (it presses nothing; a drag lets go there), and the other's begins where it was. Only
  // the layers that hear every finger at once (`multi`: a pinch) hear the others. So no list follows two
  // fingers or jumps from one to the other, and a thumb that rests, or lands before the other lifts, holds
  // no page still. With more than one down none presses. The fingers come from the page's events, and an app
  // may keep one's lift to itself (a pinch of its own, in a capturing listener): a finger the browser calls
  // primary came down on a bare screen, so every finger before it has lifted.
  const fingers = createFingers<StagePoint>();
  let several = false;
  const multi = (layer: PointerLayer) => layer.multi === true;
  const single = (layer: PointerLayer) => !multi(layer);
  const end = (was: StagePoint | undefined) => void (was && k.dispatch("up", { ...was, buttons: 0 }, true, single));
  const input = k.hooks.input;
  k.hooks.input = (kind, p) => {
    const id = p.id;
    if (p.type === "mouse" || id === undefined) return input?.(kind, p);
    if (kind === "down") {
      if (p.primary) end(fingers.clear());
      several = fingers.ids().length > 0;
      end(fingers.down(id, p));
    } else if (kind === "move") {
      // A pinch's fingers are its target's.
      if (several && k.holds?.(id)) return multi;
      const turn = fingers.move(id, p);
      if (!turn.drives) return several ? multi : input?.(kind, p);
      if (turn.from) {
        end(turn.ended);
        k.dispatch("down", { ...turn.from, buttons: 1 }, undefined, single);
      }
    } else if (kind === "up") {
      const drove = fingers.up(id);
      if (several && !drove) return multi;
    }
    return input?.(kind, p);
  };
  k.addLayer({
    // Just after the click's (the core's, 40): with another finger down, a press is a drag or nothing.
    order: 40.5,
    down() {
      if (several) k.cancelClick();
    },
  });
  k.addLayer({
    // After the layers that take a press of their own (a scroll bar's, a caught glide's), before the
    // core's: it only watches.
    order: 19.5,
    down(p) {
      look.down(k.pressableAt(p.x, p.y) ?? undefined, p.button === 0 && showsPress(p.type));
    },
    up(_p, canceled) {
      if (canceled) look.cancel();
      else look.up();
    },
  });
  k.hooks.near = () => finger?.near ?? null;
  k.addLayer({
    // First: it only watches, and the press goes on to the others.
    order: 0,
    down(p) {
      // The click hook is wrapped at the first press, once every extension (the overlay's among them,
      // in any order) has set its own.
      if (!wrapped) {
        wrapped = true;
        const click = k.hooks.click;
        // A tap that lands on nothing pressable presses the nearest control within reach.
        k.hooks.click = (x, y) => {
          const node = click ? click(x, y) : k.pressableAt(x, y);
          const tap = finger;
          finger = undefined;
          return node ?? (tap?.near && live(tap.near) ? tap.near : null);
        };
      }
      const canvas = k.stage.canvas as { getBoundingClientRect?(): { width: number } } | undefined;
      const width = canvas?.getBoundingClientRect?.().width;
      finger = p.type === "touch" ? { cx: p.clientX, cy: p.clientY, scale: width ? k.stage.width / width : 1, near: null } : undefined;
      // Found as the finger goes down, before a press outside closes a layer: the tap's click presses
      // it only while it still takes presses.
      if (finger && !k.pressableAt(p.x, p.y)) finger.near = nearAt(p.x, p.y);
    },
    move(p) {
      // The mouse beside the finger (a laptop's touch screen) hovers what is under it, never near it.
      if (p.type === "mouse") finger = undefined;
      // A swipe is no tap, whether or not a list scrolled under it.
      else if (finger && isDrag(p.clientX - finger.cx, p.clientY - finger.cy, TOUCH_SLOP)) {
        finger = undefined;
        k.cancelClick();
      }
    },
  });

  onPointer(k, () => {
    const canvas = k.stage.canvas as (Partial<EventTarget> & { style?: { touchAction?: string } }) | undefined;
    if (canvas?.style) canvas.style.touchAction = "none";
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    // A finger's move is the app's from the first: a phone's browser that still took one for a gesture of
    // its own (its bars, the page's bounce) would cancel the pointer mid-swipe, and the list would stop.
    const onTouch = (e: Event) => void (e.cancelable && e.preventDefault());
    canvas?.addEventListener?.("touchmove", onTouch, { passive: false });
    // Safari's own pinch, which `touch-action` does not always stop.
    const onGesture = (e: Event) => e.preventDefault();
    const options = { capture: true, passive: false };
    window.addEventListener("gesturestart", onGesture, options);
    window.addEventListener("gesturechange", onGesture, options);
    return () => {
      canvas?.removeEventListener?.("touchmove", onTouch);
      window.removeEventListener("gesturestart", onGesture, options);
      window.removeEventListener("gesturechange", onGesture, options);
    };
  });
  return { ...adapter, pressLook: pressStyle };
};
