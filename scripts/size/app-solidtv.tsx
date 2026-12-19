// vs: plain-button
// The whole default setup on @tv-ui/adapter-solidtv: startSolidTV (the stage, the font, the default
// extensions: focus scope, reveal, hover, scroll, drag, nearest visible, focus visible, touch, truncate, overlay) and the
// frame, with a Button. What an app pays for every default at once.
import { startSolidTV } from "@tv-ui/app/solidtv";
import { AppFrame } from "@tv-ui/app/frame";
import { Button } from "@tv-ui/component";

const { render } = await startSolidTV();
render(() => (
  <AppFrame>
    <Button>Play</Button>
  </AppFrame>
));
