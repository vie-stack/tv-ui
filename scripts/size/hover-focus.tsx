// vs: focus-visible
// The plain component app with the pointer and the adapter's opt-in hover-focus extension (the pointer focuses
// what it moves over, scrolling nothing): beside the focus-visible app, which runs the pointer too.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { hoverFocus } from "@tv-ui/adapter-solidtv/hover-focus";
import { Input, usePointer } from "@tv-ui/component";

createRendererWith([hoverFocus]).render(() => {
  usePointer();
  return <Input label="Name" />;
});
