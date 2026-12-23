import { createMemo, merge, omit } from "solid-js";
import { Text, type OmitProps } from "@tv-ui/base";
import { AdSlot as BaseAdSlot, type AdSlotProps as BaseAdSlotProps } from "@tv-ui/base/ad-slot";
import { focusRing, noRing } from "@tv-ui/core";
import { useTheme } from "../theme";

export { adSlotSize, adsAllowed, forgetAdScripts, insProvider, isAppShell, isTVBrowser, loadAdScript, testAdProvider } from "@tv-ui/base/ad-slot";
export type { AdProvider, AdRequest, AdSize, AdStatus, InsProviderOptions, TestAdProviderOptions } from "@tv-ui/base/ad-slot";

export interface AdSlotProps extends OmitProps<BaseAdSlotProps, "fallback"> {
  /** Drawn while no ad shows (a house ad). Default: the slot's `caption`, centered on a `surface` fill. */
  fallback?: BaseAdSlotProps["fallback"];
  /** The text the default fallback shows. Default `"Advertisement"`. */
  caption?: string;
}

/**
 * A web display ad at a place in the layout, with the theme's look: a `surface` fill with `radius.md`
 * corners under the ad, the slot's `caption` in `mutedForeground` while no ad shows, and the outer
 * focus ring when it is `focusable`. See the base AdSlot for how the ad is placed over the canvas.
 */
export function AdSlot(props: AdSlotProps) {
  const theme = useTheme();
  const c = theme.colors;
  // A memo of the theme: a live theme reads it again, a static one never.
  const style = createMemo(() => ({ border: noRing(theme), $focus: { border: focusRing(theme) } }));
  const caption = () => (
    <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={c.mutedForeground}>
      {props.caption ?? "Advertisement"}
    </Text>
  );
  const rest = omit(props, "caption", "fallback");
  // Getters in a merge made once: a theme that changes recolors it in place.
  const merged = merge(
    {
      get color() {
        return c.surface;
      },
      get radius() {
        return theme.radius.md;
      },
      direction: "row" as const,
      justify: "center" as const,
      align: "center" as const,
      get style() {
        return props.focusable ? style() : undefined;
      },
    },
    rest,
  );
  return <BaseAdSlot {...merged} fallback={props.fallback ?? caption()} />;
}
