// What the host's lists and the pointer's focus tell an opt-in extension: empty unless one fills it
// (the `reveal` extension, ./reveal, which `scroll` brings along). An app with none ships none of
// that code: a list calls nothing here but an empty check.
import type { ElementNode } from "@solidtv/solid";

/** Lists whose `selected` prop the app sets: `restoreList` leaves their index to the app. */
export const appSelected = new WeakSet<ElementNode>();

/** Lists made with `scroll="none"`: their owner moves them (a dialog's fitted body), never the focus. */
export const ownerLists = new WeakSet<ElementNode>();

/**
 * Whether a list around `node` along its axis (`vertical`) is one its owner moves, with no box between
 * the two that clips: a list as long as its rows inside it is then that list's to scroll and never cuts itself.
 */
export function ownedAlong(node: ElementNode, vertical: boolean): boolean {
  for (let p = node.parent; p; p = p.parent) {
    if (ownerLists.has(p) && (p.flexDirection === "column") === vertical) return true;
    // A list in a clip box of its own scrolls itself there.
    if (p.clipping) return false;
  }
  return false;
}

/** Calls from the host into an extension, set once by the extension that needs them. */
export const listHooks: {
  /** A list was made: the first call starts what the extension watches. */
  made?(): void;
  /** A list moved its selection; its scrolling runs next. */
  selected?(list: ElementNode): void;
  /** A list was laid out. */
  laidOut?(list: ElementNode): void;
  /** The pointer is about to give `node` the focus. */
  pointerFocus?(node: ElementNode): void;
  /** `node` is about to get the focus at once (`focus(node, { instant: true })`): its lists move without a transition. */
  instant?(node: ElementNode): void;
  /**
   * A list's eased scroll is about to go on to `next` along `axis` (a key's, a reveal's, a margin's),
   * drawn now where its renderer node is. Called by the reveal; the `springScroll` extension sets it,
   * and returns true when it glides the list (the reveal's catch-up then leaves it alone).
   */
  scrolling?(list: ElementNode, axis: "x" | "y", next: number): boolean;
  /** `list` is about to ease on, from `by` further than it drew (the reveal's catch-up; else 0) (./mask-slide). */
  sent?(list: ElementNode, by: number): void;
  /**
   * Set by `scrollPastEnd`: how far past its last child's end `list` runs for the keys alone (the end
   * padding it added; else 0). The pointer's scrolling (the wheel, a drag, a glide, a bar) stops before it.
   */
  pastEnd?(list: ElementNode): number;
  /**
   * Set by `overscroll`: whether `list` is past an end now (pulled, held or springing back). Its offset there
   * is no place the keys took it, so the pointer's metrics do not stretch its end to it (./scroll).
   */
  overscrolled?(list: ElementNode): boolean;
  /** Whether a list around `list` scrolls it, row by row (a grid in a page, as tall as its rows): it then never scrolls itself. */
  held?(list: ElementNode): boolean;
  /**
   * Set by `springScroll`: moves `node` to `to` along `axis` on the spring that glides `like` now, and
   * returns true; false when none does (or `like` is not given), and the node then has no glide of its own.
   */
  glide?(node: ElementNode, axis: "x" | "y", to: number, like?: ElementNode): boolean;
} = {};
