import { createEffect, createSignal, omit, untrack, type Element } from "solid-js";
import type { Color } from "@tv-ui/core";
import { Box, Focusable, HostList, useHost, type FocusableProps, type HostKeyEvent, type HostLayout, type HostNode, type HostPointerEvent, type OmitProps } from "../host";
import { useScrollBar, type ScrollBarFeature } from "../list";
import { useRound } from "../theme";

export interface ScrollBodyProps
  extends OmitProps<FocusableProps, "children" | "onKeyDown" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "width" | "height"> {
  width: number;
  /** The visible height; taller content scrolls. */
  height: number;
  /** Pixels per Up or Down. Default 80. */
  step?: number;
  /**
   * A thumb on the right edge shows where the view is, while the content is taller, when no scroll
   * bar is drawn (a TV). The content then leaves 16 pixels for it, or for the bar. Default: none.
   */
  thumbColor?: Color;
  /**
   * The scroll bar it draws on its right edge: `scrollBar()` from `@tv-ui/component/scroll-bar`.
   * Default the app's (the `bar` of the nearest `ScrollBarProvider`; none on a TV). With it, the bar
   * drags, and the wheel and the trackpad scroll the body by pixels while the pointer is over it.
   */
  scrollBar?: ScrollBarFeature;
  /** Called with the scroll offset, in pixels from the top. */
  onScroll?: (y: number) => void;
  children?: Element;
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

/**
 * A focus stop that scrolls long content (terms, release notes, a list of projects) in a dialog or a
 * sheet: Up and Down scroll it a `step` at a time, PageUp and PageDown a view, and at its top or
 * bottom hand the key on (focus moves to the buttons). Its content is a List the adapter scrolls, so
 * with the adapter's `scroll` extension the wheel and the trackpad scroll it by pixels (through its
 * scroll bar), the bar drags, and with `dragScroll` a mouse or a finger drags it and it glides on; the
 * lists behind the dialog never get them. Without them a mouse or a finger still drags it.
 */
export function ScrollBody(props: ScrollBodyProps): Element {
  const round = useRound();
  const scroll = useHost().scroll;
  const bar = useScrollBar(() => props.scrollBar);
  const [y, setY] = createSignal(0, { ownedWrite: true });
  const [content, setContent] = createSignal(0, { ownedWrite: true });
  // The List the body moves: through the adapter's scroll when it has one (which the wheel, the bar and a
  // drag move too, so the body follows it), else by its own `y`.
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const max = () => Math.max(0, content() - props.height);
  const moved = (v: number) => {
    setY(v);
    props.onScroll?.(v);
  };
  if (scroll) createEffect(list, (node) => node && scroll.watch(node, "vertical", (m) => m.offset !== untrack(y) && moved(m.offset)));
  const scrollTo = (next: number, smooth?: boolean) => {
    const v = clamp(next, max());
    if (v === y()) return false;
    if (scroll && list()) scroll.scrollTo(list()!, "vertical", v, smooth);
    moved(v);
    return true;
  };
  let drag: { from: number; start: number } | null = null;
  const onKeyDown = (e: HostKeyEvent) => {
    const step = props.step ?? 80;
    const by = { ArrowDown: step, ArrowUp: -step, PageDown: props.height, PageUp: -props.height }[e.key];
    return by !== undefined && scrollTo(y() + by, true);
  };
  // The adapter's drag scrolling drags the List and glides on: the body then takes no press of its own.
  const own = !scroll?.drag;
  const rest = omit(props, "width", "height", "step", "thumbColor", "scrollBar", "onScroll", "children");
  const thumb = () => (max() > 0 ? Math.max(40, (props.height * props.height) / content()) : 0);
  const inner = () => props.width - (props.thumbColor ? 16 : 0);
  return (
    <Focusable
      clip
      // Text to read and scroll, nothing a click presses: the page's own cursor, not the hand.
      cursor="default"
      {...rest}
      width={props.width}
      height={props.height}
      onKeyDown={onKeyDown}
      onPointerDown={(e: HostPointerEvent) => {
        drag = own ? { from: e.y, start: y() } : null;
        return !!drag && max() > 0;
      }}
      onPointerMove={(e: HostPointerEvent) => {
        if (drag) scrollTo(drag.start - (e.y - drag.from));
        return own;
      }}
      onPointerUp={() => (drag = null)}
    >
      <HostList ref={setList} orientation="vertical" scroll="none" width={inner()} height={props.height} y={scroll ? 0 : -y()}>
        <Box direction="column" width={inner()} onLayout={(l: HostLayout) => setContent(l.height)}>
          {props.children}
        </Box>
      </HostList>
      {bar()?.({ target: list, orientation: "vertical", x: 0, y: 0, width: props.width, height: props.height }) ??
        (props.thumbColor && max() > 0 && (
          <Box x={props.width - 6} y={(y() / max()) * (props.height - thumb())} width={6} height={thumb()} radius={round(3)} color={props.thumbColor} />
        ))}
    </Focusable>
  );
}
