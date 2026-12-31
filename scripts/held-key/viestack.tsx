import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { image } from "@tv-ui/adapter-viestack/image";
import { nearestVisible } from "@tv-ui/adapter-viestack/focus-entry";
import { motion } from "@tv-ui/adapter-viestack/motion";
import { overlay } from "@tv-ui/adapter-viestack/overlay";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { virtualScrollMargin } from "@tv-ui/adapter-viestack/virtual-scroll-margin";
import { expose } from "./scene";

const renderer = createRenderer({ target: document.body, width: 1920, height: 1080, ratio: 0.5, clearColor: "#0b0e14ff" });
expose((app) => render(app, renderer, { extensions: [motion, overlay, focusScope, image, scroll, nearestVisible, virtualScrollMargin] }));
