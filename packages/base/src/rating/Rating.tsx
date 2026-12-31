import { For, createMemo, createSignal, omit, untrack, type Element } from "solid-js";
import { pressRating, ratingAt, ratingFill, ratingLabel, snapRating, stepRating, type Color } from "@tv-ui/core";
import { star, starHalf } from "@tv-ui/core/icons";
import { Box, Focusable, useAnnounce, useHasImages, type FocusableProps, type HostPointerEvent, type OmitProps, useFocusVisible } from "../host";
import { Icon } from "../icon";
import { useRound } from "../theme";

export interface RatingStateProps {
  /** Controlled value, from 0 (not rated) to `count`. */
  value?: number;
  /** Initial value when uncontrolled. Default 0. */
  defaultValue?: number;
  /** Called with the new value: a key, a click or a tap, a drag across the items. */
  onValueChange?: (value: number) => void;
  /** The number of items. Default 5. */
  count?: number;
  /** Values in halves (3.5): the arrows step by a half, a pointer picks the half it is on. Default `false`. */
  half?: boolean;
  /** A press on the current value clears it to 0. Default `true`. */
  clearable?: boolean;
  /** Shows the value only: no focus, no pointer. */
  readOnly?: boolean;
  disabled?: boolean;
}

/** What draws one item: the props of {@link RatingStar}, {@link RatingPip}, or an item of your own. */
export interface RatingItemProps {
  /** Its place, from 0. */
  index: number;
  /** How full it is: 0, 0.5 or 1. */
  fill: number;
  size: number;
  /** The value shown is a pointer's preview, not the value yet. */
  preview: boolean;
  /** The rating has focus. */
  focused: boolean;
  color: Color;
  emptyColor: Color;
}

/**
 * The default item: a solid `star` icon in `emptyColor`, with `star` (or `starHalf` for a half) in
 * `color` on top. Icons are images: on an adapter without images it draws a {@link RatingPip}.
 */
export function RatingStar(props: RatingItemProps): Element {
  if (!useHasImages()) return RatingPip(props);
  return (
    <Box width={props.size} height={props.size}>
      <Icon icon={star} fill size={props.size} color={props.emptyColor} />
      <Icon
        icon={props.fill >= 1 ? star : starHalf}
        fill
        x={0}
        y={0}
        size={props.size}
        color={props.color}
        alpha={props.fill > 0 ? (props.preview ? 0.6 : 1) : 0}
      />
    </Box>
  );
}

/** A round pip, filled from the left (its left half for a half): the item without images. */
export function RatingPip(props: RatingItemProps): Element {
  const round = useRound();
  const dot = (color: Color, alpha = 1) => (
    <Box width={props.size} height={props.size} radius={round(props.size / 2)} color={color} alpha={alpha} />
  );
  return (
    <Box width={props.size} height={props.size}>
      {dot(props.emptyColor)}
      {/* The fill: a whole dot, cut to the filled part. */}
      <Box x={0} y={0} width={props.size * props.fill} height={props.size} clip>
        {dot(props.color, props.preview ? 0.6 : 1)}
      </Box>
    </Box>
  );
}

export interface RatingProps extends RatingStateProps, OmitProps<FocusableProps, "children" | "onPress" | "onKeyDown" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "onHover" | keyof RatingStateProps> {
  /** Spoken with the value: "Your rating, 3 of 5 stars". */
  label?: string;
  /** What the items are called when spoken. Default `"stars"`. */
  unit?: string;
  /** An item's size. Default 40. */
  size?: number;
  /** Space between items. Default 8. */
  spacing?: number;
  /** Space around the items, inside the focusable (room for a focus ring). Default 0. */
  inset?: number;
  /** A full item's color. Default `"#facc15ff"`. */
  color?: Color;
  /** An empty item's color. Default `"#404040ff"`. */
  emptyColor?: Color;
  /** Draws an item your own way (an icon, an image, {@link RatingPip}). Default {@link RatingStar}. */
  item?: (props: RatingItemProps) => Element;
}

