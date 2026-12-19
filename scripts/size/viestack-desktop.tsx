// vs: plain-viestack
// The plain viestack app with the adapter's opt-in desktop extension: what it adds, with the focus
// scope it brings.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { desktop } from "@tv-ui/adapter-viestack/desktop";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [desktop] });
