// The plain styled Input and a swipe pad: a touch pad whose swipes are steps, with the steps' own math from core and
// the four arrows it draws. The pointer's extensions are the app's.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { Box, Input } from "@tv-ui/component";
import { SwipePad } from "@tv-ui/component/swipe-pad";

createRendererWith([]).render(() => (
  <Box direction="column">
    <Input label="Name" />
    <SwipePad width={900} height={600} label="Touch pad" onStep={() => {}} onPress={() => {}} />
  </Box>
));
