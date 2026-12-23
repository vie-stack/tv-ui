// What the styled overlays share: the panel a dialog or a sheet draws (a header with a title, a
// description and a close button, a body, a footer of buttons), moving the remote's focus between
// those parts, and the theme's look for them. Opt-in: imported by the overlay components only.
import { focusRing, noRing, ringReach, wrapText } from "@tv-ui/core";
import { children, createSignal, type Element } from "solid-js";
import { x } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import {
  Box,
  Button,
  FitBody,
  FocusScope,
  HostList,
  ScrollBody,
  Text,
  useFocus,
  useHasFocusable,
  useMeasureText,
  overlayControl,
  useOverlay,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
} from "@tv-ui/base";
import type { Color, FontWeight, ThemeTokens } from "@tv-ui/core";
import { useTheme } from "../theme";

/** The scrim's color: the theme's `colors.overlay`, else black at 80%. */
export const scrimColor = (theme: ThemeTokens): Color => theme.colors.overlay ?? "#000000cc";

/** A side sheet's scrim: the theme's `colors.sheetOverlay`, else its `colors.overlay`, else black at 60%. */
export const sheetScrimColor = (theme: ThemeTokens): Color => theme.colors.sheetOverlay ?? theme.colors.overlay ?? "#00000099";

/**
 * Moves the remote's focus between the parts of a panel (its header, body and footer) with Up and
 * Down, skipping a part with nothing focusable. Each part is a focus scope; a key a part leaves over
 * reaches the panel, which calls `onKeyDown`.
 */
export function createSections(count: number) {
  const focus = useFocus();
  const hasFocusable = useHasFocusable();
  const nodes: (HostNode | undefined)[] = [];
  const within: boolean[] = [];
  const current = () => within.lastIndexOf(true);
  // Whether the keys have moved the focus between the parts yet.
  let moved = false;
  // Read without moving focus: an adapter may apply a focus change only later.
  const takes = (k: number) => !!nodes[k] && hasFocusable(nodes[k]!);
  const onKeyDown = (e: HostKeyEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const from = current();
    if (!step || from < 0) return false;
    moved = true;
    for (let k = from + step; k >= 0 && k < count; k += step) {
      if (!takes(k)) continue;
      focus(nodes[k]!);
      return true;
    }
    return true;
  };
  const part = (k: number) => ({
    ref: (n: HostNode) => (nodes[k] = n),
    onFocusWithin: (on: boolean) => (within[k] = on),
  });
  /** The first part, in `order`, with something focusable: what the panel focuses first. */
  const focusFirst = (order: number[]): HostNode | null => {
    for (const k of order) if (takes(k)) return nodes[k]!;
    return null;
  };
  /**
   * Gives the focus to `node`, the body's one stop made after the panel opened (a body of text that came
   * to scroll: the panel's first focus), unless the keys have moved the focus between the parts since.
   */
  const takeLate = (node: HostNode) => {
    if (!moved) focus(node);
  };
  return { onKeyDown, part, focusFirst, takeLate };
}

/** A round × button, in the theme's look: closes the overlay around it, with the reason `"dismiss"`. */
export function CloseButton(props: { label?: string; onPress?: () => void }) {
  const theme = useTheme();
  const overlay = useOverlay();
  const size = theme.typography.md.lineHeight + theme.spacing.xs;
  return (
    <Button
      label={props.label ?? "Close"}
      width={size}
      height={size}
      onPress={props.onPress ?? (() => overlay.close("dismiss"))}
      style={{
        direction: "row",
        justify: "center",
        align: "center",
        radius: theme.radius.full,
        color: "#00000000",
        scale: 1,
        border: noRing(theme),
        $focus: { color: theme.colors.muted, scale: theme.focus.scale, border: focusRing(theme) },
      }}
      transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
    >
      <Icon icon={x} size={theme.typography.md.fontSize} color={theme.colors.mutedForeground} strokeWidth={2.5} />
    </Button>
  );
}

