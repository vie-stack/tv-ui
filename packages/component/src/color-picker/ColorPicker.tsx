import { omit, type Element } from "solid-js";
import { focusRing, frameBorder, noRing, withAlpha } from "@tv-ui/core";
import { ColorPicker as BaseColorPicker, type ColorPickerProps as BaseColorPickerProps, type OmitProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { HslColor, HsvColor } from "@tv-ui/base";

export interface ColorPickerProps extends OmitProps<BaseColorPickerProps, "look"> {
  /** Density preset derived from theme tokens. Default `"md"`. */
  size?: "sm" | "md";
}

/**
 * A styled color picker panel: 2D saturation-brightness selector, hue and optional alpha sliders,
 * themed hex input with live swatch preview, and optional preset swatches. Its panel, its hex input,
 * its preview and every swatch take the theme's frame border (`borderWidth`, `colors.border`), so a
 * swatch the color of the panel still shows. Uses outer focus rings with no focus scaling.
 */
export function ColorPicker(props: ColorPickerProps): Element {
  const theme = useTheme();
  const c = theme.colors;
  const sm = () => props.size === "sm";
  const type = () => (sm() ? theme.typography.sm : theme.typography.md);
  const pad = () => (sm() ? theme.spacing.xs : theme.spacing.sm);
  const gap = () => props.gap ?? (sm() ? theme.spacing.xs : theme.spacing.sm);
  const width = () => props.width ?? (sm() ? 240 : 320);
  const areaHeight = () => props.areaHeight ?? (sm() ? 140 : 180);
  const barHeight = () => props.barHeight ?? (sm() ? 16 : 22);
  const inputHeight = () => type().lineHeight + 2 * theme.spacing.xs;
  const swatchSize = () => props.swatchSize ?? (sm() ? 22 : 28);
  const rest = omit(props, "size", "width", "areaHeight", "barHeight", "swatchSize", "gap", "padding", "color", "radius", "border");

  return (
    <BaseColorPicker
      {...rest}
      width={width()}
      areaHeight={areaHeight()}
      barHeight={barHeight()}
      swatchSize={swatchSize()}
      gap={gap()}
      padding={props.padding ?? pad()}
      color={props.color ?? c.surface}
      radius={props.radius ?? theme.radius.md}
      border={props.border ?? frameBorder(theme)}
      look={{
        areaStyle: {
          radius: theme.radius.sm,
          scale: 1,
          border: noRing(theme),
          $focus: { border: focusRing(theme), scale: theme.focus.scale },
        },
        barStyle: {
          radius: theme.radius.sm,
          scale: 1,
          border: noRing(theme),
          $focus: { border: focusRing(theme), scale: theme.focus.scale },
        },
        swatchStyle: {
          radius: theme.radius.sm,
          scale: 1,
          // An outline in the frame's color, so a swatch the color of the panel still shows.
          border: frameBorder(theme),
          $focus: { border: focusRing(theme), scale: theme.focus.scale },
        },
        thumbColor: c.foreground,
        thumbBorderColor: c.background,
        checkerColors: [c.muted, c.secondary],
        preview: { radius: theme.radius.sm, border: frameBorder(theme) },
        input: {
          height: inputHeight(),
          padding: [0, theme.spacing.xs],
          fontFamily: theme.typography.fontFamily,
          fontSize: type().fontSize,
          lineHeight: type().lineHeight,
          textColor: c.foreground,
          placeholderColor: c.mutedForeground,
          caretColor: c.ring,
          selectionColor: withAlpha(c.ring, 0.4),
          style: {
            color: c.background,
            radius: theme.radius.sm,
            scale: 1,
            border: frameBorder(theme),
            $focus: { border: focusRing(theme), scale: theme.focus.scale },
          },
        },
      }}
    />
  );
}
