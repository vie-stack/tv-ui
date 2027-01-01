import { Show, createMemo, createSignal, onCleanup, type Element } from "solid-js";
import { isNarrow, sideInset, type ScrollMargin } from "@tv-ui/core";
import { Box, FocusScope, List, useFocus, useHost, useScrollBar, useTheme, useViewport, type HostNode, type Motion, type ScrollBarFeature } from "@tv-ui/component";
import { TopNav, topNavHeight, type NavItem } from "../top-nav";
import { SIDE_NAV_WIDTH, SideNav } from "../side-nav";
import { motionOf } from "../shared/style";

/** Where the menu sits: a bar at the top of the page, or a column on its left. */
export type NavPosition = "top" | "left";

export interface NavLayoutProps {
  /** Where the menu sits. Default `top`. */
  position?: NavPosition;
  /** The menu's items. */
  items: readonly NavItem[];
  /** The id of the current section. */
  active?: string;
  /** Enter on an item. */
  onActivate?: (id: string) => void;
  /** A wordmark: before the tabs at the top, above the items on the left. Not focusable. */
  start?: Element;
  /** Focusables after the items (a settings button): at the end of the bar, or apart under the items. */
  end?: Element;
  /**
   * At the top, where `end` sits: right after the items (`"tabs"`), or against the bar's right edge
   * (`"edge"`). On the left it is ignored. Default `"tabs"`.
   */
  endAt?: "tabs" | "edge";
  /**
   * A click or a tap on `start` at the top, and on the drawer's `header` on a phone, which also closes
   * the drawer (a logo that leads home). The remote never stops on it. Read once.
   */
  onStartPress?: () => void;
  /** What a screen reader says for `start` when it presses. Default `"Home"`. */
  startLabel?: string;
  /** The menu's list, for a screen that needs to know whether the focus is in the menu. */
  navRef?: (node: HostNode) => void;
  /** Space between the page's rows. Default `spacing.md`. */
  gap?: number;
  /**
   * The page's scroll bar, for the pointer: `scrollBar()` from `@tv-ui/component/scroll-bar`.
   * Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * With the bar fixed at the top (`fixed`), the page's scroll bar is drawn over the bar, so its track
   * runs the stage's whole height from its top edge, as a web page's bar runs beside its fixed header;
   * its thumb still maps the whole page. Without it the bar at the top covers the scroll bar's top. Give
   * it on a desktop (`isDesktop()` from `@tv-ui/app`); a phone's bar, shown only while the page
   * scrolls, can stay under the bar. No effect on the left or with `fixed={false}`, where the scroll bar
   * already runs the page's whole height. Default `false`.
   */
  scrollBarFull?: boolean;
  /**
   * The room the page keeps between the focused row and the screen's top and bottom as the remote
   * moves the focus: a number for both, or `{ start, end }` (`start` above the row, clear of a header
   * over the page; `end` below it, a peek of the next row). Needs the adapter's `scrollMargin`
   * extension (`@tv-ui/adapter-<name>/scroll-margin`); without it the page scrolls as before. Default
   * none.
   */
  scrollMargin?: number | ScrollMargin;
  /**
   * The page's first row, handed the bar to draw over itself (`HeroBanner`'s `header`): a billboard
   * whose picture reaches the top of the screen, under the menu. Up from the row's content goes to the
   * bar, Down comes back, and the bar scrolls away with the row. Without it the bar is the page's own
   * first row. On the left the bar is beside the page: it is handed `undefined`.
   */
  first?: (bar: Element | undefined) => Element;
  /**
   * The menu on the left as a rail that opens over the page instead of pushing it aside: `navRail()` from
   * `@tv-ui/block/nav-layout/rail`. Collapsed it shows the items' icons; Left from the page, or its toggle
   * at the bottom, opens it over the page under a scrim. NavLayout knows only this type, so a layout
   * without it carries none of its code. Read with `position` `left` only.
   */
  rail?: NavRailFeature;
  /**
   * The bar at the top stays at the top of the screen while the page scrolls under it (`true`), or is
   * the page's first row and scrolls away with it (`false`). Fixed, it is drawn over the page, which
   * starts with a box as tall as the bar (handed to `first` in its place, so a billboard's picture still
   * runs up under the bar); Up from the page's first row goes to the bar, Down from the bar back to
   * where the focus was in the page. Once the page has left its top the bar takes a fill
   * (`colors.background`, or `backdrop`), so the rows that pass under it do not show through its
   * labels; at the top it is clear. The bar's height is added to the start of `scrollMargin`, so the
   * focused row rests clear of it (with the adapter's `scrollMargin` extension). Needs the adapter's
   * `focusScope` extension for Up and Down (`@tv-ui/app`'s starts turn it on). Read with `position`
   * `top` only. Default `true`.
   */
  fixed?: boolean;
  /**
   * The fixed bar's fill once the page has left its top, drawn behind the bar: `Backdrop`
   * (`@tv-ui/component/backdrop`) for a frosted bar, the page blurred behind it. It is handed the bar's
   * size and an `alpha` (0 at the page's top, 1 once it scrolled). Without it the fill is
   * `colors.background`. Leave it out on a TV.
   */
  backdrop?: (props: NavBarBackdropProps) => Element;
  /**
   * The bar at the top on a narrow stage (a phone held upright, `isNarrow`): `navDrawer()` from
   * `@tv-ui/block/nav-layout/drawer`. The bar then shows `start`, `end` and a menu button at its right
   * edge, and the items move into a drawer that slides in from the left. On a wider stage, and on a
   * TV, the bar is as without it. NavLayout knows only this type, so a layout without it carries none
   * of its code.
   */
  drawer?: NavDrawerFeature;
  /** The page's rows: Up and Down move between them, and the page scrolls with the focus. */
  children?: Element;
}

