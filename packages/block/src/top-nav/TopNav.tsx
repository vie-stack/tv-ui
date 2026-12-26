import { For, Show, createMemo, createSignal, omit, untrack, type Element } from "solid-js";
import { isNarrow, sideInset } from "@tv-ui/core";
import { Box, Focusable, List, Text, useTheme, useViewport, type HostLayout, type HostNode, type ListProps, type OmitProps, type ThemeTokens } from "@tv-ui/component";
import { lineOf, rowStyle, startStyle, textOf, useRowFocus } from "../shared/style";
import { navButtonGap, navButtonSide, navIcon, navIconSize, navIconStroke, type NavItem } from "../shared/nav";

export type { NavIcon, NavItem } from "../shared/nav";

export interface TopNavProps extends OmitProps<ListProps, "children" | "orientation" | "selected"> {
  items: readonly NavItem[];
  /** The id of the current section: drawn filled. */
  active?: string;
  /** Enter on a tab (or focus on one, with `activateOnFocus`). */
  onActivate?: (id: string) => void;
  /** Switches section as soon as a tab takes focus, without Enter. Default `false`. */
  activateOnFocus?: boolean;
  /** Drawn at the start of the bar, before the tabs: a wordmark, a title. Not focusable: the remote never stops on it. */
  start?: Element;
  /** Drawn at the end of the bar, after the tabs: put focusables here (a profile button) and they join the row. */
  end?: Element;
  /**
   * Where `end` sits: right after the tabs (`"tabs"`), or against the bar's right edge, less its side
   * inset (`"edge"`: a search and a settings button apart from the menu). Either way Right from the last
   * tab goes on to them. At the edge, focus given to the bar (`barRef`) lands on the current tab, or
   * on the end when no tab is current (the section the end's first button opens), and Left from
   * the end then lands on the last tab. Default `"tabs"`.
   */
  endAt?: "tabs" | "edge";
  /**
   * With `endAt="edge"`: gets the bar's own list, which holds the tabs' list (`ref`) and the end's:
   * focusing it lands on the current tab, or on the end when no tab is current.
   */
  barRef?: (node: HostNode) => void;
  /**
   * A click or a tap on `start` (a logo that leads home). The remote never stops on it: it is outside
   * the bar's lists. The mouse shows the pointer over it. Read once.
   */
  onStartPress?: () => void;
  /** What a screen reader says for `start` when it presses (`onStartPress`). Default `"Home"`. */
  startLabel?: string;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
}

/** The height of a {@link TopNav}: an `md` tab and `spacing.sm` above and below it. */
export const topNavHeight = (theme: ThemeTokens): number => lineOf(theme, "md") + 2 * theme.spacing.xs + 2 * theme.spacing.sm;

/**
 * A horizontal menu bar for the top of a screen: tabs that take focus with the theme's focus fill (`focus.buttons`),
 * the active one filled. Left and Right move between tabs; Down leaves the bar when it sits in
 * a vertical `List` with the screen's content. It keeps the screen's side inset (`sideInset`); on a
 * phone held upright (`isNarrow`) its tabs and its wordmark sit closer together.
 */
