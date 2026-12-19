// vs: plain-viestack
// The plain viestack app with the adapter's scroll and drag-scroll extensions (press and drag, the glide): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { dragScroll } from "@tv-ui/adapter-viestack/drag-scroll";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scroll, dragScroll] });
