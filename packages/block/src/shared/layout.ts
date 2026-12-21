// Where the rails, the grids, the hero, a title's page and the search screen put their parts. The
// blocks and their skeletons (`@tv-ui/block/skeleton`) both read it from here, so a placeholder sits
// exactly where the content comes. Internal: not a subpath of the package.
import { NARROW_INSET, isNarrow, sideInset } from "@tv-ui/core";
import type { TextProps, ThemeTokens } from "@tv-ui/component";
import { cardHeight, cardSize, type CardVariant } from "../card";
import { lineOf } from "./style";

/** What a row of cards is laid out from. */
export interface CardsLayoutProps {
  title?: string;
  variant?: CardVariant;
  cardWidth?: number;
  showText?: boolean;
}

/** The height a rail's title takes above its cards, with the space under it. */
export const railTop = (theme: ThemeTokens, title?: string): number => (title ? lineOf(theme, "md") + theme.spacing.xs : 0);

/** The height of a rail's row of cards: the card with its text. */
export const railRowHeight = (theme: ThemeTokens, p: CardsLayoutProps): number => cardHeight(theme, p.variant, p.cardWidth, p.showText);

/** What a grid is laid out from. */
export interface GridLayoutProps extends CardsLayoutProps {
  width?: number;
  columns?: number;
}

/** The space between a grid's columns. */
export const gridGap = (theme: ThemeTokens): number => theme.spacing.md;

/** The height a grid's title takes above its rows, with the space under it. */
export const gridTop = (theme: ThemeTokens, title?: string): number => (title ? lineOf(theme, "md") + theme.spacing.sm : 0);

/** How many cards a grid puts in a row: `columns`, else as many as fit its width. */
export const gridColumns = (theme: ThemeTokens, p: GridLayoutProps): number =>
  p.columns ?? (p.width !== undefined ? Math.max(1, Math.floor((p.width + gridGap(theme)) / ((p.cardWidth ?? cardSize(p.variant).width) + gridGap(theme)))) : p.variant === "landscape" ? 4 : 6);

/** The width of a grid's cards: with a width, they fill it (no leftover after the last column). */
export const gridCardWidth = (theme: ThemeTokens, p: GridLayoutProps): number | undefined => {
  const columns = gridColumns(theme, p);
  return p.width === undefined ? p.cardWidth : Math.max(p.cardWidth ?? cardSize(p.variant).width, (p.width - (columns - 1) * gridGap(theme)) / columns);
};

/** The height of a hero when the app gives none. */
export const HERO_HEIGHT = 640;
/** The width of a hero's text column: 960, or less on a narrow stage (the banner's width less its side insets, `inset` each). */
export const heroContentWidth = (theme: ThemeTokens, width: number, contentWidth?: number, inset = sideInset(theme, width)): number => contentWidth ?? Math.min(960, width - 2 * inset);

/** A hero's logo box: `logoWidth` (640, or the text column when narrower) by `logoHeight` (200). */
export const heroLogoSize = (contentWidth: number, logoWidth?: number, logoHeight?: number): { width: number; height: number } => ({
  width: logoWidth ?? Math.min(640, contentWidth),
  height: logoHeight ?? 200,
});
/** The text of a hero's badge: 80% of `typography.sm`; on a phone held upright (`narrow`), `sm` itself, a phone's smallest text. */
export const heroBadgeText = (theme: ThemeTokens, narrow = false): Pick<TextProps, "fontFamily" | "fontSize" | "lineHeight"> => ({
  fontFamily: theme.typography.fontFamily,
  fontSize: narrow ? theme.typography.sm.fontSize : Math.round(theme.typography.sm.fontSize * 0.8),
  lineHeight: Math.round(theme.typography.sm.lineHeight * 0.875),
});
/** A hero's thumbnail of a slide: 16:9, 160 wide at 1080p (`spacing.xl` times 2.5). */
export const heroThumbSize = (theme: ThemeTokens): { width: number; height: number } => {
  const width = Math.round(theme.spacing.xl * 2.5);
  return { width, height: Math.round((width * 9) / 16) };
};

