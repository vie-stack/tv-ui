// Live versions of the examples on docs/component/context-menu.
import { createSignal } from "solid-js";
import { Button, List, Text, useTheme, type MenuEntry } from "@tv-ui/component";
import { arrowLeft, externalLink, link, rotateCw } from "@tv-ui/component/icons";
import { ContextMenu, type ContextMenuTarget } from "@tv-ui/component/context-menu";

const TITLES = [
  { name: "Paper Boats", href: "/title/1" },
  { name: "Night Ferry", href: "/title/2" },
  { name: "The Long Field", href: "/title/3" },
];

export const usage = () => {
  const theme = useTheme();
  const [last, setLast] = createSignal("Right-click a title, or anywhere else");
  const items = (target: ContextMenuTarget): readonly MenuEntry[] => {
    const page: MenuEntry[] = [
      { label: "Back", icon: arrowLeft, disabled: true },
      { label: "Reload", icon: rotateCw, onSelect: () => setLast("Reload") },
    ];
    const { href } = target;
    if (!href) return page;
    return [
      { label: "Open in new tab", icon: externalLink, onSelect: () => setLast(`Open ${href}`) },
      { label: "Copy link", icon: link, onSelect: () => setLast(`Copied ${href}`) },
      { type: "separator" },
      ...page,
    ];
  };
  return (
    <>
      <List orientation="vertical" gap={40}>
        <List gap={24} autofocus>
          {TITLES.map((title) => (
            <Button variant="secondary" width={300} height={120} href={title.href} onPress={() => setLast(title.name)}>
              {title.name}
            </Button>
          ))}
        </List>
        <Text fontFamily={theme.typography.fontFamily} fontSize={30} color={theme.colors.mutedForeground}>
          {last()}
        </Text>
      </List>
      <ContextMenu label="Page" items={items} />
    </>
  );
};
