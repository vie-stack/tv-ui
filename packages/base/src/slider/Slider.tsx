import { For, createSignal, omit, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import {
  nearestThumb,
  normalizeSlider,
  rangeKeySteps,
  repeatSteps,
  sliderLabel,
  sliderThumbs,
  stepThumb,
  moveThumb,
  thumbAtRatio,
  valueToRatio,
  type Color,
  type RangeScale,
  type SliderValue,
} from "@tv-ui/core";
import { Box, Focusable, Text, useAnnounce, useMeasureText, type FocusableProps, type HostKeyEvent, type HostPointerEvent, type HostPointerUpEvent, type OmitProps, useFocusVisible } from "../host";
import { useRound } from "../theme";

export type { SliderValue, RangeScale } from "@tv-ui/core";

export interface SliderStateProps {
  /** Controlled value: a number, or `[from, to]` for a range with two thumbs. */
  value?: SliderValue;
  /** Initial value when uncontrolled. Default `min`. */
  defaultValue?: SliderValue;
  /** Called with every new value: each key step, and continuously while a pointer drags. */
  onValueChange?: (value: SliderValue) => void;
  /**
   * Called when a change is done: a pointer released, a key pressed, or a held key let go (a quarter
   * of a second after its last repeat). The place to seek a video or save a setting.
   */
  onValueCommit?: (value: SliderValue) => void;
  /** Default 0. */
  min?: number;
  /** Default 100. */
  max?: number;
  /** Distance between values, from `min`; `0` allows any value. Default 1. */
  step?: number;
  /** Steps per Page Up / Page Down, and the most a held key moves at once. Default 10. */
  largeStep?: number;
  /** A range's thumbs stay at least this far apart. Default 0. */
  minGap?: number;
  /** `log` gives small values more room (needs `min > 0`). Default `linear`. */
  scale?: RangeScale;
  /** `vertical`: Up and Down adjust it, the maximum at the top. Read once. Default `horizontal`. */
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
}

/** A slider's state and the handlers that drive it, for a slider of your own look. */
export interface SliderState {
  value: Accessor<SliderValue>;
  /** Each thumb's value, in order. */
  thumbs: Accessor<number[]>;
  /** Each thumb's place along the track, 0 to 1. */
  ratios: Accessor<number[]>;
  /** The thumb the remote moves (a range's OK switches it), and the one a pointer drags. */
  active: Accessor<number>;
  setActive(thumb: number): void;
  dragging: Accessor<boolean>;
  /** Sets the value as a key or a pointer would: `onValueChange`, then `onValueCommit`. */
  setValue(value: SliderValue): void;
  /** The arrows along the orientation, Page Up / Down, Home and End. True when it took the key. */
  onKeyDown(event: HostKeyEvent): boolean;
  /** A press at `ratio` (0 to 1) along the track: the nearer thumb jumps there and follows the drag. */
  press(ratio: number): void;
  drag(ratio: number): void;
  release(canceled?: boolean): void;
  /** A range's OK: the other thumb becomes active. */
  switchThumb(): void;
}

const DEFAULTS = { min: 0, max: 100, step: 1 };

/** Slider state, controlled when `props.value` is set. `announce` is called with the value after a key step. */
export function createSlider(props: SliderStateProps, announce?: (value: SliderValue) => void): SliderState {
  const range = () => ({
    min: props.min ?? DEFAULTS.min,
    max: props.max ?? DEFAULTS.max,
    step: props.step ?? DEFAULTS.step,
    minGap: props.minGap,
    scale: props.scale,
  });
  const [own, setOwn] = createSignal<SliderValue>(untrack(() => normalizeSlider(props.defaultValue ?? props.value ?? range().min, range())));
  const value = () => (props.value !== undefined ? normalizeSlider(props.value, range()) : own());
  const [active, setActive] = createSignal(untrack(() => (sliderThumbs(value()).length === 2 ? 1 : 0)));
  const [dragging, setDragging] = createSignal(false);
  let pressValue: SliderValue | undefined;
  // The last value set: a signal write shows only after the update settles, and a commit in the same
  // event must see it.
  let latest: SliderValue | undefined;
  let repeats = 0;
  let commitTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(commitTimer));

  const change = (next: SliderValue) => {
    const now = untrack(value);
    if (sliderThumbs(next).every((v, i) => v === sliderThumbs(now)[i])) return false;
    latest = next;
    if (props.value === undefined) setOwn(() => next);
    props.onValueChange?.(next);
    return true;
  };
  const commit = () => {
    clearTimeout(commitTimer);
    commitTimer = undefined;
    props.onValueCommit?.(latest ?? untrack(value));
  };

  return {
    value,
    thumbs: () => sliderThumbs(value()),
    ratios: () => sliderThumbs(value()).map((v) => valueToRatio(v, range(), props.scale)),
    active,
    setActive: (thumb) => setActive(thumb),
    dragging,
    setValue(next) {
      if (change(normalizeSlider(next, range()))) commit();
    },
    onKeyDown(e) {
      if (props.disabled) return false;
      const large = props.largeStep ?? 10;
      const action = rangeKeySteps(e.key, props.orientation ?? "horizontal", large);
      if (!action) return false;
      repeats = e.repeat ? repeats + 1 : 0;
      const thumb = untrack(active);
      const r = range();
      const next =
        "to" in action
          ? moveThumb(untrack(value), thumb, action.to === "min" ? Math.min(r.min, r.max) : Math.max(r.min, r.max), r)
          : stepThumb(untrack(value), thumb, action.steps * (Math.abs(action.steps) === 1 ? repeatSteps(repeats, large) : 1), r);
      if (change(next)) {
        announce?.(next);
        // A held key commits once it is let go: a quarter of a second after its last repeat.
        if (e.repeat) {
          clearTimeout(commitTimer);
          commitTimer = setTimeout(commit, 250);
        } else commit();
      }
      // Taken even at an end, so a held key does not carry focus off the slider.
      return true;
    },
    press(ratio) {
      if (props.disabled) return;
      pressValue = untrack(value);
      const thumb = nearestThumb(pressValue, ratio, range());
      setActive(thumb);
      setDragging(true);
      change(thumbAtRatio(pressValue, thumb, ratio, range()));
    },
    drag(ratio) {
      if (!untrack(dragging)) return;
      change(thumbAtRatio(untrack(value), untrack(active), ratio, range()));
    },
    release(canceled) {
      if (!untrack(dragging)) return;
      setDragging(false);
      if (canceled && pressValue !== undefined) change(pressValue);
      else commit();
      pressValue = undefined;
    },
    switchThumb() {
      if (sliderThumbs(untrack(value)).length === 2) setActive((t) => 1 - t);
    },
  };
}

