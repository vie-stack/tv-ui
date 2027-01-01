import { For, createMemo, createSignal, omit, onSettled, untrack, type Accessor, type Element } from "solid-js";
import { TAB_WORDS, edgeIndex, edgeKey, tabLabel, type Color, type TabWords, type TabsActivation } from "@tv-ui/core";
import { Focusable, HostList, Text, useFocus, type Border, type HostKeyEvent, type HostLayout, type HostNode, type ListProps, type BoxProps, type Motion, type OmitProps, useFocusVisible } from "../host";
import { createFocusWithin, FIT, styleFor, type StyleFor } from "../navigation";

export type { TabWords, TabsActivation } from "@tv-ui/core";

/** One tab. */
export interface TabItem {
  /** Identifies the tab: what `value` and `onValueChange` carry. */
  value: string;
  /** The tab's text, also announced. */
  label: string;
  /** Skipped by the arrows, ignores OK and the pointer. */
  disabled?: boolean;
  /** A count or a short note beside the label (`3`, `"New"`), announced after it. */
  badge?: string | number;
}

/** What a tab's look and content can follow. */
export interface TabState {
  index: number;
  selected: boolean;
  /**
   * The selected look lies under the tab's label: draw its label in the selected ink. `selected`,
   * except while a sliding indicator moves, when it turns as the indicator covers half the label, so
   * the ink never shows on the wrong fill.
   */
  covered: boolean;
  focused: boolean;
  disabled: boolean;
}

export interface TabsStateProps {
  items: readonly TabItem[];
  /** Controlled selection: the `value` of the selected tab. */
  value?: string;
  /** Initial selection when uncontrolled. Default: the first enabled tab. */
  defaultValue?: string;
  /** Called with the tab that gets selected. */
  onValueChange?: (value: string) => void;
}

export interface TabsState {
  /** The selected tab's value. */
  value: Accessor<string | undefined>;
  /** Selects a tab: reports it through `onValueChange`, and keeps it when uncontrolled. */
  select(value: string): void;
}

/** The selection of a set of tabs: controlled when `props.value` is set, else held here. */
export function createTabs(props: TabsStateProps): TabsState {
  const [own, setOwn] = createSignal(untrack(() => props.defaultValue ?? props.items.find((i) => !i.disabled)?.value));
  const value = () => props.value ?? own();
  return {
    value,
    select(next) {
      if (next === value()) return;
      if (props.value === undefined) setOwn(next);
      props.onValueChange?.(next);
    },
  };
}

/**
 * The look of a sliding indicator: what a styled Tabs asks of it (the selected tab's fill, its
 * underline, its border), or what an app gives `tabsIndicator()`.
 */
export interface TabsIndicatorLook {
  /** The indicator's fill. */
  color?: Color;
  radius?: number;
  border?: Border;
  /** Where it sits for a tab, from the tab's place and size in the bar (an underline under its label). Default: the whole tab. */
  place?: (tab: HostLayout) => HostLayout;
  /** How it slides from one tab to the next. Default: 200 ms ease-out; none under reduced motion. */
  motion?: Motion;
}

/** What an indicator feature gives the bar's list. See {@link TabsIndicatorSlot}. */
export interface TabsIndicatorHooks {
  /** Each tab's focusable reports its place in the box `wrap` draws around it. */
  tab: (value: string, layout: HostLayout) => void;
  /**
   * Draws around each tab's focusable, in the list: a box that reports the tab's place and holds,
   * for the first tab, the indicator, so the indicator lies in the list's content and scrolls with it.
   */
  wrap: (tab: Element, item: TabItem, state: Accessor<TabState>) => Element;
  /** Whether the indicator lies under the tab's label now: its `covered` state. */
  covered: (value: string) => boolean;
}

