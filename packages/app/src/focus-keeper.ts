// The focus is never lost: when the focused node goes (a row made again by a setting, a card taken off
// the stage, a layer that closed after its opener went) and nothing else takes the focus, it goes to the
// nearest focusable still shown where the focus was (`focusFallback`: the same list or row, then the parts
// around it, up to the screen's first). Without it the remote's keys reach nothing and do nothing.
// Renderer-agnostic, through the host contract: `activeNode` (reactive), `parentNode`, `childNodes`,
// `hasFocusable`, `isHidden`. Two ways in:
// - the focused node turned null and stayed so for `FOCUS_GRACE` (a screen that gives the focus a step
//   later, a layer's own return, come first);
// - a real key comes while nothing has the focus (an adapter whose `activeNode` reads a node taken off the
//   stage as null only when asked): the focus lands first, and the key, unless it is Back, does nothing
//   more, as the first arrow after the pointer scrolled lands on what shows.
import { createEffect, onCleanup, untrack } from "solid-js";
import { focusFallback, focusPath, useHost, type FocusPath } from "@tv-ui/base";

/** How long the focus may stay on nothing before it is given back, in ms. */
export const FOCUS_GRACE = 250;

const BACK_KEYS = ["Back", "Escape", "Backspace", "GoBack", "XF86Back"];

/** Keeps the focus on something that shows. Called once, under the app's frame (`AppFrame`'s `keepFocus`). */
export function keepFocus(): void {
  const host = useHost();
  const active = host.activeNode;
  if (!active || !host.parentNode || !host.childNodes) return;
  // Where the focus was last: the node and every node above it, read while it was on the stage.
  let path: FocusPath | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const giveBack = (): boolean => {
    if (!path || active()) return false;
    const target = focusFallback(host, path);
    if (!target) return false;
    host.focus(target);
    return true;
  };
  createEffect(active, (node) => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (node) path = focusPath(host, node);
    else if (path) timer = setTimeout(() => ((timer = undefined), untrack(giveBack)), FOCUS_GRACE);
  });
  const doc = typeof document === "undefined" ? undefined : document;
  const onKey = (e: KeyboardEvent) => {
    if (!path || active()) return;
    const target = e.target as { tagName?: string } | null;
    // A page's own field or frame (a DOM input over the canvas) keeps its keys.
    if (target && target.tagName && /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(target.tagName)) return;
    if (!untrack(giveBack)) return;
    if (BACK_KEYS.indexOf(e.key) >= 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // On the window, in the capture phase: before every adapter's own key listener.
  const win = doc?.defaultView;
  win?.addEventListener("keydown", onKey, true);
  onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
    win?.removeEventListener("keydown", onKey, true);
  });
}
