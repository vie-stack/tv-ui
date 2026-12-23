// Opt-in: placeholders with the exact places of the blocks they stand for. Each takes the props that
// lay its block out and reads the same layout functions (../shared/layout), so nothing moves when the
// content takes its place. Still fills in the skeleton color: no timer, no frame, few boxes.
import { For, Show, untrack, type Element } from "solid-js";
import { isNarrow, keyboardGeometry, keyboardWidth, roundRadius, withAlpha, type KeyRect, type KeyboardLayout, sideInset } from "@tv-ui/core";
import { Box, Focusable, Text, imageRing, noImageRing, skeletonColor, useMeasureText, useTheme, useViewport, type ThemeTokens } from "@tv-ui/component";
import { cardRadius, cardSize, type CardVariant } from "../card";
import { lineOf, textOf, type TextSize } from "../shared/style";
import {
  DETAIL_LINE,
  DETAIL_NARROW_LINES,
  HERO_HEIGHT,
  SEARCH_COLUMNS,
  SEARCH_HEIGHT,
  SEARCH_KEY,
  actionsHeight,
  detailHeroHeight,
  detailLogoSize,
  detailNarrow,
  detailNarrowGap,
  detailPosterWidth,
  detailTextWidth,
  gridCardWidth,
  gridColumns,
  gridGap,
  gridTop,
  heroChipHeight,
  heroContentWidth,
  heroDotSize,
  heroLogoSize,
  heroThumbSize,
  heroThumbsWidth,
  railRowHeight,
  railTop,
  searchCardWidth,
  searchColumns,
  searchFieldHeight,
  searchFilterGap,
  searchFilterWidth,
  searchFiltersBelow,
  searchFiltersHeight,
  searchKeyboardWidth,
} from "../shared/layout";

/** A placeholder is made once: its layout props are read as it mounts. */
const times = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

export interface TextSkeletonProps {
  x?: number;
  y?: number;
  /** The width of a line. */
  width: number;
  /** The text's size. Default `md`. */
  size?: TextSize;
  /** Lines of text, the last one shorter when there are more than one. Default 1. */
  lines?: number;
}

/** Lines of text on their way: one bar per line, each in the middle of its line's height. */
export function TextSkeleton(props: TextSkeletonProps): Element {
  const theme = useTheme();
  return untrack(() => {
    const { fontSize, lineHeight } = textOf(theme, props.size ?? "md") as { fontSize: number; lineHeight: number };
    const lines = props.lines ?? 1;
    const bar = Math.round(fontSize * 0.7);
    const top = Math.round((lineHeight - bar) / 2);
    const line = (i: number) => (
      <Box x={lines === 1 ? props.x : 0} y={(lines === 1 ? (props.y ?? 0) : 0) + i * lineHeight + top} width={Math.round(props.width * (lines > 1 && i === lines - 1 ? 0.6 : 1))} height={bar} radius={theme.radius.sm} color={skeletonColor(theme)} />
    );
    if (lines === 1) return line(0);
    return (
      <Box x={props.x} y={props.y} width={props.width} height={lines * lineHeight}>
        <For each={times(lines)}>{line}</For>
      </Box>
    );
  });
}

/** The boxes of one row of cards: each card's artwork and, with text, its two lines. */
function Cards(props: { y?: number; count: number; width: number; gap: number; variant?: CardVariant; showText?: boolean }) {
  const theme = useTheme();
  const { width, height } = cardSize(props.variant, props.width);
  const text = props.showText ?? props.variant === "landscape";
  const line = lineOf(theme, "sm");
  const first = height + theme.spacing.xs;
  return (
    <For each={times(props.count)}>
      {(i) => {
        const x = i * (width + props.gap);
        const y = props.y ?? 0;
        return (
          <>
            <Box x={x} y={y} width={width} height={height} radius={cardRadius(theme)} color={skeletonColor(theme)} />
            <Show when={text}>
              <TextSkeleton x={x} y={y + first} width={Math.round(width * 0.7)} size="sm" />
              <TextSkeleton x={x} y={y + first + line + theme.spacing.xs} width={Math.round(width * 0.25)} size="sm" />
            </Show>
          </>
        );
      }}
    </For>
  );
}

/** A title the app knows, in its block's place and look. */
const Title = (props: { theme: ThemeTokens; children?: string }) => (
  <Show when={props.children}>
    <Text {...textOf(props.theme, "md", undefined, "heading")}>{props.children}</Text>
  </Show>
);

