// The styled Dialog whose scrolling content fades out below its title: the opt-in module, against the
// plain Dialog's cost.
// vs: plain-button
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { Button, Dialog } from "@tv-ui/component";
import { headerFade } from "@tv-ui/component/dialog/header-fade";

createRendererWith([overlay, focusScope]).render(() => (
  <Dialog title="New project" headerFade={headerFade()} footer={<Button>Create</Button>} trigger={(d) => <Button onPress={d.open}>New</Button>} />
));
