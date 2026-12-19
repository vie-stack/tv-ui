// vs: plain-component
// The plain app with the adapter's opt-in pointer-target extension (`@tv-ui/adapter-solidtv/pointer-target`:
// presses and a cursor on a box that is no focusable, a dialog's title region): what it adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { pointerTarget } from "@tv-ui/adapter-solidtv/pointer-target";
import { Input } from "@tv-ui/component";

createRendererWith([pointerTarget]).render(() => <Input label="Name" />);
