// vs: viestack-reveal
// The plain viestack app with the adapter's arrows by what is drawn (which applies `reveal`): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { arrows } from "@tv-ui/adapter-viestack/arrows";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [arrows] });
