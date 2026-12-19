// vs: plain-viestack
// The whole default setup on @tv-ui/adapter-viestack: startVieStack (the stage, the font, the default
// extensions: focus scope, reveal, hover, scroll, drag, nearest visible, focus visible, touch, truncate, overlay) and the
// frame, with an Input. What an app pays for every default at once.
import { startVieStack } from "@tv-ui/app/viestack";
import { AppFrame } from "@tv-ui/app/frame";
import { Input } from "@tv-ui/component";

const { render } = await startVieStack();
render(() => (
  <AppFrame>
    <Input label="Name" />
  </AppFrame>
));