export interface CardPlaceProps {
  x?: number;
  y?: number;
  /** The artwork's size (`cardSize`). */
  width: number;
  height: number;
  /** Spoken when it takes the focus: the row's title. */
  label?: string;
  /** The focus came to it. */
  onFocus?: () => void;
}

/**
 * The place of one card that takes the focus, with the card's own ring: put it over a skeleton's first
 * card and the remote can go on through rows still on their way. OK does nothing on it. When the row
 * comes, give the focus to it (`useFocus`).
 */
export function CardPlace(props: CardPlaceProps): Element {
  const theme = useTheme();
  const look = { border: noImageRing(theme), $focus: { border: imageRing(theme) } };
  return (
    <Focusable
      style={look}
      x={props.x}
      y={props.y}
      width={props.width}
      height={props.height}
      radius={cardRadius(theme)}
      color={skeletonColor(theme)}
      label={props.label}
      onFocusChange={(on) => on && props.onFocus?.()}
    />
  );
}

export interface RailSkeletonProps {
  x?: number;
  y?: number;
  /** The rail's width: how far its cards run. Default the stage's. */
  width?: number;
  /** The rail's title, drawn as the rail draws it. */
  title?: string;
  variant?: CardVariant;
  cardWidth?: number;
  showText?: boolean;
  /** Cards drawn. Default as many as show in `width`, the one it cuts included. */
  count?: number;
}

/** The height of the rail these props lay out, its title included: for an empty place kept for one out of view. */
export const railHeight = (theme: ThemeTokens, props: Pick<RailSkeletonProps, "title" | "variant" | "cardWidth" | "showText">): number => railTop(theme, props.title) + railRowHeight(theme, props);

/** A `ContentRail` on its way: its title and its first cards' places. As tall as the rail. */
export function RailSkeleton(props: RailSkeletonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  return untrack(() => {
    const top = railTop(theme, props.title);
    const card = cardSize(props.variant, props.cardWidth).width;
    const gap = theme.spacing.md;
    return (
      <Box x={props.x} y={props.y} width={props.width} height={railHeight(theme, props)}>
        <Title theme={theme}>{props.title}</Title>
        <Cards y={top} count={props.count ?? Math.ceil(((props.width ?? viewport().width) + gap) / (card + gap))} width={card} gap={gap} variant={props.variant} showText={props.showText} />
      </Box>
    );
  });
}

export interface GridSkeletonProps {
  x?: number;
  y?: number;
  width?: number;
  /** The grid's title, drawn as the grid draws it. */
  title?: string;
  variant?: CardVariant;
  columns?: number;
  cardWidth?: number;
  showText?: boolean;
  /** Rows drawn. Default 2. */
  rows?: number;
  /** The space between two rows. Default `spacing.lg`, as the grid's. */
  rowGap?: number;
}

/** The height of the grid these props lay out, with `rows` rows and its title: for an empty place kept for one out of view. */
export const gridHeight = (theme: ThemeTokens, props: Omit<GridSkeletonProps, "x" | "y">): number => {
  const row = railRowHeight(theme, { variant: props.variant, cardWidth: gridCardWidth(theme, props), showText: props.showText });
  const rowGap = props.rowGap ?? theme.spacing.lg;
  return gridTop(theme, props.title) + (props.rows ?? 2) * (row + rowGap) - rowGap;
};

/** A `CardGrid` on its way: its title and the places of its first rows of cards. As tall as a grid of `rows`. */
export function GridSkeleton(props: GridSkeletonProps): Element {
  const theme = useTheme();
  return untrack(() => {
    const top = gridTop(theme, props.title);
    const card = gridCardWidth(theme, props) ?? cardSize(props.variant).width;
    const row = railRowHeight(theme, { variant: props.variant, cardWidth: card, showText: props.showText });
    const rowGap = props.rowGap ?? theme.spacing.lg;
    const rows = props.rows ?? 2;
    return (
      <Box x={props.x} y={props.y} width={props.width} height={gridHeight(theme, props)}>
        <Title theme={theme}>{props.title}</Title>
        <For each={times(rows)}>
          {(r) => <Cards y={top + r * (row + rowGap)} count={gridColumns(theme, props)} width={card} gap={gridGap(theme)} variant={props.variant} showText={props.showText} />}
        </For>
      </Box>
    );
  });
}

