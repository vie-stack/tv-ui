// A screen of pictures, one at a time, fitted in the stage: Left and Right for the one before and after,
// and with the adapter's `gestures` extension the fingers and the mouse: a swipe or a drag turns (the
// picture follows the finger, a flick or a third of the width turns, otherwise it springs back, the
// first and the last held by a rubber band), a pinch or Ctrl and the wheel zoom about their point, a
// double tap or a double click zooms in or back, and one finger or the mouse pans a zoomed picture.
// The touches are read once a frame (core's `resample`), so the picture moves evenly however the
// phone's browser sends them. The arithmetic is core's `zoom-pan`.
import { For, Show, createEffect, createMemo, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import {
  DOUBLE_TAP_TIME,
  ZOOM_DOUBLE_TAP,
  ZOOM_MAX,
  ZOOM_MIN,
  clampPan,
  easingToFunction,
  fitSize,
  panRange,
  pictureSpacing,
  pinchZoom,
  pointDistance,
  roundRadius,
  rubberBand,
  sideInset,
  skeletonColor,
  swipeTurn,
  wheelZoom,
  withAlpha,
  wrapText,
  zoomAbout,
  type ZoomPan,
} from "@tv-ui/core";
import { TOUCH_INERTIA_TIME, inertia, releaseVelocity, resample, type DragSample } from "@tv-ui/core/scroll-bar";
import { chevronLeft, chevronRight, x as closeIcon } from "@tv-ui/core/icons";
import {
  Box,
  Focusable,
  HostImage,
  Icon,
  Text,
  useAnnounce,
  useFocusVisible,
  useHost,
  useMeasureText,
  useReducedMotion,
  useTheme,
  useViewport,
  type BoxProps,
  type HostKeyEvent,
  type HostNode,
  type OmitProps,
} from "@tv-ui/component";
import type { HostGesturePointer, HostWheelEvent } from "@tv-ui/base";
import { rowStyle, textOf, useRowFocus } from "../shared/style";
import { actionsHeight } from "../shared/layout";

/** One picture: its address, its own size (for its shape before it loads), and what it is. */
export interface ViewerPicture {
  src: string;
  /** The picture's own width and height: only their ratio counts. */
  width: number;
  height: number;
  /** A larger file of the same picture, loaded once it is zoomed in (none on a TV keeps its memory free). */
  zoomSrc?: string;
  /** What the screen reader says for it, after the counter. */
  label?: string;
}

/** What the viewer is driven with: the remote's keys, a finger, or the mouse. The hint and the close button follow it. */
export type ViewerInput = "keys" | "touch" | "mouse";

/** The texts of the hint under the picture. */
export interface ViewerHints {
  /** After the arrows' icons, for the remote and the keys. Default `"previous / next"`. */
  keys?: string;
  /** After the keys' hint: how to leave. Default `"Back close"`. */
  close?: string;
  /** For a finger. Default `"Swipe for previous / next, pinch to zoom"`. */
  touch?: string;
  /** For the mouse. Default `"Drag for previous / next, double-click to zoom"`. */
  mouse?: string;
}

export interface PictureViewerProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  /** The pictures, shown one at a time. */
  pictures: readonly ViewerPicture[];
  /** The picture shown (controlled). */
  index?: number;
  /** The first picture shown when `index` is not set. Read once. Default 0. */
  defaultIndex?: number;
  /** Called when another picture comes to rest: a key, a swipe or a drag. */
  onIndexChange?: (index: number) => void;
  /** Called when the shown picture's zoom changes (1 fitted), as it moves: an app can hide its own parts over a zoomed picture. */
  onZoomChange?: (scale: number) => void;
  /** Called by the close button (shown to a finger and the mouse only). Without it there is no button. */
  onClose?: () => void;
  /** The close button's label. Default `"Close"`. */
  closeLabel?: string;
  /** The counter before the hint: `(1, 40)` → `"Picture 1 of 40"`. Default `"1 / 40"`. */
  counter?: (n: number, total: number) => string;
  /** The hint's texts, for each input. */
  hints?: ViewerHints;
  /**
   * What the viewer starts with: its hint and close button. Default `"keys"` while the focus look
   * shows, `"mouse"` while the pointer hides it. A press or a key changes it.
   */
  defaultInput?: ViewerInput;
  /** Width. Default the stage's (`useViewport()`). */
  width?: number;
  /** Height. Default the stage's. */
  height?: number;
  /** Room kept on every side of a picture at rest. Default the screen's side inset (`sideInset`). */
  inset?: number;
  /** The most a picture zooms. Default 4 (`ZOOM_MAX`). */
  maxZoom?: number;
  /**
   * A plain wheel zooms the picture about the pointer, eased, as Ctrl and the wheel (a trackpad's pinch)
   * always do: for a desktop's mouse, whose wheel has no other use here. It never turns to another
   * picture, and every wheel over the viewer stays in it. Default false: a plain wheel pans a zoomed
   * picture and, at rest, goes on to the keys it stands for.
   */
  wheelZoom?: boolean;
  /** Takes the focus when it shows. */
  autofocus?: boolean;
}

