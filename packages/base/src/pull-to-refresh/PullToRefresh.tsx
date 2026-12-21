// Pull to refresh: a box around a page that a finger (or a mouse's drag) pulls down from its top. An
// indicator comes in above the page and follows the pull, held back as a rubber band; let go past the
// threshold, `onRefresh` runs and the page stays held at the indicator's height until its promise
// settles, then springs back. The pull comes from the adapter's opt-in `pullToRefresh` extension
// (`HostAdapter.pullTarget`); the arithmetic and the state are core's (`@tv-ui/core/pull-to-refresh`).
// Opt-in: `@tv-ui/base/pull-to-refresh`; an app without it carries none of it.
import { Show, createEffect, createSignal, omit, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import { createPullToRefresh, type PullPhase } from "@tv-ui/core/pull-to-refresh";
import { Box, animationFrames, useAnnounce, useHost, useViewport, type BoxProps, type BoxStyle, type HostNode, type OmitProps } from "../host";
import { useReducedMotion } from "../motion";
import { DotRing } from "../spinner/DotRing";
import { Spinner } from "../spinner";

export type { PullPhase } from "@tv-ui/core/pull-to-refresh";

/** What the indicator says in each phase. */
export interface PullToRefreshLabels {
  /** While the pull is short of the threshold. Default `"Pull to refresh"`. */
  pull?: string;
  /** While the pull is past the threshold: let go to refresh. Default `"Release to refresh"`. */
  release?: string;
  /** While the app refreshes; also announced when it begins. Default `"Refreshing…"`. */
  refreshing?: string;
}

/** The labels in English: what the indicator says when an app gives none. */
export const PULL_TO_REFRESH_LABELS: Required<PullToRefreshLabels> = { pull: "Pull to refresh", release: "Release to refresh", refreshing: "Refreshing…" };

/** Where a pull is, for an indicator of the app's own. Each is reactive. */
export interface PullToRefreshState {
  /** The phase: `idle`, `pull`, `armed` (let go to refresh), `refreshing` or `settle` (springing back). */
  phase: Accessor<PullPhase>;
  /** How far down the page shows, in pixels. */
  shown: Accessor<number>;
  /** How far the pull is toward the threshold, from 0 to 1. */
  progress: Accessor<number>;
  /** The label for the phase now (`labels`, else English). */
  label: Accessor<string>;
  /** The indicator's height: where the page is held while it refreshes. */
  height: Accessor<number>;
  /** The indicator's width: the box's. */
  width: Accessor<number>;
}

/** What `control` gives the app: a refresh from a key of its own (a remote has no pull). */
export interface PullToRefreshControl {
  /** Shows the indicator, runs `onRefresh` and holds the page until it is done, as a pull let go past the threshold does. */
  refresh(): void;
}

export interface PullToRefreshProps extends OmitProps<BoxProps, "children"> {
  /** The page: a vertical `List` (or any content) that the pull moves down. */
  children?: Element;
  /**
   * Called when a pull is let go past the threshold (or on `control`'s `refresh()`). Return a promise:
   * the page stays held at the indicator's height, its spinner turning, until it settles.
   */
  onRefresh?: () => unknown;
  /**
   * Whether the app is refreshing, when it says so itself: `true` shows the indicator held (a refresh
   * the app began), `false` lets it spring back once `onRefresh`'s promise, if any, has settled too.
   */
  refreshing?: boolean;
  /** How far the page must be pulled for a release to refresh, in pixels. Default `indicatorHeight`. */
  threshold?: number;
  /** The most the page goes down, in pixels. Default 2.5 times the threshold (`PULL_MAX`). */
  maxPull?: number;
  /** The indicator's height: where the page is held while it refreshes. Default 96. */
  indicatorHeight?: number;
  /** No pull begins (a refresh the app asks for still shows). */
  disabled?: boolean;
  /** Draws the indicator in place of the default dots (it fills a box `indicatorHeight` tall above the page). */
  indicator?: (state: PullToRefreshState) => Element;
  /** What the indicator says, read where it is drawn (a language switch changes it in place). */
  labels?: PullToRefreshLabels;
  /** Look of the default indicator's dots (their color). */
  dot?: BoxStyle;
  /** The default indicator's ring size. Default `indicatorHeight / 2`. */
  dotRingSize?: number;
  /** Called with each new phase. */
  onPhaseChange?: (phase: PullPhase) => void;
  /** Gives the app {@link PullToRefreshControl}. Read once. */
  control?: (control: PullToRefreshControl) => void;
}

/** Dots on the ring the default indicator lights, one by one as the pull nears the threshold. */
const DOTS = 8;

export interface PullToRefreshDotsProps {
  /** The pull, from {@link PullToRefreshProps.indicator}. */
  state: PullToRefreshState;
  /** The ring's width and height. */
  size: number;
  /** Look of each dot (its color). */
  dot?: BoxStyle;
}

/**
 * The default indicator's ring: its dots light one by one as the pull nears the threshold (all lit:
 * let go to refresh), and chase each other, as a spinner's, while the app refreshes.
 */
export function PullToRefreshDots(props: PullToRefreshDotsProps): Element {
  return (
    <Show
      when={props.state.phase() === "refreshing"}
      fallback={<DotRing size={props.size} count={DOTS} dot={props.size / 6} fill={props.dot} alpha={(i) => (i < props.state.progress() * DOTS ? 1 : 0.2)} />}
    >
      <Spinner size={props.size} dot={props.dot} />
    </Show>
  );
}

/**
 * An unstyled pull to refresh around a page: a finger (or a mouse's drag, with the adapter's
 * `pullToRefresh` extension) that pulls the page down from its top brings an indicator in above it,
 * and a release past the threshold calls `onRefresh`. It takes no focus and no key: on a TV it is
 * inert, and `control`'s `refresh()` refreshes from a key of the app's own.
 */
export function PullToRefresh(props: PullToRefreshProps): Element {
  const host = useHost();
  const viewport = useViewport();
  const reduced = useReducedMotion();
  const say = useAnnounce();
  const rest = omit(
    props,
    "children",
    "onRefresh",
    "refreshing",
    "threshold",
    "maxPull",
    "indicatorHeight",
    "disabled",
    "indicator",
    "labels",
    "dot",
    "dotRingSize",
    "onPhaseChange",
    "control",
    "ref",
    "width",
    "height",
  );
  const width = () => props.width ?? viewport().width;
  const height = () => props.height ?? viewport().height;
  const hold = () => props.indicatorHeight ?? 96;
  const threshold = () => props.threshold ?? hold();
  // Written from the pointer and the frames, which may come inside an owned scope (a press on a press).
  const [phase, setPhase] = createSignal<PullPhase>("idle", { ownedWrite: true });
  const [shown, setShown] = createSignal(0, { ownedWrite: true });
  let last: PullPhase = "idle";
  // Refreshes `onRefresh` began whose promise has not settled.
  let pending = 0;
  const busy = () => pending > 0 || untrack(() => props.refreshing) === true;
  const m = createPullToRefresh({
    threshold,
    max: () => props.maxPull ?? threshold() * 2.5,
    hold,
    frames: (callback) => (host.frames ? host.frames(callback) : animationFrames(callback)),
    reduced,
    change(to, next) {
      setShown(to);
      // The phase last set: a signal reads its new value only once the update is flushed.
      if (next !== last) {
        last = next;
        setPhase(next);
        props.onPhaseChange?.(next);
        if (next === "refreshing") say(label("refreshing"));
      }
    },
    start() {
      const result = untrack(() => props.onRefresh?.()) as PromiseLike<unknown> | undefined;
      if (!result || typeof result.then !== "function") return;
      pending++;
      const done = () => {
        pending--;
        m.update();
      };
      result.then(done, done);
    },
    busy,
  });
  onCleanup(() => m.dispose());
  createEffect(
    () => props.refreshing,
    () => m.update(),
  );
  untrack(() => props.control)?.({ refresh: () => m.refresh() });

  const label = (key: keyof PullToRefreshLabels) => props.labels?.[key] ?? PULL_TO_REFRESH_LABELS[key];
  const state: PullToRefreshState = {
    phase,
    shown,
    progress: () => Math.min(1, shown() / Math.max(1, threshold())),
    label: () => label(phase() === "armed" ? "release" : phase() === "refreshing" ? "refreshing" : "pull"),
    height: hold,
    width,
  };

  let end: (() => void) | undefined;
  onCleanup(() => end?.());
  const target = (node: HostNode) => {
    end?.();
    end = host.pullTarget?.(node, {
      onPullStart: () => !props.disabled && m.begin(),
      onPullMove: (pull) => m.move(pull),
      onPullEnd: (canceled) => m.end(canceled),
    });
  };

  const indicator = () =>
    props.indicator ? (
      props.indicator(state)
    ) : (
      <Box width={width()} height={hold()} direction="row" justify="center" align="center">
        <PullToRefreshDots state={state} size={props.dotRingSize ?? Math.round(hold() / 2)} dot={props.dot} />
      </Box>
    );

  return (
    <Box
      {...rest}
      ref={(node: HostNode) => {
        target(node);
        (props.ref as ((node: HostNode) => void) | undefined)?.(node);
      }}
      width={width()}
      height={height()}
      clip
    >
      <Box y={shown() - hold()} width={width()} height={hold()} alpha={phase() === "idle" ? 0 : 1}>
        {indicator()}
      </Box>
      <Box y={shown()} width={width()} height={height()}>
        {props.children}
      </Box>
    </Box>
  );
}
