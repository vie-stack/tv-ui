import { For, Show, createEffect, createMemo, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import {
  colorPickerLabel,
  colorToHsv,
  formatHexColor,
  hsvToColor,
  hueStops,
  normalizeHsv,
  parseHexColor,
  withAlpha,
  type Color,
  type HsvColor,
} from "@tv-ui/core";
import {
  Box,
  Focusable,
  HostList,
  useAnnounce,
  useCursor,
  type BoxProps,
  type Border,
  type BoxStyleSheet,
  type HostKeyEvent,
  type HostPointerEvent,
  type HostPointerUpEvent,
  type OmitProps,
  type Padding,
} from "../host";
import { Input, type InputProps } from "../input/Input";
import { useRound } from "../theme";

export type { HslColor, HsvColor } from "@tv-ui/core";

/** Visual customization hooks for the unstyled {@link ColorPicker}. */
export interface ColorPickerLook {
  /** Style sheet for the 2D saturation-brightness area. */
  areaStyle?: BoxStyleSheet;
  /** Style sheet for the hue and alpha slider tracks. */
  barStyle?: BoxStyleSheet;
  /** Style sheet for each preset swatch button. */
  swatchStyle?: BoxStyleSheet;
  /** Border color of the indicator thumb. Default `"#ffffffff"`. */
  thumbColor?: Color;
  /** Inner shadow/outline color of the indicator thumb. Default `"#0a0a0aff"`. */
  thumbBorderColor?: Color;
  /** Alternating checkerboard colors behind the alpha slider and preview swatch. */
  checkerColors?: readonly [Color, Color];
  /**
   * The preview swatch beside the hex input: its corner `radius` (default 4, no more than the theme's
   * `radius.full`) and an outline drawn over its color, so a color the same as the panel's still shows
   * its edge. Default: no outline.
   */
  preview?: { radius?: number; border?: Border };
  /** Props forwarded to the hex `Input`. */
  input?: Partial<InputProps>;
}

export interface ColorPickerProps extends OmitProps<BoxProps, "children" | "direction" | "alpha"> {
  /** Controlled color as an 8-digit `#rrggbbaa` string. */
  value?: Color;
  /** Initial color when uncontrolled. Default `"#3b82f6ff"`. */
  defaultValue?: Color;
  /** Called whenever the color changes via area drag, sliders, hex input, or swatches. */
  onValueChange?: (color: Color) => void;
  /** Shows the alpha (opacity) slider and 8-digit hex. Default `true`. */
  alpha?: boolean;
  /** Shows the hex text input and preview swatch. Default `true`. */
  showInput?: boolean;
  /** Optional preset color swatches shown below the sliders. */
  swatches?: readonly Color[];
  /** Width of the picker content area in stage pixels. Default `320`. */
  width?: number;
  /** Height of the 2D saturation-brightness area. Default `180`. */
  areaHeight?: number;
  /** Height of the hue and alpha bars. Default `20`. */
  barHeight?: number;
  /** Size of each preset swatch square. Default `28`. */
  swatchSize?: number;
  /** Space between controls. Default `12`. */
  gap?: number;
  /** Horizontal cell count for the 2D saturation-brightness grid. Default `12`. */
  columns?: number;
  /** Vertical cell count for the 2D saturation-brightness grid. Default `8`. */
  rows?: number;
  /** Number of color stops in the hue bar. Default `24`. */
  hueSteps?: number;
  /** Disables all interactions. */
  disabled?: boolean;
  /** Accessible label prefix for controls. Default `"Color"`. */
  label?: string;
  /** Visual styling hooks. */
  look?: ColorPickerLook;
  /** Takes focus on mount (on the saturation-brightness area). */
  autofocus?: boolean;
}

const DEFAULT_COLOR: Color = "#3b82f6ff";
const hPad = (p?: Padding) => (p === undefined ? 0 : typeof p === "number" ? p * 2 : p.length === 2 ? p[1] * 2 : p[1] + p[3]);

/**
 * An unstyled color picker: a 2D saturation-brightness area, a hue bar, an optional alpha bar, a
 * hex input with live swatch preview, and optional preset swatches. Works with pointer dragging
 * (`crosshair` / `ew-resize` cursors) and with keyboard/remote arrows.
 */
export function ColorPicker(props: ColorPickerProps): Element {
  const round = useRound();
  const announce = useAnnounce();
  const holdCursor = useCursor();
  const includeAlpha = () => props.alpha !== false;
  const initialColor = untrack(() => props.value ?? props.defaultValue ?? DEFAULT_COLOR);
  const [hsv, setHsv] = createSignal<HsvColor>(colorToHsv(initialColor));
  const [svEditing, setSvEditing] = createSignal(false);
  let activeDrag: "sv" | "hue" | "alpha" | null = null;

  onCleanup(() => {
    if (activeDrag) holdCursor(undefined);
  });

  // Sync controlled value from outside without losing hue when color already matches.
  createEffect(
    () => props.value,
    (next) => {
      if (!next) return;
      const current = untrack(hsv);
      if (hsvToColor(current).toLowerCase() === next.toLowerCase()) return;
      const parsed = colorToHsv(next);
      // Preserve hue when picking pure black/white/gray.
      setHsv(parsed.s === 0 ? { ...parsed, h: current.h } : parsed);
    },
  );

  const color = createMemo<Color>(() => hsvToColor(hsv()));
  const [hexDraft, setHexDraft] = createSignal(formatHexColor(untrack(color), untrack(includeAlpha)));
  let editingHex = false;
  createEffect(
    () => [color(), includeAlpha()] as const,
    ([c, a]) => {
      if (!editingHex) setHexDraft(formatHexColor(c, a));
    },
  );

  const commit = (next: HsvColor, speak = false) => {
    const normalized = normalizeHsv({ ...next, a: includeAlpha() ? next.a : 1 });
    const out = hsvToColor(normalized);
    const controlled = untrack(() => props.value);
    // In controlled mode, only update local HSV when the controlled hex already matches (e.g. hue
    // changes on grays); otherwise let the parent's `value` update drive `hsv`.
    if (controlled === undefined || out.toLowerCase() === controlled.toLowerCase()) {
      setHsv(normalized);
    }
    props.onValueChange?.(out);
    if (speak) announce(colorPickerLabel(props.label ?? "Color", out, includeAlpha()), { interrupt: true });
  };

  const outerWidth = () => props.width ?? 320;
  const width = () => Math.max(80, outerWidth() - hPad(props.padding));
  const areaHeight = () => props.areaHeight ?? 180;
  const barHeight = () => props.barHeight ?? 20;
  const gap = () => props.gap ?? 12;
  const cols = () => Math.max(4, props.columns ?? 12);
  const rows = () => Math.max(4, props.rows ?? 8);
  const steps = () => Math.max(6, props.hueSteps ?? 24);
  const swatchSize = () => props.swatchSize ?? 28;
  const thumbColor = () => props.look?.thumbColor ?? "#ffffffff";
  const thumbBorder = () => props.look?.thumbBorderColor ?? "#0a0a0aff";
  const checkers = () => props.look?.checkerColors ?? (["#525252ff", "#262626ff"] as const);

  // Build stable cell index arrays so rows/slices keep identity (owner rule 10).
  const rowIndices = createMemo(() => Array.from({ length: rows() }, (_, i) => i));
  const colIndices = createMemo(() => Array.from({ length: cols() }, (_, i) => i));
  const hues = createMemo(() => hueStops(steps()));
  const alphaStops = createMemo(() => Array.from({ length: 12 }, (_, i) => i / 11));

  const setSvAt = (e: HostPointerEvent) => {
    const cur = untrack(hsv);
    commit({ ...cur, s: e.x / Math.max(1, width()), v: 1 - e.y / Math.max(1, areaHeight()) });
  };
  const setHueAt = (e: HostPointerEvent) => {
    const cur = untrack(hsv);
    const ratio = Number.isFinite(e.x) ? Math.max(0, Math.min(1, e.x / Math.max(1, width()))) : 0;
    commit({ ...cur, h: ratio * 359.99 });
  };
  const setAlphaAt = (e: HostPointerEvent) => {
    const cur = untrack(hsv);
    commit({ ...cur, a: e.x / Math.max(1, width()) });
  };

  const endDrag = (_e: HostPointerUpEvent) => {
    if (!activeDrag) return;
    activeDrag = null;
    holdCursor(undefined);
  };

  const onSvKey = (e: HostKeyEvent): boolean => {
    if (props.disabled) return false;
    const step = e.shift ? 0.01 : 0.05;
    const cur = untrack(hsv);
    if (e.key === "Enter") {
      setSvEditing((on) => !on);
      return true;
    }
    if ((e.key === "Escape" || e.key === "Back") && untrack(svEditing)) {
      setSvEditing(false);
      return true;
    }
    if (e.key === "ArrowLeft") return (commit({ ...cur, s: cur.s - step }, true), true);
    if (e.key === "ArrowRight") return (commit({ ...cur, s: cur.s + step }, true), true);
    if (e.key === "ArrowUp" && (untrack(svEditing) || e.shift)) return (commit({ ...cur, v: cur.v + step }, true), true);
    if (e.key === "ArrowDown" && (untrack(svEditing) || e.shift)) return (commit({ ...cur, v: cur.v - step }, true), true);
    if (e.key === "PageUp") return (commit({ ...cur, v: cur.v + 0.1 }, true), true);
    if (e.key === "PageDown") return (commit({ ...cur, v: cur.v - 0.1 }, true), true);
    return false;
  };

  const onHueKey = (e: HostKeyEvent): boolean => {
    if (props.disabled) return false;
    const step = e.shift ? 1 : 10;
    const cur = untrack(hsv);
    if (e.key === "ArrowLeft") return (commit({ ...cur, h: Math.max(0, cur.h - step) }, true), true);
    if (e.key === "ArrowRight") return (commit({ ...cur, h: Math.min(359, cur.h + step) }, true), true);
    if (e.key === "Home") return (commit({ ...cur, h: 0 }, true), true);
    if (e.key === "End") return (commit({ ...cur, h: 359 }, true), true);
    return false;
  };

  const onAlphaKey = (e: HostKeyEvent): boolean => {
    if (props.disabled) return false;
    const step = e.shift ? 0.01 : 0.05;
    const cur = untrack(hsv);
    if (e.key === "ArrowLeft") return (commit({ ...cur, a: cur.a - step }, true), true);
    if (e.key === "ArrowRight") return (commit({ ...cur, a: cur.a + step }, true), true);
    if (e.key === "Home") return (commit({ ...cur, a: 0 }, true), true);
    if (e.key === "End") return (commit({ ...cur, a: 1 }, true), true);
    return false;
  };

  const commitHex = (text: string, allowShorthand: boolean) => {
    const raw = text.trim().replace(/^#/, "");
    if (!allowShorthand && raw.length !== 6 && raw.length !== 8) return false;
    const parsed = parseHexColor(text, untrack(hsv).a);
    if (!parsed) return false;
    const next = colorToHsv(parsed);
    commit(includeAlpha() ? next : { ...next, a: 1 });
    return true;
  };
  const onHexChange = (text: string) => {
    setHexDraft(text);
    // Avoid committing 3/4-digit shorthand mid-typing so typing 6- or 8-digit hex never gets overwritten.
    commitHex(text, false);
  };
  const onHexCommit = (text: string) => {
    commitHex(text, true);
    setHexDraft(formatHexColor(untrack(color), untrack(includeAlpha)));
  };

  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "alpha",
    "showInput",
    "swatches",
    "width",
    "areaHeight",
    "barHeight",
    "swatchSize",
    "gap",
    "columns",
    "rows",
    "hueSteps",
    "disabled",
    "label",
    "look",
    "autofocus",
  );

  const labelPrefix = () => props.label ?? "Color";
  const thumb = 12;

  return (
    <HostList orientation="vertical" gap={gap()} scroll="none" width={outerWidth()} autofocus={props.autofocus} {...rest}>
      {/* 2D Saturation / Brightness area */}
      <Focusable
        width={width()}
        height={areaHeight()}
        cursor={props.disabled ? undefined : "crosshair"}
        disabled={props.disabled}
        style={props.look?.areaStyle}
        label={colorPickerLabel(`${labelPrefix()} saturation and brightness`, color(), includeAlpha())}
        onFocusChange={(on) => !on && setSvEditing(false)}
        onKeyDown={onSvKey}
        onPointerDown={(e) => {
          if (props.disabled) return false;
          activeDrag = "sv";
          holdCursor("crosshair");
          setSvAt(e);
          return true;
        }}
        onPointerMove={(e) => {
          if (activeDrag !== "sv") return false;
          setSvAt(e);
          return true;
        }}
        onPointerUp={endDrag}
      >
        <Box width={width()} height={areaHeight()} radius={props.look?.areaStyle?.radius} clip>
          <For each={rowIndices()} keyed={(r) => r}>
            {(row) => {
              const cellH = () => Math.ceil(areaHeight() / rows());
              const y = () => Math.floor((row() / rows()) * areaHeight());
              const v = () => 1 - row() / Math.max(1, rows() - 1);
              return (
                <For each={colIndices()} keyed={(c) => c}>
                  {(col) => {
                    const cellW = () => Math.ceil(width() / cols());
                    const x = () => Math.floor((col() / cols()) * width());
                    const s = () => col() / Math.max(1, cols() - 1);
                    return (
                      <Box
                        x={x()}
                        y={y()}
                        width={cellW()}
                        height={cellH()}
                        color={hsvToColor({ h: hsv().h, s: s(), v: v(), a: 1 })}
                      />
                    );
                  }}
                </For>
              );
            }}
          </For>
        </Box>
        <Box
          x={Math.round(hsv().s * width() - thumb / 2)}
          y={Math.round((1 - hsv().v) * areaHeight() - thumb / 2)}
          width={thumb}
          height={thumb}
          radius={round(thumb / 2)}
          color={color()}
          border={{ width: 2, color: thumbColor() }}
        />
      </Focusable>

      {/* Hue slider */}
      <Focusable
        width={width()}
        height={barHeight()}
        cursor={props.disabled ? undefined : "ew-resize"}
        disabled={props.disabled}
        style={props.look?.barStyle}
        label={`${labelPrefix()} hue, ${Math.round(hsv().h)} degrees`}
        onKeyDown={onHueKey}
        onPointerDown={(e) => {
          if (props.disabled) return false;
          activeDrag = "hue";
          holdCursor("ew-resize");
          setHueAt(e);
          return true;
        }}
        onPointerMove={(e) => {
          if (activeDrag !== "hue") return false;
          setHueAt(e);
          return true;
        }}
        onPointerUp={endDrag}
      >
        <Box width={width()} height={barHeight()} radius={props.look?.barStyle?.radius} clip>
          <For each={hues()} keyed={false}>
            {(stop, i) => {
              const sliceW = () => Math.ceil(width() / hues().length);
              return <Box x={Math.floor((i / hues().length) * width())} y={0} width={sliceW()} height={barHeight()} color={stop()} />;
            }}
          </For>
        </Box>
        <Box
          x={Math.max(0, Math.min(width() - 8, Math.round((hsv().h / 360) * width() - 4)))}
          y={0}
          width={8}
          height={barHeight()}
          radius={round(3)}
          color={thumbColor()}
          border={{ width: 1, color: thumbBorder() }}
        />
      </Focusable>

      {/* Alpha slider */}
      <Show when={includeAlpha()}>
        <Focusable
          width={width()}
          height={barHeight()}
          cursor={props.disabled ? undefined : "ew-resize"}
          disabled={props.disabled}
          style={props.look?.barStyle}
          label={`${labelPrefix()} opacity, ${Math.round(hsv().a * 100)}%`}
          onKeyDown={onAlphaKey}
          onPointerDown={(e) => {
            if (props.disabled) return false;
            activeDrag = "alpha";
            holdCursor("ew-resize");
            setAlphaAt(e);
            return true;
          }}
          onPointerMove={(e) => {
            if (activeDrag !== "alpha") return false;
            setAlphaAt(e);
            return true;
          }}
          onPointerUp={endDrag}
        >
          <Box width={width()} height={barHeight()} radius={props.look?.barStyle?.radius} clip>
            <For each={alphaStops()} keyed={false}>
              {(a, i) => {
                const sliceW = () => Math.ceil(width() / alphaStops().length);
                const x = () => Math.floor((i / alphaStops().length) * width());
                return (
                  <>
                    <Box x={x()} y={0} width={sliceW()} height={barHeight()} color={checkers()[i % 2]!} />
                    <Box x={x()} y={0} width={sliceW()} height={barHeight()} color={withAlpha(hsvToColor({ ...hsv(), a: 1 }), a())} />
                  </>
                );
              }}
            </For>
          </Box>
          <Box
            x={Math.max(0, Math.min(width() - 8, Math.round(hsv().a * width() - 4)))}
            y={0}
            width={8}
            height={barHeight()}
            radius={round(3)}
            color={thumbColor()}
            border={{ width: 1, color: thumbBorder() }}
          />
        </Focusable>
      </Show>

      {/* Hex input + preview swatch */}
      <Show when={props.showInput !== false}>
        <Box direction="row" align="center" gap={gap()} width={width()}>
          <Box width={props.look?.input?.height ?? 32} height={props.look?.input?.height ?? 32} radius={props.look?.preview?.radius ?? round(4)} clip color={checkers()[0]}>
            <Box width={props.look?.input?.height ?? 32} height={props.look?.input?.height ?? 32} color={color()} />
            <Show when={props.look?.preview?.border}>
              {(border) => (
                <Box
                  width={props.look?.input?.height ?? 32}
                  height={props.look?.input?.height ?? 32}
                  radius={props.look?.preview?.radius ?? round(4)}
                  border={border()}
                />
              )}
            </Show>
          </Box>
          <Input
            {...props.look?.input}
            label={`${labelPrefix()} hex`}
            disabled={props.disabled}
            width={Math.max(80, width() - (props.look?.input?.height ?? 32) - gap())}
            value={hexDraft()}
            onEditingChange={(on) => {
              editingHex = on;
              if (!on) onHexCommit(untrack(hexDraft));
              props.look?.input?.onEditingChange?.(on);
            }}
            onValueChange={onHexChange}
            onSubmit={onHexCommit}
          />
        </Box>
      </Show>

      {/* Swatches */}
      <Show when={(props.swatches?.length ?? 0) > 0}>
        <HostList orientation="horizontal" gap={Math.max(4, Math.round(gap() / 2))} scroll="edge" width={width()}>
          <For each={props.swatches ?? []} keyed={(s) => s}>
            {(swatch) => (
              <Focusable
                width={swatchSize()}
                height={swatchSize()}
                color={swatch()}
                disabled={props.disabled}
                style={props.look?.swatchStyle}
                label={colorPickerLabel(`${labelPrefix()} swatch`, swatch(), includeAlpha())}
                onPress={() => {
                  const next = colorToHsv(swatch());
                  commit(includeAlpha() ? next : { ...next, a: 1 }, true);
                }}
              />
            )}
          </For>
        </HostList>
      </Show>
    </HostList>
  );
}
