// vs: tabs
// The styled Tabs bar with its sliding indicator: what `tabsIndicator()` adds to a Tabs bar.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Input, List, Tabs } from "@tv-ui/component";
import { tabsIndicator } from "@tv-ui/component/tabs/indicator";

createRenderer().render(() => (
  <List orientation="vertical">
    <Tabs items={[{ value: "home", label: "Home" }, { value: "movies", label: "Movies" }]} indicator={tabsIndicator()} />
    <Input label="Name" />
  </List>
));
