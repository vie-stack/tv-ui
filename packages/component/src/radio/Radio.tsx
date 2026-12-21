import { controlHeight, roundRadius, focusRing, hoverTint, noRing, type Color } from "@tv-ui/core";
import { For, createContext, createMemo, createRenderEffect, createSignal, omit, onCleanup, untrack, useContext, type Element } from "solid-js";
import {
  Box,
  HOVER_TINT,
  Radio as BaseRadio,
  RadioGroup as BaseRadioGroup,
  Text,
  useMeasureText,
  useRadioGroup,
  type HostLayout,
  type OmitProps,
  type RadioGroupProps as BaseRadioGroupProps,
  type RadioProps as BaseRadioProps,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export { useRadioGroup, createRadioGroup, type RadioGroupContext, type RadioGroupStateProps, type RadioStateProps } from "@tv-ui/base";

export type RadioSize = "sm" | "md" | "lg";

export interface RadioProps<V = unknown> extends OmitProps<BaseRadioProps<V>, "children" | "label"> {
  /** Text beside the circle, also announced with the state and its place in the group. */
  label: string;
  /** A muted line under the label, also announced. */
  description?: string;
  /** Type size and circle size from the theme's scale. Default `"md"`. */
  size?: RadioSize;
  /** Content under the label and description: a price, a badge, any element. */
  children?: Element;
}

const TRANSPARENT: Color = "#00000000";

/** Radios report their size to their styled group, which sizes itself from them. */
const SizeContext = createContext<((key: object, size: { width: number; height: number } | null) => void) | null>(null);

/** A styled radio button: an outlined circle with a filled dot when checked, then its label. */
export function Radio<V>(props: RadioProps<V>) {
  const theme = useTheme();
  const c = theme.colors;
  const group = useRadioGroup<V>();
  const text = () => theme.typography[props.size ?? "md"];
  const circle = () => text().lineHeight - 4;
  const dot = () => Math.round(circle() / 2);
  const checked = () => (group ? group.value() !== undefined && group.value() === props.value : !!props.checked);
  const disabled = () => !!props.disabled || !!group?.disabled();
  const [hovered, setHovered] = createSignal(false);
  const isHovered = () => hovered() && !disabled();
  const tint = (color: Color) => hoverTint(color, c.foreground, c.background, HOVER_TINT);
  const rest = omit(props, "label", "description", "size", "children", "onHover");
  // Sized from its text, measured, and from its extra content, as laid out: a row does not grow to
  // text a renderer measures later.
  const measure = useMeasureText();
  const [extra, setExtra] = createSignal<HostLayout>({ x: 0, y: 0, width: 0, height: 0 });
  const small = theme.typography.sm;
  const textWidth = () =>
    Math.ceil(
      Math.max(
        measure(props.label, { fontFamily: theme.typography.fontFamily, fontSize: text().fontSize }),
        props.description ? measure(props.description, { fontFamily: theme.typography.fontFamily, fontSize: small.fontSize }) : 0,
        extra().width,
      ),
    );
  const textHeight = () => text().lineHeight + (props.description ? 4 + small.lineHeight : 0) + (props.children != null ? 4 + extra().height : 0);
  const padX = theme.spacing.sm;
  const inner = createMemo(() => Math.max(text().lineHeight, textHeight()));
  // A row a finger presses: at least a finger's size on a phone held upright (`controlHeight`), the
  // room above and below its content growing alike, so the circle and the label stay centered.
  const padY = () => Math.round((controlHeight(theme, inner() + 2 * theme.spacing.xs) - inner()) / 2);
  const width = () => props.width ?? 2 * padX + circle() + theme.spacing.sm + textWidth();
  const height = () => props.height ?? 2 * padY() + inner();
  const report = useContext(SizeContext);
  if (report) {
    const key = {};
    createRenderEffect(
      () => ({ width: width(), height: height() }),
      (size) => void report(key, size),
    );
    onCleanup(() => void report(key, null));
  }
  return (
    <BaseRadio
      style={{
        direction: "row",
        align: "start",
        gap: theme.spacing.sm,
        padding: [padY(), theme.spacing.sm],
        // Base values for every key a state sets: leaving a state restores them from here.
        color: TRANSPARENT,
        border: noRing(theme),
        alpha: 1,
        radius: theme.radius.md,
        // Hover tints only the radio circle, leaving the label row transparent.
        $hover: {},
        $focus: { color: c.surface, border: focusRing(theme) },
        $disabled: { alpha: 0.4 },
      }}
      {...rest}
      width={width()}
      height={height()}
      label={props.label}
      description={props.description}
      onHover={(event) => {
        setHovered(!!event);
        props.onHover?.(event);
      }}
    >
      <Box width={circle()} height={text().lineHeight} direction="row" align="center">
        <Box
          width={circle()}
          height={circle()}
          radius={roundRadius(theme, circle() / 2)}
          color={isHovered() ? tint(TRANSPARENT) : TRANSPARENT}
          border={{ width: 3, color: checked() ? (isHovered() ? tint(c.primary) : c.primary) : isHovered() ? c.mutedForeground : c.border }}
        >
          <Box
            x={(circle() - dot()) / 2}
            y={(circle() - dot()) / 2}
            width={dot()}
            height={dot()}
            radius={roundRadius(theme, dot() / 2)}
            color={isHovered() ? tint(c.primary) : c.primary}
            alpha={checked() ? 1 : 0}
            transition={{ alpha: { duration: theme.motion.duration, easing: theme.motion.easing } }}
          />
        </Box>
      </Box>
      <Box direction="column" gap={4} width={Math.max(0, width() - 2 * padX - circle() - theme.spacing.sm)} height={textHeight()}>
        <Text fontFamily={theme.typography.fontFamily} fontSize={text().fontSize} lineHeight={text().lineHeight} color={c.foreground}>
          {props.label}
        </Text>
        {props.description ? (
          <Text
            fontFamily={theme.typography.fontFamily}
            fontSize={theme.typography.sm.fontSize}
            lineHeight={theme.typography.sm.lineHeight}
            color={c.mutedForeground}
          >
            {props.description}
          </Text>
        ) : null}
        {props.children != null ? (
          <Box direction="row" onLayout={setExtra}>
            {props.children}
          </Box>
        ) : null}
      </Box>
    </BaseRadio>
  );
}

/** An option of {@link RadioGroup}'s `options`: a string is its own value and label. */
export type RadioOption<V> = string | { value: V; label: string; description?: string; disabled?: boolean };

export interface RadioGroupProps<V> extends OmitProps<BaseRadioGroupProps<V>, "children"> {
  /** The radios, made for you: `["Auto", "1080p", "720p"]`, or objects with a value, label, description. */
  options?: readonly RadioOption<V>[];
  /** Size of the radios made from `options`. */
  size?: RadioSize;
  /** Radios of your own (or any layout holding them), after the ones made from `options`. */
  children?: Element;
}

/**
 * A styled group of radios with the theme's spacing: a vertical (or horizontal) focus group where
 * OK checks the focused radio and focus enters on the checked one.
 */
export function RadioGroup<V>(props: RadioGroupProps<V>) {
  const theme = useTheme();
  const rest = omit(props, "options", "size", "children");
  const horizontal = () => props.orientation === "horizontal";
  const gap = () => props.gap ?? (horizontal() ? theme.spacing.md : theme.spacing.xs);
  // Its size from its radios': a line of boxes does not grow to content laid out later.
  const [sizes, setSizes] = createSignal<Map<object, { width: number; height: number }>>(new Map(), { ownedWrite: true });
  const report = (key: object, size: { width: number; height: number } | null) =>
    setSizes((map) => {
      const next = new Map(map);
      if (size) next.set(key, size);
      else next.delete(key);
      return next;
    });
  const all = () => [...sizes().values()];
  const along = (pick: (s: { width: number; height: number }) => number) => all().reduce((sum, s) => sum + pick(s), 0) + Math.max(0, all().length - 1) * gap();
  const across = (pick: (s: { width: number; height: number }) => number) => Math.max(0, ...all().map(pick));
  return (
    <SizeContext value={report}>
      <BaseRadioGroup
        width={horizontal() ? along((s) => s.width) : across((s) => s.width)}
        height={horizontal() ? across((s) => s.height) : along((s) => s.height)}
        {...rest}
        gap={gap()}
      >
        {/* Keyed by value: new option objects with the same values (labels in another language) keep their radios and the focus. */}
        <For each={props.options ?? []} keyed={(option) => (typeof option === "string" ? option : option.value)}>
          {(option) => {
            const shown = () => {
              const o = option();
              return typeof o === "string" ? { value: o as unknown as V, label: o, description: undefined, disabled: undefined } : o;
            };
            return <Radio value={untrack(shown).value} label={shown().label} description={shown().description} disabled={shown().disabled} size={props.size} />;
          }}
        </For>
        {props.children}
      </BaseRadioGroup>
    </SizeContext>
  );
}
