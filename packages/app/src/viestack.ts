// The app's start on @tv-ui/adapter-viestack: @js-stack/renderer on the stage (./stage), the theme's
// font, the pointer and the browser setup. One call:
//
//   const { render } = await startVieStack();
//   render(() => <AppFrame><Home /></AppFrame>);
import { createRenderer, type Renderer, type RendererOptions } from "@js-stack/renderer";
import { render as renderVieStack, type VieStackOptions } from "@tv-ui/adapter-viestack";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { hover } from "@tv-ui/adapter-viestack/hover";
import { reveal } from "@tv-ui/adapter-viestack/reveal";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { arrows } from "@tv-ui/adapter-viestack/arrows";
import { scrollMargin } from "@tv-ui/adapter-viestack/scroll-margin";
import { dragScroll } from "@tv-ui/adapter-viestack/drag-scroll";
import { nearestVisible } from "@tv-ui/adapter-viestack/focus-entry";
import { createFocusVisible } from "@tv-ui/adapter-viestack/focus-visible";
import { touch } from "@tv-ui/adapter-viestack/touch";
import { truncate } from "@tv-ui/adapter-viestack/truncate";
import { overlay } from "@tv-ui/adapter-viestack/overlay";
import { addFontFace, usePointer, type HostAdapterExtension, type ExternalTarget } from "@tv-ui/base";
import { darkTheme } from "@tv-ui/component";
import type { Element } from "solid-js";
import { appRoot, setupBrowser, type BrowserOptions } from "./browser";
import { hasTouch, startsWithPointer, stage as defaultStage, type Stage } from "./stage";
import { touchRendererOptions } from "./touch-renderer";
import { fontFile, type AppWeight } from "./font";
import { ownFamily } from "./family";

export { PHONE_UPLOAD_BYTES, touchRendererOptions } from "./touch-renderer";
import { globalScope } from "@tv-ui/core";

/** The default extensions, by name, as on @tv-ui/adapter-solidtv (`SolidTVDefault`). */
export type VieStackDefault = "focusScope" | "reveal" | "hover" | "scroll" | "arrows" | "scrollMargin" | "dragScroll" | "nearestVisible" | "focusVisible" | "touch" | "truncate" | "overlay";

/**
 * The adapter's extensions an app gets by default, the same as `solidTVDefaults` and in the same
 * order: `focusScope` (the focused node and the kit's tree, for the focus memory and the frame's
 * Back), `reveal`, `hover`, `scroll`, `arrows` (the arrows by what is drawn), `scrollMargin` (the room a page keeps under a fixed bar), `dragScroll`, `nearestVisible`, `focusVisible` (hidden until the
 * first key where `startsWithPointer()`), `touch` on
 * anything with a touch screen, `truncate`, and `overlay` (dialogs above the app: the exit
 * confirmation). A TV runs none of the pointer's.
 * `pointer`: the focus look starts hidden, as with the pointer in use (default `startsWithPointer()`).
 */
