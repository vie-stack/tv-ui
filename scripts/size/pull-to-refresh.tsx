// vs: drag-scroll
// The drag-scroll app with pull to refresh around its list (a page at its top pulled down shows a refresh
// indicator; let go past the threshold, it refreshes): what the styled component and the adapter's
// extension add over the drag scrolling they ride beside.
import { createSignal } from "solid-js";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { scroll } from "@tv-ui/adapter-solidtv/scroll";
import { dragScroll } from "@tv-ui/adapter-solidtv/drag-scroll";
import { pullToRefresh } from "@tv-ui/adapter-solidtv/pull-to-refresh";
import { Box, Button, Input, List, type HostNode } from "@tv-ui/component";
import { ScrollBar } from "@tv-ui/component/scroll-bar";
import { PullToRefresh } from "@tv-ui/component/pull-to-refresh";

createRendererWith([scroll, dragScroll, pullToRefresh()]).render(() => {
  const [list, setList] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={1920} height={1080}>
      <Input label="Name" />
      <PullToRefresh onRefresh={() => new Promise((resolve) => setTimeout(resolve, 1000))}>
        <List ref={setList} orientation="vertical">
          <Button>One</Button>
          <Button>Two</Button>
        </List>
      </PullToRefresh>
      <ScrollBar target={list} x={1904} height={1080} drag={{ snap: true }} />
    </Box>
  );
});