/** What NavLayout hands its `backdrop`: the fixed bar's size, and whether it shows. */
export interface NavBarBackdropProps {
  width: number;
  height: number;
  /** 0 while the page is at its top, 1 once it scrolled. */
  alpha: number;
  transition: { alpha: Motion };
}

/** What NavLayout hands a {@link NavDrawerFeature}: the menu's props and the bar's size. */
export interface NavDrawerSlot {
  items: readonly NavItem[];
  active?: string;
  onActivate?: (id: string) => void;
  /** NavLayout's `start`: the wordmark, at the start of the bar. */
  start?: Element;
  /** NavLayout's `end`: focusables before the menu button (a search and a settings button). */
  end?: Element;
  /** NavLayout's `onStartPress`: a click or a tap on `start` and on the drawer's header. */
  onStartPress?: () => void;
  /** NavLayout's `startLabel`. */
  startLabel?: string;
  /** Gets the bar's List (NavLayout's `navRef`). */
  navRef: (node: HostNode) => void;
  /** The bar's size: the stage's width, a `TopNav`'s height. */
  width: number;
  height: number;
}

/** The bar at the top on a narrow stage, drawn by a feature (`navDrawer()`): see {@link NavLayoutProps.drawer}. */
export type NavDrawerFeature = (slot: NavDrawerSlot) => Element;

/**
 * What NavLayout hands a {@link NavRailFeature}: the menu's props, and the page, which the rail draws
 * beside its collapsed width.
 */
export interface NavRailSlot {
  items: readonly NavItem[];
  active?: string;
  onActivate?: (id: string) => void;
  /** NavLayout's `start`: the logo, drawn above the items. */
  header?: Element;
  /** NavLayout's `end`: focusables after the items. */
  end?: Element;
  /** Gets the items' List (NavLayout's `navRef`). */
  navRef: (node: HostNode) => void;
  /** The stage's size. */
  width: number;
  height: number;
  /** Draws the page (its list and its bar), `navPageWidth("left", width)` wide, clipped. Call it once. */
  page: () => Element;
  /** The page's List once it has mounted: focusing it gives the focus back to where it was in the page. */
  pageList: () => HostNode | undefined;
}

/** A menu on the left drawn by a feature (`navRail()`): see {@link NavLayoutProps.rail}. */
export type NavRailFeature = (slot: NavRailSlot) => Element;

/** The width a page has beside a menu at `position`, on a stage `width` wide. */
export const navPageWidth = (position: NavPosition | undefined, width: number): number => (position === "left" ? width - SIDE_NAV_WIDTH : width);

/**
 * A screen's frame with its menu at the top or on the left. At the top, the bar stays fixed over the
 * page as it scrolls (`fixed`, the default): Up from the page's first row goes to the bar, Down comes
 * back; with `fixed={false}` it is the page's first row and scrolls away with it. On a narrow stage a
 * `drawer` (`navDrawer()`) puts the items behind a menu button. On the left,
 * a `SideNav` sits beside the page (`navPageWidth` wide): Left from the content's first column opens
 * the menu, Right goes back; the page scrolls under its own column. The page ends with the screen's
 * side inset (`sideInset`: `spacing.xl`, less on a phone held upright) below its last row.
 */
