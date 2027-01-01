/** @jsxImportSource @solidtv/solid */
// The solidtv stage factory: @solidtv/solid on @solidtv/renderer, drawing on a WebGL canvas (Canvas2D
// where WebGL is missing), as on a TV. The 1920x1080 stage is drawn at the frame's size
// (deviceLogicalPixelRatio, with the screen's own pixel ratio on top) so text stays crisp, and drawn
// again for another pixel ratio (a browser zoom) or a pinch of the docs page once it settles
// (`watchPixelRatio`, through the adapter's `liveViewport`), with no reload.
import { Config, loadFonts } from "@solidtv/solid";
import { useFocusManager } from "@solidtv/solid/primitives";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { clipboard } from "@tv-ui/adapter-solidtv/clipboard";
import { hover } from "@tv-ui/adapter-solidtv/hover";
import { image } from "@tv-ui/adapter-solidtv/image";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { pasteFiles } from "@tv-ui/adapter-solidtv/paste-files";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";
import { links } from "@tv-ui/adapter-solidtv/links";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { arrows } from "@tv-ui/adapter-solidtv/arrows";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { scrollPastEnd } from "@tv-ui/adapter-solidtv/scroll-past-end";
import { scrollMargin } from "@tv-ui/adapter-solidtv/scroll-margin";
import { liveTexture } from "@tv-ui/adapter-solidtv/live-texture";
import { backdrop } from "@tv-ui/adapter-solidtv/backdrop";
import { desktop } from "@tv-ui/adapter-solidtv/desktop";
import { liveViewport } from "@tv-ui/adapter-solidtv/live-viewport";
import { gestures } from "@tv-ui/adapter-solidtv/gestures";
import { readPixelRatio, watchPixelRatio, zoomedPixelRatio } from "@tv-ui/app/pixel-ratio";
import { addFontFace, faceFamily, useHost } from "@tv-ui/base";
import { usePointer } from "@tv-ui/component";
import { onCleanup } from "solid-js";
import { Frame, type StageFactory } from "../frame";

