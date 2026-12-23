import { For, Show, createSignal, type Element } from "solid-js";
import { sideInset, withAlpha, type ScrollMargin } from "@tv-ui/core";
import { Box, List, Text, useScrollBar, useTheme, useViewport, type HostNode, type ScrollBarFeature } from "@tv-ui/component";
import { Artwork } from "../card";
import { textOf } from "../shared/style";
import { actionsHeight, detailDescriptionLines, detailDescriptionWidth, detailHeroHeight, detailNarrow, detailNarrowGap, detailPosterWidth, detailRowGap, detailTextWidth } from "../shared/layout";

export interface TitleDetailProps {
  /** The title: drawn under the poster's top, and the poster's label. With `logo`, what the logo stands for. */
  title: string;
  /**
   * The title's art, drawn in the title's place: a `HeroLogo` (`@tv-ui/block/hero/parts`) of the title's
   * logo, given the box `detailLogoSize` says and `keepBox`, so the title stands in that box while the picture
   * is on its way, when it fails and when there is none. Default none: the title as text.
   */
  logo?: Element;
  /**
   * Backdrop image URL (16:9), drawn dimmed behind the whole screen. On a narrow page (a phone held
   * upright) it is a picture across the page's top instead, at the page's width, fading into the
   * background at its bottom, and scrolls with the page.
   */
  backdrop?: string;
  /** Poster image URL (2:3), drawn beside the text. Leave it out for a text-only layout. */
  poster?: string;
  /**
   * Facts in one line under the title: year, rating, runtime, seasons. A fact may be an element (a
   * rating with a star icon before its number): the line is then a row, the facts apart by "·".
   */
  meta?: readonly (string | Element)[];
  /** Genres, moods or tags, in a second, quieter line. */
  tags?: readonly string[];
  description?: string;
  /**
   * The lines the description shows at most, cut with an ellipsis after the last: 4 by default, 8 on a
   * narrow page. `0` shows it whole. Changing it (a "More" button in `actions` that expands a long
   * biography) lays the header out again in place: the focus, the page's scroll and the sections stay.
   */
  descriptionLines?: number;
  /** Credits: "Starring …", "Created by …". */
  credits?: string;
  /**
   * The main buttons (Play, Resume, My list, Trailer) in a horizontal `List`. On a narrow page the row is
   * as wide as the page: a button with `grow` fills it.
   */
  actions?: Element;
  /** The actions take focus when the screen mounts. Default `true`. */
  autofocus?: boolean;
  /**
   * More sections below the actions, such as an `EpisodeList` or a `ContentRail` of related titles.
   * Each is one stop for Up and Down.
   */
  children?: Element;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
  /**
   * A scroll bar along the screen's right edge, for the pointer and the finger: `scrollBar()` from
   * `@tv-ui/component/scroll-bar`. With it, the page (the header and the sections) scrolls by the
   * wheel, the bar, a drag and a swipe when it is taller than the screen, and stops where the keys
   * stop; the backdrop stays. Default: the app's default bar (`ScrollBarProvider`'s `bar`), else none:
   * the page then scrolls only as the focus moves.
   */
  scrollBar?: ScrollBarFeature;
  /**
   * The room the page keeps between the focused row and the screen's top and bottom (inside the screen's inset) as the remote
   * moves the focus: a number for both, or `{ start, end }` (`start` above the row, clear of a header
   * over the page; `end` below it, a peek of the next row). Needs the adapter's `scrollMargin`
   * extension (`@tv-ui/adapter-<name>/scroll-margin`); without it the page scrolls as before. Default
   * none.
   */
  scrollMargin?: number | ScrollMargin;
  /**
   * Where the page's first row starts, from the screen's top, where no backdrop runs across the top
   * (every page but a narrow one with a `backdrop`): room for a button over the page's top left corner
   * (`backButtonRoom` of `@tv-ui/app/back-button`). The page scrolls up past it into the whole screen.
   * Default: the screen's side inset.
   */
  top?: number;
}

/**
 * A title's page: backdrop, poster, title, facts, tags, synopsis, credits, the main actions, and
 * further sections (episodes, related titles). The header (with the actions) and each section are
 * rows of a vertical `List`: Up and Down move between them, and the page scrolls to keep the focused
 * row in view. With a scroll bar (`scrollBar`, or the app's default), the pointer and the finger
 * scroll it too. On a narrow page (a phone held upright, `isNarrow`) the header is laid out for a
 * phone: the backdrop across the top fading into the page, the poster small beside the title, the
 * facts and the tags, then the synopsis, the credits and the actions across the page.
 */
