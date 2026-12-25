/// <reference types="node" />
// The Vite preset of a tv-ui app: `plugins: [tvApp({ name: "ott" })]` in vite.config.js. It sets what
// every app built with the kit needs, so an app's config holds nothing else:
//
// - the base URL: `<APP_BASE>`, else `<BASE_PATH>/apps/<name>/preview/` in the docs site's build, else
//   relative (`./`), so the build runs from any folder (a TV's local files);
// - Solid's JSX in universal mode, for the kit's runtime (and @solidtv/solid's own .jsx);
// - `"#rrggbbaa"` literals as numbers, which @solidtv/renderer takes (adapter "solidtv");
// - the router's server-functions client swapped for a no-op module (about 13 KB an app without a
//   server never uses);
// - the page of a canvas app: no page zoom or scroll, the canvas taking every gesture, the cursor
//   hidden in key mode, the build's base for `appRoot()`, and (adapter "solidtv") WebGL or the
//   Canvas2D fallback;
// - the default font (Geist 400: its web font, and for adapter "solidtv" its three MSDF atlases, of
//   which the start loads one; and the 500 and 600 faces of `fontWeights`), served in dev and copied into the build, unless the app's public
//   folder has its own; adapter "viestack"'s web fonts preloaded from the page's head (`fontPreload`);
// - `build.target` es2022.
//
// In this repository, `workspace` runs the @tv-ui packages from their sources.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { transformAsync } from "@solidjs/compiler";
import type { Plugin } from "vite";

export interface TvAppOptions {
  /** The adapter the app draws with. Default `"solidtv"`. */
  adapter?: "solidtv" | "viestack";
  /** The app's folder in the docs site, for its base there: `<BASE_PATH>/apps/<name>/preview/`. */
  name?: string;
  /** The environment variable that sets the base outright. Default `APP_BASE`. */
  baseEnv?: string;
  /** The page's color behind the canvas (the notch and the home bar on a phone). Default `#0a0a0a`, the dark theme's background. */
  background?: string;
  /** Adds the page's meta, CSS and scripts. Default `true`. */
  html?: boolean;
  /** Serves the default font in dev and copies it into the build (unless `public/fonts` has it). Default `true`. */
  font?: boolean;
  /**
   * The default font's other faces the build holds, by weight, as the start's `weights` loads them:
   * `[600]` copies Geist SemiBold (`Geist-SemiBold.woff`, and its atlases for adapter "solidtv").
   * Dev serves every face. Default none.
   */
  fontWeights?: readonly (500 | 600)[];
  /**
   * Adapter "viestack": the page asks for the default font's web fonts (the regular face and
   * `fontWeights`) with `<link rel="preload">`, so they load beside the scripts instead of after them
   * and the first frame, which waits for them, comes sooner. Set `false` in an app whose start loads
   * another font (`fontUrl`). Default `true`; none with `font: false`.
   */
  fontPreload?: boolean;
  /** This repository's root: the @tv-ui packages run from their sources, so a change shows at once. */
  workspace?: string;
}

const KIT_JSX = "@tv-ui/base/jsx-runtime";
// A face's web font and atlases: `Geist-Regular.woff`, `Geist-Regular.json`, `Geist-Regular-vi.png`…
const faceFiles = (face: string) => [`${face}.woff`, ...["", "-latin", "-vi"].flatMap((pack) => [`${face}${pack}.json`, `${face}${pack}.png`])];
const FONT_FILES = ["Geist-LICENSE.txt", ...faceFiles("Geist-Regular")];
const WEIGHT_FACES = { 500: "Geist-Medium", 600: "Geist-SemiBold" } as const;
const ALL_FONT_FILES = [...FONT_FILES, ...faceFiles(WEIGHT_FACES[500]), ...faceFiles(WEIGHT_FACES[600])];
const PACKAGES = ["core", "base", "component", "block", "app", "adapter-solidtv", "adapter-viestack"];

