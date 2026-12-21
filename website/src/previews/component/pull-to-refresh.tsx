// Live versions of the examples on docs/component/pull-to-refresh. The site's stage turns on drag
// scrolling, touch and the `pullToRefresh` extension for this page's previews only: pull a list down
// from its top with the mouse or a finger, past the line, and let go.
import { For, createSignal } from "solid-js";
import { Box, Button, List, Text, useTheme } from "@tv-ui/component";
import { PullToRefresh, type PullToRefreshControl } from "@tv-ui/component/pull-to-refresh";

const titles = ["Northern Line", "The Quiet Harbour", "Paper Kites", "Night Shift", "Low Tide", "Glass Garden", "Second Wind", "Far Field", "Cold Open", "Last Orders"];

/** A short hint beside a list, in the theme's muted text, read where it draws. */
const Hint = (props: { children: string; x?: number; y?: number; width?: number }) => {
  const theme = useTheme();
  return (
    <Text x={props.x} y={props.y} width={props.width} fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
};

/** A feed that gains a new title at its top on each refresh, its rows kept by id. */
function createFeed() {
  let next = titles.length;
  const [items, setItems] = createSignal(titles.map((title, id) => ({ id, title })), { ownedWrite: true });
  const refresh = () =>
    new Promise<void>((resolve) =>
      setTimeout(() => {
        const id = next++;
        setItems((list) => [{ id, title: `New episode ${id - titles.length + 1}` }, ...list]);
        resolve();
      }, 1500),
    );
  return { items, refresh };
}

export const usage = () => {
  const feed = createFeed();
  return (
    <Box width={1500} height={700}>
      <PullToRefresh width={900} height={700} onRefresh={feed.refresh}>
        <List orientation="vertical" gap={8} autofocus>
          <For each={feed.items()} keyed={(item) => item.id}>
            {(item) => <Button width={880}>{item().title}</Button>}
          </For>
        </List>
      </PullToRefresh>
      <Hint x={960} width={540}>
        Pull the list down from its top with a finger or the mouse. Past the line it says "Release to refresh": let go, and a new episode comes in at the top.
      </Hint>
    </Box>
  );
};

export const fromAKey = () => {
  const feed = createFeed();
  let control: PullToRefreshControl | undefined;
  return (
    <Box width={1500} height={700}>
      <List orientation="vertical" gap={24} autofocus>
        <Button onPress={() => control?.refresh()}>Refresh</Button>
        <PullToRefresh width={900} height={580} onRefresh={feed.refresh} control={(c) => (control = c)}>
          <List orientation="vertical" gap={8}>
            <For each={feed.items()} keyed={(item) => item.id}>
              {(item) => <Button width={880}>{item().title}</Button>}
            </For>
          </List>
        </PullToRefresh>
      </List>
      <Hint x={960} width={540}>
        A remote has no pull: OK on Refresh calls refresh(), which shows the indicator, runs onRefresh and holds the list until it is done.
      </Hint>
    </Box>
  );
};

export const labels = () => {
  const feed = createFeed();
  return (
    <Box width={1500} height={700}>
      <PullToRefresh
        width={900}
        height={700}
        onRefresh={feed.refresh}
        labels={{ pull: "Kéo để làm mới", release: "Thả để làm mới", refreshing: "Đang làm mới…" }}
      >
        <List orientation="vertical" gap={8} autofocus>
          <For each={feed.items()} keyed={(item) => item.id}>
            {(item) => <Button width={880}>{item().title}</Button>}
          </For>
        </List>
      </PullToRefresh>
      <Hint x={960} width={540}>
        The labels in Vietnamese: give them from your app's languages, read where they draw, so a language switch changes them in place.
      </Hint>
    </Box>
  );
};
