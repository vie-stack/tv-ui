// vs: reveal
// The plain Button app with the adapter's arrows by what is drawn (`@tv-ui/adapter-solidtv/arrows`, which applies
// `reveal`): what the extension adds.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { arrows } from "@tv-ui/adapter-solidtv/arrows";
import { Button } from "@tv-ui/component";

createRendererWith([arrows]).render(() => <Button>Play</Button>);
