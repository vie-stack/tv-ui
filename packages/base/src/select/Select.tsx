import { createEffect, createMemo, createRenderEffect, createSignal, flush, omit, untrack, type Element } from "solid-js";
import { filterSelect, flattenSelect, selectLabel, selectOptionLabel, typeahead, type Color, type SelectEntry, type SelectItem, type SelectOption, microtask } from "@tv-ui/core";
import {
  Box,
  Focusable,
  HostList,
  Overlay,
  Text,
  useAnnounce,
  useFocus,
  useHost,
  useHasImages,
  type BoxStyleSheet,
  type FocusableProps,
  type FocusOptions,
  holdFocus,
  type HostKeyEvent,
  type HostPointerEvent,
  type HostNode,
  type OmitProps,
  useFocusVisible,
  useViewport,
  followNode,
} from "../host";
import { chevronDown } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { useScrollBar, type ScrollBarFeature } from "../list";
import { useRound } from "../theme";

export type { SelectEntry, SelectGroup, SelectItem, SelectOption } from "@tv-ui/core";

/** How the unstyled select draws its value and its menu. The styled kit passes its theme's. */
export interface SelectLook {
  fontFamily?: string;
  /** Default 26. */
  fontSize?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** The placeholder, group headings and descriptions. Default `"#a3a3a3ff"`. */
  mutedColor?: Color;
  /** The menu's fill. Default `"#262626ff"`. */
  menuColor?: Color;
  /** The focused option's fill. Default `"#3b82f6ff"`. */
  focusColor?: Color;
  /** The focused option's text. Default: `textColor`. */
  focusTextColor?: Color;
  /** The dot beside the selected option. Default: `textColor`. */
  checkColor?: Color;
  border?: { width: number; color: Color };
  /** The menu's corner radius. Default 12. */
  radius?: number;
  /** Space around the options. Default 8. */
  padding?: number;
  /** An option's height (more with a description). Default `fontSize * 2`. */
  itemHeight?: number;
  /** Space either side of an option's label. Default 20. */
  itemPadding?: number;
  /** Space between the field and its menu. Default 8. */
  offset?: number;
}

/** What the search field of a menu gets: draw an input with them. See `selectSearch`. */
export interface SelectSearchProps {
  value: string;
  onValueChange(query: string): void;
  placeholder?: string;
  width: number;
  height: number;
  look: SelectLook;
  /**
   * The menu's keys: call it first from the field's key handler (an Input extension). It closes the
   * menu on Back or Escape while the field is not editing, and keeps Up, Left and Right in the menu.
   */
  onKey(event: HostKeyEvent, editing: boolean): boolean;
}

/** Draws a menu's search field. `selectSearch()` from `@tv-ui/base/select/search` makes one. */
export type SelectSearch = (props: SelectSearchProps) => Element;

/** What `renderItem` gets for each option. */
export interface SelectItemState {
  focused: boolean;
  selected: boolean;
}

