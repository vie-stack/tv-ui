// Live versions of the examples on docs/base/context-menu.
import { createSignal } from "solid-js";
import { Button, List, Text, type MenuEntry } from "@tv-ui/base";
import { link, rotateCw } from "@tv-ui/base/icons";
import { ContextMenu, type ContextMenuTarget } from "@tv-ui/base/context-menu";
import { menuLook, useLook, usePalette } from "./look";

const TITLES = [
  { name: "Paper Boats", href: "/title/1" },
  { name: "Night Ferry", href: "/title/2" },
];

export const usage = () => {
  const p = usePalette();
  const [last, setLast] = createSignal("Right-click a title, or anywhere else");
  const items = ({ href }: ContextMenuTarget): readonly MenuEntry[] => {
    const page: MenuEntry[] = [{ label: "Reload", icon: rotateCw, onSelect: () => setLast("Reload") }];
    if (!href) return page;
    return [{ label: "Copy link", icon: link, onSelect: () => setLast(`Copied ${href}`) }, { type: "separator" }, ...page];
  };
  return (
    <>
      <List orientation="vertical" gap={40}>
        <List gap={24} autofocus>
          {TITLES.map((title) => (
            <Button label={title.name} width={300} height={100} style={useLook(p)} href={title.href} onPress={() => setLast(title.name)}>
              <Text fontSize={30} color={p.text}>
                {title.name}
              </Text>
            </Button>
          ))}
        </List>
        <Text fontSize={30} color={p.subtle}>
          {last()}
        </Text>
      </List>
      <ContextMenu label="Page" look={menuLook(p)} items={items} />
    </>
  );
};