export interface PanelProps {
  title?: string;
  description?: string;
  /** Where the header's title and description sit. Default `"start"`. */
  titleAlign?: "start" | "center";
  /** Before the title: an icon, a status mark. */
  icon?: Element;
  /** A × button at the header's end. */
  closeButton?: boolean;
  /** The label the close button announces. Default `"Close"`. */
  closeLabel?: string;
  /** The panel's inner width (its width less the padding). */
  width: number;
  children?: Element;
  /** Buttons, laid out in a row at the bottom. */
  footer?: Element;
  /** Where the footer's buttons sit. Default `"end"`. */
  footerAlign?: "start" | "center" | "end";
  /** The space above the footer. Default the theme's `spacing.md`, as between the other parts. */
  footerGap?: number;
  /**
   * With a height, the body is one focus stop of that height that scrolls: Up and Down, the wheel, a
   * drag. Without one it fits the room its overlay leaves (a Dialog, an AlertDialog, a Sheet: the stage
   * less the margins, the padding and the header and footer) and scrolls past it, its controls keeping
   * their own focus order (`FitBody`).
   */
  bodyHeight?: number;
  /**
   * The panel's padding around these sections. A fitted body's scroll bar goes in it at the right, and a
   * body that scrolls runs through it to the panel's edge below it (no footer) or above it (no header), as
   * through the gap to the header and the footer, resting that far in at its ends. Default 0.
   */
  gutter?: number;
  /** What the scrolling body announces when it takes focus. */
  bodyLabel?: string;
  /**
   * Receives the panel's first focus: the body's first focusable, else the footer's, else the
   * header's (the ×), for the layer's `autofocus`.
   */
  autofocusRef?: (first: () => HostNode | null) => void;
}