/** How wide a hero's row of `count` thumbnails is, `spacing.sm` apart. */
export const heroThumbsWidth = (theme: ThemeTokens, count: number): number => (count > 0 ? count * heroThumbSize(theme).width + (count - 1) * theme.spacing.sm : 0);

/** A hero's slide dot: the theme's `spacing.xs` across (the current one a pill three times as wide). */
export const heroDotSize = (theme: ThemeTokens): number => theme.spacing.xs;

/** A hero chip's height: a small text's line and a little room. */
export const heroChipHeight = (theme: ThemeTokens): number => theme.typography.sm.lineHeight + theme.spacing.xs / 2;

/** The room on each side of a hero chip's text, inside its pill: half again the theme's `spacing.xs`. */
export const heroChipPadding = (theme: ThemeTokens): number => Math.round(theme.spacing.xs * 1.5);

/**
 * How tall a hero's or a title page's button is on a phone held upright, in CSS pixels on its screen:
 * a finger's size, taller than the text's line and `spacing.xs` above and below it (28 at a phone's type).
 */
export const NARROW_ACTION_HEIGHT = 36;

/**
 * The height of a hero's or a title page's row of buttons: a medium text's line with `spacing.xs` above
 * and below it; on a phone held upright (a theme from `narrowTheme`, with `spacing.narrow` set) at least
 * {@link NARROW_ACTION_HEIGHT} CSS pixels, in stage pixels from `spacing.narrow` ({@link NARROW_INSET} CSS pixels).
 */
export const actionsHeight = (theme: ThemeTokens): number => {
  const line = lineOf(theme, "md") + 2 * theme.spacing.xs;
  const narrow = theme.spacing.narrow;
  return narrow ? Math.max(line, 2 * Math.round((narrow * NARROW_ACTION_HEIGHT) / NARROW_INSET / 2)) : line;
};

/** The room between a hero button's icon and its text: `spacing.xs`, `spacing.sm` in a phone's taller button. */
export const actionsGap = (theme: ThemeTokens): number => (theme.spacing.narrow ? theme.spacing.sm : theme.spacing.xs);

/**
 * Whether a title page `width` wide is laid out for a phone held upright ({@link isNarrow}): its backdrop
 * a picture across the top that fades into the page, the poster small beside the title, and the rest
 * under them across the page.
 */
export const detailNarrow = (theme: ThemeTokens, width: number): boolean => isNarrow(theme, width);
/** The height of a narrow title page's backdrop across its top: the still's 16:9 at the page's width. */
export const detailHeroHeight = (width: number): number => Math.round((width * 9) / 16);
/**
 * The space between a title page's rows (the header, a tab bar, each row of its content): `spacing.xl`, `lg`
 * on a narrow page. A row that belongs with the one above it (a tab's chips and their list) may sit closer
 * by taking part of it back.
 */
export const detailRowGap = (theme: ThemeTokens, width: number): number => (detailNarrow(theme, width) ? theme.spacing.lg : theme.spacing.xl);
/** The space between a narrow title page's rows and beside its poster. */
export const detailNarrowGap = (theme: ThemeTokens): number => theme.spacing.md;
/**
 * A title page's poster: 320, or a quarter of the width on a narrow stage. On a narrow page (`narrow`)
 * 28% of the width, small beside the title (about 110 CSS pixels on a phone).
 */
export const detailPosterWidth = (width: number, narrow = false): number => (narrow ? Math.round(width * 0.28) : Math.min(320, Math.round(width / 4)));
/** The width of a title page's text column, beside the poster when it has one, inside the page's side insets (`inset` each). */
export const detailTextWidth = (theme: ThemeTokens, width: number, poster: boolean, inset = sideInset(theme, width), narrow = false): number =>
  width - 2 * inset - (poster ? detailPosterWidth(width, narrow) + (narrow ? detailNarrowGap(theme) : theme.spacing.xl) : 0);
