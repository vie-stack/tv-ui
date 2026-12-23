---
title: HeroBanner
description: The featured title at the top of a screen, with its actions, and slides to turn between featured titles.
group: Block
order: 43
---

`HeroBanner` shows one featured title across the top of a screen: a full-bleed backdrop under a scrim, an eyebrow line, a big title, a line of facts, a short description and a row of actions (usually [Buttons](/components/button)). Its richer parts are opt-in: a rank line with a badge, the title's logo, chips, round buttons with icons, an age rating at the end of the actions' row, and slides with dots, thumbnails, swipes and a timer. A banner that uses none of them ships none of their code.

## Import

```tsx
import { HeroBanner, metaLine } from "@tv-ui/block/hero";
// Opt-in parts, each its own subpath:
import {
  HeroAside,
  HeroChip,
  HeroChips,
  HeroLogo,
  HeroRank,
} from "@tv-ui/block/hero/parts";
import { HeroButton } from "@tv-ui/block/hero/button";
import { heroSlides } from "@tv-ui/block/hero/slides";
import { heroPortrait, heroPortraitHeight } from "@tv-ui/block/hero/portrait";
import { HeroMuteButton, heroVideo } from "@tv-ui/block/hero/video";
```

## Usage

<tv-preview name="block/hero/usage"></tv-preview>

```tsx
<HeroBanner
  autofocus
  eyebrow="New season"
  title="The Glass Orchard"
  meta={["2025", "TV-14", "3 seasons", "Drama"]}
  description="Three siblings inherit a failing orchard."
  image={backdropUrl}
  actions={
    <>
      <Button onPress={play}>Play</Button>
      <Button variant="secondary" onPress={openDetails}>
        More info
      </Button>
    </>
  }
/>;
```

`metaLine(facts)` joins facts the way the banner does, leaving out empty ones: `metaLine(["2024", undefined, "PG"])` is `"2024 · PG"`.

## Billboard with slides

The banner as a home screen's billboard: a rank with a badge, the title's logo, chips, buttons with icons, a mute button and the age rating at the end of the actions' row, and slides. Down goes from the buttons to the thumbnails; OK on one, a swipe or a drag sideways turns the slide; it turns by itself every 8 seconds while the focus is elsewhere.

<tv-preview name="block/hero/billboard"></tv-preview>

```tsx
const [index, setIndex] = createSignal(0);
const item = () => featured[index()];

<HeroBanner
  autofocus
  accent="#f5a524ff"
  title={item().title}
  image={item().backdrop}
  rank={
    <HeroRank badge="TOP 10" color="#f5a524ff">
      {`#${index() + 1} in Drama today`}
    </HeroRank>
  }
  logo={<HeroLogo src={item().logo} title={item().title} height={160} />}
  meta={[item().year, item().country, item().runtime, item().age]}
  chips={
    <HeroChips>
      <HeroChip icon={star} iconFill iconColor="#f5a524ff">
        {item().rating}
      </HeroChip>
      <HeroChip color="#f5a524ff">4K</HeroChip>
      <HeroChip icon={monitor}>HDR</HeroChip>
      <HeroChip>Multi-language</HeroChip>
      <HeroChip icon={mic}>Dubbed</HeroChip>
    </HeroChips>
  }
  description={item().description}
  descriptionLines={2}
  actions={
    <>
      <HeroButton icon={play} iconFill onPress={watch}>
        Watch now
      </HeroButton>
      <HeroButton variant="secondary" icon={info} onPress={openDetails}>
        Details
      </HeroButton>
      <HeroButton variant="secondary" icon={heart} label="Add to my list" />
    </>
  }
  aside={
    <HeroAside ageRating={item().age}>
      <HeroButton
        variant="secondary"
        icon={muted() ? volumeX : volume2}
        label={muted() ? "Sound on" : "Sound off"}
        onPress={() => setMuted(!muted())}
      />
    </HeroAside>
  }
  slides={heroSlides()}
  thumbnails={featured.map((f) => f.thumbnail)}
  index={index()}
  onIndexChange={setIndex}
  interval={8000}
