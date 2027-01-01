import { withAlpha, type Color, roundRadius, focusFill, focusFills, focusRing, borderWidth } from "@tv-ui/core";
import { merge, omit, untrack, type Accessor, type Element } from "solid-js";
import {
  Box,
  Tabs as BaseTabs,
  Text,
  useMeasureText,
  type BoxStyleSheet,
  type TabItem,
  type TabState,
  type TabsIndicatorSlot,
  type TabsProps as BaseTabsProps,
  type OmitProps,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type { TabItem, TabState, TabsActivation, TabWords } from "@tv-ui/base";

export type TabsVariant = "underline" | "pill" | "segmented" | "outline" | "chip" | "nav";
export type TabsSize = "sm" | "md" | "lg";

/**
 * What the styled Tabs give a sliding indicator: the base slot plus the bar's variant and measures,
 * from which `tabsIndicator()` of `@tv-ui/component/tabs/indicator` draws the variant's selected look.
 */
export interface StyledTabsIndicatorSlot extends TabsIndicatorSlot {
  variant: Accessor<TabsVariant>;
  /** A tab's padding on each side of its label. */
  padX: Accessor<number>;
  /** The label's line height. */
  lineHeight: Accessor<number>;
}

/** A sliding indicator for the styled Tabs: `tabsIndicator()` from `@tv-ui/component/tabs/indicator`. */
export type StyledTabsIndicatorFeature = (slot: StyledTabsIndicatorSlot) => Element;

export interface TabsProps
  extends OmitProps<BaseTabsProps, "tabStyle" | "fontFamily" | "fontSize" | "textColor" | "selectedTextColor" | "indicator"> {
  /**
   * Default `"underline"`. `"chip"`: each tab a rounded chip filled with `colors.secondary`, the
   * selected one with `colors.primary` (a row of filters over a list of results). `"nav"`: the look
   * of a menu bar's items (`TopNav`'s), so a page's sections match the app's menu: every tab clear with
   * `colors.mutedForeground` text, the selected one filled with `colors.secondary` and its text in
   * `colors.foreground`, `radius.md` corners.
   */
  variant?: TabsVariant;
  /** Default `"md"`. */
  size?: TabsSize;
  /** A tab's widest; a longer label is cut short with an ellipsis. */
  maxTabWidth?: number;
  /**
   * How the focused tab shows focus: `"fill"` takes the theme's focus fill (`colors.focus`, its text
   * `colors.focusForeground`), `"ring"` draws the focus ring outside it. Default: the theme's
   * `focus.buttons`, `"fill"` in the built-in themes.
   */
  focusStyle?: "fill" | "ring";
  /**
   * Slides the selected look (the pill's fill, the segmented tab's raised fill, the underline, the
   * outline) from tab to tab over the theme's motion instead of switching it at once:
   * `tabsIndicator()` from `@tv-ui/component/tabs/indicator`. Read once. Default none.
   */
  indicator?: StyledTabsIndicatorFeature;
  /**
   * With a sliding `indicator`, `false` leaves a finger's press to the indicator's slide: the tab shows no press fill.
   * Default `true`: the fill other controls show. Without an indicator the fill always shows.
   */
  pressFill?: boolean;
}

/**
 * A styled tab bar: `underline` (a line under the selected tab, for a page's top navigation),
 * `pill`, `segmented` (a track the selected tab sits raised in), `outline`, `chip` (filled chips, the
 * selected one in the primary color) or `nav` (a menu bar's items: the selected one in the secondary
 * fill, the others clear). The focused tab takes
 * the theme's focus fill (or its focus ring, with `focusStyle="ring"`); a badge is drawn as a small pill after the label.
 */
export function Tabs(props: TabsProps) {
  const theme = useTheme();
  const measure = useMeasureText();
  const c = theme.colors;
  const variant = () => props.variant ?? "underline";
  const text = () => theme.typography[props.size ?? "md"];
  const padX = () => theme.spacing[props.size === "sm" ? "sm" : props.size === "lg" ? "lg" : "md"];
  const height = () => text().lineHeight + 2 * theme.spacing.xs + (variant() === "underline" ? theme.spacing.xs : 0);
  const motion = () => ({ duration: theme.motion.duration, easing: theme.motion.easing });
  const fills = () => focusFills(theme, props.focusStyle);
  // With a sliding indicator, it draws the selected look (fill, underline, border) and the tabs do not.
  const slides = !!untrack(() => props.indicator);
  // A tab with no fill is clear in the selected fill's own color: a fade to it from "#00000000" goes through grey.
  const clear = (): Color => withAlpha(variant() === "pill" || variant() === "chip" ? c.primary : variant() === "nav" ? c.secondary : c.background, 0);
  // With a focus ring the ring alone shows the focus: a focused tab that is not the chosen one never looks chosen.
  const lit = (s: TabState) => s.focused && fills();
  const fill = (s: TabState): Color => {
    if (lit(s)) return focusFill(theme).fill;
    if (!slides && (variant() === "pill" || variant() === "chip") && s.selected) return c.primary;
    // A chip's own fill hides a sliding indicator: the selected chip goes clear as the indicator covers it.
    if (variant() === "chip") return slides && s.covered ? withAlpha(c.secondary, 0) : c.secondary;
    if (!slides && variant() === "segmented" && s.selected) return c.background;
    if (!slides && variant() === "nav" && s.selected) return c.secondary;
    return clear();
  };
  const ink = (s: TabState): Color => {
    if (lit(s)) return focusFill(theme).ink;
    // `covered`: the selected look lies under the label (with a sliding indicator, from when it covers half of it).
    if ((variant() === "pill" || variant() === "chip") && s.covered) return c.primaryForeground;
    if (variant() === "chip") return c.secondaryForeground;
    return s.covered ? c.foreground : c.mutedForeground;
  };
  // A badge's pill never takes the fill it sits on: the selected pill's primary, a segmented track's secondary.
  const badge = (s: TabState): { fill: Color; ink: Color } => {
    if ((variant() === "pill" || variant() === "chip") && s.covered) return { fill: c.primaryForeground, ink: c.primary };
    if (variant() === "chip" && !lit(s)) return { fill: c.background, ink: c.foreground };
    if ((variant() === "segmented" && !s.covered && !lit(s)) || (variant() === "nav" && s.covered && !lit(s))) return { fill: c.background, ink: c.foreground };
    return { fill: c.secondary, ink: c.secondaryForeground };
  };
  // A row without a width fits what it holds (the padding centers it): the label's column below has
  // the width of its text, which the underline under it takes as well.
  // A chip has its label's width and its padding as its own: a row that fits what it holds would leave
  // the padding out of its width under @tv-ui/adapter-solidtv, and the chips' places (a skeleton's)
  // are worked out from it.
  const chipWidth = (s: TabState) => {
    const item = props.items[s.index];
    return variant() === "chip" && item && !props.tab ? labelWidth(item) + badgeWidth(item) + 2 * padX() : undefined;
  };
  const tabStyle = (s: TabState): BoxStyleSheet => ({
    direction: "row",
    align: "center",
    width: chipWidth(s),
    height: height(),
    padding: [0, padX()],
    color: fill(s),
    radius: variant() === "pill" || variant() === "chip" ? theme.radius.full : theme.radius.md,
    scale: 1,
    alpha: 1,
    border: { width: !slides && variant() === "outline" && s.selected ? borderWidth(theme) : 0, color: variant() === "outline" ? c.border : c.ring },
    $focus: fills() ? { scale: theme.focus.scale } : { scale: theme.focus.scale, border: focusRing(theme) },
    // `pressFill={false}`: a press answers with the indicator's slide alone.
    ...(slides && props.pressFill === false ? { $active: {} } : undefined),
    $disabled: { alpha: 0.4 },
  });
  const fullWidth = (item: TabItem) => Math.ceil(measure(item.label, { fontFamily: theme.typography.fontFamily, fontSize: text().fontSize }));
  const maxWidth = (item: TabItem) => (props.maxTabWidth === undefined ? undefined : props.maxTabWidth - 2 * padX() - badgeWidth(item));
  const labelWidth = (item: TabItem) => Math.min(fullWidth(item), maxWidth(item) ?? Infinity);
  const label = (item: TabItem, s: () => TabState) => {
    const max = () => maxWidth(item);
    const full = () => fullWidth(item);
    const width = () => labelWidth(item);
    // Only a label that does not fit is given a width (and cut short): a wider text box would sit off center.
    const cut = () => (max() !== undefined && full() > max()! ? max() : undefined);
    return (
      <Box direction="column" align="center" gap={variant() === "underline" ? theme.spacing.xs / 2 : 0} width={width() + badgeWidth(item)}>
        <Box direction="row" align="center" gap={theme.spacing.xs}>
          <Text
            fontFamily={theme.typography.fontFamily}
            fontSize={text().fontSize}
            lineHeight={text().lineHeight}
            color={ink(s())}
            width={cut()}
            maxLines={cut() === undefined ? undefined : 1}
          >
            {item.label}
          </Text>
          {item.badge !== undefined && (
            <Box direction="row" align="center" height={theme.typography.sm.lineHeight} padding={[0, theme.spacing.xs]} radius={theme.radius.full} color={badge(s()).fill}>
              <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} color={badge(s()).ink}>
                {String(item.badge)}
              </Text>
            </Box>
          )}
        </Box>
        {variant() === "underline" && (
          <Box width={width() + badgeWidth(item)} height={4} radius={roundRadius(theme, 2)} color={s().selected && !slides ? c.primary : withAlpha(c.primary, 0)} transition={{ color: motion() }} />
        )}
      </Box>
    );
  };
  const badgeWidth = (item: TabItem) =>
    item.badge === undefined
      ? 0
      : theme.spacing.xs + 2 * theme.spacing.xs + measure(String(item.badge), { fontFamily: theme.typography.fontFamily, fontSize: theme.typography.sm.fontSize });
  const rest = omit(props, "variant", "size", "maxTabWidth", "tab", "focusStyle", "indicator", "pressFill");
  const indicator = untrack(() => props.indicator);
  // The bar's look through getters, in a merge made once: a theme that changes (`liveTheme`) restyles it in place.
  const segmented = () => variant() === "segmented";
  const merged = merge(
    {
      get color() {
        return segmented() ? c.secondary : undefined;
      },
      get radius() {
        return segmented() ? theme.radius.lg : undefined;
      },
      get padding() {
        return segmented() ? theme.spacing.xs : undefined;
      },
      get gap() {
        return segmented() || variant() === "underline" || variant() === "nav" ? theme.spacing.xs : theme.spacing.sm;
      },
    },
    rest,
  );
  return (
    <BaseTabs
      {...merged}
      tabStyle={tabStyle}
      tab={props.tab ?? label}
      tabTransition={{ scale: motion(), color: motion() }}
      indicator={indicator && ((slot) => indicator({ ...slot, variant, padX, lineHeight: () => text().lineHeight }))}
    />
  );
}
