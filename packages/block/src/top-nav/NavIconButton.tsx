import { isNarrow } from "@tv-ui/core";
import { Focusable, Icon, useTheme, useViewport, type HostNode, type IconData } from "@tv-ui/component";
import { NAV_BUTTON_ICON_SCALE, NAV_ICON_SCALE, navButtonSide, navIconSize, navIconStroke } from "../shared/nav";
import { rowStyle, useRowFocus } from "../shared/style";

export interface NavIconButtonProps {
  /** The icon, from `@tv-ui/core/icons` (`search`, `settings`, `menu`). */
  icon: IconData;
  /** What the screen reader says, and the button's name. */
  label: string;
  /** OK, a click or a tap. */
  onPress?: () => void;
  ref?: (node: HostNode) => void;
  /** The button is the current section (a search button on the search page): the menu's `secondary` fill, as a current tab. */
  current?: boolean;
  disabled?: boolean;
  /** The address of the page it opens, as `NavItem.href`. */
  href?: string;
}

/**
 * A square icon button for a menu bar's `end` (a search, a settings button) and the drawer's menu button:
 * as tall as a tab, so it lines up with the tabs and the bar's right edge; on a phone held upright
 * (`isNarrow`) a compact square around its icon, `NAV_BUTTON_SIDE` times the bar's font size (`navButtonSide`:
 * 32 CSS pixels, 4 around its 24-pixel icon), shorter than the bar; the bar's end puts `navButtonGap` between them. Its icon follows the bar's
 * font size: {@link NAV_ICON_SCALE} times it, and {@link NAV_BUTTON_ICON_SCALE} times it on a phone held
 * upright (`isNarrow`), where it stands for the control a finger looks for; its stroke as thick as the
 * label's letters (`navIconStroke`). Button-like: the theme's focus fill, the hover tint, the press fade,
 * no scale.
 */
export function NavIconButton(props: NavIconButtonProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const look = useRowFocus(theme);
  const side = () => navButtonSide(theme, viewport().width);
  const scale = () => (isNarrow(theme, viewport().width) ? NAV_BUTTON_ICON_SCALE : NAV_ICON_SCALE);
  return (
    <Focusable
      ref={(n: HostNode) => props.ref?.(n)}
      label={props.current ? `${props.label}, current` : props.label}
      disabled={props.disabled}
      href={props.href}
      onPress={() => props.onPress?.()}
      onFocusChange={look.focus}
      style={rowStyle(theme, { width: side(), height: side(), direction: "row", justify: "center", align: "center" }, props.current ? theme.colors.secondary : "#00000000")}
    >
      <Icon icon={props.icon} size={navIconSize(theme, scale())} strokeWidth={navIconStroke(scale())} color={look.ink(theme.colors.foreground)} />
    </Focusable>
  );
}