/** What Tabs give an indicator feature. See {@link TabsIndicatorFeature}. */
export interface TabsIndicatorSlot {
  /**
   * Draws the bar's list with `hooks`. The list's own place, fill and clip (`x`, `y`, `grow`, `color`,
   * `radius`, `clip`) go to the feature's frame (`bar`), so the indicator lies between the bar's fill
   * and its tabs, and the list scrolls in the frame. Call it once.
   */
  list: (hooks: TabsIndicatorHooks) => Element;
  /** The selected tab's value. */
  value: Accessor<string | undefined>;
  /** The place and look the app gave the bar (its props, read reactively), for the frame that holds the indicator and the list. */
  bar: Pick<ListProps, "x" | "y" | "width" | "height" | "grow" | "color" | "radius" | "clip" | "orientation">;
  /** The look a styled Tabs asks for; an option given to the feature wins. */
  look?: Accessor<TabsIndicatorLook>;
}

/**
 * A sliding indicator for the selected tab: `tabsIndicator()` from `@tv-ui/base/tabs/indicator`
 * (styled: `@tv-ui/component/tabs/indicator`), passed as Tabs' `indicator` prop. Tabs know only this
 * type, so a bar without it carries none of its code.
 */
export type TabsIndicatorFeature = (slot: TabsIndicatorSlot) => Element;

const CLEAR: Color = "#00000000";

export interface TabsProps extends TabsStateProps, OmitProps<ListProps, "children" | "selected" | "onSelectedChange"> {
  /** `"manual"` (default): OK or a click selects the focused tab. `"automatic"`: focus selects it, after `activationDelay`. */
  activation?: TabsActivation;
  /** With `activation="automatic"`: milliseconds focus must rest on a tab before it is selected. Default 0. */
  activationDelay?: number;
  /** Every tab ignores OK and the pointer, and the arrows skip them all. */
  disabled?: boolean;
  /** Each tab's box: a style sheet (`$pressed` is the selected tab), or one per state. */
  tabStyle?: StyleFor<TabState>;
  /** Each tab's transitions (its scale on focus, its fill). */
  tabTransition?: BoxProps["transition"];
  /** Draws a tab's content. Default: its label. */
  tab?: (item: TabItem, state: Accessor<TabState>) => Element;
  /** Focus stops before and after the tabs, in the same row (a back button, a search button). */
  prefix?: Element;
  suffix?: Element;
  /** Called when a tab gets focus. */
  onTabFocus?: (value: string) => void;
  /** The words a tab is announced with. Default: English. */
  words?: TabWords;
  /** The default content's font. */
  fontFamily?: string;
  /** Default 30. */
  fontSize?: number;
  textColor?: Color;
  /** The selected tab's text. Default `textColor`. */
  selectedTextColor?: Color;
  /**
   * Draws the selected tab's look once, behind the tabs, and slides it (its place and width) from the
   * tab that was selected to the new one instead of switching it at once: `tabsIndicator()` from
   * `@tv-ui/base/tabs/indicator`. Then `tabStyle` should draw no selected look of its own. Read once.
   * Default none: each tab draws its own selected look.
   */
  indicator?: TabsIndicatorFeature;
}

/**
 * An unstyled tab bar: one row (or column) of tabs, one of them selected. The arrows move along it
 * and skip disabled tabs, Home and End jump to the ends, OK or a click selects (or focus does, with
 * `activation="automatic"`). Focus comes into the bar on the selected tab. Layout and look come
 * from the props you pass.
 */
