import { For, Show, createSignal, omit, type Element } from "solid-js";
import { Box, Focusable, List, Text, useActiveNode, useHost, useTheme, useViewport, type HostNode, type ListProps, type OmitProps } from "@tv-ui/component";
import { navIcon, navIconSize, navIconStroke, type NavItem } from "../shared/nav";
import { lineOf, motionOf, rowStyle, textOf, useRowFocus } from "../shared/style";

export type { NavIcon, NavItem } from "../shared/nav";

/** The default width of a collapsed `SideNav`: what it takes beside the content. */
export const SIDE_NAV_WIDTH = 112;

export interface SideNavProps extends OmitProps<ListProps, "children" | "orientation" | "selected" | "width"> {
  items: readonly NavItem[];
  /** The id of the current section: drawn with a bar beside it. */
  active?: string;
  /** Enter on an item (or focus on one, with `activateOnFocus`). */
  onActivate?: (id: string) => void;
  /** Switches section as soon as an item takes focus, without Enter. Default `false`. */
  activateOnFocus?: boolean;
  /** Width while the focus is outside: icons only. Default 112. */
  collapsedWidth?: number;
  /** Width while an item has focus: icons and labels. Default 360. */
  expandedWidth?: number;
  /** Keeps the labels shown when the focus is outside too. */
  expanded?: boolean;
  /** Drawn above the items: a wordmark. Not focusable. */
  header?: Element;
  /**
   * Drawn after the items, apart from them: put focusables here (a settings button) and Up and Down
   * reach them. The menu stays open while one of them has focus (under an adapter with `activeNode`
   * and `parentNode`).
   */
  end?: Element;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
}

/**
 * A vertical menu for the left edge of a screen. It shows icons while the content has focus and
 * widens to show labels when the focus enters it (Left from the content). Up and Down move between
 * items; Right goes back to the content when both sit in a horizontal `List`.
 */
export function SideNav(props: SideNavProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const rest = omit(props, "items", "active", "onActivate", "activateOnFocus", "collapsedWidth", "expandedWidth", "expanded", "header", "end", "height");
  // The item that has focus, or -1: the nav is open while one of its items has focus.
  const [focused, setFocused] = createSignal(-1);
  const host = useHost();
  const active = useActiveNode();
  let endBox: HostNode | undefined;
  // Whether the focus is in `end`: the active node or one above it is its box.
  const endFocused = () => {
    // Read first: asked before `end` is made, it still follows the focus.
    let n = active();
    if (!endBox || !host.parentNode) return false;
    for (; n; n = host.parentNode(n) ?? null) if (n === endBox) return true;
    return false;
  };
  const open = () => props.expanded || focused() >= 0 || endFocused();
  const width = () => (open() ? (props.expandedWidth ?? 360) : (props.collapsedWidth ?? SIDE_NAV_WIDTH));
  const text = textOf(theme, "md");
  const itemHeight = lineOf(theme, "md") + 2 * theme.spacing.sm;
  const glyph = lineOf(theme, "md");
  const activeIndex = () => Math.max(0, props.items.findIndex((i) => i.id === props.active));
  return (
    <Box
      direction="column"
      gap={theme.spacing.lg}
      width={width()}
      height={props.height ?? viewport().height}
      padding={[theme.spacing.xl, theme.spacing.sm]}
      color={theme.colors.surface}
      clip
      transition={{ width: motionOf(theme) }}
    >
      <Show when={props.header}>{props.header}</Show>
      <List gap={theme.spacing.xs} selected={activeIndex()} {...rest} orientation="vertical">
        {/* Keyed by id: new item objects with the same ids (labels in another language) keep their rows and the focus. */}
        <For each={props.items} keyed={(item) => item.id}>
          {(entry, index) => {
            // The item as it is now: every read goes to the latest object with this id.
            const item = new Proxy({} as NavItem, { get: (_, key) => (entry() as unknown as Record<PropertyKey, unknown>)[key] });
            const active = () => item.id === props.active;
            const look = useRowFocus(theme);
            const ink = () => look.ink(active() ? theme.colors.foreground : theme.colors.mutedForeground);
            const Glyph = navIcon(item);
            return (
              <Focusable
                style={rowStyle(theme, { direction: "row", align: "center", gap: theme.spacing.md, padding: [0, theme.spacing.sm], height: itemHeight })}
                width={(props.expandedWidth ?? 360) - 2 * theme.spacing.sm}
                disabled={item.disabled}
                label={active() ? `${item.label}, current` : item.label}
                href={item.href}
                onPress={() => props.onActivate?.(item.id)}
                onFocusChange={(has) => {
                  look.focus(has);
                  if (has) {
                    setFocused(index());
                    if (props.activateOnFocus) props.onActivate?.(item.id);
                  } else if (focused() === index()) setFocused(-1);
                }}
              >
                <Box width={4} height={glyph} radius={theme.radius.full} color={active() ? look.ink(theme.colors.foreground) : "#00000000"} />
                <Box width={glyph} height={glyph} direction="row" justify="center" align="center">
                  {Glyph ? (
                    <Glyph color={ink()} size={navIconSize(theme)} strokeWidth={navIconStroke()} />
                  ) : (
                    <Text {...text} color={ink()}>
                      {(item.icon as string | undefined) ?? item.label.slice(0, 1).toUpperCase()}
                    </Text>
                  )}
                </Box>
                <Text {...text} alpha={open() ? 1 : 0} color={look.ink(active() ? theme.colors.foreground : theme.colors.mutedForeground)}>
                  {item.label}
                </Text>
              </Focusable>
            );
          }}
        </For>
        <Show when={props.end}>
          {/* Apart from the items (the menu's gap above it), and under their glyphs: a button with
              `spacing.xs` around its glyph puts it over theirs. */}
          <Box ref={(n: HostNode) => (endBox = n)} direction="column" padding={[theme.spacing.lg, 0, 0, theme.spacing.sm + 4 + theme.spacing.md - theme.spacing.xs]}>
            {props.end}
          </Box>
        </Show>
      </List>
    </Box>
  );
}
