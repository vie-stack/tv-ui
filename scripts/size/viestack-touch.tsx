// vs: plain-viestack
// The plain viestack app with the adapter's touch extension (no page pan or zoom on the canvas): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { touch } from "@tv-ui/adapter-viestack/touch";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [touch] });
