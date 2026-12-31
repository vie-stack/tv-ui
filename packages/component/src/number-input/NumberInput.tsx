import { createSignal, omit, untrack, type Element } from "solid-js";
import { withAlpha, focusRing, noRing, borderWidth, fieldFocusWidth, fieldPadding } from "@tv-ui/core";
import {
  Box,
  Focusable,
  Input as BaseInput,
  List,
  StepIcon,
  Text,
  createNumberField,
  holdToRepeat,
  type Color,
  type NumberInputProps as BaseNumberInputProps,
  type OmitProps,
  useFocusVisible,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type { NumberFieldProps, NumberFieldRange, NumberScrubContext, NumberScrubFeature, NumberTextOptions } from "@tv-ui/base";

type LookProps =
  | "fontFamily"
  | "fontSize"
  | "lineHeight"
  | "textColor"
  | "placeholderColor"
  | "caretColor"
  | "selectionColor"
  | "handleColor"
  | "caretWidth"
  | "style"
  | "padding"
  | "height"
  | "prefix"
  | "suffix"
  | "description"
  | "invalid"
  | "stepperStyle"
  | "stepperSize";

export interface NumberInputProps extends OmitProps<BaseNumberInputProps, LookProps> {
  /** Text above the field, also announced. */
  label?: string;
  /** Help text below the field, also announced. */
  description?: string;
  /** Marks the value invalid: a red frame, and the message (when it is a string) below in place of `description`. */
  error?: string | boolean;
  /** Field height and type size from the theme's scale. Default `"md"`. */
  size?: "sm" | "md" | "lg";
  /** Before the number: an icon or any element, or a string drawn muted (a currency). */
  prefix?: Element | string;
  /** After the number, like `prefix` (a unit). */
  suffix?: Element | string;
}

const TRANSPARENT: Color = "#00000000";

/**
 * A styled number field: the theme's framed field with − and + buttons inside the frame, a label
 * above and help or an error below. The frame shows the focus ring while the field or a button has
 * focus.
 */
export function NumberInput(props: NumberInputProps): Element {
  const theme = useTheme();
  const c = theme.colors;
  const number = createNumberField(props);
  const size = () => props.size ?? "md";
  const type = () => theme.typography[size()];
  const small = () => theme.typography.sm;
  const padY = () => fieldPadding(theme, type().lineHeight);
  const padX = () => theme.spacing.xs;
  const button = () => type().lineHeight;
  const width = () => props.width ?? 360;
  const steppers = () => props.steppers !== false;
  const fieldWidth = () => Math.max(0, width() - 2 * padX() - (steppers() ? 2 * (button() + theme.spacing.xs) : 0));
  const [focused, setFocused] = createSignal(0);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const [editing, setEditing] = createSignal(false);
  // The pointer over the field turns the frame's border muted, at the same width (no ring).
  const [hovered, setHovered] = createSignal(false);
  const onFocus = (on: boolean) => setFocused((n) => n + (on ? 1 : -1));
  const invalid = () => !!props.error;
  const message = () => (typeof props.error === "string" ? props.error : props.description);

  const text = (content: string, color: Color, token = small) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={token().fontSize} lineHeight={token().lineHeight} color={color}>
      {content}
    </Text>
  );
  const adorn = (value: Element | string | undefined) => (typeof value === "string" ? text(value, c.mutedForeground, type) : value);

  const stepper = (dir: 1 | -1) => {
    const hold = holdToRepeat(() => number.step(dir));
    return (
      <Focusable
        width={button()}
        height={button()}
        label={(props.stepperLabels ?? ["Decrease", "Increase"])[dir > 0 ? 1 : 0]}
        disabled={props.disabled || props.readOnly || !number.canStep(dir)}
        onPress={() => number.step(dir)}
        onPointerDown={hold.onPointerDown}
        onPointerUp={hold.onPointerUp}
        onFocusChange={onFocus}
        style={{
          direction: "row",
          justify: "center",
          align: "center",
          radius: theme.radius.sm,
          color: TRANSPARENT,
          alpha: 1,
          border: noRing(theme),
          $focus: {
            color: c.muted,
            border: focusRing(theme),
          },
          $disabled: { alpha: 0.4 },
        }}
      >
        <StepIcon plus={dir > 0} size={Math.round(type().fontSize * 0.6)} color={c.foreground} />
      </Focusable>
    );
  };

  const rest = omit(
    props,
    "label",
    "description",
    "error",
    "size",
    "prefix",
    "suffix",
    "value",
    "defaultValue",
    "onValueChange",
    "min",
    "max",
    "step",
    "largeStep",
    "decimals",
    "decimal",
    "separator",
    "arrowKeys",
    "announceSteps",
    "steppers",
    "stepperLabels",
    "width",
    "x",
    "y",
    "extensions",
    "scrub",
    "onFocusChange",
  );

  const scrub = untrack(() => props.scrub);
  const scrubContext = scrub
    ? {
        value: number.value,
        setValue: number.setValue,
        range: () => ({ min: props.min, max: props.max, step: props.step }),
        disabled: () => !!props.disabled,
        readOnly: () => !!props.readOnly,
        label: () => props.label,
      }
    : undefined;
  const scrubExtensions = scrub && scrubContext ? [scrub.extension(scrubContext)] : [];
  const labelNode = () => {
    if (!props.label) return null;
    // A label longer than the field is cut to its width, never drawn over what is beside it.
    const node = (
      <Text fontFamily={theme.typography.fontFamily} fontSize={small().fontSize} lineHeight={small().lineHeight} color={c.foreground} width={width()} maxLines={1}>
        {props.label}
      </Text>
    );
    return scrub && scrubContext ? scrub.handle(scrubContext, node) : node;
  };

  const hasScrubLabel = () => !!(scrub && scrubContext && props.label);
  const content = (
    <>
      {labelNode()}
      <List
        width={width()}
        height={type().lineHeight + 2 * padY()}
        gap={theme.spacing.xs}
        align="center"
        padding={[padY(), padX()]}
        radius={theme.radius.md}
        scroll="none"
        selected={steppers() ? 1 : 0}
        color={editing() ? c.background : c.surface}
        border={{
          width: shown() && focused() > 0 ? fieldFocusWidth(theme) : borderWidth(theme),
          color: invalid() ? c.destructive : shown() && focused() > 0 ? c.ring : hovered() ? c.mutedForeground : c.border,
        }}
      >
        {steppers() ? stepper(-1) : null}
        <BaseInput
          {...rest}
          {...number.input}
          extensions={[...number.input.extensions, ...scrubExtensions, ...(props.extensions ?? [])]}
          onEditingChange={(on) => {
            setEditing(on);
            number.input.onEditingChange(on);
            props.onEditingChange?.(on);
          }}
          onFocusChange={(on) => {
            onFocus(on);
            props.onFocusChange?.(on);
          }}
          onHover={(event) => {
            setHovered(!!event);
            props.onHover?.(event);
          }}
          label={props.label}
          description={message()}
          invalid={invalid()}
          width={fieldWidth()}
          gap={theme.spacing.xs}
          padding={[0, theme.spacing.xs]}
          fontFamily={theme.typography.fontFamily}
          fontSize={type().fontSize}
          lineHeight={type().lineHeight}
          textColor={c.foreground}
          placeholderColor={c.mutedForeground}
          caretColor={theme.caret?.color ?? c.ring}
          selectionColor={withAlpha(c.ring, 0.4)}
          caretWidth={theme.caret?.width ?? 3}
          caretBlink={props.caretBlink ?? theme.caret?.blink}
          textAlign={props.textAlign ?? "center"}
          prefix={adorn(props.prefix)}
          suffix={adorn(props.suffix)}
        />
        {steppers() ? stepper(1) : null}
      </List>
      {message() ? text(message()!, invalid() ? c.destructive : c.mutedForeground) : null}
    </>
  );

  // When a scrub handle wraps the label above the input row, use a vertical List selected on the
  // input row (index 1) so keyboard/remote navigation lands on the field and can still move between
  // the label handle and the field.
  return hasScrubLabel() ? (
    <List orientation="vertical" scroll="none" selected={1} gap={theme.spacing.xs} x={props.x} y={props.y} width={width()} alpha={props.disabled ? 0.4 : 1}>
      {content}
    </List>
  ) : (
    <Box direction="column" gap={theme.spacing.xs} x={props.x} y={props.y} width={width()} alpha={props.disabled ? 0.4 : 1}>
      {content}
    </Box>
  );
}
