import { merge } from "solid-js";
import { List as BaseList, VirtualList as BaseVirtualList, type ListProps, type VirtualListProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export type { ListProps, VirtualListProps, ListScroll, ScrollBarFeature, ScrollBarSlot, FocusMaskFeature, FocusMaskSlot, FocusPlace } from "@tv-ui/base";
export { useScrollBar } from "@tv-ui/base";

// The theme's tokens are read through getters, in a merge made once: a theme that changes (`liveTheme`)
// then sets the new value on the node, and never makes the list or its children again.

/** The base List with the theme's medium spacing between items; an explicit `gap` wins. */
export function List(props: ListProps) {
  const theme = useTheme();
  const merged = merge({ get gap() { return theme.spacing.md; } }, props);
  return <BaseList {...merged} />;
}

/** The base VirtualList with the theme's medium spacing between items; an explicit `gap` wins. */
export function VirtualList<T>(props: VirtualListProps<T>) {
  const theme = useTheme();
  const merged = merge({ get gap() { return theme.spacing.md; } }, props) as VirtualListProps<T>;
  return <BaseVirtualList {...merged} />;
}