/** A panel's content: header, body, footer, in the theme's type and spacing, with Up and Down between them. */
export function Panel(props: PanelProps) {
  const theme = useTheme();
  const measure = useMeasureText();
  const sections = createSections(3);
  // With drag to close, the header is the title region that drags the panel too.
  const grip = overlayControl()?.grip?.();
  const head = sections.part(0);
  // What the overlay leaves the panel, and what its header and footer take of it, for a fitted body.
  const room = overlayControl()?.room;
  const [headHeight, setHeadHeight] = createSignal(0, { ownedWrite: true });
  const [footHeight, setFootHeight] = createSignal(0, { ownedWrite: true });
  props.autofocusRef?.(() => sections.focusFirst([1, 2, 0]));
  const type = theme.typography;
  // Resolve `icon` once so checking its presence never re-evaluates the JSX prop outside HostProvider.
  const icon = children(() => props.icon);
  const hasHeader = () => !!(props.title || props.description || icon() || props.closeButton);
  const centered = () => props.titleAlign === "center";
  const bodyRoom = () => {
    if (!room) return undefined;
    const gap = theme.spacing.md;
    const head = hasHeader() ? headHeight() + gap : 0;
    // Read from its measured height: reading `footer` here would make its JSX outside the panel.
    const foot = footHeight() > 0 ? footHeight() + Math.max(gap, props.footerGap ?? gap) : 0;
    return Math.max(2 * type.md.lineHeight, room() - head - foot);
  };
  // The title column gets a set width (what the icon and the × leave): a row of text that only
  // grows is not laid out again once its text is measured.
  const [iconWidth, setIconWidth] = createSignal(0);
  const closeButtonSize = type.md.lineHeight + theme.spacing.xs;
  const closeSize = () => (props.closeButton ? closeButtonSize + theme.spacing.sm : 0);
  const balanceClose = () => centered() && !!props.closeButton && !icon();
  const textWidth = () =>
    Math.max(0, props.width - closeSize() - (balanceClose() ? closeSize() : icon() ? iconWidth() + theme.spacing.sm : 0));
  // Centered text is laid out a line at a time, each line its own width, so the column centers every
  // line (a wrapped description too). A text box centers no line itself.
  // The title in the theme's title weight (`typography.weight.title`), measured in it.
  const titleWeight = () => type.weight?.title;
  const lines = (text: string, t: { fontSize: number }, fontWeight?: FontWeight) =>
    wrapText(text, textWidth(), (line) => measure(line, { fontFamily: type.fontFamily, fontWeight, fontSize: t.fontSize }));
  const line = (text: string, t: { fontSize: number; lineHeight: number }, color: Color, fontWeight?: FontWeight) => (
    <Text fontFamily={type.fontFamily} fontWeight={fontWeight} fontSize={t.fontSize} lineHeight={t.lineHeight} color={color}>
      {text}
    </Text>
  );
  return (
    <FocusScope direction="column" gap={theme.spacing.md} width={props.width} onKeyDown={sections.onKeyDown}>
      {hasHeader() && (
        <FocusScope
          direction="row"
          gap={theme.spacing.sm}
          align="start"
          width={props.width}
          {...head}
          ref={(n: HostNode) => (head.ref(n), grip?.(n))}
          onLayout={(l: HostLayout) => setHeadHeight(l.height)}
        >
          {icon() && <Box direction="row" onLayout={(l: HostLayout) => setIconWidth(l.width)}>{icon()}</Box>}
          {balanceClose() && <Box width={closeButtonSize} height={closeButtonSize} />}
          <Box direction="column" gap={theme.spacing.xs} width={textWidth()} align={centered() ? "center" : "start"}>
            {props.title &&
              (centered() ? (
                <Box direction="column" align="center" width={textWidth()}>
                  {lines(props.title, type.lg, titleWeight()).map((l) => line(l, type.lg, theme.colors.surfaceForeground, titleWeight()))}
                </Box>
              ) : (
                <Text
                  fontFamily={type.fontFamily}
                  fontWeight={titleWeight()}
                  fontSize={type.lg.fontSize}
                  lineHeight={type.lg.lineHeight}
                  color={theme.colors.surfaceForeground}
                  width={textWidth()}
                >
                  {props.title}
                </Text>
              ))}
            {props.description &&
              (centered() ? (
                <Box direction="column" align="center" width={textWidth()}>
                  {lines(props.description, type.sm).map((l) => line(l, type.sm, theme.colors.mutedForeground))}
                </Box>
              ) : (
                <Text
                  fontFamily={type.fontFamily}
                  fontSize={type.sm.fontSize}
                  lineHeight={type.sm.lineHeight}
                  color={theme.colors.mutedForeground}
                  width={textWidth()}
                >
                  {props.description}
                </Text>
              ))}
          </Box>
          {props.closeButton && <CloseButton label={props.closeLabel} />}
        </FocusScope>
      )}
      {props.children != null && (
        <FocusScope direction="column" gap={theme.spacing.sm} width={props.width} {...sections.part(1)}>
          {props.bodyHeight !== undefined ? (
            <ScrollBody
              width={props.width}
              height={props.bodyHeight}
              label={props.bodyLabel ?? props.title}
              thumbColor={theme.colors.border}
              radius={theme.radius.sm}
              // A body of text to read, never a control: no hover fill, even while it holds the focus with its look hidden.
              style={{ border: noRing(theme), $hover: {}, $focus: { border: focusRing(theme) } }}
            >
              {props.children}
            </ScrollBody>
          ) : (
            <FitBody
              width={props.width}
              room={bodyRoom()}
              gutter={props.gutter}
              bleed={[hasHeader() ? theme.spacing.md : (props.gutter ?? 0), footHeight() > 0 ? Math.max(theme.spacing.md, props.footerGap ?? theme.spacing.md) : (props.gutter ?? 0)]}
              gap={theme.spacing.sm}
              reach={ringReach(theme)}
              label={props.bodyLabel ?? props.title}
              thumbColor={theme.colors.border}
              onReader={sections.takeLate}
              readerStyle={{ radius: theme.radius.sm, border: noRing(theme), $hover: {}, $focus: { border: focusRing(theme) } }}
            >
              {props.children}
            </FitBody>
          )}
        </FocusScope>
      )}
      {props.footer != null && props.footerGap !== undefined && props.footerGap > theme.spacing.md && (
        <Box width={1} height={props.footerGap - theme.spacing.md} />
      )}
      {props.footer != null && (
        <FocusScope
          direction="row"
          width={props.width}
          justify={props.footerAlign ?? "end"}
          {...sections.part(2)}
          onLayout={(l: HostLayout) => setFootHeight(l.height)}
        >
          <HostList gap={theme.spacing.sm}>{props.footer}</HostList>
        </FocusScope>
      )}
    </FocusScope>
  );
}

/** Body text in the theme's look, wrapped to `width`. */
export function PanelText(props: { children: string; width?: number; muted?: boolean }) {
  const theme = useTheme();
  return (
    <Text
      fontFamily={theme.typography.fontFamily}
      fontSize={theme.typography.md.fontSize}
      lineHeight={theme.typography.md.lineHeight}
      color={props.muted ? theme.colors.mutedForeground : theme.colors.surfaceForeground}
      width={props.width}
    >
      {props.children}
    </Text>
  );
}
