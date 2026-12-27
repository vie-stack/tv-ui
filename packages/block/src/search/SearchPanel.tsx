import { sideInset } from "@tv-ui/core";
import { Show, untrack, type Element } from "solid-js";
import { Box, FocusScope, List, Text, useActiveNode, useBounds, useHost, useTheme, useViewport, type HostKeyEvent, type ScrollBarFeature } from "@tv-ui/component";
import type { CardItem, CardVariant, TitleMarquee } from "../card";
import { CardGrid } from "../grid";
import { OnScreenKeyboard } from "../keyboard";
import { textOf } from "../shared/style";
import { SEARCH_HEIGHT, SEARCH_KEY, gridTop, searchCardWidth, searchColumns, searchFieldHeight, searchFiltersBelow, searchFiltersHeight, searchKeyboardWidth } from "../shared/layout";

/**
 * Another keyboard for `SearchPanel`, as `searchKeyboard(layouts)` from
 * `@tv-ui/block/search/keyboard` makes one. Called once as the panel mounts, with the panel's
 * props and the size of a key: it returns the keyboard, which edits `query` through `onQueryChange`
 * and calls `onBack`, and its width, which the query field takes too.
 */
export type SearchKeyboard = (
  panel: Pick<SearchPanelProps, "query" | "onQueryChange" | "onBack" | "autofocus">,
  keySize: number,
) => {
  width: number;
  view: Element;
  /**
   * Gives the focus to the key at stage height `y`, as Left from the results comes back to the
   * keyboard; `false` leaves the Left to the panel's list (the key the keyboard had focused).
   */
  enter?: (y: number) => boolean;
};

export interface SearchPanelProps<T extends CardItem = CardItem> {
  /** The text typed so far (controlled). */
  query: string;
  onQueryChange: (query: string) => void;
  results: readonly T[];
  onSelect?: (item: T, index: number) => void;
  /** Shown in the field while the query is empty. Default "Search titles". */
  placeholder?: string;
  /** Heading over the results. Default "Results" with a query, "Popular" without one. */
  resultsTitle?: string;
  /** Shown instead of the results when there are none. Default: a "No results" line. */
  empty?: Element;
  /**
   * Another keyboard: `searchKeyboard(layouts)` from `@tv-ui/block/search/keyboard`, which types
   * with the Keyboard's layouts (Vietnamese among them). Its own module, so an app that keeps the
   * default pays nothing for it. Read once. Default: a to z and 0 to 9, six to a row, with Space,
   * Delete and Clear.
   */
  keyboard?: SearchKeyboard;
  /** Back or Escape on a key of the keyboard. */
  onBack?: () => void;
  variant?: CardVariant;
  /**
   * Result cards per row. Default: as many as fit the results' width at `cardWidth`, at most 5 (on a
   * 1920 stage, 5 posters beside the default keyboard; fewer on a phone's narrower stage).
   */
  columns?: number;
  /** Artwork width of the result cards. Default 200 (poster) or 320 (landscape). */
  cardWidth?: number;
  /** Titles under the result cards. Default `true`: results are often unfamiliar, so they are named. */
  showText?: boolean;
  /** Moves a result's title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`. Default none (cut with an ellipsis). */
  titleMarquee?: TitleMarquee;
  /** Default: The stage's width less the screen's side inset (`sideInset`) on each side: 1792 on a 1920 TV stage. */
  width?: number;
  /**
   * Default 952. A panel that reaches the stage's bottom edge (the results scroll right down to it)
   * gives the screen's inset as `endPadding`.
   */
  height?: number;
  /**
   * The space kept under the last row of results when they are scrolled to their end, on top of the
   * room for the focus ring: the screen's inset when the panel reaches the stage's bottom edge, so the
   * last row rests as far above the edge as a page's last row does. Default 0.
   */
  endPadding?: number;
  /**
   * Chips under the heading that filter the results (All, Movies, TV shows…): `<SearchFilters>` from
   * `@tv-ui/block/search/filters`, a styled Tabs bar of `variant="chip"`. Down goes from the chips to the
   * results and Up back; Left from the first chip goes to the keyboard. The results take the rest of the
   * height. Its own module, so a panel without chips carries none of the Tabs. Read once. Default none.
   */
  filters?: Element;
  /** The keyboard takes focus when the panel mounts. Default `true`. */
  autofocus?: boolean;
  /**
   * A scroll bar along the results' right edge, for the pointer and the finger: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. The results then scroll by the wheel, the bar, a drag and a
   * swipe. Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none.
   */
  scrollBar?: ScrollBarFeature;
}

