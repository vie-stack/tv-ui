// Going back to a screen puts the focus back where it was (the second card of the third rail, not
// the screen's first control) and restores the scroll position and remembered item of every list on
// the screen (every other rail, vertical lists, the page list itself), not only the focused rail.
// A screen is mounted again when it is shown, so what is kept is the way to each node from the
// screen's root (the index of each node in its parent), per entry (a history entry, a screen).
// Opening a screen anew forgets what its entry held (`forgetFocus`).
//
// It reads the tree and lists through the host contract (`activeNode`, `parentNode`, `childNodes`,
// `hasFocusable`, `focus`, `listState`, `restoreList`, `onScroll`), so it works under every adapter
// that has them.
import { createEffect, onCleanup, untrack } from "solid-js";
import { useHost, type HostAdapter, type HostNode } from "@tv-ui/base";
import { microtask } from "@tv-ui/core";

interface SavedList {
  path: number[];
  offset: number;
  selected: number;
}

interface Kept {
  focus?: number[];
  lists: Map<string, SavedList>;
}

const kept = new Map<string, Kept>();
const pathKey = (path: readonly number[]) => path.join(",");

/** Forgets the focus and scroll positions kept for `entry`: the screen opened there starts at its `autofocus`. */
export function forgetFocus(entry: string): void {
  kept.delete(entry);
}

type Tree = Required<Pick<HostAdapter, "parentNode" | "childNodes">>;

function pathTo(tree: Tree, node: HostNode, root: HostNode): number[] | undefined {
  const path: number[] = [];
  for (let n: HostNode | null = node; n !== root; ) {
    const parent: HostNode | null = n && tree.parentNode(n);
    if (!parent) return undefined;
    path.unshift(tree.childNodes(parent).indexOf(n!));
    n = parent;
  }
  return path;
}

/** Whether `node` is `around` or lies in it: focusing a list or a box gives the focus to something inside it. */
function within(tree: Tree, node: HostNode | null, around: HostNode): boolean {
  for (let n = node; n; n = tree.parentNode(n)) if (n === around) return true;
  return false;
}

/** The node at the end of the way, and the last node of the way that exists. */
function follow(tree: Tree, root: HostNode, path: readonly number[]): { node: HostNode | undefined; near: HostNode } {
  let near = root;
  for (const i of path) {
    const next = tree.childNodes(near)[i];
    if (!next) return { node: undefined, near };
    near = next;
  }
  return { node: near, near };
}

// User input (remote keys, wheel, mouse press, touch) while restoring: the user moved on.
const USER_EVENTS = ["keydown", "wheel", "pointerdown", "mousedown", "touchstart"] as const;
const listenUser = (stop: () => void) => {
  const targets: EventTarget[] = [];
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") targets.push(window);
  if (typeof document !== "undefined" && typeof document.addEventListener === "function" && !targets.includes(document)) targets.push(document);
  if (targets.length === 0) return undefined;
  for (const target of targets) for (const type of USER_EVENTS) target.addEventListener(type, stop, true);
  return () => {
    for (const target of targets) for (const type of USER_EVENTS) target.removeEventListener(type, stop, true);
  };
};

/**
 * Takes down where every list under `root` is (its scroll position and remembered item), for a part
 * of a screen an app drops while it is out of view and makes again later (a page's far rows). Returns
 * a function that puts the lists of the part made again, `root`'s new node, back there at once; it is
 * `undefined` when every list is at its start or the adapter has no `listState`.
 */
export function keepLists(host: HostAdapter, root: HostNode): ((root: HostNode) => void) | undefined {
  const { parentNode, childNodes, listState, restoreList } = host;
  if (!parentNode || !childNodes || !listState || !restoreList) return undefined;
  const tree: Tree = { parentNode, childNodes };
  const saved: SavedList[] = [];
  const walk = (node: HostNode, path: number[]) => {
    const state = listState(node);
    if (state && (state.offset >= 0.5 || state.selected !== 0)) saved.push({ path, offset: state.offset, selected: state.selected });
    childNodes(node).forEach((child, i) => walk(child, [...path, i]));
  };
  walk(root, []);
  if (!saved.length) return undefined;
  return (again) => {
    for (const item of saved) {
      const { node } = follow(tree, again, item.path);
      if (node) restoreList(node, { offset: item.offset, selected: item.selected });
    }
  };
}

