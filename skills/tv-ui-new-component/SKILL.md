---
name: tv-ui-new-component
description: Add a new component to tv-ui across its layers (core logic, unstyled base, styled component), with its exports, opt-in subpath when it has one, size app, tests, conformance specs and docs pages. Use when asked to add, create or port a component (a control, display or overlay) to @tv-ui/base and @tv-ui/component.
---

# Add a component

A component in tv-ui is not one file. It is a slice through the layers, and it is not done until
its docs pages are in. The commit `Number Input and OTP Input` on `main` touches every file listed
here; read it (`git log --grep='^Number Input and OTP Input' -p`) before starting.

Read `AGENTS.md` first, then the skills this one points to:
`tv-ui-focus-navigation`, `tv-ui-opt-in-features`, `tv-ui-testing`, `tv-ui-component-docs`.

## 1. Pick the closest existing component

Find the component whose behavior is closest (a two-state chip: `tag`; a value picker: `slider`,
`rating`; a list that opens over the screen: `select`; an overlay: `popover`, `dialog`). Copy its
shape, not its code: the same files, the same prop names, the same comment style.

## 2. Core logic (only when there is pure logic)

Logic that needs neither Solid nor a host goes in `packages/core/src/<topic>.ts`: arithmetic,
parsing, state transitions, labels. Examples: `packages/core/src/number.ts` (Number Input),
`packages/core/src/otp.ts`, `packages/core/src/range.ts` (Slider and Rating).

- Plain exported functions and types; no imports from `solid-js` or any package.
- Test it in `packages/core/src/<topic>.test.ts`.
- Export it from `packages/core/src/index.ts`, unless it belongs only to an opt-in feature: then it
  goes in a subpath folder (`packages/core/src/icons/index.ts`) and a `package.json` export. See
  `tv-ui-opt-in-features`.
- Announcer text goes through the helpers in `packages/core/src/a11y.ts` (`stateLabel`) or a
  `<topic>Label` function next to the logic (`badgeLabel`, `avatarGroupLabel`).

## 3. Base component: behavior, no look

Create `packages/base/src/<name>/`:

```
packages/base/src/<name>/<Name>.tsx       the component
packages/base/src/<name>/<Name>.test.tsx  its tests (adapter-test)
packages/base/src/<name>/index.ts         export * from "./<Name>";
```

Then add `export * from "./<name>";` to `packages/base/src/index.ts`, after the components it builds on.

Rules (see `packages/base/src/tag/Tag.tsx`):

- Draw only with host components from `../host`: `Box`, `Text`, `Focusable`, `HostList`,
  `Overlay`, `FocusScope`, `HostImage`. Never import an adapter or `@solidtv/*`.
- Props extend the host props they pass on: `extends ToggleStateProps, OmitProps<FocusableProps,
"children" | "onPress">`. Use `OmitProps`, never `Omit`.
- No colors, sizes or radii of your own. The look comes from props (`style`, a `look` object, or
  style functions such as `StyleFor<S>` in `packages/base/src/navigation/index.ts`).
- Controlled and uncontrolled state: `value` / `defaultValue` / `onValueChange`, or
  `pressed` / `defaultPressed` / `onPressedChange` through `toggleState` from core.
- Remove handled props with `omit(...)` and spread the rest. Read props that are read once with
  `untrack`, and write "Read once." in their JSDoc.
- Keys go through `onKeyDown`, which returns `true` only for the keys it consumes (see
  `tv-ui-focus-navigation`).
- Write a JSDoc comment on the component and on every prop.

## 4. Styled component: the theme's look

Create `packages/component/src/<name>/` with the same three files, and add
`export * from "./<name>";` to `packages/component/src/index.ts` in the same place as in base.

Rules (see `packages/component/src/tag/Tag.tsx`):

- Import the base component under an alias: `import { Tag as BaseTag, type TagProps as BaseTagProps } from "@tv-ui/base";`.
- `export interface <Name>Props extends OmitProps<Base<Name>Props, ...>` and add only look props:
  `size`, `variant` or `tone`, `outline`, `pill`.
