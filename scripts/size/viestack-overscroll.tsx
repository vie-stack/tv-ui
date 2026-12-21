// vs: viestack-drag-scroll
// The viestack app with drag scrolling and overscroll (a list pulled past its ends shows empty room
// there and springs back, a fling into an end bounces): what the extension adds over drag-scroll.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { dragScroll } from "@tv-ui/adapter-viestack/drag-scroll";
import { overscroll } from "@tv-ui/adapter-viestack/overscroll";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scroll, dragScroll, overscroll()] });
