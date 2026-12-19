// vs: plain-viestack
// The plain viestack app with the adapter's links extension (it applies right-click): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { links } from "@tv-ui/adapter-viestack/links";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [links] });