export interface SelectProps<V = string> extends OmitProps<FocusableProps, "children" | "onPress" | "onKeyDown" | "label"> {
  /** The options: strings, `{ value, label, description?, disabled? }`, or `{ group, options }`. */
  items: readonly SelectItem<V>[];
  /** Controlled value. `null` selects none. */
  value?: V | null;
  /** Initial value when uncontrolled. */
  defaultValue?: V | null;
  /** Called with the option chosen (and `null` when cleared). */
  onValueChange?: (value: V | null, option: SelectOption<V> | null) => void;
  /** Controlled open state. */
  open?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Shown, and announced, while nothing is selected. */
  placeholder?: string;
  /** Announced before the value. */
  label?: string;
  /** An option at the top of the menu that clears the value; a string is its label. Default label: the placeholder, else `"None"`. */
  clearable?: boolean | string;
  /** A search field at the top of the menu. */
  search?: SelectSearch;
  /** The search field's placeholder. Default `"Search"`. */
  searchPlaceholder?: string;
  /** Whether an option matches a search. Default: its label or description contains the query, case and accents ignored. */
  match?: (option: SelectOption<V>, query: string) => boolean;
  /** Shown when a search finds nothing. Default `"No results"`. */
  emptyText?: string;
  /** The menu's width. Default: the field's. */
  menuWidth?: number;
  /**
   * Options shown at once; more scroll, as a web page's select list does: the wheel and the trackpad
   * by pixels, the scroll bar beside them (`scrollBar`), a drag or a finger's swipe with its glide (the
   * adapter's `dragScroll`), and the arrows keep the focused option in view. The menu opens with the
   * chosen option in view. A fraction shows a part of the next option (`6.5`: half of it), a sign that there are more
   * where the scroll bar shows only while it scrolls, as on a phone. Default 6.
   */
  maxVisible?: number;
  /**
   * The scroll bar the menu draws beside its options while they are more than it shows, in its padding,
   * never over an option: `scrollBar()` from `@tv-ui/component/scroll-bar`. Default the app's (the `bar`
   * of the nearest `ScrollBarProvider`; none on a TV). Without one the wheel and the trackpad still
   * scroll the options, with the adapter's `scroll` extension.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * Where the menu opens. `"auto"` (default) opens below, or above when there is no room below. With room
   * for it on neither side it takes the larger one and shows fewer options. While it is open it follows the
   * field, which the pointer cannot scroll meanwhile, and it closes once the field is out of view.
   */
  placement?: "auto" | "below" | "above";
  /** The height the menu stays inside, from the stage's top. Default: the stage's. */
  stageHeight?: number;
  /** Compares values. Default `Object.is`. */
  equals?: (a: V, b: V) => boolean;
  /** Draws the field's content: the selected option (`null` for none). Default: its label, or the placeholder. */
  renderValue?: (option: SelectOption<V> | null) => Element;
  /** Draws an option inside its row. Default: its label, its description, and a dot when selected. */
  renderItem?: (option: SelectOption<V>, state: SelectItemState) => Element;
  look?: SelectLook;
  /** The field's look. Default: a dark fill that turns `focusColor` with focus. */
  style?: BoxStyleSheet;
  /** A chevron at the field's end. Default `true`. */
  chevron?: boolean;
  /**
   * Gets the handlers that make another node press like the field: spread them on a `Focusable` the
   * pointer presses (the field's label, which the styled Select draws above it), and a click or a tap
   * on it opens the menu, or closes it when it is open, as one on the field does. Read once.
   */
  labelPress?: (handlers: SelectLabelPress) => void;
}

/** What a node pressed like the select's field calls: spread on a `Focusable`. See `SelectProps.labelPress`. */
export interface SelectLabelPress {
  onPointerDown(): void;
  onPress(): void;
}

/** A small downward chevron drawn from bars, for a select's field. */
export function Chevron(props: { color: Color; size?: number }) {
  const size = () => props.size ?? 12;
  const rows = () => Math.max(2, Math.round(size() / 4));
  const bar = () => Math.max(1, Math.round(size() / (2 * rows())));
  return (
    <Box direction="column" align="center" width={size()} height={rows() * bar()}>
      {Array.from({ length: rows() }, (_, i) => (
        <Box width={Math.max(bar(), size() - (2 * i * size()) / (2 * rows()))} height={bar()} color={props.color} />
      ))}
    </Box>
  );
}

const CHEVRON_STROKE = 2.5;
/** The empty part of the chevron icon's box past its stroke, which ends at 18 of the 24 units. */
const CHEVRON_MARGIN = (24 - 18 - CHEVRON_STROKE / 2) / 24;

/** The size of the chosen option's mark. */
const markSize = (fontSize: number) => Math.round(fontSize / 3);

const TRANSPARENT: Color = "#00000000";
/** Type-ahead keeps typed letters together for this long, in milliseconds. */
const TYPEAHEAD_MS = 800;

const printable = (e: HostKeyEvent) => e.key.length === 1 && e.key !== " " && !e.ctrl && !e.meta && !e.alt;

/**
 * An unstyled select: a field that shows the chosen option and opens a menu of options in the
 * adapter's overlay. OK or a click opens it; in the menu the arrows move, OK or a click chooses,
 * and Back, Escape or a press outside closes it, giving focus back to the field. Typing a letter
 * jumps to the options that start with it, on the field as in the menu. Nothing opens when the
 * adapter has no overlay.
 */
