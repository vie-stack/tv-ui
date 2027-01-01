// The focus is never lost: when the focused node goes (a row made again by a setting, a card taken off
// the stage, a layer that closed after its opener went) and nothing else takes the focus, it goes to the
// nearest focusable still shown where the focus was (`focusFallback`: the same list or row, then the parts
// around it, up to the screen's first). Without it the remote's keys reach nothing and do nothing.
// Renderer-agnostic, through the host contract: `activeNode` (reactive), `parentNode`, `childNodes`,
// `hasFocusable`, `isHidden`. Three ways in:
// - the focused node turned null and stayed so for `FOCUS_GRACE` (a screen that gives the focus a step
//   later, a layer's own return, come first);
// - what has the focus is disabled or hidden, or went without a word (an adapter that tells nothing), at two
//   looks in a row, `FOCUS_LOOK` apart: a button that waits for an answer is often on again by then;
// - a real key comes while nothing has the focus (an adapter whose `activeNode` reads a node taken off the
//   stage as null only when asked): the focus lands first. An arrow or OK then does nothing more, as the
//   first arrow after the pointer scrolled lands on what shows (it would move from, or press, a node the
//   user has not seen focused). Every other key goes on to the app: Back, a letter, Space, and any key with
//   Ctrl, Cmd or Alt (an editor's Ctrl+E, Alt+Left for Back), which an app's own keys or a `global` scope take.
import { createEffect, onCleanup, untrack } from "solid-js";
import { FOCUS_LOOK, focusFallback, focusHeld, focusPath, hearKeysFirst, inPageField, landsOnly, stillShown, takesFocus, useHost, type FocusPath, type HostNode } from "@tv-ui/base";

/** How long the focus may stay on nothing before it is given back, in ms. */
export const FOCUS_GRACE = 250;

/**
 * Keeps the focus on something that shows. Called once, under the app's frame (`AppFrame`'s `keepFocus`).
 * `root`: the app's top node, whose first focusable takes the focus at the first key of a page that gave it to nothing.
 */
export function keepFocus(root?: () => HostNode | undefined): void {
  const host = useHost();
  const active = host.activeNode;
  if (!active || !host.parentNode || !host.childNodes) return;
  // Where the focus was last: the node and every node above it, read while it was on the stage.
  let path: FocusPath | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // What has the focus could take it when it did: a layer with nothing to focus holds it itself, and is not off.
  let took = false;
  /** Nothing has the focus, or something the keys do nothing with: disabled, or hidden. */
  const lost = (): boolean => {
    const node = active();
    return !node || (took && node === path!.nodes[0] && (!takesFocus(host, node) || !stillShown(host, node, path!.nodes[path!.nodes.length - 1])));
  };
  const giveBack = (): boolean => {
    // An open layer looks after the focus itself.
    if (focusHeld(host) || !lost()) return false;
    const top = root?.();
    const from = path ?? (top && { nodes: [top], at: [] });
    const target = from ? focusFallback(host, from) : null;
    if (!target || target === active()) return false;
    host.focus(target);
    return true;
  };
  // Where a node sits is read as it takes the focus, before the update's nodes go in or out: a press that
  // focuses a button and opens another screen in the same update takes the button off the stage, and read
  // after that its own dropped tree would be the whole way up, with the dead button still shown in it.
  const focus = () => {
    const node = active();
    return node ? untrack(() => focusPath(host, node)) : undefined;
  };
  createEffect(focus, (now) => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (now) {
      path = now;
      took = untrack(() => takesFocus(host, now.nodes[0]));
    }
    else if (path) timer = setTimeout(() => ((timer = undefined), untrack(giveBack)), FOCUS_GRACE);
  });
  let off = false;
  const every = setInterval(() => {
    if (!path) return;
    const now = untrack(lost);
    if (now && off) untrack(giveBack);
    // Where it shows now: a scroll since it took the focus moved it.
    if (!now && path.box) path.box = untrack(() => host.bounds!(path!.nodes[0]));
    off = now;
  }, FOCUS_LOOK);
  const unhear = hearKeysFirst((e) => {
    // A page's own field or frame (a DOM input over the canvas) keeps its keys.
    if (inPageField(e) || !untrack(giveBack) || !landsOnly(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  });
  onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
    clearInterval(every);
    unhear();
  });
}
