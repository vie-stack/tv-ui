import { sideInset } from "@tv-ui/core";
import { For, Show, createMemo, createSignal, untrack } from "solid-js";
import { Box, Focusable, List, Text, useTheme, useViewport, type HostNode, type ScrollBarFeature, useScrollBar } from "@tv-ui/component";
import { Card, cardHeight, type TitleMarquee } from "../card";
import { lineOf, rowStyle, textOf, useRowFocus } from "../shared/style";

export interface Episode {
  id: string | number;
  /** Episode number in its season. */
  number: number;
  title: string;
  /** Thumbnail URL (16:9). */
  image?: string;
  /** Runtime, as shown: "42m". */
  duration?: string;
  description?: string;
  /** Watched so far, 0 to 1. */
  progress?: number;
}

export interface Season {
  id: string | number;
  /** Tab text: "Season 1". */
  label: string;
  episodes: readonly Episode[];
}

export interface EpisodeListProps {
  seasons: readonly Season[];
  /** The season shown (controlled). */
  season?: Season["id"];
  /** The season shown first (uncontrolled). Default: the first. */
  defaultSeason?: Season["id"];
  /** A season tab took focus: the list switches to it. */
  onSeasonChange?: (id: Season["id"]) => void;
  /** Enter on an episode. */
  onSelect?: (episode: Episode, season: Season) => void;
  /** Thumbnail width. Default 400. */
  cardWidth?: number;
  /** Moves a card title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`. Default none (cut with an ellipsis). */
  titleMarquee?: TitleMarquee;
  /** Default: The stage's width less the screen's side inset (`sideInset`) on each side: 1792 on a 1920 TV stage. */
  width?: number;
  /**
   * A scroll bar under the episodes, for the pointer: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none.
   */
  scrollBar?: ScrollBarFeature;
}

/**
 * Seasons and episodes of a series: a row of season tabs above a row of episode cards. Focusing a
 * tab shows its season (no Enter needed); Down goes to the episodes, Up back to the tabs.
 */
export function EpisodeList(props: EpisodeListProps) {
  const theme = useTheme();
  // Its own scroll bar, else the app's default (ScrollBarProvider's `bar`), else none.
  const bar = useScrollBar(() => props.scrollBar);
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width - 2 * sideInset(theme, viewport().width);
  const [own, setOwn] = createSignal(untrack(() => props.defaultSeason ?? props.seasons[0]?.id));
  const current = createMemo(() => {
    const id = props.season ?? own();
    return props.seasons.find((s) => s.id === id) ?? props.seasons[0];
  });
  const choose = (id: Season["id"]) => {
    if (id === current()?.id) return;
    setOwn(() => id);
    props.onSeasonChange?.(id);
  };
  const tabHeight = lineOf(theme, "md") + 2 * theme.spacing.xs;
  const rowHeight = () => cardHeight(theme, "landscape", props.cardWidth);
  const seasonIndex = () => Math.max(0, props.seasons.findIndex((s) => s.id === current()?.id));
  // The row of episodes, for a scroll bar to follow.
  const [row, setRow] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const list = (
    <List orientation="vertical" gap={theme.spacing.md} width={width()}>
      <List orientation="horizontal" gap={theme.spacing.xs} height={tabHeight} selected={seasonIndex()}>
        <For each={props.seasons}>
          {(season) => {
            const shown = () => season.id === current()?.id;
            const look = useRowFocus(theme);
            return (
              <Focusable
                style={rowStyle(theme, { padding: [0, theme.spacing.md], height: tabHeight, direction: "row", align: "center" }, shown() ? theme.colors.secondary : "#00000000")}
                label={`${season.label}, ${season.episodes.length} episodes`}
                onFocusChange={(focused) => {
                  look.focus(focused);
                  if (focused) choose(season.id);
                }}
                onPress={() => choose(season.id)}
              >
                <Text {...textOf(theme, "md", look.ink(shown() ? theme.colors.foreground : theme.colors.mutedForeground))}>{season.label}</Text>
              </Focusable>
            );
          }}
        </For>
      </List>
      <List ref={setRow} orientation="horizontal" height={rowHeight()} scroll="auto">
          <For each={current()?.episodes ?? []}>
            {(episode) => (
              <Card
                variant="landscape"
                width={props.cardWidth}
                titleMarquee={props.titleMarquee}
                item={{
                  id: episode.id,
                  title: `${episode.number}. ${episode.title}`,
                  subtitle: episode.duration,
                  image: episode.image,
                  progress: episode.progress,
                }}
                label={[`Episode ${episode.number}`, episode.title, episode.duration, episode.description].filter(Boolean).join(", ")}
                onPress={props.onSelect ? () => props.onSelect?.(episode, current()!) : undefined}
              />
            )}
          </For>
      </List>
    </List>
  );
  // With a scroll bar, a box holds the list and the bar, which sits under the episodes.
  return (
    <Show when={bar()} fallback={list}>
      {(feature) => (
        <Box width={width()} height={tabHeight + theme.spacing.md + rowHeight()}>
          {list}
          {feature()({
            target: row,
            orientation: "horizontal",
            x: 0,
            y: tabHeight + theme.spacing.md,
            get width() {
              return width();
            },
            get height() {
              return rowHeight();
            },
          })}
        </Box>
      )}
    </Show>
  );
}
