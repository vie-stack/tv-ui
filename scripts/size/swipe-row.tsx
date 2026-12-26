// The plain styled Input and one swipe row: a row dragged aside to show an action behind its end, with the
// drag's own math from core. The pointer's extensions are the app's, as for any list.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { Box, Input, Text } from "@tv-ui/component";
import { SwipeRow } from "@tv-ui/component/swipe-row";

createRendererWith([]).render(() => (
  <Box direction="column">
    <Input label="Name" />
    <SwipeRow width={900} height={96} label="Northern Line" actionLabel="Delete" onAction={() => {}}>
      <Text>Northern Line</Text>
    </SwipeRow>
  </Box>
));
