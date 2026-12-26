import { focusFill, borderWidth, hoverTint, withAlpha } from "@tv-ui/core";
import { omit, type Element } from "solid-js";
import { chevronRight } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { Box, HOVER_TINT, Menu as BaseMenu, createMenuTrigger, type MenuEntry, type MenuLook, type MenuProps as BaseMenuProps, type MenuTriggerOptions, type OmitProps, type PopupPlacement } from "@tv-ui/base";
import type { ThemeTokens } from "@tv-ui/core";
import { Button, type ButtonProps } from "../button";
import { useTheme } from "../theme";

export {
  createMenuTrigger,
  MENU_LONG_PRESS,
  type MenuAction,
  type MenuCheckbox,
  type MenuEntry,
  type MenuItem,
  type MenuItemState,
  type MenuLabel,
  type MenuLook,
  type MenuMark,
  type MenuRadio,
  type MenuSeparator,
  type MenuSubmenu,
  type MenuTrigger,
  type MenuTriggerOptions,
  type MenuTriggerProps,
  type MenuWords,
  type PopupPlacement,
} from "@tv-ui/base";

const MARK = 14;

/**
 * A menu's look in `theme`: a surface card with the theme's border, the focused item in the
 * theme's focus fill; the item under the pointer takes the theme's hover look, a destructive one
 * a faint `destructive`; a disabled one is dimmed, as a disabled button.
 */
export function menuLook(theme: ThemeTokens): MenuLook {
  const c = theme.colors;
  return {
    fontFamily: theme.typography.fontFamily,
    fontSize: theme.typography.md.fontSize,
    textColor: c.surfaceForeground,
    mutedTextColor: c.mutedForeground,
    destructiveColor: c.destructive,
    // A row in a panel shows hover with a faint fill, not the hover ring a control gets: a ring would
    // cross the rows beside it and the panel's edge.
    hoverColor: hoverTint("#00000000", c.foreground, c.background, HOVER_TINT),
    destructiveHoverColor: withAlpha(c.destructive, HOVER_TINT),
    color: c.surface,
    focusColor: focusFill(theme).fill,
    focusTextColor: focusFill(theme).ink,
    // As every disabled control of the kit.
    disabledAlpha: 0.4,
    border: { width: borderWidth(theme), color: c.border },
    radius: theme.radius.lg,
    padding: theme.spacing.xs,
    itemHeight: theme.typography.md.lineHeight + theme.spacing.md,
    itemPadding: theme.spacing.md,
    separatorColor: c.border,
    // Drawn, so they do not depend on the font having the glyphs.
    checkMark: (color) => <Box width={MARK} height={MARK} radius={theme.radius.sm} color={color} />,
    radioMark: (color) => <Box width={MARK} height={MARK} radius={theme.radius.full} color={color} />,
    submenuMark: (color) => <Icon icon={chevronRight} size={MARK} color={color} strokeWidth={2.5} />,
  };
}

export interface MenuProps extends BaseMenuProps {}

/** The base Menu in the theme's look; `look` overrides parts of it. */
export function Menu(props: MenuProps): Element {
  const theme = useTheme();
  const rest = omit(props, "look");
  return <BaseMenu {...rest} look={{ ...menuLook(theme), ...props.look }} />;
}

export interface MenuButtonProps extends OmitProps<ButtonProps, "onPress"> {
  items: readonly MenuEntry[];
  /** Default `"bottom-start"`. */
  placement?: PopupPlacement;
  /** The menu's least width. Default: the button's width. */
  menuWidth?: number;
  maxHeight?: number;
  /** The menu's name, announced when it opens. Default: the button's text. */
  menuLabel?: string;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  keys?: MenuTriggerOptions["keys"];
  look?: MenuLook;
}

/** A styled Button that opens a Menu beside it: OK, a click or a tap. Back closes the menu and focus comes back. */
export function MenuButton(props: MenuButtonProps): Element {
  const menu = createMenuTrigger({ keys: props.keys });
  const rest = omit(props, "items", "placement", "menuWidth", "maxHeight", "menuLabel", "onOpenChange", "keys", "look");
  return (
    <>
      <Button
        {...rest}
        {...menu.button}
        onPress={() => {
          menu.show();
          props.onOpenChange?.(true);
        }}
      />
      <Menu
        {...menu.menu}
        onClose={() => {
          menu.close();
          props.onOpenChange?.(false);
        }}
        items={props.items}
        placement={props.placement}
        width={props.menuWidth ?? props.width}
        maxHeight={props.maxHeight}
        label={props.menuLabel ?? props.children}
        look={props.look}
      />
    </>
  );
}