/** Where a picture shows: its centre and its drawn size. */
interface Place {
  cx: number;
  cy: number;
  width: number;
  height: number;
}

/** The current picture's zoom and pan, and how far a swipe moved the row of pictures. */
interface Pose extends ZoomPan {
  dx: number;
}

interface Pointer {
  id: number;
  type: HostGesturePointer["pointerType"];
  x: number;
  y: number;
  sx: DragSample[];
  sy: DragSample[];
}

const SAMPLES = 8;
/** How far, in stage pixels, a press moves before it is a drag and no tap. */
const SLOP = 12;
/** How far apart, in stage pixels, the two taps of a double tap may be. */
const TAP_REACH = 48;
/** The longest press, in ms, that is still a tap. */
const TAP_TIME = 400;
/** Ms without a move before a release after which the release is no flick. */
const REST_TIME = 50;
/** Ms of a picture's turn and its spring back. */
const TURN_TIME = 280;
/** Pixels of a plain wheel (`wheelZoom`) for each e-fold of zoom: a mouse's notch (100 px) zooms about 1.3 times. */
const WHEEL_ZOOM_PIXELS = 400;
/** Ms a plain wheel's zoom eases to where it goes; the next notch goes on from there. */
const WHEEL_ZOOM_TIME = 160;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/**
 * A full-screen viewer of pictures: one at a time, fitted in the stage with the counter and a hint
 * under it. Left and Right turn to the picture before and after (OK and the other keys do nothing
 * here, so a layer around it takes Back). With the adapter's `gestures` extension, a finger swipes,
 * pinches, pans and double-taps, and the mouse drags, double-clicks and zooms with Ctrl and the wheel
 * (a trackpad's pinch), or with the wheel alone (`wheelZoom`); a close button shows for them. The pictures beside the shown one are drawn
 * just off the stage, so the renderer has them when a swipe brings them in. A picture zoomed in loads
 * its `zoomSrc`, once.
 */
