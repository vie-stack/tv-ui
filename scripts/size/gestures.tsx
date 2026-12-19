// vs: plain-component
// The plain app with the adapter's opt-in gestures extension (`@tv-ui/adapter-solidtv/gestures`: every
// finger of a pinch, the mouse and the wheel on a box, a picture viewer's): what it adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { gestures } from "@tv-ui/adapter-solidtv/gestures";
import { Input } from "@tv-ui/component";

createRendererWith([gestures]).render(() => <Input label="Name" />);
