// vs: truncate
// The app with truncate and the lineBreaks extension: Chinese, Japanese and Thai wrap with no space to wrap at.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { lineBreaks } from "@tv-ui/adapter-solidtv/line-breaks";
import { truncate } from "@tv-ui/adapter-solidtv/truncate";
import { Input } from "@tv-ui/component";

createRendererWith([truncate, lineBreaks]).render(() => <Input label="Name" />);
