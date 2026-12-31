// vs: scroll-margin
// The scroll margins app with them on a VirtualList too (its `scrollMargin`: only the items near the
// view are made): what the extension adds over the List's margins it applies.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { virtualScrollMargin } from "@tv-ui/adapter-solidtv/virtual-scroll-margin";
import { Button } from "@tv-ui/component";

createRendererWith([virtualScrollMargin]).render(() => <Button>Play</Button>);
