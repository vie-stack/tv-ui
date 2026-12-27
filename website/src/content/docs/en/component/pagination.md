---
title: Pagination
description: Styled page buttons, a compact pager and carousel dots.
group: Component
order: 53
---

`Pagination` is the [base Pagination](/base/pagination) in the theme's look: round buttons in the type scale with the current page filled in `primary`. `variant="compact"` shows Previous, `"3 / 12"` and Next; `variant="dots"` shows a dot per page, for a carousel or a hero's slides. Page Up and Page Down (a remote's Channel keys) turn the page from any button.

## Import

```tsx
import { Pagination } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/pagination/usage"></tv-preview>

```tsx
<Pagination autofocus total={20} onPageChange={(page) => load(page)} />;
```

### With results

Controlled, the page drives the content above it. The buttons keep their number and places as the page changes, so the row does not jump, and focus stays on the page chosen.

<tv-preview name="component/pagination/results"></tv-preview>

```tsx
const [page, setPage] = createSignal(1);

<List orientation="vertical" gap={40}>
  <Row items={results.slice((page() - 1) * 4, page() * 4)} />
  <Pagination total={25} page={page()} onPageChange={setPage} />
</List>;
```

### Variants

<tv-preview name="component/pagination/variants"></tv-preview>

```tsx
<List orientation="vertical" gap={40}>
  <Pagination total={50} defaultPage={10} siblings={2} />
  <Pagination variant="compact" total={12} defaultPage={3} firstLast />
  <Pagination variant="dots" total={5} defaultPage={2} />
</List>;
```

`siblings` shows more pages around the current one, `boundaries` more at each end, and `firstLast` adds First and Last.

### Sizes

<tv-preview name="component/pagination/sizes"></tv-preview>

```tsx
<List orientation="vertical" gap={32}>
  <Pagination size="sm" total={8} />
  <Pagination size="md" total={8} />
  <Pagination size="lg" total={8} />
</List>;
```

### Carousel dots

<tv-preview name="component/pagination/hero"></tv-preview>

```tsx
const [slide, setSlide] = createSignal(1);

<List orientation="vertical" gap={32}>
  <Hero title={titles[slide() - 1]} />
  <Pagination
    variant="dots"
    total={titles.length}
    page={slide()}
    onPageChange={setSlide}
  />
</List>;
```

Every page has a dot, so keep `total` small.

### Disabled

<tv-preview name="component/pagination/disabled"></tv-preview>

```tsx
<Pagination total={8} defaultPage={3} disabled />;
```

## Props

Every [base Pagination](/base/pagination#props) prop except `buttonStyle`, `buttonTransition`, `pages`, `fontFamily`, `fontSize`, `textColor` and `currentTextColor` is accepted (`total`, `page`, `defaultPage`, `onPageChange`, `siblings`, `boundaries`, `previousNext`, `firstLast`, `disabled`, `renderPage`, `renderControl`, `renderEllipsis`, `renderStatus`, `words`, …), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"pages" \| "compact" \| "dots"` | `"pages"` | Numbered buttons, a status between the controls, or a dot per page. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | The type scale and the buttons' size. |
| `focusStyle` | `"fill" \| "ring"` | the theme's `focus.buttons` (`"fill"`) | How focus shows: `"fill"` turns the button to `colors.focus` with its text in `colors.focusForeground`; `"ring"` draws the `focus.ringWidth` ring in `colors.ring` outside it, against its edge (`focus.ringOffset` away when the theme sets one). |

## States

| State | Look |
| --- | --- |
| page | `colors.foreground` number, no fill. |
| current page | `colors.primary` fill, `primaryForeground` number; in `dots`, a wide `primary` dot. |
| `$focus` | `colors.focus` fill, text in `colors.focusForeground`; with `focusStyle="ring"` (and always on dots), a `colors.surface` fill (`primary` on the current page) and the `focus.ringWidth` ring in `colors.ring` outside the button. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| `$disabled` | 40% opacity: Previous on the first page, Next on the last, every button with `disabled`. |

The controls are drawn `<`, `>`, `|<` and `>|`, which every font has; `renderControl` draws your own.

## Focus and remote keys

| Key | Does |
| --- | --- |
| **Left** / **Right** | Moves between the buttons. |
| **OK** | Goes to the page. |
| **Page Up** / **Channel Up** | The previous page. |
| **Page Down** / **Channel Down** | The next page. |
| **Home** / **End** | The first or last page. |

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused control's look is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running: **hover** marks a button, a **click** focuses it and goes to its page, the **wheel** moves between buttons.

## Touch

A **tap** works as a click.

## Accessibility

Page buttons announce `"Page 3 of 10"` and `"Page 3 of 10, current"`; the controls `"Previous page"`, `"Next page"`, `"First page"`, `"Last page"`. `words` translates them.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) and theme tokens, and sizes the page buttons with `measureText`. Under `@tv-ui/adapter-solidtv`, rounded buttons draw through @solidtv/solid's default shaders (`registerDefaultShaders`).

## Theme tokens

`colors.foreground`, `mutedForeground`, `primary`, `primaryForeground`, `surface`, `ring`; `typography.fontFamily`, `sm`, `md`, `lg` (by `size`); `spacing.xs`, `sm`; `radius.full`; `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`.
