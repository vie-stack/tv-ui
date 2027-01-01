import { For, Match, Show, Switch, createMemo, createSignal, flush, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import { MENU_WORDS, edgeIndex, edgeKey, isTypeaheadKey, menuItemLabel, placePopup, typeaheadIndex, type Color, type IconData, type MenuWords, type PopupPlacement, type Rect, microtask } from "@tv-ui/core";
import {
  Box,
  Focusable,
  HostList,
  Overlay,
  Text,
  backTo,
  focusFallback,
  focusPath,
  holdFocus,
  takesFocus,
  followNode,
  stillShown,
  useActiveNode,
  useHost,
  useAnnounce,
  useBounds,
  useFocus,
  useMeasureText,
  useViewport,
  type HostKeyEvent,
  type HostNode,
  useFocusVisible,
} from "../host";
import { Icon } from "../icon";
import { Inert } from "../navigation";

export type { MenuWords, PopupPlacement } from "@tv-ui/core";

/** A menu's mark: a glyph, or a drawing in the given color. */
export type MenuMark = string | ((color: Color) => Element);

interface MenuItemBase {
  label: string;
  /** Identifies the item for your own `item` renderer. */
  id?: string;
  /**
   * Drawn before the label, in the item's text color: a vector icon (one of `@tv-ui/core/icons`), a
   * glyph of the font, or a drawing in the given color. Once one item has an icon, every label of its
   * menu starts after the icons' column.
   */
  icon?: MenuMark | IconData;
  /** Text at the item's end: a value (`"English"`), a shortcut. Announced after the label. */
  hint?: string;
  /** A second line under the label, also announced. */
  description?: string;
  /** Skipped by the arrows, ignores OK and the pointer. */
  disabled?: boolean;
  /** An action that destroys something: drawn in the look's `destructiveColor`. */
  destructive?: boolean;
}

/** An action. */
export interface MenuAction extends MenuItemBase {
  type?: "item";
  /** Called when it is chosen; the menu has closed by then, unless `keepOpen`. */
  onSelect?: () => void;
  keepOpen?: boolean;
}

/** An item that is on or off, such as Subtitles. The menu stays open when it is pressed, unless `keepOpen` is `false`. */
export interface MenuCheckbox extends MenuItemBase {
  type: "checkbox";
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  keepOpen?: boolean;
}

/** One choice of several, such as an audio language: `checked` marks the chosen one. The menu closes when it is pressed, unless `keepOpen`. */
export interface MenuRadio extends MenuItemBase {
  type: "radio";
  checked: boolean;
  onSelect?: () => void;
  keepOpen?: boolean;
}

/** An item that opens a menu of its own beside the menu: Right, OK or a click opens it, Left or Back closes it. */
export interface MenuSubmenu extends MenuItemBase {
  type: "submenu";
  items: readonly MenuEntry[];
}

export interface MenuSeparator {
  type: "separator";
}

/** A heading over a group of items: not a focus stop. */
export interface MenuLabel {
  type: "label";
  label: string;
}

export type MenuEntry = MenuAction | MenuCheckbox | MenuRadio | MenuSubmenu | MenuSeparator | MenuLabel;
/** An entry that is a focus stop. */
export type MenuItem = MenuAction | MenuCheckbox | MenuRadio | MenuSubmenu;

/** What an item's content can follow. */
export interface MenuItemState {
  focused: boolean;
  disabled: boolean;
  /** A checkbox or radio item that is checked, or a submenu that is open. */
  checked: boolean;
  /** How deep its menu is: 0 for the menu itself, 1 for a submenu of it. */
  level: number;
}

/** How the unstyled menu looks. The styled kit passes its theme's. */
export interface MenuLook {
  fontFamily?: string;
  /** Default 26. */
  fontSize?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** Headings, hints and descriptions. Default `textColor`. */
  mutedTextColor?: Color;
  /** A destructive item's text. Default `textColor`. */
  destructiveColor?: Color;
  /** The menu's fill. Default `"#262626ff"`. */
  color?: Color;
  /** The focused item's fill. Default `"#3b82f6ff"`. */
  focusColor?: Color;
  /** The focused item's text. Default `textColor`. */
  focusTextColor?: Color;
  /**
   * The fill of the item under the pointer. Default: under a theme, the theme's hover look (a
   * faint `foreground`); without one, none.
   */
  hoverColor?: Color;
  /** The fill of a destructive item under the pointer. Default `hoverColor`. */
  destructiveHoverColor?: Color;
  /** The opacity of a disabled item, 0 to 1. Default 1. */
  disabledAlpha?: number;
  border?: { width: number; color: Color };
  /** Default 12. */
  radius?: number;
  /** Space around the items. Default 8. */
  padding?: number;
  /** An item's height (without a description). Default `fontSize * 2`. */
  itemHeight?: number;
  /** Space either side of an item's content. Default 20. */
  itemPadding?: number;
  /** A separator's line. Default `"#404040ff"`. */
  separatorColor?: Color;
  /**
   * The marks of a checked checkbox, a chosen option and a submenu: a glyph of the font, or a
   * drawing in the item's text color. Default `"✓"`, `"●"`, `"›"`.
   */
  checkMark?: MenuMark;
  radioMark?: MenuMark;
  submenuMark?: MenuMark;
}

/** What an open menu lets the app do, from {@link MenuProps.control}. */
export interface MenuControl {
  /** The box around the menu and its open submenus, on the stage. */
  bounds(): Rect;
  /** Closes it as a press outside does: the focus goes back, then `onClose("outside")`. */
  close(): void;
}

export interface MenuProps {
  items: readonly MenuEntry[];
  /** Shown while true. Set it from `onClose` (or use {@link createMenuTrigger}). */
  open: boolean;
  /**
   * Asks to close: an item was chosen (`"select"`), Back or Escape on the menu (`"key"`), or a press
   * outside it (`"outside"`).
   */
  onClose: (reason: "select" | "key" | "outside") => void;
  /** What opened it: the menu goes beside it, and focus goes back to it when the menu closes. */
  anchor?: HostNode;
  /** Or a point on the stage it opens at (a right click's). */
  x?: number;
  y?: number;
  /** Default `"bottom-start"`: below the anchor, lined up with its left edge. It flips to stay on the stage. */
  placement?: PopupPlacement;
  /** Space between the anchor and the menu. Default 8. */
  offset?: number;
  /** The menu's least width. */
  width?: number;
  /** Past this height the menu scrolls to keep the focused item in view. Default: the stage's height. */
  maxHeight?: number;
  /** Past the last item, Down goes to the first, and the other way round. */
  wrap?: boolean;
  /** The menu's name, announced when it opens (`"Sort"`). */
  label?: string;
  /**
   * Focus goes back to `anchor` (without one, to what had focus as the menu opened) when the menu
   * closes by a key or a choice. A press outside moves focus there too when it is still on the
   * menu, whatever this is: the pointer may give it elsewhere after. Default `true`.
   */
  restoreFocus?: boolean;
  look?: MenuLook;
  /** Called as the menu opens, with what closes it from outside (setting `open` leaves the focus where it is). */
  control?: (menu: MenuControl) => void;
  /** Draws an item's content your own way. Default: icon or mark, label, description, hint. */
  item?: (item: MenuItem, state: Accessor<MenuItemState>) => Element;
  /** The words items are announced with. Default: English. */
  words?: MenuWords;
}

const isItem = (e: MenuEntry): e is MenuItem => e.type !== "separator" && e.type !== "label";
const checked = (e: MenuEntry) => (e.type === "checkbox" || e.type === "radio") && e.checked;

interface Panel {
  entries: readonly MenuEntry[];
  /** The item of the panel before it that opened it. */
  from?: number;
}

/**
 * A menu drawn above the app, beside what opened it: actions, checkbox and radio items, headings,
 * separators and submenus. It takes the remote's focus while open: Up and Down move through the
 * items (focus never leaves the menu), OK chooses, Right opens a submenu and Left closes it, Back or
 * Escape closes a level, Home and End jump to the ends, and typing a letter jumps to an item. The
 * pointer chooses with a click or a tap, and a press anywhere else closes it. Needs the adapter's
 * `Overlay`: nothing is drawn without one.
 */
export function Menu(props: MenuProps): Element {
  return (
    <Show when={props.open}>
      <OpenMenu {...props} />
    </Show>
  );
}

function OpenMenu(props: MenuProps): Element {
  const measure = useMeasureText();
  const focus = useFocus();
  const bounds = useBounds();
  const stage = useViewport();
  const announce = useAnnounce();
  const activeNode = useActiveNode();
  // Where focus goes back to: the anchor, else what had focus as the menu opened.
  const opener = untrack(() => props.anchor ?? activeNode());
  const host = useHost();
  // Where it sat: an opener gone by the time the menu closes gives the focus to the nearest part still shown.
  const openerPath = opener ? focusPath(host, opener) : undefined;
  // Set once the menu has gone: work queued before (a submenu's first focus) is then skipped.
  let closed = false;
  onCleanup(() => (closed = true));
  const look = () => props.look ?? {};
  const fontSize = () => look().fontSize ?? 26;
  const pad = () => look().padding ?? 8;
  const itemPad = () => look().itemPadding ?? 20;
  const itemHeight = () => look().itemHeight ?? fontSize() * 2;
  const smallSize = () => Math.round(fontSize() * 0.8);
  const descHeight = () => Math.round(smallSize() * 1.3);
  const sepHeight = () => 2 * pad() + 1;
  const headHeight = () => Math.round(fontSize() * 1.5);
  const textWidth = (text: string, size = fontSize()) => Math.ceil(measure(text, { fontFamily: look().fontFamily, fontSize: size }));
  const gap = () => Math.round(fontSize() * 0.6);
  const marks = () => ({ check: look().checkMark ?? "✓", radio: look().radioMark ?? "●", submenu: look().submenuMark ?? "›" });

  // The open submenus, outermost first: each the index of its item in the panel before.
  const [path, setPath] = createSignal<number[]>([]);
  const panels = createMemo<Panel[]>(() => {
    const out: Panel[] = [{ entries: props.items }];
    for (const index of path()) {
      const entry = out[out.length - 1]!.entries[index];
      if (!entry || entry.type !== "submenu") break;
      out.push({ entries: entry.items, from: index });
    }
    return out;
  });

  const rowHeight = (e: MenuEntry) =>
    e.type === "separator" ? sepHeight() : e.type === "label" ? headHeight() : itemHeight() + (e.description ? descHeight() : 0);
  const hasMarks = (entries: readonly MenuEntry[]) => entries.some((e) => isItem(e) && (e.icon || e.type === "checkbox" || e.type === "radio"));
  const markWidth = () => Math.round(fontSize() * 1.2);
  const markSize = (m: MenuMark) => (typeof m === "string" ? textWidth(m) : markWidth());
  const drawMark = (m: MenuMark, color: Color | undefined) =>
    typeof m === "string" ? (
      <Text fontFamily={look().fontFamily} fontSize={fontSize()} color={color}>
        {m}
      </Text>
    ) : (
      m(color ?? "#fafafaff")
    );
  const vectorIcon = (icon: MenuItem["icon"]) => (typeof icon === "object" ? icon : undefined);
  const size = (entries: readonly MenuEntry[]) => {
    const lead = hasMarks(entries) ? markWidth() + gap() : 0;
    const content = Math.max(
      0,
      ...entries.map((e) => {
        if (e.type === "separator") return 0;
        if (e.type === "label") return textWidth(e.label, smallSize());
        const main = Math.max(textWidth(e.label), e.description ? textWidth(e.description, smallSize()) : 0);
        const end = (e.hint ? gap() + textWidth(e.hint, smallSize()) : 0) + (e.type === "submenu" ? gap() + markSize(marks().submenu) : 0);
        return lead + main + end;
      }),
    );
    const width = Math.max(props.width ?? 0, content + 2 * itemPad() + 2 * pad());
    const full = entries.reduce((h, e) => h + rowHeight(e), 0) + 2 * pad();
    const max = Math.min(props.maxHeight ?? Infinity, stage().height - 2 * pad());
    return { width, height: Math.min(full, Math.max(itemHeight() + 2 * pad(), max)) };
  };

  // Every focusable item's node, per panel, for focus moves.
  const nodes: HostNode[][] = [];
  /** Where the item that opened each submenu is, in its own panel: the submenu moves with it. */
  const opened: (Rect | null)[] = [];
  // Followed in every frame: the menu stays against what opened it (which may have no layout yet when the menu
  // opens with the screen), and closes once that is out of view. One opened at a point stays there.
  const anchorPlace = untrack(() => (props.x === undefined ? followNode(host, props.anchor, () => close("outside")) : null));
  const anchorBox = (): Rect => anchorPlace?.() ?? { x: props.x ?? 0, y: props.y ?? 0, width: 0, height: 0 };
  const rects = createMemo<Rect[]>(() => {
    const out: Rect[] = [];
    panels().forEach((panel, level) => {
      const s = size(panel.entries);
      const from = out[level - 1];
      const item = opened[level];
      const anchor = level === 0 ? anchorBox() : item ? { ...item, x: from!.x + item.x, y: from!.y + item.y } : from!;
      const placed = placePopup({
        anchor,
        size: s,
        stage: stage(),
        placement: level === 0 ? props.placement : "right-start",
        offset: level === 0 ? (props.offset ?? 8) : 0,
        margin: pad(),
      });
      // A submenu lines its first item up with the item that opened it.
      out.push({ x: placed.x, y: level === 0 ? placed.y : Math.max(0, Math.min(placed.y - pad(), stage().height - s.height)), ...s });
    });
    return out;
  });
  const union = () => {
    const r = rects();
    const x = Math.min(...r.map((a) => a.x));
    const y = Math.min(...r.map((a) => a.y));
    return { x, y, width: Math.max(...r.map((a) => a.x + a.width)) - x, height: Math.max(...r.map((a) => a.y + a.height)) - y };
  };

  const enabledIn = (level: number) => (i: number) => {
    const e = panels()[level]?.entries[i];
    return !!e && isItem(e) && !e.disabled;
  };
  const focusItem = (level: number, index: number | null) => {
    if (closed) return;
    const node = index === null ? undefined : nodes[level]?.[index];
    if (node) focus(node);
  };
  /** Where focus goes when a panel opens: its checked option, else its first enabled item. `null` once it has closed. */
  const initial = (level: number) => {
    const entries = panels()[level]?.entries;
    if (closed || !entries) return null;
    const chosen = entries.findIndex((e) => e.type === "radio" && e.checked && !e.disabled);
    return chosen >= 0 ? chosen : edgeIndex(entries.length, "first", enabledIn(level));
  };

  /** Whether the focus is on one of the menu's items. */
  const focusInside = () => {
    const current = activeNode();
    return !!current && nodes.some((level) => level?.includes(current));
  };
  const close = (reason: "select" | "key" | "outside") => {
    let back = props.anchor ?? opener ?? undefined;
    const root = openerPath?.nodes[openerPath.nodes.length - 1];
    const gone = !!back && !!root && (!takesFocus(host, back) || !stillShown(host, back, root));
    if (gone) back = focusFallback(host, openerPath!) ?? undefined;
    // A press outside leaves focus where the pointer puts it, but never on the items about to go:
    // the next OK would choose a hidden item.
    if (back && (reason === "outside" ? focusInside() : props.restoreFocus !== false)) focus(back, gone ? undefined : backTo(host, openerPath));
    props.onClose(reason);
  };
  const closeLevel = (level: number) => {
    const parent = panels()[level]?.from;
    setPath((p) => p.slice(0, level - 1));
    flush();
    if (parent !== undefined) focusItem(level - 1, parent);
  };
  const openSubmenu = (level: number, index: number) => {
    const node = nodes[level]?.[index];
    const b = node ? bounds(node) : null;
    const panel = rects()[level];
    opened[level + 1] = b && panel ? { ...b, x: b.x - panel.x, y: b.y - panel.y } : null;
    setPath((p) => [...p.slice(0, level), index]);
    flush();
    microtask(() => microtask(() => focusItem(level + 1, initial(level + 1))));
  };

  // The menu keeps the focus while it is open, whatever the page behind it does.
  const firstNode = () => nodes[0]?.[initial(0) ?? 0];
  holdFocus(
    host,
    () => true,
    () => {
      const node = firstNode();
      return node && (host.layerOf?.(node) ?? undefined);
    },
    firstNode,
  );

  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  // Opened with the pointer, no item looks chosen: the first arrow shows the focused one rather than skip it.
  let unseen = !untrack(shown);
  let query = "";
  let queryTimer: ReturnType<typeof setTimeout> | undefined;
  const onKeyDown = (level: number, index: number) => (e: HostKeyEvent) => {
    const entries = panels()[level]?.entries;
    const entry = entries?.[index];
    if (closed || !entries || !entry) return false;
    switch (e.key) {
      case "Escape":
      case "Back":
        if (level > 0) closeLevel(level);
        else close("key");
        return true;
      case "ArrowRight":
        if (entry.type === "submenu" && !entry.disabled) openSubmenu(level, index);
        return true;
      case "ArrowLeft":
        if (level > 0) closeLevel(level);
        return true;
      case "ArrowUp":
      case "ArrowDown": {
        if (unseen) return !(unseen = false);
        // Focus never leaves the menu: at an end the key is kept.
        const step = e.key === "ArrowUp" ? -1 : 1;
        let i = index + step;
        while (i >= 0 && i < entries.length && !enabledIn(level)(i)) i += step;
        return (i < 0 || i >= entries.length) && !props.wrap;
      }
      case "Tab":
        return true;
    }
    const edge = edgeKey(e.key);
    if (edge) {
      focusItem(level, edgeIndex(entries.length, edge, enabledIn(level)));
      return true;
    }
    if (isTypeaheadKey(e.key) && !e.ctrl && !e.meta && !e.alt) {
      clearTimeout(queryTimer);
      query += e.key;
      queryTimer = setTimeout(() => (query = ""), 700);
      const labels = entries.map((x) => (isItem(x) ? x.label : undefined));
      focusItem(level, typeaheadIndex(labels, index, query, enabledIn(level)));
      return true;
    }
    return false;
  };

  const choose = (level: number, index: number) => {
    const entry = panels()[level]?.entries[index];
    if (closed || !entry || !isItem(entry) || entry.disabled) return;
    if (entry.type === "submenu") return openSubmenu(level, index);
    if (entry.type === "checkbox") {
      if (entry.keepOpen === false) close("select");
      return entry.onCheckedChange?.(!entry.checked);
    }
    if (!entry.keepOpen) close("select");
    entry.onSelect?.();
  };

  const [focused, setFocused] = createSignal<string>("");
  const name = untrack(() => props.label);
  if (name) announce(`${name}, menu`);
  props.control?.({ bounds: union, close: () => close("outside") });
  // After the overlay has put itself on top of the app (a microtask after it is made).
  microtask(() => microtask(() => focusItem(0, initial(0))));

  return (
    <Overlay x={union().x} y={union().y} width={union().width} height={union().height} anchor={props.anchor} holdScroll onPressOutside={() => close("outside")}>
      <For each={panels()} keyed={false}>
        {(panel, level) => {
          nodes[level] = [];
          const rect = () => rects()[level] ?? { x: 0, y: 0, width: 0, height: 0 };
          const lead = () => hasMarks(panel().entries);
          const inner = () => rect().width - 2 * pad();
          return (
            <Box
              x={rect().x - union().x}
              y={rect().y - union().y}
              width={rect().width}
              height={rect().height}
              color={look().color ?? "#262626ff"}
              radius={look().radius ?? 12}
              border={look().border}
              clip
            >
              <HostList orientation="vertical" x={pad()} y={pad()} width={inner()} gap={0} wrap={props.wrap} scroll="auto">
                {/* By position: an app that rebuilds its items (a checkbox flipped) keeps the nodes, and the focus. */}
                <For each={panel().entries} keyed={false}>
                  {(entry, index) => {
                    const kind = createMemo(() => (entry().type === "separator" ? "separator" : entry().type === "label" ? "label" : "item"));
                    const item = () => entry() as MenuItem;
                    const key = `${level}:${index}`;
                    const state = createMemo<MenuItemState>(() => ({
                      focused: shown() && focused() === key,
                      disabled: kind() === "item" && !!item().disabled,
                      checked: checked(entry()) || (entry().type === "submenu" && path()[level] === index),
                      level,
                    }));
                    const color = () => {
                      if (state().focused) return look().focusTextColor ?? look().textColor ?? "#fafafaff";
                      if (item().destructive) return look().destructiveColor ?? look().textColor ?? "#fafafaff";
                      return look().textColor ?? "#fafafaff";
                    };
                    const muted = () => (state().focused ? color() : (look().mutedTextColor ?? look().textColor ?? "#fafafaff"));
                    const mark = (): MenuMark => {
                      const e = item();
                      return (e.icon as MenuMark | undefined) ?? (e.type === "checkbox" && e.checked ? marks().check : e.type === "radio" && e.checked ? marks().radio : "");
                    };
                    return (
                      <Switch>
                        <Match when={kind() === "separator"}>
                          <Inert width={inner()} height={sepHeight()} justify="center" direction="column">
                            <Box width={inner()} height={1} color={look().separatorColor ?? "#404040ff"} />
                          </Inert>
                        </Match>
                        <Match when={kind() === "label"}>
                          <Inert width={inner()} height={headHeight()} direction="row" align="center" padding={[0, itemPad()]}>
                            <Text fontFamily={look().fontFamily} fontSize={smallSize()} color={look().mutedTextColor ?? look().textColor ?? "#fafafaff"}>
                              {(entry() as MenuLabel).label}
                            </Text>
                          </Inert>
                        </Match>
                        <Match when={kind() === "item"}>
                          <Focusable
                            ref={(node: HostNode) => void (nodes[level]![index] = node)}
                            width={inner()}
                            height={rowHeight(entry())}
                            direction="row"
                            align="center"
                            gap={gap()}
                            padding={[0, itemPad()]}
                            radius={Math.max(0, (look().radius ?? 12) - pad() / 2)}
                            style={(() => {
                              // A style sheet, so the pointer's hover look reaches the item: the look's own fill, else the theme's.
                              const hover = (item().destructive && look().destructiveHoverColor) || look().hoverColor;
                              const color = state().focused ? (look().focusColor ?? "#3b82f6ff") : "#00000000";
                              const dimmed = look().disabledAlpha;
                              return {
                                color,
                                ...(hover && { $hover: { color: hover } }),
                                ...(state().disabled && dimmed !== undefined && { $disabled: { alpha: dimmed } }),
                              };
                            })()}
                            disabled={state().disabled}
                            states={{ $pressed: state().checked }}
                            label={menuItemLabel(
                              item().label,
                              { kind: item().type ?? "item", checked: checked(item()), hint: item().hint, description: item().description },
                              props.words ?? MENU_WORDS,
                            )}
                            onFocusChange={(on) => {
                              setFocused((f) => (on ? key : f === key ? "" : f));
                              // A pointer on an item of a menu that has a submenu open closes the submenu.
                              if (on && path().length > level && path()[level] !== index) setPath((p) => p.slice(0, level));
                            }}
                            onKeyDown={onKeyDown(level, index)}
                            onPress={() => choose(level, index)}
                          >
                            {props.item ? (
                              props.item(item(), state)
                            ) : (
                              <>
                                <Show when={lead()}>
                                  <Box width={markWidth()} direction="row" justify="center" align="center">
                                    {/* Only its color changes with the focus: the picture stays. */}
                                    <Show when={vectorIcon(item().icon)} fallback={drawMark(mark(), color())}>
                                      {(icon) => <Icon icon={icon()} size={fontSize()} color={color()} />}
                                    </Show>
                                  </Box>
                                </Show>
                                <Box
                                  direction="column"
                                  width={Math.max(textWidth(item().label), item().description ? textWidth(item().description!, smallSize()) : 0)}
                                >
                                  <Text fontFamily={look().fontFamily} fontSize={fontSize()} color={color()}>
                                    {item().label}
                                  </Text>
                                  <Show when={item().description}>
                                    <Text fontFamily={look().fontFamily} fontSize={smallSize()} color={muted()}>
                                      {item().description!}
                                    </Text>
                                  </Show>
                                </Box>
                                {/* Pushes the hint and the submenu mark to the end. */}
                                <Box grow={1} height={1} />
                                <Show when={item().hint}>
                                  <Text fontFamily={look().fontFamily} fontSize={smallSize()} color={muted()}>
                                    {item().hint!}
                                  </Text>
                                </Show>
                                <Show when={item().type === "submenu"}>{drawMark(marks().submenu, color())}</Show>
                              </>
                            )}
                          </Focusable>
                        </Match>
                      </Switch>
                    );
                  }}
                </For>
              </HostList>
            </Box>
          );
        }}
      </For>
    </Overlay>
  );
}