export const start: StageFactory = async ({ Preview, theme, target }) => {
  // The pointer reads the ratio from here to map pointer positions onto the stage. `cap`: a text
  // line's capitals sit in the middle of the line, so a label is centered in its button, as an app's
  // start sets it (`solidTVRendererOptions` from @tv-ui/app/solidtv).
  // The pixels the canvas draws per CSS pixel: the screen's, times the docs page's pinch (within a cap).
  const pixelRatio = () => {
    const { dpr, zoom } = readPixelRatio();
    return zoomedPixelRatio(dpr, innerWidth, innerHeight, dpr, zoom);
  };
  Config.rendererOptions = {
    appWidth: 1920,
    appHeight: 1080,
    deviceLogicalPixelRatio: innerWidth / 1920,
    devicePhysicalPixelRatio: pixelRatio(),
    textBaselineMode: "cap",
  };
  // Unstyled (base) text uses the app font and the theme's text color, as in an app that sets them once.
  Config.fontSettings.fontFamily = theme.typography.fontFamily;
  // Read once: the base previews load again on a theme switch (components/preview.tsx).
  Config.fontSettings.color = theme.colors.foreground;

  // The Input pages show the opt-in menus and file paste, the overlay pages dialogs, popovers and
  // notifications, the Link pages links (new tabs, OK held for the menu, the link chip), the media pages images and icons, the Scroll Bar pages scrolling, the List and rail pages a fixed focus and scrolling past the end, the Live Texture pages a canvas, the Tooltip and Split Pane pages the desktop extension, the Picture Viewer page the gestures: the extensions they need from the adapter.
  // The Overscroll page's previews alone drag their lists (the mouse and a finger) and bounce them past
  // their ends, loaded for them only, so every other preview scrolls as before.
  // The Pull to Refresh pages' previews alone drag their lists and pull them to refresh, the same way.
  // The Swipe Row and Swipe Pad pages' previews alone drag, with a finger too.
  // The Ad Slot pages' previews alone lay their test ads over the canvas (`pagePlace`).
  const id = new URLSearchParams(location.search).get("id") ?? "";
  // The Text skeleton page's preview alone shows bars for its text, whose font it holds back for a while.
  const lateText = id.startsWith("app/text-skeleton/");
  const bounce = id.startsWith("app/overscroll/")
    ? await Promise.all([import("@tv-ui/adapter-solidtv/drag-scroll"), import("@tv-ui/adapter-solidtv/touch"), import("@tv-ui/adapter-solidtv/overscroll")]).then(([d, t, o]) => [d.dragScroll, t.touch, o.overscroll()])
    : /^(base|component)\/pull-to-refresh\//.test(id)
      ? await Promise.all([import("@tv-ui/adapter-solidtv/drag-scroll"), import("@tv-ui/adapter-solidtv/touch"), import("@tv-ui/adapter-solidtv/pull-to-refresh")]).then(([d, t, p]) => [d.dragScroll, t.touch, p.pullToRefresh()])
      : /^(base|component)\/swipe-(row|pad)\//.test(id)
        ? await Promise.all([import("@tv-ui/adapter-solidtv/drag-scroll"), import("@tv-ui/adapter-solidtv/touch")]).then(([d, t]) => [d.dragScroll, t.touch])
      : /^(base|component)\/ad-slot\//.test(id)
        ? await import("@tv-ui/adapter-solidtv/page-place").then((m) => [m.pagePlace])
        : lateText
          ? await import("@tv-ui/adapter-solidtv/text-skeleton").then((m) => [m.textSkeleton(theme)])
          : [];
  const { render, renderer } = createRendererWith([overlay, focusScope, rightClick, links, hover, clipboard, pasteFiles, image, scroll, arrows, fixedFocus, scrollPastEnd, scrollMargin, liveTexture, backdrop, desktop, liveViewport, gestures, ...bounce], undefined, target);
  // borderRadius, border and shadow draw through these shader types, as an app registers them at startup.
  registerDefaultShaders(renderer as Parameters<typeof registerDefaultShaders>[0]);

  // The theme's font, from public/fonts (see FONTS.md): the web font for Canvas2D, and for WebGL the
  // MSDF atlas with the Vietnamese pack, since the pages show Vietnamese and every keyboard layout. Its
  // medium and semibold faces too, as an app loads them (`weights`): the themes' titles and headings
  // are semibold, and the Text page shows every weight.
  const fonts = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/fonts/`;
  const family = theme.typography.fontFamily;
  const canvas = "getCapabilities" in renderer && renderer.getCapabilities().renderMode === "canvas";
  const faces = [
    [400, "Geist-Regular"],
    [500, "Geist-Medium"],
    [600, "Geist-SemiBold"],
  ] as const;
  await Promise.all(
    faces.map(async ([weight, file]) => {
      const fontFamily = faceFamily(family, weight);
      if (canvas) await renderer.loadFont("canvas", { fontFamily, fontUrl: `${fonts}${file}.woff` });
      else await loadFonts([{ type: "msdf", fontFamily, atlasUrl: `${fonts}${file}-vi.png`, atlasDataUrl: `${fonts}${file}-vi.json` }]);
      if (weight !== 400) addFontFace(family, weight);
    }),
  );

  // That preview asks for the app's font under another name once it has shown its bars.
  if (lateText)
    addEventListener("tv-ui:late-font", (e) => {
      const fontFamily = (e as CustomEvent<string>).detail;
      if (canvas) void renderer.loadFont("canvas", { fontFamily, fontUrl: `${fonts}Geist-Regular.woff` });
      else void loadFonts([{ type: "msdf", fontFamily, atlasUrl: `${fonts}Geist-Regular-vi.png`, atlasDataUrl: `${fonts}Geist-Regular-vi.json` }]);
    });

  render(() => {
    useFocusManager();
    // Hover marks, click focuses and presses, the wheel steps lists: as in an app with a mouse or Magic Remote.
    usePointer();
    // A browser zoom or a pinch let go: the same stage, drawn for the pixels it now shows on.
    const host = useHost();
    onCleanup(watchPixelRatio(() => host.setViewport?.(1920, 1080, { ratio: innerWidth / 1920, pixelRatio: pixelRatio() })));
    // flexBoundary is @solidtv/solid's own: the frame keeps its size whatever its content.
    return <Frame tokens={theme} Preview={Preview} flexBoundary="fixed" />;
  });
};
