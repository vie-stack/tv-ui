---
title: Pull to Refresh
description: Pull a page down from its top with a finger or the mouse to load what is new.
group: Component
order: 75
---

`PullToRefresh` goes around a page: a finger (or the mouse) that pulls the page down from its top brings in a ring of dots that fills as the pull goes, says "Release to refresh" past the threshold, and turns while your `onRefresh` runs, the page held below it until it is done. It is built on the base [Pull to Refresh](/base/pull-to-refresh). On a TV it is inert: a remote has no pull, so give a key of your own to `refresh()`.

## Import

```tsx
import { PullToRefresh } from "@tv-ui/component/pull-to-refresh";
import { pullToRefresh } from "@tv-ui/adapter-solidtv/pull-to-refresh";
```

It is an opt-in subpath: an app that does not import it carries none of it. The pull itself comes from the adapter's `pullToRefresh` extension (see [Adapters](#adapters)).

## Usage

Pull the list down from its top and let go past the line: a new episode comes in at the top.

<tv-preview name="component/pull-to-refresh/usage"></tv-preview>

```tsx
const [items, setItems] = createSignal(episodes);

const refresh = async () => {
  const fresh = await fetchEpisodes();
  setItems(fresh);
};

<PullToRefresh width={900} height={700} onRefresh={refresh}>
  <List orientation="vertical" gap={8} autofocus>
    <For each={items()} keyed={(item) => item.id}>
      {(item) => <Button width={880}>{item().title}</Button>}
    </For>
  </List>
</PullToRefresh>;
```

`onRefresh` returns a promise: the page stays held at the indicator's height, its dots turning, until it settles, then springs back. Key the rows by id, so new items keep the rows that were there and the focus where it was.

The app starts it with the extension, after drag scrolling. With `@tv-ui/app`, add it to the start:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { pullToRefresh } from "@tv-ui/adapter-solidtv/pull-to-refresh";

const { render } = await startSolidTV({
  add: [pullToRefresh()],
});
```

Under `@tv-ui/adapter-viestack`, import it from `@tv-ui/adapter-viestack/pull-to-refresh` and add it to `startVieStack`'s `add` the same way.

### From a key

A remote has no pull. `control` gives the app `refresh()`, which does what a pull let go past the threshold does: OK on Refresh shows the indicator, runs `onRefresh` and holds the list until it is done.

<tv-preview name="component/pull-to-refresh/fromAKey"></tv-preview>

```tsx
let control: PullToRefreshControl | undefined;

<List orientation="vertical" gap={24} autofocus>
  <Button onPress={() => control?.refresh()}>Refresh</Button>
  <PullToRefresh
    width={900}
    height={580}
    onRefresh={refresh}
    control={(c) => (control = c)}
  >
    <Feed />
  </PullToRefresh>
</List>;
```

### Refreshing that the app began

`refreshing` shows the indicator held while the app loads on its own (the first load of a screen), and lets it spring back when it turns `false`:

```tsx
const [loading, setLoading] = createSignal(true);

<PullToRefresh refreshing={loading()} onRefresh={refresh}>
  <Feed />
</PullToRefresh>;
```

### Labels in your app's languages

What it says is read where it draws, so give it from your app's `t()` and a language switch changes it in place, mid-pull too:

<tv-preview name="component/pull-to-refresh/labels"></tv-preview>

```tsx
const { t } = createI18n(languages);

<PullToRefresh
  onRefresh={refresh}
  labels={{
    pull: t("refresh.pull"), // "Kéo để làm mới"
    release: t("refresh.release"), // "Thả để làm mới"
    refreshing: t("refresh.busy"), // "Đang làm mới…"
  }}
>
  <Feed />
