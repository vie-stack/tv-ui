// vs: plain-viestack
// The plain viestack app with the adapter's hover-focus extension (the pointer focuses what it moves over): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { hoverFocus } from "@tv-ui/adapter-viestack/hover-focus";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [hoverFocus] });
