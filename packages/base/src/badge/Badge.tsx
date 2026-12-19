import { Show, children, createSignal, omit, type Element } from "solid-js";
import { badgeText, type Color } from "@tv-ui/core";
import { Box, Text, useMeasureText, type BoxProps, type HostLayout, type Motion, type OmitProps } from "../host";
import { useRound } from "../theme";

/** Which corner of its content a badge sits on. */
export type BadgePlacement = "top-end" | "top-start" | "bottom-end" | "bottom-start";

export interface BadgeProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  /** A count: hidden at 0, shown as `max+` above `max`. */
  count?: number;
  /** Default 99. */
  max?: number;
  /** A small dot without a number: something is new, someone is online. */
  dot?: boolean;
  /** An icon in the badge: a check for verified, a star for a favourite. */
  icon?: Element;
  /** Text of your own in place of a count: `"NEW"`, `"4K"`. */
  content?: string;
  /** Shows or hides the badge whatever its content. Default: shown when it has something to show. */
  show?: boolean;
  /** The content it sits on: an icon, an avatar, a poster. Without it, the badge is drawn on its own, in line. */
  children?: Element;
  /** Default `"top-end"`. */
  placement?: BadgePlacement;
  /** Moves the badge from its corner, in pixels: `[x, y]`. Default: its center on the corner. */
  offset?: readonly [x: number, y: number];
  /** Height of a count or icon badge, in pixels. Default 32. */
  size?: number;
  /** Width and height of a dot. Default 16. */
  dotSize?: number;
  textColor?: Color;
  fontFamily?: string;
  /** Default 60% of `size`. */
  fontSize?: number;
  /** Space on each side of the text. Default 25% of `size`. */
  paddingX?: number;
  /** How the badge grows in and shrinks out. Default: at once. */
  motion?: Motion;
}

/**
 * A small count, dot or icon on a corner of its content: unread messages on an inbox icon, an
 * online dot on an avatar, `NEW` on a poster. Hidden while there is nothing to show (a count of 0).
 * Not focusable and not announced: add what it says to the label of the control it sits on (see
 * `badgeLabel`). Its look (`color`, `border`, `radius`) comes from the props you pass.
 */
export function Badge(props: BadgeProps) {
  const round = useRound();
  const measureText = useMeasureText();
  const [anchor, setAnchor] = createSignal<HostLayout>({ x: 0, y: 0, width: 0, height: 0 });
  // Resolved once each: reading an element prop again would make the element again.
  const icon = children(() => props.icon);
  const content = children(() => props.children);
  const hasIcon = () => icon.toArray().length > 0;
  const size = () => props.size ?? 32;
  const text = () => props.content ?? (props.count !== undefined ? badgeText(props.count, props.max ?? 99) : "");
  const fontSize = () => props.fontSize ?? Math.round(size() * 0.6);
  const visible = () => props.show ?? !!(props.dot || hasIcon() || text());
  const width = () => {
    if (props.dot) return props.dotSize ?? 16;
    if (hasIcon() || !text()) return size();
    const padding = props.paddingX ?? Math.round(size() / 4);
    return Math.max(size(), Math.ceil(measureText(text(), { fontFamily: props.fontFamily, fontSize: fontSize() })) + 2 * padding);
  };
  const height = () => (props.dot ? (props.dotSize ?? 16) : size());
  const place = () => {
    const a = anchor();
    const placement = props.placement ?? "top-end";
    const [dx, dy] = props.offset ?? [0, 0];
    const x = placement.endsWith("end") ? a.width - width() / 2 : -width() / 2;
    const y = placement.startsWith("top") ? -height() / 2 : a.height - height() / 2;
    return { x: Math.round(x + dx), y: Math.round(y + dy) };
  };
  const rest = omit(props, "count", "max", "dot", "icon", "content", "show", "children", "placement", "offset", "size", "dotSize", "textColor", "fontFamily", "fontSize", "paddingX", "motion", "x", "y");
  const pill = (x: () => number, y: () => number) => (
    <Box
      radius={round(height() / 2)}
      {...rest}
      x={x()}
      y={y()}
      width={width()}
      height={height()}
      direction="row"
      justify="center"
      align="center"
      scale={visible() ? 1 : 0}
      alpha={visible() ? (props.alpha ?? 1) : 0}
      transition={props.motion ? { scale: props.motion, alpha: props.motion, width: props.motion } : undefined}
    >
      <Show when={!props.dot}>
        <Show when={hasIcon()} fallback={<Text fontFamily={props.fontFamily} fontSize={fontSize()} color={props.textColor}>{text()}</Text>}>
          {icon()}
        </Show>
      </Show>
    </Box>
  );
  // Alone, or on its content's corner: it follows the content as it comes and goes.
  return (
    <Show
      when={content.toArray().some((c) => c !== undefined && c !== null && typeof c !== "boolean" && c !== "")}
      fallback={
        <Box x={props.x} y={props.y} width={width()} height={height()}>
          {pill(
            () => 0,
            () => 0,
          )}
        </Box>
      }
    >
      <Box x={props.x} y={props.y} width={anchor().width} height={anchor().height}>
        <Box direction="row" onLayout={setAnchor}>
          {content()}
        </Box>
        {pill(
          () => place().x,
          () => place().y,
        )}
      </Box>
    </Show>
  );
}