export function Tabs(props: TabsProps) {
  const tabs = createTabs(props);
  const focus = useFocus();
  const nodes = new Map<string, HostNode>();
  const [focused, setFocused] = createSignal<string | undefined>();
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const [, onWithin] = createFocusWithin();
  let timer: ReturnType<typeof setTimeout> | undefined;
  onSettled(() => () => clearTimeout(timer));
  const enabled = (i: number) => !props.disabled && !props.items[i]?.disabled;
  // Made once: every reading of the prop makes its elements again.
  const prefix = createMemo(() => props.prefix);
  const offset = () => (prefix() != null ? 1 : 0);
  const selectedIndex = () => Math.max(0, props.items.findIndex((i) => i.value === tabs.value())) + offset();
  const rest = omit(
    props,
    "items",
    "value",
    "defaultValue",
    "onValueChange",
    "activation",
    "activationDelay",
    "disabled",
    "tabStyle",
    "tabTransition",
    "tab",
    "prefix",
    "suffix",
    "onTabFocus",
    "words",
    "fontFamily",
    "fontSize",
    "textColor",
    "selectedTextColor",
    "indicator",
  );

  const onKeyDown = (e: HostKeyEvent) => {
    const edge = edgeKey(e.key);
    if (!edge) return false;
    const index = edgeIndex(props.items.length, edge, enabled);
    const node = index === null ? undefined : nodes.get(props.items[index]!.value);
    if (node) focus(node);
    return true;
  };

  const onFocus = (item: TabItem, on: boolean) => {
    onWithin(on);
    if (!on) {
      setFocused((f) => (f === item.value ? undefined : f));
      clearTimeout(timer);
      return;
    }
    setFocused(item.value);
    props.onTabFocus?.(item.value);
    if (props.activation !== "automatic") return;
    clearTimeout(timer);
    const delay = props.activationDelay ?? 0;
    if (delay > 0) timer = setTimeout(() => tabs.select(item.value), delay);
    else tabs.select(item.value);
  };

  const list = (hooks?: TabsIndicatorHooks) => (
    <HostList scroll="edge" {...rest} {...(hooks ? INNER : undefined)} selected={selectedIndex()}>
      {prefix()}
      {/* Keyed by value: new item objects with the same values (a label in another language) keep their tabs, and the focus on one. */}
      <For each={props.items} keyed={(item) => item.value}>
        {(entry, index) => {
          const value = untrack(entry).value;
          // The item as it is now: its label, badge and disabled follow new item objects in place.
          const item: TabItem = {
            value,
            get label() {
              return entry().label;
            },
            get disabled() {
              return entry().disabled;
            },
            get badge() {
              return entry().badge;
            },
          };
          const state = createMemo<TabState>(() => {
            const selected = tabs.value() === item.value;
            return {
              index: index(),
              selected,
              covered: hooks ? hooks.covered(item.value) : selected,
              focused: shown() && focused() === item.value,
              disabled: !!props.disabled || !!item.disabled,
            };
          });
          const tab = (
            <Focusable
              ref={(node: HostNode) => void nodes.set(item.value, node)}
              style={styleFor(props.tabStyle, state()) ?? FIT}
              transition={props.tabTransition}
              states={{ $pressed: state().selected }}
              disabled={state().disabled}
              label={tabLabel(item.label, { index: index(), count: props.items.length, selected: state().selected, badge: item.badge }, props.words ?? TAB_WORDS)}
              onPress={() => tabs.select(item.value)}
              onKeyDown={onKeyDown}
              onFocusChange={(on) => onFocus(item, on)}
              onLayout={hooks && ((layout) => hooks.tab(item.value, layout))}
            >
              {props.tab ? (
                props.tab(item, state)
              ) : (
                <Text
                  fontFamily={props.fontFamily}
                  fontSize={props.fontSize ?? 30}
                  color={state().covered ? (props.selectedTextColor ?? props.textColor) : props.textColor}
                >
                  {item.label}
                </Text>
              )}
            </Focusable>
          );
          return hooks ? hooks.wrap(tab, item, state) : tab;
        }}
      </For>
      {props.suffix}
    </HostList>
  );
  const indicator = untrack(() => props.indicator);
  return indicator
    ? indicator({ list, value: tabs.value, bar: props })
    : list();
}

// With an indicator, the frame takes the bar's place, fill and clip: the list sits at its start, clear,
// and scrolls in it.
const INNER = { x: 0, y: 0, color: CLEAR, clip: false };
