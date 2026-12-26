// Live version of the example on docs/base/swipe-row. The site's stage turns on drag scrolling and touch
// for this page's preview: swipe a row to the left with a finger or the mouse, or press Right.
import { For, createSignal } from "solid-js";
import { Box, List, Text } from "@tv-ui/base";
import { SwipeRow } from "@tv-ui/base/swipe-row";
import { useLook, usePalette } from "./look";

const messages = ["Inbox", "Updates", "Downloads", "Watchlist"].map((title, id) => ({ id, title }));

export const usage = () => {
  const look = useLook();
  const p = usePalette();
  const [items, setItems] = createSignal(messages, { ownedWrite: true });
  // The last one stays, so the preview always has a row to swipe.
  const remove = (id: number) => setItems((list) => (list.length > 1 ? list.filter((item) => item.id !== id) : messages));
  return (
    <List orientation="vertical" gap={12} autofocus>
      <For each={items()} keyed={(item) => item.id}>
        {(item) => (
          <SwipeRow
            width={880}
            height={80}
            label={item().title}
            style={look}
            actionLabel="Delete"
            actionWidth={180}
            actionStyle={{ color: "#b91c1cff", radius: 12, $focus: { color: p.accent } }}
            action={
              <Text fontSize={28} lineHeight={36} color={p.onAccent}>
                Delete
              </Text>
            }
            onAction={() => remove(item().id)}
          >
            <Box height={80} direction="row" align="center" padding={[0, 24]}>
              <Text fontSize={28} lineHeight={36} color={p.text}>
                {item().title}
              </Text>
            </Box>
          </SwipeRow>
        )}
      </For>
    </List>
  );
};
