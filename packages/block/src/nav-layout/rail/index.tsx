// The menu on the left as a rail that opens over the page (NavLayout's `rail`). Opt-in: a layout without
// `rail={navRail()}` carries none of it.
import { For, Show, createContext, createEffect, createMemo, createSignal, onCleanup, untrack, useContext, type Accessor, type Element } from "solid-js";
import { Box, Focusable, FocusScope, Icon, List, Text, useFocus, useHost, useReducedMotion, useScrollBar, useTheme, type HostLayout, type HostNode, type Motion, type ThemeTokens } from "@tv-ui/component";
import { chevronLeft, chevronRight } from "@tv-ui/core/icons";
import { navIcon, navIconSize, navIconStroke, type NavIcon, type NavItem } from "../../shared/nav";
import { isBack, lineOf, motionOf, rowStyle, textOf, useRowFocus } from "../../shared/style";
import { SIDE_NAV_WIDTH } from "../../side-nav";
import type { NavRailFeature, NavRailSlot } from "../NavLayout";

export type { NavRailFeature, NavRailSlot } from "../NavLayout";

/** What the rail gives its `backdrop`: `Backdrop`'s props it sets. */
export type NavRailBackdropProps = {
  width?: number;
  height?: number;
  transition?: { width?: Motion };
  onActive?: (active: boolean) => void;
};

/** The least width of an open rail by default: its icons and their labels. */
export const NAV_RAIL_OPEN_WIDTH = 360;

export interface NavRailOptions {
  /**
   * The rail's least width while open, over the page. Default {@link NAV_RAIL_OPEN_WIDTH}. It opens wider when a
   * row's label needs it (every `NavRailButton` in it: the items, the `end`'s, the toggle with either label), so
   * the longest label keeps as much room after it as before its icon, in any language. Collapsed it is
   * `SIDE_NAV_WIDTH` (112) wide, what NavLayout leaves it beside the page.
   */
  openWidth?: number;
  /** The toggle's label while the rail is collapsed: shown beside its icon, and spoken. Default `"Expand menu"`. */
  expandLabel?: string;
  /** The toggle's label while the rail is open. Default `"Collapse menu"`. */
  collapseLabel?: string;
  /**
   * A frosted rail: pass `Backdrop` (`@tv-ui/component/backdrop`), and what is behind the rail is drawn
   * blurred with a tint over it (the theme's `backdrop`: a blur of 28, `surface` at 65%) instead of a
   * solid `surface`; while the blur is drawn, the scrim over the page keeps `backdrop.scrim` (half) of
   * its strength. Needs the adapter's `backdrop` extension; without it, or where the GPU cannot or is too
   * slow, the rail is solid and the scrim full. Leave it out on a TV. A rail without it carries none of it.
   */
  backdrop?: (props: NavRailBackdropProps) => Element;
  /**
   * Back (Escape, Backspace, a remote's Back) that the page leaves gives the focus to the current
   * section's item, opening the rail, as Left from the page's first column does; Back again from there
   * goes on as the app's Back (the screen before, or the exit question on the first screen), so it never
   * turns back and forth between the page and the rail. A rail opened another way closes on Back, as
   * without it. A page that takes Back itself (a dialog, a field) keeps it. Default `false`.
   */
  backToMenu?: boolean;
}

/**
 * The menu on the left as a rail, for NavLayout's `rail`: collapsed by default, a column of the items'
 * icons (`NavItem.icon`, a vector `NavIcon` or a glyph) under the `start` (a logo mark, centered), the
 * block of both centered top to bottom, and a toggle at the bottom (on a stage shorter than all of it the
 * logo stays at the top, `end` and the toggle at the bottom, and only the items scroll between them: the keys,
 * the wheel, a drag and the app's scroll bar). It opens over the page, never
 * moving it: `openWidth` wide with the items' labels, a scrim (`colors.overlay`) over the page, its
 * width, the labels and the scrim on the theme's `motion` (at once under reduced motion).
 *
 * Open while the focus is in it: Left from the page's first column lands on the current section's
 * item, and a click on the toggle opens it the same way. Right, Back (Escape) or the toggle give the
 * focus back to the page where it was, and so close it; so does a click or a tap on the scrim, which
 * presses nothing behind it. Choosing an item closes it: the current section gives the focus back to
 * the page, another one leaves the focus where it is for the screen that section shows (its own
 * `autofocus`). With `backToMenu`, Back from the page opens it on the current item too. Needs the
 * adapter's `focusScope` extension (`@tv-ui/app`'s starts turn it on).
 */