export interface ActionsSkeletonProps {
  x?: number;
  y?: number;
  /** The buttons' widths, in order. */
  widths: readonly number[];
}

/**
 * A row of buttons on its way, for a hero or a title page whose other parts are there: put it in
 * their `actions`. As tall as the row of buttons that replaces it; not focusable.
 */
export function ActionsSkeleton(props: ActionsSkeletonProps): Element {
  const theme = useTheme();
  return untrack(() => {
    const gap = theme.spacing.md;
    const at = props.widths.map((_, i) => props.widths.slice(0, i).reduce((x, w) => x + w + gap, 0));
    return (
      <Box x={props.x} y={props.y} width={props.widths.reduce((x, w) => x + w + gap, -gap)} height={actionsHeight(theme)}>
        <For each={props.widths}>{(width, i) => <Box x={at[i()]} width={width} height={actionsHeight(theme)} radius={theme.radius.md} color={skeletonColor(theme)} />}</For>
      </Box>
    );
  });
}

export interface HeroSkeletonProps {
  width?: number;
  height?: number;
  contentWidth?: number;
  /** Lines of the description. Default 3, the most the hero draws. */
  lines?: number;
  /** The buttons' widths. Default two. */
  actions?: readonly number[];
  /** A rank line over the title (`rank`). Default `false`. */
  rank?: boolean;
  /** The title as a logo (`logo`): a bar of the logo box's height (`HeroLogo`'s `height`, 200 by default) instead of the title's. */
  logo?: boolean | number;
  /** A row of chips (`chips`). Default `false`. */
  chips?: boolean;
  /**
   * The slides' thumbnails (the banner's `thumbnails` with `heroSlides()`): how many, under the buttons
   * at the right end of the row; on a phone held upright (a narrow `width`) from the left, the slides'
   * dots on a line under them.
   */
  thumbnails?: number;
}

/**
 * A `HeroBanner` on its way: its backdrop's fill and, resting on the same line as the hero's, a rank,
 * a title (or its logo), a facts line, chips, a description, the buttons and the slides' thumbnails.
 */
export function HeroSkeleton(props: HeroSkeletonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  return untrack(() => {
    const width = props.width ?? viewport().width;
    const height = props.height ?? HERO_HEIGHT;
    const inset = sideInset(theme, viewport().width);
    const content = heroContentWidth(theme, width, props.contentWidth, inset);
    const gap = theme.spacing.sm;
    const lines = props.lines ?? 3;
    const thumb = heroThumbSize(theme);
    const thumbs = props.thumbnails ?? 0;
    // From the bottom up, as the hero lays its column out: with thumbnails, on a phone held upright the
    // slides' dots' line under them, elsewhere the dots beside them.
    const narrow = isNarrow(theme, width);
    const bottom = height - inset - (thumbs ? thumb.height + (narrow ? gap + heroDotSize(theme) : 0) : 0);
    const thumbsX = narrow ? inset : width - inset - heroThumbsWidth(theme, thumbs);
    const actions = (thumbs ? bottom - theme.spacing.md : bottom) - actionsHeight(theme);
    const description = actions - gap - lines * lineOf(theme, "md");
    const chips = props.chips ? description - gap - heroChipHeight(theme) : description;
    const meta = chips - gap - lineOf(theme, "sm");
    const logo = props.logo ? heroLogoSize(content, undefined, typeof props.logo === "number" ? props.logo : undefined) : undefined;
    const title = meta - gap - (logo ? logo.height : lineOf(theme, "display"));
    const rank = title - gap - lineOf(theme, "sm");
    return (
      <Box width={width} height={height} color={theme.colors.surface}>
        <Show when={props.rank}>
          <TextSkeleton x={inset} y={rank} width={Math.round(content * 0.3)} size="sm" />
        </Show>
        <Show when={logo} fallback={<TextSkeleton x={inset} y={title} width={Math.round(content * 0.6)} size="display" />}>
          <Box x={inset} y={title} width={logo!.width} height={logo!.height} radius={theme.radius.md} color={skeletonColor(theme)} />
        </Show>
        <TextSkeleton x={inset} y={meta} width={Math.round(content * 0.35)} size="sm" />
        <Show when={props.chips}>
          <Box x={inset} y={chips} width={Math.round(content * 0.5)} height={heroChipHeight(theme)} radius={roundRadius(theme, heroChipHeight(theme) / 2)} color={skeletonColor(theme)} />
        </Show>
        <TextSkeleton x={inset} y={description} width={content} lines={lines} />
        <ActionsSkeleton x={inset} y={actions} widths={props.actions ?? [180, 140]} />
        <For each={times(thumbs)}>
          {(i) => <Box x={thumbsX + i * (thumb.width + theme.spacing.sm)} y={bottom} width={thumb.width} height={thumb.height} radius={theme.radius.sm} color={skeletonColor(theme)} />}
        </For>
      </Box>
    );
  });
}

