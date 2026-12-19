// The nav layout's opt-in rail: only this app may hold it (and the icons its toggle draws).
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { NavLayout } from "@tv-ui/block/nav-layout";
import { navRail } from "@tv-ui/block/nav-layout/rail";

createRenderer().render(() => <NavLayout position="left" rail={navRail()} items={[{ id: "home", label: "Home" }]}>{null}</NavLayout>);
