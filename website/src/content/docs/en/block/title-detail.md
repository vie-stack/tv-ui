---
title: TitleDetail
description: "A title's page: backdrop, poster, facts, synopsis, actions and more sections."
group: Block
order: 47
---

`TitleDetail` is the page a viewer reaches from a card: a dimmed backdrop, a poster, the title, facts, tags, synopsis and credits, the main actions, and further sections below them such as an [EpisodeList](/blocks/episodes) or a rail of related titles. The header and each section are rows of a vertical `List`, so Up and Down move between them and the page scrolls to keep the focused row in view. On a phone held upright (a narrow stage, `isNarrow`) the header is laid out for the phone: the backdrop across the top of the page, fading into the background, the poster small beside the title, the facts and the tags, then the synopsis, the credits and the actions across the page.

## Import

```tsx
import { TitleDetail } from "@tv-ui/block/title-detail";
```

## Usage

<tv-preview name="block/title-detail/usage"></tv-preview>

```tsx
<TitleDetail
  title="Northern Line"
  meta={["2023", "TV-14", "2 seasons"]}
  tags={["Drama", "Mystery"]}
  description="Strangers on the last train north…"
  credits="Starring A. Example, B. Sample"
  poster={posterUrl}
  backdrop={backdropUrl}
  actions={
    <>
      <Button onPress={play}>Play S1 E1</Button>
      <Button variant="secondary">My list</Button>
    </>
  }
>
  <EpisodeList seasons={seasons} onSelect={playEpisode} />
  <ContentRail title="More like this" items={related} />
</TitleDetail>;
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required | Up to two lines. In the theme's title weight (`typography.weight.title`, 600 in the kit's themes, once the app loads that face). |
| `logo` | `Element` | | The title's art, drawn in the title's place: a [`HeroLogo`](/blocks/hero) given the box `detailLogoSize(theme, width, poster)` says and `keepBox`. See [A title logo](#a-title-logo). |
| `backdrop` | `string` | | Backdrop URL, drawn dimmed behind the page. On a narrow page: a 16:9 picture across the page's top, its lower 60% fading into `colors.background`, scrolling with the page. |
| `poster` | `string` | | Poster URL (2:3), beside the text: 320 wide, or a quarter of the width on a narrower stage; on a narrow page 28% of its width, beside the title. Without it the text takes the full width. |
| `meta` | `readonly (string \| Element)[]` | | Facts, joined by " · ". A fact may be an element (a rating with a star icon): the line is then a row, the facts apart by "·". On a narrow page a line of text facts wraps beside the poster, at most two lines. |
| `tags` | `readonly string[]` | | Genres or moods, joined by commas. |
| `description` | `string` | | Up to four lines (eight on a narrow page), cut with an ellipsis. |
| `descriptionLines` | `number` | `4`, `8` on a narrow page | The lines the description shows at most; `0` shows it whole. A change lays the header out again in place (a "More" button in `actions` that expands a long biography): the focus, the page's scroll and the sections stay. |
| `credits` | `string` | | Up to two lines. |
| `actions` | `Element` | | The main buttons, in a horizontal `List`. On a narrow page the row is as wide as the page: a button with `grow` fills it. |
| `autofocus` | `boolean` | `true` | The actions take focus on mount. |
| `children` | `Element` | | Sections below the header; each is one stop for Up and Down. |
| `width` | `number` | the stage's width | `useViewport()`: 1920 on a TV, the window's on a desktop app that grows its stage. |
| `height` | `number` | the stage's height | `useViewport()`: 1080 on a TV. |
| `scrollMargin` | `number \| { start?: number; end?: number }` | | The room the page keeps above (`start`) and below (`end`) the focused section as the remote scrolls it. Needs the adapter's `scrollMargin` extension. See Scroll margins on the [List](/base/list) page. |
| `top` | `number` | the side inset | Where the page's first row starts, from the screen's top, where no backdrop runs across the top (every page but a narrow one with a `backdrop`): room for a Back button over the page's top left corner (`backButtonRoom` of `@tv-ui/app/back-button`, see "A Back button on a screen with no menu bar" on the [Back](/docs/back) page). The page scrolls up past it. `TitleDetailSkeleton` takes the same `top`. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | A scroll bar over the screen's right edge, for the pointer and the finger: `scrollBar()` from [`@tv-ui/component/scroll-bar`](/components/scroll-bar). Without it, the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar) (`bar`); without that, none. |

## A title logo

`logo` draws the title's art in the title's place, on a wide page and a narrow one alike. Give it a `HeroLogo` (`@tv-ui/block/hero/parts`) in the box `detailLogoSize(theme, width, poster)` gives: as wide as the text column, at most 640, and as tall as the title's two lines. With `keepBox` the title stands in that box, on its bottom edge, while the picture is on its way, when it fails and when the title has none, so the header keeps its places whatever comes. `TitleDetailSkeleton` takes `logo` to lay out the same box.

```tsx
import { TitleDetail, detailLogoSize } from "@tv-ui/block/title-detail";
import { HeroLogo } from "@tv-ui/block/hero/parts";

