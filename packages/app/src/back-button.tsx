// A Back button for a screen with no menu bar (a title's page that opens on its full-bleed picture): a
// round button in the stage's top left corner, over the page, for a mouse and a finger. A TV's remote
// has its own Back, so on a TV it draws nothing and the keys never reach it. It goes back a screen in
// the app's history, or to the app's first screen when the page was opened directly (a deep link, a
// reload), never out of the app. It slides up out of the way while the page scrolls down and comes
// back as it scrolls up or reaches its top. Opt-in: an app that does not import it carries none of it.
import { Show, createMemo, createSignal, onCleanup, untrack, type Element } from "solid-js";
import { focusFill, roundRadius, sideInset, type Color, type ThemeTokens } from "@tv-ui/core";
import { arrowLeft } from "@tv-ui/core/icons";
import { Box, Focusable, Icon, useFocusVisible, useHost, useReducedMotion, useTheme, useViewport, type HostAdapter, type HostNode } from "@tv-ui/component";
import { stage, startsWithPointer } from "./stage";
import type { Navigation } from "./router";

/** The least side of the button in CSS pixels: a finger's target. */
export const BACK_BUTTON_MIN = 44;
/** The button's fill: black at 45%, so the white arrow reads over any picture, in a dark or a light theme. */
export const BACK_BUTTON_FILL: Color = "#00000073";
/** Its fill under the mouse: black at 62%. */
export const BACK_BUTTON_HOVER: Color = "#0000009e";
const INK: Color = "#ffffffff";

/** How far the page scrolls one way, in CSS pixels, before the button hides (down) or shows again (up): less is a finger's jitter. */
export const BACK_BUTTON_SCROLL = 12;
/** How long it takes to slide out of the way or back, in milliseconds. */
export const BACK_BUTTON_SLIDE = 180;

/** Where {@link hideOnScroll} is: whether the button is hidden, and the page's offset the next turn is measured from. */
export interface HideOnScroll {
  hidden: boolean;
  /** The highest place (the least offset) since it last showed, or the lowest (the most) since it last hid. */
  from: number;
}

/**
 * The button's next state for the page's scroll `offset` (stage pixels from the page's top): it
 * hides once the page went `step` down from the highest place since it showed, past `top` (the
 * button's own bottom edge), and shows once the page went `step` up from the lowest place since it
 * hid, or comes within `top` of the page's top. A move shorter than `step` either way changes nothing.
 */
export function hideOnScroll(state: HideOnScroll, offset: number, top: number, step: number): HideOnScroll {
  if (offset <= top) return { hidden: false, from: offset };
  if (state.hidden) return state.from - offset >= step ? { hidden: false, from: offset } : { hidden: true, from: Math.max(state.from, offset) };
  return offset - state.from >= step ? { hidden: true, from: offset } : { hidden: false, from: Math.min(state.from, offset) };
}

/**
 * The page under the button: the outermost list among `list` and the lists around it that lies in
 * `parent` (the node the button was rendered in, beside the page), or `null` when `list` is elsewhere
 * (a dialog, another screen).
 */
function pageOf(host: HostAdapter, list: HostNode, parent: HostNode): HostNode | null {
  let page: HostNode | null = null;
  for (let n: HostNode | null = list; n; n = host.parentNode!(n)) {
    if (n === parent) return page;
    if (host.listState!(n)) page = n;
  }
  return null;
}

/** What {@link backOrHome} needs of the navigation. */
export type BackNavigation = Pick<Navigation, "root" | "depth" | "back" | "replace">;

/**
 * Back a screen while the app has added history entries (the screen it came from shows again, its
 * focus given back); on the entry the app was opened at (a deep link, a reload), the app's first
 * screen in its place (`home`, a path under the root, default the root), so the button never leaves
 * the app.
 */
export function backOrHome(nav: BackNavigation, home = ""): void {
  if (nav.depth() > 0) nav.back();
  else nav.replace(nav.root + home.replace(/^\/+/, ""), 0);
}

/** The side of the button in stage pixels: {@link BACK_BUTTON_MIN} CSS pixels at `ratio`, or a line of `md` text with `spacing.xs` around it when that is more. */
export const backButtonSide = (theme: ThemeTokens, ratio: number = stage.ratio): number =>
  Math.max(Math.round(BACK_BUTTON_MIN / (ratio || 1)), theme.typography.md.lineHeight + 2 * theme.spacing.xs);

/**
 * Where a page's first row starts clear of the button: below it by `spacing.md`, from the stage's
 * top, on a stage `width` wide. Give it to a page whose top left corner holds its content (a title's
 * page on a TV-like layout: TitleDetail's `top`). `undefined` where the button does not show (`show`,
 * default {@link startsWithPointer}), so the page keeps its own default.
 */
export function backButtonRoom(theme: ThemeTokens, width: number, options: { ratio?: number; show?: boolean } = {}): number | undefined {
  if (!(options.show ?? startsWithPointer())) return undefined;
  return sideInset(theme, width) + backButtonSide(theme, options.ratio) + theme.spacing.md;
}