/** How long a screen whose content comes later (a grid after its loading state, or paged rails) may take to restore. */
export const FOCUS_MEMORY_WAIT = 2000;

/**
 * How often a restore may find that something moved and look again at once, before the page can draw or hear a key.
 * A handful is normal; a list that something else moves back, or a focus that is not taken, would go on for good.
 */
const MOST_MOVES = 32;

interface Pending {
  stop(): void;
  attempt(): void;
  lists: Map<string, SavedList>;
  started: boolean;
  applying: boolean;
  settled: boolean;
  focusRestored: boolean;
  canCancelOnFocus: boolean;
  focusKey?: string;
}

/**
 * Keeps the focus and every list's scroll position and remembered item under `root` for each entry
 * (`entry()` names the current one: a route's depth and path), and gives them back when an entry
 * that kept them is shown again. Everything is placed at once (`restoreList` and
 * `focus(node, { instant: true })`): the screen's first frame shows every rail, the page and the
 * focused card in place, with no scroll or focus animation; later moves animate. A screen whose
 * content comes later (a loading state, paged rails whose restored offset is past the first page)
 * is restored as each list lays out or grows, for up to {@link FOCUS_MEMORY_WAIT} ms; user input
 * meanwhile cancels it. A grid or rail that makes only items near the view keeps a stand-in where
 * far items are: restoring the list notifies `onScroll` so visible items build at once, and if a
 * focus target still lands on a stand-in it makes the item and hands focus to it. Call it during
 * setup, under the adapter. Does nothing under an adapter without `activeNode`, `parentNode` and
 * `childNodes`; without `listState` and `restoreList`, restores only the focused item and its
 * ancestor lists.
 */
