// The bar at the top on a narrow stage, its items in a drawer from the left (NavLayout's `drawer`).
// Opt-in: a layout without `drawer={navDrawer()}` carries none of it.
import { For, Show, createMemo, createSignal, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import { sideInset } from "@tv-ui/core";
import { Box, Focusable, List, Sheet, Text, useHost, useScrollBar, useTheme, useViewport, type HostLayout, type HostNode, type HostPointerEvent, type HostPointerUpEvent, type SheetPull, type ThemeTokens } from "@tv-ui/component";
import { menu } from "@tv-ui/core/icons";
import { navButtonGap, navButtonSide, navIcon, navIconSize, navIconStroke, type NavItem } from "../../shared/nav";
import { NavIconButton } from "../../top-nav/NavIconButton";
import { CLEAR_PRESS, lineOf, rowStyle, startStyle, textOf, useRowFocus } from "../../shared/style";
import type { NavDrawerFeature, NavDrawerSlot } from "../NavLayout";

export type { NavDrawerFeature, NavDrawerSlot } from "../NavLayout";

/** What the drawer hands its `menuButton`: a button that opens it. */
export interface NavMenuButtonProps {
  /** What the button says to a screen reader (`menuLabel`). */
  label: string;
  onPress: () => void;
  ref: (node: HostNode) => void;
}

/** What the drawer hands its `backdrop`: the panel's size. */
export interface NavDrawerBackdropProps {
  width: number;
  height: number;
}

export interface NavDrawerOptions {
  /** The menu button's label, spoken and given to `menuButton`. Default `"Menu"`. */
  menuLabel?: string;
  /** The label of the drawer's empty space, which a tap closes. Default `"Close menu"`. */
  closeLabel?: string;
  /** The drawer's width. Default: 80% of the stage's width, at most 640. */
  width?: number;
  /** Drawn at the top of the drawer, above the items: a wordmark. Called each time the drawer opens. */
  header?: () => Element;
  /**
   * The menu button, for a button that looks like the app's others. Default: the kit's `menu` icon in
   * a `NavIconButton` (`@tv-ui/block/top-nav`) as tall as a tab, its icon sized from the bar's font, with the theme's focus fill.
   */
  menuButton?: (props: NavMenuButtonProps) => Element;
  /**
   * A frosted drawer: pass `Backdrop` (`@tv-ui/component/backdrop`), and the page is drawn blurred
   * behind it instead of a solid `surface`. Needs the adapter's `backdrop` extension; without it, or
   * where the GPU cannot, it is solid. A drawer without it carries none of it.
   */
  backdrop?: (props: NavDrawerBackdropProps) => Element;
}

/** A finger (or a mouse) moves this far before a press is a drag. */
const SLOP = 12;
/** Let go past this share of the drawer's width, it closes. */
const CLOSE_SHARE = 1 / 3;
/** Let go moving left at least this fast (pixels a millisecond), it closes: a fling. */
const FLING = 0.5;
/** A drag's speed is read over its last moves, back this far (ms). */
const SPEED_WINDOW = 100;

/**
 * The bar at the top on a narrow stage, for NavLayout's `drawer`: the `start` (a wordmark) on the left,
 * and at the right edge the `end` (a search, a settings button) and the menu button after them, the
 * last one at the edge. The menu button opens a drawer that slides in from the left (the styled `Sheet`,
 * `side="left"`) with the `header` and the items, the current one filled, the focus on it. Choosing an
 * item calls `onActivate` and closes it; so do a tap on the scrim, Back and Escape. A finger or the mouse
 * dragging left on the drawer or the scrim pulls the drawer with it, the scrim fading: let go past a
 * third of its width, or flung left, it closes; else it eases back. A mostly vertical drag is left to
 * the items, which scroll under the header when the screen is too short for all of them. On a wide stage and on a TV NavLayout keeps its tabs and never calls it.
 */
export function navDrawer(options: NavDrawerOptions = {}): NavDrawerFeature {
  return (slot) => <NavDrawer slot={slot} options={options} />;
}

/** The press handlers a drawer's drag puts on a row, its empty space and the scrim. */
interface DragHandlers {
  /** The node it is on: a point is read on the stage, since the node moves with the drawer. */
  ref: (node: HostNode) => void;
  onPointerDown: (e: HostPointerEvent) => boolean;
  onPointerMove: (e: HostPointerEvent) => boolean;
  onPointerUp: (e: HostPointerUpEvent) => void;
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

function NavDrawer(props: { slot: NavDrawerSlot; options: NavDrawerOptions }) {
  const theme = useTheme();
  const viewport = useViewport();
  const host = useHost();
  const slot = props.slot;
  const [open, setOpenSignal] = createSignal(false);
  const [pull, setPull] = createSignal<SheetPull>({ by: 0 });
  const rows: HostNode[] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  const later = (ms: number, run: () => void) => void timers.push(setTimeout(run, ms));
  onCleanup(() => timers.forEach(clearTimeout));
  const setOpen = (on: boolean) => {
    // Opened again: in place, whatever the last drag left.
    if (on) setPull({ by: 0 });
    setOpenSignal(on);
  };
  const activeIndex = () => Math.max(0, slot.items.findIndex((i) => i.id === slot.active));
  const size = () => props.options.width ?? Math.min(640, Math.round(slot.width * 0.8));
  const tab = lineOf(theme, "md") + 2 * theme.spacing.xs;
  const label = () => props.options.menuLabel ?? "Menu";
  // The items' box: as tall as they are while they fit under the header; on a shorter screen the header stays and
  // they scroll in what is left (the keys, the wheel, a finger), a fill's room (`lg`) kept below the last one.
  const [headerHeight, setHeaderHeight] = createSignal(0);
  const [itemList, setItemList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const itemsHeight = () => Math.max(0, slot.items.length * (rowHeight(theme) + theme.spacing.xs) - theme.spacing.xs);
  const itemsTop = () => theme.spacing.lg + (headerHeight() > 0 ? headerHeight() + theme.spacing.lg : 0);
  const itemsRoom = () => Math.max(rowHeight(theme), viewport().height - itemsTop() - theme.spacing.lg);
  const fits = () => itemsHeight() <= itemsRoom();
  const itemsBox = () => Math.min(itemsHeight(), itemsRoom());
  const bar = useScrollBar();
  const close = () => setOpen(false);
  const choose = (id: string) => {
    setOpen(false);
    slot.onActivate?.(id);
  };
  const enter = () => (theme.motion.sheet?.enter.duration ?? 300) + 50;

  // One drag at a time, from a row, the drawer's empty space or the scrim.
  let press: { x: number; y: number; moved: boolean; by: number; moves: { x: number; t: number }[] } | null = null;
  const letGo = (by: number, speed: number) => {
    if (by <= 0) return setPull({ by: 0 });
    if (by >= size() * CLOSE_SHARE || speed <= -FLING) {
      // Its motion back on a frame before it leaves, from where it was.
      setPull({ by });
      later(0, close);
      return;
    }
    setPull({ by, back: true });
    later(0, () => setPull({ by: 0, back: true }));
    later(enter(), () => !pull().held && setPull({ by: 0 }));
  };
  const dragOf = (tap?: () => void): DragHandlers => {
    let node: HostNode | undefined;
    // The point on the stage: an adapter may give it in the node's own box, which the drag moves.
    const stage = (e: HostPointerEvent) => {
      const b = node && host.bounds?.(node);
      return { x: e.x + (b ? b.x : 0), y: e.y + (b ? b.y : 0) };
    };
    return {
      ref: (n: HostNode) => (node = n),
      onPointerDown: (event: HostPointerEvent) => {
        if ((event.button ?? 0) !== 0) return false;
        const e = stage(event);
        press = { x: e.x, y: e.y, moved: false, by: 0, moves: [{ x: e.x, t: now() }] };
        return true;
      },
      onPointerMove: (event: HostPointerEvent) => {
        const p = press;
        if (!p) return false;
        const e = stage(event);
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (!p.moved) {
          if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return true;
          // Mostly up or down: the list scrolling, not the drawer.
          if (Math.abs(dy) > Math.abs(dx)) {
            press = null;
            return false;
          }
          p.moved = true;
        }
        const t = now();
        p.moves.push({ x: e.x, t });
        while (p.moves.length > 2 && t - p.moves[0]!.t > SPEED_WINDOW) p.moves.shift();
        p.by = Math.max(0, Math.min(size(), -dx));
        setPull({ by: p.by, held: true, across: size() });
        return true;
      },
      onPointerUp: (e: HostPointerUpEvent) => {
        const p = press;
        press = null;
        if (!p) return;
        if (!p.moved) {
          if (!e.canceled) tap?.();
          return;
        }
        const first = p.moves[0]!;
        const last = p.moves[p.moves.length - 1]!;
        const speed = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
        letGo(e.canceled ? 0 : p.by, e.canceled ? 0 : speed);
      },
    };
  };

  // The wordmark made once: each read of an element prop would make it again.
  const start = createMemo(() => slot.start);
  // The wordmark and the drawer's header that lead home (NavLayout's `onStartPress`), outside every list.
  const onStart = untrack(() => slot.onStartPress);
  const home = () => {
    close();
    onStart?.();
  };
  const Glass = props.options.backdrop;
  const button = props.options.menuButton ?? MenuButton;
  // Not a stop for the arrows (`skipFocus` under @solidtv/solid).
  const skip = { skipFocus: true } as object;
  return (
    <>
      <Box direction="row" align="center" width={slot.width} height={slot.height} padding={[0, sideInset(theme, slot.width)]}>
        <Show when={start()}>
          {onStart ? (
            <Focusable direction="row" align="center" height={tab} label={slot.startLabel ?? "Home"} onPress={() => onStart()} style={startStyle(theme)} {...skip}>
              {start()}
            </Focusable>
          ) : (
            start()
          )}
        </Show>
        <Box grow={1} height={navButtonSide(theme, slot.width)} />
        <List ref={(n: HostNode) => slot.navRef(n)} orientation="horizontal" gap={navButtonGap(theme, slot.width)} height={navButtonSide(theme, slot.width)}>
          {slot.end}
          {button({
            // Read where it draws: a language switch changes it in place.
            get label() {
              return label();
            },
            onPress: () => setOpen(true),
            ref: () => {},
          })}
        </List>
      </Box>
      {/* The panel spans the stage: the drawer on its left, and over the scrim a clear place a drag or a tap takes. */}
      <Sheet
        side="left"
        open={open()}
        onOpenChange={setOpen}
        size={viewport().width}
        padding={0}
        border={{ width: 0, color: "#00000000" }}
        closeButton={false}
        color="#00000000"
        pull={pull()}
        autofocus={() => rows[activeIndex()] ?? null}
      >
        <Box width={viewport().width} height={viewport().height}>
          <Focusable x={size()} y={0} width={viewport().width - size()} height={viewport().height} label={props.options.closeLabel ?? "Close menu"} style={CLEAR_PRESS} {...skip} {...dragOf(close)} />
          <Box x={0} y={0} width={size()} height={viewport().height} color={Glass ? "#00000000" : theme.colors.surface}>
            {Glass && <Glass width={size()} height={viewport().height} />}
            <Focusable x={0} y={0} width={size()} height={viewport().height} label={label()} style={CLEAR_PRESS} {...skip} {...dragOf()} />
            <Box direction="column" width={size()} padding={[theme.spacing.lg, theme.spacing.sm]} gap={theme.spacing.lg}>
              <Show when={props.options.header}>
                <Box direction="column" onLayout={(l: HostLayout) => setHeaderHeight(Math.round(l.height || 0))}>
                  {onStart ? (
                    // Pressed (the logo, home), it also closes the drawer; a drag from it pulls the drawer.
                    <Focusable direction="row" padding={[0, theme.spacing.sm]} label={slot.startLabel ?? "Home"} onPress={home} style={startStyle(theme)} {...skip} {...dragOf(home)}>
                      {props.options.header!()}
                    </Focusable>
                  ) : (
                    <Box direction="row" padding={[0, theme.spacing.sm]}>
                      {props.options.header!()}
                    </Box>
                  )}
                </Box>
              </Show>
              <Box clip width={size() - 2 * theme.spacing.sm} height={itemsBox()}>
                <List ref={(n: HostNode) => setItemList(n)} orientation="vertical" y={0} width={size() - 2 * theme.spacing.sm} height={itemsBox()} gap={theme.spacing.xs} selected={activeIndex()} scroll={fits() ? "none" : "edge"}>
                  <For each={slot.items}>
                    {(item: NavItem, index: Accessor<number>) => (
                      <DrawerRow ref={(n) => (rows[index()] = n)} item={item} current={item.id === slot.active} width={size() - 2 * theme.spacing.sm} onPress={() => choose(item.id)} drag={dragOf(() => choose(item.id))} />
                    )}
                  </For>
                </List>
              </Box>
            </Box>
            {/* The items' scroll bar (the app's default), in the drawer's side padding: never over a row. */}
            <Show when={!fits()}>{bar()?.({ target: itemList, orientation: "vertical", x: 0, y: itemsTop(), width: size(), height: itemsBox() })}</Show>
          </Box>
        </Box>
      </Sheet>
    </>
  );
}

/** A row's height: its label's line and the fill's room above and below. */
const rowHeight = (theme: ThemeTokens) => lineOf(theme, "md") + 2 * theme.spacing.md;

/** A row of the drawer: the item's icon and label, the current one filled; the theme's focus fill, no scale. */
function DrawerRow(props: { item: NavItem; current: boolean; width: number; ref: (node: HostNode) => void; onPress: () => void; drag: DragHandlers }) {
  const theme = useTheme();
  const look = useRowFocus(theme);
  const text = textOf(theme, "md");
  const idle = () => (props.current ? theme.colors.foreground : theme.colors.mutedForeground);
  const Glyph = navIcon(props.item);
  // A tap presses it, a drag to the left pulls the drawer: the row takes its own presses.
  const press = props.drag;
  return (
    <Focusable
      {...press}
      ref={(n: HostNode) => {
        props.ref(n);
        press.ref(n);
      }}
      width={props.width}
      style={rowStyle(theme, { direction: "row", align: "center", gap: theme.spacing.md, padding: [0, theme.spacing.md], height: rowHeight(theme) }, props.current ? theme.colors.secondary : "#00000000")}
      disabled={props.item.disabled}
      label={props.current ? `${props.item.label}, current` : props.item.label}
      href={props.item.href}
      onPress={() => props.onPress()}
      onFocusChange={look.focus}
    >
      {Glyph && <Glyph color={look.ink(idle())} size={navIconSize(theme)} strokeWidth={navIconStroke()} />}
      <Text {...text} color={look.ink(idle())}>
        {props.item.label}
      </Text>
    </Focusable>
  );
}

/** The default menu button: the `menu` icon in a {@link NavIconButton}, as tall as a tab, the theme's focus fill. */
function MenuButton(props: NavMenuButtonProps) {
  return <NavIconButton ref={(n: HostNode) => props.ref(n)} icon={menu} label={props.label} onPress={props.onPress} />;
}