/>;
```

The icons are the kit's own, from `@tv-ui/core/icons` (they draw with the adapter's images: `@tv-ui/app` turns them on). The banner draws the slide `index` says: the app gives it that slide's title, backdrop and parts.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required | The big title (up to two lines), unless `logo` is set. In the theme's title weight (`typography.weight.title`, 600 in the kit's themes, once the app loads that face). |
| `image` | `string` | | Backdrop URL. It covers the banner with its own shape kept, never stretched: scaled until it fills both ways, then cut where it overflows, at every stage size. |
| `portraitImage` | `string` | | With `portrait`, the backdrop on a narrow banner (a phone held upright): a portrait picture, a poster, in place of `image`, which still shows where it is not set (see [On a phone held upright](#on-a-phone-held-upright)). |
| `portrait` | `HeroPortraitFeature` | | `heroPortrait()`: on a phone held upright, `portraitImage` and a tall banner's text at its bottom. Read once. |
| `imagePosition` | `{ x: number; y: number }` | `{ x: 1, y: 0 }`, `{ x: 0.5, y: 0 }` on a tall banner with `portrait` | Which part of the backdrop stays in view when it is cut: `0` keeps the left (top) edge, `1` the right (bottom), `0.5` the middle. The default keeps the top right, where a billboard's picture puts its subject. |
| `onImageShown` | `(src: string) => void` | | Hears each picture the backdrop shows once it is drawn: the first one, and with `slides` each slide's (see [The first picture](#the-first-picture)). |
| `imageFit` | `"cover" \| "width"` | `"cover"` | `"cover"` cuts the `image` at the banner's edges. `"width"` draws it whole, as wide as the banner and as tall as its own shape, reaching below the banner behind the next row (see [A taller backdrop](#a-taller-backdrop)). |
| `backdrop` | `Element` | | Drawn in place of `image`, under the scrims: a muted trailer, a [LiveTexture](/components/live-texture) of a video. |
| `header` | `Element` | | Drawn over the banner's top, above the picture and a scrim of its own: the screen's menu bar, so the backdrop runs up under it (see [Under the menu bar](#under-the-menu-bar)). **Up** from the banner's content goes to it, **Down** comes back. |
| `eyebrow` | `string` | | A short line above the title, drawn in capitals. |
| `rank` | `Element` | | A line above the title: a `HeroRank`. |
| `logo` | `Element` | | Drawn in place of the title: a `HeroLogo`. |
| `meta` | `readonly string[]` | | Facts in one line, joined by " · ". |
| `chips` | `Element` | | A row under the facts: `HeroChips` of `HeroChip`s. |
| `description` | `string` | | Ends with "…" after `descriptionLines` lines. |
| `descriptionLines` | `number` | `3` | |
| `actions` | `Element` | | The buttons, laid out in a horizontal `List`. |
| `aside` | `Element` | | At the right end of the actions' row, which then spans the banner: a `HeroAside`. On a narrow stage (a phone held upright, `isNarrow`) it follows the actions instead, a `spacing.lg` gap after them. |
| `accent` | `Color` | `colors.ring` | The current dot and the current thumbnail's ring. |
| `slides` | `HeroSlidesFeature` | | `heroSlides()`: dots, thumbnails, swipes and the timer. Read once. |
| `video` | `HeroVideoFeature` | | `heroVideo()`: a trailer in the backdrop's place, the picture faded out while it shows, the text folded with `compact` (see [heroVideo](#herovideo)). Read once. |
| `index` | `number` | | The slide shown (controlled). |
| `defaultIndex` | `number` | `0` | The slide shown first when `index` is not set. |
| `onIndexChange` | `(index: number) => void` | | Called with the slide a thumbnail, a swipe or the timer turns to. |
| `count` | `number` | the number of `thumbnails` | How many slides. |
| `thumbnails` | `readonly string[]` | | One picture per slide (16:9), drawn as a row of focusable thumbnails. |
| `interval` | `number` | off | Turns to the next slide every this many milliseconds while the focus is not in the banner. |
| `autofocus` | `boolean` | `false` | The actions take focus when the banner mounts. |
| `width` | `number` | the stage's width | `useViewport()`: 1920 on a TV, the window's on a desktop app that grows its stage. |
| `height` | `number` | `640` | With `portrait`, a narrow banner at least as tall as it is wide rests its text on a scrim rising from the bottom (see [On a phone held upright](#on-a-phone-held-upright)). |
| `contentWidth` | `number` | `960`, or the banner's width less its insets when narrower | Width of the text column. On a narrow stage (a phone's), it shrinks to fit. |
| `bottomFade` | `number` | `0.3` | The share of the backdrop's height (the banner's, or the picture's with `imageFit="width"`) over which the backdrop fades into `colors.background` at its bottom, so its edge never shows above the row below (see [The bottom edge](#the-bottom-edge)). `0` turns it off. |

Without `slides`, `index`, `defaultIndex`, `onIndexChange`, `count`, `thumbnails` and `interval` do nothing. The column rests on the banner's bottom inset: give the banner the height its parts need (a billboard with a logo, chips and thumbnails takes about 760 at 1080p with two lines of description).

## The bottom edge

The backdrop fades into the theme's `colors.background` at the banner's bottom: from the background at alpha 0, over the bottom 30% of the banner (`bottomFade`), to the background itself on the bottom edge. A rail under the banner, on a screen drawn in the same background, meets no edge. The fade, and the scrim behind the text, are each one gradient quad the renderer draws (a box's `colorEnd`), on both adapters: no stack of bands, so no banding and nothing more to draw on an old TV. They take the theme's colors, in dark and light, and follow a theme switched while the app runs.

```tsx
<HeroBanner title="Taller fade" image={still} bottomFade={0.4} />;
```

## A taller backdrop

With `imageFit="width"` the `image` is drawn whole: as wide as the banner and as tall as its own shape makes it, its bottom never cut. A 16:9 still on a 1920 wide banner is 1080 tall, so on an 860 tall billboard it reaches 220 pixels below the banner, behind the first rail, which the page draws after the banner and so over the picture. The banner's own box stays `height` tall: the page lays the next row out where it did, and its scrolling and focus do not change. The scrim behind the text and the bottom fade go down with the picture, so it melts into `colors.background` at its own bottom edge (the fade is `bottomFade` of the picture's height). Until the picture's size is known it is taken as 16:9, so a film's still is placed right on the first frame. A picture shorter than the banner (a very wide one) still covers the banner, as `"cover"` does. It draws the same nodes as `"cover"`, only larger: nothing more for an old TV.

```tsx
<HeroBanner
  title="Whole picture"
  image={still}
  imageFit="width"
  height={860}
