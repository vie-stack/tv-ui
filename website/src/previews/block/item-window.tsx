// Live version of the example on docs/block/item-window.
import { For } from "solid-js";
import { Focusable, List, Text, useTheme } from "@tv-ui/component";
import { useItemWindow } from "@tv-ui/block/item-window";

const chapters = Array.from({ length: 300 }, (_, i) => ({ id: i, title: `Chapter ${i + 1}` }));

export const usage = () => {
  const theme = useTheme();
  const row = useItemWindow<{ id: number; title: string }>({
    count: () => chapters.length,
    width: () => 900,
    height: () => 88,
    render: (chapter, _index, focus) => (
      <Focusable width={900} height={88} padding={24} radius={theme.radius.md} color={theme.colors.surface} label={chapter().title} {...focus}>
        <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.md.fontSize} lineHeight={theme.typography.md.lineHeight} color={theme.colors.foreground}>
          {chapter().title}
        </Text>
      </Focusable>
    ),
  });
  return (
    <List orientation="vertical" autofocus scroll="auto">
      <For each={chapters} keyed={(chapter) => chapter.id}>
        {row}
      </For>
    </List>
  );
};
