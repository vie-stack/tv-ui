// The app's start on @tv-ui/adapter-solidtv: the renderer on the stage (./stage), the theme's font,
// the shaders for rounded corners and borders, the focus manager, the pointer, the browser setup and
// the adapter's extensions an app wants by default. One call:
//
//   const { render } = await startSolidTV();
//   render(() => <Router>{(p) => <nav.Frame>{p.children}</nav.Frame>}</Router>);
import { Config, activeElement, loadFonts } from "@solidtv/solid";
import { useFocusManager, type KeyEventTarget } from "@solidtv/solid/primitives";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { addFontFace, usePointer, type HostAdapterExtension, type ExternalTarget } from "@tv-ui/base";
import type { FontWeight } from "@tv-ui/core";
import { darkTheme } from "@tv-ui/component";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { hover } from "@tv-ui/adapter-solidtv/hover";
import { reveal } from "@tv-ui/adapter-solidtv/reveal";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { arrows } from "@tv-ui/adapter-solidtv/arrows";
import { scrollMargin } from "@tv-ui/adapter-solidtv/scroll-margin";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { nearestVisible } from "@tv-ui/adapter-solidtv/focus-entry";
import { createFocusVisible } from "@tv-ui/adapter-solidtv/focus-visible";
import { touch } from "@tv-ui/adapter-solidtv/touch";
import { truncate } from "@tv-ui/adapter-solidtv/truncate";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import type { Element } from "solid-js";
import { appRoot, setupBrowser, type BrowserOptions } from "./browser";
import { hasTouch, startsWithPointer, stage as defaultStage, type Stage } from "./stage";
import { atlasFile, fontFile, glyphsFor, type AppGlyphs, type AppWeight } from "./font";
import { faceNames, ownFamily } from "./family";

export type { AppGlyphs } from "./font";
import { globalScope } from "@tv-ui/core";

/** The default extensions, by name: what each one is for is on the `@tv-ui/app` docs page. */
export type SolidTVDefault = "focusScope" | "reveal" | "hover" | "scroll" | "arrows" | "scrollMargin" | "dragScroll" | "nearestVisible" | "focusVisible" | "touch" | "truncate" | "overlay";

/**
 * The adapter's extensions an app gets by default, in the order they apply: `focusScope` (the focused
 * node and the kit's tree, for the focus memory and the frame's Back), `reveal` (focus that lands far
 * away is scrolled into view; a long grid makes only the rows near the view), `hover`, `scroll` (the
 * scroll bars, the wheel), `arrows` (the arrows by what is drawn, a page's very ends, text read by steps), `scrollMargin` (the room a page keeps under a fixed bar), `dragScroll` (a press or a swipe drags a list), `nearestVisible` (a key into
 * a list the pointer scrolled lands on what shows), `focusVisible` (the focus ring hides while the
 * pointer is in use, and until the first key where `startsWithPointer()`), `touch` on anything with a touch screen, and `truncate` (text cut by `maxLines`
 * keeps every character that fits before the ellipsis), and `overlay` (dialogs, menus and popovers
 * above the app: the exit confirmation of `createNavigation`). A TV runs none of the pointer's.
 * `pointer`: the focus look starts hidden, as with the pointer in use (default `startsWithPointer()`).
 */
export function solidTVDefaults(off: readonly SolidTVDefault[] = [], pointer: boolean = startsWithPointer()): HostAdapterExtension[] {
  const all: [SolidTVDefault, HostAdapterExtension][] = [
    ["focusScope", focusScope],
    ["reveal", reveal],
    ["hover", hover],
    ["scroll", scroll],
    ["arrows", arrows],
    ["scrollMargin", scrollMargin],
    ["dragScroll", dragScroll],
    ["nearestVisible", nearestVisible],
    ["focusVisible", createFocusVisible({ pointer })],
    ["touch", touch],
    ["truncate", truncate],
    ["overlay", overlay],
  ];
  return all.filter(([name]) => !off.includes(name) && (name !== "touch" || hasTouch())).map(([, ext]) => ext);
}

/**
 * The renderer's options for `stage`, as {@link startSolidTV} sets them: the stage's size and pixel
 * ratios, and `textBaselineMode: "cap"`, which puts each text line's cap height in the middle of the
 * line, so a label is optically centered in its box (a button, a tag), as on @js-stack/renderer.
 */
export function solidTVRendererOptions(stage: Stage) {
  return {
    appWidth: stage.width,
    appHeight: stage.height,
    deviceLogicalPixelRatio: stage.ratio,
    devicePhysicalPixelRatio: stage.pixelRatio,
    textBaselineMode: "cap" as const,
  };
}

/** A font as the app's start loads it. */
export interface AppFont {
  /** The family name the theme's text asks for. Default the theme's `typography.fontFamily`. */
  family?: string;
  /**
   * The font's files without their extension: `<url>.json` and `<url>.png` (an MSDF atlas, for WebGL)
   * and `<url>.woff` (for the Canvas2D fallback). Default the kit's font, Geist 400: `fonts/Geist-Regular.woff`
   * under `root` and the atlas of {@link SolidTVStartOptions.glyphs} beside it, which the Vite preset
   * serves and copies into the build.
   */
  url?: string;
  /**
   * The face's weight: text with this `fontWeight` draws in it (`addFontFace`). Default 400, the
   * family's regular face. A face of another weight loads under the family's name and the weight
   * (`faceFamily`: `"Geist600"`), the name @solidtv/renderer knows it by.
   */
  weight?: FontWeight;
}

