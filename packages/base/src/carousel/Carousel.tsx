import { createContext, createEffect, createMemo, createSignal, omit, onCleanup, untrack, useContext, type Element } from "solid-js";
import {
  TOUCH_SLOP,
  VERTICAL_BIAS,
  carouselDrag,
  carouselIndexAt,
  carouselLabel,
  carouselOffset,
  carouselSnap,
  carouselStep,
  carouselTrackSize,
  dragAxis,
  isDrag,
  type CarouselAlign,
  type CarouselGeometry,
  type Orientation,
} from "@tv-ui/core";
import { keepSample, releaseVelocity, type DragSample } from "@tv-ui/core/scroll-bar";
import { Box, Focusable, useAnnounce, useFocus, type BoxProps, type FocusableProps, type HostNode, type HostPointerEvent, type Motion, type OmitProps } from "../host";

/** What the parts of a carousel share. Read it with {@link useCarousel}. */
export interface CarouselContextValue {
  /** Number of items. */
  count: () => number;
  /** The selected item. */
  selected: () => number;
  /** Selects item `index`, as a key or a click would: announced, and `onSelectedChange` hears it. */
  select: (index: number) => void;
  /** Selects the next (`1`) or previous (`-1`) item; false at an end without `loop`. */
  step: (step: -1 | 1) => boolean;
  /** Whether `step(step)` would move. */
  canStep: (step: -1 | 1) => boolean;
  orientation: () => Orientation;
  loop: () => boolean;
  /** Autoplay is on and not paused (by focus, a drag or the user). */
  playing: () => boolean;
  /** Pauses (`false`) or resumes (`true`) autoplay, as a play/pause control does. */
  setPlaying: (playing: boolean) => void;
  /** Whether the viewport has focus. */
  focused: () => boolean;
  /** One item's size, as the viewport lays items out. */
  itemSize: () => { width: number; height: number };
  /** Gives focus to the viewport, the carousel's focus stop. */
  focusViewport: () => void;
}

const CarouselContext = createContext<CarouselContextValue | null>(null);

/** The nearest carousel, for items and controls of your own. Throws outside a {@link Carousel}. */
export function useCarousel(): CarouselContextValue {
  const context = useContext(CarouselContext);
  if (!context) throw new Error("useCarousel: no Carousel above this component");
  return context;
}

export interface CarouselProps extends BoxProps {
  /** Number of items. */
  count: number;
  /** The selected item (controlled). */
  selected?: number;
  /** The item selected first (uncontrolled). Default 0. Read once. */
  defaultSelected?: number;
  /** Called with the item the user, or autoplay, selects. */
  onSelectedChange?: (index: number) => void;
  /** `horizontal` (the default) steps with Left/Right, `vertical` with Up/Down. */
  orientation?: Orientation;
  /** Past the last item, continue at the first, and the other way round. */
  loop?: boolean;
  /**
   * Dragged past the first or the last item (without `loop`), the track gives less and less and springs back, as a
   * phone's own pages do. Default `false`: it follows the pointer, and springs back.
   */
  rubberBand?: boolean;
  /**
   * Moves to the next item every this many milliseconds, back to the first after the last. Pauses
   * while the carousel has focus or is dragged, and while `setPlaying(false)` holds it. Off by default.
   */
  autoplay?: number;
  /** Pause autoplay while the carousel has focus. Default `true`: a viewer reading an item is not hurried. */
  pauseOnFocus?: boolean;
  /** Names the carousel when it takes focus: `"Featured"`. */
  label?: string;
  /** Names item `index` when it is selected: its title. */
  itemLabel?: (index: number) => string | undefined;
  /** Called on OK, or a tap on the selected item, with its index. */
  onPress?: (index: number) => void;
  /** The viewport takes focus when it mounts. */
  autofocus?: boolean;
}

/**
 * A row (or column) of items seen through a viewport, one selected at a time: a hero banner, a
 * rail of posters, a gallery. It holds the selection and shares it with its parts:
 * {@link CarouselContent} (the viewport, which takes focus), {@link CarouselItem},
 * {@link CarouselPrevious}, {@link CarouselNext} and {@link CarouselPagination}. Layout and look
 * come from the props you pass.
 */