/** A mark on the track: a tick at `value`, with an optional label under it. */
export interface SliderMark {
  value: number;
  label?: string;
}

/** What a custom thumb gets. */
export interface SliderThumbProps {
  /** 0, or 1 for a range's second thumb. */
  index: number;
  value: number;
  /** The slider has focus and this is the thumb the remote moves. */
  active: boolean;
  dragging: boolean;
  size: number;
}

export interface SliderLookProps {
  /** Length of the track along the orientation, thumbs included. Default 600. */
  length?: number;
  /** Default 8. */
  trackThickness?: number;
  /** Default 32. */
  thumbSize?: number;
  /** Default `"#404040ff"`. */
  trackColor?: Color;
  /** The filled part: from `min` to the value, or between a range's thumbs. Default `"#3b82f6ff"`. */
  rangeColor?: Color;
  /** Default `"#fafafaff"`. */
  thumbColor?: Color;
  /** The active thumb while the slider has focus. Default `thumbColor`. */
  thumbFocusColor?: Color;
  /** Ticks (with labels) on the track: `[{ value: 1, label: "1x" }]`. */
  marks?: readonly SliderMark[];
  markColor?: Color;
  fontFamily?: string;
  /** Mark labels. Default 24. */
  fontSize?: number;
  labelColor?: Color;
  /** How a value is spoken (and shown, by the styled kit): `(v) => \`${v}%\``. */
  formatValue?: (value: number) => string;
  /** Draws a thumb your own way. */
  thumb?: (props: SliderThumbProps) => Element;
  /** Receives the slider's state. */
  sliderRef?: (slider: SliderState) => void;
}

export interface SliderProps extends SliderStateProps, SliderLookProps, OmitProps<FocusableProps, "children" | "onPress" | "onKeyDown" | "onPointerDown" | "onPointerMove" | "onPointerUp" | keyof SliderStateProps | keyof SliderLookProps> {
  /** Spoken with the value: "Volume, slider, 40". */
  label?: string;
}

/**
 * An unstyled slider: a track with one thumb, or two for a range. One focus stop: the arrows along
 * its orientation step the value (held, they speed up), Page Up / Page Down take large steps, Home
 * and End go to the ends; the arrows across it move focus on. On a range, OK switches the thumb the
 * remote moves. A pointer press or a tap jumps the nearer thumb there and drags it.
 */
