// vs: plain-viestack
// The plain viestack app with the adapter's clipboard extension (the page's clipboard): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { clipboard } from "@tv-ui/adapter-viestack/clipboard";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [clipboard] });