export function useFocusMemory(root: () => HostNode | undefined, entry: () => string): void {
  const host = useHost();
  const { activeNode, parentNode, childNodes, listState, restoreList } = host;
  if (!activeNode || !parentNode || !childNodes) return;
  const tree: Tree = { parentNode, childNodes };
  const focusable = (node: HostNode) => host.hasFocusable?.(node) ?? true;
  let pending: Pending | undefined;
  // The entry whose record was read as it was shown: until then a focus belongs to no record, so that a
  // focus given in the very update that changed the entry is not taken for one kept from before.
  let shown: string | undefined;

  const slot = (key: string): Kept => {
    let record = kept.get(key);
    if (!record) kept.set(key, (record = { lists: new Map() }));
    return record;
  };

  /** Where `list` is (its way from `r`, scroll position and remembered item), or undefined for a node that is no list. */
  const readList = (r: HostNode, list: HostNode): SavedList | undefined => {
    const state = listState?.(list);
    const path = state && pathTo(tree, list, r);
    return path ? { path, offset: state!.offset, selected: state!.selected } : undefined;
  };

  const keepList = (key: string, item: SavedList | undefined, skip?: { has(id: string): boolean }) => {
    if (!item) return;
    const id = pathKey(item.path);
    if (skip?.has(id)) return;
    if (item.offset < 0.5 && item.selected === 0) kept.get(key)?.lists.delete(id);
    else slot(key).lists.set(id, item);
  };

  const recordList = (key: string, r: HostNode, list: HostNode, skip?: { has(id: string): boolean }) => keepList(key, readList(r, list), skip);

  /** The lists around `node`, read as they are now. */
  const readAncestors = (r: HostNode, node: HostNode): (SavedList | undefined)[] => {
    if (!listState) return [];
    const out: (SavedList | undefined)[] = [];
    for (let n: HostNode | null = parentNode(node); n && n !== r; n = parentNode(n)) out.push(readList(r, n));
    out.push(readList(r, r));
    return out;
  };

  const recordAll = (key: string, r: HostNode, skip?: { has(id: string): boolean }) => {
    const stack: HostNode[] = [r];
    while (stack.length) {
      const n = stack.pop()!;
      recordList(key, r, n, skip);
      const kids = childNodes(n);
      for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]!);
    }
  };

  if (host.onScroll && listState) {
    onCleanup(
      host.onScroll((lists) => {
        if (pending) {
          if (!pending.settled) {
            if (pending.started && !pending.applying) pending.attempt();
            return;
          }
          if (pending.applying) return;
          // Once settled, a layout or scroll without focus changing does not cancel the late-autofocus guard.
          const r = untrack(root);
          const cur = untrack(activeNode);
          const curPath = cur && r && untrack(() => pathTo(tree, cur, r));
          if (!curPath || pathKey(curPath) !== pending.focusKey) return;
        }
        const r = untrack(root);
        if (!r) return;
        const key = untrack(entry);
        if (lists?.length) {
          for (const list of lists) recordList(key, r, list);
        } else {
          recordAll(key, r);
        }
      }),
    );
  }

  onCleanup(() => pending?.stop());

  // The way to the focus is read as the focus changes, before the update's nodes go in or out: a click
  // or a tap that focuses a card and opens a screen in the same update is kept for the screen it was on.
  createEffect(
    () => {
      const node = activeNode();
      const r = untrack(root);
      const path = node && r ? untrack(() => pathTo(tree, node, r)) : undefined;
      return { path, lists: path ? untrack(() => readAncestors(r!, node!)) : [], at: shown };
    },
    ({ path, lists, at }) => {
      if (!path) return;
      // Given on the entry the update then left (a click that opened a screen): kept for that entry,
      // whatever the entry shown now is restoring.
      if (at !== undefined && at !== shown) return record(at, path, lists, false);
      if (pending?.applying) return;
      if (pending) {
        if (pending.settled) {
          // A late-mounting `autofocus` (e.g. an async hero banner) stole focus without any user
          // input: put the restored lists and focus right back before the next frame.
          if (pathKey(path) !== pending.focusKey) {
            const p = pending;
            microtask(() => pending === p && p.attempt());
          }
          return;
        }
        // Ignore autofocus/stand-in moves while restoring (and during the initial confirming microtasks).
        if (!pending.focusRestored || !pending.canCancelOnFocus) return;
        if (pathKey(path) !== pending.focusKey) pending.stop();
      }
      // The entry the focus was given on: the one shown then, if it was shown at all.
      if (at !== undefined) record(at, path, lists);
    },
  );

  const record = (key: string, path: number[], lists: readonly (SavedList | undefined)[], current = true) => {
    slot(key).focus = path;
    for (const item of lists) keepList(key, item, current ? pending?.lists : undefined);
  };

  createEffect(entry, (key) => {
    pending?.stop();
    const saved = kept.get(key);
    shown = key;
    // A focus given in the same update is recorded once that update is done.
    if (!saved?.focus)
      microtask(() => {
        const node = untrack(activeNode);
        const r = untrack(root);
        const path = key === shown && !pending && node && r ? untrack(() => pathTo(tree, node, r)) : undefined;
        if (path) record(key, path, untrack(() => readAncestors(r!, node!)));
      });
    if (!saved || (!saved.focus && (!restoreList || saved.lists.size === 0))) return;
    const focusPath = saved.focus;
    const focusKey = focusPath ? pathKey(focusPath) : undefined;
    // Restore outer lists (the page) before inner ones (the rails and grids).
    const allLists = restoreList
      ? [...saved.lists.entries()].sort((a, b) => a[1].path.length - b[1].path.length)
      : [];
    const remaining = new Map(allLists);
    const until = Date.now() + FOCUS_MEMORY_WAIT;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let entered = false;
    // Cached data (paged rails) and autofocus often settle over a handful of microtasks: retry in
    // microtasks first so every rail and focus land before the renderer draws its first frame.
    let microtasks = 8;
    // After every list and focus match, confirm across 2 trailing microtasks so an `autofocus`
    // queued by a mounted child cannot steal focus or pull a list back after we stop.
    let confirm = 2;
    let moves = MOST_MOVES;

    const stop = () => {
      clearTimeout(timer);
      unlisten?.();
      if (pending === current) pending = undefined;
    };
    const unlisten = listenUser(stop);

    const schedule = () => {
      current.canCancelOnFocus = true;
      if (Date.now() < until) timer = setTimeout(attempt, 50);
      else stop();
    };

    const attempt = () => {
      if (pending !== current) return;
      clearTimeout(timer);
      const r = root();
      if (!r) {
        schedule();
        return;
      }
      current.applying = true;
      let movedAny = false;
      try {
        if (restoreList && allLists.length > 0) {
          for (const [id, item] of allLists) {
            const { node } = follow(tree, r, item.path);
            if (!node) continue;
            const before = listState?.(node)?.offset ?? 0;
            const done = restoreList(node, { offset: item.offset, selected: item.selected });
            const after = listState?.(node)?.offset ?? 0;
            if (Math.abs(after - before) >= 0.5) movedAny = true;
            if (done) remaining.delete(id);
            else remaining.set(id, item);
          }
        }
        if (focusPath) {
          const { node, near } = follow(tree, r, focusPath);
          // When a list just scrolled and the target is not mounted yet or is a 0-child stand-in,
          // let the `onScroll` microtask build the windowed cards before focusing so focus lands
          // directly on the real card with `{ instant: true }`.
          const waitForWindow = movedAny && (!node || childNodes(node).length === 0);
          if (!waitForWindow) {
            if (node && focusable(node)) {
              // The way may lead to a list or a box now (a row came or went above it): the focus then lies in it.
              if (!within(tree, activeNode(), node)) {
                host.focus(node, { instant: true });
                movedAny = true;
              }
              current.focusRestored = true;
            } else if (near && near !== r && !entered && childNodes(near).length === 0 && focusable(near)) {
              // The way stops at a focusable with nothing under it: a grid's stand-in for a row it has not made.
              entered = true;
              host.focus(near, { instant: true });
            }
          }
        }
      } finally {
        current.applying = false;
      }
      if (movedAny && moves-- <= 0) movedAny = false;
      const focusDone = !focusPath || current.focusRestored;
      if (focusDone && remaining.size === 0 && !movedAny) {
        if (--confirm <= 0) {
          // Where DOM user-input listeners exist, keep guarding against a late-mounting `autofocus`
          // (such as an async hero banner) until user input or the rest of FOCUS_MEMORY_WAIT.
          if (unlisten && Date.now() < until) {
            const at = activeNode();
            const path = at && r && pathTo(tree, at, r);
            if (path) current.focusKey = pathKey(path);
            current.settled = true;
            timer = setTimeout(stop, until - Date.now());
          } else {
            stop();
          }
          return;
        }
        microtask(() => pending === current && attempt());
        return;
      }
      confirm = 2;
      if (movedAny || microtasks > 0) {
        if (!movedAny) microtasks--;
        microtask(() => pending === current && attempt());
      } else {
        schedule();
      }
    };

    const current: Pending = {
      stop,
      attempt,
      lists: remaining,
      started: false,
      applying: false,
      settled: false,
      focusRestored: !focusPath,
      canCancelOnFocus: false,
      focusKey,
    };
    pending = current;
    // Start after the screen's own mount microtasks (such as `autofocus` on a newly mounted list)
    // have run, still before the renderer draws its first frame, so `autofocus` never lands on a
    // restored stand-in and steals focus after we finish.
    microtask(
      () =>
        pending === current &&
        microtask(() => {
          if (pending !== current) return;
          current.started = true;
          attempt();
        }),
    );
  });
}
