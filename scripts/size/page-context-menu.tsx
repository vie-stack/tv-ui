// vs: menu
// The menu app with the app's own right-click menu (`@tv-ui/component/context-menu`) and the adapter's
// right clicks: what they add over a menu.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";
import { Input, List, MenuButton } from "@tv-ui/component";
import { ContextMenu } from "@tv-ui/component/context-menu";

createRendererWith([overlay, rightClick]).render(() => (
  <List>
    <Input label="Name" />
    <MenuButton items={[{ label: "Rename" }, { type: "separator" }, { label: "Delete", destructive: true }]}>More</MenuButton>
    <ContextMenu items={(target) => [{ label: "Reload" }, ...(target.href ? [{ label: "Copy link" }] : [])]} />
  </List>
));
