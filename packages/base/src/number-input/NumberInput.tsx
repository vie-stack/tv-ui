import { createRenderEffect, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import {
  clampNumber,
  decimals as decimalsOf,
  formatNumberText,
  isNumberDraft,
  normalizeDigits,
  parseNumberText,
  roundTo,
  stepNumber,
  type Color,
  type NumberFieldRange,
  type NumberTextOptions,
} from "@tv-ui/core";
import { minus, plus } from "@tv-ui/core/icons";
import { Box, Focusable, HostList, useAnnounce, useHasImages, type BoxStyleSheet, type HostKeyEvent, type OmitProps } from "../host";
import { Icon } from "../icon";
import { Input, type InputProps } from "../input/Input";
import type { TextField, TextFieldExtension } from "../input/createTextField";
import { useRound } from "../theme";

export type { NumberFieldRange, NumberTextOptions } from "@tv-ui/core";

/** A number field's value, range and text, without any element. */
export interface NumberFieldProps extends NumberFieldRange {
  /** Controlled value. `null` is an empty field. */
  value?: number | null;
  /** Initial value when uncontrolled. */
  defaultValue?: number | null;
  /** Called with the number typed (on each edit that changes it), stepped, or kept in range when editing ends. */
  onValueChange?: (value: number | null) => void;
  /** Steps per Page Up / Page Down. Default 10. */
  largeStep?: number;
  /** Digits after the decimal mark. Default: as many as `step` has (0 for whole numbers). */
  decimals?: number;
  /** The decimal mark. Default `"."`. */
  decimal?: string;
  /** Groups the whole part by thousands while not editing, e.g. `","`. Default: none. */
  separator?: string;
  /** Up and Down step the value while editing; with `"always"`, also while not editing (they then do not move focus). Default `"editing"`. */
  arrowKeys?: "editing" | "always";
  /** Announces the value after a step. Default `true`. */
  announceSteps?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
}

/**
 * A number field's state: its text (as typed while editing, printed with grouping otherwise), its
 * value, stepping, and the Input extension that takes the keys. Call it inside a component.
 */
export function createNumberField(props: NumberFieldProps) {
  const announce = useAnnounce();
  const places = () => props.decimals ?? decimalsOf(props.step ?? 1);
  const text = (grouped: boolean, valueDecimals?: number): NumberTextOptions => ({
    decimal: props.decimal,
    separator: grouped ? props.separator : "",
    decimals: valueDecimals ?? places(),
    negative: props.min === undefined || props.min < 0,
  });
  const print = (v: number | null, grouped = true) => {
    const shownPlaces = props.decimals !== undefined ? props.decimals : v !== null ? Math.max(places(), decimalsOf(v)) : places();
    return formatNumberText(v, text(grouped, shownPlaces));
  };

  const [own, setOwn] = createSignal<number | null>(untrack(() => props.defaultValue ?? null));
  const value = () => (props.value !== undefined ? props.value : own());
  const [draft, writeDraft] = createSignal(untrack(() => print(value())));
  // The text as last written: a write shows after the next flush, and a key may come first.
  let latest = untrack(draft);
  const setDraft = (t: string) => {
    latest = t;
    writeDraft(t);
  };
  let editing = false;
  let pasting = false;
  let field: TextField | undefined;

  const set = (next: number | null) => {
    if (untrack(value) === next) return;
    if (untrack(() => props.value) === undefined) setOwn(next);
    props.onValueChange?.(next);
  };

  // A value from outside shows at once, unless it is what the text being typed already says.
  createRenderEffect(value, (v) => {
    const typed = parseNumberText(latest, text(!editing));
    if (typed !== v) setDraft(print(v, !editing));
  });

  /** Steps by `steps`; while editing, the field shows the new text with the caret at its end. */
  const step = (steps: number) => {
    if (props.disabled || props.readOnly) return;
    const from = editing ? parseNumberText(latest, text(false)) : untrack(value);
    const next = stepNumber(from, steps, props);
    if (editing && field) field.setValue(print(next, false));
    else setDraft(print(next));
    set(next);
    if (props.announceSteps !== false) announce(print(next), { interrupt: true });
  };

  /** Editing ends: the value is kept in range and rounded, and the text printed with grouping. */
  const commit = () => {
    const typed = parseNumberText(latest, text(false));
    // Rounded to the decimals the field shows, then kept in range.
    const next = typed === null ? null : clampNumber(parseNumberText(print(typed, false), text(false)) ?? typed, props);
    setDraft(print(next));
    set(next);
  };

  const onText = (next: string) => {
    setDraft(next);
    const n = parseNumberText(next, text(false));
    if (n !== null || next === "") set(n);
  };

  const onEditingChange = (on: boolean) => {
    editing = on;
    if (on) setDraft(print(untrack(value), false));
    else commit();
  };

  /** The keys: Up, Down, Page Up and Page Down step; other scripts' digits type as 0-9. */
  const extension: TextFieldExtension = (f) => {
    field = f;
    const own = f.onKeyDown;
    f.onKeyDown = (e: HostKeyEvent) => {
      const large = props.largeStep ?? 10;
      if (e.key === "PageUp" || e.key === "PageDown") return (step(e.key === "PageUp" ? large : -large), true);
      if ((e.key === "ArrowUp" || e.key === "ArrowDown") && (f.editing() || props.arrowKeys === "always")) {
        step(e.key === "ArrowUp" ? 1 : -1);
        return true;
      }
      const key = e.key.length <= 2 ? normalizeDigits(e.key) : e.key;
      return own(key === e.key ? e : { ...e, key });
    };
  };

  return {
    /** The text the field shows. */
    draft,
    value,
    step,
    commit,
    /** Sets the numeric value directly (used by opt-in scrubbers), keeping the draft text in sync. */
    setValue(next: number | null) {
      if (props.disabled || props.readOnly) return;
      const clamped = next === null ? null : clampNumber(props.decimals !== undefined ? roundTo(next, props.decimals) : next, props);
      if (editing && field) field.setValue(print(clamped, false));
      else setDraft(print(clamped));
      set(clamped);
    },
    /** Props for the `Input` the field is drawn with. */
    input: {
      get value() {
        return draft();
      },
      onValueChange: onText,
      onEditingChange,
      allow: (t: string) => isNumberDraft(t, text(false)),
      onPaste: (t: string) => {
        // The number we insert comes back through here: let it in.
        if (pasting) return false;
        // Pasted digits of other scripts, and grouping, read as a number.
        const n = parseNumberText(t, {
          ...text(false),
          separator: props.separator || ",",
        });
        if (n === null || !field) return true;
        pasting = true;
        try {
          field.insert(print(n, false));
        } finally {
          pasting = false;
        }
        return true;
      },
      get inputMode() {
        return places() > 0 ? ("decimal" as const) : ("numeric" as const);
      },
      extensions: [extension],
    },
    /** Whether a step that way would change the value. */
    canStep: (dir: 1 | -1) => {
      const v = value();
      if (v === null) return true;
      return dir > 0 ? v < (props.max ?? Infinity) : v > (props.min ?? -Infinity);
    },
  };
}

export type NumberField = ReturnType<typeof createNumberField>;

/** Live context handed by `NumberInput` to an opt-in {@link NumberScrubFeature}. */
export interface NumberScrubContext {
  value: () => number | null;
  setValue: (value: number | null) => void;
  range: () => NumberFieldRange;
  disabled: () => boolean;
  readOnly: () => boolean;
  label?: () => string | undefined;
}

/**
 * Opt-in pointer horizontal drag-to-scrub feature for `NumberInput`, built by `numberScrub()` from
 * `@tv-ui/base/number-input/scrub` (or `@tv-ui/component/number-input/scrub`).
 */
export interface NumberScrubFeature {
  /** Wraps a label or prefix element so horizontal dragging scrubs the number with an `ew-resize` cursor. */
  handle(context: NumberScrubContext, content: Element): Element;
  /** Input extension that scrubs on horizontal drag when the field is not editing, while clicks still edit. */
  extension(context: NumberScrubContext): TextFieldExtension;
}

/**
 * A − or + for a stepper button, `size` pixels across: the icon set's `minus` or `plus` when the
 * adapter draws images (in a box 24/14 as large, the icons' strokes spanning 14 of their 24 units),
 * else drawn from bars.
 */
export function StepIcon(props: { plus: boolean; size: number; color: Color }) {
  if (useHasImages()) return <Icon icon={props.plus ? plus : minus} size={Math.round((props.size * 24) / 14)} color={props.color} strokeWidth={2.5} />;
  const bar = () => Math.max(2, Math.round(props.size / 7));
  const mid = () => Math.round((props.size - bar()) / 2);
  return (
    <Box width={props.size} height={props.size}>
      <Box x={0} y={mid()} width={props.size} height={bar()} color={props.color} />
      {props.plus ? <Box x={mid()} y={0} width={bar()} height={props.size} color={props.color} /> : null}
    </Box>
  );
}

/** Repeats `run` while a press is held: once at once, then after 400 ms every 80 ms. */
export function holdToRepeat(run: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const tick = (delay: number) => {
    timer = setTimeout(() => {
      run();
      tick(80);
    }, delay);
  };
  onCleanup(stop);
  return {
    onPointerDown: () => {
      run();
      stop();
      tick(400);
      return true;
    },
    onPointerUp: stop,
  };
}

export interface NumberInputProps
  extends
    NumberFieldProps,
    OmitProps<
      InputProps,
      "value" | "defaultValue" | "onValueChange" | "format" | "allow" | "pattern" | "inputMode" | "onPaste" | "multiline" | "masked"
    > {
  /** The − and + buttons either side of the field. Default `true`. */
  steppers?: boolean;
  /** The buttons' look. Default: a dark square that turns blue with focus. */
  stepperStyle?: BoxStyleSheet;
  /** The buttons' size. Default: the field's height. */
  stepperSize?: number;
  /** The buttons' labels, announced. Default `"Decrease"`, `"Increase"`. */
  stepperLabels?: [decrease: string, increase: string];
  /** Opt-in horizontal drag-to-scrub feature (`numberScrub()` from `@tv-ui/base/number-input/scrub`). Read once. */
  scrub?: NumberScrubFeature;
  /** Called when typing in the field begins, and once it has ended and the value was kept in range (after its `onValueChange`). */
  onEditingChange?: (editing: boolean) => void;
  /** Where the number sits between the buttons. Default `"center"`. */
  textAlign?: "start" | "center";
}

/**
 * An unstyled number field: an Input that takes a number, with − and + buttons either side. The
 * remote moves between them with Left and Right; OK on a button steps, and OK on the field edits
 * it, where Up and Down step and the on-screen keyboard shows digits. Editing ends with the value
 * kept in range.
 */
export function NumberInput(props: NumberInputProps): Element {
  const round = useRound();
  const number = createNumberField(props);
  const fontSize = () => props.fontSize ?? 30;
  const height = () => props.height ?? Math.round((fontSize() * 4) / 3) + 16;
  const size = () => props.stepperSize ?? height();
  const steppers = () => props.steppers !== false;
  const gap = () => props.gap ?? 8;
  const width = () => props.width ?? 360;
  const fieldWidth = () => Math.max(0, width() - (steppers() ? 2 * (size() + gap()) : 0));
  const buttonStyle = (): BoxStyleSheet =>
    props.stepperStyle ?? {
      color: "#262626ff",
      radius: round(12),
      direction: "row",
      justify: "center",
      align: "center",
      $focus: { color: "#3b82f6ff" },
      $disabled: { alpha: 0.4 },
    };
  const rest = omit(
    props,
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
    "stepperStyle",
    "stepperSize",
    "stepperLabels",
    "width",
    "height",
    "x",
    "y",
    "gap",
    "extensions",
    "scrub",
  );
  const scrub = untrack(() => props.scrub);
  const scrubExtensions = scrub
    ? [
        scrub.extension({
          value: number.value,
          setValue: number.setValue,
          range: () => ({ min: props.min, max: props.max, step: props.step }),
          disabled: () => !!props.disabled,
          readOnly: () => !!props.readOnly,
          label: () => props.label,
        }),
      ]
    : [];
  const stepper = (dir: 1 | -1) => {
    const hold = holdToRepeat(() => number.step(dir));
    return (
      <Focusable
        width={size()}
        height={size()}
        style={buttonStyle()}
        label={(props.stepperLabels ?? ["Decrease", "Increase"])[dir > 0 ? 1 : 0]}
        disabled={props.disabled || props.readOnly || !number.canStep(dir)}
        onPress={() => number.step(dir)}
        onPointerDown={hold.onPointerDown}
        onPointerUp={hold.onPointerUp}
      >
        <StepIcon plus={dir > 0} size={Math.round(fontSize() * 0.6)} color={props.textColor ?? "#fafafaff"} />
      </Focusable>
    );
  };
  return (
    <HostList x={props.x} y={props.y} width={width()} height={height()} gap={gap()} align="center" scroll="none" selected={steppers() ? 1 : 0}>
      {steppers() ? stepper(-1) : null}
      <Input
        {...rest}
        {...number.input}
        onEditingChange={(on) => {
          number.input.onEditingChange(on);
          props.onEditingChange?.(on);
        }}
        textAlign={props.textAlign ?? "center"}
        extensions={[...number.input.extensions, ...scrubExtensions, ...(props.extensions ?? [])]}
        width={fieldWidth()}
        height={height()}
      />
      {steppers() ? stepper(1) : null}
    </HostList>
  );
}