export function Slider(props: SliderProps) {
  const round = useRound();
  const say = useAnnounce();
  const measureText = useMeasureText();
  const format = (v: number) => (props.formatValue ?? String)(v);
  const slider = createSlider(props, (v) => {
    const thumbs = sliderThumbs(v);
    say(format(thumbs[thumbs.length === 2 ? untrack(() => slider.active()) : 0]!), { interrupt: true });
  });
  untrack(() => props.sliderRef?.(slider));
  const [focused, setFocused] = createSignal(false);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const vertical = untrack(() => props.orientation === "vertical");
  const thumb = () => props.thumbSize ?? 32;
  const thickness = () => props.trackThickness ?? 8;
  const length = () => props.length ?? 600;
  const inset = () => thumb() / 2;
  const usable = () => Math.max(1, length() - 2 * inset());
  const labels = () => (props.marks ?? []).some((m) => m.label !== undefined);
  const fontSize = () => props.fontSize ?? 24;
  const cross = () => Math.max(thumb(), thickness()) + (labels() ? fontSize() * 1.6 : 0);
  /** A pointer's place along the track, 0 to 1. */
  const ratioOf = (e: HostPointerEvent) => (vertical ? 1 - (e.y - inset()) / usable() : (e.x - inset()) / usable());
  /** A ratio's place along the box, in pixels. */
  const along = (ratio: number) => (vertical ? inset() + (1 - ratio) * usable() : inset() + ratio * usable());
  const center = () => Math.max(thumb(), thickness()) / 2;
  const rangeFrom = () => (slider.ratios().length === 2 ? slider.ratios()[0]! : 0);
  const rangeTo = () => slider.ratios()[slider.ratios().length - 1]!;
  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "onValueCommit",
    "min",
    "max",
    "step",
    "largeStep",
    "minGap",
    "scale",
    "orientation",
    "length",
    "trackThickness",
    "thumbSize",
    "trackColor",
    "rangeColor",
    "thumbColor",
    "thumbFocusColor",
    "marks",
    "markColor",
    "fontFamily",
    "fontSize",
    "labelColor",
    "formatValue",
    "thumb",
    "sliderRef",
    "label",
    "onFocusChange",
  );
  /** A rectangle along the track, from ratio `a` to `b`, `size` thick, centered on the track. */
  const span = (a: number, b: number, size: number) => {
    const lo = Math.min(along(a), along(b));
    const hi = Math.max(along(a), along(b));
    return vertical
      ? { x: center() - size / 2, y: lo, width: size, height: hi - lo }
      : { x: lo, y: center() - size / 2, width: hi - lo, height: size };
  };
  const bar = (rect: () => { x: number; y: number; width: number; height: number }, color: () => Color) => (
    <Box x={rect().x} y={rect().y} width={rect().width} height={rect().height} radius={round(thickness() / 2)} color={color()} />
  );
  return (
    <Focusable
      {...rest}
      width={vertical ? cross() : length()}
      height={vertical ? length() : cross()}
      label={sliderLabel(props.label, {
        value: slider.value(),
        format,
        active: slider.thumbs().length === 2 ? slider.active() : undefined,
        disabled: props.disabled,
      })}
      onFocusChange={(on) => {
        setFocused(on);
        props.onFocusChange?.(on);
      }}
      onPress={() => slider.switchThumb()}
      onKeyDown={(e) => slider.onKeyDown(e)}
      onPointerDown={(e) => {
        if (props.disabled) return false;
        slider.press(ratioOf(e));
        return true;
      }}
      onPointerMove={(e) => {
        slider.drag(ratioOf(e));
        return true;
      }}
      onPointerUp={(e: HostPointerUpEvent) => slider.release(e.canceled)}
    >
      {bar(() => span(0, 1, thickness()), () => props.trackColor ?? "#404040ff")}
      {bar(() => span(rangeFrom(), rangeTo(), thickness()), () => props.rangeColor ?? "#3b82f6ff")}
      <For each={props.marks ?? []}>
        {(mark) => {
          const r = () => valueToRatio(mark.value, { min: props.min ?? 0, max: props.max ?? 100 }, props.scale);
          const tick = () => Math.max(2, Math.round(thickness() / 2));
          return [
              <Box
                x={vertical ? center() - thickness() : along(r()) - tick() / 2}
                y={vertical ? along(r()) - tick() / 2 : center() - thickness()}
                width={vertical ? thickness() * 2 : tick()}
                height={vertical ? tick() : thickness() * 2}
                color={props.markColor ?? "#a3a3a3ff"}
              />,
              mark.label !== undefined ? (
                <Text
                  x={vertical ? Math.max(thumb(), thickness()) + 8 : along(r()) - measureText(mark.label, { fontFamily: props.fontFamily, fontSize: fontSize() }) / 2}
                  y={vertical ? along(r()) - fontSize() * 0.65 : Math.max(thumb(), thickness()) + 4}
                  fontFamily={props.fontFamily}
                  fontSize={fontSize()}
                  color={props.labelColor ?? props.markColor ?? "#a3a3a3ff"}
                >
                  {mark.label}
                </Text>
              ) : null,
            ];
        }}
      </For>
      <For each={slider.thumbs()} keyed={false}>
        {(v, i) => {
          const isActive = () => shown() && focused() && (slider.thumbs().length === 1 || slider.active() === i);
          return (
            <Box
              x={vertical ? center() - thumb() / 2 : along(slider.ratios()[i] ?? 0) - thumb() / 2}
              y={vertical ? along(slider.ratios()[i] ?? 0) - thumb() / 2 : center() - thumb() / 2}
              width={thumb()}
              height={thumb()}
            >
              {props.thumb ? (
                props.thumb({
                  index: i,
                  get value() {
                    return v();
                  },
                  get active() {
                    return isActive();
                  },
                  get dragging() {
                    return slider.dragging() && slider.active() === i;
                  },
                  get size() {
                    return thumb();
                  },
                })
              ) : (
                <Box
                  width={thumb()}
                  height={thumb()}
                  radius={round(thumb() / 2)}
                  color={isActive() ? (props.thumbFocusColor ?? props.thumbColor ?? "#fafafaff") : (props.thumbColor ?? "#fafafaff")}
                />
              )}
            </Box>
          );
        }}
      </For>
    </Focusable>
  );
}
