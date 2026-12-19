// The sliding indicator of a tab bar: one box behind the tabs that moves (its place and width) from the
// tab that was selected to the new one. Opt-in: `indicator={tabsIndicator()}` from
// `@tv-ui/base/tabs/indicator`; a bar without it draws each tab's selected look itself and ships none of this.
import { createEffect, createMemo, createSignal, onSettled, untrack, type Element } from "solid-js";
import { easingToFunction } from "@tv-ui/core";
import { Box, useHost, type HostLayout, type HostNode, type Motion } from "../../host";
import { useReducedMotion } from "../../motion";
import type { TabsIndicatorFeature, TabsIndicatorLook, TabsIndicatorSlot } from "../Tabs";

export type { TabsIndicatorFeature, TabsIndicatorHooks, TabsIndicatorLook, TabsIndicatorSlot } from "../Tabs";

/** The look of the indicator; each option given wins over what a styled Tabs asks for. */
export type TabsIndicatorOptions = TabsIndicatorLook;

const SLIDE: Motion = { duration: 200, easing: "ease-out" };

/**
 * A sliding indicator for Tabs' `indicator` prop. The selected tab's look (a fill, an underline, a
 * border) is drawn once, behind the tabs, and slides with its width to the newly selected tab over
 * `motion` (the theme's motion under a styled Tabs), so the eye follows the selection instead of
 * seeing it jump. A tab's label takes the selected ink as the indicator covers half of it, and gives it
 * back as the indicator leaves half of it, so it never shows in the selected ink off the fill. The
 * indicator lies in the list's content: in a bar that scrolls its tabs it scrolls with them, and a tab
 * selected out of view (a value set by the app) is scrolled into view as the indicator slides there,
 * with the adapter's `focusScope`, `reveal` and `scroll` extensions (on in `@tv-ui/app`'s starts); the
 * focus stays where it is. It moves one box by its place and size, and lays nothing out
 * again around it. The focus look stays the tab's own (its fill or its outer ring), drawn above the
 * indicator. The first place shows at once, and under reduced motion every move does.
 */
export function tabsIndicator(options: TabsIndicatorOptions = {}): TabsIndicatorFeature {
  return (slot) => <Indicator slot={slot} options={options} />;
}

type Rect = HostLayout;

/** The part of `[a, b]` that `[l, r]` covers, 0 to 1. */
const cover = (l: number, r: number, a: number, b: number) => (b > a ? Math.max(0, Math.min(r, b) - Math.max(l, a)) / (b - a) : l <= a && r >= b ? 1 : 0);

/** Where `f`, monotone from `f(0)` to `f(1)`, crosses `level`: by bisection. */
function cross(f: (t: number) => number, level: number): number {
  const up = f(1) >= f(0);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) >= level === up) hi = mid;
    else lo = mid;
  }
  return hi;
}

