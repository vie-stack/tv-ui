// vs: viestack-fixed-focus
// The viestack fixed-focus app with scrolling past the end (a list with `fixedFocus` and `scrollPastEnd` runs on until its last child sits at the fixed place): what the extension adds over fixed focus alone.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { scrollPastEnd } from "@tv-ui/adapter-viestack/scroll-past-end";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scrollPastEnd] });