export interface TitleDetailSkeletonProps {
  width?: number;
  height?: number;
  /** What the app already knows of the title (the card it was opened from), drawn as the page draws it; bars stand for the rest. */
  title?: string;
  /**
   * The page draws a `logo` (`TitleDetail`'s): the title's place is the logo's box (`detailLogoSize`), the
   * title known resting on its bottom edge as a `HeroLogo` with `keepBox` puts it. Default `false`.
   */
  logo?: boolean;
  /** Whether the page has a poster beside its text. Default `true`. */
  poster?: boolean;
  /** Whether the page has a backdrop: on a narrow page, its place across the top. Default `true`. */
  backdrop?: boolean;
  /** Drawn in the poster's place, of the poster's size: the card's own picture. */
  renderPoster?: (width: number, height: number) => Element;
  meta?: readonly string[];
  tags?: readonly string[];
  description?: string;
  /** Lines of credits: 0 for none (on a narrow page, where the page then has no line for them). Default 1. */
  credits?: number;
  /** The buttons' widths. Default one. */
  actions?: readonly number[];
  /** What comes under the header: a `RailSkeleton`. */
  children?: Element;
  /** TitleDetail's `top`: where the page's first row starts where no backdrop runs across the top. Default the side inset. */
  top?: number;
}

/**
 * A `TitleDetail` on its way: the poster, the title, the facts, the tags, the description, the credits
 * and the buttons in their places, and the sections under them.
 */
