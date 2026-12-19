// vs: viestack-reveal
// The viestack reveal app with scroll margins (a List's `scrollMargin`: the focused row keeps the room it asks for from the view's top and bottom): what the extension adds over the reveal it applies.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { scrollMargin } from "@tv-ui/adapter-viestack/scroll-margin";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [scrollMargin] });
