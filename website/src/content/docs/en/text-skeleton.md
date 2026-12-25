---
title: Text skeleton
description: An opt-in extension that shows a rounded bar in the place of each line of text that is not drawn yet, in the theme's skeleton color with a soft sheen, and swaps it for the text in place.
group: Guide
order: 1.8
---

On a canvas, text that is not ready draws nothing, so its place is blank until it is. The opt-in `textSkeleton` extension fills that place with bars: one for each line, as wide as the line, as tall as its letters, in the theme's skeleton color. When the text is ready it takes over in the same place, and nothing on the page moves.

<tv-preview name="app/text-skeleton/usage"></tv-preview>

The preview holds its font back for three seconds so the bars can be seen. In an app they show for a few frames.

## Why text can be blank

- **`@tv-ui/adapter-viestack`**: @js-stack/renderer draws each line of text once into a texture, a few milliseconds of them per frame, so that scrolling keeps its frames. When a screen brings a lot of new text at once, or a slow device takes long to draw a line, the last lines come some frames later. A card's title and subtitle also wait for each other, so they show together.
- **`@tv-ui/adapter-solidtv`**: @solidtv/renderer draws a text as soon as its font is loaded, and nothing before. `startSolidTV` loads the fonts before the first frame, so there the bars show only for a font loaded later, or in an app that renders before its fonts are in.

## Usage

Give the extension the theme that the app's frame gets, and add it to the app's start:

```tsx
import { startVieStack } from "@tv-ui/app/viestack";
import { liveTheme } from "@tv-ui/component/theme/live";
import { textSkeleton } from "@tv-ui/adapter-viestack/text-skeleton";

const theme = liveTheme(() => themes[themeName()]);
const { render } = await startVieStack({ theme, add: [textSkeleton(theme)] });
```

With a [live theme](/components/theme#switching-the-theme-while-the-app-runs), a switch between dark and light recolors the bars in place. Under `@tv-ui/adapter-solidtv`, import it from `@tv-ui/adapter-solidtv/text-skeleton` and add it to `startSolidTV`'s `add` the same way.

## Options

`textSkeleton(theme, options)`:

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `shimmer` | `boolean` | `true` | A soft sheen sweeps over the bars. With `false` they hold still. It is off under reduced motion: the platform's setting, or the theme's `motion.reduced`. |

The look comes from the theme: the bars take `skeletonColor(theme)` (`colors.secondary`), as every loading placeholder of the kit does, the sheen moves that color 8% toward `colors.foreground`, and the corners take `radius.sm`, at most 6 pixels.

## What it keeps

- **The layout.** Under `@tv-ui/adapter-viestack` the text is laid out before it is drawn, so a bar is exactly as wide as its line. Under `@tv-ui/adapter-solidtv` the lines are measured in the app's default font until the font's own data is in (in a font of the browser's while neither is loaded): their height follows `lineHeight` and their number `width` and `maxLines`. A line may be a little wider or narrower than its bar when it comes, and a long paragraph with no `maxLines` may take a line more or less.
- **The focus.** The bars take no focus and no press. The control around the text keeps both.
- **Pictures.** A card's picture has its own placeholder ([Card](/blocks/card)). This one is for text only.

Text whose data is still on its way from the network has no lines yet, so it has no bars: draw a [Skeleton](/components/skeleton) or one of the pages' placeholders for it.

## Shorter blanks for every app

Two changes shorten the blank time with no option to turn on:

- @js-stack/renderer gives the text on the screen a time of its own in each frame, so pictures and layout no longer use it up.
- [`tvApp({ adapter: "viestack" })`](/docs/new-app#fonts) preloads the default font from the page's head, so it loads beside the scripts and not after them.

## Size

It is its own module, and an app that does not import it ships none of it. With it, an app grows by about 0.8 kB gzip under `@tv-ui/adapter-viestack` (with the renderer's part) and 1.4 kB under `@tv-ui/adapter-solidtv`.
