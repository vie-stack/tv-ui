import { Show, createContext, createEffect, createSignal, omit, onCleanup, untrack, useContext, type Element } from "solid-js";
import {
  canScroll,
  dragScroll,
  pageScroll,
  scrollBarVisible,
  thumbGeometry,
  trackPressDirection,
  wheelScroll,
  type ScrollBarShow,
  type ScrollMetrics,
} from "@tv-ui/core/scroll-bar";
import type { Orientation } from "@tv-ui/core";
import { Box, useHost, type BoxProps, type BoxStyle, type HostNode, type Motion, type OmitProps } from "../host";
import { DefaultScrollBarContext, type ScrollBarFeature, type ScrollBarSlot } from "../list";
import { useReducedMotion } from "../motion";
import { useRound } from "../theme";

export type { ScrollBarShow, ScrollMetrics } from "@tv-ui/core/scroll-bar";

/** A scroll bar's drawn thickness when none is given: its track and thumb, at rest and under the pointer. */
export const SCROLL_BAR_THICKNESS = 5;
/** The width (or height) of a scroll bar's strip for the pointer when none is given. */
export const SCROLL_BAR_HIT = 16;

/** How thick a bar's box is across its list's edge: the pointer's strip, never thinner than what it draws. */
export function scrollBarAcross(options: { thickness?: number; hoverThickness?: number; hitThickness?: number }): number {
  const thickness = options.thickness ?? SCROLL_BAR_THICKNESS;
  return Math.max(thickness, options.hoverThickness ?? thickness, options.hitThickness ?? SCROLL_BAR_HIT);
}

const ScrollBarsContext = createContext<() => boolean>(() => true);

export interface ScrollBarProviderProps {
  /** Whether the scroll bars below are drawn. Off, they draw nothing and the wheel still scrolls. Default `true`. */
  enabled?: boolean;
  /**
   * The scroll bar every block below draws for its List when it is given no `scrollBar` of its own:
   * `bar={scrollBar({ drag: true })}`. A screen's page list, a grid, a settings list and a title's
   * page then scroll by the wheel, the bar, a drag and a swipe wherever their content is longer than
   * the screen; the rails take the wheel and a swipe and draw no bar. Leave it out on a TV, which has
   * no pointer: the blocks then draw what they drew without it. Read once. Default: none.
   */
  bar?: ScrollBarFeature;
  children?: Element;
}

/**
 * The app's scroll bars: the default bar of every block below (`bar`), and the app-wide switch
 * (`enabled`): every bar below it is drawn only while `enabled` is on, and it follows a change at
 * once (a "Show scroll bars" setting). Off, the wheel, a drag and a swipe still scroll; only the
 * bars are gone.
 */
export function ScrollBarProvider(props: ScrollBarProviderProps): Element {
  return (
    <ScrollBarsContext value={() => props.enabled !== false}>
      <DefaultScrollBarContext value={untrack(() => props.bar) ?? null}>{props.children}</DefaultScrollBarContext>
    </ScrollBarsContext>
  );
}

