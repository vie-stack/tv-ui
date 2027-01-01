// A held arrow stops at the end of its list: the kit List's arrow handlers ask `heldStop` before
// @solidtv/solid's own navigation. Only a new press leaves the list for another part of the screen.
import { activeElement, type ElementNode } from "@solidtv/solid";
import { keyHeld } from "@tv-ui/base";

/** A node's axis as a kit List (`h` a Row, `v` a Column), set by the List as it is made. */
export const AXIS = "_tvAxis";
/** A kit List's own arrow handlers (the app's `onLeft`, ...), kept beside those the List puts on the node (./arrows). */
export const OWN = "_tvOwn";
/** Set on a focus scope's `onKeyPress`, so the walk knows where a part of the screen begins: whether it keeps the arrows (`trap`). */
export const SCOPE = "_tvScope";

type Walked = ElementNode & { [AXIS]?: string; selected?: number; wrap?: boolean; onKeyPress?: { [SCOPE]?: () => boolean } };

/** Whether the list has a child to take the focus `step` from the focused one, as its navigation picks (`skipFocus` skipped). */
function canMove(list: Walked, step: number): boolean {
  const kids = list.children as ElementNode[];
  const n = kids.length;
  let from = list.selected ?? 0;
  for (let f = activeElement() as ElementNode | undefined; f; f = f.parent as ElementNode | undefined) if (f.parent === list) from = kids.indexOf(f);
  for (let i = from + step; i !== from; i += step) {
    if (i < 0 || i >= n) {
      if (!list.wrap || n < 2) return false;
      i = (i + n) % n;
      if (i === from) return false;
    }
    if (!kids[i]!.skipFocus) return true;
  }
  return false;
}

/**
 * Whether a held arrow stops in `list`: the key is held, the list is at its end along the key, and
 * the next list along that axis that could take it lies across another list or past a focus scope
 * (a rail's first card into the menu beside the page, a page's top into a fixed bar). A list along
 * the same axis with no list across on the way (a grid's last row on to the page's next row) goes on.
 */
export function heldStop(list: ElementNode, step: number): boolean {
  if (!keyHeld() || canMove(list, step)) return false;
  let crossed = false;
  for (let n = list.parent as Walked | undefined; n; n = n.parent as Walked | undefined) {
    if (n.onKeyPress?.[SCOPE]) return true;
    const axis = n[AXIS];
    if (!axis) continue;
    if (axis !== (list as Walked)[AXIS]) crossed = true;
    else if (crossed) return true;
    else if (canMove(n, step)) return false;
  }
  return false;
}
