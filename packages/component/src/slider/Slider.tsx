import { createSignal, omit, untrack } from "solid-js";
import { roundRadius, sliderThumbs, withAlpha } from "@tv-ui/core";
import { Box, Slider as BaseSlider, Text, useMeasureText, type OmitProps, type SliderProps as BaseSliderProps, type SliderState, useFocusVisible } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { SliderValue, SliderState, SliderMark, SliderThumbProps, RangeScale, SliderStateProps } from "@tv-ui/base";

export type SliderSize = "sm" | "md" | "lg";

type LookProps =
  | "length"
  | "trackThickness"
  | "thumbSize"
  | "trackColor"
  | "rangeColor"
  | "thumbColor"
  | "thumbFocusColor"
  | "markColor"
  | "fontFamily"
  | "fontSize"
  | "labelColor"
  | "width"
  | "height";

export interface SliderProps extends OmitProps<BaseSliderProps, LookProps> {
  /** Text above the track, also announced. */
  label?: string;
  /** The value (or the range) at the end of the label row, through `formatValue`. Default `true` with a label. */
  showValue?: boolean;
  /** Track thickness and thumb size from the theme's scale. Default `"md"`. */
  size?: SliderSize;
  /** Width of a horizontal slider, label row included. Default 640. */
  width?: number;
  /** Height of a vertical slider's track. Default 320. */
  height?: number;
  /** The filled part's color. Default `colors.primary`. */
  color?: `#${string}`;
}

const SIZES = { sm: [6, 24], md: [8, 32], lg: [12, 40] } as const;

/**
 * A styled slider: a label and the value above a track that fills to the value (or between a
 * range's two thumbs). With focus the active thumb grows and shows the focus ring; a drag shows it too.
 */
export function Slider(props: SliderProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [focused, setFocused] = createSignal(false);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  let state: SliderState | undefined;
  const value = () => (state ? sliderThumbs(state.value()) : []);
  const vertical = untrack(() => props.orientation === "vertical");
  const size = () => SIZES[props.size ?? "md"];
  const thumb = () => size()[1];
  const ring = () => theme.focus.ringWidth;
  const format = (v: number) => (props.formatValue ?? String)(v);
  const valueText = () => {
    const t = value();
    return t.length === 2 ? `${format(t[0]!)} – ${format(t[1]!)}` : t.length ? format(t[0]!) : "";
  };
  const showValue = () => props.showValue ?? props.label !== undefined;
  const text = theme.typography.sm;
  const width = () => props.width ?? 640;
  // The thumb grows on focus: room for it either side of the track.
  const pad = () => Math.ceil((thumb() * theme.focus.scale - thumb()) / 2) + ring();
  const rest = omit(props, "label", "showValue", "size", "width", "height", "color", "sliderRef", "onFocusChange", "x", "y");
  const caption = (content: () => string, color: () => `#${string}`) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={text.fontSize} lineHeight={text.lineHeight} color={color()}>
      {content()}
    </Text>
  );
  const measure = useMeasureText();
  const textWidth = (t: string) => Math.ceil(measure(t, { fontFamily: theme.typography.fontFamily, fontSize: text.fontSize }));
  // A vertical slider is a column as wide as its widest text: its label, and its value at either end.
  const columnWidth = () =>
    Math.max(
      thumb() + 2 * pad(),
      textWidth(props.label ?? ""),
      ...(showValue() ? [format(props.min ?? 0), format(props.max ?? 100)].map(textWidth) : []),
    );
  const labelText = () =>
    caption(
      () => props.label ?? "",
      () => (shown() && focused() ? c.foreground : c.mutedForeground),
    );
  const valueLabel = () =>
    caption(
      () => valueText(),
      () => c.foreground,
    );
  const header = () =>
    props.label !== undefined || showValue() ? (
      <Box direction="row" justify="space-between" width={width()}>
        {labelText()}
        {showValue() ? valueLabel() : null}
      </Box>
    ) : null;
  // Made before the label row, which reads the value from its state.
  const track = (
  <BaseSlider
    {...rest}
    label={props.label}
    length={vertical ? (props.height ?? 320) : width()}
    trackThickness={size()[0]}
    thumbSize={thumb()}
    trackColor={c.muted}
    rangeColor={props.color ?? c.primary}
    markColor={c.mutedForeground}
    labelColor={c.mutedForeground}
    fontFamily={theme.typography.fontFamily}
    fontSize={text.fontSize}
    sliderRef={(s) => {
      state = s;
      props.sliderRef?.(s);
    }}
    onFocusChange={(on) => {
      setFocused(on);
      props.onFocusChange?.(on);
    }}
    thumb={(t) => {
      const grown = () => t.active || t.dragging;
      return (
        <Box
          width={t.size}
          height={t.size}
          radius={roundRadius(theme, t.size / 2)}
          color={c.primaryForeground}
          border={{ width: grown() ? ring() : 3, color: grown() ? c.ring : (props.color ?? c.primary) }}
          scale={grown() ? theme.focus.scale : 1}
          transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
        >
          <Box
            x={t.size / 4}
            y={t.size / 4}
            width={t.size / 2}
            height={t.size / 2}
            radius={roundRadius(theme, t.size / 4)}
            color={withAlpha(props.color ?? c.primary, grown() ? 1 : 0)}
          />
        </Box>
      );
    }}
  />
  );
  if (vertical)
    return (
      <Box direction="column" align="center" gap={theme.spacing.xs} x={props.x} y={props.y} width={columnWidth()} alpha={props.disabled ? 0.4 : 1}>
        {showValue() ? valueLabel() : null}
        {track}
        {props.label !== undefined ? labelText() : null}
      </Box>
    );
  return (
    <Box direction="column" gap={theme.spacing.xs} x={props.x} y={props.y} width={width()} alpha={props.disabled ? 0.4 : 1}>
      {header()}
      {track}
    </Box>
  );
}
