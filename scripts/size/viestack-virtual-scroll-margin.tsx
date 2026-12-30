// vs: viestack-scroll-margin
// The viestack scroll margins app with them on a VirtualList too (its `scrollMargin`: only the items near the view are made): what the extension adds over the List's margins it applies.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { virtualScrollMargin } from "@tv-ui/adapter-viestack/virtual-scroll-margin";
import { Input } from "@tv-ui/component";

render(() => <Input label="Name" />, createRenderer({ target: document.body }), { extensions: [virtualScrollMargin] });
