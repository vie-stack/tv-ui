// The styled Dialog with its height eased while it is open: the opt-in resize module, against the
// plain Dialog's cost.
// vs: plain-button
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { Button, Dialog } from "@tv-ui/component";
import { dialogResize } from "@tv-ui/component/dialog/resize";

createRendererWith([overlay, focusScope]).render(() => (
  <Dialog title="New project" resize={dialogResize()} footer={<Button>Create</Button>} trigger={(d) => <Button onPress={d.open}>New</Button>} />
));
