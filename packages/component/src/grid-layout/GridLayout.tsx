import { roundRadius, focusRing, noRing } from "@tv-ui/core";
import { Show, omit, type Element } from "solid-js";
import {
  Box,
  GridItem as BaseGridItem,
  GridLayout as BaseGridLayout,
  Text,
  useGridLayout,
  type GridItemProps as BaseGridItemProps,
  type GridLayoutProps as BaseGridLayoutProps,
  type OmitProps,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export interface GridLayoutProps extends OmitProps<BaseGridLayoutProps, "gap" | "placeholder"> {
  /** Space between columns and between rows. Default `spacing.md`. */
  gap?: number;
}

/**
 * A grid layout with the theme's look: `spacing.md` gaps, and while an item is being edited a
 * translucent `colors.primary` placeholder where it will land.
 */
export function GridLayout(props: GridLayoutProps) {
  const theme = useTheme();
  const rest = omit(props, "gap");
  return (
    <BaseGridLayout
      gap={props.gap ?? theme.spacing.md}
      motion={props.motion ?? { duration: theme.motion.duration, easing: theme.motion.easing }}
      placeholder={(rect) => (
        <Box
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          radius={theme.radius.lg}
          color={theme.colors.primary}
          alpha={0.2}
        />
      )}
      {...rest}
    />
  );
}

export interface GridItemProps extends BaseGridItemProps {
  /** A heading at the top of the item. Also announced, unless `label` is set. */
  title?: string;
  children?: Element;
}

const GRIP = 20;

/**
 * One item of a {@link GridLayout}: a `colors.surface` card with `radius.lg` corners and a title,
 * the focus ring on focus. While the layout is being edited it shows a resize grip in its corner
 * (unless its area is locked);
 * picked up, it lifts (a `colors.primary` border, a little larger) and the grip turns
 * `colors.primary` while it resizes.
 */
export function GridItem(props: GridItemProps) {
  const theme = useTheme();
  const grid = useGridLayout();
  const active = () => grid.active()?.id === props.id;
  const resizing = () => active() && grid.active()?.mode === "resize";
  const rect = () => grid.rect(props.id) ?? { width: 0, height: 0 };
  const rest = omit(props, "title", "children", "label");
  const text = () => theme.typography.md;
  return (
    <BaseGridItem
      label={props.label ?? props.title}
      style={{
        color: theme.colors.surface,
        radius: theme.radius.lg,
        scale: 1,
        alpha: 1,
        border: noRing(theme),
        $focus: { border: focusRing(theme) },
        $pressed: { scale: 1.03, alpha: 0.92, border: focusRing(theme, theme.colors.primary) },
        $disabled: { alpha: 0.4 },
      }}
      transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
      {...rest}
    >
      <Box
        x={theme.spacing.md}
        y={theme.spacing.md}
        direction="column"
        gap={theme.spacing.sm}
        width={Math.max(0, rect().width - 2 * theme.spacing.md)}
        height={Math.max(0, rect().height - 2 * theme.spacing.md)}
      >
        <Show when={props.title}>
          <Text fontFamily={theme.typography.fontFamily} fontSize={text().fontSize} lineHeight={text().lineHeight} color={theme.colors.surfaceForeground}>
            {props.title}
          </Text>
        </Show>
        {props.children}
      </Box>
      <Show when={grid.editing() && !grid.areas().find((a) => a.id === props.id)?.locked}>
        <Grip x={rect().width - GRIP - theme.spacing.sm} y={rect().height - GRIP - theme.spacing.sm} active={resizing()} />
      </Show>
    </BaseGridItem>
  );
}

// Two bars in the bottom-right corner: where a pointer resizes the item.
function Grip(props: { x: number; y: number; active: boolean }) {
  const theme = useTheme();
  const color = () => (props.active ? theme.colors.primary : theme.colors.mutedForeground);
  return (
    <Box x={props.x} y={props.y} width={GRIP} height={GRIP}>
      <Box x={GRIP - 4} y={0} width={4} height={GRIP} radius={roundRadius(theme, 2)} color={color()} />
      <Box x={0} y={GRIP - 4} width={GRIP} height={4} radius={roundRadius(theme, 2)} color={color()} />
    </Box>
  );
}
