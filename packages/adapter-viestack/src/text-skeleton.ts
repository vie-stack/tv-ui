// The text skeleton extension: a rounded bar in the place of each line of text that is laid out but not
// drawn yet, in the theme's skeleton color, with a soft sheen. @js-stack/renderer rasters a few
// milliseconds of text a frame, so on a slow device a screen full of new text comes over several frames;
// without this the lines still to come are empty places. The bars are the lines' own quads, drawn by
// @js-stack/renderer/text-skeleton: no node is made, nothing is laid out again and nothing takes the
// focus, so the text takes over in place. Opt-in: `render(app, renderer, { extensions:
// [textSkeleton(theme)] })`, from `@tv-ui/adapter-viestack/text-skeleton`.
import { createEffect, createRoot } from "solid-js";
import type { Renderer } from "@js-stack/renderer";
import { createTextSkeleton } from "@js-stack/renderer/text-skeleton";
import { skeletonColor, textSkeletonRadius, textSkeletonSheen, type ThemeTokens } from "@tv-ui/core";
import type { HostAdapterExtension, TextSkeletonOptions } from "@tv-ui/base";
import { internalOf } from "./kit";

export type { TextSkeletonOptions } from "@tv-ui/base";

/**
 * Bars in the place of text that is not drawn yet, in `theme`'s colors: give it the theme the app's frame
 * gets. A live theme (`liveTheme`) recolors the bars in place.
 */
export const textSkeleton =
  (theme: ThemeTokens, options: TextSkeletonOptions = {}): HostAdapterExtension =>
  (adapter) => {
    const k = internalOf(adapter);
    // A stand-in stage (a test without WebGL) draws nothing.
    if (!("canvas" in k.stage)) return adapter;
    const color = () => skeletonColor(theme);
    const highlight = () => textSkeletonSheen(theme);
    const bars = createTextSkeleton(k.stage as Renderer, {
      color,
      highlight,
      radius: () => textSkeletonRadius(theme),
      animate: () => options.shimmer !== false && !theme.motion.reduced && !k.reduced(),
    });
    // Bars that hold still take a new theme's colors too.
    createRoot(() => createEffect(() => `${color()} ${highlight()}`, bars.refresh, { defer: true }));
    return adapter;
  };
