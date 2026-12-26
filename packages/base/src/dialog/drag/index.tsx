// Drag to close: a pill at the top of a dialog or a sheet that a finger or the mouse drags down. Opt-in: `drag={dragToClose()}` from `@tv-ui/base/dialog/drag`; a dialog without it ships
// none of it.
import { createSignal, onCleanup, type Accessor, type Element } from "solid-js";
import { focusFill, isTouch, roundRadius, rubberBand, type Color, type Easing } from "@tv-ui/core";
import { keepSample, releaseVelocity, type DragSample } from "@tv-ui/core/scroll-bar";
import { Box, Focusable, useFocusVisible, useHost, type HostAdapter, type HostNode, type HostPointerEvent, type HostPointerUpEvent, type Motion, type Padding } from "../../host";
import { useProvidedTheme } from "../../theme";
import type { DialogDrag, DialogDragControl } from "../Dialog";

export interface DragToCloseOptions {
  /**
   * Whether this is a touch screen, where the dialog docks at the bottom with the pill. Default: a
   * phone or a tablet, core's `isTouch()`, read once.
   */
  touch?: boolean;
  /**
   * Whether a mouse can drag the pill: the dialog stays centered with the pill at its top (a sheet
   * becomes a bottom sheet). Default: a fine pointer, `(any-pointer: fine)`, read once, or `touch`.
   * A TV with only its remote reports none, so nothing changes there.
   */
  pointer?: boolean;
  /**
   * How far down, in stage pixels, a drag closes it when let go. Default: `30 * spacing.xs` when a
   * theme is provided (`120` in compact desktop themes, `240` in 1080p/phone themes), else `240`.
   */
  distance?: number;
  /** What the pill announces; OK on it closes. Default `"Close"`. */
  label?: string;
  /** The pill's color. Default: the theme's `colors.border`, else white at 24%. */
  color?: Color;
  /** The pill's color while it has the focus. Default: the theme's focus fill. */
  focusColor?: Color;
  /**
   * The pill's size in stage pixels. Default: scaled from the theme's `spacing.xs` (`36×4` in
   * compact desktop themes, `72×8` in 1080p/phone themes or without a theme). Its corner `radius`
   * defaults to half its height (round ends), at most the theme's `radius.full`, so a theme with
   * square corners (`radius.full` 0) gets a square pill.
   */
  pill?: { width?: number; height?: number; radius?: number };
  /**
   * The dialog answers the whole drag, as a phone's own sheet does: the scrim fades with the panel on its way down and
   * comes back with it, and a docked panel gives a little upwards. Default `false`: the scrim stays until it closes, and
   * the panel goes no higher than its place.
   */
  elastic?: boolean;
  /** With `elastic`: told how much of the scrim is left, 1 to 0, as a drag changes it, and the motion it changes with; for what an app dims itself. */
  onScrim?: (left: number, motion: Motion) => void;
}

/** How far a flick carries: its speed (pixels per millisecond) times this many milliseconds. */
const CARRY = 150;
/** A finger or a mouse that sent nothing for this long, in milliseconds, before it let go stood still: no flick. */
const FLICK_REST = 100;
/** Let go short of the distance: it springs back, quickly and then gently. */
const SPRING = { duration: 250, easing: [0.2, 0.9, 0.3, 1] as Easing };
/** Let go past it: it falls away, gathering speed. */
const FALL = { duration: 220, easing: [0.4, 0, 1, 1] as Easing };

/**
 * Whether a drag let go `distance` pixels down at `speed` (pixels per millisecond, down positive)
 * closes: past `threshold`, or a flick whose carry would take it past 1.6 times that.
 */
export function dragCloses(distance: number, speed: number, threshold = 240): boolean {
  return distance > threshold || distance + Math.max(0, speed) * CARRY > threshold * 1.6;
}

const across = (p: Padding | undefined) => (p === undefined ? 0 : typeof p === "number" ? 2 * p : p.length === 2 ? 2 * p[1] : p[1] + p[3]);
const topOf = (p: Padding | undefined) => (p === undefined ? 0 : typeof p === "number" ? p : p[0]);
const media = (query: string) => typeof matchMedia === "function" && matchMedia(query).matches;

/**
 * Drag to close. On a touch screen the dialog or sheet it is given to docks at the stage's bottom
 * and slides up from it, with a pill at its top; with a mouse a dialog stays centered with the pill
 * at its top (a sheet is a bottom sheet). The panel follows a finger or the mouse dragging the pill
 * down, closes when let go past `distance` or flicked down fast, and otherwise springs back. A tap
 * or click on the pill, or OK while it has the focus, closes it too, with the reason `"dismiss"`.
 * With the adapter's `pointerTarget` extension the title region under the pill (the styled panel's
 * header, where no button is) drags it the same way; a tap there closes nothing. The pill's strip
 * and the title region show the `grab` cursor, and `grabbing` while they drag.
 * Under reduced motion it closes and springs back at once. On a TV with only its remote nothing
 * changes.
 */
export function dragToClose(options: DragToCloseOptions = {}): DialogDrag {
  const touch = options.touch ?? isTouch();
  return {
    touch,
    pointer: options.pointer ?? (touch || media("(any-pointer: fine)")),
    pill: (control) => <Pill control={control} options={options} />,
    grip(control) {
      const host = useHost();
      const target = host.pointerTarget;
      if (!target) return undefined;
      let node: HostNode | undefined;
      let stop: (() => void) | undefined;
      onCleanup(() => stop?.());
      const g = grab(host, control, options, useProvidedTheme()?.spacing.xs ?? 8, () => node, false);
      return (n) => {
        stop?.();
        node = n;
        stop = target(n, {
          onPointerDown: g.down,
          onPointerMove: g.move,
          onPointerUp: g.up,
          get cursor() {
            return g.grabbing() ? "grabbing" : "grab";
          },
        });
      };
    },
  };
}