/**
 * The box of a title page's logo (`TitleDetail`'s `logo`, a `HeroLogo` given this `width` and `height`): as wide
 * as the text column, at most 640, and as tall as the two lines of the title it stands for, so a page laid out
 * with its title (the skeleton) keeps its places when the logo comes.
 */
export const detailLogoSize = (theme: ThemeTokens, width: number, poster: boolean, inset = sideInset(theme, width)): { width: number; height: number } => ({
  width: Math.min(640, detailTextWidth(theme, width, poster, inset, detailNarrow(theme, width))),
  height: 2 * lineOf(theme, "display"),
});
/** The lines a narrow title page's description shows at most, across the page. */
export const DETAIL_NARROW_LINES = 8;
/** The widest a title page's description and credits run. */
export const DETAIL_LINE = 1100;
/**
 * The width a title page `width` wide gives its description (and credits): across the page on a narrow
 * page, else the text column, at most `DETAIL_LINE`. An app measures a long text against it (core's
 * `wrapText`) to know whether it is cut, and so whether to offer a "More" action.
 */
export const detailDescriptionWidth = (theme: ThemeTokens, width: number, poster: boolean, inset = sideInset(theme, width)): number =>
  detailNarrow(theme, width) ? width - 2 * inset : Math.min(detailTextWidth(theme, width, poster, inset), DETAIL_LINE);
/** The lines a title page `width` wide shows of its description by default: 4, or `DETAIL_NARROW_LINES` on a narrow page. */
export const detailDescriptionLines = (theme: ThemeTokens, width: number): number => (detailNarrow(theme, width) ? DETAIL_NARROW_LINES : 4);

/** The size of a key of the search screen's keyboard, and the keys to a row of its default one. */
export const SEARCH_KEY = 72;
export const SEARCH_COLUMNS = 6;
/** The height of the search screen when the app gives none. */
export const SEARCH_HEIGHT = 952;
/** The search screen's result cards: the most to a row, and their least width. */
export const SEARCH_RESULTS = 5;
export const searchCardWidth = (variant?: CardVariant): number => (variant === "landscape" ? 320 : 200);
/**
 * How many result cards the search screen puts in a row of `width`: `columns`, else as many as fit
 * at `cardWidth` (the variant's least) and at most `SEARCH_RESULTS`, so a TV's 1920 stage shows 5
 * posters and a narrow one (a phone's) fewer, never cards cut by the edge.
 */
export const searchColumns = (theme: ThemeTokens, width: number, p: { columns?: number; cardWidth?: number; variant?: CardVariant }): number =>
  p.columns ?? Math.min(SEARCH_RESULTS, gridColumns(theme, { width, variant: p.variant, cardWidth: p.cardWidth ?? searchCardWidth(p.variant) }));
/** The height of the search screen's filter chips (a styled Tabs bar of `size="sm"`). */
export const searchFiltersHeight = (theme: ThemeTokens): number => lineOf(theme, "sm") + 2 * theme.spacing.xs;
/** The space between two filter chips, and between the chips and the results under them. */
export const searchFilterGap = (theme: ThemeTokens): number => theme.spacing.sm;
export const searchFiltersBelow = (theme: ThemeTokens): number => theme.spacing.md;
/** A filter chip's width: its label's and its padding on each side (`spacing.sm`, as a small tab's). */
export const searchFilterWidth = (theme: ThemeTokens, labelWidth: number): number => Math.ceil(labelWidth) + 2 * theme.spacing.sm;
/** The width of the search screen's default keyboard. */
export const searchKeyboardWidth = (theme: ThemeTokens): number => SEARCH_COLUMNS * SEARCH_KEY + (SEARCH_COLUMNS - 1) * theme.spacing.xs;
/** The height of the search screen's query field. */
export const searchFieldHeight = (theme: ThemeTokens): number => lineOf(theme, "lg") + 2 * theme.spacing.sm;
