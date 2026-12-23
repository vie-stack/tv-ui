// vs: plain-component
// The plain app with the adapter's opt-in page-place extension (`@tv-ui/adapter-solidtv/page-place`: where
// a node shows on the page, followed frame by frame, for a DOM element laid over the canvas): what it adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";
import { Input } from "@tv-ui/component";

createRendererWith([pagePlace]).render(() => <Input label="Name" />);
