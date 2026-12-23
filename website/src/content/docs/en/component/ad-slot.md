---
title: Ad Slot
description: A web display ad at any place in a screen's layout, laid over the canvas and kept on its place as the page scrolls.
group: Component
order: 76
---

`AdSlot` puts a web display ad where you choose in a screen: between two rails, at the end of a grid, beside a title. The slot is a box of its size like any other, so the rows around it flow as they do around a card, and the remote passes it by. The ad itself is a real element of the web page, as an ad network needs, laid over the canvas at the slot's place and kept there in every frame: while the page scrolls, glides and eases, cut where a clipping box cuts the slot, hidden while it is off the stage or under a dialog or a menu, and taken out of the page when the slot unmounts. It is built on the base [Ad Slot](/base/ad-slot) and adds the theme's look.

It works with ad networks that load one script and fill an `<ins>` element, such as Google AdSense, through `insProvider`, and with any other source through a provider of your own. Nothing of a network is built in: the script's address, the publisher's client id and each slot's id come from your app.

## Import

```tsx
import { AdSlot, insProvider, testAdProvider } from "@tv-ui/component/ad-slot";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";
```

It is an opt-in subpath: an app that does not import it carries none of it. The place over the canvas comes from the adapter's `pagePlace` extension (see [Adapters](#adapters)).

## Usage

Move down the page with the arrows: the test ad between Comedy and Action stays on its slot while the page eases, and is cut where the page's box ends.

<tv-preview name="component/ad-slot/usage"></tv-preview>

```tsx
const ads = insProvider({
  script: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`,
  className: "adsbygoogle",
  queue: "adsbygoogle",
  attributes: { "data-ad-client": CLIENT },
  testAttributes: { "data-adtest": "on" },
});

<List orientation="vertical" gap={32}>
  <ContentRail title="Drama" items={drama} />
  <ContentRail title="Comedy" items={comedy} />
  <AdSlot
    provider={ads}
    width={1792}
    height={180}
    attributes={{ "data-ad-slot": SLOT }}
  />
  <ContentRail title="Action" items={action} />
</List>;
```

`CLIENT` and `SLOT` are your publisher's client id and the ad unit's id: read them from your build's environment (`import.meta.env.VITE_AD_CLIENT`), never write them in the code. Make the provider once for the app and give it to every slot: its script loads once for the page, when the first slot shows on the stage, and every slot after it fills from the same script.

The app starts it with the extension. With `@tv-ui/app`, add it to the start:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";

const { render } = await startSolidTV({
  add: [pagePlace],
});
```

Under `@tv-ui/adapter-viestack`, import it from `@tv-ui/adapter-viestack/page-place` and add it to `startVieStack`'s `add` the same way.

### Where ads load

By default a slot loads web ads only in a browser: on a TV (told by its user agent) and in an app's own shell (a Tauri desktop or phone app, a Capacitor or Cordova app, an Android webview) it draws nothing and takes no room, so the rows close up around it. Web ad scripts are usually against the network's or the store's rules in an app's webview, and a TV's browser seldom has the room or the input for them. `adsAllowed()` says which is the case; `enabled` overrides it:

```tsx
<AdSlot provider={ads} width={1792} height={180} enabled={showAds()} />;
```

An ad in a desktop or phone app needs that platform's own ad SDK, not this slot.

### Sizes

The slot's size is in stage pixels, set before the ad loads, so nothing around it moves when the ad comes. `sizes` picks one by the stage's width: the last one whose `minWidth` the stage reaches. A phone held upright has a stage about 960 wide, drawn at half a CSS pixel per stage pixel, so a 640×100 slot is a 320×50 banner on its screen.

<tv-preview name="component/ad-slot/sizes"></tv-preview>

```tsx
<AdSlot
  provider={ads}
  sizes={[
    { width: 640, height: 100 },
    { minWidth: 1280, width: 1456, height: 180 },
  ]}
  attributes={{ "data-ad-slot": SLOT }}
/>;
```

`aspect` gives a height that follows the width (`width / aspect`). A network that sizes its ad to its element (a responsive unit) fills the slot's box: give it `"data-ad-format": "auto"` in `attributes`.