export function TopNav(props: TopNavProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const rest = omit(props, "items", "active", "onActivate", "activateOnFocus", "start", "end", "endAt", "width", "ref", "barRef", "onStartPress", "startLabel");
  const setRef = (n: HostNode) => {
    const r = props.ref;
    if (typeof r === "function") r(n);
  };
  // At the edge, with no tab current (a section the end's first button opens): focus given to the bar lands on the end.
  const current = () => props.items.some((i) => i.id === props.active);
  // The wordmark made once: `start` is an element, and each read of the prop would make it again.
  const start = createMemo(() => props.start);
  const text = textOf(theme, "md");
  const tabHeight = lineOf(theme, "md") + 2 * theme.spacing.xs;
  // With no tab current at the edge, Left from the end lands on the last tab, the one beside it.
  const activeIndex = () => {
    const at = props.items.findIndex((i) => i.id === props.active);
    return at >= 0 ? at : props.endAt === "edge" ? Math.max(0, props.items.length - 1) : 0;
  };
  // On a phone held upright the bar keeps its tabs closer, so a menu of four or five fits the width.
  const narrow = () => isNarrow(theme, viewport().width);
  const gap = () => (narrow() ? theme.spacing.md : theme.spacing.lg);
  const width = () => props.width ?? viewport().width;
  const inset = () => sideInset(theme, viewport().width);
  // The end's row: as tall as its icon buttons (a compact square around the icon on a narrow stage, shorter than the bar).
  const endHeight = () => navButtonSide(theme, viewport().width);
  const tabs = (end?: Element) => (
    <List ref={setRef} gap={theme.spacing.xs} height={tabHeight} selected={activeIndex()} {...rest} orientation="horizontal">
      <For each={props.items}>
        {(item) => {
          const active = () => item.id === props.active;
          const look = useRowFocus(theme);
          const ink = () => look.ink(active() ? theme.colors.foreground : theme.colors.mutedForeground);
          const Glyph = navIcon(item);
          return (
            <Focusable
              style={rowStyle(theme, { padding: [0, narrow() ? theme.spacing.sm : theme.spacing.md], height: tabHeight, direction: "row", align: "center", gap: theme.spacing.sm }, active() ? theme.colors.secondary : "#00000000")}
              disabled={item.disabled}
              label={active() ? `${item.label}, current` : item.label}
              href={item.href}
              onPress={() => props.onActivate?.(item.id)}
              onFocusChange={(focused) => {
                look.focus(focused);
                if (focused && props.activateOnFocus) props.onActivate?.(item.id);
              }}
            >
              {Glyph && <Glyph color={ink()} size={navIconSize(theme)} strokeWidth={navIconStroke()} />}
              <Text {...text} color={ink()}>
                {item.label}
              </Text>
            </Focusable>
          );
        }}
      </For>
      {end}
    </List>
  );
  // Not a stop for the arrows (`skipFocus` under @solidtv/solid).
  const skip = { skipFocus: true } as object;
  // The wordmark, pressed by a click or a tap when it leads somewhere; outside every list, so no key reaches it.
  const onStart = untrack(() => props.onStartPress);
  const [startWidth, setStartWidth] = createSignal(0, { ownedWrite: true });
  const startPart = () => (
    <Box direction="row" align="center" height={tabHeight} onLayout={(l: HostLayout) => setStartWidth(l.width)}>
      {onStart ? (
        <Focusable direction="row" align="center" height={tabHeight} label={props.startLabel ?? "Home"} onPress={() => onStart()} style={startStyle(theme)} {...skip}>
          {start()}
        </Focusable>
      ) : (
        start()
      )}
    </Box>
  );
  return (
    <Show
      when={props.endAt === "edge"}
      fallback={
        <Box direction="row" align="center" gap={gap()} width={width()} height={topNavHeight(theme)} padding={[0, inset()]}>
          <Show when={start()}>{startPart()}</Show>
          {tabs(props.end)}
        </Box>
      }
    >
      {/* The end at the edge: one row of the bar's width, the wordmark, the tabs, a box that takes the room between, and the end's own list. Right from the last tab goes on to it. */}
      <Box width={width()} height={topNavHeight(theme)} padding={[0, inset()]} direction="row" align="center" gap={gap()}>
        <Show when={start()}>{startPart()}</Show>
        <List
          ref={(n: HostNode) => props.barRef?.(n)}
          orientation="horizontal"
          width={width() - 2 * inset() - (start() ? startWidth() + gap() : 0)}
          height={endHeight()}
          align="center"
          gap={gap()}
          selected={current() ? 0 : 2}
          scroll="none"
        >
          {tabs()}
          <Box grow={1} height={endHeight()} {...skip} />
          <List orientation="horizontal" gap={navButtonGap(theme, viewport().width)} height={endHeight()}>
            {props.end}
          </List>
        </List>
      </Box>
    </Show>
  );
}
