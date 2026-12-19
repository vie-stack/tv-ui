// vs: plain-viestack
// The plain viestack app with the adapter's paste-files extension (pasted files): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { pasteFiles } from "@tv-ui/adapter-viestack/paste-files";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [pasteFiles] });
