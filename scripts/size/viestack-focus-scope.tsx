// vs: plain-viestack
// The plain viestack app with the adapter's focus-scope extension (focus held in a layer): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { focusScope } from "@tv-ui/adapter-viestack/focus-scope";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [focusScope] });
