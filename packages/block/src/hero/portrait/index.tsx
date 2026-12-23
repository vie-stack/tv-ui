// A HeroBanner on a phone held upright: a portrait picture (a poster) for its backdrop, and on a
// banner as tall as it is wide or taller, its text resting at its bottom over a scrim rising from the
// page's background, the picture's top clear. Opt-in: a banner for a TV or a desktop ships none of it.
import { withAlpha, isNarrow } from "@tv-ui/core";
import { Box, useTheme } from "@tv-ui/component";
import type { HeroImagePosition } from "../picture";
import type { HeroPortraitContext, HeroPortraitFeature, HeroPortraitParts } from "../HeroBanner";

export type { HeroPortraitContext, HeroPortraitFeature, HeroPortraitParts } from "../HeroBanner";

/** How much of the stage's height a hero in portrait takes at most: the next row's title still shows under it. */
export const HERO_PORTRAIT_SHARE = 0.82;

/**
 * A hero's height on a phone held upright, `width` wide on a stage `stageHeight` tall: a poster's
 * shape (2:3) at its width, at most {@link HERO_PORTRAIT_SHARE} (`share`) of the stage's height, so
 * the row under it peeks above the screen's bottom edge. Give it the stage's height where the banner
 * draws (`useViewport().height`), so a phone's browser bars that come and go change it in place.
 */
export const heroPortraitHeight = (width: number, stageHeight: number, share = HERO_PORTRAIT_SHARE): number => Math.min(Math.round((width * 3) / 2), Math.round(stageHeight * share));

/** A tall banner's scrim is clear down to this share of its height... */
const FROM = 0.25;
/** ...and the background at {@link SCRIM} from this share down, behind the text. */
const TO = 0.6;
const SCRIM = 0.9;
/** A poster's shape, which a narrow banner's `portraitImage` is taken to have until its size is known. */
const POSTER_SHAPE: [number, number] = [2, 3];
/** A tall banner keeps its picture's top middle in view. */
const TOP_MIDDLE: HeroImagePosition = { x: 0.5, y: 0 };

/**
 * A phone held upright for a {@link HeroBanner}: give it as `portrait={heroPortrait()}` with the
 * banner's `portraitImage` and a portrait `height` (`heroPortraitHeight`). On a narrow banner
 * (`isNarrow` of its width: a phone held upright) the backdrop is `portraitImage`, else `image`; one
 * at least as tall as it is wide keeps its picture's top quarter clear and its top middle in view
 * (unless `imagePosition` is set), and rests its text on a scrim rising from the background at alpha 0
 * to 90% by 60% of its height, solid below, then the bottom fade. Two quads, as the wide banner's
 * scrims. A TV, a desktop and a tablet draw the banner as without it.
 */
export function heroPortrait(): HeroPortraitFeature {
  return portraitOf;
}

function portraitOf(c: HeroPortraitContext): HeroPortraitParts {
  const theme = useTheme();
  const props = c.props;
  const narrow = () => isNarrow(theme, c.width());
  const tall = () => narrow() && c.height() >= c.width();
  const top = () => Math.round(c.height() * TO);
  return {
    image: () => (narrow() && props.portraitImage) || props.image,
    position: () => props.imagePosition ?? (tall() ? TOP_MIDDLE : undefined),
    // A poster's shape while it draws one: its picture is decoded once, at the size it draws.
    shape: () => (narrow() && props.portraitImage ? POSTER_SHAPE : undefined),
    tall,
    scrim: () => (
      <>
        <Box
          y={Math.round(c.height() * FROM)}
          width={c.width()}
          height={top() - Math.round(c.height() * FROM)}
          color={withAlpha(theme.colors.background, 0)}
          colorEnd={withAlpha(theme.colors.background, SCRIM)}
        />
        <Box y={top()} width={c.width()} height={c.backdropHeight() - top()} color={withAlpha(theme.colors.background, SCRIM)} />
      </>
    ),
  };
}