/>;
```

## On a phone held upright

On a phone held upright (a narrow banner: `isNarrow` of its width, a stage under 1200 wide) a landscape still is a thin strip across the top of the screen. Turn on the opt-in `portrait={heroPortrait()}`, give each slide a portrait picture, `portraitImage`, and the banner a portrait height, `heroPortraitHeight(width, stageHeight)`: a poster's shape (2:3) at the banner's width, at most 82% of the stage's height (`HERO_PORTRAIT_SHARE`), so the next row's title still shows above the screen's bottom edge. Read the stage's height where the banner draws (`useViewport().height`): a phone's browser bars that come and go change the height in place, nothing is made again.

```tsx
import { HeroBanner } from "@tv-ui/block/hero";
import { heroPortrait, heroPortraitHeight } from "@tv-ui/block/hero/portrait";
import { isNarrow } from "@tv-ui/core";

const stage = useViewport();
const phone = () => isNarrow(theme, stage().width);

<HeroBanner
  title={movie.title}
  image={movie.still}
  portraitImage={movie.poster}
  portrait={heroPortrait()}
  height={phone() ? heroPortraitHeight(stage().width, stage().height) : 860}
/>;
```

Until its size is known, a `portraitImage` the banner draws is taken as a poster (2:3), not a still: a renderer that decodes a picture at the size its box draws it (@js-stack/renderer) decodes the poster once, at its own shape, and the first frame it shows is the right one (taken as 16:9, a phone once decoded it at a still's size, showed one frame cut wrong, and decoded it again).

On a narrow banner the backdrop is `portraitImage`, else `image` (a slide without a poster shows its still, cut to cover the banner). A narrow banner at least as tall as it is wide keeps its picture's top quarter clear and rests its text, buttons, thumbnails and dots at its bottom, over a scrim that rises from the background at alpha 0 to the background at 90% by 60% of its height and stays there; the bottom fade then takes it into `colors.background`, in dark and light alike. The picture keeps its top middle in view there (`imagePosition` still wins). Two quads take the place of the wide banner's two: nothing more to draw. On a TV, a desktop or a tablet the banner draws `image` as before. With `slides` the poster crossfades between slides as the still does. A banner without `portrait` ships none of its code.

On a phone held upright (any theme from `narrowTheme`, with or without `portrait`) a `HeroButton` is 36 CSS pixels tall, a finger's size, with `spacing.sm` between its icon and its text; so is a title page's row of actions (`TitleDetail`) and its skeleton. A TV, a desktop and a tablet keep a medium text's line with `spacing.xs` above and below it.

## Under the menu bar

On a home screen the billboard starts at the top of the screen and the menu bar lies over its picture, with no band of plain background above it. [NavLayout](/blocks/nav-layout)'s `first` hands its bar to the page's first row, and the banner draws it as its `header`, after the picture, under a short scrim that keeps the menu readable:

```tsx
<NavLayout
  items={items}
  value={section()}
  onValueChange={setSection}
  first={(bar) => <HeroBanner height={860} header={bar} {...billboard} />}
