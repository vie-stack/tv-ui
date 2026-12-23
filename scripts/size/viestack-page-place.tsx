// vs: plain-viestack
// The plain viestack app with the adapter's page-place extension (where a node shows on the page, for a
// DOM element laid over the canvas): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { pagePlace } from "@tv-ui/adapter-viestack/page-place";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [pagePlace] });