export function TitleDetailSkeleton(props: TitleDetailSkeletonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  return untrack(() => {
    const width = props.width ?? viewport().width;
    const height = props.height ?? viewport().height;
    const inset = sideInset(theme, viewport().width);
    const poster = props.poster ?? true;
    const narrow = detailNarrow(theme, width);
    const hero = narrow && (props.backdrop ?? true);
    const full = width - 2 * inset;
    const posterWidth = detailPosterWidth(width, narrow);
    const textWidth = detailTextWidth(theme, width, poster, inset, narrow);
    const line = narrow ? full : Math.min(textWidth, DETAIL_LINE);
    const quiet = () => theme.colors.mutedForeground;
    // Each line of the header in a box as tall as its text, in the page's own column.
    const bar = (size: TextSize, w: number, lines = 1) => (
      <Box width={w} height={lines * lineOf(theme, size)}>
        <TextSkeleton width={w} size={size} lines={lines} />
      </Box>
    );
    const posterPlace = () => (
      <Show when={poster}>
        {props.renderPoster?.(posterWidth, posterWidth * 1.5) ?? <Box width={posterWidth} height={posterWidth * 1.5} radius={theme.radius.md} color={skeletonColor(theme)} />}
      </Show>
    );
    const logo = detailLogoSize(theme, width, poster, inset);
    const title = (lines: number) =>
      props.logo ? (
        <Box width={textWidth} height={logo.height} direction="column" justify="end">
          {props.title ? (
            <Text {...textOf(theme, "display", undefined, "title")} width={logo.width} maxLines={2}>
              {props.title}
            </Text>
          ) : (
            bar("display", Math.round(logo.width * 0.6))
          )}
        </Box>
      ) : props.title ? (
        <Text {...textOf(theme, "display", undefined, "title")} width={textWidth} maxLines={lines}>
          {props.title}
        </Text>
      ) : (
        bar("display", Math.round(textWidth * 0.5))
      );
    const meta = () =>
      props.meta?.length ? (
        <Text {...textOf(theme, "md", quiet)} width={narrow ? textWidth : undefined} maxLines={narrow ? 2 : undefined}>
          {props.meta.join(" · ")}
        </Text>
      ) : (
        bar("md", Math.round((narrow ? textWidth : line) * 0.3))
      );
    const tags = () =>
      props.tags?.length ? (
        <Text {...textOf(theme, "sm", quiet)} width={narrow ? textWidth : undefined} maxLines={narrow ? 2 : undefined}>
          {props.tags.join(", ")}
        </Text>
      ) : (
        bar("sm", Math.round((narrow ? textWidth : line) * 0.25))
      );
    const description = () =>
      props.description ? (
        <Text {...textOf(theme, "md")} width={line} maxLines={narrow ? DETAIL_NARROW_LINES : 4}>
          {props.description}
        </Text>
      ) : (
        bar("md", line, 3)
      );
    const heroHeight = detailHeroHeight(width);
    const fade = Math.round(heroHeight * 0.4);
    return (
      <Box width={width} height={height} color={theme.colors.background} clip>
        <Show
          when={narrow}
          fallback={
            <>
              {/* The page's own shade over its backdrop, over the plain background here. */}
              <Box width={width} height={height} color={withAlpha(theme.colors.background, 0.78)} />
              <Box direction="column" x={inset} y={props.top ?? inset} width={full} gap={theme.spacing.xl}>
                <Box direction="row" gap={theme.spacing.xl} width={full}>
                  {posterPlace()}
                  <Box direction="column" gap={theme.spacing.sm} width={textWidth}>
                    {title(2)}
                    {meta()}
                    {tags()}
                    {description()}
                    {bar("sm", Math.round(line * 0.7), props.credits ?? 1)}
                    <ActionsSkeleton widths={props.actions ?? [180]} />
                  </Box>
                </Box>
                {props.children}
              </Box>
            </>
          }
        >
          {/* A phone's page (TitleDetail's narrow layout): the backdrop's place across the top, fading into the page. */}
          <Box direction="column" x={inset} y={hero ? 0 : (props.top ?? inset)} width={full} gap={theme.spacing.lg}>
            <Box direction="column" gap={detailNarrowGap(theme)} width={full}>
              <Show when={hero}>
                <Box width={full} height={heroHeight}>
                  <Box x={-inset} width={width} height={heroHeight} color={skeletonColor(theme)}>
                    <Box y={fade} width={width} height={heroHeight - fade} color={withAlpha(theme.colors.background, 0)} colorEnd={theme.colors.background} />
                  </Box>
                </Box>
              </Show>
              <Box direction="row" gap={detailNarrowGap(theme)} width={full}>
                {posterPlace()}
                <Box direction="column" gap={theme.spacing.xs} width={textWidth}>
                  {title(3)}
                  {meta()}
                  {tags()}
                </Box>
              </Box>
              {description()}
              <Show when={props.credits !== 0}>{bar("sm", Math.round(line * 0.7), props.credits ?? 1)}</Show>
              <ActionsSkeleton widths={props.actions ?? [180]} />
            </Box>
            {props.children}
          </Box>
        </Show>
      </Box>
    );
  });
}

export interface SearchSkeletonProps {
  /** The panel's width. Default the stage's less the screen's side inset (`sideInset`) on each side. */
  width?: number;
  /** The panel's height. Default 952. */
  height?: number;
  /** The query field's text: the query typed so far, or the field's hint. */
  placeholder?: string;
  /** The layouts given to `searchKeyboard`, when the panel has that keyboard. Default the panel's own. */
  layouts?: readonly KeyboardLayout[];
  /** The heading over the results, drawn as the panel draws it. */
  resultsTitle?: string;
  variant?: CardVariant;
  columns?: number;
  cardWidth?: number;
  showText?: boolean;
  /** Rows of results drawn. Default as many as show in `height`, the one it cuts included. */
  rows?: number;
  /** The labels of the panel's filter chips (`SearchFilters`), when it has them: their places under the heading. */
  filters?: readonly string[];
}

/** The size of the search screen's keys, as a keyboard is laid out from it. */
const keyMetrics = (theme: ThemeTokens) => ({ keyWidth: SEARCH_KEY, keyHeight: SEARCH_KEY, gap: theme.spacing.xs });
const keysWidth = (theme: ThemeTokens, layouts?: readonly KeyboardLayout[]) => (layouts ? keyboardWidth(layouts, keyMetrics(theme)) : searchKeyboardWidth(theme));