- `const theme = useTheme();` from `../theme`. Every color, size, radius, gap and duration comes
  from a token. Tones go through `toneColors(theme, tone)`. A round shape (a pill, a knob, a
  track, a dot) takes `roundRadius(theme, size / 2)` (base: `useRound()`), so a theme with square
  corners draws it square. A fade or a scrim is one box with `colorEnd` (a gradient the renderer draws
  on its quad), from `withAlpha(colors.background, 0)` rather than `"#00000000"`, never a stack of
  bands.
- Read a color token where it is drawn (a prop, a style sheet, a getter), never into a `const` at
  setup, and never in an expression that makes nodes (pass `() => c.foreground` to a helper that
  makes a `Text`): under `liveTheme` (`@tv-ui/component/theme/live`) a theme switch then recolors the
  component in place. Add it to the gallery in `packages/block/src/live-theme.test.tsx`.
- Text works the same way: a label, a title or a placeholder is read from its prop where it is drawn,
  never copied at setup, so an app's `t()` (`@tv-ui/app/i18n`) switches its language in place (owner
  rule 14). A built-in text the component shows takes a prop for the app's language.
- A list of items the app gives keys its rows by the item's `value` or `id` (or by place with
  `keyed={false}`), never by the object: an app builds new item objects when its language changes,
  and they must keep their rows and the focus. Add it to `packages/block/src/live-language.test.tsx`.
- One style sheet: base values (`border: noRing(theme)`), then `$focus: { scale: theme.focus.scale,
  border: focusRing(theme) }` (the focus ring is outer by default: outside the control, from
  `@tv-ui/core`), or for a button-like control (a button, a tab, a key, a chip, a nav or menu item,
  a list row) the focus fill: `$focus: { color: focusFill(theme).fill }` with its text in
  `focusFill(theme).ink`, chosen by `focusFills(theme, props.focusStyle)` and a `focusStyle?: "fill" |
  "ring"` prop. Then `$disabled: { alpha: 0.4 }`, and
  `$pressed` when the control has a pressed state. Set a base value for every key that a state sets.
  A focus look drawn from a focus signal instead (a frame's border, a text color, `focused` handed to
  a render prop) reads `const shown = useFocusVisible()` and draws only while `shown()`: the adapter's
  `focusVisible` hides it under the pointer like the ring. Focus and keys never depend on it.
  Focused items never scale (owner rule 3 in `AGENTS.md`): `focus.scale` is 1 in the kit's
  themes, so the ring and a fill or brightness change must show focus clearly; never write a scale
  literal for focus, and never raise `focus.scale` in a preview or an app. Which focus look
  (owner rule 12): a button-like control (a button, a menu or nav item, a key, a chip, a tab)
  changes its background to the theme's focus fill and draws no ring; a picture (a card, a poster,
  artwork, an avatar) takes the outer ring around it with no gap (`imageRing(theme)`, never an offset of 0 by hand); any
  other focusable takes the outer ring drawn outside it with a small offset, both following its radius, never an inner border (an inner ring is only a theme's opt-in). Until
  the change that implements this lands, draw focus the way the kit's closest component does, so
  that change moves yours too.
- `transition` for `scale` and `color` with `theme.motion.duration` and `theme.motion.easing`.
- A label in a box (a button, a tag, a tab, a chip) is centered top to bottom by the box alone: the
  row's `align: "center"` and the `Text`'s `lineHeight` from `theme.typography`, as `Button` does.
  Both adapters put a line's capitals in the middle of its line, so never nudge a label with a `y`,
  an uneven padding or a box taller than the line.
- A glyph on a button or a trigger (close, expand, submenu) is an `Icon` from `@tv-ui/core/icons`
  (`x`, `plus`/`minus`, `chevronRight`/`chevronDown`), never a text character, which sits on the
  baseline off center. Not in a component the plain apps hold (the Input): they carry no icon code.
  A glyph drawn from boxes stays only as the fallback without the adapter's images (`useHasImages()`:
  the Select's `Chevron`, the Number Input's `StepIcon`).