/**
 * A press that drags the panel: down, move and up for the node that takes it (the pill's strip, the
 * title region), and whether it drags now. Let go short of the distance, it springs back; past it, or
 * flicked, it closes; a tap closes it when `tapCloses` (the pill).
 */
function grab(host: HostAdapter, c: DialogDragControl, o: DragToCloseOptions, unit: number, node: Accessor<HostNode | undefined>, tapCloses: boolean) {
  const slop = unit * 2;
  // `30 * spacing.xs`: 120 in compact desktop themes, 240 in 1080p/phone themes or without a theme.
  const threshold = o.distance ?? unit * 30;
  // The press: where it started, the panel's offset now, and its points since it came down.
  let press: { start: number; at: number; samples: DragSample[]; moved: boolean } | undefined;
  const [grabbing, setGrabbing] = createSignal(false);
  let closing = false;
  const place = (at: number, motion: Motion) => {
    if (!o.elastic) return c.move(at, motion);
    const left = 1 - Math.min(1, Math.max(0, at) / Math.max(1, c.height() || threshold));
    c.move(at, motion, left);
    o.onScrim?.(left, motion);
  };
  const back = () => place(0, c.reduced() ? { duration: 0 } : SPRING);
  const close = (fall?: Motion) => {
    if (closing) return;
    closing = c.close(fall);
    // Kept open (onBeforeClose): back to its place.
    if (!closing) back();
  };
  // The point comes in the node's own coordinates, and the node moves with the panel: its place on
  // the stage, read the way the adapter read the point, gives the finger's. Without `bounds`, the
  // offset last asked for stands in for it.
  const top = (at: number) => {
    const n = node();
    return host.bounds && n ? host.bounds(n).y : at;
  };
  const down = (e: HostPointerEvent) => {
    if (closing) return false;
    const y = e.y + top(0);
    press = { start: y, at: 0, samples: [{ time: performance.now(), at: y }], moved: false };
    setGrabbing(true);
    // Held while the press lasts, wherever the pointer goes: the desktop extension's held cursor.
    host.setCursor?.("grabbing");
    return true;
  };
  const move = (e: HostPointerEvent) => {
    if (!press) return false;
    const y = e.y + top(press.at);
    keepSample(press.samples, { time: performance.now(), at: y });
    if (Math.abs(y - press.start) >= slop) press.moved = true;
    const by = y - press.start;
    press.at = by < 0 && o.elastic ? rubberBand(by, c.give()) : Math.max(0, by);
    place(press.at, { duration: 0 });
    return true;
  };
  const up = (e: HostPointerUpEvent) => {
    const p = press;
    press = undefined;
    setGrabbing(false);
    host.setCursor?.();
    if (!p) return;
    if (!e.canceled && !p.moved && tapCloses) return close();
    // The speed over the last 100 ms, never the last move's alone: a finger's last one is often a pixel or two long.
    const rested = performance.now() - p.samples[p.samples.length - 1]!.time > FLICK_REST;
    if (!e.canceled && dragCloses(p.at, rested ? 0 : releaseVelocity(p.samples), threshold)) {
      return close(c.reduced() ? undefined : FALL);
    }
    back();
  };
  return { down, move, up, grabbing, close };
}

function Pill(props: { control: DialogDragControl; options: DragToCloseOptions }): Element {
  const theme = useProvidedTheme();
  const host = useHost();
  let node: HostNode | undefined;
  const c = props.control;
  const o = props.options;
  // Scale with the theme's spacing unit (4 in compact desktop themes, 8 in 1080p/phone themes).
  const unit = theme?.spacing.xs ?? 8;
  const pillWidth = o.pill?.width ?? unit * 9;
  const pillHeight = o.pill?.height ?? unit;
  // The strip across the panel's top: the pill `2 * unit` below the panel's edge and `unit / 2` above
  // the header, whose title line adds its own half leading (about `1.5 * unit` in the kit's themes), so
  // the space above the pill matches the space between it and the title's capitals and the title sits
  // right under it. A top padding of the panel's own counts toward the space above.
  const below = unit / 2;
  const row = () => Math.max(pillHeight + below, 2 * unit + below + pillHeight - topOf(c.padding()));
  const g = grab(host, c, o, unit, () => node, true);
  // The whole strip across the panel's top is what a finger or mouse grabs; focus shows on the pill
  // itself, which takes the focus fill (a control's look), not on the strip.
  const width = () => c.width() - across(c.padding());
  const [focused, setFocused] = createSignal(false);
  const visible = useFocusVisible();
  return (
    <Focusable
      ref={(n: HostNode) => (node = n)}
      label={o.label ?? "Close"}
      width={width()}
      height={row()}
      cursor={g.grabbing() ? "grabbing" : "grab"}
      onPress={() => g.close()}
      onFocusChange={setFocused}
      onPointerDown={g.down}
      onPointerMove={g.move}
      onPointerUp={g.up}
    >
      <Box
        x={Math.round((width() - pillWidth) / 2)}
        y={row() - below - pillHeight}
        width={pillWidth}
        height={pillHeight}
        radius={o.pill?.radius ?? roundRadius(theme, pillHeight / 2)}
        color={
          focused() && visible()
            ? (o.focusColor ?? (theme ? focusFill(theme).fill : "#ffffffcc"))
            : (o.color ?? theme?.colors.border ?? "#ffffff3d")
        }
      />
    </Focusable>
  );
}
