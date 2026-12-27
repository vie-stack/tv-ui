// The arrows by what is drawn: each goes to what stands in line on its side, else to the nearest thing
// further that way, the opposite one comes back, text is scrolled past by steps and a page's first and last
// things bring its very ends. The rules are `arrowKeys` in @tv-ui/base; this gives it @solidtv/solid's nodes.
// It runs once per key and never per frame.
// Opt-in: `createRendererWith([focusScope, arrows], options, target)`, from `@tv-ui/adapter-solidtv/arrows`
// (`@tv-ui/app`'s start turns it on). It applies `reveal`. Without it the arrows move along each list, in order.
import { runWithOwner } from "solid-js";
import { Config, ElementNode, activeElement } from "@solidtv/solid";
import { globalScope, type ScrollMargin } from "@tv-ui/core";
import { arrowKeys, keepInView, showsFocus, watchKeyHold, type ArrowPlatform, type FocusableProps, type HostAdapterExtension, type HostNode } from "@tv-ui/base";
import { AXIS, OWN, SCOPE } from "./held-edge";
import { OVERLAY_Z } from "./layer";
import { appSelected, listHooks, ownerLists } from "./list-hooks";
import { pressTarget } from "./press";
import { restList, restingOffset, reveal } from "./reveal";
import { toHostKey, type KeyLike } from "./text";
import { axisOf, fixedSlot, goingTo, heldBy, isList, orientationOf, placeOf, restingMetrics, restOf, sizeOf } from "./view";

type Handler = (this: ElementNode, ...args: unknown[]) => unknown;
type Listed = ElementNode & { [AXIS]?: string; [OWN]?: Record<string, Handler | undefined>; onKeyPress?: Handler & { [SCOPE]?: () => boolean }; enter?: string; wrap?: boolean; scrollMargin?: unknown };

/** Whether the adapter's `scroll` moves the lists too. */
let scrolls = false;
/** The key being handled, as the focus manager gave it, for the handlers further up. */
let key: { event: unknown; name: string } | undefined;

/** Whether an arrow moves `list` by itself: @solidtv/solid's virtual row or column, or a list that wraps. */
const own = (list: Listed, held = false) => isList(list) && (!list[AXIS] || (!!list.wrap && !held));
const press = (list: Listed, node: ElementNode) => ((list as unknown as Record<string, Handler | undefined>)["on" + key!.name]?.call(list, key!.event, list, node, key!.name)) === true;

const pointerOnly = (node: HostNode) => !!(pressTarget(node as ElementNode)?.props as { skipFocus?: boolean } | undefined)?.skipFocus;

