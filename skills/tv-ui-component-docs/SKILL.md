---
name: tv-ui-component-docs
description: Write or finish the docs page of a tv-ui component in website/src/content/docs (Base and Components, English and Vietnamese) with its live previews. Use when adding a component, when a page is marked coming-soon, when props or behavior change, or when asked to document a component, its props, variants, sizes, states, remote keys, accessibility or theme tokens.
---

# Write a component docs page

Every component ships with its full docs page in the same PR. A component has **four pages**
and **two preview files**:

```
website/src/content/docs/en/base/<name>.md
website/src/content/docs/en/component/<name>.md
website/src/content/docs/vi/base/<name>.md          Vietnamese translation of the English page
website/src/content/docs/vi/component/<name>.md
website/src/previews/base/<name>.tsx
website/src/previews/component/<name>.tsx
```

A block of `@tv-ui/block` has one page, `website/src/content/docs/en/block/<name>.md`, with
previews in `website/src/previews/block/<name>.tsx`, the same sections plus `## Mouse and pointer`
(model: `en/block/rail.md`). Apps (`apps/`) are not docs pages: see the `tv-ui-deploy` skill.

Model pages: `website/src/content/docs/en/component/tag.md` (a short component) and
`website/src/content/docs/en/component/select.md` (a large one). Read one before writing.

## Write from the code, not from memory

Open the component's source before writing a line:

- Props, types and defaults: the `<Name>Props` interface and its JSDoc in
  `packages/component/src/<name>/<Name>.tsx` and `packages/base/src/<name>/<Name>.tsx`. A default is
  what the code does when the prop is unset, not what seems likely.
- Keys: the `onKeyDown` handler and the `List` orientation in the base component.
- What is announced: the `label` it computes (`stateLabel`, `…Label` helpers in core). Copy the
  exact strings from the tests (`expect(root.label).toBe("Drama, not selected")`).
- Theme tokens: every `theme.*` the styled component reads. List them all, grouped as the
  existing pages do.

## Frontmatter

```yaml
---
title: Tag
description: Short labels for categories and status, and chips to filter, open or remove.
group: Component # Base for base/, Component for component/, Guide for the guide pages
order: 64 # its place in the sidebar; the same in en and vi
---
```

The schema is in `website/src/content.config.ts`. `group`, `order` and `status` must be the same
in both languages, or `check-translations.mjs` fails the build.

### Removing the "Soon" label

A page with `status: coming-soon` shows a "Soon" badge in the sidebar (`website/src/lib.ts`), and a
"Coming soon" label on the page and on the home page (`website/src/views/DocPage.astro`,
`website/src/views/HomePage.astro`). Once the page documents a real, merged component, **delete
the `status: coming-soon` line in both `en` and `vi`**. The default is `available`.

## Sections, in this order

Use exactly these headings. Leave out one that does not apply (Touch, Mouse and pointer for a
display-only component); never rename one.

1. **Intro paragraph** (no heading): what it is for, on a TV, in two or three sentences. A
   Component page says which base component it is built on and links it (`[Tag](/base/tag)`).
2. `## Import`: one `tsx` block with the real import (`@tv-ui/component` or `@tv-ui/base`,
   plus any subpath such as `@tv-ui/component/select/search`).
3. `## Usage`: a `<tv-preview>` followed by the same code. Then one `###` per use case:
   variants or tones, sizes, icons, controlled state, disabled, a realistic screen (a details page,
   a settings screen). Each use case has its own preview and code block.
4. `## Props`: a table `| Prop | Type | Default | Description |`. A Component page starts with
   "Every [base X](/base/x) prop except …, plus:"; a base page starts with the host
   component it passes props to: "Every [Focusable](/base/host#focusable) prop except …, plus:" or
   "Every [Box](/base/host#box) prop except …, plus:". Escape `|` in types as `\|`.
5. `## States`: a table `| State | Look |` for idle, `$focus`, `$pressed`, `$disabled` and any
   other state, with the tokens each one uses.
6. `## Focus and remote keys`: a table `| Key | Action |`. Keys in bold: **OK** / Enter, **Back** /
   Escape, **Left** / **Right**, **Up** / **Down**, **Home** / **End**. Say when it takes no focus.
7. `## Mouse and pointer`: what hover, click and tap do with `usePointer` running
   (`[usePointer](/base/pointer)`).
