---
name: tv-ui-review
description: Review a tv-ui pull request or local change against the repo's rules - layering (core/base/component/adapter), focus and remote keys, theme tokens, opt-in bundle size, tests, docs pages in English and Vietnamese, and PR conventions. Use when asked to review a PR, a branch or uncommitted changes in this repo, or to check work before opening a PR.
---

# Review a change

## Order of the review

Present every review in this order:

1. **Purpose**: what the change is for and what it touches (packages, docs, scripts).
2. **Is the approach right**: is the change in the right layer, does it fit how the kit already
   does this, and is there a simpler shape? Say so even when there is nothing to fix.
3. **Findings**: concrete problems with file and line, most severe first. Mark each one as
   blocking or a nit.
4. **Checks run**: the commands you ran and their results, and what you could not check (for
   example, how the page looks on a real TV).

Start from the diff (`gh pr diff <n>` or `git diff origin/main...`), and read the whole changed
files, not only the hunks.

## Checklist

### Layers

- [ ] `packages/core` stays pure: no `solid-js`, no other package.
- [ ] Base components draw only through host components from `../host`, and import no adapter
      and no `@solidtv/*`. They have no colors, sizes or radii of their own.
- [ ] Styled components wrap the base one (`import { X as BaseX } from "@tv-ui/base"`) and add
      only the look.
- [ ] Adapter-only code is in `packages/adapter-solidtv` or `packages/adapter-viestack`; a host contract change is in
      `packages/base/src/host/types.ts` with conformance specs in `test/conformance.tsx`.
- [ ] No kit `package.json` (core, base, component, block) gains `@solidtv/*` in its dependencies
      or peers, and no doc or install command says the kit needs it (only the adapter does).

### Every adapter (owner rule 1)

- [ ] The feature or extension works fully on `@tv-ui/adapter-solidtv` and
      `@tv-ui/adapter-viestack`, with the same API, as the same subpath. A solidtv-only extension,
      or a fix to one adapter's focus rules without the other's
      (`packages/adapter-viestack/src/adapter.ts`), is blocking.
- [ ] Shared behavior is tested in `test/conformance.tsx` and, for an extension, in
      `test/features.tsx`, which both adapters run. An adapter skips only specs its renderer cannot
      draw yet (each a gap on its docs page); the PR adds no entry to a `skip` list and no new gap.
- [ ] A style sheet that changes after mount (a style function of state, `tabStyle(s)`) is drawn on
      every adapter: adapter-solidtv writes it with `restyle`, since @solidtv/solid takes a node's
      `style` once. Adapter JSX spreads props made once (`const native = toNodeProps(rest)`), never
      `{...toNodeProps(rest)}`, which runs again on every prop change and sets the style again.
- [ ] A new adapter passes the whole shared suite with no skip, and its docs page's comparison
      table with `@tv-ui/adapter-solidtv` has no gap or empty cell, before it is published.

### Focus and keys (see the `tv-ui-focus-navigation` skill)

- [ ] It works with the remote alone: every action reachable with arrows and OK. Hover and
      click are never the only way.
- [ ] `onKeyDown` calls the user's handler first, returns `true` only for keys it consumed, and
      leaves Enter and the arrows to the adapter.
- [ ] A change to focus, a list, a layer or a block passes the focus walks (`pnpm walks` for a large one), a new
      exception in `walk.ts` has a reason, and nothing handles arrows to cross between parts of a screen.
- [ ] Back and Escape both close (`isBackKey` / `isDismissKey`). Overlays trap focus when modal
      and restore it on close.
- [ ] Disabled items stay visible, get `$disabled`, and are skipped.
- [ ] Every focusable has a `label`; two-state controls use `stateLabel`.

- [ ] A change to how a list scrolls on a key keeps one target per focus change, or counts a second
      one in the same change as no step; it never feeds a layout correction to the held-key catch-up
      (spec "scrollMargin: a key eases the page…" passes on every adapter, see
      `tv-ui-focus-navigation`). A change to scroll motion reports per-frame numbers, not an FPS figure
      (`tv-ui-testing`, Checking scroll motion).

### Speed on a slow TV (see `tv-ui-performance`)

- [ ] Nothing is made, trimmed or added to a list in a key's handler or between the keys of a held arrow.
- [ ] A change to a card, a row, a grid or a windowed block gives held-arrow numbers before and after at the
      same slowdown: the first hold after a rest and a later one, and says what no TV measured.

### Theme

- [ ] Every color, size, radius, spacing and duration in `packages/component` comes from
      `useTheme()`. Question every new hex literal. The accepted ones are transparent
      `"#00000000"`, the built-in themes in `packages/component/src/theme/Theme.tsx`, and fallbacks
      for optional tokens (`c.success ?? "#22c55eff"` in
      `packages/component/src/notification/Toaster.tsx`, `FALLBACK` in
      `packages/component/src/theme/tone.ts`).
