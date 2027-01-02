---
title: Back
description: How Back works on every platform a tv-ui app runs on - the remote's Back on LG webOS and Samsung Tizen, Escape and Backspace, the browser's Back, the mouse's back button, the desktop's shortcuts, a phone's Back gesture - as one path from @tv-ui/app/router - the open layer closes first, then the screen goes back, and on the first screen a TV's app asks, then exits.
group: Guide
order: 1.55
---

Every platform has its own ways to go back: a remote's Back key, a keyboard's Escape, the browser's Back button, a mouse's back button, a phone's Back gesture. In an app on `@tv-ui/app/router` (`createNavigation` and `nav.Frame`, see [New app](/docs/new-app)) each of them is one Back, and every Back takes the same path:

1. The focused control, which keeps a key it uses: a field that is editing keeps Backspace and closes its keyboard on Back.
2. The open layer: a dialog, a sheet, a menu, a popover, a full-screen viewer or player drawn as a `Layer`. It closes and gives the focus back to what opened it.
3. The screen: `nav.back()` goes to the previous history entry, or to the route's `info.parent` on the entry the app was opened at (a deep link). The focus comes back to the card that opened the screen, on the first frame.
4. On the first screen: a TV's app asks before it exits ([below](#asking-before-it-exits)), then calls `exit`; anywhere else the key is left unhandled.

Nothing to wire: `nav.Frame` does it. Nothing runs per frame, and a TV pays one key test per key.

## Platforms

| Platform | Ways to go back | On the first screen |
| --- | --- | --- |
| LG webOS | The remote's Back (`GoBack`, key code 461; an old engine sends the code alone). | Asks, then `webOS.platformBack()` (`PalmSystem.platformBack()` without webOSTV.js): back to where the app was opened from. |
| Samsung Tizen | The remote's Return (`XF86Back`, key code 10009). It needs no `tizen.tvinputdevice.registerKey`. Exit is the TV's own and closes the app. | Asks, then `tizen.application.getCurrentApplication().exit()`. |
| Android TV, Fire TV, other boxes | Back as the app's shell or browser sends it to the page: Escape (the `tvs` phone shell), `GoBack` or `BrowserBack`. | Left unhandled: the shell closes the app. |
| A browser on a desktop | Escape; Backspace (not while text is typed); the browser's Back button; Alt+Left, and Cmd+[ or Cmd+Left on a Mac (not while text is typed); the mouse's back button. | Nothing: the app stays on its first screen. |
| A browser on a phone or a tablet | Android's Back button or gesture, iOS's swipe from the edge: the browser's Back (`popstate`). | The browser leaves the app's page, as on any site. |
| A desktop app (`tvs build mac`, `windows`, `linux`) | Escape, Backspace, Alt+Left, Cmd+[ and Cmd+Left, the mouse's back button: there is no browser bar, and the app hears them itself. | Nothing. |
| A phone app (`tvs build android`, `ios`) | Android's Back button or gesture, sent to the page as Escape by the app's shell; on iOS a swipe from the left edge, sent the same way. | Android: left unhandled, so the shell closes the app. iOS: nothing (an iOS app does not close itself). |

The browser's own Back (its button, a phone's gesture, its shortcuts) moves the history before the app hears it. The frame then sends Back down the same path: when a layer or a screen takes it, the router steps forward again, so the screen and its URL stay and only the layer closes; when it reaches `nav.back()`, the router shows the entry the browser went to. The mouse's back button and the desktop's shortcuts are taken before the browser acts on them, and a browser that goes back anyway is held for 500 ms, so one press is one step.

A browser takes a step in its history a moment after it is asked to. A Back pressed again in that moment (on a slow TV, or by a bouncing remote) is taken and does nothing: presses faster than the history go back one screen, never two, and never leave the app. With a dialog open, the first press closes it and the next one goes back. Once the step has arrived, Back works as before, so on the first screen it asks or exits. A step that never arrives is given up after 2 seconds. An app calls `nav.back()`, never `history.back()`, which has none of this.

### LG webOS: `disableBackHistoryAPI`

