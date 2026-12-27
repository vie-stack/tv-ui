import { createEffect, createSignal, untrack, type Element } from "solid-js";
import { microtask, type Color } from "@tv-ui/core";
import {
  Box,
  FocusScope,
  Focusable,
  HostList,
  useActiveNode,
  useBounds,
  useHasFocusable,
  useHost,
  type BoxStyleSheet,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
  type HostPointerEvent,
} from "../host";
import { useScrollBar, type ScrollBarFeature } from "../list";
import { useRound } from "../theme";

export interface FitBodyProps {
  width: number;
  /**
   * The most height it takes. Content that fits is laid out as it is; taller content is cut to this
   * height and scrolls. Undefined: it grows with its content.
   */
  room?: number;
  /** Its height is always `room`, also with content that is shorter. Default false. */
  fixed?: boolean;
  /**
   * Room beside its right edge (a panel's padding), where the scroll bar goes while it scrolls, so the
   * bar never lies over the content. Default 0: the bar at the content's edge.
   */
  gutter?: number;
  /**
   * How far the view reaches past `room` above and below while it scrolls (`[start, end]`): the panel's gap
   * above the body and its padding below it, so the content scrolls through them to the header and the
   * panel's edge, and rests that far in from them at its ends. Default `[0, 0]`.
   */
  bleed?: [number, number];
  /**
   * Drawn from the view's top edge while it scrolls, in place of the content's hard edge there (the styled panel's
   * `headerFade`): `height` is the `bleed` above the room, `past` how far the content has scrolled. Default none.
   */
  veil?: (size: { width: () => number; height: () => number; past: () => number }) => Element;
  /** How tall the veil is: a focused control is scrolled clear of it. Default the `bleed` alone. */
  veilHeight?: number;
  /** Space between its children. Default 0. */
  gap?: number;
  /** Pixels per Up or Down while a body of text holds the focus. Default 80. */
  step?: number;
  /**
   * Room kept around the focused control as it is scrolled into view, and the least the cut reaches
   * past the content's sides (it reaches through the `gutter`), so an outer focus ring shows whole. Default 8.
   */
  reach?: number;
  /** A thumb in the gutter shows where the view is while it scrolls, when no scroll bar is drawn (a TV). */
  thumbColor?: Color;
  /** The scroll bar: `scrollBar()` from `@tv-ui/component/scroll-bar`. Default the app's (`useScrollBar`). */
  scrollBar?: ScrollBarFeature;
  /** What a body of text announces when it takes the focus to scroll. */
  label?: string;
  /** Called with that focus stop once it is made (the content came to be taller than the room). */
  onReader?: (node: HostNode) => void;
  /** The look of that focus stop (its ring), over the view. */
  readerStyle?: BoxStyleSheet;
  children?: Element;
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

/**
 * A dialog's or a sheet's body that fits the room the panel leaves it and scrolls past it, as a web
 * page's modal does: content that fits lays out as it is; taller content is cut to `room` and moves
 * under it. Controls inside it keep their own focus order, and the focused one is scrolled into view
 * (with `reach` around it for its ring) however the focus comes to it: a key, `useFocus`, Up from the
 * footer. A body of text alone, with nothing to focus, becomes one focus stop over the view that Up and
 * Down scroll a `step` at a time (PageUp and PageDown a view) and hand on at its ends, as `ScrollBody`.
 * Its content is a List the adapter scrolls, so with the adapter's `scroll` the wheel and the trackpad
 * scroll it by pixels and its bar drags, and with `dragScroll` a mouse or a finger drags it and it
 * glides on; without them it moves the List itself and a press drags it. The styled `Panel` puts its
 * body in one: as tall as its overlay leaves room for (a Dialog, an AlertDialog, a Sheet), or its `bodyHeight`.
 */
export function FitBody(props: FitBodyProps): Element {
  const round = useRound();
  const host = useHost();
  const scroll = host.scroll;
  const bounds = useBounds();
  const active = useActiveNode();
  const hasFocusable = useHasFocusable();
  const bar = useScrollBar(() => props.scrollBar);
  const [content, setContent] = createSignal(0, { ownedWrite: true });
  const [controls, setControls] = createSignal(true, { ownedWrite: true });
  const [y, setY] = createSignal(0, { ownedWrite: true });
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  let box: HostNode | undefined;
  const reach = () => props.reach ?? 8;
  // At its sides it cuts nothing before the panel's own edge: a row wider than the content (a switch's, whose fill runs
  // into the padding) shows whole there too, with its ring.
  const side = () => Math.max(reach(), gutter());
  // Taller than `room`, it scrolls. Its view then reaches `bleed` past the room above and below (the
  // content scrolls through the panel's gap and padding there) and its content keeps that much room, at
  // least `reach` (for the rings at its ends), before its first child and after its last.
  const over = () => props.room !== undefined && content() > props.room + 0.5;
  const start = () => (over() ? (props.bleed?.[0] ?? 0) : 0);
  const end = () => (over() ? (props.bleed?.[1] ?? 0) : 0);
  const padStart = () => (over() ? Math.max(reach(), start()) : 0);
  const padEnd = () => (over() ? Math.max(reach(), end()) : 0);
  const view = () => (over() ? props.room! + start() + end() : undefined);
  const max = () => (over() ? Math.max(0, padStart() + content() + padEnd() - view()!) : 0);
  const moved = (v: number) => setY(v);
  if (scroll) createEffect(list, (node) => node && scroll.watch(node, "vertical", (m) => m.offset !== untrack(y) && moved(m.offset)));
  const scrollTo = (next: number, smooth?: boolean) => {
    const v = clamp(next, max());
    if (v === y()) return false;
    if (scroll && list()) scroll.scrollTo(list()!, "vertical", v, smooth);
    moved(v);
    return true;
  };
  // Back at the top once it fits again, however it is moved after that (a glide, an ease or a spring that ran as its
  // content got shorter). Until it is there it stays cut to its place, never drawn over what is around the panel.
  const astray = () => !over() && Math.abs(y()) >= 0.5;
  createEffect(
    () => (astray() ? y() : 0),
    (at) => {
      if (at !== 0) scrollTo(0);
    },
  );
  // Fewer rows (or a larger room) that still scroll: back at its end when it was past where that is now.
  createEffect(max, (end) => {
    if (end > 0 && untrack(y) > end) scrollTo(end);
  });
  /** Whether `node` is in the content: an option of a menu open over it lies in its box, but in an overlay of its own. */
  const contains = (node: HostNode) => {
    if (!host.parentNode) return true;
    for (let n: HostNode | null | undefined = node; n; n = host.parentNode(n)) if (n === box) return true;
    return false;
  };
  /**
   * Scrolls as little as it takes to show `node` with `reach` around it, when it is in the content; and on to
   * the content's end (or its start) when that still shows it, so the last control brings the rest after it
   * (a card's bottom edge, a line of text) into view, as the first brings what is before it.
   */
  const keepInView = (node: HostNode | null) => {
    if (!node || !box || !over() || !contains(node)) return;
    const n = bounds(node);
    const c = bounds(box);
    if (!n || !c) return;
    const at = n.y - c.y;
    if (at < 0 || at + n.height > c.height + 0.5 || n.x + n.width < c.x || n.x > c.x + c.width) return;
    // In the List's coordinates, and the part of the view the room shows (the bleed is for passing through).
    const top = padStart() + at;
    const room = props.room!;
    const r = reach();
    const above = Math.max(r, props.veil ? (props.veilHeight ?? 0) - start() : 0);
    const off = y() + start();
    if (top - above < off || n.height + above + r > room) {
      const to = top - above - start();
      scrollTo(top + n.height + r - start() <= room ? 0 : to, true);
    } else if (top + n.height + r > off + room) {
      const to = top + n.height + r - room - start();
      scrollTo(top - above - start() >= max() ? max() : to, true);
    }
  };
  // After every focus change (the bounds are read once the focus has moved).
  createEffect(active, (node) => {
    if (node) microtask(() => keepInView(node));
  });
  // A body of text: one focus stop that the keys scroll.
  const onKeyDown = (e: HostKeyEvent) => {
    const step = props.step ?? 80;
    const by = { ArrowDown: step, ArrowUp: -step, PageDown: props.room ?? 0, PageUp: -(props.room ?? 0) }[e.key];
    return by !== undefined && scrollTo(y() + by, true);
  };
  let drag: { from: number; start: number } | null = null;
  const own = !scroll?.drag;
  const inner = () => (over() ? props.width + 2 * side() : props.width);
  const slot = () => (over() || props.fixed ? props.room : undefined);
  const thumb = () => (max() > 0 ? Math.max(40, (props.room! * view()!) / (max() + view()!)) : 0);
  const gutter = () => props.gutter ?? 0;
  return (
    // While it fits, a column that grows with its content; once it scrolls, a box of the view's size
    // whose parts are placed by their own x and y (a flex column moves no child by its x).
    // It takes `room` in the panel's column; its view reaches `bleed` past that above and below.
    <Box direction={over() ? undefined : "column"} width={props.width} height={slot()}>
      {/* The List clips (a list inside it with no height is then the List's to scroll, never its own), and so does
          the box around it: the adapter's scroll then ends the List at that box's end, never at the stage's with the
          List's inset from the stage's top kept after its content (the wheel and a fling stopped that far short). */}
      <Box direction={over() ? undefined : "column"} x={over() ? -side() : 0} y={-start()} width={inner()} height={view()} clip={over() || astray()}>
        <HostList ref={setList} orientation="vertical" scroll="none" width={inner()} height={view()} y={scroll ? 0 : -y()} clip={over() && !!scroll}>
          <Box direction="column" width={inner()} padding={[padStart(), over() ? side() : 0, padEnd(), over() ? side() : 0]}>
            <FocusScope
              ref={(n: HostNode) => (box = n)}
              direction="column"
              gap={props.gap}
              width={props.width}
              onLayout={(l: HostLayout) => {
                setContent(l.height);
                if (box) setControls(hasFocusable(box));
              }}
            >
              {props.children}
            </FocusScope>
          </Box>
        </HostList>
      </Box>
      {/* Over the view: the text's focus stop, the bar or the thumb. */}
      {over() && (
        <Box x={0} y={0} width={props.width + gutter()} height={props.room}>
          {props.veil && (
            <Box x={-side()} y={-start()}>
              {props.veil({ width: inner, height: start, past: y })}
            </Box>
          )}
          {!controls() && (
            <Focusable
              x={0}
              y={0}
              width={props.width}
              height={props.room}
              label={props.label}
              ref={(n: HostNode) => microtask(() => props.onReader?.(n))}
              // Text to read and scroll, nothing a click presses: the page's own cursor, no hover look.
              cursor="default"
              style={props.readerStyle}
              onKeyDown={onKeyDown}
              onPointerDown={(e: HostPointerEvent) => {
                drag = own ? { from: e.y, start: y() } : null;
                return !!drag;
              }}
              onPointerMove={(e: HostPointerEvent) => {
                if (drag) scrollTo(drag.start - (e.y - drag.from));
                return own;
              }}
              onPointerUp={() => (drag = null)}
            />
          )}
          {bar()?.({ target: list, orientation: "vertical", x: 0, y: 0, width: props.width + gutter(), height: props.room! }) ??
            (props.thumbColor && (
              <Box
                x={props.width + Math.max(0, gutter() / 2 - 3)}
                y={(y() / Math.max(1, max())) * (props.room! - thumb())}
                width={6}
                height={thumb()}
                radius={round(3)}
                color={props.thumbColor}
              />
            ))}
        </Box>
      )}
    </Box>
  );
}
