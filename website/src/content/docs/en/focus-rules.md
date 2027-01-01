---
title: Focus rules
description: How the focus moves in every tv-ui app - an arrow goes to what is drawn on that side, a dialog keeps the focus, nothing is ever lost or cut off - and a test that walks your app's pages by these rules.
group: Guide
order: 1.45
---

A person with a remote sees one ring on the screen and four arrows in the hand. The focus should then do what the picture promises. An app started with [`startSolidTV` or `startVieStack`](/docs/new-app) follows the nine rules below with nothing to set up, and [a test](#the-test) checks your own pages by them.

## The rules

1. **One thing has the focus.** From the first key on, exactly one thing has it: you see it, it is enabled, nothing covers it, and it shows its focus look. A control that shows nothing of the focus is no stop for the arrows.
2. **The layer on top keeps it.** While a dialog, a sheet, a drawer or a menu is open, the focus is inside it, whatever happens behind it: a page loads, a list is made again, a dialog under it closes. When it closes, its opener has the focus again, or, when that is gone, the nearest thing to where it was.
3. **An arrow goes to what is drawn on that side.** First to what stands in line (the same row for Left and Right, under or over it for Up and Down). When nothing does, to the nearest thing further that way, also in another column or another scroll area. It stays only when nothing at all lies that way.
4. **The opposite arrow comes back.** Right and then Left ends where it started.
5. **Everything is within reach.** The arrows alone lead from any control to any other.
6. **What has the focus shows whole**, with its ring, clear of a fixed header, a fade or the edge of a scroll area, at its sides too: a row wider than its list is not cut there. At a page's first and last thing the page stands at its very top and end. Text with nothing to focus is read past in steps, never jumped over.
7. **A held key stops at the end.** It never runs on from a rail into the menu beside it, or from a page into the bar above it. A new press does.
8. **What had the focus goes, and the nearest thing gets it.** The same when it is disabled, hidden or moved. Never the top of the page, never nothing.
9. **A key acts on what has the ring.** OK on something out of view brings it back into view first; an arrow or OK pressed while nothing has the focus only shows where it is.

Touch, the mouse and the wheel are not part of this: they scroll and press as before, and the next arrow goes on from what shows.

## What does it

| Part | Which rules | Where it is on |
| --- | --- | --- |
| The adapter's `arrows` extension (`@tv-ui/adapter-<name>/arrows`) | 3 to 7, 9 | a default of both starts |
| `AppFrame`'s `keepFocus` (`nav.Frame` has it too) | 1, 8 | on by default |
| `Dialog`, `AlertDialog`, `Sheet`, `Menu`, `Select` and every `Layer` with `trap` | 2 | always |
| The `scrollMargin` extension: room for a fixed bar (`NavLayout`) | 6 | a default of both starts |

`off: ["arrows"]` gives the plain arrows back: each `List` moves along its own children, and a key it does not take goes to the list around it. An app that lists its extensions itself adds `arrows` after `focusScope`:

```tsx
import { arrows } from "@tv-ui/adapter-viestack/arrows";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";

render(() => <App />, renderer, { extensions: [focusScope, arrows] });
```

## Lists and places

- **Lists still scroll and remember.** `List`, `VirtualList`, rails and grids work as they did. The arrows choose by place which of their items to land on.
- **A list whose `selected` the app sets** (tabs, a menu bar) is entered at that item: Up from a page lands on the tab the page is on. With `enter="place"` it is entered by place too, as a grid's rows are.
- **A rail is entered by place**: Down from the third card goes to the card under it, not to the one the rail last had.
- **A row cut by an edge** counts as standing at that edge, and is scrolled into view as it takes the focus.
- **A control for the pointer alone** takes `skipFocus`: a label that opens its field, a logo that leads home. One with no look for the focus (no `$focus` style, `forwardStates` or `onFocusChange`) is passed by as well, unless what has the focus shows none either. So a button the arrows never reach may only lack its `$focus` style.
- **Your own keys come first.** A `Focusable`'s or a `FocusScope`'s `onKeyDown` that returns `true` keeps the key; a `FocusScope` with `trap` keeps every arrow in it.

When the page changes around the focus (rows come above it, a label grows in another language), what has the focus stays whole in view. Nothing moves while the pointer is in use.

## The test

`@tv-ui/app/focus-test` opens your pages on a stage that draws nothing and presses the keys a person would. It finds the dialogs and menus by opening them. It is for your tests alone: never import it in the app.

```tsx
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { focusFaults, page, testFocus } from "@tv-ui/app/focus-test";
import { App } from "../src/App";

beforeAll(() =>
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "Date",
      "performance",
    ],
  }),
);
afterAll(() => vi.useRealTimers());

const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

test("every page keeps the focus rules", async () => {
  const report = await testFocus(
    {
      home: page(() => <App at="/home" />, { wait }),
      settings: page(() => <App at="/settings" />, { wait }),
    },
    {
      settings: [
        { width: 1920, height: 1080 },
        { width: 960, height: 540 },
      ],
    },
  );
  expect(focusFaults(report)).toBe("");
}, 60_000);
```

Each page is walked in two ways:

- **The whole graph**: from every control, all four arrows and the way back. It checks rules 1 and 3 to 7.
- **A random walk** from a seed: arrows, held arrows, OK and Back, mixed with your `events`. It checks rules 1, 2, 6, 8 and 9 after every step.

A fault names the page, the setting, the rule, the last keys and the seed, so the same run can be had again:

```text
settings, 1920x1080, seed 7: rule 3: ArrowRight stays, with “Save” on that side (at “Name”, after …)
```

### Options

`page(ui, options)` opens a page with the starts' default extensions. `ui` gets the setting, so it can read a language or a theme from it.

| `page` option | Type | What it does |
| --- | --- | --- |
| `add` | `HostAdapterExtension[]` | The extensions your start adds. |
| `off` | names of defaults | The defaults your start leaves out. |
| `open` | `(stage, setting) => unknown` | Runs once the page is mounted: opens a dialog, waits for data. |
| `wait` | `(ms) => Promise` | Lets time pass: your test runner's fake clock, so that a walk takes seconds and not minutes. |

| `testFocus` option | Default | What it does |
| --- | --- | --- |
| `settings` | 1920x1080 | The sizes each page is opened in, with whatever else your pages read (`lang`, `theme`). |
| `events` | none | What may happen during a walk, by name: rows that come or go, another language, the page made again. |
| `steps` | 60 | How long the random walk is; 0 walks none. |
| `seed` | 1 | The first walk's seed; each next one has one more. |
| `graph` | `true` | Goes through the whole graph. |
| `most` | 120 | The most controls of a page the graph starts from (a grid without end). |
| `exceptions` | none | Faults to leave alone, each with a `reason` (and a `rule`, a `page`, an `at`). One that nothing needs any more is a fault itself, unless it says `sometimes` (only some random walks come to it). |
| `fade` | 0 | Pixels a fade takes at a scroll area's cut edges: a ring stays clear of them. |

### Events

An event changes what the page shows, as data or a setting would. Set signals of your own from outside the page:

```tsx
const [rows, setRows] = createSignal(items);

await testFocus(
  { list: page(() => <Rows items={rows()} />, { wait }) },
  { events: { "fewer rows": () => setRows((all) => all.slice(0, 3)) } },
);
```

After an event the focus must be where it was, or on the nearest thing left. An event that opens the page anew, whose first control may ask for the focus, returns `OPENED`.

### In a large app

- **One app in one test file.** An app that reads the window's size as it starts needs one window per file: a file for a TV, another for a phone.
- **A short run each time, a long one before a release.** Keep `steps` small in the usual tests, and read a larger number from the environment for a second command. In this repository, `pnpm test` walks every preview and the OTT app in short, and `pnpm walks` walks them for longer, in both themes.
- **Another adapter.** `testFocus` reads a page through the host contract and a small `FocusStage`; the stage of `page` runs on `@tv-ui/adapter-viestack`. The arrows are the same code on both adapters.

## When a page breaks a rule

- **"stays, with … on that side"**: an `onKeyDown` of your own keeps the arrow. Return `false` for what it does not use.
- **"left the focus … pixels away"**: the page made its rows again. Key them by an id, and take the theme from [`liveTheme`](/docs/languages#the-theme-livetheme) once.
- **"it does not show whole"**: a box clips with no room for the ring. Leave `ringReach(theme)` around the content, or put a control that is larger than the screen in a list that scrolls. For a row wider than its list, make the clipping box as much wider.
- **"shows nothing of it"**: your code gave the focus to a `Focusable` without a `$focus` style.

## In an app you already have

- **Rails and grids are entered by place**, no longer at the card they last had. Back still gives the focus to that card.
- **Arrows cross** between parts of a screen that no list joined before. Your own `onKeyDown` that did it can go.
- **A dialog with a `bodyHeight`** gives its controls the focus one by one. Before, the body was one stop that scrolled.
- **The ring lies against its control.** For the gap it had, set `focus.ringOffset: 3` in your theme.
- **`scrollMargin` works** on every list that sets it, with no extension to add.

## Size

The arrows are about 5 kB gzip on either adapter, in an app that uses them. The test is in no app.