const platform: ArrowPlatform = {
  parent: (node) => (node as ElementNode).parent,
  children: (node) => (node as ElementNode).children.filter((child) => child instanceof ElementNode) as unknown as HostNode[],
  out: (node) => {
    const n = node as ElementNode;
    // A disabled control, an inert overlay (`skipFocus` on the node), or a control only the pointer presses (the prop).
    return !!n.skipFocus || !!n.hidden || (n.alpha === 0 && !!(n.width || n.height)) || pointerOnly(node);
  },
  focusable: (node) => !!pressTarget(node as ElementNode) || (!!(node as ElementNode).onEnter && !isList(node as ElementNode)),
  mute: (node) => {
    const target = pressTarget(node as ElementNode);
    return !!target && !!((node as ElementNode).width || (node as ElementNode).height) && !showsFocus(target.props as FocusableProps);
  },
  vertical: (node) => (isList(node as ElementNode) ? orientationOf(node as ElementNode) === "vertical" : undefined),
  own: (node, held) => own(node as Listed, held),
  step: (node) => press(node as Listed, activeElement() as ElementNode),
  chosen: (node) => {
    const list = node as Listed;
    const slot = fixedSlot(list);
    if (own(list) || (slot === null && (!appSelected.has(list) || list.enter === "place"))) return undefined;
    if (slot !== null) {
      // At its fixed place: the child it remembers, or, once the pointer took that one out of view, the one that shows there.
      const o = orientationOf(list);
      const m = restingMetrics(list, o);
      const kids = list.children as ElementNode[];
      const start = (n: ElementNode) => (n[axisOf(o)] as number) || 0;
      const kept = kids[Math.max(0, list.selected || 0)];
      if (!kept || (start(kept) >= m.offset - 1 && start(kept) + ((kept[sizeOf(o)] as number) || 0) <= m.offset + m.viewport + 1)) return kept as unknown as HostNode;
      const at = m.offset + start(kids[Math.min(slot, kids.length - 1)]!);
      return kids.reduce((a, b) => (Math.abs(start(b) - at) < Math.abs(start(a) - at) ? b : a)) as unknown as HostNode;
    }
    return list.children[Math.max(0, list.selected || 0)] as HostNode | undefined;
  },
  scope: (node) => {
    const trap = (node as Listed).onKeyPress?.[SCOPE];
    return trap && (trap() ? "trap" : "open");
  },
  overlay: (node) => ((node as ElementNode).zIndex ?? 0) >= OVERLAY_Z && !(node as ElementNode).parent?.parent,
  box: (node) => {
    const n = node as ElementNode;
    return { x: goingTo(n, "horizontal"), y: goingTo(n, "vertical"), width: (n.width as number) || 0, height: (n.height as number) || 0 };
  },
  clips: (node) => !!(node as ElementNode).clipping,
  stage: () => {
    const root = (activeElement()?.lng as { stage?: { root?: { w: number; h: number } } } | undefined)?.stage?.root;
    return { width: root?.w ?? 1920, height: root?.h ?? 1080 };
  },
  view: (node) => {
    const list = node as Listed;
    const o = orientationOf(list);
    // One its owner moves: a dialog's body is read through the adapter's `scroll`; a row that never scrolls stays.
    if (own(list) || (ownerLists.has(list) && !(scrolls && o === "vertical"))) return null;
    const m = restingMetrics(list, o);
    const max = m.content - m.viewport;
    if (max < 1) return null;
    // One whose box holds all its rows, in a list along its axis, is that list's to scroll.
    for (let n = list.parent; n; n = n.parent)
      if (isList(n) && orientationOf(n) === o) {
        if (heldBy(list, n, o)) return null;
        break;
      }
    const placed = fixedSlot(list) !== null || (list.scrollMargin as ScrollMargin | undefined)?.align === "center" || list.scroll === "center" || list.scroll === "always";
    // Where it is going, as every place here: `listView` tells where the box around it is drawn now.
    const origin = (list.parent ? placeOf(list.parent, o) : 0) + restOf(list, o);
    return { at: m.offset, max: Math.max(max, m.offset), origin, length: m.viewport, placed };
  },
  scrollTo: (node, offset) => restList(node as ElementNode, orientationOf(node as ElementNode), offset),
  focus: (node, from) => {
    const to = node as ElementNode;
    const moved: [list: Listed, child: ElementNode, index: number, last: number][] = [];
    for (let child = to, list = to.parent as Listed | undefined; list; child = list, list = list.parent as Listed | undefined) {
      if (!isList(list)) continue;
      const index = list.children.indexOf(child);
      const last = list.selected || 0;
      if (index < 0 || index === last) continue;
      list.selected = index;
      moved.push([list, child, index, last]);
    }
    // The focus first, then the lists hear it: the order of @solidtv/solid's own navigation.
    to.setFocus();
    for (const [list, child, index, last] of moved) {
      const o = orientationOf(list);
      const eased = list as { transitionDown?: ElementNode["transition"]; transitionRight?: ElementNode["transition"] };
      list.transition ??= o === "vertical" ? eased.transitionDown : eased.transitionRight;
      // One step along it scrolls as its own arrows do. A list the arrow enters, or one it goes on in past
      // something with nothing to focus, hears which child it is (no scroll: the child it had last is the same).
      const holds = within(list, from as ElementNode);
      // A list never placed has no place of its own to scroll from.
      (list as { x?: number; y?: number })[axisOf(o)] ??= 0;
      const step = holds && Math.abs(index - last) === 1;
      (list.onSelectedChanged as Handler | undefined)?.call(list, index, list, child, step ? last : index);
      if (!holds || step || fixedSlot(list) !== null || (list.scroll ?? "auto") !== "auto") continue;
      const m = restingMetrics(list, o);
      const start = (n: ElementNode) => (n[axisOf(o)] as number) || 0;
      restList(list, o, Math.max(0, Math.min(m.content - m.viewport, start(child) - start(list.children[0] as ElementNode))));
    }
  },
  reveal: (node) => {
    for (let child = node as ElementNode, list = child.parent; list; child = list, list = list.parent) {
      const next = isList(list) ? restingOffset(list, child) : null;
      if (next !== null) restList(list, orientationOf(list), next);
    }
  },
  ask: (node) => {
    const n = node as Listed;
    const arrow = "on" + key!.name;
    const handlers = n[AXIS] ? n[OWN] : isList(n) ? undefined : (n as unknown as Record<string, Handler | undefined>);
    if (handlers?.[arrow]?.call(n, key!.event, n, activeElement(), key!.name) === true) return true;
    return n.onKeyPress?.call(n, key!.event, key!.name, n, activeElement()) === true;
  },
};
const keys = arrowKeys(platform);

const within = (outer: ElementNode, node: ElementNode) => {
  for (let n: ElementNode | undefined = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

/** Turns on the arrows by what is drawn. It applies `reveal` too. */
export const arrows: HostAdapterExtension = (adapter) => {
  scrolls = !!adapter.scroll;
  const base = reveal(adapter);
  const host = {
    ...base,
    drawnArrows: true,
    passedBy: (node: HostNode) => pointerOnly(node) || platform.mute(node),
    // A page with no list hears whether a key is held too (a List starts that by itself).
    Focusable: (props: FocusableProps) => {
      watchKeyHold(globalScope.window);
      return base.Focusable(props);
    },
  };
  // One whose focus look the pointer took off (`focusVisible`) stays where it shows.
  const note = keepInView(host, platform, () => {
    const node = activeElement() as ElementNode | undefined;
    return node?.states.has(Config.focusStateKey) ? node : null;
  });
  listHooks.key = (node, event, name) => {
    // A handler further up is asked by the walk itself, never walks again.
    if (key || node !== activeElement() || !event) return false;
    key = { event, name: name ?? "" };
    try {
      return runWithOwner(null, () => keys(toHostKey(event as KeyLike), node)) as boolean;
    } finally {
      key = undefined;
      note();
    }
  };
  return host;
};
