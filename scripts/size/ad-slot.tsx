// vs: page-place
// The page-place app with a styled ad slot (`@tv-ui/component/ad-slot`: a web display ad laid over the
// canvas at the slot's place, its provider's script loaded once): what the slot and its providers add.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { pagePlace } from "@tv-ui/adapter-solidtv/page-place";
import { Box, Input } from "@tv-ui/component";
import { AdSlot, insProvider } from "@tv-ui/component/ad-slot";

const ads = insProvider({ script: "https://ads.example/script.js", className: "ad", queue: "adQueue" });

createRendererWith([pagePlace]).render(() => (
  <Box width={1920} height={1080}>
    <Input label="Name" />
    <AdSlot provider={ads} width={728} height={90} attributes={{ "data-slot": "1" }} />
  </Box>
));