export function vieStackDefaults(off: readonly VieStackDefault[] = [], pointer: boolean = startsWithPointer()): HostAdapterExtension[] {
  const all: [VieStackDefault, HostAdapterExtension][] = [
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

export interface VieStackStartOptions {
  /**
   * The app's theme: its font family is the adapter's default. Default `darkTheme`. The family may name
   * what draws the letters the font lacks: `"Geist, sans-serif"`; the web font loads under the first name.
   */
  theme?: { typography: { fontFamily: string }; colors: { background: string } };
  /** The stage to draw. Default this window's (`stage` from `@tv-ui/app`). */
  stage?: Stage;
  /** The font's web font (`.woff`), loaded before the app draws: Canvas2D draws the text. Default the kit's font, Geist 400, `fonts/Geist-Regular.woff` under `root`: it holds every character the kit draws, the Vietnamese letters included, so this start needs no `languages`. */
  fontUrl?: string;
  /** The URL the app is served from, ending in "/": where the default font is. Default `appRoot()`. */
  root?: string;
  /**
   * The kit font's other faces to load, by weight: `[600]` Geist SemiBold, the weight the kit's
   * themes give titles and headings (`typography.weight`), `500` Geist Medium. Each is one more web
   * font to download (about 20 KB); text in a weight not loaded draws regular, never a bold the
   * browser makes up. Default none.
   */
  weights?: readonly AppWeight[];
  /** Default extensions to leave out, by name: `off: ["touch", "focusVisible"]`. Their code stays in the bundle. */
  off?: readonly VieStackDefault[];
  /** Replaces the default extensions (see {@link vieStackDefaults}): only these apply. */
  extensions?: readonly HostAdapterExtension[];
  /** Extensions to add after the defaults. */
  add?: readonly HostAdapterExtension[];
  /** The adapter's own options (announcer, animate, scrollDuration). */
  adapter?: Omit<VieStackOptions, "fontFamily">;
  /**
   * @js-stack/renderer's own options (budgets, workers). The stage's size, ratio and canvas are the start's.
   * On a phone or a tablet (`isTouch`) pictures go up {@link PHONE_UPLOAD_BYTES} a frame, a larger one in
   * bands (`uploadByteBudget`), and in WebKit text lines are drawn in memory (`textInMemory`), unless these
   * set them.
   */
  renderer?: Omit<RendererOptions, "width" | "height" | "ratio">;
  /**
   * Makes the renderer from those options. Default @js-stack/renderer's `createRenderer` (WebGL), every app's
   * renderer, the TV's included. `createDomRenderer` of `@js-stack/renderer/dom` (opt-in) draws the same nodes
   * as DOM elements instead: slower than WebGL on a TV, and no live texture; see the docs' "DOM renderer" page.
   * Read once.
   */
  createRenderer?: (options: RendererOptions) => Renderer;
  /**
   * A see-through stage: the canvas clears to transparent (a WebGL context with alpha), so a DOM element
   * behind it (a video at `z-index: -1`) shows wherever nothing is drawn. Give `AppFrame` (or `nav.Frame`)
   * `seeThrough` too, and the page's `html` element the theme's background. Costs the browser one blend
   * of the canvas over the page per frame; leave it off where no video plays behind the app (an old TV).
   * Default `false`: the canvas clears to the theme's background and is opaque.
   */
  seeThrough?: boolean;
  /** The browser setup (`setupBrowser`); `false` leaves the browser alone. */
  browser?: BrowserOptions | false;
  /**
   * For a page with DOM elements of its own over the canvas (a code editor): `externalTarget()` from
   * `@tv-ui/base`. The keys, the pointer and the wheel over them are left to them. Default none.
   */
  ignoreTarget?: ExternalTarget;
  /** The mouse, a pointer remote and a finger (`usePointer`). Default `true`. */
  pointer?: boolean;
  /** The element (or its id) the canvas goes in. Default `"app"`, else the body. */
  target?: HTMLElement | string;
}

/**
 * Starts @js-stack/renderer for the app's stage, its canvas covering the window, and loads the font.
 * Resolves to `render`, which mounts the app with the pointer and the browser setup, and the renderer.
 */
export async function startVieStack(options: VieStackStartOptions = {}) {
  const stage = options.stage ?? defaultStage;
  const theme = options.theme ?? darkTheme;
  const family = theme.typography.fontFamily;
  const own = ownFamily(family);
  const root = options.root ?? appRoot();
  const weights = options.weights ?? [];
  // The regular face and each weight asked for, all at once, under the family's own name: the browser
  // picks a face by the weight Canvas2D asks for (`fontFace`, so only a loaded one).
  const faces = [400, ...weights].map((weight) =>
    new FontFace(own, `url(${weight === 400 ? (options.fontUrl ?? `${root}fonts/${fontFile()}.woff`) : `${root}fonts/${fontFile(weight as AppWeight)}.woff`})`, {
      weight: String(weight),
    }).load(),
  );
  for (const face of await Promise.all(faces)) document.fonts.add(face);
  for (const weight of weights) for (const name of [family, own]) addFontFace(name, weight);

  const target = typeof options.target === "string" ? document.getElementById(options.target) : (options.target ?? document.getElementById("app"));
  const renderer: Renderer = (options.createRenderer ?? createRenderer)({
    clearColor: options.seeThrough ? "#00000000" : theme.colors.background,
    ...(options.seeThrough ? { contextAttributes: { alpha: true } } : undefined),
    ...touchRendererOptions(),
    ...options.renderer,
    target: target ?? document.body,
    width: stage.width,
    height: stage.height,
    ratio: stage.ratio * stage.pixelRatio,
  });
  const canvas = (renderer as { canvas?: HTMLCanvasElement }).canvas;
  if (canvas) Object.assign(canvas.style, { width: `${stage.width * stage.ratio}px`, height: `${stage.height * stage.ratio}px` });

  const { ignoreTarget } = options;
  const extensions = [...(options.extensions ?? vieStackDefaults(options.off, options.pointer !== false && startsWithPointer())), ...(options.add ?? [])];
  const render = (app: () => Element) => {
    const adapterOptions = { ...options.adapter, fontFamily: family, extensions, ignoreTarget };
    const mounted = renderVieStack(
      () => {
        if (options.browser !== false) setupBrowser({ ignoreTarget, ...options.browser });
        if (options.pointer !== false) usePointer({ ignoreTarget });
        return app();
      },
      renderer,
      adapterOptions,
    );
    // For end-to-end checks: the focused node.
    Object.assign(globalScope, { __active: () => mounted.activeNode?.() ?? null, __app: mounted, __renderer: renderer });
    return mounted;
  };
  return { render, renderer, stage };
}
