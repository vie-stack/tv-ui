// vs: plain-viestack
// The plain viestack app with the adapter's reveal extension (focus brought into view however it lands; view and onScroll): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { reveal } from "@tv-ui/adapter-viestack/reveal";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [reveal] });
