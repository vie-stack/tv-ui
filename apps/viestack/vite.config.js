import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tvApp } from "../../packages/app/src/vite.ts";

// @tv-ui/app's preset for @tv-ui/adapter-viestack: the base, the JSX, the page and the font. The kit
// runs from source, as in the OTT app; @js-stack/renderer from its built dist in the workspace
// (vendor/stack: run `pnpm build` first).
export default defineConfig({
  plugins: [tvApp({ adapter: "viestack", workspace: fileURLToPath(new URL("../..", import.meta.url)) })],
});
