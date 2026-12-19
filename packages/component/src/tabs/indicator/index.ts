// The sliding indicator of the styled Tabs: import { tabsIndicator } from "@tv-ui/component/tabs/indicator"
// and pass `indicator={tabsIndicator()}`. It draws the variant's selected look (the pill's fill, the
// segmented tab's raised fill, the underline, the outline, the selected chip's fill, the selected nav tab's fill) over the theme's motion. Opt-in: a bar
// without it ships none of its code.
import { roundRadius, borderWidth } from "@tv-ui/core";
import { tabsIndicator as baseIndicator, type TabsIndicatorLook, type TabsIndicatorOptions } from "@tv-ui/base/tabs/indicator";
import { useTheme } from "../../theme";
import type { StyledTabsIndicatorFeature } from "../Tabs";

export type { TabsIndicatorLook, TabsIndicatorOptions } from "@tv-ui/base/tabs/indicator";
export type { StyledTabsIndicatorFeature, StyledTabsIndicatorSlot } from "../Tabs";

/**
 * A sliding indicator for the styled Tabs' `indicator` prop: the selected look of the bar's variant,
 * drawn once behind the tabs and slid (its place and width) to the newly selected tab over the theme's
 * `motion`. Each option given wins over the variant's look. See the base `tabsIndicator`.
 */
export function tabsIndicator(options: TabsIndicatorOptions = {}): StyledTabsIndicatorFeature {
  const draw = baseIndicator(options);
  return (slot) => {
    const theme = useTheme();
    const c = theme.colors;
    const look = (): TabsIndicatorLook => {
      const v = slot.variant();
      const motion = { duration: theme.motion.duration, easing: theme.motion.easing };
      const radius = v === "pill" || v === "chip" ? theme.radius.full : theme.radius.md;
      if (v === "underline") {
        // As wide as the label, where the tab's column (its line, a gap, the 4 px line) puts it.
        const line = slot.lineHeight();
        const gap = theme.spacing.xs / 2;
        const pad = slot.padX();
        return {
          color: c.primary,
          radius: roundRadius(theme, 2),
          motion,
          place: (t) => ({ x: t.x + pad, y: t.y + (t.height - line - gap - 4) / 2 + line + gap, width: t.width - 2 * pad, height: 4 }),
        };
      }
      if (v === "outline") return { radius, border: { width: borderWidth(theme), color: c.border }, motion };
      return { color: v === "pill" || v === "chip" ? c.primary : v === "nav" ? c.secondary : c.background, radius, motion };
    };
    return draw({ ...slot, look });
  };
}
