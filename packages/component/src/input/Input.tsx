import { createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import { roundRadius, textLength, withAlpha, focusRing, noRing, borderWidth, fieldFocusWidth, fieldPadding } from "@tv-ui/core";
import {
  Box,
  Button,
  Input as BaseInput,
  List,
  Text,
  useFocus,
  useMeasureText,
  type Color,
  type HostNode,
  type InputProps as BaseInputProps,
  type OmitProps,
  type TextField,
  useFocusVisible,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type InputSize = "sm" | "md" | "lg";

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
  | "maskChar"
  | "style"
  | "padding"
  | "height"
  | "prefix"
  | "suffix"
  | "description"
  | "invalid";

export interface InputProps extends OmitProps<BaseInputProps, LookProps> {
  /** Text above the field, also announced. */
  label?: string;
  /** Help text below the field, also announced. */
  description?: string;
  /** Marks the value invalid: a red frame, and the message (when it is a string) below in place of `description`. */
  error?: string | boolean;
  /** Field height and type size from the theme's scale. Default `"md"`. */
  size?: InputSize;
  /** Before the text: an icon or any element, or a string drawn muted (a unit, a scheme). */
  prefix?: Element | string;
  /** After the text, like `prefix`. */
  suffix?: Element | string;
  /** A clear button while there is a value (the remote reaches it with Right). */
  clearable?: boolean;
  /** With `masked`: a Show / Hide button that reveals the value. */
  revealable?: boolean;
  /** An animated indicator after the text, announced as "loading". */
  loading?: boolean;
  /** A character counter below the field: `12/40` with `maxLength`, else the count. */
  showCount?: boolean;
  /** `false` drops the frame (fill, border, padding) for a look of your own around the field. Default `true`. */
  appearance?: boolean;
}

const TRANSPARENT: Color = "#00000000";

/** Three dots that pulse in turn, for `loading`. */
function Dots(props: { color: Color; size: number }) {
  const theme = useTheme();
  const [step, setStep] = createSignal(0);
  const timer = setInterval(() => setStep((s) => (s + 1) % 3), 300);
  onCleanup(() => clearInterval(timer));
  const dot = (i: number) => <Box width={props.size} height={props.size} radius={roundRadius(theme, props.size / 2)} color={props.color} alpha={step() === i ? 1 : 0.3} />;
  return (
    <Box direction="row" align="center" gap={props.size / 2} height={props.size}>
      {dot(0)}
      {dot(1)}
      {dot(2)}
    </Box>
  );
}

/**
 * A styled text field: a framed line of text with a label above and help, error or a counter below,
 * sized from the theme. The frame shows the focus ring while the field (or one of its buttons) has
 * focus, and a red border on error. A clear button, a password Show / Hide button and a loading
 * indicator come built in.
 */
export function Input(props: InputProps) {
  const theme = useTheme();
  const focus = useFocus();
  const measureText = useMeasureText();
  const c = theme.colors;
  const size = () => props.size ?? "md";
  const type = () => theme.typography[size()];
  const label = () => theme.typography.sm;
  const padY = () => (props.appearance === false ? 0 : fieldPadding(theme, type().lineHeight));
  const padX = () => (props.appearance === false ? 0 : theme.fieldInset !== undefined ? theme.fieldInset : size() === "lg" ? theme.spacing.md : theme.spacing.sm);
  const button = () => type().lineHeight;

  // The value lives here too, so the clear button and the counter follow it.
  const [own, setOwn] = createSignal(untrack(() => props.value ?? props.defaultValue ?? ""));
  const value = () => props.value ?? own();
  const [revealed, setRevealed] = createSignal(false);
  const [fieldFocused, setFieldFocused] = createSignal(false);
  const [buttonFocused, setButtonFocused] = createSignal(false);
  const [editing, setEditing] = createSignal(false);
  let field: TextField | undefined;
  let fieldNode: HostNode | undefined;

  const invalid = () => !!props.error;
  const message = () => (typeof props.error === "string" ? props.error : props.description);
  const canEdit = () => !props.disabled && !props.readOnly;
  const showClear = () => !!props.clearable && canEdit() && value() !== "";
  const showReveal = () => !!props.masked && !!props.revealable && !props.disabled;
  const width = () => props.width ?? 640;
  const focusWithin = () => fieldFocused() || buttonFocused();
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  // The field's width: what the frame has left after its padding and buttons (set outright: some
  // layouts grow a box only beside others, and the field is often alone).
  const revealWidth = () =>
    measureText(revealed() ? "Hide" : "Show", { fontFamily: theme.typography.fontFamily, fontSize: label().fontSize }) + 2 * theme.spacing.xs;
  const fieldWidth = () =>
    width() - 2 * padX() - (showClear() ? button() + theme.spacing.xs : 0) - (showReveal() ? Math.ceil(revealWidth()) + theme.spacing.xs : 0);

  // The pointer over the field turns the frame's border muted, at the same width (no ring).
  const [hovered, setHovered] = createSignal(false);
  const borderColor = () => (invalid() ? c.destructive : shown() && focusWithin() ? c.ring : hovered() ? c.mutedForeground : c.border);
  const frameWidth = () => (props.appearance === false ? 0 : shown() && focusWithin() ? fieldFocusWidth(theme) : borderWidth(theme));

  // A text on one line; `cut` cuts it at the field's width (a label longer than the field is never
  // drawn over what is beside it).
  const text = (content: () => string, color: () => Color, token = type, cut?: () => number) => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={token().fontSize} lineHeight={token().lineHeight} color={color()} width={cut?.()} maxLines={1}>
      {content()}
    </Text>
  );
  const adorn = (value: Element | string | undefined) =>
    typeof value === "string"
      ? text(
          () => value,
          () => c.mutedForeground,
        )
      : value;

  const iconButton = (content: () => string, announce: () => string, onPress: () => void, wide = false, token = label) => (
    <Button
      label={announce()}
      onPress={onPress}
      onFocusChange={setButtonFocused}
      style={{
        direction: "row",
        justify: "center",
        align: "center",
        height: button(),
        width: wide ? Math.ceil(revealWidth()) : button(),
        padding: wide ? [0, theme.spacing.xs] : 0,
        radius: theme.radius.sm,
        color: TRANSPARENT,
        border: noRing(theme),
        $focus: { color: c.muted, border: focusRing(theme) },
      }}
    >
      {text(content, () => c.mutedForeground, token)}
    </Button>
  );

  const rest = omit(
    props,
    "label",
    "description",
    "error",
    "size",
    "prefix",
    "suffix",
    "clearable",
    "revealable",
    "loading",
    "showCount",
    "appearance",
    "value",
    "defaultValue",
    "onValueChange",
    "onFocusChange",
    "onEditingChange",
    "fieldRef",
    "masked",
    "width",
    "x",
    "y",
    "ref",
  );

  const count = () => (props.maxLength !== undefined ? `${textLength(value())}/${props.maxLength}` : String(textLength(value())));
  const footer = () => !!message() || !!props.showCount;

  // Made before the frame, so the frame's height can follow the field's lines.
  const fieldElement = (
    <BaseInput
      {...rest}
      ref={(node: HostNode) => {
        fieldNode = node;
        if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(node);
      }}
      width={fieldWidth()}
      gap={theme.spacing.xs}
      value={value()}
      masked={!!props.masked && !revealed()}
      label={props.label}
      description={[message(), props.loading ? "loading" : undefined].filter(Boolean).join(", ") || undefined}
      invalid={invalid()}
      fontFamily={theme.typography.fontFamily}
      fontSize={type().fontSize}
      lineHeight={type().lineHeight}
      textColor={c.foreground}
      placeholderColor={c.mutedForeground}
      caretColor={theme.caret?.color ?? c.ring}
      selectionColor={withAlpha(c.ring, 0.4)}
      caretWidth={theme.caret?.width ?? 3}
      // The theme's policy for every Input, unless this one says otherwise.
      caretBlink={props.caretBlink ?? theme.caret?.blink}
      fieldRef={(f) => {
        field = f;
        props.fieldRef?.(f);
      }}
      onValueChange={(next, unformatted) => {
        if (props.value === undefined) setOwn(next);
        props.onValueChange?.(next, unformatted);
      }}
      onFocusChange={(focused) => {
        setFieldFocused(focused);
        props.onFocusChange?.(focused);
      }}
      onHover={(event) => {
        setHovered(!!event);
        props.onHover?.(event);
      }}
      onEditingChange={(on) => {
        setEditing(on);
        props.onEditingChange?.(on);
      }}
      prefix={adorn(props.prefix)}
      suffix={
        props.loading || props.suffix !== undefined ? (
          <Box direction="row" align="center" gap={theme.spacing.xs} height={type().lineHeight}>
            {props.loading ? <Dots color={c.mutedForeground} size={Math.round(type().fontSize / 4)} /> : null}
            {adorn(props.suffix)}
          </Box>
        ) : undefined
      }
    />
  );

  return (
    <Box direction="column" gap={theme.spacing.xs} x={props.x} y={props.y} width={width()} alpha={props.disabled ? 0.4 : 1}>
      {props.label
        ? text(
            () => props.label!,
            () => c.foreground,
            label,
            width,
          )
        : null}
      <List
        width={width()}
        // Set outright: a line of boxes keeps the height it first had while its content grows.
        height={(field?.rows() ?? 1) * type().lineHeight + 2 * padY()}
        gap={theme.spacing.xs}
        align="center"
        padding={[padY(), padX()]}
        radius={theme.radius.md}
        // Editing darkens the fill, so it reads apart from having focus.
        color={props.appearance === false ? TRANSPARENT : editing() ? c.background : c.surface}
        border={{ width: frameWidth(), color: borderColor() }}
      >
        {fieldElement}
        {showClear()
          ? iconButton(
              () => "×",
              () => "Clear",
              () => {
                // The button goes away with the value: give focus back to the field first.
                if (fieldNode) focus(fieldNode);
                field?.setValue("");
              },
              false,
              type,
            )
          : null}
        {showReveal()
          ? iconButton(
              () => (revealed() ? "Hide" : "Show"),
              () => (revealed() ? "Hide password" : "Show password"),
              () => setRevealed((on) => !on),
              true,
            )
          : null}
      </List>
      {footer() ? (
        <Box direction="row" justify="space-between" width={width()}>
          {text(
            () => message() ?? "",
            () => (invalid() ? c.destructive : c.mutedForeground),
            label,
          )}
          {props.showCount
            ? text(
                () => count(),
                () => (props.maxLength !== undefined && textLength(value()) >= props.maxLength ? c.destructive : c.mutedForeground),
                label,
              )
            : null}
        </Box>
      ) : null}
    </Box>
  );
}
