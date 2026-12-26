import { createComponent, createMemo, createSignal, merge, omit, onCleanup, untrack, type Element } from "solid-js";
import {
  TOOLTIP_CLOSE_DELAY,
  TOOLTIP_DELAY,
  TOOLTIP_SKIP_DELAY,
  placeAnchored,
  tooltipDelay,
  type Align,
  type DisclosureProps,
  type Placement,
  type Side,
} from "@tv-ui/core/overlay";
import {
  type OmitProps,
  Box,
  FocusScope,
  HostProvider,
  Overlay,
  useActiveNode,
  useAnnounce,
  followNode,
  useHost,
  useViewport,
  type BoxProps,
  type FocusableProps,
  type FocusScopeProps,
  type HostAdapter,
  type HostLayout,
  type HostNode,
  type Motion,
} from "../host";
import { createDisclosure, createPresence, isBackKey, onLayerOpen } from "../overlay";

export interface TooltipProps extends DisclosureProps, OmitProps<FocusScopeProps, "children" | "trap" | "onKeyDown"> {
  /** What it shows. A string is also spoken when it shows, after the trigger's own label. */
  content: Element | string;
  /** The trigger: a button, an icon button, any focusable. */
  children?: Element;
  /** Milliseconds focus rests on the trigger before it shows. Default 500. */
  delay?: number;
  /** Milliseconds it stays after focus leaves. Default 150. */
  closeDelay?: number;
  /** Within this many milliseconds of another tooltip closing, it shows at once. Default 300. */
  skipDelay?: number;
  /** The side of the trigger it shows on. Default `"top"`. */
  side?: Side;
  /** Default `"center"`. */
  align?: Align;
  /** Space between the trigger and the tooltip. Default 12. */
  offset?: number;
  /** Space kept from the stage's edges. Default 24. */
  margin?: number;
  /** The bubble's width. Default 320. */
  width?: number;
  /** The bubble's height. Default: its content's. */
  height?: number;
  /** The bubble's look: fill, radius, padding. */
  bubble?: OmitProps<BoxProps, "children" | "x" | "y" | "width" | "height">;
  /** What is spoken when it shows: default a string `content`; `false` for nothing. */
  announcement?: string | false;
  /** Never shows. */
  disabled?: boolean;
  /**
   * Also shows when a mouse pointer hovers over the trigger (needs the adapter's `desktop`
   * extension). Focus trigger continues to work alongside hover. Default `false`.
   */
  hover?: boolean;
  /** Its fade in and out. Default: none. */
  motion?: Motion;
  /** Called with where it went: the side (after a flip) and where an arrow would point. */
  onPlacement?: (placement: Placement) => void;
}

// When the last tooltip closed, for every tooltip: moving along a row of triggers skips the wait.
let lastClosedAt = -Infinity;

/**
 * An unstyled tooltip: a short hint next to its trigger once focus has rested on it (`delay`), by the
 * remote, a click or a tap (hovering alone does not move focus, so it does not show it). It goes when focus
 * leaves, and on Back or Escape. It never takes focus and lets the pointer through. Moving to the
 * next trigger soon after shows that one's at once.
 */