8. `## Touch`: only when touch differs from a click (Input, Select).
9. `## Accessibility`: what is announced on focus and on change, with quoted examples.
10. `## Adapters`: which host capabilities it needs (`overlay`, `image`, `focus-scope`) and what it
    does without them.
11. `## Theme tokens`: every token it reads, as `colors.primary`, `typography.md`, `focus.scale`.
    A base page says "None. The styled [X](/components/x) reads the theme." when that is true.

## Previews

- Every named export of `website/src/previews/<group>/<page>.tsx` is a preview named
  `<group>/<page>/<export>` (`website/src/previews/index.ts`). Show one with
  `<tv-preview name="component/tag/filters"></tv-preview>` on its own line, right before its code
  block.
- `website/src/previews/previews.test.ts` fails when a `<tv-preview>` names a missing preview,
  when a preview is not used by any page, or when one does not render with either adapter. The
  English and Vietnamese pages use the same preview names.
- The file starts with `// Live versions of the examples on docs/<group>/<name>.` and imports only
  from `@tv-ui/component` (or `@tv-ui/base` for base previews) and their subpaths. Images come
  from `../assets`. Base previews take their colors and sizes from
  `website/src/previews/base/look.ts` (`usePalette()`, `useLook()`, and `useOverlayKit()` in
  `overlay-kit.ts` for overlays). Those read the frame's theme, so a base preview reads in dark and
  light: call them inside the preview component, never at module level. Type no text, fill or
  surface color as a literal in a base preview; a status color that reads on both (a red count, a
  green dot) may stay. `theme.tsx`, which shows a custom theme, is the one exception.
- Preview text is drawn from the MSDF font atlases in `website/public/fonts` (Geist 400, and its
  500 and 600 faces, which the preview stage loads, so titles show semibold as in an app that loads
  them; each the Vietnamese pack), which hold only the characters listed in `website/src/previews/FONTS.md`. A
  character outside it (a new symbol, a letter of another script) draws nothing: add it to
  `scripts/fonts/build-font.py` and rebuild the atlases as FONTS.md says.
- The code block under a preview shows what the preview does, written as an app would write it
  (signals, `For`, a `List` with `autofocus` so the remote can reach the controls).
- A preview that needs an adapter extension works because `website/src/previews/stages/solidtv.tsx`
  installs them all. Say in `## Adapters` which ones the component needs.
- The kit itself does not need `@solidtv/solid`. Name it only for what `@tv-ui/adapter-solidtv`
  does, starting with "Under `@tv-ui/adapter-solidtv`, …" ("Với `@tv-ui/adapter-solidtv`, …"
  in Vietnamese). An install command for a kit package lists it with `solid-js` only.

## Code blocks and links

- Code blocks are `tsx`, formatted by Prettier at width 80. Run
  `pnpm --filter website format:docs` after editing; the website build runs it with `--check` and
  fails on unformatted blocks.
- Internal links have no locale or base path: `/components/<page>` for a Component page,
  `/base/<page>` for a Base page, `/docs/<page>` for a guide. `check-links.mjs` fails the build on a
  broken link or `#fragment`.
- Describe tv-ui on its own terms: do not name or compare with other UI libraries (owner rule 9 in
  `AGENTS.md`).

## No sideways scroll

No docs page scrolls horizontally, and neither does any element on it (owner rule 6): a props
table, a code block, the table of contents, a preview frame or any frame inside it. Long cells and
code wrap or shrink to the column at every window width. No build step checks this, so check each
element of the pages you changed in the dev server, at a phone width and at a desktop width, not
only the page as a whole.

## Vietnamese pages

`vi/` pages are full translations with the same structure, headings translated, the same
previews, code and tables (prop names and code stay in English). See
`website/src/content/docs/vi/component/tag.md`. A missing `vi` page is only a warning in the
build, but this repo ships both languages in the same PR; `pnpm --filter website check:translations`
fails on a missing one.

## Check

```bash
pnpm --filter website format:docs
pnpm vitest run website/src/previews
pnpm --filter website check:translations
pnpm --filter "website..." build
```

Then open the page in the dev server (`pnpm --filter website dev`, then http://localhost:4321/tv-ui/components/<name>),
move through the previews with the arrow keys, and check that nothing on it scrolls sideways at a
phone width and a desktop width.
