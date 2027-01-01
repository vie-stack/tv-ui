import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { solidJsx } from "./rolldown.shared.js";

const src = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [solidJsx()],
  resolve: {
    // Client builds of solid-js; the default node condition picks its server (non-reactive) build.
    conditions: ["browser", "development"],
    // The workspace packages run from source. Exact matches, so a subpath alias is not swallowed by its package's.
    alias: [
      { find: /^@tv-ui\/core$/, replacement: src("packages/core/src/index.ts") },
      { find: /^@tv-ui\/base\/jsx-runtime$/, replacement: src("packages/base/src/jsx-runtime.ts") },
      { find: /^@tv-ui\/base$/, replacement: src("packages/base/src/index.ts") },
      { find: /^@tv-ui\/component$/, replacement: src("packages/component/src/index.ts") },
      { find: /^@tv-ui\/block$/, replacement: src("packages/block/src/index.ts") },
      { find: /^@tv-ui\/adapter-solidtv$/, replacement: src("packages/adapter-solidtv/src/index.ts") },
      { find: /^@tv-ui\/adapter-viestack$/, replacement: src("packages/adapter-viestack/src/index.ts") },
      { find: /^@tv-ui\/adapter-test$/, replacement: src("packages/adapter-test/src/index.ts") },
      // Opt-in subpaths: a folder with an index in core, base, component and block, a file in an adapter.
      { find: /^@tv-ui\/(core|base|component|block)\/(.+)$/, replacement: src("packages/$1/src/$2/index") },
      { find: /^@tv-ui\/adapter-solidtv\/(.+)$/, replacement: src("packages/adapter-solidtv/src/$1") },
      { find: /^@tv-ui\/adapter-viestack\/(.+)$/, replacement: src("packages/adapter-viestack/src/$1") },
      { find: /^@tv-ui\/app$/, replacement: src("packages/app/src/index.ts") },
      { find: /^@tv-ui\/app\/(.+)$/, replacement: src("packages/app/src/$1") },
    ],
  },
  ssr: { resolve: { conditions: ["browser", "development"] } },
  test: {
    include: ["packages/*/{src,test}/**/*.test.{ts,tsx}", "website/src/**/*.test.{ts,tsx}", "apps/*/test/**/*.test.{ts,tsx}"],
    server: { deps: { inline: [/solid-js/, /@solidtv/, /@solidjs/, /@vie-stack/, /@js-stack/] } },
  },
});
