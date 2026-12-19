// vs: plain-viestack
// Plain styled Input on @tv-ui/adapter-viestack over a frosted Backdrop and its opt-in extension
// (@js-stack/renderer/backdrop itself is external here: about 4.8 KB gzip more).
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { backdrop } from "@tv-ui/adapter-viestack/backdrop";
import { Backdrop, Box, Input } from "@tv-ui/component";

render(
  () => (
    <Box width={1920} height={1080}>
      <Backdrop width={360} height={1080} />
      <Input label="Name" />
    </Box>
  ),
  createRenderer(),
  { extensions: [backdrop] },
);
