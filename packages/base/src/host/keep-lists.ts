// Where the lists of a part of a screen are, kept while that part is dropped and given back once it is
// made again: read and written through the host contract, so it works under every adapter that has it.
import type { HostAdapter, HostNode } from "./types";

/** What {@link followPath} needs of an adapter: its tree. */
export type HostTree = Required<Pick<HostAdapter, "parentNode" | "childNodes">>;

/** The node at the end of `path` (the index of each node in its parent, from `root`), and the last node of the way that exists. */
export function followPath(tree: HostTree, root: HostNode, path: readonly number[]): { node: HostNode | undefined; near: HostNode } {
  let near = root;
  for (const i of path) {
    const next = tree.childNodes(near)[i];
    if (!next) return { node: undefined, near };
    near = next;
  }
  return { node: near, near };
}

/**
 * Takes down where every list under `root` is (its scroll position and remembered item), for a part
 * of a screen an app drops while it is out of view and makes again later (a page's far rows). Returns
 * a function that puts the lists of the part made again, `root`'s new node, back there at once; it is
 * `undefined` when every list is at its start or the adapter has no `listState`. `plain`: lists known to
 * hold no other list, which are not looked into; the walk adds those it finds.
 */
export function keepLists(host: HostAdapter, root: HostNode, plain?: WeakSet<HostNode>): ((root: HostNode) => void) | undefined {
  const { parentNode, childNodes, listState, restoreList } = host;
  if (!parentNode || !childNodes || !listState || !restoreList) return undefined;
  const saved: { path: number[]; offset: number; selected: number }[] = [];
  /** Whether there is a list at `node` or under it. */
  const walk = (node: HostNode, path: number[]): boolean => {
    const state = listState(node);
    if (state && (state.offset >= 0.5 || state.selected !== 0)) saved.push({ path, offset: state.offset, selected: state.selected });
    // A text's string is a node with nothing under it, under @tv-ui/adapter-solidtv.
    let lists = false;
    if (!plain?.has(node)) childNodes(node)?.forEach((child, i) => (lists = walk(child, [...path, i]) || lists));
    if (state && !lists) plain?.add(node);
    return !!state || lists;
  };
  walk(root, []);
  if (!saved.length) return undefined;
  return (again) => {
    for (const item of saved) {
      const { node } = followPath({ parentNode, childNodes }, again, item.path);
      if (node) restoreList(node, { offset: item.offset, selected: item.selected });
    }
  };
}