- [ ] No new component-specific token fields in `ThemeTokens` (`packages/core/src/tokens.ts`).
      A new optional token has a fallback.
- [ ] The style sheet gives a base value for every key that `$focus`, `$pressed` or `$disabled`
      sets. Focus reads `focus.scale` from the theme, and the ring is outer by default: `border:
      focusRing(theme)` (never a hand-built `{ width: theme.focus.ringWidth, … }`). A button-like
      control fills instead (`focusFill`, `focusFills(theme, props.focusStyle)`, a `focusStyle` prop).
      A clipping row or grid leaves `ringReach(theme)` of room so the ring is not cut.
- [ ] Focused items never scale (owner rule 3): no focus scale literal in a component, block,
      preview or app, no theme here that raises `focus.scale` above 1, and the default themes keep
      it at 1. The ring (or outline) and a fill or brightness change show focus clearly.
- [ ] The focus look matches the kind of control (owner rule 12): a button-like control (button,
      menu or nav item, key, chip, tab) changes its background to the theme's focus fill, with no
      ring; a picture (card, poster, artwork, avatar) has an outer ring around it with no gap
      (`imageRing`, never a border of its own at offset 0; `pnpm rings` passes), and any other focusable an outer ring outside the element with a small offset,
      both following its corner radius. A picture ring with a gap, or a fixed-focus rail, grid or
      list in an app without a focus mask, is blocking. A new inner-border focus
      look that is not a theme's opt-in, or a ring on a button-like control, is blocking.

### API and naming

- [ ] Prop names follow the kit: `value`/`defaultValue`/`onValueChange`,
      `pressed`/`defaultPressed`/`onPressedChange`, `onPress`, `disabled`, `label`, `autofocus`,
      `size`, `variant` or `tone`.
- [ ] `OmitProps`, not `Omit`, on host props. No destructured props. Props read once use
      `untrack` and say "Read once." in their JSDoc.
- [ ] Every new export has a JSDoc comment; new folders have `index.ts` and are re-exported from
      `src/index.ts`, in the same place in base and component.
- [ ] Rows or items derived from data keep their identity (owner rule 10): no array of rows or
      items rebuilt on every change; appending data keeps the made rows, the focus and each list's
      `selected`, and a test shows it.

### Bundle size (see `tv-ui-opt-in-features`)

- [ ] An optional feature is its own module behind a subpath export, and the component does not
      import it.
- [ ] A new subpath is in `package.json` `exports`, and a new optional component or feature has
      a `scripts/size/<name>.tsx` app and is matched by `FEATURE` or `UNUSED` in
      `scripts/size-check.mjs`.
- [ ] `pnpm size` passes, and every new entry has a size app (its budget). If a plain app or a
      package's core path grew, or `scripts/size-baseline.json` changed, the PR body justifies the
      growth byte by byte (owner rule 4).

### Tests (see `tv-ui-testing`)

- [ ] Behavior is tested: focus, keys, states, labels, controlled and uncontrolled state;
      tokens in styled components; logic edge cases in core.
- [ ] Expected values come from `darkTheme`, not literals.

### Docs (see `tv-ui-component-docs`)

- [ ] Base and Component pages in `en` and `vi`, with every section, props tables that match the
      code (types and defaults), keys, accessibility and theme tokens.
- [ ] Every `<tv-preview>` has a preview, every preview is used, and the code under each
      preview matches it.
- [ ] `status: coming-soon` is gone from a page that is now real, in both languages.
- [ ] Pages describe tv-ui on its own terms and name no other UI library (owner rule 9).
- [ ] No changed page, and no element on it (tables, code blocks, the table of contents, preview
      and inner frames), scrolls horizontally at a phone or a desktop width (owner rule 6).
- [ ] A new component without its full docs in `en` and `vi` is blocking (owner rule 5).

### PR

- [ ] Title and commits are plain sentences with no `feat:`/`fix:` prefix, and neither they nor the
      body mention the AI assistant: no `Co-Authored-By` line for it, no "Generated with" footer
      (owner rule 9).
- [ ] The body says what was added by package, what was found while testing, and what the size
      check reported.
- [ ] If the change adds or alters a command, script, package, folder, convention, component
      pattern, test setup or docs rule, `AGENTS.md` and every affected `skills/<name>/SKILL.md`
      are updated in the same PR, and a new recurring workflow has a new skill (owner rule 7).

### Apps (owner rule 2)

- [ ] A new or changed app takes the OTT app's setup from `@tv-ui/app` (the
      `tv-ui-new-app` skill), not from files copied out of `apps/ott`; an improvement every app should
      get goes into `@tv-ui/app`, not into one app.
- [ ] Back lands in place (owner rule 13): the previous screen is at the right position on its
      first frame, focused on the item just opened, with no scroll animation and no focus
      transition. A restore that visibly scrolls or animates the ring to the kept item is blocking.

## Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm size
```

GitHub runs these five on every pull request (`.github/workflows/ci.yml`); run them too, and
report failures with their output.
