// The focus is never lost: when the focused node goes (a row made again by a setting, a card taken off
// the stage, a layer that closed after its opener went) and nothing else takes the focus, it goes to the
// nearest focusable still shown where the focus was (`focusFallback`: the same list or row, then the parts
// around it, up to the screen's first). Without it the remote's keys reach nothing and do nothing.
// Renderer-agnostic, through the host contract: `activeNode` (reactive), `parentNode`, `childNodes`,
// `hasFocusable`, `isHidden`. Two ways in:
// - the focused node turned null and stayed so for `FOCUS_GRACE` (a screen that gives the focus a step
//   later, a layer's own return, come first);
// - a real key comes while nothing has the focus (an adapter whose `activeNode` reads a node taken off the
//   stage as null only when asked): the focus lands first. An arrow or OK then does nothing more, as the
//   first arrow after the pointer scrolled lands on what shows (it would move from, or press, a node the
//   user has not seen focused). Every other key goes on to the app: Back, a letter, Space, and any key with
//   Ctrl, Cmd or Alt (an editor's Ctrl+E, Alt+Left for Back), which an app's own keys or a `global` scope take.
import { createEffect, onCleanup, untrack } from "solid-js";
import { focusFallback, focusPath, useHost, type FocusPath } from "@tv-ui/base";

/** How long the focus may stay on nothing before it is given back, in ms. */
export const FOCUS_GRACE = 250;

/** The keys a focus that just landed takes no further: they move from or press the focused node. */
const LANDING_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"];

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
    if (now) path = now;
    else if (path) timer = setTimeout(() => ((timer = undefined), untrack(giveBack)), FOCUS_GRACE);
  });
  const doc = typeof document === "undefined" ? undefined : document;
  const onKey = (e: KeyboardEvent) => {
    if (!path || active()) return;
    const target = e.target as { tagName?: string } | null;
    // A page's own field or frame (a DOM input over the canvas) keeps its keys.
    if (target && target.tagName && /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(target.tagName)) return;
    if (!untrack(giveBack)) return;
    if (LANDING_KEYS.indexOf(e.key) < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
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
