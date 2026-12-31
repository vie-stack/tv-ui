import { focusFill, focusFills, focusRing, noRing, withAlpha } from "@tv-ui/core";
import { omit } from "solid-js";
import { chevronDown, chevronRight } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { Sidebar as BaseSidebar, type BoxStyleSheet, type OmitProps, type SidebarItemState, type SidebarProps as BaseSidebarProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { SidebarGroup, SidebarItem, SidebarItemState, SidebarSlotContext, TreeWords } from "@tv-ui/base";

export interface SidebarProps
  extends OmitProps<
    BaseSidebarProps,
    "itemStyle" | "itemTransition" | "fontFamily" | "fontSize" | "textColor" | "activeTextColor" | "mutedTextColor" | "focusTextColor" | "duration"
  > {
  /**
   * How the focused item shows focus: `"fill"` takes the theme's focus fill (`colors.focus`, its text
   * `colors.focusForeground`), `"ring"` a `muted` fill and the focus ring outside it. Default: the
   * theme's `focus.buttons`.
   */
  focusStyle?: "fill" | "ring";
}

/**
 * A styled side navigation on a `surface` panel: the current page marked with a `primary` bar and
 * bold text color, the focused item in the theme's focus fill (or on a `muted` fill with the theme's
 * ring, with `focusStyle="ring"`). With
 * `collapsed="auto"` it shows icons only until focus comes in.
 */
export function Sidebar(props: SidebarProps) {
  const theme = useTheme();
  const c = theme.colors;
  const motion = () => ({ duration: theme.motion.duration, easing: theme.motion.easing });
  const fills = () => focusFills(theme, props.focusStyle);
  const itemStyle = (s: SidebarItemState): BoxStyleSheet => ({
    width: (s.collapsed ? (props.collapsedWidth ?? 96) : (props.width ?? 360)) - 2 * theme.spacing.xs,
    color: s.active ? c.secondary : withAlpha(c.secondary, 0),
    radius: theme.radius.md,
    alpha: 1,
    border: noRing(theme),
    $focus: fills() ? { color: focusFill(theme).fill } : { color: s.active ? c.secondary : c.muted, border: focusRing(theme) },
    $disabled: { alpha: 0.4 },
  });
  const rest = omit(props, "children" as never, "focusStyle");
  return (
    <BaseSidebar
      expandMark={(open, color) => <Icon icon={open ? chevronDown : chevronRight} size={theme.typography.sm.fontSize} color={color} strokeWidth={2.5} />}
      color={c.surface}
      padding={theme.spacing.xs}
      {...rest}
      itemStyle={itemStyle}
      itemTransition={{ color: motion(), width: motion() }}
      fontFamily={theme.typography.fontFamily}
      fontSize={theme.typography.md.fontSize}
      itemHeight={theme.typography.md.lineHeight + theme.spacing.md}
      iconWidth={(props.collapsedWidth ?? 96) - 2 * theme.spacing.xs}
      textColor={c.mutedForeground}
      activeTextColor={c.foreground}
      mutedTextColor={c.mutedForeground}
      focusTextColor={fills() ? focusFill(theme).ink : undefined}
      duration={theme.motion.duration}
    />
  );
}
