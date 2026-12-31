import { Config } from "@solidtv/solid";
import { useFocusManager } from "@solidtv/solid/primitives";
import { registerDefaultShaders } from "@solidtv/solid/shaders";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { image } from "@tv-ui/adapter-solidtv/image";
import { nearestVisible } from "@tv-ui/adapter-solidtv/focus-entry";
import { motion } from "@tv-ui/adapter-solidtv/motion";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { virtualScrollMargin } from "@tv-ui/adapter-solidtv/virtual-scroll-margin";
import { expose } from "./scene";

Config.rendererOptions = { appWidth: 1920, appHeight: 1080, deviceLogicalPixelRatio: 0.5, devicePhysicalPixelRatio: 1 };
document.body.appendChild(document.createElement("div")).id = "app";
const { renderer, render } = createRendererWith([motion, overlay, focusScope, image, scroll, nearestVisible, virtualScrollMargin], undefined, "app");
registerDefaultShaders(renderer as never);
expose((app) => render(() => (useFocusManager(), app())));
