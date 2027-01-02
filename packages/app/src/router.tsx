// Routes for a remote, on @solidjs/router: one route per screen, each with its own URL, opened as a
// stack of history entries so the remote's Back and the browser's Back are the same step. On the
// entry the app was opened at (a deep link, a reload) Back opens the screen's parent instead
// (`info.parent`). Going back to a screen gives the focus back (./focus-memory). A static host that
// has no file at a deep URL (GitHub Pages) serves its 404 page, which comes back to the root with
// `?route=<path>`: `restoreRoute` puts the URL back before the router reads it. Every way to go back
// takes one path (./back): the remote's Back, Escape and Backspace, the browser's Back (`popstate`:
// its button, a phone's Back gesture, a shortcut), the mouse's back button and the desktop's shortcuts
// close an open layer first, then go back a screen; on the first screen a TV's app asks, then exits
// (./exit-confirm).
import { useBeforeLeave, useLocation, useNavigate, type Navigator } from "@solidjs/router";
import { createSignal, omit, onCleanup, runWithOwner, type Element } from "solid-js";
import { useHost, type HostNode } from "@tv-ui/base";
import { LinkProvider } from "@tv-ui/base/link";
import { AppFrame, type AppFrameProps } from "./frame";
import { forgetFocus, useFocusMemory } from "./focus-memory";
import { appRoot } from "./browser";
import { canExit, exitApp, listenBackButtons, sendBack, type BackButtonOptions } from "./back";
import { ExitConfirm, type ExitConfirmText } from "./exit-confirm";

export { appRoot };

declare module "@solidjs/router" {
  interface RouteInfo {
    /** The screen under this one, relative to the root, for Back on the entry the app opened at. */
    parent?: (params: Record<string, string | undefined>) => string;
  }
}

/** The key of `history.state` that counts the entries the app added above the one it opened at. */
export const DEPTH_KEY = "tvDepth";

/**
 * Back from a static host's 404 page (`?route=<path>`): puts the path it was asked for back in the URL.
 * Call before the router starts (`createNavigation` does).
 */
export function restoreRoute(root: string = appRoot(), param = "route"): void {
  const redirected = new URLSearchParams(location.search).get(param);
  if (redirected !== null) history.replaceState(history.state, "", root + redirected.replace(/^\/+/, "") + location.hash);
}

/** What `createNavigation` needs of the router: its matches for a path, for Back on the first entry. */
export interface NavigationOptions {
  /** The app's root URL, ending in "/". Default {@link appRoot}. */
  root?: string;
  /** The router's matches for a path, deepest last: `(path) => Router.match(path)`. */
  match: (path: string) => readonly { info?: { parent?: (params: Record<string, string | undefined>) => string }; params: Record<string, string | undefined> }[];
  /**
   * Leaves the app, from Back on the first screen (no entry the app added, no `info.parent`) once
   * {@link confirmExit} is answered: return `true` when it did. Default {@link exitApp}: LG webOS goes
   * back to where the app was opened from, Samsung Tizen exits, and anywhere else the key goes on
   * unhandled (a phone shell then closes the app). `false` leaves the key unhandled everywhere.
   */
  exit?: (() => boolean | void) | false;
  /**
   * Back on the first screen asks before the app exits ({@link ExitConfirm}: the question, Exit and
   * Cancel, the focus on Cancel; Back again or Cancel keeps the app open), where the app can exit: on
   * webOS and Tizen with the default `exit` (`canExit`), anywhere with an `exit` of the app's own.
   * Give its texts in the app's language here, or a function read each time it opens (i18n). `false`
   * exits at once. Default: on, in English.
   */
  confirmExit?: ExitConfirmText | (() => ExitConfirmText) | false;
  /**
   * The mouse's back button and the desktop's Back shortcuts (Alt+Left; Cmd+[ and Cmd+Left on a Mac,
   * never while text is typed), heard by the frame and sent down the same path as the remote's Back,
   * so a desktop app with no browser bar goes back too. `false` leaves them to the browser. Default `true`.
   */
  backButtons?: BackButtonOptions | false;
}