export interface ScrollBarProps extends OmitProps<BoxProps, "children" | "direction"> {
  /**
   * The container it follows and scrolls: a List's node, from its `ref`. A function is read in a
   * reactive scope, so the bar can be drawn before the list mounts (`target={list}` with
   * `const [list, setList] = createSignal<HostNode>()` and `ref={setList}` on the List).
   */
  target: HostNode | (() => HostNode | undefined) | undefined;
  /** `vertical` for a list that scrolls up and down, `horizontal` for a row. Read once. Default `vertical`. */
  orientation?: Orientation;
  /**
   * When it shows: `pointer` while the pointer is in use (a mouse moved, a wheel turned) and never
   * after a remote key; `scroll` while the content moves and while the pointer is over it; `always`.
   * `never` draws nothing, and the wheel still scrolls. Never when everything fits. Default `pointer`.
   */
  show?: ScrollBarShow;
  /** How long, in milliseconds, the bar stays after the content stops moving, with `show="scroll"`. Default 1000. */
  hideDelay?: number;
  /** Thickness of the drawn track and thumb. Default 5. */
  thickness?: number;
  /**
   * Thickness of the drawn track and thumb while the pointer is over the bar or drags it. Default
   * `thickness`: the bar does not grow, only the thumb's color changes.
   */
  hoverThickness?: number;
  /**
   * The bar's width (or height) for the pointer: a strip along the list's far edge this thick takes
   * the hover, a press and a drag, wider than the drawn bar so a mouse finds it easily. Never less
   * than the drawn bar. Default 16.
   */
  hitThickness?: number;
  /** The shortest the thumb gets on a very long content. Default 48. */
  minThumb?: number;
  /** Look of the track. */
  track?: BoxStyle;
  /** Look of the thumb. */
  thumb?: BoxStyle;
  /** Look of the thumb while the pointer is over the bar, over `thumb`. */
  thumbActive?: BoxStyle;
  /** Look of the thumb while the pointer drags it (or holds a press on the track), over `thumb`. Default `thumbActive`. */
  thumbPressed?: BoxStyle;
  /** How the bar fades (and grows, with a `hoverThickness`). Default 150 ms, ease-out; none while motion is reduced. */
  motion?: Motion;
  /**
   * The wheel and the trackpad scroll the container while the pointer is over it, by pixels: a
   * wheel's notch eases, a trackpad's swipe follows the fingers. Read once. Default `true`.
   */
  wheel?: boolean;
  /**
   * Press and drag scrolls the container through this bar, with the mouse, a finger or a pen: the
   * content follows the pointer, glides on after the release and stops at the ends, and the drag, the
   * wheel and the bar share one offset; a press that moves no more than a few pixels still clicks.
   * `{ snap: true }` settles on the nearest item's start. It needs the adapter's `dragScroll`
   * extension, which drags every list that scrolls, with this bar or without one; `drag` routes the
   * drag through the bar and adds `snap`. Read once. Default `false`.
   */
  drag?: boolean | { snap?: boolean };
  /** Called with the offset the bar scrolled the container to (a drag, a press on the track, the wheel). */
  onScroll?: (offset: number) => void;
}

/**
 * An unstyled scroll bar for a List: a track along the list's viewport and a thumb as long as the
 * share of the content that shows, as far along as the list has scrolled. The pointer drags the
 * thumb, a press on the track pages, and the wheel scrolls the list; hovering the bar or dragging it
 * changes only the thumb's look (`thumbActive`, `thumbPressed`), never its size.
 * It takes no focus and says nothing: the remote scrolls the list by moving focus, as before. It
 * needs the adapter's `scroll` (under @tv-ui/adapter-solidtv, its `scroll` extension); without
 * it, it draws nothing.
 */