export function Tooltip(props: TooltipProps): Element {
  const host = useHost();
  const viewport = useViewport();
  const say = useAnnounce();
  const activeNode = useActiveNode();
  const disclosure = createDisclosure(props);
  let instant = false;
  const presence = createPresence(disclosure.open, () => (instant ? 0 : (props.motion?.duration ?? 0)));
  // The trigger, followed in every frame while the tooltip shows; it goes once the trigger is out of view.
  const [target, setTarget] = createSignal<HostNode | undefined>();
  const followed = createMemo(() => (presence.mounted() ? followNode(host, target(), () => dismiss()) : null));
  const anchor = () => followed()?.() ?? { x: 0, y: 0, width: 0, height: 0 };
  const [height, setHeight] = createSignal(0);
  let node: HostNode | undefined;
  let hoverTarget: HostNode | undefined;
  let focusedWithin = false;
  let hoveredWithin = false;
  let suppressed = false;
  let ignoreNextFocus = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: "show" | "hide" | null = null;

  const show = () => {
    pending = null;
    if (props.disabled || suppressed || untrack(disclosure.open)) return;
    instant = false;
    // The hovered or focused trigger, else the whole of what it wraps.
    const at = (hoveredWithin ? hoverTarget : undefined) ?? activeNode() ?? node;
    if (at) setTarget(() => at);
    disclosure.set(true);
    const text = props.announcement ?? (typeof props.content === "string" ? props.content : undefined);
    if (text) say(text);
  };
  const hide = (recordClose = true) => {
    pending = null;
    if (!untrack(disclosure.open)) return;
    if (recordClose) lastClosedAt = Date.now();
    disclosure.set(false, "close");
  };
  // Cancel any pending show/hide timer and hide at once (no closeDelay, no fade-out linger, no
  // skipDelay carry-over). Keeps the tooltip suppressed while the current focus/hover persists so
  // clicking a toggle button that keeps focus (including deferred focus callbacks from that click)
  // does not immediately pop the tooltip back open; a fresh focus-in or hover-in clears suppression.
  const dismiss = (clearHover = false, fromPress = false) => {
    clearTimeout(timer);
    pending = null;
    suppressed = true;
    ignoreNextFocus = fromPress && !focusedWithin;
    if (clearHover) {
      hoveredWithin = false;
      hoverTarget = undefined;
    }
    if (!untrack(disclosure.open)) return;
    instant = true;
    hide(false);
  };
  const stopLayer = onLayerOpen(() => dismiss(true));
  onCleanup(() => {
    clearTimeout(timer);
    stopLayer();
  });
  const schedule = (kind: "show" | "hide", fn: () => void, ms: number) => {
    clearTimeout(timer);
    if (ms <= 0) {
      pending = null;
      fn();
    } else {
      pending = kind;
      timer = setTimeout(fn, ms);
    }
  };
  const syncOpen = (active: boolean) => {
    if (active) {
      if (untrack(disclosure.open)) {
        if (pending === "hide") {
          clearTimeout(timer);
          pending = null;
        }
        return;
      }
      if (pending === "show") return;
      schedule("show", show, tooltipDelay(Date.now(), lastClosedAt, props.delay ?? TOOLTIP_DELAY, props.skipDelay ?? TOOLTIP_SKIP_DELAY));
    } else if (untrack(disclosure.open)) {
      if (pending === "hide") return;
      instant = false;
      // Counts as closed from now: the next trigger's shows at once.
      lastClosedAt = Date.now();
      schedule("hide", hide, props.closeDelay ?? TOOLTIP_CLOSE_DELAY);
    } else {
      clearTimeout(timer);
      pending = null;
    }
  };
  // Wrap interactive triggers (`onPress`) so activating a button dismisses the tooltip immediately;
  // plain focusables without `onPress` (e.g. touch tap-to-peek) keep showing the tooltip on focus.
  const triggerHost: HostAdapter = {
    ...host,
    Focusable(fProps: FocusableProps): Element {
      if (!untrack(() => fProps.onPress)) return createComponent(host.Focusable, fProps);
      return createComponent(
        host.Focusable,
        merge(fProps, {
          onPress() {
            dismiss(false, true);
            fProps.onPress?.();
          },
        }),
      );
    },
  };
  const onFocusWithin = (on: boolean) => {
    props.onFocusWithin?.(on);
    const entered = on && !focusedWithin;
    focusedWithin = on;
    if (entered) {
      // Ignore the deferred focus-in delivered for the same trigger that was just pressed.
      if (ignoreNextFocus) ignoreNextFocus = false;
      else suppressed = false;
    } else if (!on) {
      ignoreNextFocus = false;
      if (!hoveredWithin) suppressed = false;
    }
    syncOpen(!suppressed && (focusedWithin || (!!props.hover && hoveredWithin)));
  };
  const onHoverWithin = (on: boolean, target?: HostNode) => {
    props.onHoverWithin?.(on, target);
    if (!props.hover) return;
    const entered = on && !hoveredWithin;
    hoveredWithin = on;
    hoverTarget = on ? target : undefined;
    if (entered) {
      suppressed = false;
      ignoreNextFocus = false;
    } else if (!focusedWithin && !hoveredWithin) {
      suppressed = false;
    }
    syncOpen(!suppressed && (focusedWithin || hoveredWithin));
  };

  const placement = createMemo(() => {
    const v = viewport();
    const size = { width: props.width ?? 320, height: props.height ?? height() };
    return {
      ...placeAnchored({
        anchor: anchor(),
        size,
        side: props.side ?? "top",
        align: props.align ?? "center",
        offset: props.offset ?? 12,
        boundary: { x: 0, y: 0, width: v.width, height: v.height },
        margin: props.margin ?? 24,
      }),
      ...size,
    };
  });
  const rest = omit(
    props,
    "open",
    "defaultOpen",
    "onOpenChange",
    "content",
    "children",
    "delay",
    "closeDelay",
    "skipDelay",
    "side",
    "align",
    "offset",
    "margin",
    "width",
    "height",
    "bubble",
    "announcement",
    "disabled",
    "hover",
    "motion",
    "onPlacement",
    "onFocusWithin",
    "onHoverWithin",
    "ref",
  );
  const motion = () => props.motion ?? { duration: 0 };
  return (
    <FocusScope
      direction="row"
      {...rest}
      ref={(n: HostNode) => {
        node = n;
        if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(n);
      }}
      onFocusWithin={onFocusWithin}
      onHoverWithin={onHoverWithin}
      onKeyDown={(e) => {
        if (!untrack(disclosure.open) || !isBackKey(e)) return false;
        dismiss();
        return true;
      }}
    >
      <HostProvider adapter={triggerHost}>{props.children}</HostProvider>
      {presence.mounted() && (
        <Overlay x={placement().x} y={placement().y} width={placement().width} height={placement().height} layer={10} inert>
          <Box
            direction="column"
            align="start"
            {...props.bubble}
            width={placement().width}
            height={props.height}
            alpha={!props.motion || presence.shown() ? 1 : 0}
            transition={props.motion ? { alpha: motion(), ...props.bubble?.transition } : props.bubble?.transition}
            onLayout={(l: HostLayout) => {
              setHeight(l.height);
              props.onPlacement?.(untrack(placement));
            }}
          >
            {props.content}
          </Box>
        </Overlay>
      )}
    </FocusScope>
  );
}