/** The app's screen stack over the router: see {@link createNavigation}. */
export interface Navigation {
  /** The app's root URL, ending in "/". */
  readonly root: string;
  /** How many history entries the app has added above the one it was opened at. */
  depth(): number;
  /** Opens `to` over the current screen, as a new history entry; Back returns. */
  push(to: string | { toString(): string }): void;
  /** Shows `to` in place of the current screen (a top-bar section); the depth stays, so Back leads where it led. */
  replace(to: string | { toString(): string }, depth?: number): void;
  /** Starts over at `to` (after picking a profile): Back from there does not return to the screens before. */
  reset(to: string | { toString(): string }): void;
  /**
   * Back: the previous history entry while the app has added some; on the entry it was opened at,
   * the screen's parent (`info.parent`) in its place. Returns `false` on a screen without one.
   * While a step back is still under way (the browser takes it a moment later) it does nothing and
   * returns `true`: presses that come faster than the history never go further than one screen.
   */
  back(): boolean;
  /**
   * The router's root layout: {@link AppFrame} with Back going {@link back} and the focus given back on
   * every entry shown again. Render it as the router's child: `<Router>{(p) => <nav.Frame>{p.children}</nav.Frame>}</Router>`.
   * A `Link` below it with a path of the app's own goes there by {@link push}, a screen on the stack.
   */
  Frame(props: NavigationFrameProps): Element;
}

/** {@link Navigation.Frame}'s props: the app frame's, and the screen shown. */
export interface NavigationFrameProps extends Omit<AppFrameProps, "onBack" | "ref"> {
  /**
   * The node of the screen shown, for an app that keeps another screen mounted (hidden) beside it: the
   * focus memory then keeps and gives back what is in this one alone, wherever it sits among the
   * others. Default: the whole frame.
   */
  screen?: () => HostNode | undefined;
}

const entryKey = (pathname: string, depth: number) => `${depth} ${pathname}`;

/** How long after the mouse's back button or a shortcut the browser's own Back for it is held back, in ms. */
const BUTTON_ECHO = 500;

/** How long a step in the history may take to arrive (its `popstate`) before Back is heard again without it, in ms. */
const STEP_WAIT = 2000;

/**
 * The screen stack of an app on @solidjs/router: `push`, `replace`, `reset` and `back` over the
 * router's `navigate`, which `Frame` binds. Create it next to the router; `match` is read only when
 * Back runs, so it may name the router made after it.
 */
