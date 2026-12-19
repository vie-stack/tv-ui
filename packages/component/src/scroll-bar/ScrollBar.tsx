import { merge, omit, type Element } from "solid-js";
import { ScrollBar as BaseScrollBar, SCROLL_BAR_HIT, SCROLL_BAR_THICKNESS, scrollBarAcross, scrollBarRect, scrollBarShow, type ScrollBarOptions as BaseScrollBarOptions, type ScrollBarProps as BaseScrollBarProps } from "@tv-ui/base/scroll-bar";
import type { OmitProps, ScrollBarFeature, ThemeTokens } from "@tv-ui/base";
import { useTheme } from "../theme";

export { ScrollBarProvider, type ScrollBarProviderProps, type ScrollBarShow, type ScrollMetrics } from "@tv-ui/base/scroll-bar";

type Look = "track" | "thumb" | "thumbActive" | "thumbPressed";

export interface ScrollBarProps extends OmitProps<BaseScrollBarProps, Look> {}

/**
 * The theme's scroll bar: its `scrollBar` tokens, else a 5-pixel bar in a 16-pixel pointer strip, a
 * `muted` track and a `mutedForeground` thumb that turns `foreground` under the pointer and while it
 * drags.
 */
// Getters, so a theme that changes (`liveTheme`) restyles the bar in place.
function themed(theme: ThemeTokens) {
  const t = () => theme.scrollBar;
  return {
    get thickness() {
      return t()?.thickness ?? SCROLL_BAR_THICKNESS;
    },
    // Without one the bar draws its own `thickness` under the pointer too.
    get hoverThickness() {
      return t()?.hoverThickness;
    },
    get hitThickness() {
      return t()?.hitThickness ?? SCROLL_BAR_HIT;
    },
    get minThumb() {
      return t()?.minThumb ?? 48;
    },
    get track() {
      return { color: t()?.track ?? theme.colors.muted };
    },
    get thumb() {
      return { color: t()?.thumb ?? theme.colors.mutedForeground };
    },
    get thumbActive() {
      return { color: t()?.thumbActive ?? theme.colors.foreground };
    },
    // Without a token of its own, the thumb keeps its hover color while it drags.
    get thumbPressed() {
      const pressed = t()?.thumbPressed;
      return pressed && { color: pressed };
    },
    get motion() {
      return { duration: theme.motion.duration, easing: theme.motion.easing };
    },
  };
}

/**
 * A scroll bar for a List, in the theme's look: a thin `muted` track and a `mutedForeground` thumb
 * that turns `foreground` while the pointer is over it or drags it, and never grows
 * (or the theme's `scrollBar` tokens). It shows while the pointer is in use and hides after a
 * remote key. Opt-in: `import { ScrollBar } from "@tv-ui/component/scroll-bar"`.
 */
export function ScrollBar(props: ScrollBarProps): Element {
  const theme = useTheme();
  const merged = merge(themed(theme), props) as BaseScrollBarProps;
  return <BaseScrollBar {...merged} />;
}

/** Props of the bar a {@link scrollBar} feature draws. */
export type ScrollBarOptions = OmitProps<BaseScrollBarOptions, Look>;

/**
 * A scroll bar for a block's List, in the theme's look, for its `scrollBar` prop:
 * `<CardGrid scrollBar={scrollBar()} />`, `<SettingsList scrollBar={scrollBar({ show: "always" })} />`.
 * A vertical list's bar sits over its right edge. A row (a rail) gets the wheel and no bar, unless
 * `horizontal` is on: then its bar sits just under its cards.
 */
export function scrollBar(options: ScrollBarOptions = {}): ScrollBarFeature {
  const rest = omit(options, "placement", "horizontal", "show");
  return (slot) => {
    const theme = useTheme();
    const look = themed(theme);
    const rect = () => scrollBarRect(slot, scrollBarAcross(merge(look, options)), options.placement);
    return (
      <ScrollBar
        {...rest}
        show={scrollBarShow(slot, options)}
        target={slot.target}
        orientation={slot.orientation}
        x={rect().x}
        y={rect().y}
        width={rect().width}
        height={rect().height}
      />
    );
  };
}
