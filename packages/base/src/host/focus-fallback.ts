// Where the focus goes when the node that had it, or the node it should go back to, is gone: the node
// itself while it is still on the stage and shown, else, in the nearest node above it that still is, the
// child that now stands where the node's branch stood, then its neighbours (the one before first), each's
// first focusable that shows; so a dialog that closes after its opener went (a row made again by a setting
// the dialog changed) or a focused card taken off the stage leaves the focus in the same part of the
// screen, and in the end on the screen's first focusable: never on nothing. It reads the tree through the
// host contract (`parentNode`, `childNodes`, `hasFocusable`, `isHidden`, `listState`), so it works on every
// adapter that has them; without `parentNode` and `childNodes` it gives back only the node itself.
import type { HostAdapter, HostLayout, HostNode } from "./types";

type Tree = Pick<HostAdapter, "parentNode" | "childNodes" | "hasFocusable" | "isHidden" | "listState" | "bounds" | "passedBy">;

/**
 * Overlay content that takes no focus by itself (a toaster's stack): focus that lost its place never lands
 * in it, since the app's own keys do not reach it from there; only focus that was in it stays in it.
 */
export const passiveNodes = /* @__PURE__ */ new WeakSet<object>();

/** Where a node sat: it and every node above it (the node first, the root last), and each one's place among its parent's children. */
export interface FocusPath {
  nodes: HostNode[];
  /** `at[i]`: the index of `nodes[i]` among `nodes[i + 1]`'s children. */
  at: number[];
  /** Where the node was drawn, where the adapter tells (`bounds`): a part made again gives the focus to what stands there now. */
  box?: HostLayout;
}

/** Where `node` sits now, read while it is on the stage. */
export function focusPath(host: Tree, node: HostNode): FocusPath {
  const nodes = [node];
  const at: number[] = [];
  if (!host.parentNode || !host.childNodes) return { nodes, at };
  const box = host.bounds?.(node);
  for (let n = node, p = host.parentNode(node); p; n = p, p = host.parentNode(p)) {
    at.push(host.childNodes(p).indexOf(n));
    nodes.push(p);
  }
  return { nodes, at, box };
}

/**
 * Whether `node` is still on the stage under `root` and shown: each node on the way up is among its
 * parent's children (a node taken off may keep its parent), and none is hidden.
 */
export function stillShown(host: Tree, node: HostNode, root: HostNode): boolean {
  if (!host.parentNode || !host.childNodes) return true;
  for (let n: HostNode = node; ; ) {
    if (host.isHidden?.(n)) return false;
    if (n === root) return true;
    const p = host.parentNode(n);
    if (!p || host.childNodes(p).indexOf(n) < 0) return false;
    n = p;
  }
}

/** The first focusable that shows inside `node`: a list's remembered child first, hidden and passive parts, and what the arrows pass by, left out. */
function shownEntry(host: Tree, node: HostNode): HostNode | null {
  if (host.passedBy?.(node) || passiveNodes.has(node as object) || host.isHidden?.(node) || (host.hasFocusable && !host.hasFocusable(node))) return null;
  const kids = host.childNodes ? host.childNodes(node) : [];
  const selected = host.listState?.(node)?.selected;
  const first = selected !== undefined ? kids[selected] : undefined;
  const inFirst = first && shownEntry(host, first);
  if (inFirst) return inFirst;
  for (const kid of kids) {
    const inside = kid !== first && shownEntry(host, kid);
    if (inside) return inside;
  }
  // No child holds one (a focusable): the node takes the focus itself. One whose focusables are all hidden holds none.
  return host.hasFocusable && kids.some((kid) => host.hasFocusable!(kid)) ? null : node;
}

/** How far `a` lies from `b`, edge to edge. */
const gap = (a: HostLayout, b: HostLayout) =>
  Math.max(0, a.x - b.x - b.width, b.x - a.x - a.width) + Math.max(0, a.y - b.y - b.height, b.y - a.y - a.height);

/** What takes the focus inside `node`, shown, drawn nearest to `box`; `entry` (its own way in) unless another is nearer. */
function nearestDrawn(host: Tree, node: HostNode, box: HostLayout, entry: HostNode): HostNode {
  let best = entry;
  let least = Infinity;
  const measure = (n: HostNode) => {
    if (host.passedBy?.(n)) return;
    const b = host.bounds!(n);
    const far = b.width && b.height ? gap(b, box) : Infinity;
    if (far < least) { least = far; best = n; }
  };
  measure(entry);
  const visit = (n: HostNode) => {
    if (!least || passiveNodes.has(n as object) || host.isHidden?.(n) || !host.hasFocusable!(n)) return;
    const kids = host.childNodes!(n).filter((kid) => host.hasFocusable!(kid));
    if (kids.length) kids.forEach(visit);
    else measure(n);
  };
  if (host.hasFocusable) visit(node);
  return best;
}

/** The first shown focusable among `kids` nearest place `k`: `k` itself, then `k - 1`, `k + 1`, `k - 2`… */
function nearestEntry(host: Tree, kids: readonly HostNode[], k: number, box: HostLayout | undefined): HostNode | null {
  const from = Math.max(0, Math.min(k, kids.length - 1));
  for (let d = 0; d < kids.length; d++) {
    for (const i of d === 0 ? [from] : [from - d, from + d]) {
      const kid = kids[i];
      const target = kid && shownEntry(host, kid);
      if (target) return box ? nearestDrawn(host, kid, box, target) : target;
    }
  }
  return null;
}

/**
 * Where focus that had `path` (from {@link focusPath}) goes: its node while it is still shown, else, in
 * the nearest node above it that is still shown, the child nearest the place its branch had (in it, what is
 * drawn nearest to where the node was), up to the root. `null` when the root itself holds none.
 */
export function focusFallback(host: Tree, path: FocusPath): HostNode | null {
  const { nodes, at } = path;
  const root = nodes[nodes.length - 1];
  const whole: Tree = { ...host, passedBy: undefined };
  if (stillShown(host, nodes[0], root)) {
    const self = shownEntry(host.passedBy?.(nodes[0]) ? whole : host, nodes[0]);
    if (self) return self;
  }
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i];
    if (!stillShown(host, node, root)) continue;
    const target = host.childNodes ? nearestEntry(host, host.childNodes(node), at[i - 1], path.box) : null;
    if (target) return target;
  }
  // Only what the arrows pass by is there: better that than nothing.
  return host.passedBy ? focusFallback(whole, path) : null;
}

/**
 * How a layer gives the focus back to the node at the end of `path`: where it shows, and no list moves, so the page
 * stays where the user left it. When the page changed under the layer (rows that came, another language) and the node
 * stands elsewhere now, it is brought into view, unless the pointer is in use and no ring shows.
 */
export const backTo = (host: HostAdapter, path: FocusPath | undefined): { scroll: false } | undefined => {
  const node = path?.nodes[0];
  const was = path?.box;
  const now = node && was && (host.focusVisible?.() ?? true) ? host.bounds?.(node) : undefined;
  return now && was && (Math.abs(now.x - was.x) > 1 || Math.abs(now.y - was.y) > 1) ? undefined : { scroll: false };
};
