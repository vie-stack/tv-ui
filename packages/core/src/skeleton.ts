import { mixColor } from "./color";
import type { Color, ThemeTokens } from "./tokens";

/**
 * The color of every loading placeholder in the kit: a Skeleton, the loading state's rows, and what
 * an Image or a card's artwork shows while its picture loads (`colors.secondary`). One color for all
 * of them, so content arrives in the shape and the color it was waiting in, in the dark and the
 * light theme alike.
 */
export const skeletonColor = (theme: ThemeTokens): Color => theme.colors.secondary;

/** How far the sheen of a text's bars is from their color, toward the theme's foreground. */
export const TEXT_SKELETON_SHEEN = 0.08;

/** The color of the sheen that sweeps over the bars standing in for text (the adapters' `textSkeleton`): {@link skeletonColor} moved a little toward the foreground. */
export const textSkeletonSheen = (theme: ThemeTokens): Color => mixColor(skeletonColor(theme), theme.colors.foreground, TEXT_SKELETON_SHEEN);

/** A bar's corner radius: `radius.sm`, at most 6 stage pixels, so a line of small text stays a bar with round corners in a round theme and a square one in a square theme. */
export const textSkeletonRadius = (theme: ThemeTokens): number => Math.min(theme.radius.sm, 6);