export function NavLayout(props: NavLayoutProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const host = useHost();
  const focus = useFocus();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`), else none.
  const bar = useScrollBar(() => props.scrollBar);
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const width = () => navPageWidth(props.position, viewport().width);
  const height = () => viewport().height;
  // What Up from the page focuses: the bar's own list at the edge (its current tab, else its end), else the menu's list.
  let menu: HostNode | undefined;
  let barList: HostNode | undefined;
  const navRef = (n: HostNode) => {
    menu = n;
    props.navRef?.(n);
  };
  const top = () => props.position !== "left";
  const fixed = () => top() && props.fixed !== false;
  const barHeight = () => topNavHeight(theme);
  // The page left its top: the fixed bar takes its fill. Without the adapter's scroll hooks it always has it.
  const [scrolled, setScrolled] = createSignal(!(host.onScroll && host.listState));
  if (host.onScroll && host.listState) {
    const read = () => {
      const p = page();
      if (p) setScrolled((host.listState!(p)?.offset ?? 0) > 0.5);
    };
    onCleanup(host.onScroll(read));
  }
  // Fixed, the focused row rests clear of the bar: its height is added to the room above it.
  const margin = (): number | ScrollMargin | undefined => {
    const m = props.scrollMargin;
    if (!fixed()) return m;
    if (m === undefined) return { start: barHeight() };
    if (typeof m === "number") return { start: m + barHeight(), end: m };
    return { ...m, start: (m.start ?? 0) + barHeight() };
  };
  // Beside a menu on the left the page clips, so a scrolled row never draws over the open menu.
  const pageBar = () => bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: width(), height: height() });
  // Over the fixed bar, the scroll bar is drawn after it (`fixedTop`), not with the page.
  const full = () => fixed() && !!props.scrollBarFull;
  const pageList = (first: Element, clip?: boolean) => (
    <Box width={width()} height={height()} clip={clip}>
      <List ref={setPage} orientation="vertical" width={width()} gap={props.gap ?? theme.spacing.md} padding={[0, 0, sideInset(theme, viewport().width), 0]} scroll="edge" scrollMargin={margin()}>
        {props.first ? props.first(first) : first}
        {props.children}
      </List>
      <Show when={!full()}>{pageBar()}</Show>
    </Box>
  );
  // Only the answer is tracked: a live theme's switch reads every token anew and must not make the bar again.
  const drawn = createMemo(() => !!props.drawer && isNarrow(theme, viewport().width));
  const topBar = () => (
    <Show
      when={drawn()}
      fallback={
        <TopNav ref={navRef} items={props.items} active={props.active} onActivate={props.onActivate} start={props.start} end={props.end} endAt={props.endAt} onStartPress={props.onStartPress} startLabel={props.startLabel} barRef={(n: HostNode) => (barList = n)} />
      }
    >
      {props.drawer!({
        get items() {
          return props.items;
        },
        get active() {
          return props.active;
        },
        onActivate: (id) => props.onActivate?.(id),
        get start() {
          return props.start;
        },
        onStartPress: props.onStartPress,
        get startLabel() {
          return props.startLabel;
        },
        get end() {
          return props.end;
        },
        navRef,
        get width() {
          return viewport().width;
        },
        get height() {
          return barHeight();
        },
      })}
    </Show>
  );
  const Glass = props.backdrop;
  const fill = () => (scrolled() ? 1 : 0);
  // The bar fixed over the page: the page starts with a box as tall as the bar.
  const fixedTop = () => (
    <Box width={viewport().width} height={height()}>
      <FocusScope
        width={viewport().width}
        height={height()}
        // An arrow the page did not take: Up from its first row. By what is drawn, the arrows find the bar and the page themselves.
        onKeyDown={(k) => {
          const to = barList ?? menu;
          if (k.key !== "ArrowUp" || !to || host.drawnArrows) return false;
          focus(to);
          return true;
        }}
      >
        {/* Not a stop for the arrows (`skipFocus` under @solidtv/solid): Up from the first row leaves the page. */}
        {pageList(<Box width={width()} height={barHeight()} {...({ skipFocus: true } as object)} />)}
      </FocusScope>
      <FocusScope
        width={viewport().width}
        height={barHeight()}
        onKeyDown={(k) => {
          const p = page();
          if (k.key !== "ArrowDown" || !p || host.drawnArrows) return false;
          focus(p);
          return true;
        }}
      >
        {Glass ? (
          <Glass width={viewport().width} height={barHeight()} alpha={fill()} transition={{ alpha: motionOf(theme) }} />
        ) : (
          <Box width={viewport().width} height={barHeight()} color={theme.colors.background} alpha={fill()} transition={{ alpha: motionOf(theme) }} />
        )}
        {topBar()}
      </FocusScope>
      <Show when={full()}>{pageBar()}</Show>
    </Box>
  );
  const rail = () =>
    props.rail!({
      get items() {
        return props.items;
      },
      get active() {
        return props.active;
      },
      onActivate: (id) => props.onActivate?.(id),
      get header() {
        return props.start;
      },
      get end() {
        return props.end;
      },
      navRef,
      get width() {
        return viewport().width;
      },
      get height() {
        return height();
      },
      page: () => pageList(undefined, true),
      pageList: page,
    });
  return (
    <Show when={props.position === "left"} fallback={fixed() ? fixedTop() : pageList(topBar())}>
      {/* A rail opens over the page; without one the menu widens while it has focus and pushes the page aside (the row never scrolls). */}
      <Show
        when={props.rail}
        fallback={
          <List orientation="horizontal" gap={0} width={viewport().width} height={height()} scroll="none">
            <SideNav ref={navRef} items={props.items} active={props.active} onActivate={props.onActivate} header={props.start} end={props.end} height={height()} />
            {pageList(undefined, true)}
          </List>
        }
      >
        {rail()}
      </Show>
    </Show>
  );
}
