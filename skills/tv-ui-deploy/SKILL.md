---
name: tv-ui-deploy
description: How the docs site and the apps are built and published to GitHub Pages at https://vie-stack.github.io/tv-ui/, how the org's homepage and apps gallery (https://vie-stack.github.io/, built in the vie-stack/vie-stack.github.io repository) relate to it, and how to add an app to the galleries. Use when asked to deploy or fix the deploy, change a site URL or base path, publish an app, or add an app to /apps.
---

# Deploy the site and the apps

Read `AGENTS.md` first. Everything here runs from the repo root.

## What gets published

One build makes the whole tv-ui site: `pnpm --filter "website..." build` builds every package the
website depends on, the OTT app (`apps/ott`) included, then the website, which copies the built
app into `website/dist/apps/ott/preview/` (the `ott-app` hook in `website/astro.config.mjs`).
`BASE_PATH` is the path the site is served at (default `/tv-ui`); the app's `vite.config.js` reads
the same variable.

`.github/workflows/pages.yml` runs on every push to `main` (and by hand, `workflow_dispatch`). It
builds the site with the base path `actions/configure-pages` reports (`/tv-ui`) and deploys it to
this repository's own Pages (source: **GitHub Actions**):

| URL                                                  | What                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| `https://vie-stack.github.io/tv-ui/`                  | The tv-ui docs site                                           |
| `https://vie-stack.github.io/tv-ui/apps`              | tv-ui's apps gallery (`website/src/apps.ts`)                  |
| `https://vie-stack.github.io/tv-ui/apps/ott`          | The OTT app's intro page (`website/src/pages/apps/ott.astro`) |
| `https://vie-stack.github.io/tv-ui/apps/ott/preview/` | The OTT app itself                                            |

Deep links into an app (`/tv-ui/apps/ott/preview/title/northern-line`) have no file; Pages serves
`404.html`, whose first script (`website/src/pages/404.astro`) sends them back to the app as
`?route=title/northern-line`; the app puts the URL back and its router opens that screen (see the `tv-ui-app` skill).

## The org's homepage and gallery

`https://vie-stack.github.io/` is not built here. The `vie-stack/vie-stack.github.io` repository holds
the org's homepage (one card per stack, tv-ui among them) and the gallery of every stack's apps at
`/apps` and `/vi/apps`, each as data files plus a small build script; its README says how to add a
stack or an app. Pages serves its `main` branch. That repository also keeps the old root URLs alive:
`/apps/ott` and `/apps/ott/preview/...` go to the same pages under `/tv-ui`, and any other missing
path goes to `/tv-ui/<path>`, so links to the docs from when they were served at the root still work, and every path under
`/tvui/` (the site's path while this repository was `tv-stack/tvui`) goes to the same path under `/tv-ui/`.

tv-ui pushes nothing there. When a tv-ui app is added or renamed, also change its entry in that
repository's `data/apps.json` (in a pull request there): the image and links point at this site
(`https://vie-stack.github.io/tv-ui/apps/<slug>`).

## Check a deploy locally

```bash
# The site as the Pages workflow builds it (website/dist, for /tv-ui)
BASE_PATH=/tv-ui pnpm --filter "website..." build
```

The website build ends with `node scripts/check-links.mjs`, which models how Pages serves files
(`/x` from `x.html`, `/x/` from `x/index.html`) for whichever `BASE_PATH` it was built with. To try
the pages in a browser, serve `website/dist` under `/tv-ui` with a server that answers missing files
with `404.html` (as Pages does); `astro preview` does not run the 404 fallback the app's deep links
use. The root repository's README shows how to serve both sites together under their real paths.

## Add an app to the gallery

1. Add one entry to `DEMO_APPS` in `website/src/apps.ts`: `slug`, `name` and `description` in each
   language, `image` (a 16:9 screenshot at `website/public/apps/<slug>/<file>.jpg`, about 1280 wide,
   JPEG), `tags`, `source`. The gallery at `/apps` (and `/vi/apps`) renders every entry; nothing
   else lists apps.
2. Give it an intro page: `website/src/pages/apps/<slug>.astro` and `website/src/pages/vi/apps/<slug>.astro`
   (copy the OTT pair and `website/src/views/OttIntro.astro`, with its strings in
   `website/src/i18n/locales/{en,vi}.json`), with the `Apps / <name>` breadcrumb and an
   **Open preview** button to `/apps/<slug>/preview/`. Add `/apps/<slug>` to the pages set in
   `website/src/components/Localized.astro`, so docs pages in Vietnamese link the Vietnamese intro.
3. If the app lives in this repository (`apps/<slug>`): make its build base follow `BASE_PATH` as
   `apps/ott/vite.config.js` does (`<BASE_PATH>/apps/<slug>/preview/`), add it to the website's
   `devDependencies` (`"<slug>": "workspace:*"`) so the website build makes it first, copy its `dist`
   in the `ott-app` hook's way in `website/astro.config.mjs`, and, if it has URL routes, extend the
   redirect in `website/src/pages/404.astro` to its preview path.
4. Run `BASE_PATH=/tv-ui pnpm --filter "website..." build`: it must end with
   `Internal links: ... every page loads with and without a trailing slash.`
5. List it in the org's gallery too: a pull request on `vie-stack/vie-stack.github.io` that adds an
   entry to `data/apps.json` (see "The org's homepage and gallery" above).
6. Update this skill and `AGENTS.md` in the same PR if the steps changed.