/**
 * An unstyled rating: a row of items (stars) filled up to the value. One focus stop: Left and Right
 * change it by one (or a half), Home and End clear it or fill it, a digit key sets it; Up and Down
 * move focus on. The pointer previews the value it is over; a click or a tap sets it, and a press on
 * the current value clears it. `readOnly` draws the value alone.
 */
export function Rating(props: RatingProps) {
  const say = useAnnounce();
  const count = () => Math.max(1, Math.round(props.count ?? 5));
  const range = () => ({ count: count(), half: props.half });
  // Through a memo, as in Image: a virtual list may give the card it is in another item.
  const [own, setOwn] = createSignal(untrack(createMemo(() => snapRating(props.defaultValue ?? props.value ?? 0, range()))));
  const value = () => (props.value !== undefined ? snapRating(props.value, range()) : own());
  const [preview, setPreview] = createSignal<number | null>(null);
  const [focused, setFocused] = createSignal(false);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const [dragging, setDragging] = createSignal(false);
  const size = () => props.size ?? 40;
  const spacing = () => props.spacing ?? 8;
  const inset = () => props.inset ?? 0;
  const width = () => count() * size() + (count() - 1) * spacing();
  const interactive = () => !props.readOnly && !props.disabled;

  const set = (next: number, speak = false) => {
    if (!interactive() || next === untrack(value)) return;
    if (props.value === undefined) setOwn(next);
    props.onValueChange?.(next);
    if (speak) say(next > 0 ? `${next} of ${count()}` : "not rated", { interrupt: true });
  };
  /** The value under a pointer, the gaps between items counted with the item before them. */
  const at = (e: HostPointerEvent) => ratingAt(e.x - inset() + spacing() / 2, width() + spacing(), range());

  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "count",
    "half",
    "clearable",
    "readOnly",
    "label",
    "unit",
    "size",
    "spacing",
    "color",
    "emptyColor",
    "item",
    "inset",
    "onFocusChange",
  );
  const Item = (p: RatingItemProps) => (props.item ?? RatingStar)(p);
  const items = () => (
    <For each={Array.from({ length: count() }, (_, i) => i)}>
      {(i) => (
        <Item
          index={i}
          fill={ratingFill(preview() ?? value(), i)}
          size={size()}
          preview={preview() !== null}
          focused={shown() && focused()}
          color={props.color ?? "#facc15ff"}
          emptyColor={props.emptyColor ?? "#404040ff"}
        />
      )}
    </For>
  );
  const label = () => ratingLabel(props.label, value(), count(), props.unit ?? "stars", props.readOnly);

  if (untrack(() => props.readOnly))
    return (
      <Box direction="row" align="center" gap={spacing()} width={width()} height={size()} x={props.x} y={props.y} alpha={props.alpha}>
        {items()}
      </Box>
    );
  return (
    <Focusable
      {...rest}
      direction="row"
      align="center"
      gap={spacing()}
      padding={inset()}
      width={width() + 2 * inset()}
      height={size() + 2 * inset()}
      label={label()}
      onFocusChange={(on) => {
        setFocused(on);
        props.onFocusChange?.(on);
      }}
      onKeyDown={(e) => {
        if (!interactive()) return false;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          set(stepRating(value(), e.key === "ArrowRight" ? 1 : -1, range()), true);
          // Taken at the ends too, so a held key does not carry focus off the row.
          return true;
        }
        if (e.key === "Home" || e.key === "End") {
          set(e.key === "Home" ? 0 : count(), true);
          return true;
        }
        if (/^[0-9]$/.test(e.key) && Number(e.key) <= count()) {
          set(Number(e.key), true);
          return true;
        }
        return false;
      }}
      onHover={(e) => {
        if (!dragging()) setPreview(e && interactive() ? at(e) : null);
      }}
      onPointerDown={(e) => {
        if (!interactive()) return false;
        setDragging(true);
        setPreview(at(e));
        return true;
      }}
      onPointerMove={(e) => {
        if (dragging()) setPreview(at(e));
        return true;
      }}
      onPointerUp={(e) => {
        setDragging(false);
        const picked = at(e);
        setPreview(null);
        if (e.canceled) return;
        set(pressRating(value(), picked, props.clearable ?? true));
      }}
    >
      {items()}
    </Focusable>
  );
}
