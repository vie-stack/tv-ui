// The app's frame: the theme, the default scroll bars and one box of the stage's size that hears the
// Back key no screen took. Renderer-agnostic: it draws through the adapter's FocusScope (a Box under
// an adapter without one, which then hears no keys).
import { omit, untrack, type Element } from "solid-js";
import { FocusScope, useViewport, type HostKeyEvent, type HostNode, type HostRef, type ScrollBarFeature } from "@tv-ui/base";
import { ThemeProvider, darkTheme, type ThemeTokens } from "@tv-ui/component";
import { ScrollBarProvider } from "@tv-ui/component/scroll-bar";
import { defaultScrollBar } from "./scroll-bars";
import { keepFocus } from "./focus-keeper";

/** The keys that go back: a remote's Back (webOS GoBack, Tizen XF86Back), Escape, and Backspace on a keyboard. */
export const isAppBackKey = (e: HostKeyEvent): boolean => e.key === "Back" || e.key === "Escape" || e.key === "Backspace";

export interface AppFrameProps {
  /**
   * The theme of every component below. Default `darkTheme`. To switch it while the app runs (a dark
   * and light setting), give `liveTheme(() => …)` from `@tv-ui/component/theme/live` once: every node
   * is recolored in place, with nothing made again.
   */
  theme?: ThemeTokens;
  /**
   * The scroll bar every block's list and every screen's page draws by default (`useScrollBar`). Default
   * {@link defaultScrollBar}: a desktop's or a phone's bars, none on a TV. `null` turns them off: the
   * wheel and the keys still scroll.
   */
  scrollBar?: ScrollBarFeature | null;
  /** Shows the scroll bars (the app's "Show scroll bars" setting); the wheel, a drag and a swipe scroll either way. Default `true`. */
  showScrollBars?: boolean;
  /**
   * Called with Back (a remote's Back, Escape, Backspace) that no screen or block took. Return `false`
   * when there is nowhere to go back to (the first screen): the key goes on to the platform, which may
   * close the app.
   */
  onBack?: () => boolean | void;
  /**
   * The frame draws no background, so what lies behind the canvas shows wherever no screen draws: a video
   * the page plays under a see-through stage (`startVieStack({ seeThrough: true })`; @solidtv/renderer's
   * canvas clears to transparent already), under a hero whose `heroVideo()` faded its picture out. Give the
   * page itself the theme's background (the `html` element's CSS), the color the stage showed before.
   * Default `false`: a box of the stage's size in the theme's background color.
   */
  seeThrough?: boolean;
  /**
   * Keeps the focus on something that shows (`keepFocus`, `./focus-keeper`): when the focused node goes
   * and nothing takes the focus, or a key comes while nothing has it, the nearest focusable still shown
   * where it was takes it. Read once. Default `true`.
   */
  keepFocus?: boolean;
  /** The frame's node, for the focus memory's root. */
  ref?: HostRef;
  children?: Element;
}

/**
 * The root of an app's screens: the theme ({@link AppFrameProps.theme}), the default scroll bar for
 * every list below, a box of the stage's size in the theme's background color (none with
 * {@link AppFrameProps.seeThrough}), and Back.
 */
export function AppFrame(props: AppFrameProps): Element {
  const viewport = useViewport();
  const bar = props.scrollBar === undefined ? defaultScrollBar() : (props.scrollBar ?? undefined);
  const theme = () => props.theme ?? darkTheme;
  const rest = omit(props, "theme", "scrollBar", "showScrollBars", "onBack", "seeThrough", "keepFocus", "ref", "children");
  let frame: HostNode | undefined;
  if (untrack(() => props.keepFocus) !== false) keepFocus(() => frame);
  const onKeyDown = (e: HostKeyEvent) => !!props.onBack && isAppBackKey(e) && props.onBack() !== false;
  return (
    <ThemeProvider theme={theme()}>
      <ScrollBarProvider bar={bar} enabled={props.showScrollBars ?? true}>
        <FocusScope
          {...rest}
          ref={(node: HostNode) => {
            frame = node;
            const ref = untrack(() => props.ref);
            if (typeof ref === "function") (ref as (n: HostNode) => void)(node);
          }}
          width={viewport().width}
          height={viewport().height}
          color={props.seeThrough ? undefined : theme().colors.background}
          onKeyDown={onKeyDown}
        >
          {props.children}
        </FocusScope>
      </ScrollBarProvider>
    </ThemeProvider>
  );
}