### A house ad when none comes

`fallback` shows while no ad does: before it loads, when the network has none for the slot, when a blocker stops its script, and where the adapter cannot place it. Give it the slot's size, so the screen looks the same either way. `onStatusChange` tells the app where the ad is.

<tv-preview name="component/ad-slot/fallback"></tv-preview>

```tsx
<AdSlot
  provider={ads}
  width={880}
  height={110}
  onStatusChange={(status) => track("ad", status)}
  fallback={<PremiumBanner width={880} height={110} />}
/>;
```

### Consent

While `consent` is `false`, no script loads and no ad is asked for: the slot shows its fallback. Turn it `true` once the user agrees (your consent banner, or a consent platform's callback), and the ad loads:

```tsx
const [consent, setConsent] = createSignal(readConsent());

<AdSlot provider={ads} width={1792} height={180} consent={consent()} />;
```

### Test ads

`test` asks the network for test ads (`testAttributes` of `insProvider`), which count no impression or click. Turn it on in development builds. `testAdProvider()` loads no script at all: it draws a striped test ad of the slot's size in the page, so a development build, the docs and a screenshot show the slot in its place with no network; `testAdProvider({ fills: false })` shows the fallback, as a network with no ad would.

```tsx
const ads = import.meta.env.DEV ? testAdProvider() : insProvider(network);
```

### Under a dialog

The ad is a page element above the canvas, so the canvas cannot draw over it: while a dialog, a sheet or a menu is open over the slot, the ad hides, and it comes back when the layer closes. A layer elsewhere on the stage leaves it showing.

<tv-preview name="component/ad-slot/underADialog"></tv-preview>

What the app itself draws over the page is not a layer, so tell the slot about it. `stageInset` is a band of the stage the ad stays out of (a menu bar fixed at the top, which the page scrolls under): the part of the slot under it is cut off. `covered` hides the ad while something the app draws covers the slot (a menu rail opened over the page):

```tsx
<AdSlot
  provider={ads}
  width={1792}
  height={180}
  stageInset={{ top: topNavHeight(theme) }}
  covered={railOpen()}
/>;
```

## Props

| Prop             | Type                               | Default             | Description                                                                                                 |
| ---------------- | ---------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------- |
| `provider`       | `AdProvider`                       |                     | Makes the ad's element and fills it: `insProvider(...)`, `testAdProvider()` or your own. Read once.        |
| `width`          | `number`                           | the stage's width   | The slot's width, in stage pixels.                                                                          |
| `height`         | `number`                           | `width / aspect`, else 250 | The slot's height, in stage pixels.                                                                |
| `aspect`         | `number`                           |                     | Width over height, for a height that follows the width.                                                     |
| `sizes`          | `AdSize[]`                         |                     | Sizes by stage width (`minWidth`, `width`, `height`, `aspect`): the last one the stage reaches wins.      |
| `attributes`     | `Record<string, string>`           |                     | Attributes of this slot's ad element, over the provider's: the slot id, a format. Read once.               |
| `test`           | `boolean`                          | `false`             | Asks the network for test ads. Read once.                                                                   |
| `consent`        | `boolean`                          | `true`              | While `false`, no script loads and no ad is asked for.                                                     |
| `enabled`        | `boolean`                          | `adsAllowed()`      | Whether the slot loads web ads at all; with `false` it draws nothing and takes no room. Read once.        |
| `fallback`       | `Element`                          | the `caption`       | Drawn while no ad shows: a house ad or a placeholder.                                                      |
| `caption`        | `string`                           | `"Advertisement"`   | The default fallback's text.                                                                                |
| `focusable`      | `boolean`                          | `false`             | Makes the slot a stop of the remote, with the outer focus ring. Read once.                                  |
| `label`          | `string`                           | `"Advertisement"`   | Spoken when the slot takes focus.                                                                           |
| `onPress`        | `() => void`                       |                     | OK on a focused slot.                                                                                       |
| `stageInset`     | `{ top?, right?, bottom?, left? }` |                     | Bands of the stage the ad stays out of, in stage pixels (a fixed bar).                                    |
| `covered`        | `boolean`                          | `false`             | Hides the ad while something the app draws covers the slot.                                                |
| `pageZIndex`     | `number`                           | 10                  | The ad element's CSS `z-index` over the canvas. Read once.                                                 |
| `onStatusChange` | `(status: AdStatus) => void`       |                     | Called when the ad's status changes (see [States](#states)).                                                |

It also takes the box props a slot is placed with (`x`, `y`, `grow`, ...).

### insProvider

| Option            | Type                     | Default                        | Description                                                                         |
| ----------------- | ------------------------ | ------------------------------ | ----------------------------------------------------------------------------------- |
| `script`          | `string`                 |                                | The network's script address, with the client id where the network asks for it.    |
| `scriptAttributes`| `Record<string, string>` | `{ crossorigin: "anonymous" }` | Attributes of the script's element.                                                 |
| `className`       | `string`                 |                                | The class the network finds its slots by.                                           |
| `queue`           | `string`                 |                                | The page's global queue each new slot pushes `{}` to.                               |
| `attributes`      | `Record<string, string>` |                                | Attributes of every slot's element: the client id.                                  |
| `testAttributes`  | `Record<string, string>` |                                | Attributes a slot with `test` gets as well.                                         |
| `statusAttribute` | `string`                 | `"data-ad-status"`             | The attribute the network writes when it is done; `filledValue` (`"filled"`) means an ad came. |
| `timeout`         | `number`                 | 8000                           | Milliseconds before a slot with no answer counts as not filled.                     |

A provider of your own is an object with `script` (optional), `create(request)` (the element, given the slot's `attributes`, `test` and size in CSS pixels) and `fill(element, done)` (fill it, then `done(true)` or `done(false)`).

## States

| Status        | What shows                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `off`         | Nothing: ads do not load here (a TV, an app's shell, `enabled={false}`). The slot takes no room. |
| `waiting`     | The fallback: the slot waits for `consent`, or to show on the stage for the first time.          |
| `loading`     | The fallback, under the ad's element, which the network is filling.                              |
| `filled`      | The ad, over the slot.                                                                            |
| `unfilled`    | The fallback: the network had no ad.                                                             |
| `blocked`     | The fallback: the network's script did not load (a blocker, no network).                         |
| `unsupported` | The fallback: the adapter has no `pagePlace`.                                                    |

An ad is asked for when its slot first shows on the stage: a slot far down a page loads when the page gets there.

## Focus and remote keys

The remote passes a slot by: the arrows go from the row above it to the row below. An ad in a web page takes no key, so there is nothing for OK to do on it. With `focusable`, the slot is a stop of its list with the outer focus ring and `onPress` on OK (an app's own "Why this ad?" or "Go premium").

## Mouse and pointer

The ad is the page's own element, so a click on it is the ad's (it opens the advertiser's page, as on any web page) and never reaches the app. The wheel over an ad goes to the ad's frame, not to the page under it: keep slots narrower than the page, or between rows, so there is room to scroll beside them.

## Touch

A tap on the ad is the ad's. A swipe that starts on an ad's frame is the frame's, not the page's: on a phone keep slots short (a 320×50 banner) so the page has room to be swiped around them.

## Accessibility

The ad is announced by the screen reader as the network's element is, from the page. A `focusable` slot says its `label` ("Advertisement") when it takes focus.

## Adapters

`pagePlace` follows where the slot shows on the page in every frame, cut by every clipping box around it and by the stage, and reports nothing while it is hidden, off the stage or under an overlay above it. It is the same extension on every adapter: `@tv-ui/adapter-solidtv/page-place` and `@tv-ui/adapter-viestack/page-place`. Without it the slot shows its fallback and puts nothing in the page.

## Theme tokens

| Token                   | Used for                             |
| ----------------------- | ------------------------------------ |
| `colors.surface`        | The slot's fill under the ad         |
| `colors.mutedForeground`| The default fallback's caption       |
| `radius.md`             | The slot's corners                   |
| `typography.sm`         | The caption's size                   |
| `focus.ringWidth`, `colors.ring` | The outer ring of a `focusable` slot |
