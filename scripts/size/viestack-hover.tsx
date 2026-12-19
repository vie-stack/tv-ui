// vs: plain-viestack
// The plain viestack app with the adapter's hover extension (onHover): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { hover } from "@tv-ui/adapter-viestack/hover";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [hover] });