export interface BackButtonProps {
  /** The app's navigation: a press goes {@link backOrHome}. */
  nav?: BackNavigation;
  /** The first screen a press on a page opened directly goes to, a path under the root. Default the root. */
  home?: string;
  /** Called by a click or a tap in place of {@link backOrHome}. */
  onPress?: () => void;
  /** What a screen reader says. Default `"Back"`. */
  label?: string;
  /**
   * Whether it shows. Default: where the app starts with a mouse, a trackpad or a touch screen, and
   * never on a TV ({@link startsWithPointer}). Read where it draws.
   */
  show?: boolean;
  /** CSS pixels per stage pixel, for its least size (44 CSS pixels). Default the stage's ({@link stage}). Read once. */
  ratio?: number;
  /**
   * Whether it slides up out of the way while the page under it scrolls down (the wheel, a trackpad,
   * a finger and its glide, the keys), and back as the page scrolls up by 12 CSS pixels or reaches its
   * top. Default `true`; `false` keeps it in place. Hidden, it takes no press. The page is the
   * outermost list rendered beside the button; it needs the adapter's `onScroll`, `listState` and
   * `parentNode` (on in `@tv-ui/app`'s starts), and without them the button stays. Read once.
   */
  hideOnScroll?: boolean;
}

/**
 * A round Back button with the arrow icon, in the stage's top left corner at the screen's side inset
 * (16 CSS pixels on a phone held upright, `sideInset`), over the page: render it after the page, in a
 * box that does not scroll, so it stays where it is while the page scrolls under it. It is at least
 * 44 CSS pixels wide, black at 45% with a white arrow, so it reads over any picture in either theme;
 * the mouse darkens its fill, a press fades it (the kit's press look), and the cursor is a pointer.
 * The remote never stops on it: it is in no list (and `skipFocus` under @solidtv/solid). Shown with a
 * pointer only ({@link BackButtonProps.show}). While the page under it scrolls down it slides up out
 * of the stage and fades (180 ms, no scale), and it comes back as the page scrolls up by 12 CSS pixels
 * or reaches its top ({@link BackButtonProps.hideOnScroll}).
 */
export function BackButton(props: BackButtonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  const visible = useFocusVisible();
  const ratio = untrack(() => props.ratio ?? stage.ratio);
  const shown = startsWithPointer();
  const [focused, setFocused] = createSignal(false, { ownedWrite: true });
  const [hidden, setHidden] = createSignal(false, { ownedWrite: true });
  const reduced = useReducedMotion();
  const host = useHost();
  const slide = () => (reduced() ? { duration: 0 } : { duration: BACK_BUTTON_SLIDE, easing: theme.motion.easing });
  // Follows the page's scroll while the button shows (never on a TV): the lists that moved, the
  // outermost of them beside the button. The box the ref gives tells where the button lies.
  let box: HostNode | undefined;
  const follow = () => {
    if (untrack(() => props.hideOnScroll) === false || !host.onScroll || !host.listState || !host.parentNode) return;
    let page: HostNode | null = null;
    let state: HideOnScroll = { hidden: false, from: 0 };
    // Read where the page is going once a frame, not at each target it is sent to: one key may send it on
    // and back again (the reveal, then the margins or the nearest row in view), which is no scroll at all,
    // and a step down then up again would show the button over the page.
    let waiting: (() => void) | undefined;
    let max: number | undefined;
    const settle = () => {
      waiting?.();
      waiting = undefined;
      const list = page ? host.listState!(page) : null;
      if (!list) return;
      // A page that got shorter (a tab or a season with fewer rows) holds its end: the offset that moved up
      // with it is no scroll of the user's, and the button stays as it was.
      // A finger's fling pulls the page past its ends (overscroll's rubber band) and it springs back: read the
      // offset within the page, so the spring back from past its end is no scroll up.
      const at = Math.max(0, Math.min(list.offset, list.max));
      const shrunk = max !== undefined && list.max < max && at >= list.max - 1;
      max = list.max;
      if (shrunk) state = { hidden: state.hidden, from: at };
      else state = hideOnScroll(state, at, inset() + side(), BACK_BUTTON_SCROLL / (ratio || 1));
      setHidden(state.hidden);
    };
    onCleanup(() => waiting?.());
    onCleanup(
      host.onScroll((lists) => {
        const parent = box && host.parentNode!(box);
        if (!parent) return;
        for (const list of lists ?? []) page = pageOf(host, list, parent) ?? page;
        if (waiting) return;
        if (host.frames) waiting = host.frames(settle);
        else {
          const timer = setTimeout(settle, 16);
          waiting = () => clearTimeout(timer);
        }
      }),
    );
  };
  const side = () => backButtonSide(theme, ratio);
  const inset = () => sideInset(theme, viewport().width);
  // One sheet per theme: a live theme recolors it in place.
  const sheet = createMemo(() => ({
    color: BACK_BUTTON_FILL,
    $hover: { color: BACK_BUTTON_HOVER },
    $focus: { color: focusFill(theme).fill },
  }));
  const press = () => {
    if (props.onPress) props.onPress();
    else if (props.nav) backOrHome(props.nav, props.home);
  };
  // Not a stop for the arrows (`skipFocus` under @solidtv/solid); in no list, so no key reaches it.
  const skip = { skipFocus: true } as object;
  return (
    <Show when={props.show ?? shown}>
      {(() => {
        follow();
        return (
          <Box
            ref={(n: HostNode) => (box = n)}
            x={inset()}
            y={hidden() ? -side() : inset()}
            width={side()}
            height={side()}
            alpha={hidden() ? 0 : 1}
            transition={{ y: slide(), alpha: slide() }}
          >
            <Focusable
              width={side()}
              height={side()}
              radius={roundRadius(theme, side() / 2)}
              direction="row"
              justify="center"
              align="center"
              label={props.label ?? "Back"}
              onPress={press}
              disabled={hidden()}
              onFocusChange={(f: boolean) => setFocused(f)}
              style={sheet()}
              {...skip}
            >
              <Icon icon={arrowLeft} size={Math.round(side() / 2)} color={focused() && visible() ? focusFill(theme).ink : INK} />
            </Focusable>
          </Box>
        );
      })()}
    </Show>
  );
}
