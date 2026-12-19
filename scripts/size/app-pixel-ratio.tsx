// vs: app-setup
// @tv-ui/app's pixel ratio tracking (`@tv-ui/app/pixel-ratio`): what following the screen's pixel
// ratio and the page's pinch, once they settle, costs an app that draws a canvas of its own. No other
// app may hold it, but app-viewport (`createViewport` uses it).
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { setupBrowser } from "@tv-ui/app";
import { afterSettle, watchPixelRatio } from "@tv-ui/app/pixel-ratio";
import { Button } from "@tv-ui/component";

setupBrowser();
const redraw = afterSettle(() => {}, 120);
watchPixelRatio(() => redraw());
createRendererWith([]).render(() => <Button>Play</Button>);