export function Carousel(props: CarouselProps) {
  const say = useAnnounce();
  const focus = useFocus();
  const [own, setOwn] = createSignal(untrack(() => props.defaultSelected ?? 0));
  const count = () => Math.max(0, props.count);
  const selected = () => Math.max(0, Math.min(count() - 1, props.selected ?? own()));
  const loop = () => !!props.loop;
  const [userPaused, setUserPaused] = createSignal(false);
  // Written when the viewport or a drag goes away too, in its cleanup.
  const [held, setHeld] = createSignal(0, { ownedWrite: true });
  const [focused, setFocused] = createSignal(false, { ownedWrite: true });
  let viewport: HostNode | undefined;
  let itemSize: (() => { width: number; height: number }) | undefined;

  const change = (index: number, announce: boolean) => {
    if (index === selected() || index < 0 || index >= count()) return;
    setOwn(index);
    props.onSelectedChange?.(index);
    if (announce) say(carouselLabel(undefined, index, count(), props.itemLabel?.(index)), { interrupt: true });
  };
  const canStep = (step: -1 | 1) => carouselStep(count(), selected(), step, loop()) !== null;
  const playing = () => !!props.autoplay && !userPaused() && held() === 0 && count() > 1;

  // Autoplay: wraps round at the end whatever `loop` says, and is not announced (it would talk over everything).
  createEffect(
    () => (playing() ? props.autoplay! : 0),
    (ms) => {
      if (!ms) return;
      const timer = setInterval(() => change(selected() + 1 >= count() ? 0 : selected() + 1, false), ms);
      return () => clearInterval(timer);
    },
  );

  const value: Internal = {
    count,
    selected,
    select: (index) => change(index, true),
    step: (step) => {
      const next = carouselStep(count(), selected(), step, loop());
      if (next === null) return false;
      change(next, true);
      return true;
    },
    canStep,
    orientation: () => props.orientation ?? "horizontal",
    loop,
    playing,
    setPlaying: (on) => setUserPaused(!on),
    focused,
    itemSize: () => itemSize?.() ?? { width: 0, height: 0 },
    setItemSize: (size) => (itemSize = size),
    focusViewport: () => viewport && focus(viewport),
    setFocused: (on) => setFocused(on),
    hold: (on) => setHeld((n) => Math.max(0, n + (on ? 1 : -1))),
    viewport: (node) => (viewport = node),
    props,
  };
  const rest = omit(
    props,
    "count",
    "selected",
    "defaultSelected",
    "onSelectedChange",
    "orientation",
    "loop",
    "rubberBand",
    "autoplay",
    "pauseOnFocus",
    "label",
    "itemLabel",
    "onPress",
    "autofocus",
    "children",
  );
  return (
    <CarouselContext value={value}>
      <Box {...rest}>{props.children}</Box>
    </CarouselContext>
  );
}

type Internal = CarouselContextValue & {
  hold: (on: boolean) => void;
  viewport: (node: HostNode) => void;
  setFocused: (on: boolean) => void;
  setItemSize: (size: () => { width: number; height: number }) => void;
  props: CarouselProps;
};
const useInternal = () => useCarousel() as Internal;

export interface CarouselContentProps extends OmitProps<FocusableProps, "onPress" | "label"> {
  /** The viewport's size: give both. */
  width: number;
  height: number;
  /** One item's size along the axis. Default: the viewport's, one item in view; see `perView`. */
  itemSize?: number;
  /** With no `itemSize`: how many items are in view at once. Default 1. */
  perView?: number;
  /** Space between items. Default 0. */
  gap?: number;
  /** Where the selected item sits: `start` (the default) or `center`, with its neighbors peeking in. */
  align?: CarouselAlign;
  /** How the track slides to a new item. Default 300 ms; `false` jumps. */
  motion?: Motion | false;
  /**
   * Called with `true` when a press starts dragging the track (never for a tap, nor for a swipe the page takes) and
   * with `false` when it lets go: on release `onSelectedChange` comes right after it if the drag changed the item.
   */
  onDragChange?: (dragging: boolean) => void;
}

/** How far, in stage pixels, a mouse's press moves along the track before it drags it. A finger's: `TOUCH_SLOP`. */
const DRAG = 10;
/** A pointer that stood still this long, in ms, before it let go flicks nothing: the drag's distance alone decides. */
const FLICK_REST = 100;

/**
 * The carousel's viewport and its single focus stop: it clips a track of {@link CarouselItem}s
 * and slides it to the selected one. Left/Right (Up/Down when vertical) select, and pass through at
 * an end without `loop` so focus can leave; Home/End go to the first and last item; OK presses the
 * selected item. A pointer drags or swipes the track, a tap selects an item, a tap on the selected
 * one presses it. A drag of a fifth of an item, `SNAP_DISTANCE` (50) CSS pixels at most, or a flick moves on;
 * a shorter one springs back, and past the first or the last item (without `loop`) the track does too. A finger that moves less than `TOUCH_SLOP` CSS pixels still taps.
 */