>
  <ContentRail title="Trending" items={trending} />
</NavLayout>;
```

Give the banner the bar's height on top of what its parts need. The focus still goes from the bar down into the banner and back up.

## Parts

### HeroRank

A small badge in `color` (default `colors.ring`) and a line: `<HeroRank badge="TOP 10">#1 in Action today</HeroRank>`.

### HeroLogo

The title's art, a picture with a transparent background, fitted in `width` x `height` (default 640, or the text column when narrower, by 200) and resting on the box's bottom left corner. The box keeps its size, so nothing moves when the picture comes; the picture shows once its size is known. While the adapter draws no images and while there is no `src`, it draws `title` as the banner does. A picture that has not come after `HERO_LOGO_WAIT` (800 ms: a slow network, or a TV that never loads it), that fails, or that has no size leaves `title` in its box instead, on the box's bottom edge, in as many lines as the box holds; a logo that comes later takes its place. A logo that comes at once shows no title first. A title already shown because there was no `src` yet (the page's data came after the banner) stays in the box until the picture is in: no empty place between the two. The same address given again (the page's data asked for again: a pull to refresh, a language switch) keeps the logo as it shows: nothing waits or flashes the title; only a new address waits for its picture. An SVG is known by its address (`.svg`, `data:image/svg+xml`); `svg` says so for any other. Given a `width`, the title that stands in wraps at it. With `keepBox` the title stands in the box, on its bottom edge, also with no `src` and where the adapter draws no images, so the box keeps its size whatever comes: a [Title Detail](/blocks/title-detail)'s `logo`, laid out before the page knows whether the title has a logo.

### HeroChip and HeroChips

A soft pill around a text (`children`), a vector `icon` (with `iconColor` and `iconFill`), a picture of its own (`image`, `imageWidth`: a sound or a picture format's mark), or both. It is filled with `colors.secondary` at 60%, a little see-through over the backdrop, with no frame, and is fully round (square when the theme's `radius.full` is 0). `color` highlights it: a thin frame and its text in that color. Give a rating's star the theme's own color, `iconColor={theme.colors.primary}`, rather than a color literal, so it follows the theme. `HeroChips` lays them out in a row. Chips are not focusable.

### HeroButton

A button as tall as the actions' row: its text with an `icon` before it, or a round icon alone (give it a `label`). `variant` `"primary"` (default) is the theme's `colors.primary` with `primaryForeground` text, white with dark text in the dark theme; `"secondary"` is a dark see-through fill. `iconFill` fills the icon's shapes (a heart once the title is in the list).

### HeroAside

The end of the actions' row: its children (controls, such as a round mute button) in a horizontal list, then `ageRating` past a thin divider.

### heroSlides

`heroSlides({ swipe, dots, label, crossfade })`: `swipe` (default `true`) turns the slide on a swipe or a drag sideways; `dots` (default `true`) draws one dot per slide, the current one a long pill in `accent`, `spacing.xs` tall, at the banner's left inset; with thumbnails on a TV, a desktop or a tablet they share the line under the actions with the thumbnails, which rest at its right end on the banner's bottom inset, and on a phone held upright (a narrow banner) the thumbnails start at the left inset under the actions and the dots go on a line of their own under them (without thumbnails, the dots are on their own line under the actions at every size); `label(index, count)` is what a thumbnail announces (default "Slide 2 of 5"). `crossfade` is how long the backdrop takes to crossfade to the next slide's picture, in milliseconds (default twice the theme's `motion.duration`, 400 ms, on its `motion.easing`; `0` switches at once).

