// A list's own rows made only near the view: what `useItemWindow` adds (no other block app holds it).
import { For } from "solid-js";
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Focusable, List } from "@tv-ui/component";
import { useItemWindow } from "@tv-ui/block/item-window";

function Rows() {
  const row = useItemWindow<{ id: number }>({ count: () => 1, width: () => 400, height: () => 100, render: (_item, _index, focus) => <Focusable width={400} height={100} {...focus} /> });
  return (
    <List orientation="vertical">
      <For each={[{ id: 1 }]} keyed={(item) => item.id}>
        {row}
      </For>
    </List>
  );
}

createRenderer().render(() => <Rows />);