export function CarouselContent(props: CarouselContentProps) {
  const c = useInternal();
  const vertical = () => c.orientation() === "vertical";
  const viewport = () => (vertical() ? props.height : props.width);
  const geometry = createMemo((): CarouselGeometry => {
    const gap = props.gap ?? 0;
    const per = Math.max(1, props.perView ?? 1);
    return {
      count: c.count(),
      itemSize: props.itemSize ?? (viewport() - gap * (per - 1)) / per,
      gap,
      viewport: viewport(),
      align: props.align,
    };
  });
  const [drag, setDrag] = createSignal<number | null>(null);
  c.setItemSize(() =>
    vertical() ? { width: props.width, height: geometry().itemSize } : { width: geometry().itemSize, height: props.height },
  );
  const offset = () => drag() ?? carouselOffset(geometry(), c.selected());

  let press: { start: number; moved: boolean; far: boolean; scale: number; samples: DragSample[] } | null = null;
  const along = (e: HostPointerEvent) => (vertical() ? e.y : e.x);
  const across = (e: HostPointerEvent) => (vertical() ? e.x : e.y);
  let downAcross = 0;
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  const pause = (on: boolean) => {
    if ((c.props.pauseOnFocus ?? true) || !on) c.hold(on);
  };
  onCleanup(() => {
    if (c.focused()) {
      pause(false);
      c.setFocused(false);
    }
    if (press) c.hold(false);
    if (press?.moved) props.onDragChange?.(false);
  });

  const rest = omit(
    props,
    "width",
    "height",
    "itemSize",
    "perView",
    "gap",
    "align",
    "motion",
    "onDragChange",
    "children",
    "onKeyDown",
    "onFocusChange",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "ref",
  );
  const motion = () => (props.motion === false || drag() !== null ? undefined : (props.motion ?? { duration: 300 }));
  const key = (name: string) => {
    const back = vertical() ? "ArrowUp" : "ArrowLeft";
    const forward = vertical() ? "ArrowDown" : "ArrowRight";
    if (name === back) return c.step(-1);
    if (name === forward) return c.step(1);
    if (name === "Home" || name === "End") {
      c.select(name === "Home" ? 0 : c.count() - 1);
      return true;
    }
    return false;
  };
  const size = () => carouselTrackSize(geometry());
  return (
    <Focusable
      {...rest}
      ref={(node: HostNode) => {
        c.viewport(node);
        if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(node);
      }}
      width={props.width}
      height={props.height}
      clip
      autofocus={props.autofocus ?? c.props.autofocus}
      label={carouselLabel(c.props.label, c.selected(), c.count(), c.props.itemLabel?.(c.selected()))}
      onFocusChange={(on) => {
        c.setFocused(on);
        pause(on);
        props.onFocusChange?.(on);
      }}
      onPress={() => c.props.onPress?.(c.selected())}
      onKeyDown={(e) => {
        if (props.onKeyDown?.(e) === true) return true;
        return key(e.key);
      }}
      onPointerDown={(e) => {
        if (props.onPointerDown?.(e) === true) return true;
        press = { start: along(e), moved: false, far: false, scale: e.scale || 1, samples: [{ time: now(), at: along(e) }] };
        downAcross = across(e);
        c.hold(true);
        return true;
      }}
      onPointerMove={(e) => {
        props.onPointerMove?.(e);
        if (!press) return false;
        // Every move since the press came down, before it is a drag too: a flick may be one or two moves long.
        keepSample(press.samples, { time: now(), at: along(e) });
        const delta = along(e) - press.start;
        if (!press.moved) {
          const side = across(e) - downAcross;
          if (e.pointerType === "touch") {
            // A finger's slop is counted on the screen: a phone's stage pixels are small, and a tap jitters.
            // To a hundredth: 10 CSS pixels turned to stage pixels and back are still 10.
            const css = (n: number) => Math.round((n / (e.scale || 1)) * 100) / 100;
            const [dx, dy] = vertical() ? [css(side), css(delta)] : [css(delta), css(side)];
            if (!isDrag(dx, dy, TOUCH_SLOP)) return false;
            // Too far for a tap, whichever way it goes on.
            press.far = true;
            // A swipe mostly across the carousel is the page scrolling: let it go.
            if (dragAxis(dx, dy, VERTICAL_BIAS) !== c.orientation()) return false;
          } else {
            if (Math.abs(delta) < DRAG) return false;
            if (Math.abs(side) > Math.abs(delta)) return false;
          }
          press.moved = true;
          props.onDragChange?.(true);
        }
        const at = carouselOffset(geometry(), c.selected()) + delta;
        setDrag(c.props.rubberBand && !c.loop() ? carouselDrag(geometry(), at) : at);
        return true;
      }}
      onPointerUp={(e) => {
        props.onPointerUp?.(e);
        const p = press;
        press = null;
        if (!p) return;
        c.hold(false);
        const dragged = drag();
        setDrag(null);
        if (p.moved) props.onDragChange?.(false);
        if (e.canceled) return;
        if (!p.moved) {
          if (p.far) return;
          // A tap: the item under it.
          const g = geometry();
          const index = carouselIndexAt({ ...g, align: "start" }, -(along(e) - offset()) + g.itemSize / 2);
          if (index === c.selected()) c.props.onPress?.(index);
          else c.select(index);
          return;
        }
        if (dragged === null) return;
        // The speed over the last 100 ms, never the last move's alone: a mouse slows down as its button comes up.
        const velocity = now() - p.samples[p.samples.length - 1]!.time > FLICK_REST ? 0 : -releaseVelocity(p.samples);
        c.select(carouselSnap(geometry(), c.selected(), dragged, velocity, c.loop(), p.scale));
      }}
    >
      <Box
        x={vertical() ? 0 : offset()}
        y={vertical() ? offset() : 0}
        width={vertical() ? props.width : size()}
        height={vertical() ? size() : props.height}
        direction={vertical() ? "column" : "row"}
        gap={geometry().gap}
        transition={motion() ? { x: motion()!, y: motion()! } : undefined}
      >
        {props.children}
      </Box>
    </Focusable>
  );
}