The backdrop holds at most two pictures. The next slide's picture waits at alpha 0 over the one shown until it is in, then fades in over it, and the one under goes: the one shown stays whole until then, so there is no empty or flashing frame between slides. A slide picked while a fade runs waits for it to end; one picked while the next picture still loads takes its place. Under reduced motion the picture switches at once, as soon as it is in. The picture when the screen comes back shows at once; the first one fades in (see [The first picture](#the-first-picture)).

### The first picture

With `slides`, the first picture fades in once it is in: a veil of the backdrop's fill (`colors.surface`) lies over its place while it loads and fades out over the crossfade's time, then goes; under reduced motion, or when the picture is in within `HERO_VEIL_GRACE` (100 ms: already decoded, a screen made again on Back), it goes at once. One fade, never a picture that pops in, and no node left after it. `onImageShown(src)` tells the app when a picture is drawn: an app can hold what would share the network with the first one (the logo, the thumbnails, a screenful of posters) until then, as LinkFim does on a phone.

```tsx
const [pictureIn, setPictureIn] = createSignal(false);

<HeroBanner
  image={movie.backdrop}
  slides={heroSlides()}
  onImageShown={() => setPictureIn(true)}
  logo={
    <HeroLogo
      src={pictureIn() ? movie.logo : undefined}
      title={movie.title}
      keepBox
    />
  }
/>;
```

### heroVideo

`heroVideo({ shown, layer, fade, control })`, from `@tv-ui/block/hero/video`, given as the banner's `video`: a trailer in the backdrop's place. The banner draws its picture (or its slides' pictures) as before; while `shown()` is true the picture fades out over `fade` milliseconds (default twice the theme's `motion.duration`; at once under reduced motion) and what lies under it shows, under the scrims, the text and the buttons; when it turns false the picture fades back. What plays is the app's:

