// An open layer that keeps the keys (a dialog, a sheet, a drawer, a menu, a Select's list) keeps the focus as
// long as it is the one on top, not only as it opens. What takes the focus for itself behind it (a page made
// again with a button that asks for it, rows that come, a dialog under it that closes) loses it again before
// the next frame, and content that goes, is hidden or is disabled with the focus on it gives it to the
// nearest thing in the layer. A key that comes while the focus is elsewhere only brings it back. It costs
// nothing while no such layer is open. `Layer` (with `trap`), `Menu` and `Select` call it.
import { createEffect, onCleanup, untrack, type Accessor } from "solid-js";
import { microtask } from "@tv-ui/core";
import { backTo, focusFallback, focusPath, stillShown, type FocusPath } from "./focus-fallback";
import type { HostAdapter, HostNode } from "./types";

/** How long the focus may be on nothing while a part of the layer gives way to another, or as it opens, in ms. */
const TAKEN_IN = 60;
/** How often an open layer looks for what nothing tells: a button that went off with the focus on it. In ms. */
export const FOCUS_LOOK = 300;

/** The keys that move from or press what has the focus: one that only brings the focus back goes no further. */
const LANDING_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"];

/** Whether `e` is an arrow or OK alone: a key that finds the focus lost brings it back and does nothing more. */
export const landsOnly = (e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }) =>
  LANDING_KEYS.indexOf(e.key) >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey;

/** Whether the keys go to a field or a frame of the page's own over the canvas. */
export const inPageField = (e: { target?: unknown }) => {
  const tag = (e.target as { tagName?: string } | null | undefined)?.tagName;
  return !!tag && /^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(tag);
};

/** Hears real keys before every adapter does (on the window, in the capture phase) until the returned stop. */
export function hearKeysFirst(listener: (e: KeyboardEvent) => void): () => void {
  const win = typeof document === "undefined" ? undefined : document.defaultView;
  win?.addEventListener("keydown", listener, true);
  return () => win?.removeEventListener("keydown", listener, true);
}

interface Hold {
  host: HostAdapter;
  scope: () => HostNode | undefined;
  enter: () => HostNode | undefined;
  /** Where the focus last was in it. */
  last?: FocusPath;
  /** What had the focus was disabled or hidden at the last look: one that waits for an answer is often on again at once. */
  off: boolean;
}

/** The layers that hold the focus, the one on top last. */
const holds: Hold[] = [];

const topOf = (host: HostAdapter): Hold | undefined => {
  for (let i = holds.length - 1; i >= 0; i--) if (holds[i]!.host === host) return holds[i];
  return undefined;
};

/** Whether an open layer holds the focus now ({@link holdFocus}): it then looks after it alone. */
export const focusHeld = (host: HostAdapter): boolean => !!topOf(host);

const within = (host: HostAdapter, node: HostNode, outer: HostNode | undefined): boolean => {
  if (outer) for (let n: HostNode | null = node; n; n = host.parentNode!(n)) if (n === outer) return true;
  return false;
};

/** Whether the arrows and OK have something in `node`: it is not disabled, or holds something that is not. */
export const takesFocus = (host: HostAdapter, node: HostNode): boolean => host.hasFocusable?.(node) ?? true;

/** Brings the focus back into `hold` when it is elsewhere. Returns whether it did. `now`: also from what went off just now. */
function bringBack(hold: Hold, now: boolean): boolean {
  const { host } = hold;
  const scope = hold.scope();
  if (topOf(host) !== hold || !scope) return false;
  const node = host.activeNode!();
  if (node && within(host, node, scope)) {
    // The layer itself has it while nothing in it can: until something comes.
    const fine = node === scope ? !takesFocus(host, scope) : takesFocus(host, node) && stillShown(host, node, scope);
    if (fine) hold.last = focusPath(host, node);
    if (fine || (!hold.off && !now)) {
      hold.off = !fine;
      return false;
    }
  } else if (node && !holds.some((h) => h.host === host && within(host, node, h.scope())) && (!host.layerOf || host.layerOf(node)))
    // Something else drawn over the layer (a field's own menu, a notification) keeps what it took.
    return false;
  hold.off = false;
  const back = hold.last && focusFallback(host, hold.last);
  const to = back && within(host, back, scope) ? back : (hold.enter() ?? scope);
  // The one that had it is where it was: no list moves for it.
  host.focus(to, to === hold.last?.nodes[0] ? backTo(host, hold.last) : undefined);
  const got = host.activeNode!();
  return !!got && within(host, got, scope);
}

/**
 * Keeps the focus inside `scope()` while `active()` is true and no layer opened after it does the same. Call it
 * in a component's setup. `enter`: what takes the focus when nothing in it had it yet (`scope()` itself by
 * default, which hands it on). It needs the adapter's `focusScope` and `overlay` extensions, which a layer needs anyway.
 */
export function holdFocus(host: HostAdapter, active: Accessor<boolean>, scope: () => HostNode | undefined, enter: () => HostNode | undefined = scope): void {
  if (!host.activeNode || !host.parentNode || !host.childNodes) return;
  const hold: Hold = { host, scope, enter, off: false };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;
  const release = () => {
    const at = holds.indexOf(hold);
    if (at >= 0) holds.splice(at, 1);
    clearTimeout(timer);
    stop?.();
    stop = undefined;
  };
  const look = (now: boolean) => untrack(() => bringBack(hold, now));
  createEffect(active, (on) => {
    release();
    if (!on) return;
    hold.last = undefined;
    hold.off = false;
    holds.push(hold);
    const every = setInterval(() => look(false), FOCUS_LOOK);
    const unhear = hearKeysFirst((e) => {
      if (inPageField(e) || !look(true) || !landsOnly(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    });
    stop = () => (clearInterval(every), unhear());
  });
  createEffect(
    () => (active() ? host.activeNode!() : undefined),
    (node) => {
      clearTimeout(timer);
      if (node === undefined) return;
      const own = scope();
      // Taken from it: given back before the next frame. On nothing, or not taken yet: a moment later.
      if (node && (hold.last || (own && within(host, node, own)))) microtask(() => look(false));
      else timer = setTimeout(() => look(false), TAKEN_IN);
    },
  );
  onCleanup(release);
}