export function ScrollBar(props: ScrollBarProps): Element {
  const round = useRound();
  const host = useHost();
  const scroll = host.scroll;
  if (!scroll) return null;
  const rest = omit(
    props,
    "target",
    "orientation",
    "show",
    "hideDelay",
    "thickness",
    "hoverThickness",
    "hitThickness",
    "minThumb",
    "track",
    "thumb",
    "thumbActive",
    "thumbPressed",
    "motion",
    "wheel",
    "drag",
    "onScroll",
    "width",
    "height",
    "ref",
  );
  const vertical = untrack(() => props.orientation !== "horizontal");
  const orientation: Orientation = vertical ? "vertical" : "horizontal";
  const reduced = useReducedMotion();
  const enabled = useContext(ScrollBarsContext);
  // Drawn at all: on by the app's switch and not `never`. Off, the bar takes no pointer either.
  const on = () => enabled() && props.show !== "never";
  const node = () => (typeof props.target === "function" ? (props.target as () => HostNode | undefined)() : props.target);

  // Written from the adapter's callbacks, which may run inside the effect that starts them.
  const own = { ownedWrite: true };
  const [metrics, setMetrics] = createSignal<ScrollMetrics>({ content: 0, viewport: 0, offset: 0 }, own);
  // Kept in step synchronously: Solid 2 commits `setMetrics` on the microtask flush, so a callback
  // in the same frame after `scroll.watch` (a drag's glide ticker) would otherwise read the last
  // frame's offset once `aim` clears and jump backwards.
  let current: ScrollMetrics = { content: 0, viewport: 0, offset: 0 };
  const [hovered, setHovered] = createSignal(false, own);
  const [dragging, setDragging] = createSignal(false, own);
  const [moving, setMoving] = createSignal(false, own);
  let still: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(still));

  const thickness = () => props.thickness ?? SCROLL_BAR_THICKNESS;
  const hoverThickness = () => props.hoverThickness ?? thickness();
  const minThumb = () => props.minThumb ?? 48;
  // Along the bar: its own length, else the viewport's. Across: the pointer's strip.
  const along = () => (vertical ? props.height : props.width) ?? metrics().viewport;
  const across = () => (vertical ? props.width : props.height) ?? scrollBarAcross(props);
  const thumb = () => thumbGeometry(metrics(), along(), minThumb());
  const active = () => hovered() || dragging();
  const drawn = () => (active() ? hoverThickness() : thickness());
  const visible = () =>
    scrollBarVisible({
      show: props.show ?? "pointer",
      scrollable: canScroll(metrics()),
      pointer: scroll.pointerActive(),
      scrolling: moving() || dragging(),
      hovered: hovered(),
    });

  // Where the last scroll the bar asked for is going: the wheel and a drag add to it while the list
  // is on its way (an eased notch, a burst of moves in one frame), and forget it once it gets there
  // or something else (a key scroll) moves the list away.
  let aim: number | undefined;
  let aimFrom = 0;
  const to = (offset: number, smooth = false) => {
    const target = node();
    if (!target) return;
    aimFrom = current.offset;
    aim = offset;
    scroll.scrollTo(target, orientation, offset, smooth && !reduced());
    props.onScroll?.(offset);
  };

  createEffect(node, (target) => {
    if (!target) return;
    return scroll.watch(target, orientation, (next) => {
      const moved = Math.abs(next.offset - current.offset) >= 0.5;
      current = next;
      if (aim !== undefined) {
        const lo = Math.min(aimFrom, aim) - 0.5;
        const hi = Math.max(aimFrom, aim) + 0.5;
        if (Math.abs(next.offset - aim) < 0.5 || next.offset < lo || next.offset > hi) aim = undefined;
      }
      setMetrics(next);
      if (!moved) return;
      setMoving(true);
      clearTimeout(still);
      still = setTimeout(() => setMoving(false), props.hideDelay ?? 1000);
    });
  });

  // The wheel and a drag scroll by deltas from where the last scroll is going; a drag keeps small
  // sub-pixel moves (`min`), and a 0 delta cancels any scroll still in flight.
  const by = (delta: number, smooth: boolean, min?: number) => {
    if (delta === 0) {
      if (aim !== undefined) {
        aim = undefined;
        const target = node();
        if (target) scroll.scrollTo(target, orientation, current.offset, false);
      }
      return false;
    }
    const next = wheelScroll(aim === undefined ? current : { ...current, offset: aim }, delta, min);
    if (next === null) return false;
    to(next, smooth);
    return true;
  };
  if (untrack(() => props.wheel !== false)) {
    createEffect(node, (target) => {
      if (!target) return;
      return scroll.wheel(target, orientation, (d, s) => by(d, s));
    });
  }
  const drag = untrack(() => props.drag);
  if (drag && scroll.drag) {
    const options = { snap: typeof drag === "object" && drag.snap === true };
    createEffect(node, (target) => {
      if (!target) return;
      return scroll.drag!(target, orientation, (d, s) => by(d, s, 1e-4), options);
    });
  }

  // A drag holds the offset and the point it started from.
  let thumbDrag: { offset: number; at: number } | undefined;
  const [bar, setBar] = createSignal<HostNode | undefined>(undefined, own);
  createEffect(() => (on() ? bar() : undefined), (b) => {
    if (!b) return;
    return scroll.bar(b, orientation, {
      hover: (over) => setHovered(over),
      down: (at) => {
        if (!untrack(visible)) return false;
        const m = current;
        const direction = trackPressDirection(thumbGeometry(m, untrack(along), untrack(minThumb)), at);
        const offset = direction !== 0 ? pageScroll(m, direction) : m.offset;
        if (direction !== 0) to(offset, true);
        thumbDrag = { offset, at };
        setDragging(true);
        return true;
      },
      move: (at) => {
        if (!thumbDrag) return;
        to(dragScroll(current, thumbDrag.offset, at - thumbDrag.at, untrack(along), untrack(minThumb)));
      },
      up: () => {
        thumbDrag = undefined;
        setDragging(false);
      },
    });
  });

  const transition = (): BoxProps["transition"] => {
    if (reduced()) return undefined;
    const motion = props.motion ?? { duration: 150, easing: "ease-out" };
    return vertical ? { alpha: motion, width: motion, x: motion } : { alpha: motion, height: motion, y: motion };
  };
  // The drawn track and thumb hug the far edge: the right of a vertical bar, the bottom of a row's.
  const edge = () => across() - drawn();
  const radius = () => round(drawn() / 2);
  const ref = (n: HostNode) => {
    setBar(n);
    if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(n);
  };

  return (
    <Show when={on()}>
      <Box {...rest} ref={ref} width={vertical ? across() : along()} height={vertical ? along() : across()} alpha={visible() ? 1 : 0} transition={transition()}>
        <Box
          style={props.track}
          x={vertical ? edge() : 0}
          y={vertical ? 0 : edge()}
          width={vertical ? drawn() : along()}
          height={vertical ? along() : drawn()}
          radius={props.track?.radius ?? radius()}
          transition={transition()}
        />
        <Box
          style={dragging() ? { ...props.thumb, ...props.thumbActive, ...props.thumbPressed } : hovered() ? { ...props.thumb, ...props.thumbActive } : props.thumb}
          x={vertical ? edge() : thumb().start}
          y={vertical ? thumb().start : edge()}
          width={vertical ? drawn() : thumb().length}
          height={vertical ? thumb().length : drawn()}
          radius={props.thumb?.radius ?? radius()}
          transition={transition()}
        />
      </Box>
    </Show>
  );
}

