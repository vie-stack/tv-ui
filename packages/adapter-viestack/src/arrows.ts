// The arrows by what is drawn: each goes to what stands in line on its side, else to the nearest thing
// further that way, the opposite one comes back, text is scrolled past by steps and a page's first and last
// things bring its very ends. The rules are `arrowKeys` in @tv-ui/base; this gives it the renderer's nodes.
// It runs once per key and never per frame.
// Opt-in: `render(app, renderer, { extensions: [focusScope, arrows] })`, from `@tv-ui/adapter-viestack/arrows`
// (`@tv-ui/app`'s start turns it on). It applies `reveal`. Without it the arrows move along each list, in order.
import type { Node } from "@js-stack/renderer";
import type { ScrollMargin } from "@tv-ui/core";
import { arrowKeys, keepInView, showsFocus, type ArrowPlatform, type HostAdapterExtension } from "@tv-ui/base";
import { call, contains, heldBy, internalOf, isDisabled, kitChildren, metas, startOf, type ListGeometry, type Meta, type VieStackInternal } from "./kit";
import { fixedSlot, reveal } from "./reveal";

const applied = new WeakSet<VieStackInternal>();

/** Turns on the arrows by what is drawn. It applies `reveal` too. */
export const arrows: HostAdapterExtension = (adapter) => {
  adapter = reveal(adapter);
  const k = internalOf(adapter);
  if (applied.has(k)) return adapter;
  applied.add(k);
  const listOf = (node: unknown) => {
    const m = metas.get(node as Node);
    return m?.content ? m : undefined;
  };
  /** Its place is something else's to choose: a slot of its own, the middle of the view. */
  const placed = (m: Meta) => fixedSlot(m) !== null || (m.props.scrollMargin as ScrollMargin | undefined)?.align === "center" || m.props.scroll === "center" || m.props.scroll === "always";
  const viewOf = (m: Meta, g: ListGeometry) => ({ at: m.offset, max: g.max, origin: g.origin, length: g.length - g.max, placed: placed(m) });
  const platform: ArrowPlatform = {
    parent: (node) => k.kitParent(node as Node),
    children: (node) => kitChildren(node as Node),
    out: (node) => {
      const n = node as Node;
      const m = metas.get(n);
      return n._hidden || (n._alpha === 0 && !!(n._w || n._h)) || (!!m && (!!m.props.skipFocus || !!m.props.inert || (m.kind === "focusable" && isDisabled(m))));
    },
    focusable: (node) => metas.get(node as Node)?.kind === "focusable",
    mute: (node) => {
      const m = metas.get(node as Node);
      return m?.kind === "focusable" && !!((node as Node)._w || (node as Node)._h) && !showsFocus(m.props);
    },
    vertical: (node) => listOf(node)?.vertical,
    own: (node, held) => !!listOf(node)?.virtual || (!!listOf(node)?.props.wrap && !held),
    step: (node, way) => k.moveIn(node as Node, way),
    chosen: (node) => {
      const m = listOf(node);
      if (!m || m.virtual) return undefined;
      const slot = fixedSlot(m);
      if (slot !== null) {
        // At its fixed place: the child it remembers, or, once the pointer took that one out of view, the one that shows there.
        const kids = m.content!.children;
        const g = k.geometry(node as Node);
        const start = (n: Node) => startOf(n, m.vertical);
        const kept = kids[m.selected];
        if (!kept || (start(kept) >= m.offset - 1 && start(kept) + (m.vertical ? kept._h : kept._w) <= m.offset + g.view + 1)) return kept;
        const at = m.offset + start(kids[Math.min(slot, kids.length - 1)]!);
        return kids.reduce((a, b) => (Math.abs(start(b) - at) < Math.abs(start(a) - at) ? b : a));
      }
      const at = m.props.enter === "place" ? undefined : (m.props.selected as number | undefined);
      return at === undefined ? undefined : m.content!.children[at];
    },
    scope: (node) => {
      const m = metas.get(node as Node);
      return m?.kind !== "scope" ? undefined : m.props.trap ? "trap" : "open";
    },
    overlay: (node) => metas.get(node as Node)?.kind === "overlay",
    box: (node) => {
      const own = node as Node;
      let x = 0;
      let y = 0;
      for (let n: Node | null = own; n && n !== k.stage.root; n = n.parent) {
        const outer = n.parent && metas.get(n.parent);
        const content = outer && outer.content === n ? outer : undefined;
        x += content && !content.vertical ? -content.offset : startOf(n, false);
        y += content?.vertical ? -content.offset : startOf(n, true);
        if (n.parent && metas.has(n.parent)) break;
      }
      return { x, y, width: own._w, height: own._h };
    },
    clips: (node) => !!(node as Node)._clip,
    stage: () => ({ width: k.stage.width, height: k.stage.height }),
    view: (node) => {
      const m = listOf(node);
      // One its owner moves: a dialog's body is read through the adapter's `scroll`; a row that never scrolls stays.
      if (!m || m.virtual || (m.props.scroll === "none" && !(m.vertical && adapter.scroll))) return null;
      const g = k.geometry(node as Node);
      if (g.max < 1) return null;
      // One whose box holds all its rows, in a list along its axis, is that list's to scroll.
      for (let n = k.kitParent(node as Node); n; n = k.kitParent(n)) if (listOf(n)?.vertical === m.vertical) return heldBy(node as Node, n, m.vertical, g.length) ? null : viewOf(m, g);
      return viewOf(m, g);
    },
    scrollTo: (node, offset) => k.setOffset(node as Node, offset, true),
    focus: (node, from) => {
      const to = node as Node;
      // A list the arrow enters stays where it is while it shows what the arrow lands on: it only learns which it is.
      let child = to;
      for (let list = k.kitParent(to); list && !contains(list, from as Node); child = list, list = k.kitParent(list)) {
        const m = listOf(list);
        const index = m && !m.virtual ? m.content!.children.indexOf(child) : -1;
        if (!m || index < 0 || index === m.selected) continue;
        m.selected = index;
        call(() => m.props.onSelectedChange?.(index));
      }
      k.focusNode(to, "keys");
    },
    reveal: (node) => {
      let child = node as Node;
      for (let list = k.kitParent(child); list; child = list, list = k.kitParent(list)) {
        const next = listOf(list) ? k.restingOffset(list, child) : null;
        if (next !== null) k.setOffset(list, next, true);
      }
    },
    ask: (node, event) => {
      const m = metas.get(node as Node);
      return m?.kind === "scope" && call(() => m.props.onKeyDown?.(event)) === true;
    },
  };
  const keys = arrowKeys(platform);
  const note = keepInView(adapter, platform, () => (k.focusLook() ? k.active() : null));
  k.hooks.key = (event, node) => {
    // Lays out first: the places below are read from it.
    k.rect(node);
    const done = keys(event, node);
    note();
    return done;
  };
  return { ...adapter, drawnArrows: true, passedBy: (node) => !!metas.get(node as Node)?.props.skipFocus || platform.mute(node) };
};
