import { For, Show, createMemo, createSignal, omit, untrack, type Accessor, type Element } from "solid-js";
import { STEP_WORDS, canSelectStep, stepLabel, stepStatus, type Color, type Orientation, type StepStatus, type StepWords } from "@tv-ui/core";
import { Box, Focusable, HostList, Text, useMeasureText, type BoxProps, type BoxStyleSheet, type OmitProps, useFocusVisible } from "../host";
import { Inert, styleFor, type StyleFor } from "../navigation";

export type { StepStatus, StepWords } from "@tv-ui/core";

/** One step. */
export interface StepItem {
  label: string;
  /** A second line under the label, also announced. */
  description?: string;
  /** Drawn in the indicator instead of the step's number (a glyph of an icon font, an emoji). */
  icon?: string;
  /** Cannot be chosen. */
  disabled?: boolean;
  /** Needs attention: shown and announced as such, whatever the current step. */
  error?: boolean;
}

/** What a step's look and content can follow. */
export interface StepState {
  index: number;
  count: number;
  status: StepStatus;
  focused: boolean;
  /** Whether pressing it makes it the current step. */
  selectable: boolean;
}

export interface StepperStateProps {
  steps: readonly StepItem[];
  /** Controlled current step, 0-based. */
  current?: number;
  /** Initial current step when uncontrolled. Default 0. */
  defaultCurrent?: number;
  /** Called with the step a press chose. */
  onCurrentChange?: (index: number) => void;
  /** Only steps already reached can be chosen. Default `true`. */
  linear?: boolean;
}

export interface StepperState {
  current: Accessor<number>;
  status(index: number): StepStatus;
  selectable(index: number): boolean;
  /** Makes a step current when it can be chosen: reports it, and keeps it when uncontrolled. */
  select(index: number): void;
}

/** The current step: controlled when `props.current` is set, else held here. */
export function createStepper(props: StepperStateProps): StepperState {
  const [own, setOwn] = createSignal(untrack(() => props.defaultCurrent ?? 0));
  const current = () => props.current ?? own();
  const selectable = (i: number) => canSelectStep(i, current(), { linear: props.linear, disabled: props.steps[i]?.disabled });
  return {
    current,
    status: (i) => stepStatus(i, current(), props.steps[i]?.error),
    selectable,
    select(i) {
      if (i === current() || !selectable(i)) return;
      if (props.current === undefined) setOwn(i);
      props.onCurrentChange?.(i);
    },
  };
}

export interface StepperProps extends StepperStateProps, OmitProps<BoxProps, "children" | "direction"> {
  /** Steps in a row (`horizontal`, default) or a column. */
  orientation?: Orientation;
  /** Steps are focus stops that OK or a click makes current. Default `false`: the stepper only shows progress. */
  interactive?: boolean;
  /** With `interactive`: takes focus when it mounts, on the current step. */
  autofocus?: boolean;
  /** Every step ignores OK and the pointer. */
  disabled?: boolean;
  /** Each step's box: a style sheet, or one per state. */
  stepStyle?: StyleFor<StepState>;
  /** Each step's transitions. */
  stepTransition?: BoxProps["transition"];
  /** Draws a step's indicator. Default: its number (or `icon`), `"!"` on error. */
  indicator?: (step: StepItem, state: Accessor<StepState>) => Element;
  /** Draws a step's content beside (or under) its indicator. Default: its label and description. */
  content?: (step: StepItem, state: Accessor<StepState>) => Element;
  /** The line between two steps; `complete` once the step before it is. Default: a 2px line of `connectorLength`. */
  connector?: (complete: boolean) => Element;
  /** Default 48. */
  connectorLength?: number;
  connectorColor?: Color;
  /** The line after a complete step. Default `connectorColor`. */
  completeConnectorColor?: Color;
  /** Space between the indicator and the content. Default 12. */
  stepGap?: number;
  /** Lays a step's content under its indicator (`"bottom"`) instead of beside it (`"end"`, default). */
  labelPlacement?: "end" | "bottom";
  /**
   * With `labelPlacement="bottom"`, a step's width (the content is centered in it). Default: the
   * widest of the default label, description and indicator; pass it with a `content` or an
   * `indicator` of your own.
   */
  stepWidth?: number | ((step: StepItem) => number);
  /**
   * How far the line sits from the steps' start edge in a vertical stepper, or from their top with
   * labels below: the middle of the indicator. Default: half the font size.
   */
  connectorInset?: number;
  /** The words a step is announced with. Default: English. */
  words?: StepWords;
  fontFamily?: string;
  /** Default 30. */
  fontSize?: number;
  textColor?: Color;
  /** The description's color. Default `textColor`. */
  descriptionColor?: Color;
}

const marks: Record<StepStatus, (n: number, icon?: string) => string> = {
  complete: (n, icon) => icon ?? String(n),
  error: () => "!",
  current: (n, icon) => icon ?? String(n),
  upcoming: (n, icon) => icon ?? String(n),
};

/**
 * An unstyled stepper: the steps of a flow, each with an indicator and a label, joined by lines.
 * Steps before the current one are complete. With `interactive`, the steps are focus stops: the
 * arrows move between them, skipping those that cannot be chosen, and OK or a click goes back to
 * one (or to any, with `linear={false}`). Layout and look come from the props you pass.
 */