export function createNavigation(options: NavigationOptions): Navigation {
  const root = options.root ?? appRoot();
  restoreRoute(root);
  let navigate: Navigator | undefined;
  const depth = (): number => {
    const at = (history.state as Record<string, unknown> | null)?.[DEPTH_KEY];
    return typeof at === "number" ? at : 0;
  };
  const go = (to: string, at: number, replace: boolean) => {
    forgetFocus(entryKey(new URL(to, location.href).pathname, at));
    navigate!(to, { replace, state: { [DEPTH_KEY]: at } });
  };
  const replace = (to: string | { toString(): string }, at = depth()) => go(String(to), at, true);
  // Back that came from the browser's history (`popstate`), which has already gone back: `back()` then
  // only says it would (`reached`). `own`: the step under way is one the app itself asked of the history.
  let fromHistory = false;
  let reached = false;
  let own = false;
  let echoUntil = 0;
  // The history steps later than it is asked to, and until then `depth()` reads the entry being left:
  // while a step is under way (the app's own, or the router's that undoes one a layer took) another
  // Back is taken and does nothing, or it would go one entry too far, out of the app from its second.
  let stepUntil = 0;
  let step: { readonly defaultPrevented: boolean } | undefined;
  const stepping = () => performance.now() < stepUntil;
  const stepBack = (steps: number) => {
    own = true;
    stepUntil = performance.now() + STEP_WAIT;
    history.go(-steps);
  };

  function Frame(props: NavigationFrameProps): Element {
    navigate = useNavigate();
    const location = useLocation();
    let frame: HostNode | undefined;
    useFocusMemory(
      () => (props.screen ? props.screen() : frame),
      () => entryKey(location.pathname, ((location.state as Record<string, unknown> | null)?.[DEPTH_KEY] as number | undefined) ?? depth()),
    );
    // Key handlers can run under an owner where Solid refuses signal writes: navigate with none.
    const exit = options.exit ?? exitApp;
    const confirm = options.confirmExit ?? {};
    // The question needs the adapter's Overlay; without one the app exits at once, as before.
    const asks = confirm !== false && !!exit && !!useHost().Overlay && (!!options.exit || canExit());
    const [asking, setAsking] = createSignal(false);
    const leave = () => {
      if (!exit) return false;
      if (!asks) return exit() === true;
      runWithOwner(null, () => setAsking(true));
      return true;
    };
    const onBack = () => (runWithOwner(null, back) as boolean) || (!fromHistory && leave());
    // The browser's Back (its button, a phone's Back gesture, a shortcut it runs itself): the same
    // Back down the focus path. A layer or a screen that takes it keeps the entry (the router steps
    // forward again); one that reaches back() lets the router show the entry the browser went to.
    useBeforeLeave((e) => {
      if (typeof e.to !== "number") return;
      step = e;
      if (e.to >= 0) return;
      if (own) return void (own = false);
      if (Date.now() < echoUntil) return e.preventDefault();
      fromHistory = true;
      reached = false;
      try {
        if (sendBack() && !reached) e.preventDefault();
      } finally {
        fromHistory = false;
      }
    });
    // After the router's own listener, which was added first: a step it refused is being undone now.
    const arrived = () => {
      stepUntil = step?.defaultPrevented ? performance.now() + STEP_WAIT : 0;
      step = undefined;
    };
    window.addEventListener("popstate", arrived);
    onCleanup(() => window.removeEventListener("popstate", arrived));
    if (options.backButtons !== false)
      onCleanup(
        listenBackButtons(() => {
          echoUntil = Date.now() + BUTTON_ECHO;
          sendBack();
        }, options.backButtons),
      );
    return (
      <LinkProvider navigate={(to) => runWithOwner(null, () => push(to))}>
        <AppFrame {...omit(props, "screen", "children")} ref={(n: HostNode) => (frame = n)} onBack={onBack}>
          {props.children}
          {asks && (
            <ExitConfirm
              open={asking()}
              onOpenChange={(open) => setAsking(open)}
              onExit={() => {
                setAsking(false);
                if (exit) exit();
              }}
              text={typeof confirm === "function" ? confirm() : confirm || undefined}
            />
          )}
        </AppFrame>
      </LinkProvider>
    );
  }

  function back(): boolean {
    if (fromHistory) return (reached = true);
    if (stepping()) return true;
    if (depth() > 0) {
      stepBack(1);
      return true;
    }
    const matches = options.match(location.pathname);
    const match = matches[matches.length - 1];
    const parent = match?.info?.parent?.(match.params);
    if (parent === undefined) return false;
    go(root + parent, 0, true);
    return true;
  }

  const push = (to: string | { toString(): string }) => go(String(to), depth() + 1, false);
  const reset = (to: string | { toString(): string }): void => {
    // Counted from where a step under way lands, never from the entry it leaves.
    if (stepping()) return window.addEventListener("popstate", () => reset(to), { once: true });
    const steps = depth();
    if (steps === 0) return replace(to, 0);
    window.addEventListener("popstate", () => replace(to, 0), { once: true });
    stepBack(steps);
  };
  return {
    root,
    depth,
    push,
    replace,
    reset,
    back,
    Frame,
  };
}