Set `"disableBackHistoryAPI": true` in the app's `appinfo.json` (the `tvs` CLI's webOS package does, unless `webos.disableBackHistoryAPI` is `false`). Without it webOS goes back in the page's history on Back by itself, beside the app's own Back: one press would go back twice, and on the first screen webOS would not hand the key to the app.

### Samsung Tizen

The Return key reaches the page without `registerKey` (only the media and color keys need it). Keep `hwkey-event="enable"` in `config.xml` (the `tvs` CLI's Tizen package sets it).

## Asking before it exits

Back on the first screen of a TV's app opens a question before the app leaves: an [Alert Dialog](/components/alert-dialog) as it looks by default, a dark rounded panel with its title and description centered (a long description wraps, each line centered), and two buttons side by side under them, as wide as the panel together: **Cancel** on the left in gray, **Exit** on the right in the theme's text color (white with dark text on the dark theme). There is no drag pill, on a TV, a desktop or a touch screen. The focus is on Cancel, so a Back pressed once too often does not close the app; focus shows as the ring around the button, never a scale:

- OK on Cancel, or Back again, closes the question, and the focus goes back to where it was (the card on the first screen).
- Right moves to Exit; OK on it leaves the app (`exit`).

<tv-preview name="app/back/exitConfirm"></tv-preview>

It shows where the app can exit: on LG webOS and Samsung Tizen with the default `exit` (`canExit()` from `@tv-ui/app/back`), and anywhere with an `exit` of the app's own. In a browser, Back on the first screen goes on to the browser, unasked. It is drawn above the app with the adapter's `overlay` extension, which `startSolidTV` and `startVieStack` turn on; under an adapter without one the app exits at once, as with `confirmExit: false`.

Its texts are English by default. Give them in the app's language, as an object or as a function read each time it opens, so a language switch shows:

```tsx
import { createNavigation } from "@tv-ui/app/router";
import { t } from "./i18n";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  confirmExit: () => ({
    title: t("exit.title"),
    description: t("exit.description"),
    exit: t("exit.exit"),
    cancel: t("exit.cancel"),
  }),
});
```

| Text | Default |
| --- | --- |
| `title` | `Exit` |
| `description` | `Are you sure you want to exit?` |
| `exit` | `Exit` |
| `cancel` | `Cancel` |

The question is `ExitConfirm` from `@tv-ui/app/exit-confirm` (`open`, `onOpenChange`, `onExit`, `text`), for an app that builds its own frame.

## Options

```tsx
import { createNavigation } from "@tv-ui/app/router";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  // Exit at once, without the question.
  confirmExit: false,
  // Leave the mouse's back button and Alt+Left to the browser.
  backButtons: false,
});
```

| Option | What it does | Default |
| --- | --- | --- |
| `exit` | Leaves the app, from Back on the first screen (no entry the app added and no `info.parent`), once the question is answered. Return `true` when it did. `false` leaves the key unhandled everywhere. | `exitApp`: webOS's `platformBack`, Tizen's `exit`, elsewhere nothing (the key goes on) |
| `confirmExit` | The question before `exit`: its texts (an object, or a function read each time it opens). `false` exits at once. | on, in English, where the app can exit |
| `backButtons` | The mouse's back button (`mouse`) and the desktop's Back shortcuts (`shortcuts`), sent down the same path. `false`, or `{ mouse: false }` and `{ shortcuts: false }`, leaves them to the browser. | both on |

`exitApp`, `canExit`, `sendBack` (Back down the focus path as an Escape key, returning whether something took it) and `listenBackButtons` are exported from `@tv-ui/app/back` for an app without the router: `AppFrame`'s `onBack` returns `false` on its first screen, and the app calls `exitApp()` there.

## A Back button on a screen with no menu bar

A screen that opens on a full-bleed picture with no menu bar (a title's page) has no way back on a phone but the browser's own. `BackButton` from `@tv-ui/app/back-button` is one: a round button with the arrow icon in the stage's top left corner, at the screen's side inset (16 CSS pixels on a phone held upright), over the page. Render it after the page, in a box that does not scroll: it stays where it is while the page scrolls under it, and slides out of the way while the page scrolls down.

```tsx
import { BackButton } from "@tv-ui/app/back-button";
import { nav } from "./router";

export function Title() {
  return (
    <Box width={stage.width} height={stage.height}>
      <TitleDetail title={title()} />
      <BackButton nav={nav} label={t("back")} />
    </Box>
  );
}
```

- **Where it shows.** Only where the app starts with a mouse, a trackpad or a touch screen (`startsWithPointer()`): a desktop, a tablet and a phone. A TV draws nothing, its remote's pointer included, since the remote's Back already goes back. `show` decides it yourself.
- **The remote never stops on it.** It is in no list (and `skipFocus` under `@tv-ui/adapter-solidtv`), so the arrows go on as before on every device.
- **What it does.** `backOrHome(nav, home)`: back a screen while the app has added history entries, the card that opened the screen focused again; on the entry the app was opened at (a deep link, a reload), the first screen in its place (`home`, a path under the root, default the root), so it never leaves the app. `onPress` replaces it.
- **Its look.** At least 44 CSS pixels (`ratio`, the stage's CSS pixels per stage pixel, defaults to the stage's), black at 45% with a white arrow, so it reads over any picture in a dark or a light theme. The mouse darkens its fill and shows the hand cursor, a press fades it (the kit's press look), and a focus given by a click shows the theme's focus fill while the focus look shows. A live theme recolors it in place, and `label` is read where it draws, so a language switch changes it in place too.
- **Out of the way while the page scrolls down.** Once the page under it has scrolled past the button's own height and goes on down by 12 CSS pixels (`BACK_BUTTON_SCROLL`), it slides up out of the stage and fades over 180 ms (`BACK_BUTTON_SLIDE`, no scale; at once under reduced motion), and takes no press while hidden. It comes back as the page scrolls up by 12 CSS pixels or reaches its top. A move shorter than that either way changes nothing, so a finger's jitter never makes it flicker. The wheel, a trackpad, a finger and its glide, the scroll bar and the keys all count. The page is the outermost list rendered beside the button; the button follows it through the adapter's `onScroll`, `listState` and `parentNode` (on in `@tv-ui/app`'s starts) and stays where they are missing. `hideOnScroll={false}` keeps it in place. The rule is `hideOnScroll(state, offset, top, step)`, exported for a control of your own. The button reads where the page is going once a frame, so a key that sends the page on and back again (the reveal, then the margins) changes nothing, and a page that gets shorter and holds its end (a tab with fewer rows) is no scroll up either, nor the spring back of a page a finger's fling pulled past its end (overscroll's rubber band): it reads the offset within the page. Only a scroll of the user's shows it.

- **Clear of the page's content.** Where a page's own content starts in its top left corner (a title's page on a desktop: the poster), give the page `backButtonRoom(theme, width)`: the side inset, the button and `spacing.md`, or `undefined` where the button does not show (a TV keeps its layout). `TitleDetail` and `TitleDetailSkeleton` take it as `top`; a narrow page's backdrop still runs across the top, under the button.

```tsx
<TitleDetail title={title()} top={backButtonRoom(theme, stage.width)} />;
```

It is opt-in: an app that does not import it carries none of it (the `app-back-button` size app measures it: about 720 B gzip over `app-router`).

## In a component

A layer closes on Back by itself (`Layer`'s `onBack`, which a Dialog, a Sheet, a Menu, a Popover and a Select use): Back, Escape and Backspace with no modifier, left over inside it, close it. A screen that has a step of its own before it leaves (a search box that clears, a player whose controls hide first) takes the key in its `onKeyDown` and returns `true`; whatever it leaves goes on to the frame. Never call `history.back()` from a screen: `nav.back()` keeps the count of the entries the app added.

## Check it

On every platform: open a card, open a dialog on its screen, press Back once (the dialog closes, the screen stays), press it again (the screen goes back and the card that opened it is focused), and press it on the first screen (a TV's app asks: Back again keeps it open, Exit leaves). In a browser do the same with its Back button and with the mouse's back button. On a phone and a desktop, open a title's page and press its Back button; then open the page's URL directly and press it again (the first screen shows). The shared feature suite runs these specs on both adapters (`back:` and `back button:` in `test/features.tsx`).
