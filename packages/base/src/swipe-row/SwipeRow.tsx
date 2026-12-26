// A row that a finger (or a mouse's drag) swipes aside to show one action behind its end: delete, mark,
// archive. The remote and a keyboard reach the same action with Right, so nothing here needs a pointer.
// The row takes its own press, as a carousel's track does: a tap presses it, a swipe mostly up or down is
// the page's. Opt-in: `@tv-ui/base/swipe-row`; an app without it carries none of it.
import { createSignal, omit, onCleanup, Show, untrack, type Element } from "solid-js";
import { dragAxis, isDrag, TOUCH_SLOP, VERTICAL_BIAS } from "@tv-ui/core";
import { keepSample, releaseVelocity, type DragSample } from "@tv-ui/core/scroll-bar";
import { swipeRowOffset, swipeRowOpens } from "@tv-ui/core/swipe-row";
import { Box, Focusable, useFocus, useHost, type BoxStyleSheet, type FocusableProps, type HostAdapter, type HostNode, type HostPointerEvent, type Motion, type OmitProps } from "../host";
import { useReducedMotion } from "../motion";
import { isBackKey } from "../overlay";

export interface SwipeRowProps extends OmitProps<FocusableProps, "width" | "height" | "onPress"> {
  /** The row's size: give both. The action is as tall. */
  width: number;
  height: number;
  /** Called on OK, a click or a tap on the row. Never by a swipe, nor by the tap that closes an open row. */
  onPress?: () => void;
  /** What the action behind the row does: called on a tap or OK on it, once the row starts to close. */
  onAction?: () => void;
  /** Names the action, announced when it takes the focus: `"Delete"`. */
  actionLabel: string;
  /** The action's width: how far the row slides. */
  actionWidth: number;
  /** What the action shows, centered in its width: a text, an icon. A function gets whether it has the focus. */
  action?: Element | ((focused: () => boolean) => Element);
  /** The action's look: its fill and corners, and `$focus` for the remote. It lies under the whole row, so a row with round corners shows it in them. */
  actionStyle?: BoxStyleSheet;
  /**
   * Whether Right on the focused row opens it with the focus on the action (Left and Back close it) and the Delete
   * key calls the action. Default `true`: the way without a pointer. Turn it off where Right leads elsewhere, and
   * give the action another place.
   */
  keys?: boolean;
  /** How the row slides open, closed or back. Default 200 ms, `"ease-out"`. */
  motion?: Motion;
  /** Called with `true` when the row opens and `false` when it closes. */
  onOpenChange?: (open: boolean) => void;
}

/** How far, in stage pixels, a mouse's press moves before it drags the row. A finger's: `TOUCH_SLOP`. */
const DRAG = 10;
/** A tap this soon after a list scrolled, or an open row closed, in ms: it stopped the glide, or closed the row, and presses nothing. */
const JUST = 60;
/** A pointer that stood still this long, in ms, before it let go flicks nothing. */
const REST = 100;

const CAPTURE = { capture: true };
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** The one open row, and when one was last closed: a tap elsewhere closes it, and one on another row does no more. */
let current: { close: () => void } | null = null;
let closedAt = -Infinity;

/** When a list of each host last scrolled: a press that stops a glide is no tap. One listener a host. */
const scrolls = new WeakMap<HostAdapter, { at: number }>();
function lastScroll(host: HostAdapter): { at: number } {
  let state = scrolls.get(host);
  if (!state) {
    const made = { at: -Infinity };
    scrolls.set(host, (state = made));
    const offsets = new WeakMap<HostNode, number>();
    host.onScroll?.((lists) => {
      for (const list of lists ?? []) {
        const offset = host.listState?.(list)?.offset ?? 0;
        const before = offsets.get(list);
        offsets.set(list, offset);
        // It also hears a list that only laid out.
        if (before !== undefined && before !== offset) made.at = now();
      }
    });
  }
  return state;
}

/**
 * A row with an action behind its end. A finger or a mouse that drags it toward its start shows the action;
 * past a third of the action's width, or on a flick, it stays open, else it springs back. One row is open at
 * a time: a press elsewhere, a scroll, Back, or the focus leaving closes it. A tap presses the row, a swipe
 * mostly up or down scrolls the page. On a remote or a keyboard Right shows the action with the focus on it.
 */