- A one-line value that belongs in the middle of its field (a number between steppers) uses the
  Input's `textAlign="center"`, never an `x` of its own: the caret, the selection and clicks follow it.
- A text that can outgrow its box (a title, a synopsis) gets a `width` and `maxLines`; never cut it
  yourself (`slice`, a character count). With the adapter's `truncate` extension (on in `@tv-ui/app`)
  the last line keeps every character that fits before `…`; `truncate="word"` on the `Text` keeps the
  renderer's cut after a whole word.
- Give such a text the width of the room it has (the field, the row), never its own measured width:
  a phone's browser may draw a font a touch wider than `measureText` says, and a text cut at its own
  measure then loses its last letters ("Leng…"). A press area may still follow the measure.
- A title or a heading takes its weight from the theme (`fontWeight={theme.typography.weight?.title}`,
  `textOf(theme, size, color, "heading")` in a block), never a weight literal; a text measured to wrap
  or fit is measured with the same `fontWeight`. A weight whose face the app did not load draws regular.
- Pass `label` down (the text, unless the user set one) so the control is announced.

## 5. Opt-in parts and adapter needs

- The component works fully on every adapter (`@tv-ui/adapter-solidtv` and
  `@tv-ui/adapter-viestack`; owner rule 1). If it needs something an adapter lacks, add it to that
  adapter in the same PR; never ship it with a new conformance skip or a new gap on an adapter's
  docs page.
- If the component needs an adapter capability that not every app uses (overlays, images, focus
  scopes), use the optional host component and a `useHas…()` check (`useHasImages`,
  `useHasFocusable`), and draw a fallback when the capability is missing.
- An optional feature of the component (search in a Select, menus on an Input) is its own
  module and subpath export. See `tv-ui-opt-in-features`.
- When the component derives items or rows from data (a grid cut into rows, options from
  values), keep their identity: reuse unchanged entries instead of rebuilding the array on each
  change, and test that appending data keeps the focus (owner rule 10).

## 6. Size check

- Add `scripts/size/<name>.tsx`: an app that renders the plain styled `Input` plus the new
  component, with the adapter extensions it needs (`createRendererWith([image])`). Copy
  `scripts/size/tag.tsx`. Overlay apps compare against `plain-button` with a first-line comment
  `// vs: plain-button`.
- If the new component is one a plain app must not ship, add its paths to `FEATURE` or `UNUSED`
  in `scripts/size-check.mjs`.
- `pnpm build && pnpm size` must pass, and the plain apps must not grow. Any growth of a plain app
  or of the component's own entry is explained byte by byte in the PR body (owner rule 4).

## 7. Tests

See `tv-ui-testing`. At least:

- core: the logic's edge cases.
- base: focus, keys, states, labels with `mount` from `@tv-ui/adapter-test`.
- component: that tokens reach the nodes (`darkTheme.colors.*`, the ring), and that focus does not
  scale with `darkTheme` (`scale` stays 1).
- When the host contract changes (a new host prop or host component), add specs to
  `test/conformance.tsx` so every adapter is tested against them, and make them pass on every
  adapter (no new `skip`).

## 8. Docs and previews

Follow `tv-ui-component-docs`: four pages
(`website/src/content/docs/{en,vi}/{base,component}/<name>.md`) and two preview files
(`website/src/previews/{base,component}/<name>.tsx`), English and Vietnamese, in the same PR
(owner rule 5). A component without its docs pages is not finished. No page or element on it may
scroll sideways (owner rule 6).

## 9. Check

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm size
```

All five must pass.

## 10. Update the agent guidance

If the component brought something new (a new host capability, a new subpath or adapter
extension, a new size-check pattern, a new prop naming or docs section, a new test helper),
update `AGENTS.md` and every affected `skills/<name>/SKILL.md` in the same PR (owner rule 7). If
it introduced a workflow that will be repeated, add a skill for it. Then open the PR as `AGENTS.md`
describes: no mention of the AI assistant in commits or the PR, no `Co-Authored-By` line for it
(owner rule 9).