</PullToRefresh>;
```

Without `labels` it says "Pull to refresh", "Release to refresh" and "Refreshing…" (`PULL_TO_REFRESH_LABELS`).

### With overscroll

With the [overscroll](/docs/overscroll) extension on as well, the pull takes the page's top: a drag down from it pulls to refresh, and the page never goes past its start. Its end still bounces, and so does every other list. Without overscroll, the pull works the same.

## Props

Every [base Pull to Refresh](/base/pull-to-refresh#props) prop except `dot` and `dotRingSize`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onRefresh` | `() => unknown` | | Called when a pull is let go past the threshold, or on `refresh()`. Return a promise: the page is held until it settles. |
| `refreshing` | `boolean` | | `true` shows the indicator held (a refresh the app began); `false` lets it go once `onRefresh`'s promise has settled. |
| `threshold` | `number` | `indicatorHeight` | How far the page must be pulled, in pixels, for a release to refresh. |
| `maxPull` | `number` | 2.5 times `threshold` | The most the page goes down. |
| `indicatorHeight` | `number` | 2.25 times the ring (twice `typography.sm`'s font size) | The indicator's height: where the page is held while it refreshes. |
| `disabled` | `boolean` | `false` | No pull begins; `refresh()` and `refreshing` still show it. |
| `indicator` | `(state) => Element` | | Draws an indicator of your own in a box `indicatorHeight` tall above the page (see the [base page](/base/pull-to-refresh#an-indicator-of-your-own)). |
| `labels` | `{ pull?, release?, refreshing? }` | English | What it says in each phase, read where it draws. |
| `color` | `Color` | `colors.foreground` | The dots' color. |
| `showLabel` | `boolean` | `true` | Shows what it says beside the dots. |
| `onPhaseChange` | `(phase) => void` | | Called with each new phase: `idle`, `pull`, `armed`, `refreshing`, `settle`. |
| `control` | `(control) => void` | | Gives `{ refresh() }`. Read once. |
| `width`, `height` | `number` | the stage's | The box around the page; it clips what the pull moves. |

## States

| State | Look |
| --- | --- |
| idle | Nothing shows; the page is where it is. |
| `pull` | The page follows the finger 1 for 1 at first, then less and less (never past `maxPull`); the ring above it lights a dot for each eighth of the way to the threshold, "Pull to refresh" beside it. |
| `armed` | Every dot lit, "Release to refresh". |
| `refreshing` | The page held at `indicatorHeight`; the dots chase each other, as a [Spinner](/components/spinner)'s, "Refreshing…". |
| `settle` | The page springs back to its place, every frame closer, with no swing past it. |
| reduced motion | The page lands at its hold or its place at once; the pull still follows the finger. |

## Focus and remote keys

It takes no focus and no key: the page's own lists keep the remote, and a pull never moves the focus. A remote has no pull; call `refresh()` from a key or a button of your own.

## Mouse and pointer

With [usePointer](/base/pointer) running and the extension on, a press anywhere in the box (on a card, a button, between them) that moves down while every vertical list under it is at its start is a pull: it presses nothing and no list scrolls. A drag up, a drag sideways (a rail drags), or one from a list scrolled down scrolls as before. With `pullToRefresh({ input: "touch" })` only a finger or a pen pulls; the mouse drags as before. The mouse shows `grabbing` while it pulls.

## Touch

A finger's pull starts past the drag's slop (10 CSS pixels), mostly down. The page moves once a frame, to where the finger was a moment ago, as a dragged list does, so it moves evenly on a phone. A finger that goes back above where it began ends the pull and scrolls the page on from there. A second finger ends the pull without refreshing, as does the browser taking the touch away. No press look stays on the card the finger began on.

## Accessibility

- "Refreshing…" (`labels.refreshing`) is announced when a refresh begins, from a pull or `refresh()`.
- Announce what came in, or move the focus to it, when `onRefresh` is done.
- Give a key or a button that calls `refresh()`: a remote, a keyboard and a switch have no pull.

## Adapters

It needs the adapter's `pullToRefresh` extension (`@tv-ui/adapter-solidtv/pull-to-refresh`, `@tv-ui/adapter-viestack/pull-to-refresh`; `HostAdapter.pullTarget`); without it nothing pulls and `refresh()` still works. Add it after `scroll` and `dragScroll`. It works the same on both adapters, with or without `overscroll`, which it takes the top of the page from whatever order they come in.

## Theme tokens

`colors.foreground` (the dots), `mutedForeground` (the label); `typography.fontFamily`, `sm` (the label, and the ring's size: twice its font size); `spacing.sm` (between the ring and the label); `motion.reduced`.