/** Props of the bar a {@link scrollBar} feature draws: everything but what the container supplies. */
export type ScrollBarOptions = OmitProps<ScrollBarProps, "target" | "orientation" | "x" | "y" | "width" | "height"> & {
  /**
   * `inside` draws the bar over the viewport's far edge (the right of a vertical list, the bottom of
   * a row); `outside` just past it. Default `inside` for a vertical list, `outside` for a row, so a
   * rail's bar sits under its cards.
   */
  placement?: "inside" | "outside";
  /**
   * Draw a bar on a row (a rail) too. Default `false`: a row draws none, and the wheel with Shift, a
   * sideways swipe and the remote still scroll it. A vertical list's bar follows `show`.
   */
  horizontal?: boolean;
};

/** What a {@link scrollBar} feature's bar shows: `never` on a row unless `horizontal` asks for it. */
export function scrollBarShow(slot: ScrollBarSlot, options: ScrollBarOptions): ScrollBarShow | undefined {
  return slot.orientation === "horizontal" && !options.horizontal ? "never" : options.show;
}

/** Where a bar of `across` thickness sits in a container's slot, and its size. */
export function scrollBarRect(slot: ScrollBarSlot, across: number, placement?: "inside" | "outside") {
  const vertical = slot.orientation === "vertical";
  const inside = (placement ?? (vertical ? "inside" : "outside")) === "inside";
  return vertical
    ? { x: slot.x + (slot.width ?? 0) - (inside ? across : 0), y: slot.y, width: across, height: slot.height }
    : { x: slot.x, y: slot.y + (slot.height ?? 0) - (inside ? across : 0), width: slot.width, height: across };
}

/**
 * A scroll bar for a block's List, for its `scrollBar` prop: `<CardGrid scrollBar={scrollBar({ thumb })} />`.
 * A row (a rail) gets the wheel and no bar, unless `horizontal` is on.
 * Unstyled: give it a look (`track`, `thumb`, `thumbActive`), or use the themed one from
 * `@tv-ui/component/scroll-bar`.
 */
export function scrollBar(options: ScrollBarOptions = {}): ScrollBarFeature {
  const rest = omit(options, "placement", "horizontal", "show");
  return (slot) => {
    const rect = () => scrollBarRect(slot, scrollBarAcross(options), options.placement);
    return (
      <ScrollBar
        {...rest}
        show={scrollBarShow(slot, options)}
        target={slot.target}
        orientation={slot.orientation}
        x={rect().x}
        y={rect().y}
        width={rect().width}
        height={rect().height}
      />
    );
  };
}
