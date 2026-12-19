// vs: plain-viestack
// The plain viestack app with the adapter's focus-visible extension (the focus look hides under the pointer): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { focusVisible } from "@tv-ui/adapter-viestack/focus-visible";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [focusVisible] });