/**
 * A search screen: the query in a field above an on-screen keyboard, the results in a grid beside
 * it, with chips that filter them under their heading when `filters` is given. Right from the
 * keyboard's last column goes to the results (or the chips), Left from their first column back.
 */
export function SearchPanel<T extends CardItem = CardItem>(props: SearchPanelProps<T>) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width - 2 * sideInset(theme, viewport().width);
  const height = () => props.height ?? SEARCH_HEIGHT;
  const custom = untrack(() => props.keyboard)?.(props, SEARCH_KEY);
  const keyboardWidth = custom?.width ?? searchKeyboardWidth(theme);
  const fieldHeight = searchFieldHeight(theme);
  const hasQuery = () => props.query.length > 0;
  const filters = untrack(() => props.filters);
  const title = () => props.resultsTitle ?? (hasQuery() ? `Results for "${props.query}"` : "Popular");
  const resultsWidth = () => width() - keyboardWidth - theme.spacing.xl;
  // Left past the results' first column (or the first chip) lands on the key at the same height.
  const active = useActiveNode();
  const bounds = useBounds();
  const host = useHost();
  const enter = custom?.enter;
  const toKeyboard = (e: HostKeyEvent) => {
    // By what is drawn, the arrows find that key themselves, and the way back from it.
    if (e.key !== "ArrowLeft" || !enter || host.drawnArrows) return false;
    const node = active();
    const at = node && bounds(node);
    return !!at && enter(at.y + at.height / 2);
  };
  // The heading and the grid's height are read where they draw, never as the grid is made: a new title
  // (another query, another language) changes the heading in place and keeps the grid, its cards and the focus.
  const results = (heading: () => string | undefined, gridHeight: () => number) => (
    <CardGrid
      title={heading()}
      items={props.results}
      variant={props.variant}
      columns={searchColumns(theme, resultsWidth(), props)}
      cardWidth={props.cardWidth ?? searchCardWidth(props.variant)}
      showText={props.showText ?? true}
      titleMarquee={props.titleMarquee}
      width={resultsWidth()}
      height={gridHeight()}
      endPadding={props.endPadding}
      onSelect={props.onSelect}
      scrollBar={props.scrollBar}
      fallback={
        <Show when={props.empty} fallback={<Text {...textOf(theme, "md", theme.colors.mutedForeground)}>{`No results for "${props.query}"`}</Text>}>
          {props.empty}
        </Show>
      }
    />
  );
  return (
    <List orientation="horizontal" gap={theme.spacing.xl} width={width()} height={height()} align="start" scroll="none">
      <Box direction="column" gap={theme.spacing.md} width={keyboardWidth}>
        <Box
          width={keyboardWidth}
          height={fieldHeight}
          padding={[theme.spacing.sm, theme.spacing.md]}
          radius={theme.radius.md}
          color={theme.colors.surface}
          border={{ width: theme.borderWidth ?? 2, color: theme.colors.border }}
          direction="row"
          align="center"
        >
          <Text {...textOf(theme, "lg", hasQuery() ? theme.colors.foreground : theme.colors.mutedForeground)} width={keyboardWidth - 2 * theme.spacing.md} maxLines={1}>
            {hasQuery() ? `${props.query}|` : (props.placeholder ?? "Search titles")}
          </Text>
        </Box>
        {custom ? (
          custom.view
        ) : (
          <OnScreenKeyboard
            keySize={SEARCH_KEY}
            autofocus={props.autofocus ?? true}
            onInput={(c) => props.onQueryChange(props.query + c)}
            onDelete={() => props.onQueryChange(props.query.slice(0, -1))}
            onClear={() => props.onQueryChange("")}
            onBack={props.onBack}
          />
        )}
      </Box>
      <FocusScope width={resultsWidth()} height={height()} onKeyDown={toKeyboard}>
      {filters ? (
        <Box width={resultsWidth()} height={height()}>
          <Text {...textOf(theme, "md", undefined, "heading")}>{title()}</Text>
          <List orientation="vertical" y={gridTop(theme, title())} gap={searchFiltersBelow(theme)} width={resultsWidth()} scroll="none">
            <Box height={searchFiltersHeight(theme)} width={resultsWidth()}>
              {filters}
            </Box>
            {results(
              () => undefined,
              () => height() - gridTop(theme, title()) - searchFiltersHeight(theme) - searchFiltersBelow(theme),
            )}
          </List>
        </Box>
      ) : (
        results(title, height)
      )}
      </FocusScope>
    </List>
  );
}
