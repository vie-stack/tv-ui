// vs: drag-scroll
// The drag-scroll app with overscroll (a list pulled past its ends shows empty room there and springs
// back, a fling into an end bounces): what the extension adds over the drag scrolling it rides on.
import { createSignal } from "solid-js";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { overscroll } from "@tv-ui/adapter-solidtv/overscroll";
import { Box, Button, Input, List, type HostNode } from "@tv-ui/component";
import { ScrollBar } from "@tv-ui/component/scroll-bar";

createRendererWith([scroll, dragScroll, overscroll()]).render(() => {
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={1920} height={1080}>
      <Input label="Name" />
      <List ref={setList} orientation="vertical">
        <Button>One</Button>
        <Button>Two</Button>
      </List>
      <ScrollBar target={list} x={1904} height={1080} drag={{ snap: true }} />
    </Box>
  );
});