- `layer`: drawn in the picture's place while the video shows, a [LiveTexture](/components/live-texture) of a `<video>` the app plays. It works the same on every adapter.
- A player that cannot be drawn into the stage (an embedded `<iframe>`, a TV's video plane) plays behind a see-through stage: start the renderer with `seeThrough: true` (`startVieStack`; `@solidtv/renderer` clears to transparent already), give `AppFrame` (or `nav.Frame`) `seeThrough`, put the theme's background on the page's `html` element, and put the player in a fixed box at `z-index: -1` at `control`'s `place()` (stage pixels, from the adapter's `bounds`, times the stage's scale). It does not move with the page: `control`'s `offset()` is how far the lists around the banner scrolled it (0 at rest); read it from the adapter's `onScroll` and stop the video once it is not 0.

When to start it (after the slide rested a while), muting it, and stopping it (the slide turns, the page scrolls, the app goes to the background) are the app's. `HeroMuteButton`, from the same subpath, is the round mute button that goes with it: a `secondary` `HeroButton` with the sound's icon, crossed out while `muted`, and a `label` ("Sound on" while muted); put it at the start of the banner's `aside` while the video plays, and give the focus back to the first action when it goes.

#### Compact text while it plays

`compact: true` (or `{ scale, delay, scrim }`) folds the banner's text while the video shows, so the video is seen. The text then goes through the feature: make the feature once, give its `text()` the banner's text (the `title`, `eyebrow`, `rank`, `logo`, `meta`, `chips`, `description` and `descriptionLines` you would give the banner; a value that changes, a slide's facts, as a function) and spread what it returns on the banner. It puts the lines in the banner's own places in boxes that fold; the plain banner holds none of this code. While it plays the lines above the title (the eyebrow, the rank) and under it (the facts, the chips, the description) fade and fold to no height, the title or its logo shrinks to `scale` (default `HERO_COMPACT_SCALE`, 0.6) from its bottom left corner, and the text's scrims keep only `scrim` of their strength (default `HERO_COMPACT_SCRIM`, 0.35). The actions and the aside stay where they are. It unfolds when:

- the focus moves onto the actions (Left or Right between them, or onto them from the aside or a row): the focus resting on them when the video starts does not hold it open;
- the pointer is over the text's column (with `slides`, over its swipe surface there; over the video alone it is not);
- the app reports the pointer over one of its own controls with `control.hover(true)` and `false` (give it from the actions' `onHover`).

It folds again `delay` milliseconds (default `HERO_COMPACT_DELAY`, 1500) after the focus or the pointer left, and unfolds at once when the video stops (`shown()` false: the end, another slide). Under reduced motion it changes at once. `control.folded()` says whether it is folded now.

```tsx
const video = heroVideo({
  shown,
  control: (c) => (control = c),
  compact: true,
});
const text = video.text({
  title: () => slide().title,
  rank: <HeroRank badge="TOP 10">{slide().rankLine}</HeroRank>,
  meta: () => slide().meta,
  description: () => slide().overview,
});

<HeroBanner
  {...text}
  image={slide().backdrop}
  video={video}
  actions={
    <HeroButton icon={play} onHover={(e) => control?.hover(!!e)} onPress={play}>
      Play
    </HeroButton>
  }
/>;
```

Without `compact`, `text()` gives the same props back, so an app can switch it on and off with one option.

## Focus and remote keys

- The actions are a horizontal [List](/components/list): **Left / Right** move between them, **Enter** presses one. With an `aside`, **Right** from the last action goes on to its controls (the mute button).
- With `slides` and `thumbnails`, the actions' row and the thumbnails are a vertical list (on a TV the thumbnails sit under the row at its right end): **Down** goes to the thumbnails (landing on the current slide's), **Up** back to the button that had the focus. **Left / Right** move between thumbnails and **Enter** turns to that slide. A thumbnail shows one ring at a time: the focused one the picture's ring (no gap, no scale), the current slide's a ring in the accent while it does not hold the focus. The dots are not focusable.
- The timer waits while the focus is anywhere in the banner, and while a finger or the mouse is down on it. It needs the adapter's `activeNode` and `parentNode` (its `focusScope` extension, on with `@tv-ui/app`).
- Put the banner and the rails below it in a vertical `List`: **Down** goes from the bottom of the banner to the first rail, **Up** back.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a button shows its hover look and a thumbnail dims a step (a thin ring with `focus.hover: hoverOutline`), and a click focuses and presses it: on a thumbnail, it turns to that slide. Hover never moves the focus. With `slides`, a swipe sideways over the banner (a finger moving more than 64 pixels, mostly sideways) or a drag with the mouse turns the slide: to the left, the next; to the right, the one before. A move mostly up or down is left to the page, which scrolls with the finger and glides on after it (with the adapter's `dragScroll`, on both adapters), as the wheel over the banner scrolls it; a tap on the backdrop turns nothing and leaves the focus where it was. The `header`'s controls lie above the swipe surface: a click or a tap on a menu item over the picture focuses and presses it, and its focus does not pause the slides.

## Accessibility

Each action announces its own label; a round `HeroButton` has no text, so give it a `label`. A thumbnail announces its place and whether it is the current slide ("Slide 2 of 5, selected"). The banner's text is drawn, not announced: give the main action a label that names the title when it helps, such as `label="Play The Glass Orchard"`.

## Theme tokens

`colors.background` (the scrim behind the text, at 58% fading out to the right; the bottom fade, from alpha 0 to the background; the header's scrim, at 55% fading out downward: each one gradient quad), `surface` (backdrop placeholder), `foreground`, `mutedForeground`, `primary` and `primaryForeground` (a primary `HeroButton`), `secondary` (a secondary one, at 72%; a chip's fill, at 60%), `ring` (the default accent), `focus` and `focusForeground` (a focused button, the badge's text); `typography.lg` (the title, ×1.6), `md`, `sm`; `spacing.xl` (insets: the banner's side inset is `sideInset(theme, width)`, `xl` at 1920 wide, `lg` on a tablet, `spacing.narrow`, 16 CSS px, on a phone), `md`, `sm`, `xs` (the dots); `radius.md`, `sm`, `full` (a chip's pill); `focus.ringWidth` (the thumbnails' focus and accent rings); `borderWidth` (a highlighted chip's frame, at half; a thumbnail's hover ring under `hoverOutline`).
