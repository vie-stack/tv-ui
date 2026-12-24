// Where the focus goes when the node that had it, or the node it should go back to, is gone: the node
// itself while it is still on the stage and shown, else, in the nearest node above it that still is, the
// child that now stands where the node's branch stood, then its neighbours (the one before first), each's
// first focusable that shows; so a dialog that closes after its opener went (a row made again by a setting
// the dialog changed) or a focused card taken off the stage leaves the focus in the same part of the
// screen, and in the end on the screen's first focusable: never on nothing. It reads the tree through the
// host contract (`parentNode`, `childNodes`, `hasFocusable`, `isHidden`, `listState`), so it works on every
// adapter that has them; without `parentNode` and `childNodes` it gives back only the node itself.
import type { HostAdapter, HostNode } from "./types";

type Tree = Pick<HostAdapter, "parentNode" | "childNodes" | "hasFocusable" | "isHidden" | "listState">;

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
}

/** Where `node` sits now, read while it is on the stage. */
export function focusPath(host: Tree, node: HostNode): FocusPath {
  const nodes = [node];
  const at: number[] = [];
  if (!host.parentNode || !host.childNodes) return { nodes, at };
  for (let n = node, p = host.parentNode(node); p; n = p, p = host.parentNode(p)) {
    at.push(host.childNodes(p).indexOf(n));
    nodes.push(p);
  }
  return { nodes, at };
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

/** The first focusable that shows inside `node`: a list's remembered child first, hidden and passive parts left out. */
function shownEntry(host: Tree, node: HostNode): HostNode | null {
  if (passiveNodes.has(node as object) || host.isHidden?.(node) || (host.hasFocusable && !host.hasFocusable(node))) return null;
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

/** The first shown focusable among `kids` nearest place `k`: `k` itself, then `k - 1`, `k + 1`, `k - 2`… */
function nearestEntry(host: Tree, kids: readonly HostNode[], k: number): HostNode | null {
  const from = Math.max(0, Math.min(k, kids.length - 1));
  for (let d = 0; d < kids.length; d++) {
    for (const i of d === 0 ? [from] : [from - d, from + d]) {
      const kid = kids[i];
      const target = kid && shownEntry(host, kid);
      if (target) return target;
    }
  }
  return null;
}

/**
 * Where focus that had `path` (from {@link focusPath}) goes: its node while it is still shown, else, in
 * the nearest node above it that is still shown, the child nearest the place its branch had, up to the
 * root. `null` when the root itself holds none.
 */
export function focusFallback(host: Tree, path: FocusPath): HostNode | null {
  const { nodes, at } = path;
  const root = nodes[nodes.length - 1];
  if (stillShown(host, nodes[0], root)) {
    const self = shownEntry(host, nodes[0]);
    if (self) return self;
  }
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i];
    if (!stillShown(host, node, root)) continue;
    const target = host.childNodes ? nearestEntry(host, host.childNodes(node), at[i - 1]) : null;
    if (target) return target;
  }
  return null;
}
