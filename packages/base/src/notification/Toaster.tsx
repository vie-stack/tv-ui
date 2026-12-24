import { For, createEffect, createSignal, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import {
  TOAST_DURATION,
  clockLeft,
  pauseClock,
  removeToast,
  resumeClock,
  startClock,
  toastAnnouncement,
  toastPlacements,
  toastUrgent,
  upsertToast,
  visibleToasts,
  type ToastPlacement,
  type ToastType,
} from "@tv-ui/core/toast";
import { FocusScope, Overlay, focusFallback, focusPath, passiveNodes, useActiveNode, useAnnounce, useFocus, useHost, useViewport, type FocusPath, type HostLayout, type HostNode, type Motion } from "../host";
import { isBackKey } from "../overlay";
import { microtask } from "@tv-ui/core";

export type { ToastPlacement, ToastType } from "@tv-ui/core/toast";

/** Why a toast went: its time ran out, the user closed it (Back, its × button), or the app did. */
export type ToastDismissReason = "timeout" | "user" | "app";

/** A button on a toast: Retry, Undo, View. */
export interface ToastAction {
  label: string;
  /** Called when it is pressed; the toast then goes, unless it returns `false`. */
  onPress: () => boolean | void;
}

export interface ToastOptions {
  /** Showing a toast with the id of one on screen replaces it in place (an update, a single "Saving…"). */
  id?: string;
  /** Default `"neutral"`. */
  type?: ToastType;
  title?: string;
  message?: string;
  /** Drawn in place of the title and message by a toaster's default look. */
  content?: Element;
  /** Milliseconds before it goes, counted while nothing in it has focus; `false` keeps it until closed. Default: the toaster's. */
  duration?: number | false;
  /** Default: the toaster's. */
  placement?: ToastPlacement;
  action?: ToastAction;
  /** Makes the whole toast a button. */
  onPress?: () => void;
  /** Called once it has gone, with why. */
  onDismiss?: (reason: ToastDismissReason) => void;
  /** Shows a close button. Default `true`. */
  dismissible?: boolean;
  /** A progress bar, 0 to 1 (an upload). */
  progress?: number;
  /** Takes the remote's focus when it shows (a question that needs an answer); Back gives it back. */
  focus?: boolean;
}

/** A toast as the toaster keeps it. */
export interface Toast extends ToastOptions {
  id: string;
  type: ToastType;
  placement: ToastPlacement;
}

export interface ToasterOptions {
  /** Default `"top-right"`. */
  placement?: ToastPlacement;
  /** At most this many on screen per placement; later ones wait. Default 3. */
  max?: number;
  /** Default 5000. */
  duration?: number | false;
}

/** The notifications of an app: show them from anywhere, draw them with a {@link Toaster}. */
export interface ToasterStore {
  /** Shows a toast (a string is its message) and returns its id. */
  show(toast: ToastOptions | string): string;
  info(message: string, options?: ToastOptions): string;
  success(message: string, options?: ToastOptions): string;
  warning(message: string, options?: ToastOptions): string;
  error(message: string, options?: ToastOptions): string;
  /** Changes a toast on screen (its message, its progress); nothing when it has gone. */
  update(id: string, changes: Partial<ToastOptions>): void;
  /** Takes a toast away, or every toast without an id. */
  dismiss(id?: string, reason?: ToastDismissReason): void;
  /** Every toast, on screen and waiting, oldest first. */
  toasts: Accessor<readonly Toast[]>;
  options: ToasterOptions;
}

let ids = 0;

/** Makes a toaster. Call it once, at module level or in the app, and share it. */
export function createToaster(options: ToasterOptions = {}): ToasterStore {
  const [toasts, setToasts] = createSignal<readonly Toast[]>([]);
  // Writes come from anywhere (a fetch's callback, a key handler): settle them as an event would.
  const write = (fn: (list: readonly Toast[]) => readonly Toast[]) => setToasts((list) => fn(list));
  const show = (input: ToastOptions | string): string => {
    const o = typeof input === "string" ? { message: input } : input;
    const id = o.id ?? `toast-${++ids}`;
    const toast: Toast = { ...o, id, type: o.type ?? "neutral", placement: o.placement ?? options.placement ?? "top-right" };
    write((list) => upsertToast(list, toast));
    return id;
  };
  const typed = (type: ToastType) => (message: string, o: ToastOptions = {}) => show({ ...o, message, type });
  const store: ToasterStore = {
    show,
    info: typed("info"),
    success: typed("success"),
    warning: typed("warning"),
    error: typed("error"),
    update(id, changes) {
      write((list) => list.map((t) => (t.id === id ? { ...t, ...changes, id } : t)));
    },
    dismiss(id, reason = "app") {
      const gone = untrack(toasts).filter((t) => id === undefined || t.id === id);
      write((list) => (id === undefined ? [] : removeToast(list, id)));
      for (const t of gone) t.onDismiss?.(reason);
    },
    toasts,
    options,
  };
  return store;
}

/** What a toast's look gets to act on it. */
export interface ToastControl {
  /** Takes it away, as its close button does. */
  dismiss(): void;
  /** Runs its action, then takes it away unless the action returned `false`. */
  act(): void;
  /** Milliseconds left before it goes, live while it counts down; `null` when it stays. */
  left: Accessor<number | null>;
  /** Whether it shows yet (false for one tick, for an entrance). */
  shown: Accessor<boolean>;
}

export interface ToasterProps {
  toaster: ToasterStore;
  /** Draws one toast. */
  render: (toast: Toast, control: ToastControl) => Element;
  /** A stack's width. Default 560. */
  width?: number;
  /** Space between toasts. Default 16. */
  gap?: number;
  /** Space from the stage's edges. Default 48. */
  margin?: number;
  /** Stacking among overlays: above dialogs by default. Default 20. */
  layer?: number;
  /** Its entrance (the `shown` it hands to `render` turns on a tick after it mounts). */
  motion?: Motion;
}

function ToastItem(props: { toast: Toast; store: ToasterStore; host: ToasterProps; returnTo: () => FocusPath | null }): Element {
  const focus = useFocus();
  const tree = useHost();
  const toast = () => props.store.toasts().find((t) => t.id === props.toast.id) ?? props.toast;
  const duration = () => {
    const d = toast().duration ?? props.store.options.duration ?? TOAST_DURATION;
    return d === false ? null : d;
  };
  let clock = startClock(untrack(duration) ?? Infinity, Date.now());
  const [left, setLeft] = createSignal<number | null>(untrack(duration));
  const [shown, setShown] = createSignal(!props.host.motion);
  let node: HostNode | undefined;
  let within = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let tick: ReturnType<typeof setInterval> | undefined;
  const dismiss = (reason: ToastDismissReason) => {
    const back = within ? props.returnTo() : null;
    props.store.dismiss(untrack(toast).id, reason);
    // Gone since (a dialog that was closing as the toast showed): the nearest part still shown.
    if (back)
      microtask(() => {
        const to = focusFallback(tree, back);
        if (to) focus(to);
      });
  };
  const arm = () => {
    clearTimeout(timer);
    const ms = clockLeft(clock, Date.now());
    if (untrack(duration) === null || clock.since === null) return;
    timer = setTimeout(() => dismiss("timeout"), ms);
  };
  // A new duration (an update that ends an upload) starts the count again.
  let counted = untrack(duration);
  arm();
  createEffect(duration, (d) => {
    if (d === counted) return;
    counted = d;
    clock = startClock(d ?? Infinity, Date.now());
    if (within) clock = pauseClock(clock, Date.now());
    setLeft(d);
    arm();
  });
  tick = setInterval(() => {
    if (untrack(duration) !== null) setLeft(clockLeft(clock, Date.now()));
  }, 250);
  if (props.host.motion) setTimeout(() => setShown(true), 16);
  onCleanup(() => {
    clearTimeout(timer);
    clearInterval(tick);
  });
  const control: ToastControl = {
    dismiss: () => dismiss("user"),
    act: () => {
      if (untrack(toast).action?.onPress() !== false) dismiss("user");
    },
    left,
    shown,
  };
  return (
    <FocusScope
      direction="column"
      width={props.host.width ?? 560}
      ref={(n: HostNode) => {
        node = n;
        if (untrack(toast).focus) microtask(() => node && focus(node));
      }}
      onFocusWithin={(on) => {
        within = on;
        const now = Date.now();
        clock = on ? pauseClock(clock, now) : resumeClock(clock, now);
        arm();
      }}
      onKeyDown={(e) => {
        if (!isBackKey(e)) return false;
        dismiss("user");
        return true;
      }}
    >
      {props.host.render(toast(), control)}
    </FocusScope>
  );
}

/**
 * Draws a toaster's notifications: a stack per placement, above the app (and above dialogs), each
 * toast going after its `duration`. They never take focus unless asked (`focus`); the pointer and
 * touch reach their buttons, and a toast with focus in it waits, and closes with Back. Each one is
 * spoken when it shows: errors and warnings at once, the rest after what is being said. Put one
 * `Toaster` in the app, and give it how a toast looks.
 */
export function Toaster(props: ToasterProps): Element {
  const viewport = useViewport();
  const say = useAnnounce();
  const activeNode = useActiveNode();
  const host = useHost();
  const [heights, setHeights] = createSignal<Partial<Record<ToastPlacement, number>>>({});
  // Where focus was before a toast took it (the pointer, `focus`): where it goes back.
  let returnTo: FocusPath | null = null;
  let inside = false;
  const seen = new Set<string>();
  createEffect(
    () => props.toaster.toasts(),
    (list) => {
      if (!inside) {
        const node = activeNode();
        returnTo = node && focusPath(host, node);
      }
      for (const t of list) {
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        const text = toastAnnouncement(t);
        if (text) say(text, { interrupt: toastUrgent(t.type) });
      }
      for (const id of seen) if (!list.some((t) => t.id === id)) seen.delete(id);
    },
  );
  const max = () => props.toaster.options.max ?? 3;
  const width = () => props.width ?? 560;
  const margin = () => props.margin ?? 48;
  const place = (p: ToastPlacement) => {
    const v = viewport();
    const h = heights()[p] ?? 0;
    const x = p.endsWith("left") ? margin() : p.endsWith("right") ? v.width - margin() - width() : Math.round((v.width - width()) / 2);
    const y = p.startsWith("top") ? margin() : v.height - margin() - h;
    return { x, y, height: h };
  };
  return (
    <For each={toastPlacements(props.toaster.toasts())}>
      {(placement) => (
        <Overlay x={place(placement).x} y={place(placement).y} width={width()} height={place(placement).height} layer={props.layer ?? 20}>
          <FocusScope
            direction="column"
            gap={props.gap ?? 16}
            width={width()}
            ref={(n: HostNode) => void passiveNodes.add(n as object)}
            onFocusWithin={(on) => (inside = on)}
            onLayout={(l: HostLayout) => setHeights((h) => ({ ...h, [placement]: l.height }))}
          >
            <For each={visibleToasts(props.toaster.toasts(), placement, max())} keyed={(t: Toast) => t.id}>
              {(toast) => <ToastItem toast={toast()} store={props.toaster} host={props} returnTo={() => returnTo} />}
            </For>
          </FocusScope>
        </Overlay>
      )}
    </For>
  );
}