/** Where the panel's keys are: the given layouts' first one, else 36 characters and three wide keys under them. */
function keyPlaces(theme: ThemeTokens, layouts?: readonly KeyboardLayout[]): readonly { x: number; y: number; width: number }[] {
  const width = keysWidth(theme, layouts);
  if (layouts?.length) return ([] as KeyRect[]).concat(...keyboardGeometry(layouts[0]!, keyMetrics(theme), width).rows);
  const gap = theme.spacing.xs;
  const step = SEARCH_KEY + gap;
  const wide = Math.floor((width - 2 * gap) / 3);
  return [
    ...times(36).map((i) => ({ x: (i % SEARCH_COLUMNS) * step, y: Math.floor(i / SEARCH_COLUMNS) * step, width: SEARCH_KEY })),
    ...times(3).map((i) => ({ x: i * (wide + gap), y: 6 * step, width: wide })),
  ];
}

/**
 * A `SearchPanel`'s results on their way: put it in the panel's `empty` while a search runs. Give it
 * the panel's own props.
 */
export function SearchResultsSkeleton(props: Omit<SearchSkeletonProps, "placeholder"> & { x?: number }): Element {
  const theme = useTheme();
  const viewport = useViewport();
  const measure = useMeasureText();
  return untrack(() => {
    const width = (props.width ?? viewport().width - 2 * sideInset(theme, viewport().width)) - keysWidth(theme, props.layouts) - theme.spacing.xl;
    const filters = props.filters;
    // With chips, the heading is above them and the grid under them has none of its own.
    const above = filters ? gridTop(theme, props.resultsTitle) + searchFiltersHeight(theme) + searchFiltersBelow(theme) : 0;
    const grid = {
      title: filters ? undefined : props.resultsTitle,
      width,
      variant: props.variant,
      columns: searchColumns(theme, width, props),
      cardWidth: props.cardWidth ?? searchCardWidth(props.variant),
      showText: props.showText ?? true,
    };
    const one = gridHeight(theme, { ...grid, rows: 1 });
    const step = gridHeight(theme, { ...grid, rows: 2 }) - one;
    const rows = props.rows ?? 1 + Math.max(0, Math.ceil(((props.height ?? SEARCH_HEIGHT) - above - one) / step));
    if (!filters) return <GridSkeleton x={props.x} {...grid} rows={rows} />;
    const chips: { x: number; width: number }[] = [];
    let x = 0;
    for (const label of filters) {
      const w = searchFilterWidth(theme, measure(label, { fontFamily: theme.typography.fontFamily, fontSize: theme.typography.sm.fontSize }));
      chips.push({ x, width: w });
      x += w + searchFilterGap(theme);
    }
    const chipTop = gridTop(theme, props.resultsTitle);
    return (
      <Box x={props.x} width={width}>
        <Title theme={theme}>{props.resultsTitle}</Title>
        <For each={chips}>{(chip) => <Box x={chip.x} y={chipTop} width={chip.width} height={searchFiltersHeight(theme)} radius={theme.radius.full} color={skeletonColor(theme)} />}</For>
        <GridSkeleton y={above} {...grid} rows={rows} />
      </Box>
    );
  });
}

/** A `SearchPanel` on its way: the query field, the keys and the first rows of results in their places. */
export function SearchSkeleton(props: SearchSkeletonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  return untrack(() => {
    const keyboard = keysWidth(theme, props.layouts);
    const field = searchFieldHeight(theme);
    const top = field + theme.spacing.md;
    return (
      <Box width={props.width ?? viewport().width - 2 * sideInset(theme, viewport().width)} height={props.height ?? SEARCH_HEIGHT} clip>
        <Box width={keyboard} height={field} padding={[theme.spacing.sm, theme.spacing.md]} radius={theme.radius.md} color={theme.colors.surface} border={{ width: theme.borderWidth ?? 2, color: theme.colors.border }} direction="row" align="center">
          <Show when={props.placeholder}>
            <Text {...textOf(theme, "lg", theme.colors.mutedForeground)} width={keyboard - 2 * theme.spacing.md} maxLines={1}>
              {props.placeholder}
            </Text>
          </Show>
        </Box>
        <For each={keyPlaces(theme, props.layouts)}>{(k) => <Box x={k.x} y={top + k.y} width={k.width} height={SEARCH_KEY} radius={theme.radius.sm} color={skeletonColor(theme)} />}</For>
        <SearchResultsSkeleton {...props} x={keyboard + theme.spacing.xl} />
      </Box>
    );
  });
}
