---
title: Ad Slot
description: An unstyled slot for a web display ad, laid over the canvas at its place in the layout and kept there as the page moves.
group: Base
order: 56
---

`AdSlot` reserves a box in the layout for a web display ad and lays the ad, a real element of the web page, over the canvas at that box's place. It follows the box in every frame (a scroll, its glide and ease, a transition, a resize), clips the ad to the part of the box its clipping boxes leave, hides it while the box is off the stage or under a dialog or a menu, and takes it out of the page when the slot unmounts. It holds the behavior and draws the look you give its box; the styled [Ad Slot](/components/ad-slot) adds the theme's look and a caption.

## Import

```tsx
import { AdSlot, insProvider, testAdProvider } from "@tv-ui/base/ad-slot";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";
```

It is an opt-in subpath: an app that does not import it carries none of it. It needs the adapter's `pagePlace` extension (see [Adapters](#adapters)).

## Usage

Move down the list with the arrows: the test ad stays on its slot while the list eases, cut at the list's box.

<tv-preview name="base/ad-slot/usage"></tv-preview>

```tsx
const ads = insProvider({
  script: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`,
  className: "adsbygoogle",
  queue: "adsbygoogle",
  attributes: { "data-ad-client": CLIENT },
});

<List orientation="vertical" gap={24}>
  <Row title="Inbox" />
  <AdSlot
    provider={ads}
    width={880}
    height={110}
    color={palette.fill}
    attributes={{ "data-ad-slot": SLOT }}
    fallback={<Text>Advertisement</Text>}
  />
  <Row title="Downloads" />
</List>;
```

The box takes the props any box does (`color`, `radius`, `x`, `y`); its children are the `fallback`, shown while no ad is over it. The publisher's client id and the slot's id come from your app's environment, never from the code. See the styled [Ad Slot](/components/ad-slot) for sizes, consent, test ads and where ads load.

## How the ad is placed

The slot asks the adapter, through `useHost().pagePlace(node, callback)`, where its box shows on the page. The callback gets the box's whole rectangle and the part that shows, in CSS pixels, at once and again in each frame it changes, and `null` while nothing of it shows. The slot puts one element in `document.body`: a fixed frame as large as the part that shows, with `overflow: hidden`, and in it the ad's element as large as the whole box, so a slot half scrolled out of a list shows half its ad. Nothing is written to the page while the box stays where it was. The ad's element is made, and its network asked to fill it, the first time the box shows on the stage; the provider's script is loaded once for the page (`loadAdScript`), however many slots there are.

The frame has `data-tv-ui-ignore`, so an app whose start ignores external targets (`ignoreTarget: externalTarget()`) does not take a press on it as a press on the canvas.

## Props

| Prop             | Type                         | Default             | Description                                                                                            |
| ---------------- | ---------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------ |
| `provider`       | `AdProvider`                 |                     | Makes the ad's element and fills it. Read once.                                                        |
| `width`          | `number`                     | the stage's width   | The slot's width, in stage pixels.                                                                     |
| `height`         | `number`                     | `width / aspect`, else 250 | The slot's height, in stage pixels.                                                           |
| `aspect`         | `number`                     |                     | Width over height, for a height that follows the width.                                                |
| `sizes`          | `AdSize[]`                   |                     | Sizes by stage width: the last one whose `minWidth` the stage reaches wins.                           |
| `attributes`     | `Record<string, string>`     |                     | Attributes of the ad element, over the provider's. Read once.                                         |
| `test`           | `boolean`                    | `false`             | Asks the network for test ads. Read once.                                                              |
| `consent`        | `boolean`                    | `true`              | While `false`, no script loads and no ad is asked for.                                                |
| `enabled`        | `boolean`                    | `adsAllowed()`      | Whether the slot loads web ads at all: never on a TV or in an app's shell by default. Read once.     |
| `fallback`       | `Element`                    |                     | Drawn in the box while no ad shows.                                                                    |
| `focusable`      | `boolean`                    | `false`             | Makes the slot a `Focusable` the remote stops on. Read once.                                           |
| `label`          | `string`                     | `"Advertisement"`   | Spoken when the slot takes focus.                                                                      |
| `onPress`        | `() => void`                 |                     | OK on a focused slot.                                                                                  |
| `stageInset`     | `{ top?, right?, bottom?, left? }` |                     | Bands of the stage the ad stays out of (a fixed bar), in stage pixels.                                 |
| `covered`        | `boolean`                    | `false`             | Hides the ad while something the app draws covers the slot (a rail opened over the page).             |
| `pageZIndex`     | `number`                     | 10                  | The ad frame's CSS `z-index`. Read once.                                                               |
| `onStatusChange` | `(status: AdStatus) => void` |                     | Called when the ad's status changes: `off`, `waiting`, `loading`, `filled`, `unfilled`, `blocked`, `unsupported`. |

`adSlotSize(props, stageWidth)` gives the size a slot takes; `adsAllowed()`, `isTVBrowser()` and `isAppShell()` say where ads load by default.

## Focus and remote keys

The slot is a plain box: the arrows pass it by. With `focusable` it is a `Focusable` with `label` and `onPress`, styled by the `style` you give it.

## Mouse and pointer

A click on the ad is the ad's: the page's element takes it, and the canvas never hears it. The wheel and a finger's swipe over an ad's frame go to the frame.

## Accessibility

A `focusable` slot says its `label` when it takes focus. The ad is read by the screen reader from the page, as the network made it.

## Adapters

`pagePlace` is an optional member of `HostAdapter`, added by the adapter's `pagePlace` extension: `@tv-ui/adapter-solidtv/page-place` and `@tv-ui/adapter-viestack/page-place`. Without it the slot shows its fallback and puts nothing in the page (status `unsupported`).
