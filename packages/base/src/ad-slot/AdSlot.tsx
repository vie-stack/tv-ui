import { Show, createEffect, createMemo, createSignal, omit, untrack, type Element } from "solid-js";
import { globalScope } from "@tv-ui/core";
import { Box, Focusable, useHost, useViewport, type BoxProps, type HostNode, type HostPagePlace, type OmitProps } from "../host";
import { adsAllowed } from "./allowed";
import { loadAdScript, type AdProvider, type AdRequest } from "./providers";

/**
 * Where a slot's ad is:
 * - `"off"`: ads do not load here (a TV, an app shell, `enabled={false}`); the slot draws nothing.
 * - `"waiting"`: the slot waits for `consent`, or to show on the stage for the first time.
 * - `"loading"`: the ad's element is in the page and its network is asked to fill it.
 * - `"filled"`: an ad shows over the slot.
 * - `"unfilled"`: the network had no ad; the fallback shows.
 * - `"blocked"`: the network's script did not load (a blocker, no network); the fallback shows.
 * - `"unsupported"`: the adapter cannot lay a DOM element over the canvas (no `pagePlace` extension); the fallback shows.
 */
export type AdStatus = "off" | "waiting" | "loading" | "filled" | "unfilled" | "blocked" | "unsupported";

/** A slot's size from a stage width on: what {@link AdSlotProps.sizes} lists. */
export interface AdSize {
  /** The least stage width this size is for, in stage pixels. Default 0. */
  minWidth?: number;
  /** The slot's width, in stage pixels. Default the stage's width. */
  width?: number;
  /** The slot's height, in stage pixels. Default `width / aspect`. */
  height?: number;
  /** Width over height, for a height that follows the width. */
  aspect?: number;
}

export interface AdSlotProps extends OmitProps<BoxProps, "children" | "width" | "height"> {
  /** Makes the ad's element and fills it: `insProvider(...)` for a script and `<ins>` network, `testAdProvider()` for a test ad. Read once. */
  provider: AdProvider;
  /** The slot's width, in stage pixels. Default the stage's width. */
  width?: number;
  /** The slot's height, in stage pixels. Default `width / aspect`, else 250. */
  height?: number;
  /** Width over height, for a height that follows the width (a responsive slot). */
  aspect?: number;
  /**
   * Sizes by stage width: the last one whose `minWidth` the stage reaches wins over `width`, `height`
   * and `aspect` (a 320×50 banner on a phone, a 728×90 one from a tablet on). The box takes its size
   * before the ad loads, so nothing around it moves when the ad comes.
   */
  sizes?: readonly AdSize[];
  /** Attributes of this slot's ad element, over the provider's (the slot id, a format). Read once. */
  attributes?: Readonly<Record<string, string>>;
  /** Asks the network for a test ad (no real impression or click is counted). Read once. Default `false`. */
  test?: boolean;
  /**
   * Whether the user agreed to ads: while `false` no script loads and no ad is asked for; the slot
   * shows its fallback. Turning it `true` loads the ad. Default `true`.
   */
  consent?: boolean;
  /**
   * Whether the slot loads web ads at all. Read once. Default `adsAllowed()`: in a browser, never on a
   * TV and never in an app's own shell (a desktop or phone app). With `false` the slot draws nothing
   * and takes no room.
   */
  enabled?: boolean;
  /** Drawn in the slot while no ad shows over it: a house ad or a placeholder. */
  fallback?: Element;
  /**
   * Makes the slot a focusable the remote stops on (`onPress` on OK, `label` spoken). Read once.
   * Default `false`: the remote passes it by. An ad itself takes no key: it is a web page's element.
   */
  focusable?: boolean;
  /** Spoken when the slot takes focus (`focusable`). Default `"Advertisement"`. */
  label?: string;
  /** Called on OK while the slot has focus (`focusable`). */
  onPress?: () => void;
  /**
   * Bands of the stage the ad stays out of, in stage pixels from each edge: what the app draws over the
   * page there (a fixed menu bar at the top: `{ top: topNavHeight(theme) }`). The ad is a page element
   * above the canvas, so it would cover that; the part of the slot under it is cut off instead.
   */
  stageInset?: { top?: number; right?: number; bottom?: number; left?: number };
  /**
   * Whether something the app draws over the slot covers it now (a menu rail opened over the page): the ad
   * hides meanwhile and comes back when it turns `false`. An overlay layer (a dialog, a menu, a sheet) over
   * the slot hides it with no help.
   */
  covered?: boolean;
  /** The ad element's CSS `z-index`, over the canvas. Read once. Default 10. */
  pageZIndex?: number;
  /** Called each time the ad's {@link AdStatus} changes. */
  onStatusChange?: (status: AdStatus) => void;
}

/** The slot's size at a stage width. */
export function adSlotSize(props: Pick<AdSlotProps, "width" | "height" | "aspect" | "sizes">, stageWidth: number): { width: number; height: number } {
  let size: AdSize = props;
  for (const s of props.sizes ?? []) if ((s.minWidth ?? 0) <= stageWidth) size = s;
  const width = size.width ?? stageWidth;
  return { width, height: size.height ?? (size.aspect ? Math.round(width / size.aspect) : 250) };
}

/** Puts the ad's frame at its place on the page, clipped to the part that shows, or hides it. */
function place(frame: HTMLElement, inner: HTMLElement, at: HostPagePlace | null, shown: boolean): void {
  if (!at || !shown) {
    frame.style.display = "none";
    return;
  }
  const { box, clip } = at;
  const f = frame.style;
  f.display = "block";
  f.left = `${clip.x}px`;
  f.top = `${clip.y}px`;
  f.width = `${clip.width}px`;
  f.height = `${clip.height}px`;
  const i = inner.style;
  i.left = `${box.x - clip.x}px`;
  i.top = `${box.y - clip.y}px`;
  i.width = `${box.width}px`;
  i.height = `${box.height}px`;
}