export function Stepper(props: StepperProps) {
  const stepper = createStepper(props);
  const [focused, setFocused] = createSignal(-1);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const vertical = () => props.orientation === "vertical";
  const below = () => props.labelPlacement === "bottom";
  // A vertical stepper lines its steps up on the start edge; labels below hang from the top.
  const align = () => props.align ?? (vertical() || below() ? "start" : "center");
  const rest = omit(
    props,
    "steps",
    "current",
    "defaultCurrent",
    "onCurrentChange",
    "linear",
    "orientation",
    "interactive",
    "autofocus",
    "disabled",
    "stepStyle",
    "stepTransition",
    "indicator",
    "content",
    "connector",
    "connectorLength",
    "connectorColor",
    "completeConnectorColor",
    "stepGap",
    "labelPlacement",
    "stepWidth",
    "connectorInset",
    "words",
    "fontFamily",
    "fontSize",
    "textColor",
    "descriptionColor",
  );
  const font = () => props.fontSize ?? 30;
  const measure = useMeasureText();
  // A column has no width of its own on every adapter: the default content's is its widest text.
  const textWidth = (text: string, size: number) => Math.ceil(measure(text, { fontFamily: props.fontFamily, fontSize: size }));
  const contentWidth = (step: StepItem) =>
    Math.max(textWidth(step.label, font()), step.description ? textWidth(step.description, Math.round(font() * 0.8)) : 0);
  const stepWidth = (step: StepItem) =>
    typeof props.stepWidth === "function"
      ? props.stepWidth(step)
      : (props.stepWidth ?? Math.max(contentWidth(step), textWidth(step.icon ?? "00", font())));

  const line = (complete: boolean) => {
    const length = props.connectorLength ?? 48;
    const color = complete ? (props.completeConnectorColor ?? props.connectorColor) : props.connectorColor;
    const bar = <Box width={vertical() ? 2 : length} height={vertical() ? length : 2} color={color} />;
    if (!vertical() && !below()) return bar;
    // Level with the middle of the indicators: from the start edge, or from the top over labels below.
    const inset = Math.max(0, (props.connectorInset ?? Math.round(font() / 2)) - 1);
    return (
      <Box direction="row" align="start" padding={vertical() ? [0, 0, 0, inset] : [inset, 0, 0, 0]}>
        {bar}
      </Box>
    );
  };

  const Step = (p: { step: StepItem; index: Accessor<number> }) => {
    const state = createMemo<StepState>(() => ({
      index: p.index(),
      count: props.steps.length,
      status: stepper.status(p.index()),
      focused: shown() && focused() === p.index(),
      selectable: !props.disabled && stepper.selectable(p.index()),
    }));
    const look = () => styleFor(props.stepStyle, state()) as BoxStyleSheet | undefined;
    const body = () => (
      <>
        {props.indicator ? (
          props.indicator(p.step, state)
        ) : (
          <Box width={font()} direction="row" justify="center">
            <Text fontFamily={props.fontFamily} fontSize={font()} color={props.textColor}>
              {marks[state().status](p.index() + 1, p.step.icon)}
            </Text>
          </Box>
        )}
        {props.content ? (
          props.content(p.step, state)
        ) : (
          <Box direction="column" align={props.labelPlacement === "bottom" ? "center" : "start"} width={contentWidth(p.step)}>
            <Text fontFamily={props.fontFamily} fontSize={font()} color={props.textColor}>
              {p.step.label}
            </Text>
            <Show when={p.step.description}>
              <Text fontFamily={props.fontFamily} fontSize={Math.round(font() * 0.8)} color={props.descriptionColor ?? props.textColor}>
                {p.step.description!}
              </Text>
            </Show>
          </Box>
        )}
      </>
    );
    const label = () =>
      stepLabel(p.step.label, { index: p.index(), count: props.steps.length, status: state().status, description: p.step.description }, props.words ?? STEP_WORDS);
    const layout = {
      get direction() {
        return props.labelPlacement === "bottom" ? ("column" as const) : ("row" as const);
      },
      get width() {
        return props.labelPlacement === "bottom" ? stepWidth(p.step) : undefined;
      },
      align: "center" as const,
      get gap() {
        return props.stepGap ?? 12;
      },
    };
    return props.interactive ? (
      <Focusable
        {...layout}
        style={look()}
        transition={props.stepTransition}
        states={{ $pressed: state().status === "current" }}
        disabled={!state().selectable}
        label={label()}
        onPress={() => stepper.select(p.index())}
        onFocusChange={(on) => setFocused((f) => (on ? p.index() : f === p.index() ? -1 : f))}
      >
        {body()}
      </Focusable>
    ) : (
      <Box {...layout} style={look()} transition={props.stepTransition}>
        {body()}
      </Box>
    );
  };

  const steps = () => (
    // By place: new step objects (labels in another language) keep their steps and the focus.
    <For each={props.steps} keyed={false}>
      {(step, index) => (
        <>
          <Show when={index > 0}>
            {props.interactive ? (
              <Inert>{(props.connector ?? line)(stepper.status(index - 1) === "complete")}</Inert>
            ) : (
              (props.connector ?? line)(stepper.status(index - 1) === "complete")
            )}
          </Show>
          <Step step={step()} index={() => index} />
        </>
      )}
    </For>
  );

  return props.interactive ? (
    <HostList {...rest} orientation={vertical() ? "vertical" : "horizontal"} align={align()} gap={rest.gap ?? props.stepGap ?? 12} scroll="none" selected={stepper.current() * 2} autofocus={props.autofocus}>
      {steps()}
    </HostList>
  ) : (
    <Box {...rest} direction={vertical() ? "column" : "row"} align={align()} gap={rest.gap ?? props.stepGap ?? 12}>
      {steps()}
    </Box>
  );
}
