// vs: viestack-drag-scroll
// The viestack app with drag scrolling and pull to refresh around it (a page at its top pulled down shows
// a refresh indicator; let go past the threshold, it refreshes): what the styled component and the
// extension add over drag-scroll.
import { createRenderer } from "@js-stack/renderer";
import { render } from "@tv-ui/adapter-viestack";
import { scroll } from "@tv-ui/adapter-viestack/scroll";
import { dragScroll } from "@tv-ui/adapter-viestack/drag-scroll";
import { pullToRefresh } from "@tv-ui/adapter-viestack/pull-to-refresh";
import { Input } from "@tv-ui/component";
import { PullToRefresh } from "@tv-ui/component/pull-to-refresh";

render(
  () => (
    <PullToRefresh onRefresh={() => new Promise((resolve) => setTimeout(resolve, 1000))}>
      <Input label="Name" />
    </PullToRefresh>
  ),
  createRenderer({ target: document.body }),
  { extensions: [scroll, dragScroll, pullToRefresh()] },
);