export function TitleDetail(props: TitleDetailProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const width = () => props.width ?? viewport().width;
  const height = () => props.height ?? viewport().height;
  // The screen's side inset: less on a phone held upright (`sideInset`).
  const inset = () => sideInset(theme, viewport().width);
  const narrow = () => detailNarrow(theme, width());
  // A narrow page with a backdrop starts with it, at the screen's top edge.
  const hero = () => narrow() && !!props.backdrop;
  const posterWidth = () => detailPosterWidth(width(), narrow());
  const textWidth = () => detailTextWidth(theme, width(), !!props.poster, inset(), narrow());
  const full = () => width() - 2 * inset();
  // Where the narrow page's backdrop starts to fade: its lower 60% melts into the background.
  const heroFade = () => Math.round(detailHeroHeight(width()) * 0.4);
  const bar = useScrollBar(() => props.scrollBar);
  // The page, for a scroll bar to follow.
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const muted = () => theme.colors.mutedForeground;
  const title = (lines: number) => (
    <Show
      when={props.logo}
      fallback={
        <Text {...textOf(theme, "display", undefined, "title")} width={textWidth()} maxLines={lines}>
          {props.title}
        </Text>
      }
    >
      {props.logo}
    </Show>
  );
  const meta = () => (
    <Show when={props.meta?.length}>
      <Show
        when={props.meta!.every((fact) => typeof fact === "string")}
        fallback={
          <Box direction="row" align="center" gap={theme.spacing.xs}>
            <For each={props.meta!} keyed={false}>
              {(fact, i) => (
                <>
                  <Show when={i > 0}>
                    <Text {...textOf(theme, "md", muted)}>·</Text>
                  </Show>
                  {typeof fact() === "string" ? <Text {...textOf(theme, "md", muted)}>{fact() as string}</Text> : fact()}
                </>
              )}
            </For>
          </Box>
        }
      >
        {/* On a narrow page the line wraps beside the poster, as the tags do: a long fact (a date of birth and an age) stays on the screen. */}
        <Text {...textOf(theme, "md", muted)} width={narrow() ? textWidth() : undefined} maxLines={narrow() ? 2 : undefined}>
          {props.meta!.join(" · ")}
        </Text>
      </Show>
    </Show>
  );
  const tags = () => (
    <Show when={props.tags?.length}>
      <Text {...textOf(theme, "sm", muted)} width={narrow() ? textWidth() : undefined} maxLines={narrow() ? 2 : undefined}>
        {props.tags!.join(", ")}
      </Text>
    </Show>
  );
  const line = () => detailDescriptionWidth(theme, width(), !!props.poster, inset());
  const descriptionLines = () => {
    const lines = props.descriptionLines ?? detailDescriptionLines(theme, width());
    return lines > 0 ? lines : undefined;
  };
  const description = () => (
    <Show when={props.description}>
      <Text {...textOf(theme, "md")} width={line()} maxLines={descriptionLines()}>
        {props.description}
      </Text>
    </Show>
  );
  const credits = () => (
    <Show when={props.credits}>
      <Text {...textOf(theme, "sm", muted)} width={line()} maxLines={2}>
        {props.credits}
      </Text>
    </Show>
  );
  const actions = () => (
    <Show when={props.actions}>
      <List orientation="horizontal" width={narrow() ? full() : undefined} height={actionsHeight(theme)} align="center">
        {props.actions}
      </List>
    </Show>
  );
  const poster = () => (
    <Show when={props.poster}>
      <Artwork src={props.poster} title={props.title} width={posterWidth()} height={posterWidth() * 1.5} />
    </Show>
  );
  return (
    <Box width={width()} height={height()} color={theme.colors.background} clip>
      <Show when={!narrow()}>
        <Artwork src={props.backdrop} width={width()} height={height()} radius={0} color={theme.colors.background} />
        <Box width={width()} height={height()} color={withAlpha(theme.colors.background, 0.78)} />
      </Show>
      {/* The bottom padding: scrolled to its end in this clipping box, the last row keeps the inset below it. */}
      <List
        ref={setPage}
        orientation="vertical"
        x={inset()}
        y={hero() ? 0 : (props.top ?? inset())}
        width={full()}
        gap={detailRowGap(theme, width())}
        padding={[0, 0, inset(), 0]}
        scroll="auto"
        scrollMargin={props.scrollMargin}
        autofocus={props.autofocus ?? true}
      >
        <Show
          when={narrow()}
          fallback={
            <Box direction="row" gap={theme.spacing.xl} width={full()}>
              {poster()}
              <Box direction="column" gap={theme.spacing.sm} width={textWidth()}>
                {title(2)}
                {meta()}
                {tags()}
                {description()}
                {credits()}
                {actions()}
              </Box>
            </Box>
          }
        >
          <Box direction="column" gap={detailNarrowGap(theme)} width={full()}>
            <Show when={hero()}>
              {/* The still across the page, from the screen's left edge, melting into the page at its bottom. */}
              <Box width={full()} height={detailHeroHeight(width())}>
                <Box x={-inset()} width={width()} height={detailHeroHeight(width())}>
                  {/* The skeleton color while it loads, as the skeleton's place. */}
                  <Artwork src={props.backdrop} width={width()} height={detailHeroHeight(width())} radius={0} />
                  <Box y={heroFade()} width={width()} height={detailHeroHeight(width()) - heroFade()} color={withAlpha(theme.colors.background, 0)} colorEnd={theme.colors.background} />
                </Box>
              </Box>
            </Show>
            <Box direction="row" gap={detailNarrowGap(theme)} width={full()}>
              {poster()}
              <Box direction="column" gap={theme.spacing.xs} width={textWidth()}>
                {title(3)}
                {meta()}
                {tags()}
              </Box>
            </Box>
            {description()}
            {credits()}
            {actions()}
          </Box>
        </Show>
        {props.children}
      </List>
      {/* Over the screen's right edge, the whole height: the page scrolls inside this clipping box. */}
      <Show when={bar()}>
        {(feature) =>
          feature()({
            target: page,
            orientation: "vertical",
            x: 0,
            y: 0,
            get width() {
              return width();
            },
            get height() {
              return height();
            },
          })
        }
      </Show>
    </Box>
  );
}
