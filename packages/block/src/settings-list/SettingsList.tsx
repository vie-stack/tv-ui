import { For, Match, Show, Switch as Branch, createSignal, omit } from "solid-js";
import { Box, Focusable, List, Switch, Text, useTheme, type HostKeyEvent, type HostNode, type ListProps, type OmitProps, type ScrollBarFeature, useScrollBar } from "@tv-ui/component";
import { isBack, lineOf, rowStyle, textOf, useRowFocus } from "../shared/style";

interface SettingBase {
  id: string;
  label: string;
  /** A quieter line under the label. Not shown on toggles. */
  description?: string;
  disabled?: boolean;
}

/** An on/off setting, drawn with the kit `Switch`. */
export interface ToggleSetting extends SettingBase {
  kind: "toggle";
  value: boolean;
  onChange: (value: boolean) => void;
}

/** One of a few values: Enter and Right pick the next, Left the previous. */
export interface ChoiceSetting extends SettingBase {
  kind: "choice";
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}

/** A row that opens something (a sub-page, a dialog), with an optional current value. */
export interface LinkSetting extends SettingBase {
  kind: "link";
  value?: string;
  onPress: () => void;
}

export type SettingsItem = ToggleSetting | ChoiceSetting | LinkSetting;

export interface SettingsListProps extends OmitProps<ListProps, "children" | "orientation"> {
  items: readonly SettingsItem[];
  /** Back or Escape on a row. */
  onBack?: () => void;
  /** Default 1200. */
  width?: number;
  /**
   * A scroll bar along the list's right edge, for the pointer: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. Give the list a `height`: the rows scroll inside it. Default: the
   * app's default bar (`ScrollBarProvider`'s `bar`) when the list has a `height`, else none: as tall
   * as its rows, it then scrolls with the page.
   */
  scrollBar?: ScrollBarFeature;
}

/** The value after (`step` 1) or before (`step` -1) `value` in `options`, wrapping around. */
export function cycle(options: readonly string[], value: string, step: 1 | -1): string {
  if (options.length === 0) return value;
  const i = options.indexOf(value);
  return options[(((i < 0 ? 0 : i + step) % options.length) + options.length) % options.length]!;
}

/**
 * A vertical list of settings rows: toggles, choices that cycle through their options, and links.
 * Up and Down move between rows; the list scrolls to keep the focused one in view.
 */
export function SettingsList(props: SettingsListProps) {
  const theme = useTheme();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`) when it has a height and so
  // scrolls by itself; without one, the page around it scrolls it.
  const fallbackBar = useScrollBar();
  const bar = () => props.scrollBar ?? (props.height !== undefined ? fallbackBar() : undefined);
  const rest = omit(props, "items", "onBack", "width", "scrollBar", "ref", "x", "y");
  const width = () => props.width ?? 1200;
  const rowHeight = (item: SettingsItem) =>
    item.description && item.kind !== "toggle" ? lineOf(theme, "md") + lineOf(theme, "sm") + 2 * theme.spacing.sm : lineOf(theme, "md") + 2 * theme.spacing.sm;
  // With no height given, the box around the list and the bar is as tall as the rows.
  const height = () => props.height ?? props.items.reduce((sum, item, i) => sum + rowHeight(item) + (i ? theme.spacing.xs : 0), 0);
  const back = (e: HostKeyEvent) => {
    if (isBack(e.key) && props.onBack) {
      props.onBack();
      return true;
    }
    return false;
  };
  const muted = () => theme.colors.mutedForeground;
  const labelColumn = (item: SettingsItem, look: ReturnType<typeof useRowFocus>) => (
    <Box direction="column" grow={1}>
      <Text {...textOf(theme, "md", look.ink(theme.colors.foreground))}>{item.label}</Text>
      <Show when={item.description}>
        <Text {...textOf(theme, "sm", look.ink(muted()))} width={width() * 0.6} maxLines={1}>
          {item.description}
        </Text>
      </Show>
    </Box>
  );
  const rowStyleOf = (item: SettingsItem) =>
    rowStyle(theme, { direction: "row", align: "center", justify: "space-between", padding: [0, theme.spacing.md], height: rowHeight(item) });
  // The list, for a scroll bar to follow.
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const ref = (node: HostNode) => {
    setList(node);
    if (typeof props.ref === "function") (props.ref as (node: HostNode) => void)(node);
  };
  // Its place is read where it is drawn: one from the theme (`x={theme.spacing.xl}`) then moves it and makes nothing again.
  const rows = (own: boolean) => (
    <List gap={theme.spacing.xs} scroll="auto" width={width()} {...rest} x={own ? props.x : 0} y={own ? props.y : 0} ref={ref} orientation="vertical">
      {/* Keyed by id: new item objects with the same ids (labels in another language) keep their rows and the focus. */}
      <For each={props.items} keyed={(item) => item.id}>
        {(entry) => {
          // The item as it is now: every read goes to the latest object with this id.
          const item = new Proxy({} as SettingsItem, { get: (_, key) => (entry() as unknown as Record<PropertyKey, unknown>)[key] });
          return (
          <Branch>
            <Match when={item.kind === "toggle" && item}>
              {(toggle) => (
                <Switch
                  label={toggle().label}
                  width={width()}
                  justify="space-between"
                  padding={[theme.spacing.sm, theme.spacing.md]}
                  disabled={toggle().disabled}
                  pressed={toggle().value}
                  onPressedChange={(v) => toggle().onChange(v)}
                  onKeyDown={back}
                />
              )}
            </Match>
            <Match when={item.kind === "choice" && item}>
              {(choice) => {
                const step = (s: 1 | -1) => choice().onChange(cycle(choice().options, choice().value, s));
                const look = useRowFocus(theme);
                return (
                  <Focusable
                    style={rowStyleOf(choice())}
                    width={width()}
                    disabled={choice().disabled}
                    label={`${choice().label}, ${choice().value}, ${choice().options.length} options`}
                    onPress={() => step(1)}
                    onFocusChange={look.focus}
                    onKeyDown={(e) => {
                      if (back(e)) return true;
                      if (e.key === "ArrowRight") step(1);
                      else if (e.key === "ArrowLeft") step(-1);
                      else return false;
                      return true;
                    }}
                  >
                    {labelColumn(choice(), look)}
                    <Text {...textOf(theme, "md", look.ink(muted()))}>{`< ${choice().value} >`}</Text>
                  </Focusable>
                );
              }}
            </Match>
            <Match when={item.kind === "link" && item}>
              {(link) => {
                const look = useRowFocus(theme);
                return (
                <Focusable
                  style={rowStyleOf(link())}
                  width={width()}
                  disabled={link().disabled}
                  label={link().value ? `${link().label}, ${link().value}` : link().label}
                  onPress={() => link().onPress()}
                  onFocusChange={look.focus}
                  onKeyDown={back}
                >
                  {labelColumn(link(), look)}
                  <Text {...textOf(theme, "md", look.ink(muted()))}>{link().value ? `${link().value}  >` : ">"}</Text>
                </Focusable>
                );
              }}
            </Match>
          </Branch>
          );
        }}
      </For>
    </List>
  );
  // With a scroll bar, a box of the list's size holds the list and the bar, over the list's right edge.
  return (
    <Show when={bar()} fallback={rows(true)}>
      {(feature) => (
        <Box x={props.x} y={props.y} width={width()} height={height()}>
          {rows(false)}
          {feature()({
            target: list,
            orientation: "vertical",
            x: 0,
            y: 0,
            get width() {
              return width();
            },
            get height() {
              return height();
            },
          })}
        </Box>
      )}
    </Show>
  );
}

