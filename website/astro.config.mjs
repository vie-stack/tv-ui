import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import solid from "@astrojs/solid-js";
import { satteri } from "@astrojs/markdown-satteri";
import { solidJsx } from "../rolldown.shared.js";
import stylex from "@stylexjs/unplugin";

// The one place for the Pages URL. CI passes the values actions/configure-pages reports
// (project page, user/org page or custom domain); these defaults are for local builds.
const site = process.env.SITE_URL || "https://vie-stack.github.io";
// An empty BASE_PATH (user/org page or custom domain) means the site root.
const base = (process.env.BASE_PATH ?? "/tv-ui") || "/";
const prefix = base.replace(/\/$/, "");
const src = (path) => fileURLToPath(new URL(path, import.meta.url));

// Prefix root-relative Markdown links (e.g. "/docs/base/list") and images with the base path.
const baseLinks = {
  name: "base-links",
  element: {
    filter: ["a", "img"],
    visit(node, ctx) {
      const key = node.tagName === "img" ? "src" : "href";
      const url = node.properties?.[key];
      if (typeof url === "string" && url.startsWith("/") && !url.startsWith("//")) ctx.setProperty(node, key, prefix + url);
    },
  },
};

// The renderers take numeric colors, so "#rrggbbaa" literals in the previews and the packages
// become 0xrrggbbaa, as @solidtv/solid's hexColorTransform does (its devtools entry needs extra packages).
const hexColors = (id) => ({
  name: "hex-colors",
  transform: {
    filter: { id },
    handler: (code) => ({ code: code.replace(/(["'`])#([0-9a-fA-F]{8})\1/g, "0x$2"), map: null }),
  },
});

// The package pages moved from /docs/base/* and /docs/component/* to /base/* and /components/*:
// the old URLs keep working as redirect pages (Astro does not add the base path to a target).
const moved = (dir, to) =>
  readdirSync(new URL(`./src/content/docs/en/${dir}/`, import.meta.url))
    .map((f) => f.replace(/\.md$/, "").replace(/^index$/, ""))
    .map((slug) => [`/docs/${dir}${slug && `/${slug}`}`, `/${to}${slug && `/${slug}`}`]);
// The adapter page moved to /docs/adapter-viestack when the project was renamed vie-stack.
const renamed = [
  ["/docs/adapter-tvstack", "/docs/adapter-viestack"],
  ["/vi/docs/adapter-tvstack", "/vi/docs/adapter-viestack"],
];
const redirects = Object.fromEntries(
  [...moved("base", "base"), ...moved("component", "components"), ...renamed].map(([from, to]) => [from, `${prefix}${to}`]),
);

// GitHub Pages serves dist/x.html at /x but answers /x/ with a 404, so every page also gets a copy
// at x/index.html for the trailing-slash URL. The copy keeps the page's canonical, the URL without
// the slash. scripts/check-links.mjs checks both URLs of every page resolve the way Pages does.
const slashUrls = {
  name: "slash-urls",
  hooks: {
    "astro:build:done": ({ dir }) => {
      for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
        if (!file.endsWith(".html") || /(^|\/)(index|404)\.html$/.test(file)) continue;
        const copy = new URL(file.replace(/\.html$/, "/index.html"), dir);
        if (existsSync(copy)) continue;
        mkdirSync(new URL(".", copy), { recursive: true });
        copyFileSync(new URL(file, dir), copy);
      }
    },
  },
};

// The OTT app (apps/ott) is published inside the site, at /apps/ott/preview/, next to its intro
// page at /apps/ott (src/pages/apps/ott.astro): one build, one Pages deploy. The website depends on
// the app's package, so `pnpm --filter "website..." build` builds the app first; its vite.config.js
// reads the same BASE_PATH and builds for this folder. A deep link the app opens (/apps/ott/preview/title/x)
// has no file, so Pages serves 404.html, which sends it back to the app (src/pages/404.astro).
const ottApp = {
  name: "ott-app",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const app = new URL("../apps/ott/dist/", import.meta.url);
      if (!existsSync(new URL("index.html", app))) {
        throw new Error('apps/ott is not built: run `pnpm --filter "website..." build`, which builds it before the website.');
      }
      const html = readFileSync(new URL("index.html", app), "utf8");
      const at = `${prefix}/apps/ott/preview/`;
      const assets = [...html.matchAll(/\s(?:src|href)="(\/[^"]*)"/g)].map((m) => m[1]);
      const wrong = assets.filter((a) => !a.startsWith(at));
      if (wrong.length) {
        throw new Error(`apps/ott was built for another path (${wrong[0]}), not ${at}: build it with the same BASE_PATH as the website.`);
      }
      cpSync(app, new URL("apps/ott/preview/", dir), { recursive: true });
    },
  },
};

export default defineConfig({
  site,
  base,
  output: "static",
  redirects,
  // English at the unprefixed URLs, other languages under their prefix (src/pages/vi). The pages
  // and the strings come from src/i18n; see the "Translating the docs" page.
  i18n: {
    locales: ["en", "vi"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: false, redirectToDefaultLocale: false },
  },
  trailingSlash: "never",
  // "file" makes /docs/x.html, which GitHub Pages serves at /docs/x without a trailing-slash redirect.
  build: { format: "file" },
  // Site islands are Solid for the DOM. The live previews (src/previews) run the workspace packages'
  // source through an adapter's stage (src/previews/stages): that JSX, and the .jsx @solidtv/solid ships,
  // is compiled in universal mode, for the kit runtime or @solidtv/solid as jsxModuleFor decides.
  integrations: [slashUrls, ottApp, solid({ exclude: ["**/src/previews/**", "**/packages/*/src/**", "**/@solidtv/solid/**"] })],
  vite: {
    plugins: [
      // StyleX (src/styles, the components): compiled at build time and appended, in CSS layers, to
      // the site's stylesheet, after ui-sdk's layer. The browserslist in package.json keeps oklch()
      // and light-dark() as they are.
      stylex.vite({ useCSSLayers: true }),
      solidJsx(/\/(src\/previews|packages\/[^/]+\/src)\/.*\.tsx$|\/@solidtv\/solid\/.*\.jsx$/),
      hexColors(/\/(src\/previews|packages\/[^/]+\/src)\//),
    ],
    // ui-sdk's components and any core entry the site imports must share one copy of @ui-sdk/core.
    // @solidtv/solid ships .jsx, which only the solidJsx plugin above compiles: the dev server's
    // dependency pre-bundling would compile it as React JSX ("React is not defined" in every
    // preview with a List), so it is served as it is.
    optimizeDeps: { exclude: ["@ui-sdk/core", "@solidtv/solid"] },
    // Bundle ui-sdk into the server build so its Solid source ("solid" export condition) is compiled
    // for SSR, rather than Node loading its browser build.
    resolve: {
      noExternal: ["@ui-sdk/solid"],
      // The workspace packages run from source. Exact matches, so a subpath alias is not swallowed by its package's.
      alias: [
        { find: /^@tv-ui\/core$/, replacement: src("../packages/core/src/index.ts") },
        { find: /^@tv-ui\/base\/jsx-runtime$/, replacement: src("../packages/base/src/jsx-runtime.ts") },
        { find: /^@tv-ui\/base$/, replacement: src("../packages/base/src/index.ts") },
        { find: /^@tv-ui\/component$/, replacement: src("../packages/component/src/index.ts") },
        { find: /^@tv-ui\/block$/, replacement: src("../packages/block/src/index.ts") },
        { find: /^@tv-ui\/adapter-solidtv$/, replacement: src("../packages/adapter-solidtv/src/index.ts") },
        // Opt-in subpaths: a folder with an index in core, base, component and block, a file in an adapter.
        { find: /^@tv-ui\/(core|base|component|block)\/(.+)$/, replacement: src("../packages/$1/src/$2/index") },
        { find: /^@tv-ui\/adapter-solidtv\/(.+)$/, replacement: src("../packages/adapter-solidtv/src/$1") },
        // @tv-ui/app's opt-in parts the previews show (the FPS counter): a file each.
        { find: /^@tv-ui\/app\/(.+)$/, replacement: src("../packages/app/src/$1") },
      ],
    },
  },
  markdown: {
    processor: satteri({ hastPlugins: [baseLinks] }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      // Each token's colour is light-dark(light, dark), picked by the theme's color-scheme.
      defaultColor: "light-dark()",
    },
  },
});
