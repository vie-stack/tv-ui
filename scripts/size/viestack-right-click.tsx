// vs: plain-viestack
// The plain viestack app with the adapter's right-click extension (onContextMenu): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { rightClick } from "@tv-ui/adapter-viestack/right-click";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [rightClick] });