<TitleDetail
  title={show.name}
  poster={show.poster}
  logo={
    <HeroLogo
      src={show.logo}
      title={show.name}
      keepBox
      {...detailLogoSize(theme, stage.width, true)}
    />
  }
/>;
```

## A description that expands

`detailDescriptionWidth(theme, width, poster)` and `detailDescriptionLines(theme, width)`, from the same subpath, give the width the description runs and the lines it shows by default on a page `width` wide. Measure the text against them (core's `wrapText` with the adapter's `measureText`) to offer a "More" action only when it is cut:

```tsx
const { measureText } = useHost();
const font = {
  fontFamily: theme.typography.fontFamily,
  fontSize: theme.typography.md.fontSize,
};
const cut = () =>
  wrapText(bio, detailDescriptionWidth(theme, width, true), (s) =>
    measureText(s, font),
  ).length > detailDescriptionLines(theme, width);
const [open, setOpen] = createSignal(false);

<TitleDetail
  title={name}
  poster={photo}
  description={bio}
  descriptionLines={open() ? 0 : undefined}
  actions={
    cut() ? (
      <Button onPress={() => setOpen(!open())}>
        {open() ? "Less" : "More"}
      </Button>
    ) : undefined
  }
/>;
```

## The gap between rows

`detailRowGap(theme, width)` gives the gap the page leaves between its rows: `spacing.xl`, or `spacing.lg` on a narrow page. A row that belongs to the one above it (an episode list under its season chips) can sit closer by moving up by that gap less the one it wants.

## Focus and remote keys

- The page starts on the first action.
- **Left / Right** move between the actions, or within a section.
- **Down / Up** move from the actions to each section and back; the page scrolls with the focus.
- A "More" button that expands the description is one of the actions: OK on it sets `descriptionLines` to `0`, and the focus stays on it.
- **Back** is the app's: see [the OTT app](/blocks/ott-demo) for a screen stack.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering an action shows its hover look and a click focuses and presses it.

With a scroll bar (its own `scrollBar`, or the app's default bar from [`ScrollBarProvider`](/components/scroll-bar)), the page scrolls as one when it is taller than the screen: the wheel and the trackpad by pixels, the bar's thumb, a drag (with `drag` and the adapter's `dragScroll`) and a swipe (with the adapter's `touch`). The focus stays where it is, and the backdrop stays put while the header and the sections move. Scrolled to its end, the page keeps the screen's inset (`spacing.xl`, 64) below its last section, by every input alike. A page that fits does not move. Without a scroll bar (a TV), the vertical wheel moves between the actions and the rows below them, as Up and Down would.

## Accessibility

The actions and the sections' items announce themselves. The title is not announced on its own: name it in the main action's label when that helps (`label="Play Northern Line"`).

## Theme tokens

`colors.background` (page and the 78% scrim over the backdrop), `foreground`, `mutedForeground`, `muted` (poster placeholder); `typography.lg` (×1.6 for the title), `md`, `sm`; `spacing.sm`, `lg`, `xl`; `radius.md`.