export function navRail(options: NavRailOptions = {}): NavRailFeature {
  return (slot) => <NavRail slot={slot} options={options} />;
}

/** What a rail's rows read: whether it is open, and how wide a row is now. */
interface RailState {
  open: Accessor<boolean>;
  rowWidth: Accessor<number>;
  motion: Accessor<Motion>;
  /** A row of the rail was pressed: the rail closes. */
  chose: () => void;
  /** A row's width with its whole label: the rail opens at least that wide. */
  fit: (need: Accessor<number>) => void;
}

const RailContext = createContext<RailState | null>(null);

/** Padding of the rail on its sides: the rows' room for their focus fill. */
const sidePad = (theme: ThemeTokens) => theme.spacing.sm;
/** A row's height: one `md` line and `spacing.sm` above and below. */
const rowHeight = (theme: ThemeTokens) => lineOf(theme, "md") + 2 * theme.spacing.sm;
/** The icon's box: as wide as an `md` line is high. */
const glyphOf = (theme: ThemeTokens) => lineOf(theme, "md");
/** Room before a row's icon: its middle at the middle of the collapsed rail. */
const leadOf = (theme: ThemeTokens) => (SIDE_NAV_WIDTH - 2 * sidePad(theme) - glyphOf(theme)) / 2;
/** Room after a row's label: as much as before its icon, so a label never runs to the fill's edge. */
const trailOf = leadOf;
/** A row's width with a label `label` wide: the icon's room, the icon, the gap, the label, the room after it. */
const rowNeed = (theme: ThemeTokens, label: number) => leadOf(theme) + glyphOf(theme) + theme.spacing.md + Math.ceil(label) + trailOf(theme);

interface RowProps {
  label: string;
  /** The vector icon, or a glyph of text. */
  icon: NavIcon | string;
  /** The row is the current section: a `secondary` fill and `foreground` ink. */
  current?: boolean;
  disabled?: boolean;
  /** The address of the page it opens, as `NavItem.href`. */
  href?: string;
  ref?: (node: HostNode) => void;
  onPress: () => void;
  onFocusChange?: (focused: boolean) => void;
}

/**
 * A row of an open rail: the icon centered in the collapsed width, the label beside it while the rail is
 * open. Put one in NavLayout's `end` (a settings button) to look like the items: it reads the rail it
 * is in. Button-like: the theme's focus fill, the hover tint, a finger's press tint, no scale.
 */
export function NavRailButton(props: RowProps) {
  const theme = useTheme();
  const rail = useContext(RailContext);
  const look = useRowFocus(theme);
  const open = () => rail?.open() ?? false;
  const idle = () => (props.current ? theme.colors.foreground : theme.colors.mutedForeground);
  const host = useHost();
  const glyph = glyphOf(theme);
  const text = textOf(theme, "md");
  const lead = leadOf(theme);
  const gap = theme.spacing.md;
  const font = { fontFamily: text.fontFamily, fontSize: text.fontSize };
  const labelWidth = createMemo(() => Math.ceil(host.measureText(props.label, font)));
  // The row with its whole label: the rail opens that wide (a language's longer labels widen it).
  rail?.fit(() => rowNeed(theme, labelWidth()));
  // What a narrower rail leaves the label (outside a rail, or a fixed `openWidth` it fits in): cut with an ellipsis.
  const labelRoom = () => Math.max(0, (rail?.rowWidth() ?? SIDE_NAV_WIDTH - 2 * sidePad(theme)) - lead - glyph - gap - trailOf(theme));
  const Glyph = typeof props.icon === "function" ? props.icon : undefined;
  return (
    <Focusable
      ref={(n: HostNode) => props.ref?.(n)}
      style={rowStyle(theme, { direction: "row", align: "center", gap, padding: [0, 0, 0, lead], height: rowHeight(theme) }, props.current ? theme.colors.secondary : "#00000000")}
      width={rail?.rowWidth() ?? SIDE_NAV_WIDTH - 2 * sidePad(theme)}
      transition={{ width: rail?.motion() ?? motionOf(theme) }}
      disabled={props.disabled}
      label={props.current ? `${props.label}, current` : props.label}
      href={props.href}
      onPress={() => {
        rail?.chose();
        props.onPress();
      }}
      onFocusChange={(has) => {
        look.focus(has);
        props.onFocusChange?.(has);
      }}
    >
      <Box width={glyph} height={glyph} direction="row" justify="center" align="center">
        {Glyph ? (
          <Glyph color={look.ink(idle())} size={navIconSize(theme)} strokeWidth={navIconStroke()} />
        ) : (
          <Text {...text} color={look.ink(idle())}>
            {props.icon as string}
          </Text>
        )}
      </Box>
      <Box height={glyph} direction="row" align="center" alpha={open() ? 1 : 0} transition={{ alpha: rail?.motion() ?? motionOf(theme) }}>
        <Text {...text} color={look.ink(idle())} width={Math.min(labelWidth(), labelRoom())} maxLines={1}>
          {props.label}
        </Text>
      </Box>
    </Focusable>
  );
}

