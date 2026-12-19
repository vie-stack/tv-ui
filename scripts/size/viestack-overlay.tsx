// vs: plain-viestack
// The plain viestack app with the adapter's overlay extension (overlays drawn above the app): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { overlay } from "@tv-ui/adapter-viestack/overlay";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [overlay] });
