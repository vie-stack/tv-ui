// vs: viestack-truncate
// The viestack app with truncate and the adapter's lineBreaks extension (Chinese, Japanese and Thai wrap with no space to wrap at): what the extension adds.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { lineBreaks } from "@tv-ui/adapter-viestack/line-breaks";
import { truncate } from "@tv-ui/adapter-viestack/truncate";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [truncate, lineBreaks] });