/** Makes `of` once, where it is drawn (in the rail's context) and untracked, and draws it with `children`; nothing when it is none. */
function Once(props: { of: () => Element | undefined; children: (made: Element) => Element }) {
  const made = untrack(props.of);
  return made ? untrack(() => props.children(made)) : null;
}

function NavRail(props: { slot: NavRailSlot; options: NavRailOptions }) {
  const theme = useTheme();
  const host = useHost();
  const text = textOf(theme, "md");
  const font = { fontFamily: text.fontFamily, fontSize: text.fontSize };
  const focus = useFocus();
  const reduced = useReducedMotion();
  const slot = props.slot;
  // The focus is in the rail: it is open, unless an item was just chosen.
  const [within, setWithin] = createSignal(false);
  const [chosen, setChosen] = createSignal(false);
  const open = () => within() && !chosen();
  // Set for the turn in which the focus comes into the rail: a click on the toggle that opens it, not one that closes it.
  let arrived = false;
  // The rail was opened by Back from the page (`backToMenu`): Back from it is the app's.
  let byBack = false;
  const back = (key: string) => isBack(key) || key === "Backspace";
  const pad = sidePad(theme);
  // Every row's width with its whole label, as each reports it: the rail opens as wide as the widest needs.
  const [needs, setNeeds] = createSignal<Accessor<number>[]>([]);
  const openWidth = createMemo(() => needs().reduce((w, need) => Math.max(w, need() + 2 * pad), props.options.openWidth ?? NAV_RAIL_OPEN_WIDTH));
  const width = () => (open() ? openWidth() : SIDE_NAV_WIDTH);
  const motion = (): Motion => (reduced() ? { duration: 0 } : motionOf(theme));
  const items: HostNode[] = [];
  const activeIndex = () => Math.max(0, slot.items.findIndex((i) => i.id === slot.active));
  // Back where the focus was, where it shows: no list moves (`scroll: false`), so a page the wheel, a drag
  // or a finger scrolled while the focus stayed on a row out of view stays where the user left it, as a
  // layer gives its opener the focus back. The next key brings that row back (`nearestVisible`: the one in view).
  const toPage = () => {
    const page = slot.pageList();
    if (page) focus(page, { scroll: false });
  };
  const toItem = () => {
    const item = items[activeIndex()];
    if (item) focus(item);
  };
  const state: RailState = {
    open,
    rowWidth: () => width() - 2 * pad,
    motion,
    chose: () => setChosen(true),
    // A row reports itself as it is made and leaves as it goes: written after the render, never during it.
    fit: (need) => {
      void Promise.resolve().then(() => setNeeds((all) => [...all, need]));
      onCleanup(() => void Promise.resolve().then(() => setNeeds((all) => all.filter((n) => n !== need))));
    },
  };
  const toggleLabel = () => (open() ? (props.options.collapseLabel ?? "Collapse menu") : (props.options.expandLabel ?? "Expand menu"));
  const Toggle: NavIcon = (p) => <Icon icon={open() ? chevronLeft : chevronRight} color={p.color} size={p.size} strokeWidth={p.strokeWidth} />;
  const pageWidth = () => slot.width - SIDE_NAV_WIDTH;
  const Glass = props.options.backdrop;
  const glass = !!Glass;
  // The blur is drawn: a lighter scrim.
  const [frosted, setFrosted] = createSignal(false);
  // Where the parts go. The logo, the items and the end lie in one block; while it fits beside the toggle (at least
  // `apart` from it, as between the items and the end) it is centered top to bottom in the room above the toggle, and
  // the rail's room above and below narrows from `spacing.xl` down to `spacing.sm` on a short stage. Shorter still,
  // the logo stays at the top and the end and the toggle at the bottom, and only the items scroll between them, in a
  // box that clips them: the keys keep the focused item in view, the wheel, a drag and the app's scroll bar (drawn in
  // the rail's side padding, never over a row) move them by pixels.
  const apart = theme.spacing.lg + theme.spacing.xs;
  const row = rowHeight(theme);
  const itemGap = theme.spacing.xs;
  const [headerHeight, setHeaderHeight] = createSignal(0);
  const [endHeight, setEndHeight] = createSignal(0);
  const headerBlock = () => (headerHeight() > 0 ? headerHeight() + theme.spacing.lg : 0);
  const endBlock = () => (endHeight() > 0 ? apart + endHeight() : 0);
  const itemsHeight = () => Math.max(0, slot.items.length * (row + itemGap) - itemGap);
  const blockHeight = () => headerBlock() + itemsHeight() + endBlock();
  const spare = () => slot.height - blockHeight() - apart - row;
  const padY = () => Math.max(theme.spacing.sm, Math.min(theme.spacing.xl, Math.floor(spare() / 2)));
  const fits = () => spare() >= 2 * padY();
  // The room above the toggle, and the items' box: all of them while they fit, else what the logo and the end leave
  // (at least a row: on a stage too short even for that, the whole rail scrolls to the focused row, as before).
  const room = () => slot.height - 2 * padY() - row;
  const viewport = () => (fits() ? itemsHeight() : Math.max(row, room() - apart - headerBlock() - endBlock()));
  const crammed = () => !fits() && room() - apart - headerBlock() - endBlock() < row;
  const above = () => (fits() ? Math.floor((room() - blockHeight()) / 2) : 0);
  const below = () => (fits() ? room() - above() - blockHeight() : apart);
  // The item Up from the end lands on: the one the focus was on last while the rail holds it, else the current one.
  const [lastItem, setLastItem] = createSignal(0);
  const selectedItem = () => (within() ? lastItem() : activeIndex());
  const [itemList, setItemList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const bar = useScrollBar();
  const scroll = host.scroll;
  // With no scroll bar to take them, the wheel and the trackpad still scroll the items by pixels.
  if (scroll && !untrack(bar)) {
    createEffect(itemList, (node) => {
      if (!node) return;
      let at = { content: 0, viewport: 0, offset: 0 };
      const stopWatch = scroll.watch(node, "vertical", (next) => (at = next));
      const stopWheel = scroll.wheel(node, "vertical", (delta, smooth) => {
        const next = Math.max(0, Math.min(at.content - at.viewport, at.offset + delta));
        if (Math.abs(next - at.offset) < 0.5) return false;
        at = { ...at, offset: next };
        scroll.scrollTo(node, "vertical", next, smooth);
        return true;
      });
      return () => {
        stopWatch();
        stopWheel();
      };
    });
  }
  // The toggle's two labels: the rail opens wide enough for either, so it never changes width as it opens.
  for (const label of [() => props.options.expandLabel ?? "Expand menu", () => props.options.collapseLabel ?? "Collapse menu"]) {
    const w = createMemo(() => host.measureText(label(), font));
    state.fit(() => rowNeed(theme, w()));
  }
  const scrim = () => (!open() ? 0 : frosted() ? (theme.backdrop?.scrim ?? 0.5) : 1);
  return (
    <RailContext value={state}>
      <Box width={slot.width} height={slot.height}>
        <FocusScope
          x={SIDE_NAV_WIDTH}
          width={pageWidth()}
          height={slot.height}
          // An arrow the page did not take: Left from its first column.
          onKeyDown={(k) => {
            const toMenu = props.options.backToMenu && back(k.key);
            if (k.key !== "ArrowLeft" && !toMenu) return false;
            toItem();
            byBack = !!toMenu;
            return true;
          }}
        >
          {slot.page()}
        </FocusScope>
        {/* The scrim over the page while the rail is open; a press on it closes the rail and presses nothing behind. */}
        <Box x={SIDE_NAV_WIDTH} width={pageWidth()} height={slot.height} color={theme.colors.overlay ?? "#000000cc"} alpha={scrim()} transition={{ alpha: motion() }} />
        <Show when={open()}>
          <Focusable
            skipFocus
            x={SIDE_NAV_WIDTH}
            width={pageWidth()}
            height={slot.height}
            label={props.options.collapseLabel ?? "Collapse menu"}
            style={{ color: "#00000000", $hover: { color: "#00000000" }, $active: { color: "#00000000" } }}
            onPointerDown={() => {
              toPage();
              return true;
            }}
          />
        </Show>
        {/* The frosted rail: its own `surface` where the blur is not drawn. */}
        {Glass && <Glass width={width()} height={slot.height} transition={{ width: motion() }} onActive={(on) => setFrosted(on)} />}
        {/* Open over the page while it has the focus: the arrows stay in it, and Right closes it. */}
        <FocusScope
          trap
          width={width()}
          height={slot.height}
          color={glass ? "#00000000" : theme.colors.surface}
          clip
          transition={{ width: motion() }}
          onFocusWithin={(has) => {
            setWithin(has);
            setChosen(false);
            if (!has) byBack = false;
            if (has) {
              arrived = true;
              void Promise.resolve().then(() => (arrived = false));
            }
          }}
          onKeyDown={(k) => {
            if (k.key !== "ArrowRight" && (!back(k.key) || byBack)) return false;
            toPage();
            return true;
          }}
        >
          <List orientation="vertical" width={width()} height={slot.height} padding={[padY() + above(), pad, padY(), pad]} gap={0} scroll={crammed() ? "edge" : "none"}>
            {/* Only boxes that hold a focusable in this list: one with none would take the focus nowhere. */}
            <Box direction="column">
              {/* The logo and the end are made in the rail's context (an `end` row reads it); their heights are measured. */}
              <Once of={() => slot.header}>
                {(header) => (
                  <Box width={SIDE_NAV_WIDTH - 2 * pad} direction="row" justify="center" padding={[0, 0, theme.spacing.lg, 0]}>
                    <Box direction="column" onLayout={(l: HostLayout) => setHeaderHeight(Math.round(l.height || 0))}>
                      {header}
                    </Box>
                  </Box>
                )}
              </Once>
              {/* The items: only they scroll, in a box that clips the rest, when the rail is shorter than its parts. */}
              <Box clip width={width() - 2 * pad} height={viewport()}>
                <List
                  ref={(n: HostNode) => {
                    setItemList(n);
                    slot.navRef(n);
                  }}
                  orientation="vertical"
                  // A place of its own to scroll from: @solidtv/solid's scrolling, turned on once it no longer fits, starts from it.
                  y={0}
                  width={width() - 2 * pad}
                  height={viewport()}
                  gap={itemGap}
                  selected={selectedItem()}
                  scroll={fits() ? "none" : "edge"}
                >
                  <For each={slot.items}>
                    {(item: NavItem, index: Accessor<number>) => (
                      <NavRailButton
                        ref={(n) => (items[index()] = n)}
                        label={item.label}
                        icon={navIcon(item) ?? (item.icon as string | undefined) ?? item.label.slice(0, 1).toUpperCase()}
                        current={item.id === slot.active}
                        disabled={item.disabled}
                        href={item.href}
                        onPress={() => {
                          const id = item.id;
                          slot.onActivate?.(id);
                          // The section shown: back to its page. Another: its screen takes the focus.
                          if (id === slot.active) toPage();
                        }}
                        onFocusChange={(has) => {
                          if (!has) return;
                          setChosen(false);
                          setLastItem(index());
                        }}
                      />
                    )}
                  </For>
                </List>
              </Box>
            </Box>
            <Once of={() => slot.end}>
              {(end) => (
                <Box direction="column" padding={[apart, 0, 0, 0]}>
                  <Box direction="column" onLayout={(l: HostLayout) => setEndHeight(Math.round(l.height || 0))}>
                    {end}
                  </Box>
                </Box>
              )}
            </Once>
            <Box direction="column" padding={[below(), 0, 0, 0]}>
              <NavRailButton
                label={toggleLabel()}
                icon={Toggle}
                onPress={() => {
                  setChosen(false);
                  if (arrived || !open()) toItem();
                  else toPage();
                }}
              />
            </Box>
          </List>
          {/* The items' scroll bar (the app's default), in the rail's padding at its right edge: never over a row. */}
          <Show when={!fits() && !crammed()}>
            {bar()?.({ target: itemList, orientation: "vertical", x: 0, y: padY() + above() + headerBlock(), width: width(), height: viewport() })}
          </Show>
        </FocusScope>
      </Box>
    </RailContext>
  );
}