function Indicator(props: { slot: TabsIndicatorSlot; options: TabsIndicatorOptions }): Element {
  const slot = props.slot;
  const o = props.options;
  const host = useHost();
  const reduced = useReducedMotion();
  const vertical = () => slot.bar.orientation === "vertical";
  // Each tab's place in the list's content: its box's place in the list, plus its own in that box.
  const [boxes, setBoxes] = createSignal<Record<string, Rect>>({});
  const [own, setOwn] = createSignal<Record<string, Rect>>({});
  const places = createMemo(() => {
    const all: Record<string, Rect> = {};
    const b = boxes();
    const t = own();
    for (const v in t) if (b[v]) all[v] = { x: b[v].x + t[v].x, y: b[v].y + t[v].y, width: t[v].width, height: t[v].height };
    return all;
  });
  const nodes: Record<string, HostNode> = {};
  const look = () => slot.look?.() ?? {};
  const placeOf = (value: string | undefined): Rect | undefined => {
    const tab = value === undefined ? undefined : places()[value];
    if (!tab) return undefined;
    const place = o.place ?? look().place;
    return place ? place(tab) : tab;
  };
  const target = () => placeOf(slot.value());
  // The place, kept while no tab is selected.
  const shown = createMemo<Rect | undefined>((before) => target() ?? before);
  // The first place shows at once; the motion is set a moment later, before any move: a renderer may
  // apply a new place before a new transition, so a motion set with the move would jump.
  const [slides, setSlides] = createSignal(false);
  createEffect(
    () => !!shown(),
    (on) => void (on && setTimeout(() => setSlides(true))),
  );
  const motion = (): Motion => (!slides() || reduced() ? { duration: 0 } : (o.motion ?? look().motion ?? SLIDE));

  // The labels in the selected ink while the indicator slides (`null`: the selected tab's alone). Each
  // turns when the indicator covers half its label, or leaves half of it: a time worked out once per
  // move from the motion's curve, so nothing runs per frame.
  const [ink, setInk] = createSignal<Record<string, true> | null>(null);
  let timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  onSettled(() => stop);
  // The move under way: where the indicator is at a time, since a new move starts from there (once it
  // rests, from the tab's place, which a later layout may have changed).
  let move: { from: Rect; to: Rect; start: number; duration: number; ease: (t: number) => number } | undefined;
  const at = (now: number): Rect | undefined => {
    const t = move && move.duration > 0 ? (now - move.start) / move.duration : 1;
    if (!move || t >= 1) return undefined;
    const p = move.ease(t);
    const { from, to } = move;
    const mix = (a: number, b: number) => a + (b - a) * p;
    return { x: mix(from.x, to.x), y: mix(from.y, to.y), width: mix(from.width, to.width), height: mix(from.height, to.height) };
  };
  // A tab selected out of the list's view (by the app) is scrolled into it, along with the slide.
  const reveal = (value: string | undefined, m: Motion) => {
    const node = value === undefined ? undefined : nodes[value];
    const tab = value === undefined ? undefined : untrack(places)[value];
    const list = node && host.parentNode?.(node);
    if (!node || !tab || !list || !host.scroll || !host.view || !host.listState) return;
    const orientation = vertical() ? "vertical" : "horizontal";
    const view = host.view(node, orientation);
    const state = host.listState(list);
    if (!state) return;
    const length = vertical() ? tab.height : tab.width;
    const by = view.start > 0 ? -view.start : view.end < length ? length - view.end : 0;
    if (by === 0) return;
    host.scroll.scrollTo(list, orientation, Math.max(0, Math.min(state.max, state.offset + by)), m.duration > 0);
  };

  createEffect(
    () => slot.value(),
    (value, before) => {
      const to = untrack(target);
      const m = untrack(motion);
      const now = Date.now();
      // From where it is now (a move under way), else from the tab that was selected.
      const from = at(now) ?? untrack(() => placeOf(before));
      const covered = untrack(ink) ?? (before === undefined ? {} : { [before]: true as const });
      stop();
      reveal(value, m);
      if (!to || !from || m.duration <= 0 || value === undefined) {
        move = undefined;
        setInk(null);
        return;
      }
      const ease = easingToFunction(m.easing ?? "ease-out");
      move = { from, to, start: now, duration: m.duration, ease };
      const next: Record<string, true> = { ...covered };
      const axis = vertical() ? (["y", "height"] as const) : (["x", "width"] as const);
      const share = (label: Rect, p: number) => {
        const l = from[axis[0]] + (to[axis[0]] - from[axis[0]]) * p;
        const r = l + from[axis[1]] + (to[axis[1]] - from[axis[1]]) * p;
        return cover(l, r, label[axis[0]], label[axis[0]] + label[axis[1]]);
      };
      for (const v of Object.keys({ ...covered, [value]: true })) {
        const label = untrack(() => placeOf(v));
        const want = v === value;
        if (!label || share(label, 0) >= 0.5 === want) {
          if (want) next[v] = true;
          else delete next[v];
          continue;
        }
        // The progress at which the indicator covers half the label, then the time the curve reaches it.
        const p = cross((q) => share(label, q), 0.5);
        const t = cross(ease, p);
        timers.push(
          setTimeout(() => {
            const all = { ...ink() };
            if (want) all[v] = true;
            else delete all[v];
            setInk(all);
          }, t * m.duration),
        );
      }
      setInk(next);
      // Once it rests, the selected tab's label alone is in the selected ink.
      timers.push(setTimeout(() => setInk(null), m.duration + 16));
    },
  );

  // The indicator, in the box around the first tab, at that box's start: it lies under every tab and
  // scrolls with them. Its place is the selected tab's in the list, less that box's.
  const indicator = (first: string) => (
    <Box width={0} height={0}>
      <Box
        x={(shown()?.x ?? 0) - (boxes()[first]?.x ?? 0)}
        y={(shown()?.y ?? 0) - (boxes()[first]?.y ?? 0)}
        width={shown()?.width ?? 0}
        height={shown()?.height ?? 0}
        color={o.color ?? look().color ?? "#00000000"}
        radius={o.radius ?? look().radius}
        border={o.border ?? look().border}
        alpha={target() ? 1 : 0}
        transition={{ x: motion(), y: motion(), width: motion(), height: motion() }}
      />
    </Box>
  );
  const bar = slot.bar;
  return (
    <Box direction="row" x={bar.x} y={bar.y} width={bar.width} height={bar.height} grow={bar.grow} color={bar.color} radius={bar.radius} clip={bar.clip}>
      {slot.list({
        tab: (value, layout) => setOwn((all) => ({ ...all, [value]: layout })),
        covered: (value) => {
          const all = ink();
          return all ? !!all[value] : slot.value() === value;
        },
        // A row that fits the tab (the indicator's box takes no room in it): the list places it as it
        // would the tab, and moves the arrows past it with a disabled tab (`skipFocus` under @solidtv/solid).
        wrap: (tab, item, state) => (
          <Box
            direction="row"
            ref={(node: HostNode) => void (nodes[item.value] = node)}
            onLayout={(layout) => setBoxes((all) => ({ ...all, [item.value]: layout }))}
            {...({
              get skipFocus() {
                return state().disabled;
              },
            } as object)}
          >
            {state().index === 0 && indicator(item.value)}
            {tab}
          </Box>
        ),
      })}
    </Box>
  );
}
