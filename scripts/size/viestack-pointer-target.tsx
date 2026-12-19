// vs: plain-viestack
// The plain viestack app with the adapter's pointer-target extension (presses and a cursor on a box that
// is no focusable, a dialog's title region): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { pointerTarget } from "@tv-ui/adapter-viestack/pointer-target";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [pointerTarget] });
