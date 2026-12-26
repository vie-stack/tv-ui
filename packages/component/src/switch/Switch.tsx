import { Show, createSignal, omit, type Element } from "solid-js";
import { stateLabel, focusFill, focusFills, focusRing, hoverTint, noRing } from "@tv-ui/core";
import { Box, Button, HOVER_TINT, Text, createToggle, useFocusVisible, type ButtonProps, type OmitProps, type ToggleStateProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export interface SwitchProps extends ToggleStateProps, OmitProps<ButtonProps, "children" | "onPress" | "label"> {
  /**
   * Visible text beside the track, also announced with the state. In a switch with a `width` it takes the room the
   * track leaves, so the track stands at the row's end, and wraps to two lines, then is cut.
   */
  label: string;
  /**
   * A muted line under the label, also announced, after the state. In a switch with a `width` it wraps to two lines
   * in the room the track leaves, then is cut.
   */
  description?: string;
  /** Draws an icon or a small picture before the label, `size` high and wide (the label's line). Not announced. */
  icon?: (size: number) => Element;
  /**
   * How the row shows focus: `"fill"` takes the theme's focus fill (`colors.focus`, its label
   * `colors.focusForeground`), `"ring"` a `surface` fill and the focus ring outside it. Default: the
   * theme's `focus.buttons`.
   */
  focusStyle?: "fill" | "ring";
}

/** A styled on/off switch: label (an icon before it, a description under it), then a track whose knob slides right when on. Focus fills the row (or rings it). */
export function Switch(props: SwitchProps) {
  const theme = useTheme();
  const c = theme.colors;
  const [on, toggle] = createToggle(props);
  const rest = omit(props, "pressed", "defaultPressed", "onPressedChange", "label", "description", "icon", "states", "focusStyle", "onFocusChange", "onHover");
  const fills = () => focusFills(theme, props.focusStyle);
  const shown = useFocusVisible();
  const [focused, setFocused] = createSignal(false);
  const [hovered, setHovered] = createSignal(false);
  const text = theme.typography.md;
  const inset = 4;
  const trackHeight = text.lineHeight;
  const trackWidth = trackHeight * 2;
  const knob = trackHeight - 2 * inset;
  const motion = { duration: theme.motion.duration, easing: theme.motion.easing };
  const trackColor = () => {
    const base = on() ? c.primary : c.muted;
    return hovered() && !props.disabled ? hoverTint(base, c.foreground, c.background, HOVER_TINT) : base;
  };
  const ink = () => (fills() && focused() && shown() ? focusFill(theme).ink : undefined);
  /** The width the texts have beside the track; undefined: the switch fits its texts. */
  const room = () => (typeof props.width === "number" ? Math.max(0, props.width - 2 * theme.spacing.sm - theme.spacing.md - trackWidth - (props.icon ? text.lineHeight + theme.spacing.sm : 0)) : undefined);
  const name = () => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={text.fontSize} lineHeight={text.lineHeight} color={ink() ?? c.foreground} width={room()} maxLines={room() === undefined ? undefined : 2}>
      {props.label}
    </Text>
  );
  const texts = () => (
    <Show when={props.description} fallback={name()}>
      <Box direction="column">
        {name()}
        <Text
          fontFamily={theme.typography.fontFamily}
          fontSize={theme.typography.sm.fontSize}
          lineHeight={theme.typography.sm.lineHeight}
          color={ink() ?? c.mutedForeground}
          width={room()}
          maxLines={room() === undefined ? undefined : 2}
        >
          {props.description!}
        </Text>
      </Box>
    </Show>
  );
  return (
    <Button
      style={{
        direction: "row",
        align: "center",
        gap: theme.spacing.md,
        padding: [theme.spacing.xs, theme.spacing.sm],
        // Base values for every key a state sets: leaving a state restores them from here.
        color: "#00000000",
        border: noRing(theme),
        alpha: 1,
        radius: theme.radius.md,
        // Hover tints only the switch track, leaving the label row transparent.
        $hover: {},
        $focus: fills() ? { color: focusFill(theme).fill } : { color: c.surface, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      {...rest}
      states={{ ...props.states, $pressed: on() }}
      label={props.description ? `${stateLabel(props.label, on())}, ${props.description}` : stateLabel(props.label, on())}
      onPress={toggle}
      onFocusChange={(has) => {
        setFocused(has);
        props.onFocusChange?.(has);
      }}
      onHover={(event) => {
        setHovered(!!event);
        props.onHover?.(event);
      }}
    >
      <Show when={props.icon} fallback={texts()}>
        {(icon) => (
          <Box direction="row" align="center" gap={theme.spacing.sm}>
            {icon()(text.lineHeight)}
            {texts()}
          </Box>
        )}
      </Show>
      <Box
        width={trackWidth}
        height={trackHeight}
        radius={theme.radius.full}
        color={trackColor()}
        transition={{ color: motion }}
      >
        <Box
          x={on() ? trackWidth - knob - inset : inset}
          y={inset}
          width={knob}
          height={knob}
          radius={theme.radius.full}
          color={on() ? c.primaryForeground : c.mutedForeground}
          transition={{ x: motion }}
        />
      </Box>
    </Button>
  );
}