export function SwipeRow(props: SwipeRowProps): Element {
  const host = useHost();
  const focus = useFocus();
  const reduced = useReducedMotion();
  const scrolled = lastScroll(host);
  const [open, setOpen] = createSignal(false, { ownedWrite: true });
  /** The same, at once: the signal shows a write only at the next flush, and two events may come before it. */
  let isOpen = false;
  /** Where a drag has the row; `null` when none does. */
  const [drag, setDrag] = createSignal<number | null>(null, { ownedWrite: true });
  let dragAt = 0;
  /** The action is there: from the first pixel until the row is back over it. */
  const [shown, setShown] = createSignal(false, { ownedWrite: true });
  let row: HostNode | undefined;
  let action: HostNode | undefined;
  let press: { start: number; across: number; from: number; dragging: boolean; far: boolean; dismiss: boolean; samples: DragSample[] } | null = null;
  let hide: ReturnType<typeof setTimeout> | undefined;
  let leaving: ReturnType<typeof setTimeout> | undefined;
  let watching: (() => void) | undefined;
  /** Where the focus is: on the row, on its action, or neither. */
  let held: "row" | "action" | null = null;
  const [focused, setFocused] = createSignal(false, { ownedWrite: true });

  const width = () => props.actionWidth;
  const offset = () => drag() ?? (open() ? -width() : 0);
  const motion = (): Motion => props.motion ?? { duration: 200, easing: "ease-out" };
  const slides = () => drag() === null && !reduced();

  /** While it is open: a scroll of a list around it, or a press outside it, closes it. The keys' own scroll, to a row they opened, does not. */
  const watch = (byKeys: boolean) => {
    const lists: [HostNode, number][] = [];
    for (let n = byKeys ? undefined : row && host.parentNode?.(row); n; n = host.parentNode?.(n)) {
      const state = host.listState?.(n);
      if (state) lists.push([n, state.offset]);
    }
    const stop = host.onScroll?.(() => {
      if (lists.some(([list, at]) => host.listState!(list)?.offset !== at)) set(false);
    });
    const outside = () => {
      // The row's own press, or its action's, comes in the same event: it keeps the row.
      clearTimeout(leaving);
      leaving = setTimeout(() => !press && !acting && set(false), 0);
    };
    const target = typeof window !== "undefined" && typeof window.addEventListener === "function" ? window : undefined;
    const events = ["pointerdown", "mousedown", "touchstart"];
    for (const e of events) target?.addEventListener(e, outside, CAPTURE);
    return () => {
      stop?.();
      clearTimeout(leaving);
      for (const e of events) target?.removeEventListener(e, outside, CAPTURE);
    };
  };
  /** A press is on the action. */
  let acting = false;
  const self = { close: () => set(false) };

  const reveal = () => {
    clearTimeout(hide);
    setShown(true);
  };
  const settle = () => {
    clearTimeout(hide);
    if (isOpen) return;
    hide = setTimeout(() => setShown(false), reduced() ? 0 : motion().duration);
  };
  function set(on: boolean, byKeys = false) {
    if (on === isOpen) return settle();
    isOpen = on;
    setOpen(on);
    if (on) {
      if (current !== self) current?.close();
      current = self;
      reveal();
      watching = watch(byKeys);
    } else {
      if (current === self) current = null;
      closedAt = now();
      watching?.();
      watching = undefined;
      // The action goes: the row takes the focus back, where it is.
      if (held === "action" && row) focus(row, { scroll: false });
    }
    if (!on) settle();
    props.onOpenChange?.(on);
  }
  onCleanup(() => {
    clearTimeout(hide);
    watching?.();
    if (current === self) current = null;
  });

  const act = () => {
    set(false);
    props.onAction?.();
  };
  /** The focus went from the row or its action: neither has it a moment later, so the row closes. */
  const holds = (part: "row" | "action", on: boolean) => {
    if (on) held = part;
    else if (held === part) {
      held = null;
      if (isOpen) queue(() => held === null && set(false));
    }
  };
  const queue = (run: () => void) => void setTimeout(run, 0);

  // The points are the moving row's: with where it is, they are the still place's.
  const along = (e: HostPointerEvent) => e.x + offset();

  const rest = omit(
    props,
    "width",
    "height",
    "x",
    "y",
    "onPress",
    "onAction",
    "actionLabel",
    "actionWidth",
    "action",
    "actionStyle",
    "keys",
    "motion",
    "onOpenChange",
    "onKeyDown",
    "onFocusChange",
    "onPointerDown",
    "onPointerMove",
    "onPointerUp",
    "ref",
    "children",
  );
  return (
    <Box x={props.x} y={props.y} width={props.width} height={props.height} clip={shown()}>
      <Show when={shown()}>
        <Focusable
          ref={(node: HostNode) => (action = node)}
          width={props.width}
          height={props.height}
          label={props.actionLabel}
          onPress={act}
          onFocusChange={(on) => {
            setFocused(on);
            holds("action", on);
          }}
          onPointerDown={() => (acting = true)}
          onPointerUp={(e) => {
            acting = false;
            if (!e.canceled && e.x >= props.width - width() && e.x <= props.width && e.y >= 0 && e.y <= props.height) act();
          }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && !isBackKey(e)) return false;
            set(false);
            return true;
          }}
          style={props.actionStyle}
        >
          <Box x={props.width - width()} width={width()} height={props.height} direction="row" justify="center" align="center">
            {typeof props.action === "function" ? (props.action as (focused: () => boolean) => Element)(focused) : (props.action as Element)}
          </Box>
        </Focusable>
      </Show>
      <Focusable
        {...rest}
        ref={(node: HostNode) => {
          row = node;
          if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(node);
        }}
        x={offset()}
        width={props.width}
        height={props.height}
        transition={slides() ? { ...props.transition, x: motion() } : props.transition}
        onPress={() => (isOpen ? set(false) : props.onPress?.())}
        onFocusChange={(on) => {
          holds("row", on);
          props.onFocusChange?.(on);
        }}
        onKeyDown={(e) => {
          if (props.onKeyDown?.(e) === true) return true;
          if (isOpen && (isBackKey(e) || e.key === "ArrowLeft")) {
            set(false);
            return true;
          }
          if (props.keys === false || props.disabled || e.ctrl || e.alt || e.meta) return false;
          if (e.key === "Delete") {
            act();
            return true;
          }
          if (e.key !== "ArrowRight" || e.repeat) return false;
          set(true, true);
          // Once the action is made.
          queue(() => isOpen && action && focus(action, { scroll: false }));
          return true;
        }}
        onPointerDown={(e) => {
          if (props.onPointerDown?.(e) === true) return true;
          if (e.button) return false;
          const time = now();
          // The focus this press gave the row closes the other one only a moment later.
          const other = current !== null && current !== self;
          if (other) current!.close();
          const dismiss = other || isOpen || time - closedAt < JUST || time - scrolled.at < JUST;
          press = { start: along(e), across: e.y, from: untrack(offset), dragging: false, far: false, dismiss, samples: [{ time, at: along(e) }] };
          return true;
        }}
        onPointerMove={(e) => {
          props.onPointerMove?.(e);
          const p = press;
          if (!p) return false;
          const at = along(e);
          keepSample(p.samples, { time: now(), at });
          if (!p.dragging) {
            if (p.far) return false;
            // A finger's slop is counted on the screen, to a hundredth: a tap jitters, and a phone's stage pixels are small.
            const touch = e.pointerType !== "mouse";
            const css = (n: number) => (touch ? Math.round((n / (e.scale || 1)) * 100) / 100 : n);
            const [dx, dy] = [css(at - p.start), css(e.y - p.across)];
            if (!isDrag(dx, dy, touch ? TOUCH_SLOP : DRAG)) return false;
            // Up or down, or toward its end while it is closed: the page's, for good, and no tap.
            if (dragAxis(dx, dy, touch ? VERTICAL_BIAS : 1) === "vertical" || (dx > 0 && p.from === 0)) {
              p.far = true;
              return false;
            }
            p.dragging = true;
            p.start = at;
            reveal();
          }
          setDrag((dragAt = swipeRowOffset(p.from + at - p.start, width())));
          return true;
        }}
        onPointerUp={(e) => {
          props.onPointerUp?.(e);
          const p = press;
          press = null;
          if (!p) return;
          if (!p.dragging) {
            if (e.canceled || p.far) return;
            if (isOpen) set(false);
            else if (!p.dismiss) props.onPress?.();
            return;
          }
          const still = now() - p.samples[p.samples.length - 1]!.time > REST;
          const was = isOpen;
          const to = e.canceled ? was : swipeRowOpens(dragAt, width(), still ? 0 : releaseVelocity(p.samples) / (e.scale || 1), was);
          setDrag(null);
          set(to);
        }}
      >
        {props.children}
      </Focusable>
    </Box>
  );
}