export function Select<V = string>(props: SelectProps<V>) {
  const host = useHost();
  const images = useHasImages();
  const focus = useFocus();
  const announce = useAnnounce();
  const bar = useScrollBar(() => props.scrollBar);
  const look = () => props.look ?? {};
  const fontSize = () => look().fontSize ?? 26;
  const small = () => Math.round(fontSize() * 0.8);
  const textColor = () => look().textColor ?? "#fafafaff";
  const muted = () => look().mutedColor ?? "#a3a3a3ff";
  const pad = () => look().padding ?? 8;
  const itemPad = () => look().itemPadding ?? 20;
  const itemHeight = () => look().itemHeight ?? fontSize() * 2;
  const headingHeight = () => Math.round(small() * 1.8);
  const descHeight = () => Math.round(small() * 1.3);
  const equals = (a: V, b: V) => (props.equals ?? Object.is)(a, b);

  // Boxed: a value of any type fits a signal this way.
  const [own, setOwn] = createSignal<{ v: V | null }>({ v: untrack(() => props.defaultValue ?? null) });
  const value = () => (props.value !== undefined ? props.value : own().v);
  const [ownOpen, setOwnOpen] = createSignal(false);
  const open = () => (props.open !== undefined ? props.open : ownOpen());
  const [query, setQuery] = createSignal("");

  const entries = createMemo(() => flattenSelect(props.items));
  const selectedOption = () => {
    const v = value();
    if (v === null || v === undefined) return null;
    return entries().find((e) => equals(e.option.value, v))?.option ?? null;
  };
  const clearLabel = () => (typeof props.clearable === "string" ? props.clearable : (props.placeholder ?? "None"));
  // The menu's rows: the clear option first, then the options that match the search.
  const rows = createMemo<SelectEntry<V | null>[]>(() => {
    const found: SelectEntry<V | null>[] = filterSelect(entries(), props.search ? query() : "", props.match);
    if (!props.clearable || (props.search && query().trim())) return found;
    return [{ option: { value: null, label: clearLabel() }, first: false }, ...found];
  });
  const isSelected = (option: SelectOption<V | null>) => {
    const v = value();
    if (option.value === null) return v === null || v === undefined;
    return v !== null && v !== undefined && equals(option.value, v);
  };

  let trigger: HostNode | undefined;
  const setOpen = (next: boolean) => {
    if (untrack(open) === next) return;
    if (props.open === undefined) setOwnOpen(next);
    if (!next) setQuery("");
    typed = "";
    props.onOpenChange?.(next);
  };
  const close = () => {
    if (!untrack(open)) return;
    setOpen(false);
    // The menu goes first, then focus comes back to the field.
    flush();
    if (trigger) focus(trigger, { scroll: false });
  };
  // A press on the field (or its label) while the menu is open closes it, as a web page's select
  // does. That press is also outside the menu, which closes it first or right after, by adapter: the
  // click that ends it must not open the menu again. So the press remembers whether it began with the
  // menu open, or with a press outside it in the same event.
  let outside = false;
  let pressedOpen = false;
  const pressOutside = () => {
    outside = true;
    setTimeout(() => (outside = false), 0);
    close();
  };
  const pointerDown = () => {
    pressedOpen = untrack(open) || outside;
  };
  const press = () => {
    if (!pressedOpen) return setOpen(!untrack(open));
    pressedOpen = false;
    close();
    if (trigger) focus(trigger, { scroll: false });
  };
  untrack(() => props.labelPress)?.({ onPointerDown: pointerDown, onPress: press });
  const choose = (option: SelectOption<V | null>) => {
    if (option.disabled) return;
    const next = option.value as V | null;
    // The menu goes first: its options must not redraw for a value they will never show.
    close();
    if (props.value === undefined) setOwn({ v: next });
    props.onValueChange?.(next, next === null ? null : (option as SelectOption<V>));
  };

  // Type-ahead: letters typed close together make one query.
  let typed = "";
  let typedAt = 0;
  const typeQuery = (key: string) => {
    const now = Date.now();
    typed = now - typedAt > TYPEAHEAD_MS ? key : typed + key;
    typedAt = now;
    return typed;
  };

  const triggerKey = (e: HostKeyEvent) => {
    // OK presses on its own, whatever a press of the pointer left.
    pressedOpen = false;
    if (props.disabled || !printable(e)) return false;
    // A letter on the closed field chooses the next option that starts with it, as a desktop select does.
    const list = entries();
    const from = list.findIndex((en) => isSelected(en.option));
    const i = typeahead(
      list.map((en) => en.option.label),
      from,
      typeQuery(e.key),
      (k) => !list[k]!.option.disabled,
    );
    if (i < 0) return true;
    const option = list[i]!.option;
    if (props.value === undefined) setOwn({ v: option.value });
    props.onValueChange?.(option.value, option);
    announce(option.label, { interrupt: true });
    return true;
  };

  const rest = omit(
    props,
    "items",
    "value",
    "defaultValue",
    "onValueChange",
    "open",
    "onOpenChange",
    "placeholder",
    "label",
    "clearable",
    "search",
    "searchPlaceholder",
    "match",
    "emptyText",
    "menuWidth",
    "maxVisible",
    "placement",
    "stageHeight",
    "equals",
    "renderValue",
    "renderItem",
    "look",
    "style",
    "chevron",
    "labelPress",
    "scrollBar",
    "onPointerDown",
    "ref",
    "width",
    "height",
  );

  const defaultStyle = (): BoxStyleSheet => ({
    color: "#262626ff",
    radius: look().radius ?? 12,
    $focus: { color: look().focusColor ?? "#3b82f6ff" },
  });

  // The field lines up with its menu: its text starts where an option's does (the menu's padding and the option's),
  // and its chevron's stroke ends where the chosen option's mark does, as far from the edge as the text starts.
  const inset = () => pad() + itemPad();
  const chevronSize = () => (props.chevron === false ? 0 : images ? fontSize() : Math.round(fontSize() / 2));
  const insetEnd = () => Math.max(0, inset() - (props.chevron !== false && images ? Math.round(fontSize() * CHEVRON_MARGIN) : 0));
  /** The room the value's text has: the field less its padding, the chevron and a gap before it. */
  const valueWidth = (width: number) => Math.max(0, width - inset() - insetEnd() - chevronSize() - (chevronSize() && Math.round(itemPad() / 2)));

  const field = (
    <Focusable
      {...rest}
      ref={(node: HostNode) => {
        trigger = node;
        if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(node);
      }}
      width={props.width ?? 400}
      height={props.height ?? itemHeight()}
      direction="row"
      align="center"
      justify="space-between"
      padding={[0, insetEnd(), 0, inset()]}
      style={props.style ?? defaultStyle()}
      label={selectLabel({
        label: props.label,
        value: selectedOption()?.label ?? null,
        placeholder: props.placeholder,
        expanded: open(),
        disabled: props.disabled,
      })}
      onPointerDown={(e: HostPointerEvent) => {
        pointerDown();
        return props.onPointerDown?.(e);
      }}
      onPress={press}
      onKeyDown={triggerKey}
    >
      {props.renderValue ? (
        props.renderValue(selectedOption())
      ) : (
        // One line, cut with an ellipsis before the chevron: a long value never runs over it or out of the field.
        <Text fontFamily={look().fontFamily} fontSize={fontSize()} color={selectedOption() ? textColor() : muted()} width={valueWidth(props.width ?? 400)} maxLines={1}>
          {selectedOption()?.label ?? props.placeholder ?? ""}
        </Text>
      )}
      {props.chevron === false ? null : images ? (
        // A vector chevron, centered in its box; the drawn bars only where the adapter has no images.
        <Icon icon={chevronDown} size={fontSize()} color={muted()} strokeWidth={CHEVRON_STROKE} />
      ) : (
        <Chevron color={muted()} size={Math.round(fontSize() / 2)} />
      )}
    </Focusable>
  );

  // The menu, made outside the field's view: the overlay puts itself on top of the app.
  if (!host.Overlay) {
    if (typeof console !== "undefined") console.warn("tv-ui Select: the adapter has no Overlay, so the menu cannot open.");
  } else {
    const menu = createMemo(() => {
      if (!open() || props.disabled) return null;
      return untrack(() =>
        Menu<V>(
          { props, rows, query, setQuery, choose, close, pressOutside, isSelected, anchor: () => trigger, typeQuery, bar },
          { fontSize, small, textColor, muted, pad, itemPad, itemHeight, headingHeight, descHeight, valueWidth, look, focus, announce },
        ),
      );
    });
    createRenderEffect(menu, () => {});
  }

  return field;
}