export function PictureViewer(props: PictureViewerProps): Element {
  const theme = useTheme();
  const host = useHost();
  const viewport = useViewport();
  const reduced = useReducedMotion();
  const focusShown = useFocusVisible();
  const W = () => props.width ?? viewport().width;
  const H = () => props.height ?? viewport().height;
  const gap = () => theme.spacing.lg;
  const inset = () => props.inset ?? sideInset(theme, W());
  const text = textOf(theme, "sm", () => theme.colors.mutedForeground);
  const line = () => theme.typography.sm.lineHeight;
  const measure = useMeasureText();
  const hintHeight = () => Math.max(1, hintLines().length) * line();
  const room = () => ({ width: W() - 2 * inset(), height: H() - 2 * inset() - hintHeight() - theme.spacing.md });
  const rest = () => ({ x: W() / 2, y: inset() + room().height / 2 });
  const maxZoom = () => props.maxZoom ?? ZOOM_MAX;
  const count = () => props.pictures.length;
  const fitted = (k: number) => {
    const p = props.pictures[k];
    return p ? fitSize(p.width, p.height, room()) : room();
  };

  const [own, setOwn] = createSignal(untrack(() => props.defaultIndex ?? 0));
  const index = () => Math.max(0, Math.min(count() - 1, props.index ?? own()));
  const [input, setInput] = createSignal<ViewerInput>(untrack(() => props.defaultInput ?? (focusShown() ? "keys" : "mouse")));
  const counterText = () => (props.counter ?? ((n: number, total: number) => `${n} / ${total}`))(index() + 1, count());
  const hint = () => {
    const h = props.hints ?? {};
    const mode = input();
    if (mode === "touch") return h.touch ?? "Swipe for previous / next, pinch to zoom";
    if (mode === "mouse") return h.mouse ?? "Drag for previous / next, double-click to zoom";
    return `${h.keys ?? "previous / next"}  ·  ${h.close ?? "Back close"}`;
  };
  // The hint for a finger and the mouse, after the counter: wrapped at the stage's width less its
  // insets (a long one in another language, on a phone held upright), each line centred. The keys'
  // hint, with its icons, is one row.
  const hintLines = createMemo(() =>
    input() === "keys" ? [] : wrapText(`${counterText()} · ${hint()}`, W() - 2 * inset(), (s) => measure(s, { fontFamily: text.fontFamily, fontSize: text.fontSize })),
  );
  const [pose, setPose] = createSignal<Pose>({ scale: 1, ...untrack(rest), dx: 0 });

  const atRest = (): Pose => ({ scale: 1, ...rest(), dx: 0 });
  const clampPose = (p: Pose, scale = Math.min(maxZoom(), Math.max(ZOOM_MIN, p.scale)), about = rest()): Pose => {
    const z = clampPan(zoomAbout(p, scale, about.x, about.y), fitted(index()), { width: W(), height: H() }, rest());
    return { ...z, dx: p.dx };
  };

  // Where each picture shows: the shown one with its zoom, the ones beside it next to it, just off the
  // stage at rest (pictureSpacing), and next to its zoomed edge when it is wider than the stage.
  const place = (k: number): Place => {
    const i = index();
    const p = pose();
    const fc = fitted(i);
    if (k === i) return { cx: p.x + p.dx, cy: p.y, width: fc.width * p.scale, height: fc.height * p.scale };
    const f = fitted(k);
    const half = (fc.width * p.scale) / 2;
    const r = rest();
    const cx =
      k > i
        ? Math.max(p.x + half + gap() + f.width / 2, r.x + pictureSpacing(fc.width, f.width, W(), gap()))
        : Math.min(p.x - half - gap() - f.width / 2, r.x - pictureSpacing(fc.width, f.width, W(), gap()));
    return { cx: cx + p.dx, cy: r.y, width: f.width, height: f.height };
  };
  // The shown picture and the ones beside it: kept by index, so the next one becomes the shown one
  // without being made again (its picture already in).
  const shown = createMemo(() => {
    const i = index();
    const out: number[] = [];
    for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < count()) out.push(k);
    return out;
  });

  // --- motion ---
  const frames = (fn: (time: number) => void): (() => void) => {
    if (host.frames) return host.frames(fn);
    // Without the adapter's frame clock (its `motion` extension), a timer about a frame apart.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let time = 0;
    const tick = () => {
      timer = setTimeout(tick, 16);
      fn((time += 16));
    };
    timer = setTimeout(tick, 16);
    return () => clearTimeout(timer);
  };
  let stopMotion: (() => void) | undefined;
  const stop = () => {
    stopMotion?.();
    stopMotion = undefined;
  };
  onCleanup(stop);
  /** Runs `step` with the eased progress over `ms`, then `done`. At once under reduced motion. */
  const animate = (ms: number, step: (t: number) => void, done?: () => void) => {
    stop();
    if (reduced() || ms <= 0) {
      step(1);
      done?.();
      return;
    }
    const ease = easingToFunction("ease-out");
    let start: number | undefined;
    const end = frames((time) => {
      start ??= time;
      const t = Math.min(1, (time - start) / ms);
      step(ease(t));
      if (t < 1) return;
      end();
      if (stopMotion === end) stopMotion = undefined;
      done?.();
    });
    stopMotion = end;
  };
  const goTo = (from: Pose, to: Pose, ms = TURN_TIME) =>
    animate(ms, (t) => setPose({ scale: lerp(from.scale, to.scale, t), x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t), dx: lerp(from.dx, to.dx, t) }));
  /** Turns by `step` (1 the next picture), from where the row is now: the shown one back to its rest as it leaves. */
  const turn = (step: 1 | -1) => {
    const i = index();
    const k = i + step;
    if (k < 0 || k >= count()) return goTo(pose(), clampPose({ ...pose(), dx: 0 }));
    const from = pose();
    const d = pictureSpacing(fitted(i).width, fitted(k).width, W(), gap());
    const to = { ...atRest(), dx: -step * d };
    animate(
      TURN_TIME,
      (t) => setPose({ scale: lerp(from.scale, to.scale, t), x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t), dx: lerp(from.dx, to.dx, t) }),
      () => {
        setPose(atRest());
        setOwn(k);
        props.onIndexChange?.(k);
      },
    );
  };

  // --- the keys ---
  const onKeyDown = (e: HostKeyEvent) => {
    setInput("keys");
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false;
    // A turn under way ends first: a held key goes on from the picture it reached.
    if (stopMotion) {
      stop();
      const p = pose();
      if (p.dx !== 0 && Math.abs(p.dx) > W() / 4) {
        const k = index() + (p.dx < 0 ? 1 : -1);
        setPose(atRest());
        setOwn(k);
        props.onIndexChange?.(k);
      }
    }
    turn(e.key === "ArrowRight" ? 1 : -1);
    return true;
  };

  // --- the fingers and the mouse ---
  const pointers: Pointer[] = [];
  let mode: "none" | "pan" | "pinch" = "none";
  let base = { pose: atRest(), x: 0, y: 0, d: 0, mx: 0, my: 0 };
  let dragged = false;
  let pinched = false;
  let pressedAt = 0;
  let lastTap: { time: number; x: number; y: number } | undefined;
  let pinchMid = { x: 0, y: 0 };
  let follow: (() => void) | undefined;
  const at = (p: Pointer, time: number) =>
    p.type === "touch" ? { x: resample(p.sx, time) ?? p.x, y: resample(p.sy, time) ?? p.y } : { x: p.x, y: p.y };
  /** Moves the picture to where the pointers are at `time`: a pinch with two, a pan or a swipe with one. */
  const apply = (time: number) => {
    const a = pointers[0];
    if (!a) return;
    const pa = at(a, time);
    const b = pointers[1];
    if (b) {
      const pb = at(b, time);
      const d = pointDistance(pa.x, pa.y, pb.x, pb.y);
      const mx = (pa.x + pb.x) / 2;
      const my = (pa.y + pb.y) / 2;
      if (mode !== "pinch") {
        mode = "pinch";
        base = { pose: pose(), x: 0, y: 0, d, mx, my };
      }
      pinched = dragged = true;
      pinchMid = { x: mx, y: my };
      const z = pinchZoom(base.pose, base.d, base.mx, base.my, d, mx, my, ZOOM_MIN, maxZoom());
      setPose({ ...z, dx: base.pose.dx });
      return;
    }
    if (mode !== "pan") {
      mode = "pan";
      base = { pose: pose(), x: pa.x, y: pa.y, d: 0, mx: 0, my: 0 };
    }
    const ddx = pa.x - base.x;
    const ddy = pa.y - base.y;
    if (!dragged && Math.abs(ddx) < SLOP && Math.abs(ddy) < SLOP) return;
    dragged = true;
    const p = base.pose;
    const fc = fitted(index());
    // Along the row: the pan takes the move until the picture's edge, the swipe the rest.
    const [x0, x1] = panRange(fc.width * p.scale, W(), rest().x);
    const raw = p.x + p.dx + ddx;
    const x = Math.min(x1, Math.max(x0, raw));
    let dx = raw - x;
    if ((dx < 0 && index() >= count() - 1) || (dx > 0 && index() <= 0)) dx = rubberBand(dx, W());
    let y = p.y;
    if (p.scale > ZOOM_MIN) {
      const [y0, y1] = panRange(fc.height * p.scale, H(), rest().y);
      const rawY = p.y + ddy;
      const cy = Math.min(y1, Math.max(y0, rawY));
      y = cy + rubberBand(rawY - cy, H());
    }
    setPose({ scale: p.scale, x, y, dx });
  };
  const stopFollow = () => {
    follow?.();
    follow = undefined;
  };
  onCleanup(stopFollow);
  /** After the last pointer lifts: turn, spring back, settle the zoom, or glide a zoomed picture on. */
  const settle = (last: Pointer) => {
    const p = pose();
    // A finger that rested before it let go flicks nothing.
    const rested = now() - (last.sx[last.sx.length - 1]?.time ?? 0) > REST_TIME;
    const vx = rested ? 0 : releaseVelocity(last.sx);
    const vy = rested ? 0 : releaseVelocity(last.sy);
    const about = pinched ? pinchMid : rest();
    const target = clampPose({ ...p, dx: 0 }, undefined, pinched ? about : { x: p.x, y: p.y });
    if (p.dx !== 0) {
      const step = swipeTurn(p.dx, vx, W());
      const k = index() + step;
      if (step !== 0 && k >= 0 && k < count()) return turn(step);
      return goTo(p, target);
    }
    if (Math.abs(target.scale - p.scale) > 0.001 || Math.abs(target.x - p.x) > 0.5 || Math.abs(target.y - p.y) > 0.5) return goTo(p, target);
    // A zoomed picture let go while moving glides on, stopping at its edges.
    if (p.scale > ZOOM_MIN && !pinched && (vx || vy)) {
      const gx = vx ? inertia(vx, 0, TOUCH_INERTIA_TIME) : undefined;
      const gy = vy ? inertia(vy, 0, TOUCH_INERTIA_TIME) : undefined;
      const ms = Math.max(gx?.duration ?? 0, gy?.duration ?? 0);
      stop();
      let start: number | undefined;
      const end = frames((time) => {
        start ??= time;
        const t = time - start;
        const z = clampPose({ ...p, x: p.x + (gx?.at(Math.min(t, gx.duration)) ?? 0), y: p.y + (gy?.at(Math.min(t, gy.duration)) ?? 0) });
        setPose(z);
        if (t < ms) return;
        end();
        if (stopMotion === end) stopMotion = undefined;
      });
      stopMotion = end;
    }
  };
  /** A double tap or a double click: zoomed in about the point, or back. */
  const doubleTap = (x: number, y: number) => {
    const p = pose();
    if (p.scale > ZOOM_MIN + 0.01) return goTo(p, atRest());
    goTo(p, clampPose(p, Math.min(maxZoom(), ZOOM_DOUBLE_TAP), { x, y }));
  };
  const onDown = (e: HostGesturePointer) => {
    setInput(e.pointerType === "touch" ? "touch" : "mouse");
    if (pointers.length >= 2) return true;
    stop();
    const t = now();
    if (pointers.length === 0) {
      dragged = pinched = false;
      pressedAt = t;
    } else dragged = true;
    pointers.push({ id: e.id, type: e.pointerType, x: e.x, y: e.y, sx: [{ time: t, at: e.x }], sy: [{ time: t, at: e.y }] });
    mode = "none";
    apply(t);
    // A finger's picture moves on the frames, to where the fingers were then; the mouse's at once
    // (its moves come on the frames' beat).
    if (e.pointerType === "touch" && !follow) follow = frames(() => apply(now()));
    return true;
  };
  const onMove = (e: HostGesturePointer) => {
    const p = pointers.find((q) => q.id === e.id);
    if (!p) return;
    const t = now();
    p.x = e.x;
    p.y = e.y;
    p.sx.push({ time: t, at: e.x });
    p.sy.push({ time: t, at: e.y });
    if (p.sx.length > SAMPLES) {
      p.sx.shift();
      p.sy.shift();
    }
    if (p.type !== "touch") apply(t);
  };
  const onUp = (e: HostGesturePointer, canceled: boolean) => {
    const i = pointers.findIndex((q) => q.id === e.id);
    if (i < 0) return;
    const [p] = pointers.splice(i, 1);
    // The others go on from where they are: a pinch that loses a finger pans with the one left.
    mode = "none";
    if (pointers.length) return;
    stopFollow();
    const t = now();
    if (!dragged && !canceled && t - pressedAt < TAP_TIME) {
      if (lastTap && t - lastTap.time < DOUBLE_TAP_TIME && pointDistance(lastTap.x, lastTap.y, e.x, e.y) < TAP_REACH) {
        lastTap = undefined;
        return doubleTap(e.x, e.y);
      }
      lastTap = { time: t, x: e.x, y: e.y };
      return;
    }
    lastTap = undefined;
    settle(p!);
  };
  // Where a plain wheel's eased zoom goes, while it moves: the next notch zooms on from there.
  let wheelTo: Pose | undefined;
  let wheelMotion: (() => void) | undefined;
  const onWheel = (e: HostWheelEvent) => {
    const p = pose();
    if (props.wheelZoom && !e.ctrl) {
      setInput("mouse");
      // A turn or a swipe under way keeps going: the wheel never moves to another picture.
      if (p.dx !== 0 || pointers.length) return true;
      const from = wheelTo && stopMotion && stopMotion === wheelMotion ? wheelTo : p;
      const scale = Math.min(maxZoom(), Math.max(ZOOM_MIN, from.scale * Math.exp(-e.deltaY / WHEEL_ZOOM_PIXELS)));
      const to = scale <= ZOOM_MIN ? atRest() : clampPose(from, scale, { x: e.x, y: e.y });
      wheelTo = to;
      goTo(p, to, WHEEL_ZOOM_TIME);
      wheelMotion = stopMotion;
      return true;
    }
    if (e.ctrl) {
      stop();
      setInput("mouse");
      setPose(clampPose(p, wheelZoom(p.scale, e.deltaY, ZOOM_MIN, maxZoom()), { x: e.x, y: e.y }));
      return true;
    }
    // A zoomed picture pans with the wheel; at rest the wheel goes on (to the keys it stands for).
    if (p.scale <= ZOOM_MIN) return false;
    stop();
    setPose(clampPose({ ...p, x: p.x - e.deltaX, y: p.y - e.deltaY }));
    return true;
  };
  let endTarget: (() => void) | undefined;
  onCleanup(() => endTarget?.());
  const target = (node: HostNode) => {
    endTarget = host.gestureTarget?.(node, {
      onDown,
      onMove,
      onUp,
      onWheel,
      get cursor() {
        return pose().scale > ZOOM_MIN ? "grab" : "default";
      },
    });
  };

  // A hint that takes another line (another input, another text) moves the pictures' room: a picture
  // at rest follows it.
  createEffect(
    hintHeight,
    () => {
      const p = pose();
      if (!pointers.length && !stopMotion && p.scale === ZOOM_MIN && p.dx === 0) setPose(atRest());
    },
    { defer: true },
  );

  const scale = createMemo(() => pose().scale);
  createEffect(scale, (z) => {
    props.onZoomChange?.(z);
  }, { defer: true });

  // A picture zoomed in asks for its larger file, once, while it is the shown one.
  const [zoomed, setZoomed] = createSignal(-1);
  createEffect(
    () => (pose().scale > ZOOM_MIN + 0.05 ? index() : -1),
    (k) => {
      if (k >= 0) setZoomed(k);
    },
  );
  const zoomSrc = (k: number) => (k === index() && zoomed() === k ? props.pictures[k]?.zoomSrc : undefined);

  // Each turn is said, as the focus does not move.
  const announce = useAnnounce();
  createEffect(index, () => announce(label()), { defer: true });
  const label = () => {
    const own = props.pictures[index()]?.label;
    return own ? `${counterText()}, ${own}` : counterText();
  };
  const rest$ = omit(props, "pictures", "index", "defaultIndex", "onIndexChange", "onZoomChange", "onClose", "closeLabel", "counter", "hints", "defaultInput", "width", "height", "inset", "maxZoom", "wheelZoom", "autofocus");
  const iconSize = () => Math.round(theme.typography.sm.fontSize * 1.1);
  const closeSize = () => actionsHeight(theme);
  const close = useRowFocus(theme);
  return (
    <Box {...rest$} width={W()} height={H()}>
      <Focusable width={0} height={0} label={label()} autofocus={props.autofocus} onKeyDown={onKeyDown} />
      <Box ref={target} width={W()} height={H()} clip>
        <For each={shown()}>
          {(k) => {
            // Laid out at its fitted size and zoomed with `scale` (about its middle): a zoom is a
            // transform, never a new size, so the renderer keeps drawing the picture it has (scaled)
            // and swaps in a sharper one only once it is whole. A new width or height each frame
            // would ask for the picture at that size, and show the skeleton until it came.
            const at = () => place(k);
            const size = createMemo(() => fitted(k));
            const zoom = () => at().width / size().width;
            const radius = () => theme.radius.md / zoom();
            return (
              <Box
                x={at().cx - size().width / 2}
                y={at().cy - size().height / 2}
                width={size().width}
                height={size().height}
                scale={zoom()}
                color={skeletonColor(theme)}
                radius={radius()}
              >
                <HostImage src={props.pictures[k]?.src} fit="fill" width={size().width} height={size().height} radius={radius()} />
                <Show when={zoomSrc(k)}>
                  {(src) => <HostImage src={src()} fit="fill" width={size().width} height={size().height} radius={radius()} />}
                </Show>
              </Box>
            );
          }}
        </For>
      </Box>
      <Show
        when={input() !== "keys"}
        fallback={
          <Box direction="row" justify="center" align="center" gap={theme.spacing.xs} x={inset()} y={H() - inset() - line()} width={W() - 2 * inset()} height={line()}>
            <Text {...text}>{counterText()}</Text>
            <Text {...text}>·</Text>
            <Icon icon={chevronLeft} size={iconSize()} color={theme.colors.mutedForeground} />
            <Icon icon={chevronRight} size={iconSize()} color={theme.colors.mutedForeground} />
            <Text {...text}>{hint()}</Text>
          </Box>
        }
      >
        <Box direction="column" align="center" x={inset()} y={H() - inset() - hintHeight()} width={W() - 2 * inset()} height={hintHeight()}>
          <For each={hintLines()} keyed={false}>
            {(l) => <Text {...text}>{l()}</Text>}
          </For>
        </Box>
      </Show>
      <Show when={props.onClose && input() !== "keys"}>
        <Focusable
          x={W() - inset() - closeSize()}
          y={inset()}
          style={rowStyle(theme, { direction: "row", align: "center", justify: "center", width: closeSize(), height: closeSize(), radius: roundRadius(theme, closeSize() / 2) }, withAlpha(theme.colors.secondary, 0.72))}
          label={props.closeLabel ?? "Close"}
          onFocusChange={close.focus}
          onPress={() => props.onClose?.()}
        >
          <Icon icon={closeIcon} size={iconSize()} color={close.ink(theme.colors.foreground)} strokeWidth={2.5} />
        </Focusable>
      </Show>
    </Box>
  );
}