export interface CarouselItemProps extends BoxProps {}

/**
 * One item of a {@link CarouselContent}'s track, sized to the item size along the axis and to the
 * viewport across it (its own `width` and `height` win). Items are laid out in order; read the selection with {@link useCarousel}.
 */
export function CarouselItem(props: CarouselItemProps) {
  const c = useInternal();
  return <Box width={c.itemSize().width} height={c.itemSize().height} {...props} />;
}

export interface CarouselControlProps extends OmitProps<FocusableProps, "onPress"> {}

function control(step: -1 | 1, name: string) {
  return function CarouselControl(props: CarouselControlProps) {
    const c = useInternal();
    return (
      <Focusable
        label={name}
        skipFocus
        {...props}
        disabled={props.disabled || !c.canStep(step)}
        onPress={() => c.step(step)}
        onKeyDown={(e) => {
          if (props.onKeyDown?.(e) === true) return true;
          // The arrows go back to the viewport: a control is for the pointer, the remote steps there.
          if (e.key.startsWith("Arrow")) {
            c.focusViewport();
            return true;
          }
          return false;
        }}
      />
    );
  };
}

/**
 * Selects the previous item on a click, or OK. Disabled at the first item without `loop`. For the
 * pointer: the remote steps in the viewport, and an arrow here hands focus back to it.
 */
export const CarouselPrevious = control(-1, "Previous");

/** Selects the next item. See {@link CarouselPrevious}. */
export const CarouselNext = control(1, "Next");

export interface CarouselPaginationProps extends OmitProps<BoxProps, "children"> {
  /** Draws the marker of item `index`; `selected` says whether it is the selected one. */
  children: (index: number, selected: () => boolean) => Element;
  /** Names a marker's target. Default `"Item 3"`. */
  markerLabel?: (index: number) => string;
  /** The size of marker `index`, the area a click hits: give it, so the markers line up. */
  markerSize?: (index: number, selected: boolean) => { width: number; height: number };
}

/**
 * A marker per item (dots, thumbnails) in a line along the carousel's axis; clicking one selects
 * its item. Like the controls, the markers are for the pointer: an arrow on one hands focus back
 * to the viewport.
 */
export function CarouselPagination(props: CarouselPaginationProps) {
  const c = useInternal();
  const rest = omit(props, "children", "markerLabel", "markerSize");
  const indexes = createMemo(() => Array.from({ length: c.count() }, (_, i) => i));
  return (
    <Box direction={c.orientation() === "vertical" ? "column" : "row"} {...rest}>
      {indexes().map((index) => (
        <Focusable
          width={props.markerSize?.(index, c.selected() === index).width}
          height={props.markerSize?.(index, c.selected() === index).height}
          label={props.markerLabel?.(index) ?? `Item ${index + 1}`}
          skipFocus
          onPress={() => c.select(index)}
          onKeyDown={(e) => {
            if (!e.key.startsWith("Arrow")) return false;
            c.focusViewport();
            return true;
          }}
        >
          {props.children(index, () => c.selected() === index)}
        </Focusable>
      ))}
    </Box>
  );
}
