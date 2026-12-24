---
title: Pull to Refresh
description: An unstyled pull to refresh around a page, with the pull, the threshold, the hold and the spring back.
group: Base
order: 55
---

`PullToRefresh` goes around a page: a finger (or the mouse) that pulls the page down from its top brings in an indicator above it that follows the pull, held back as a rubber band, and a release past the threshold calls `onRefresh`, the page held at the indicator's height until its promise settles. It holds the behavior and draws a ring of dots in the look you give it, or an indicator of your own. The styled [Pull to Refresh](/components/pull-to-refresh) adds the theme's look and a label.

## Import

```tsx
import { PullToRefresh } from "@tv-ui/base/pull-to-refresh";
```

## Usage

<tv-preview name="base/pull-to-refresh/usage"></tv-preview>

```tsx
<PullToRefresh
  width={900}
  height={640}
  onRefresh={refresh}
  dot={{ color: "#fafafaff" }}
>
  <List orientation="vertical" gap={8} autofocus>
    <For each={items()} keyed={(item) => item.id}>
      {(item) => <Row item={item()} />}
    </For>
  </List>
</PullToRefresh>;
```

The pull comes from the adapter's `pullToRefresh` extension (`@tv-ui/adapter-solidtv/pull-to-refresh`); without it nothing pulls.

### An indicator of your own

`indicator` draws what shows above the page, in a box `indicatorHeight` tall that slides in with it. It gets the pull's state, each part reactive: `phase()`, `shown()` (how far down the page is), `progress()` (0 to 1 toward the threshold), `label()` (what the phase says) and the box's `width()` and `height()`.

<tv-preview name="base/pull-to-refresh/customIndicator"></tv-preview>

```tsx
const indicator = (state: PullToRefreshState) => (
  <Box
    width={state.width()}
    height={state.height()}
    direction="column"
    justify="center"
    align="center"
    gap={12}
  >
    <Box width={300} height={8} color={track}>
      <Box
        width={state.phase() === "refreshing" ? 300 : 300 * state.progress()}
        height={8}
        color={accent}
      />
    </Box>
    <Text fontSize={24} lineHeight={32} color={subtle}>
      {state.label()}
    </Text>
  </Box>
);

<PullToRefresh onRefresh={refresh} indicatorHeight={120} indicator={indicator}>
  <Rows />
</PullToRefresh>;
```

`PullToRefreshDots` is the default ring on its own, to put beside text of your own.

## Props

Every [Box](/base/host#box) prop except `children`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `Element` | | The page the pull moves down: a vertical `List`, or any content. |
| `onRefresh` | `() => unknown` | | Called when a pull is let go past the threshold, or on `refresh()`. Return a promise: the page is held until it settles. |
| `refreshing` | `boolean` | | `true` shows the indicator held (a refresh the app began); `false` lets it go once `onRefresh`'s promise has settled. |
| `threshold` | `number` | `indicatorHeight` | How far the page must be pulled, in pixels, for a release to refresh. |
| `maxPull` | `number` | 2.5 times `threshold` (`PULL_MAX`) | The most the page goes down. |
| `indicatorHeight` | `number` | `96` | The indicator's height: where the page is held while it refreshes. |
| `disabled` | `boolean` | `false` | No pull begins; `refresh()` and `refreshing` still show it. |
| `indicator` | `(state: PullToRefreshState) => Element` | | Draws the indicator in place of the default dots. |
| `labels` | `{ pull?, release?, refreshing? }` | `PULL_TO_REFRESH_LABELS` | What each phase says (`state.label()`) and what is announced, read where it is used. |
| `dot` | `BoxStyle` | | Look of the default ring's dots (their color). |
| `dotRingSize` | `number` | `indicatorHeight / 2` | The default ring's size. |
| `onPhaseChange` | `(phase: PullPhase) => void` | | Called with each new phase. |
| `control` | `(control: PullToRefreshControl) => void` | | Gives `{ refresh() }`. Read once. |
| `width`, `height` | `number` | the stage's | The box around the page; it clips what the pull moves. |

The phases (`PullPhase`): `idle` (at rest), `pull` (short of the threshold), `armed` (past it: let go to refresh), `refreshing` (held while the app refreshes), `settle` (springing back).

## States

| State | Look |
| --- | --- |
| idle | The indicator at alpha 0; the page in its place. |
| `pull`, `armed` | The page `shown()` pixels down: the pull 1 for 1 at first, then less and less, never past `maxPull` (overscroll's rubber band); the default ring lights a dot per eighth of the way to the threshold. |
| `refreshing` | The page held at `indicatorHeight`; the default ring turns as a [Spinner](/base/spinner). |
| `settle` | A critically damped spring back to its place (overscroll's), every frame closer, with no swing past it. |
| reduced motion | Springs land at once. |

## Focus and remote keys

It takes no focus and no key. A remote has no pull: call `control`'s `refresh()` from a key of your own.

## Mouse and pointer

With [usePointer](/base/pointer) running and the extension on, a press anywhere in its box that moves down while every vertical list under it inside the box is at its start is a pull: it presses nothing, and no list scrolls or overscrolls with it. A drag up, sideways, or from a list scrolled down scrolls as before. The pull keeps its moves until it is let go, even outside the box.

## Touch

A finger pulls once it moves past the drag's slop, mostly down; the page follows it once a frame, as a dragged list does. A finger that goes back above where it began ends the pull and scrolls the page on from there. A second finger, or the browser taking the touch away, ends the pull without a refresh.

## Accessibility

`labels.refreshing` ("Refreshing…") is announced when a refresh begins. Tell what came in, or move the focus to it, when it is done.

## Adapters

It needs `HostAdapter.pullTarget`, from the adapter's `pullToRefresh` extension (`@tv-ui/adapter-solidtv/pull-to-refresh`, `@tv-ui/adapter-viestack/pull-to-refresh`; `pullToRefresh({ input: "touch" })` for a finger only). Without it, the page draws as it is and only `refresh()` and `refreshing` show the indicator. Its springs run on the adapter's frames (`motion`), else the browser's animation frames.

## Theme tokens

None. The styled [Pull to Refresh](/components/pull-to-refresh) reads the theme.