/** The module a file's JSX compiles against: its `@jsxImportSource`, @solidtv/solid for that adapter's and @solidtv/solid's own files, else the kit's. */
export function jsxModuleFor(id: string, code = ""): string {
  const pragma = /@jsxImportSource\s+(\S+)/.exec(code)?.[1];
  if (pragma) return pragma === "@tv-ui/base" ? KIT_JSX : pragma;
  if (/\/adapter-solidtv\/|\/@solidtv\/solid\//.test(id)) return "@solidtv/solid";
  return KIT_JSX;
}

/** The base URL for this build: see {@link TvAppOptions}. */
export function appBase(options: Pick<TvAppOptions, "name" | "baseEnv"> = {}): string {
  const env = process.env;
  const own = env[options.baseEnv ?? "APP_BASE"];
  if (own) return own;
  if (env.BASE_PATH === undefined || !options.name) return "./";
  return `${env.BASE_PATH.replace(/\/$/, "")}/apps/${options.name}/preview/`;
}

const outsideDeps = (id: string) => !id.includes("/node_modules/");

/** The page of a canvas app: see the module's comment. */
function head(adapter: string, background: string, base: string, viewport: boolean, preload: readonly string[]) {
  const tags: { tag: string; attrs?: Record<string, string | boolean>; children?: string; injectTo: "head-prepend" | "head" }[] = [];
  // No page zoom: on a phone a pinch or a double tap would zoom the canvas (the stage is already sized
  // for it). viewport-fit stays "auto", so the browser keeps the page out of the notch and the home bar.
  if (viewport)
    tags.push({ tag: "meta", attrs: { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" }, injectTo: "head" });
  // As the start's FontFace asks for them (a font is always fetched in CORS mode), or the browser loads them twice.
  for (const face of preload) tags.push({ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff", href: `${base}fonts/${face}.woff`, crossorigin: "" }, injectTo: "head-prepend" });
  tags.push({
    tag: "style",
    injectTo: "head",
    children: [
      // An app, not a page: the canvas covers the window and the document never scrolls. 100vh first: an old
      // TV's browser (Chromium 53, 69) drops dvh and keeps it; a phone takes dvh, the height its bars leave.
      `html, body { margin: 0; width: 100%; height: 100vh; height: 100dvh; overflow: hidden; overscroll-behavior: none; touch-action: none; background: ${background}; }`,
      // A phone: fixed, so no swipe moves or bounces the page, nor pulls to refresh. Four sides, not inset
      // (Chromium 87).
      "body { position: fixed; top: 0; right: 0; bottom: 0; left: 0; }",
      // Every touch gesture is the app's: no pan or zoom, no text selection, no callout on a long press, no grey flash on a tap.
      "canvas { display: block; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }",
      // Key mode hides the cursor (setupBrowser); moving the mouse brings it back. Over the cursor the adapter sets on the canvas.
      'html[data-input="key"] canvas { cursor: none !important; }',
    ].join("\n"),
  });
  let script = `globalThis.__TV_UI_BASE__ = ${JSON.stringify(base)};`;
  // @solidtv/renderer draws with WebGL; without it, its Canvas2D backend (read from this global).
  if (adapter === "solidtv")
    script +=
      '\nconst probe = document.createElement("canvas").getContext("webgl");' +
      "\nif (probe === null) globalThis.__renderCanvas__ = true;" +
      '\nelse probe.getExtension("WEBGL_lose_context")?.loseContext();';
  tags.push({ tag: "script", children: `{\n${script}\n}`, injectTo: "head" });
  return tags;
}

/** The Vite plugins of a tv-ui app: see the module's comment. */
export function tvApp(options: TvAppOptions = {}): Plugin[] {
  const adapter = options.adapter ?? "solidtv";
  const fonts = fileURLToPath(new URL("../fonts/", import.meta.url));
  const workspace = options.workspace;
  const pkg = (name: string, path: string) => join(workspace!, "packages", name, "src", path);
  let base = "./";
  let publicDir = "";

  const alias: { find: RegExp; replacement: string }[] = [
    // The router imports the server-functions client for server functions the app does not have; it
    // does not tree-shake (the Router root reaches it): a no-op module stands in. Exact match only.
    {
      find: /^@solidjs\/web\/server-functions$/,
      replacement: workspace ? pkg("app", "no-server-functions.ts") : "@tv-ui/app/no-server-functions",
    },
  ];
  if (workspace) {
    alias.push({ find: /^@tv-ui\/base\/jsx-runtime$/, replacement: pkg("base", "jsx-runtime.ts") });
    for (const name of PACKAGES) alias.push({ find: new RegExp(`^@tv-ui/${name}$`), replacement: pkg(name, "index.ts") });
    // Subpaths: a folder with an index in core, base, component and block; a file in app and the adapters.
    alias.push({ find: /^@tv-ui\/(core|base|component|block)\/(.+)$/, replacement: join(workspace, "packages/$1/src/$2/index") });
    alias.push({ find: /^@tv-ui\/(app|adapter-solidtv|adapter-viestack)\/(.+)$/, replacement: join(workspace, "packages/$1/src/$2") });
  }

  const config: Plugin = {
    name: "tv-ui:app",
    config: () => ({
      base: appBase(options),
      resolve: { alias },
      // @solidtv/solid ships .jsx that the JSX plugin compiles: keep it out of the dependency pre-bundle.
      optimizeDeps: adapter === "solidtv" ? { exclude: ["@solidtv/solid"] } : undefined,
      build: { target: "es2022" },
    }),
    configResolved(resolved) {
      base = resolved.base;
      publicDir = resolved.publicDir;
    },
  };

  const jsx: Plugin = {
    name: "tv-ui:solid-jsx",
    enforce: "pre",
    async transform(code, id) {
      const file = id.split("?")[0]!;
      if (!/\.[jt]sx$/.test(file) || (!outsideDeps(file) && !/\/@solidtv\/solid\/.*\.jsx$/.test(file))) return null;
      const out = await transformAsync(code, { filename: file, moduleName: jsxModuleFor(file, code), generate: "universal", sourceMap: true });
      return { code: out.code, map: out.map };
    },
  };

  // The renderer takes numeric colors: "#rrggbbaa" literals in the app and the kit become 0xrrggbbaa.
  const hexColors: Plugin = {
    name: "tv-ui:hex-colors",
    transform(code, id) {
      const file = id.split("?")[0]!;
      if (!/\.[jt]sx?$/.test(file) || !(outsideDeps(file) || /\/@tv-ui\/[^/]+\/dist\//.test(file))) return null;
      return { code: code.replace(/(["'`])#([0-9a-fA-F]{8})\1/g, "0x$2"), map: null };
    },
  };

  const preload =
    adapter === "viestack" && options.font !== false && options.fontPreload !== false ? ["Geist-Regular", ...(options.fontWeights ?? []).map((weight) => WEIGHT_FACES[weight])] : [];
  const page: Plugin = {
    name: "tv-ui:page",
    transformIndexHtml: (html) => head(adapter, options.background ?? "#0a0a0a", base, !/name=["']viewport["']/.test(html), preload),
  };

  // The app's own public/fonts wins; otherwise the kit's.
  const own = (file: string) => !!publicDir && existsSync(join(publicDir, "fonts", file));
  const font: Plugin = {
    name: "tv-ui:font",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = ALL_FONT_FILES.find((f) => req.url?.split("?")[0]?.endsWith(`/fonts/${f}`));
        if (!file || own(file)) return next();
        res.setHeader("Content-Type", file.endsWith(".json") ? "application/json" : file.endsWith(".png") ? "image/png" : file.endsWith(".woff") ? "font/woff" : "text/plain");
        res.end(readFileSync(join(fonts, file)));
      });
    },
    generateBundle() {
      // @js-stack/renderer draws text with Canvas2D: it needs the web font only.
      const all = [...FONT_FILES, ...(options.fontWeights ?? []).flatMap((weight) => faceFiles(WEIGHT_FACES[weight]))];
      const files = adapter === "viestack" ? all.filter((f) => !/\.(json|png)$/.test(f)) : all;
      for (const file of files) if (!own(file)) this.emitFile({ type: "asset", fileName: `fonts/${file}`, source: readFileSync(join(fonts, file)) });
    },
  };

  return [config, jsx, ...(adapter === "solidtv" ? [hexColors] : []), ...(options.html === false ? [] : [page]), ...(options.font === false ? [] : [font])];
}
