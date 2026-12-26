import { omit, type Element } from "solid-js";
import { ContextMenu as BaseContextMenu, type ContextMenuProps as BaseContextMenuProps } from "@tv-ui/base/context-menu";
import { menuLook } from "../menu";
import { useTheme } from "../theme";

export type { ContextMenuTarget } from "@tv-ui/base/context-menu";

export interface ContextMenuProps extends BaseContextMenuProps {}

/** The base ContextMenu (the app's own menu on a right click) in the theme's {@link menuLook}; `look` overrides parts of it. */
export function ContextMenu(props: ContextMenuProps): Element {
  const theme = useTheme();
  return <BaseContextMenu {...omit(props, "look")} look={{ ...menuLook(theme), ...props.look }} />;
}