interface MenuProps<V> {
  props: SelectProps<V>;
  rows: () => SelectEntry<V | null>[];
  query: () => string;
  setQuery: (q: string) => void;
  choose: (option: SelectOption<V | null>) => void;
  close: () => void;
  /** A press outside the menu: closes it. */
  pressOutside: () => void;
  isSelected: (option: SelectOption<V | null>) => boolean;
  anchor: () => HostNode | undefined;
  typeQuery: (key: string) => string;
  /** The scroll bar beside the options: the Select's own, else the app's, else none. */
  bar: () => ScrollBarFeature | undefined;
}

interface Metrics {
  fontSize: () => number;
  small: () => number;
  textColor: () => Color;
  muted: () => Color;
  pad: () => number;
  itemPad: () => number;
  itemHeight: () => number;
  headingHeight: () => number;
  descHeight: () => number;
  /** The room the text has in a field `width` wide. */
  valueWidth: (width: number) => number;
  look: () => SelectLook;
  focus: (node: HostNode, options?: FocusOptions) => void;
  announce: (message: string, options?: { interrupt?: boolean }) => void;
}

function Menu<V>(m: MenuProps<V>, k: Metrics): Element {
  const round = useRound();
  const host = useHost();
  const props = m.props;
  // The focused row, by identity: a search makes new rows, and the old one's blur must not clear the new one's focus.
  const [focused, setFocused] = createSignal<object | null>(null);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const nodes: (HostNode | undefined)[] = [];
  let searchNode: HostNode | undefined;
  const anchor = m.anchor();
  // Followed in every frame: the menu stays against its field when that moves (a resize, content that grows
  // above it, the field itself scrolled into view), and closes once the field is out of view.
  const at = followNode(host, anchor, m.close);
  const stageSize = useViewport();
  const rowHeight = (e: SelectEntry<V | null>) =>
    k.itemHeight() + (e.option.description && !props.renderItem ? k.descHeight() : 0) + (e.first && e.group ? k.headingHeight() : 0);
  const width = () => props.menuWidth ?? at()?.width ?? props.width ?? 400;
  const searchHeight = () => (props.search ? k.itemHeight() + k.pad() : 0);
  const inner = () => width() - 2 * k.pad();
  // The first `maxVisible` rows, and the part of the next one a fraction asks for.
  const rowsHeight = () => {
    const most = props.maxVisible ?? 6;
    return Math.max(
      k.itemHeight(),
      Math.round(m.rows().reduce((sum, e, i) => sum + Math.min(1, Math.max(0, most - i)) * rowHeight(e), 0)),
    );
  };
  const offset = () => k.look().offset ?? 8;
  const stage = () => props.stageHeight ?? stageSize().height;
  /** The menu's height around its options. */
  const around = () => 2 * k.pad() + searchHeight();
  /** The room on either side of the field. */
  const over = () => (at()?.y ?? 0) - offset();
  const under = () => stage() - (at() ? at()!.y + at()!.height + offset() : 0);
  // The side it opened on stays while the menu fits there: a field that moves does not flip it back and forth.
  const above = createMemo<boolean>((was) => {
    const place = props.placement ?? "auto";
    if (!at() || place === "below") return false;
    if (place === "above") return true;
    const full = around() + rowsHeight();
    const [here, there] = was ? [over(), under()] : [under(), over()];
    return here >= full || (there < full && here >= there) ? !!was : !was;
  });
  // As many options as the side has room for, at least one.
  const viewport = () => Math.max(k.itemHeight(), Math.min(rowsHeight(), (above() ? over() : under()) - around()));
  const height = () => around() + viewport();
  const y = () => {
    const a = at();
    return a ? Math.max(0, Math.min(above() ? over() - height() : a.y + a.height + offset(), stage() - height())) : 0;
  };
  const x = () => Math.max(0, Math.min(at()?.x ?? 0, stageSize().width - width()));
  const enabled = () => m.rows().map((e) => !e.option.disabled);
  const firstEnabled = () => enabled().indexOf(true);
  const lastEnabled = () => enabled().lastIndexOf(true);
  const selectedRow = () =>
    Math.max(
      0,
      m.rows().findIndex((e) => m.isSelected(e.option) && !e.option.disabled),
    );

  // Focus goes to the selected option (the first, when none) once the menu is on, in the options' view
  // at once: the menu opens on it, as a web page's select list does, with no scroll to it.
  microtask(() => {
    const node = nodes[untrack(selectedRow)] ?? nodes[untrack(firstEnabled)];
    if (node) k.focus(node, { instant: true });
  });

  // The list keeps the focus while it is open, whatever the page behind it does.
  let panel: HostNode | undefined;
  holdFocus(
    host,
    () => true,
    () => panel,
    () => nodes[untrack(selectedRow)] ?? nodes[untrack(firstEnabled)] ?? searchNode,
  );

  // The options' List, as tall as the menu shows: its keys keep the focused option in view
  // (`scroll="edge"`), and the adapter's `scroll` moves it for the wheel, the bar and a drag.
  const [options, setOptions] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const scroll = host.scroll;
  const bar = untrack(m.bar);
  // With no scroll bar to take them, the wheel and the trackpad still scroll the options by pixels:
  // never a step of the focus, never the page behind the menu.
  if (scroll && !bar) {
    createEffect(options, (node) => {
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

  /** The keys every row (and the search field) handles first. */
  const menuKey = (e: HostKeyEvent, index: number) => {
    if (e.key === "Escape" || e.key === "Back") return (m.close(), true);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") return true;
    // At either end the arrows stay in the menu, rather than moving on to the app behind it.
    if (e.key === "ArrowUp" && index <= firstEnabled() && !props.search) return true;
    if (e.key === "ArrowUp" && index === -1) return true;
    if (e.key === "ArrowDown" && index >= lastEnabled()) return true;
    return false;
  };
  const rowKey = (e: HostKeyEvent, index: number) => {
    if (menuKey(e, index)) return true;
    if (props.search) {
      // Typing on an option searches; focus then goes to the first match.
      const q = e.key === "Backspace" ? m.query().slice(0, -1) : printable(e) ? m.query() + e.key : null;
      if (q === null) return false;
      m.setQuery(q);
      microtask(() => {
        // With no match left, the search field takes the focus.
        const node = nodes[untrack(firstEnabled)] ?? searchNode;
        if (node) k.focus(node);
      });
      return true;
    }
    if (!printable(e)) return false;
    const list = m.rows();
    const i = typeahead(
      list.map((r) => r.option.label),
      index,
      m.typeQuery(e.key),
      (j) => !list[j]!.option.disabled,
    );
    const node = i >= 0 ? nodes[i] : undefined;
    if (node) k.focus(node);
    return true;
  };

  const row = (entry: SelectEntry<V | null>, index: number) => {
    const option = entry.option;
    const key = {};
    const on = () => shown() && focused() === key;
    const selected = () => m.isSelected(option);
    const fg = () => (option.disabled ? k.muted() : on() ? (k.look().focusTextColor ?? k.textColor()) : k.textColor());
    const radius = () => Math.max(0, (k.look().radius ?? 12) - k.pad() / 2);
    const inner = width() - 2 * k.pad();
    const dot = markSize(k.fontSize());
    // An option's text keeps to one line beside the selected mark, cut with an ellipsis; its label
    // (announced, and the field's once chosen) stays whole. It is cut where the field cuts it.
    const textWidth = Math.min(k.valueWidth(width()), Math.max(0, inner - 2 * k.itemPad() - dot - Math.round(k.itemPad() / 2)));
    const heading =
      entry.first && entry.group ? (
        <Box height={k.headingHeight()} width={inner} direction="row" align="end" padding={[0, k.itemPad(), Math.round(k.small() * 0.3), k.itemPad()]}>
          <Text fontFamily={k.look().fontFamily} fontSize={k.small()} color={k.muted()}>
            {entry.group}
          </Text>
        </Box>
      ) : null;
    const body = () =>
      props.renderItem ? (
        props.renderItem(option as SelectOption<V>, { focused: on(), selected: selected() })
      ) : (
        <Box direction="column" justify="center" height={rowHeight(entry) - (heading ? k.headingHeight() : 0)}>
          <Text fontFamily={k.look().fontFamily} fontSize={k.fontSize()} color={fg()} width={textWidth} maxLines={1}>
            {option.label}
          </Text>
          {option.description ? (
            <Text fontFamily={k.look().fontFamily} fontSize={k.small()} color={on() ? fg() : k.muted()} alpha={on() ? 0.8 : 1} width={textWidth} maxLines={1}>
              {option.description}
            </Text>
          ) : null}
        </Box>
      );
    return (
      <Focusable
        ref={(node: HostNode) => (nodes[index] = node)}
        width={inner}
        height={rowHeight(entry)}
        direction="column"
        disabled={option.disabled}
        label={selectOptionLabel(option, index, m.rows().length, selected(), entry.first ? entry.group : undefined)}
        onFocusChange={(f) => setFocused((cur) => (f ? key : cur === key ? null : cur))}
        onKeyDown={(e) => rowKey(e, index)}
        onPress={() => m.choose(option)}
      >
        {heading}
        <Box
          width={inner}
          height={rowHeight(entry) - (heading ? k.headingHeight() : 0)}
          direction="row"
          align="center"
          justify="space-between"
          padding={[0, k.itemPad()]}
          radius={radius()}
          color={on() ? (k.look().focusColor ?? "#3b82f6ff") : TRANSPARENT}
        >
          {body()}
          {selected() && !props.renderItem ? <Box width={dot} height={dot} radius={round(dot)} color={on() ? fg() : (k.look().checkColor ?? k.textColor())} /> : null}
        </Box>
      </Focusable>
    );
  };

  // Made once: it keeps its focus and editing while the query changes.
  const searchField = props.search
    ? untrack(() =>
        props.search!({
          get value() {
            return m.query();
          },
          onValueChange: m.setQuery,
          placeholder: props.searchPlaceholder ?? "Search",
          get width() {
            return width() - 2 * k.pad();
          },
          get height() {
            return k.itemHeight();
          },
          get look() {
            return k.look();
          },
          onKey: (e, editing) => {
            if (editing) return e.key === "ArrowUp";
            if (e.key === "Backspace") return (m.setQuery(m.query().slice(0, -1)), true);
            return menuKey(e, -1) || (e.key === "ArrowDown" && lastEnabled() < 0);
          },
        }),
      )
    : null;
  // Made again only for other options: a new look (a theme's color that moves) recolors the rows in place, or the
  // focused one would go and take the focus with it.
  const rowsView = () => {
    const list = m.rows();
    return untrack(() => {
      nodes.length = 0;
      return list.map(row);
    });
  };

  const border = () => k.look().border?.width ?? 0;
  return (
    <Overlay x={x()} y={y()} width={width()} height={height()} anchor={anchor} holdScroll onPressOutside={m.pressOutside}>
      <Box
        ref={(node: HostNode) => (panel = node)}
        width={width()}
        height={height()}
        color={k.look().menuColor ?? "#262626ff"}
        radius={k.look().radius ?? 12}
        border={k.look().border}
        padding={k.pad()}
        direction="column"
        align="start"
      >
        <HostList orientation="vertical" width={inner()} height={searchHeight() + viewport()} gap={k.pad()} selected={props.search ? 1 : 0} scroll="none">
          {props.search ? (
            <Box ref={(node: HostNode) => (searchNode = node)} width={inner()} height={k.itemHeight()}>
              {searchField}
            </Box>
          ) : null}
          {/* Only the options scroll: their List shows `maxVisible` of them, in a box that clips the rest. */}
          <Box clip width={inner()} height={viewport()}>
            <HostList ref={setOptions} orientation="vertical" width={inner()} height={viewport()} gap={0} selected={selectedRow()} scroll="edge">
              {rowsView()}
            </HostList>
            {m.rows().length === 0 ? (
              <Box width={inner()} height={k.itemHeight()} direction="row" align="center" padding={[0, k.itemPad()]}>
                <Text fontFamily={k.look().fontFamily} fontSize={k.fontSize()} color={k.muted()}>
                  {props.emptyText ?? "No results"}
                </Text>
              </Box>
            ) : null}
          </Box>
        </HostList>
      </Box>
      {/* The bar beside the options, drawn in the menu's padding at its right edge, inside the border:
          it shows only while there are more options than the menu shows, and never covers one. */}
      {bar?.({
        target: options,
        orientation: "vertical",
        x: k.pad(),
        y: k.pad() + searchHeight(),
        width: width() - k.pad() - border(),
        height: viewport(),
      })}
    </Overlay>
  );
}
