// The nav layout's opt-in drawer for a narrow stage: only this app may hold it (and the icon its menu button draws).
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { NavLayout } from "@tv-ui/block/nav-layout";
import { navDrawer } from "@tv-ui/block/nav-layout/drawer";

createRenderer().render(() => <NavLayout drawer={navDrawer()} items={[{ id: "home", label: "Home" }]}>{null}</NavLayout>);
