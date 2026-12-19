// vs: plain-button
// Plain styled Button over a frosted Backdrop and its adapter extension (`@tv-ui/adapter-solidtv/backdrop`).
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { backdrop } from "@tv-ui/adapter-solidtv/backdrop";
import { Backdrop, Box, Button } from "@tv-ui/component";

createRendererWith([backdrop]).render(() => (
  <Box width={1920} height={1080}>
    <Backdrop width={360} height={1080} />
    <Button>Home</Button>
  </Box>
));