/**
 * A web display ad at a place in the layout. The slot is a box of its size like any other, so rows and
 * lists flow around it and the remote passes it by (unless `focusable`). Its ad is a real element of the
 * web page, laid over the canvas at the box's place through the adapter's `pagePlace` extension and kept
 * there in every frame it moves: cut by the clipping boxes around it, hidden while it is off the stage or
 * under a dialog or a menu, and taken out when the slot unmounts. The provider's script loads once for
 * the page, when the first slot shows. On a TV and in an app's own shell it draws nothing by default
 * (`enabled`). The `fallback` shows while no ad does: before it loads, when none came, when the script is
 * blocked or without `pagePlace`.
 */
export function AdSlot(props: AdSlotProps): Element {
  const host = useHost();
  const viewport = useViewport();
  const enabled = untrack(() => props.enabled ?? adsAllowed());
  const [status, setStatus] = createSignal<AdStatus>(enabled ? "waiting" : "off", { ownedWrite: true });
  createEffect(status, (s) => {
    untrack(() => props.onStatusChange?.(s));
  });
  if (!enabled) return null as unknown as Element;
  const size = createMemo(() => adSlotSize(props, viewport().width));
  const [node, setNode] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const provider = untrack(() => props.provider);
  const attributes = untrack(() => props.attributes) ?? {};
  const test = !!untrack(() => props.test);
  const zIndex = untrack(() => props.pageZIndex) ?? 10;
  createEffect(
    () => ({ at: node(), agreed: props.consent ?? true }),
    ({ at, agreed }) => {
      if (!at || !agreed) return;
      const doc = globalScope.document;
      if (!host.pagePlace || !doc?.createElement || !doc.body) {
        setStatus("unsupported");
        return;
      }
      return showAd(at, doc);
    },
  );

  // Shows or hides the ad on its place when `covered` changes, while one is in the page.
  let recheck: ((covered: boolean) => void) | undefined;
  createEffect(
    () => !!props.covered,
    (covered) => recheck?.(covered),
  );

  function showAd(at: HostNode, doc: Document): () => void {
    let gone = false;
    let made = false;
    let stopFill: (() => void) | void;
    let last: HostPagePlace | null = null;
    // The frame clips the ad to the part of the slot that shows; the ad lies in it at the slot's place.
    const frame = doc.createElement("div");
    frame.setAttribute("data-tv-ui-ignore", "");
    frame.setAttribute("data-tv-ui-ad", "");
    const f = frame.style;
    f.position = "fixed";
    f.overflow = "hidden";
    f.display = "none";
    f.zIndex = String(zIndex);
    const inner = doc.createElement("div");
    inner.style.position = "absolute";
    frame.appendChild(inner);
    doc.body.appendChild(frame);
    const shows = () => {
      const s = untrack(status);
      return s === "loading" || s === "filled";
    };
    const start = (first: HostPagePlace) => {
      made = true;
      setStatus("loading");
      const request: AdRequest = { attributes, test, width: first.box.width, height: first.box.height };
      const element = provider.create(request);
      inner.appendChild(element);
      // Shown while it loads: a network measures the element it fills, which must not be hidden.
      place(frame, inner, last, true);
      const script = provider.script;
      (script ? loadAdScript(script, provider.scriptAttributes) : Promise.resolve()).then(
        () => {
          if (gone) return;
          stopFill = provider.fill(
            element,
            (filled) => {
              if (gone) return;
              setStatus(filled ? "filled" : "unfilled");
              place(frame, inner, last, filled);
            },
            request,
          );
        },
        () => {
          if (gone) return;
          setStatus("blocked");
          place(frame, inner, null, false);
        },
      );
    };
    const stopPlace = host.pagePlace!(
      at,
      (p) => {
        last = p;
        // The ad is asked for once the slot first shows on the stage (a slot far down a page waits).
        if (p && !made && !untrack(() => props.covered)) start(p);
        else place(frame, inner, p, shows() && !untrack(() => props.covered));
      },
      {
        get inset() {
          return props.stageInset;
        },
      },
    );
    // Covered by what the app draws over it: hidden, and shown again where it is now.
    recheck = (covered) => {
      if (!made && !covered && last) start(last);
      else place(frame, inner, last, shows() && !covered);
    };
    return () => {
      gone = true;
      recheck = undefined;
      stopPlace();
      if (stopFill) stopFill();
      frame.parentNode?.removeChild(frame);
      if (untrack(status) !== "off") setStatus("waiting");
    };
  }

  const rest = omit(props, "provider", "width", "height", "aspect", "sizes", "attributes", "test", "consent", "enabled", "fallback", "focusable", "label", "onPress", "stageInset", "covered", "pageZIndex", "onStatusChange", "ref");
  const ref = (n: HostNode) => {
    setNode(n);
    const own = untrack(() => props.ref);
    if (typeof own === "function") own(n);
  };
  const content = () => <Show when={status() !== "filled"}>{props.fallback}</Show>;
  return untrack(() => props.focusable) ? (
    <Focusable {...rest} ref={ref} width={size().width} height={size().height} label={props.label ?? "Advertisement"} onPress={() => props.onPress?.()}>
      {content()}
    </Focusable>
  ) : (
    <Box {...rest} ref={ref} width={size().width} height={size().height}>
      {content()}
    </Box>
  );
}
