import { focusRing, noRing, borderWidth, withAlpha } from "@tv-ui/core";
import { Show, omit } from "solid-js";
import { Box, Stepper as BaseStepper, Text, useMeasureText, type BoxStyleSheet, type OmitProps, type StepItem, type StepState, type StepperProps as BaseStepperProps } from "@tv-ui/base";
import type { Color } from "@tv-ui/core";
import { useTheme } from "../theme";

export type { StepItem, StepState, StepStatus, StepWords } from "@tv-ui/base";

export type StepperSize = "sm" | "md" | "lg";

export interface StepperProps
  extends OmitProps<
    BaseStepperProps,
    "stepStyle" | "stepTransition" | "fontFamily" | "fontSize" | "textColor" | "descriptionColor" | "connectorColor" | "completeConnectorColor"
  > {
  /** Default `"md"`. */
  size?: StepperSize;
}

/**
 * A styled stepper: a round indicator per step (filled with `primary` once complete or current,
 * `destructive` on error, outlined while upcoming), its label and description, and lines that fill
 * in as the steps complete.
 */
export function Stepper(props: StepperProps) {
  const theme = useTheme();
  const c = theme.colors;
  const text = () => theme.typography[props.size ?? "md"];
  const dot = () => text().lineHeight + theme.spacing.xs;
  const motion = () => ({ duration: theme.motion.duration, easing: theme.motion.easing });
  // Done steps sit back on `secondary`, the current one stands out on `primary`, the ones ahead are outlined.
  const fill = (s: StepState): Color =>
    s.status === "complete" ? c.secondary : s.status === "current" ? c.primary : s.status === "error" ? c.destructive : withAlpha(c.primary, 0);
  const ink = (s: StepState): Color =>
    s.status === "complete"
      ? c.secondaryForeground
      : s.status === "current"
        ? c.primaryForeground
        : s.status === "error"
          ? c.destructiveForeground
          : c.mutedForeground;
  const stepStyle = (): BoxStyleSheet => ({
    padding: props.interactive ? [theme.spacing.xs, theme.spacing.sm] : 0,
    radius: theme.radius.md,
    color: withAlpha(c.surface, 0),
    scale: 1,
    alpha: 1,
    border: noRing(theme),
    $focus: { color: c.surface, scale: theme.focus.scale, border: focusRing(theme) },
    $disabled: { alpha: props.disabled ? 0.4 : 1 },
  });
  const measure = useMeasureText();
  const pad = () => (props.interactive ? theme.spacing.sm : 0);
  // The content's column is as wide as its widest text; under the indicator, the step is as well.
  const contentWidth = (step: StepItem) =>
    Math.ceil(
      Math.max(
        measure(step.label, { fontFamily: theme.typography.fontFamily, fontSize: text().fontSize }),
        step.description ? measure(step.description, { fontFamily: theme.typography.fontFamily, fontSize: theme.typography.sm.fontSize }) : 0,
      ),
    );
  const rest = omit(props, "size");
  return (
    <BaseStepper
      {...rest}
      stepGap={props.stepGap ?? theme.spacing.sm}
      stepWidth={props.stepWidth ?? ((step) => Math.max(contentWidth(step), dot()) + 2 * pad())}
      connectorInset={props.connectorInset ?? Math.round(dot() / 2) + pad()}
      connectorLength={props.connectorLength ?? theme.spacing.xl}
      connectorColor={c.border}
      completeConnectorColor={c.primary}
      stepStyle={stepStyle}
      stepTransition={{ scale: motion() }}
      indicator={
        props.indicator ??
        ((step, s) => (
          <Box
            width={dot()}
            height={dot()}
            radius={theme.radius.full}
            direction="row"
            justify="center"
            align="center"
            color={fill(s())}
            border={{ width: s().status === "upcoming" ? borderWidth(theme) : 0, color: c.border }}
            transition={{ color: motion() }}
          >
            <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} color={ink(s())}>
              {s().status === "error" ? "!" : (step.icon ?? String(s().index + 1))}
            </Text>
          </Box>
        ))
      }
      content={
        props.content ??
        ((step, s) => (
          <Box direction="column" align={props.labelPlacement === "bottom" ? "center" : "start"} width={contentWidth(step)}>
            <Text
              fontFamily={theme.typography.fontFamily}
              fontSize={text().fontSize}
              lineHeight={text().lineHeight}
              color={s().status === "upcoming" ? c.mutedForeground : s().status === "error" ? c.destructive : c.foreground}
            >
              {step.label}
            </Text>
            <Show when={step.description}>
              <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={c.mutedForeground}>
                {step.description!}
              </Text>
            </Show>
          </Box>
        ))
      }
    />
  );
}
