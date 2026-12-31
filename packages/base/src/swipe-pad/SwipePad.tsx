// A touch pad on a phone: a finger that swipes on it moves the focus of another screen by steps, a tap
// is OK. It draws nothing of its own but its box. Opt-in: `@tv-ui/base/swipe-pad`; an app without it carries
// none of it. The steps are core's (`@tv-ui/core/swipe-pad`).
import { omit, onCleanup, type Element } from "solid-js";
import { createSwipePad, type SwipeDirection } from "@tv-ui/core/swipe-pad";
import { Focusable, type FocusableProps, type HostPointerEvent, type OmitProps } from "../host";

export type { SwipeDirection };

export interface SwipePadProps extends OmitProps<FocusableProps, "width" | "height" | "onPress"> {
  /** The pad's size: give both. */
  width: number;
  height: number;
  /** Called for each step of a swipe, and again while the finger rests at its end (`repeat`), slowly, then faster. Never after the finger lifts. */
  onStep: (direction: SwipeDirection, repeat: boolean) => void;
  /** Called on a tap, a click, or OK while the pad has the focus. */
  onPress?: () => void;
  /** Called when a finger rests for half a second without a swipe; its release then presses nothing. Return `false` when nothing takes it: the release is a tap. */
  onLongPress?: () => boolean | void;
  /** How far, in CSS pixels, a finger moves for each step after the first. Default 64. A shorter one is more sensitive. */
  step?: number;
  /** Where the finger is, in the pad's own stage pixels, kept inside it; `null` once it lifts. For a mark under the finger. */
  onPoint?: (point: { x: number; y: number } | null) => void;
}

/**
 * A box that turns a finger's (or a mouse's) swipes into steps up, down, left and right: a short swipe is one, a
 * longer one more by its distance, and resting at its end repeats the last. A swipe keeps its way while the thumb
 * drifts. The page under it never scrolls while the finger is on it.
 */
export function SwipePad(props: SwipePadProps): Element {
  const press = createSwipePad({
    step: () => props.step ?? 64,
    onStep: (direction, repeat) => props.onStep(direction, repeat),
    onTap: () => props.onPress?.(),
    onLongPress: () => (props.onLongPress ? props.onLongPress() : false),
  });
  onCleanup(press.cancel);
  let held = false;
  const inside = (at: number, size: number) => Math.max(0, Math.min(size, at));
  const point = (e: HostPointerEvent) => props.onPoint?.({ x: inside(e.x, props.width), y: inside(e.y, props.height) });
  const css = (n: number, e: HostPointerEvent) => n / (e.scale || 1);
  const rest = omit(props, "onStep", "onLongPress", "step", "onPoint", "onPointerDown", "onPointerMove", "onPointerUp");
  return (
    <Focusable
      {...rest}
      onPointerDown={(e) => {
        if (props.onPointerDown?.(e) === true) return true;
        if (e.button) return false;
        held = true;
        press.down(css(e.x, e), css(e.y, e));
        point(e);
        return true;
      }}
      onPointerMove={(e) => {
        props.onPointerMove?.(e);
        if (!held) return false;
        press.move(css(e.x, e), css(e.y, e));
        point(e);
        return true;
      }}
      onPointerUp={(e) => {
        props.onPointerUp?.(e);
        if (!held) return;
        held = false;
        if (e.canceled) press.cancel();
        else press.up();
        props.onPoint?.(null);
      }}
    />
  );
}