export interface SolidTVStartOptions {
  /**
   * The app's theme: its font family is the renderer's default. Default `darkTheme`. The family may name
   * a fallback, as on `startVieStack` (`"Geist, sans-serif"`): the renderer's Canvas2D build draws the
   * letters the font lacks with it; WebGL text draws only what the font's atlas holds.
   */
  theme?: { typography: { fontFamily: string } };
  /** The stage to draw. Default this window's (`stage` from `@tv-ui/app`). */
  stage?: Stage;
  /** The fonts to load before the app draws. Default one: the theme's family from {@link AppFont.url}. */
  fonts?: readonly AppFont[];
  /** The URL the app is served from, ending in "/": where the default font is. Default `appRoot()`. */
  root?: string;
  /**
   * The default font's other faces to load, by weight: `[600]` Geist SemiBold, the weight the kit's
   * themes give titles and headings (`typography.weight`), `500` Geist Medium. Each is one more
   * atlas (in the glyphs of {@link glyphs}) and web font to download; text in a weight not loaded
   * draws regular. Default none.
   */
  weights?: readonly AppWeight[];
  /**
   * The languages the app shows: the one it starts in and every one it can switch to (`["en", "vi"]`).
   * They pick the default font's atlas (`glyphsFor`): the Vietnamese one when one of them is Vietnamese.
   * Default the page's `<html lang>`.
   */
  languages?: string | readonly string[];
  /** The default font's atlas, whatever the languages: `"vietnamese"` turns the Vietnamese pack on. Default from {@link languages}. */
  glyphs?: AppGlyphs;
  /** Default extensions to leave out, by name: `off: ["touch", "focusVisible"]`. Their code stays in the bundle. */
  off?: readonly SolidTVDefault[];
  /** Replaces the default extensions: only these apply, so only their code is bundled with what you import. */
  extensions?: readonly HostAdapterExtension[];
  /** Extensions to add after the defaults (`overlay`, `image`, `clipboard`, ...). */
  add?: readonly HostAdapterExtension[];
  /** The browser setup (`setupBrowser`); `false` leaves the browser alone. */
  browser?: BrowserOptions | false;
  /**
   * For a page with DOM elements of its own over the canvas (a code editor): `externalTarget()` from
   * `@tv-ui/base`. The keys, the pointer and the wheel over them are left to them. Default none.
   */
  ignoreTarget?: ExternalTarget;
  /** The mouse, a pointer remote and a finger (`usePointer`). Default `true`. */
  pointer?: boolean;
  /** The element (or its id) the canvas goes in. Default `"app"`. */
  target?: HTMLElement | string;
}

/**
 * Starts the renderer for the app's stage and loads its fonts. Resolves to `render`, which mounts the
 * app with the focus manager, the pointer and the browser setup, and the renderer.
 */
export async function startSolidTV(options: SolidTVStartOptions = {}) {
  const stage = options.stage ?? defaultStage;
  const family = (options.theme ?? darkTheme).typography.fontFamily;
  Config.rendererOptions = solidTVRendererOptions(stage);
  Config.fontSettings.fontFamily = family;
  const extensions = [...(options.extensions ?? solidTVDefaults(options.off, options.pointer !== false && startsWithPointer())), ...(options.add ?? [])];
  const created = createRendererWith(extensions, undefined, options.target ?? "app");
  const { renderer } = created;
  registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);

  const root = options.root ?? appRoot();
  const canvas = "getCapabilities" in renderer && renderer.getCapabilities().renderMode === "canvas";
  // The default font's web font holds every character; its atlas only those the app's languages draw.
  const glyphs = options.glyphs ?? glyphsFor(options.languages ?? document.documentElement.lang);
  const fonts: readonly AppFont[] = [...(options.fonts ?? [{}]), ...(options.weights ?? []).map((weight) => ({ weight }))];
  // All at once: each face is its own download.
  await Promise.all(
    fonts.map((font) => {
      const weight = font.weight ?? 400;
      const own = font.family ?? family;
      const fontFamily = faceNames(own, weight);
      const kit = weight === 400 || weight === 500 || weight === 600 ? weight : 400;
      const woff = `${font.url ?? `${root}fonts/${fontFile(kit)}`}.woff`;
      const url = font.url ?? `${root}fonts/${atlasFile(glyphs, kit)}`;
      const loaded = canvas
        ? (renderer as { loadFont(kind: "canvas", o: object): Promise<void> }).loadFont("canvas", { fontFamily, fontUrl: woff })
        : loadFonts([{ type: "msdf", fontFamily, atlasUrl: `${url}.png`, atlasDataUrl: `${url}.json` }]);
      return Promise.resolve(loaded).then(() => {
        if (weight !== 400) for (const name of [own, ownFamily(own)]) addFontFace(name, weight);
      });
    }),
  );

  // For end-to-end checks: the focused node (its `announce` is its label).
  Object.assign(globalScope, { __active: activeElement });

  const { ignoreTarget } = options;
  const render = (app: () => Element) =>
    created.render(() => {
      useFocusManager(undefined, ignoreTarget?.keys as KeyEventTarget | undefined);
      if (options.browser !== false) setupBrowser({ ignoreTarget, ...options.browser });
      if (options.pointer !== false) usePointer({ ignoreTarget });
      return app();
    });
  return { render, renderer, stage };
}
