// Live versions of the examples on docs/base/pull-to-refresh. The site's stage turns on drag scrolling,
// touch and the `pullToRefresh` extension for this page's previews only: pull a list down from its top
// with the mouse or a finger, past the line, and let go.
import { For, createSignal } from "solid-js";
import { Box, Focusable, List, Text } from "@tv-ui/base";
import { PullToRefresh, type PullToRefreshState } from "@tv-ui/base/pull-to-refresh";
import { useLook, usePalette } from "./look";

const rows = ["Inbox", "Updates", "Downloads", "Watchlist", "History", "Settings", "Help", "About"];

/** A list of rows in the preview's look, gaining a new one at its top on each refresh. */
function Rows(props: { items: () => { id: number; title: string }[] }) {
  const look = useLook();
  const p = usePalette();
  return (
    <List orientation="vertical" gap={8} autofocus>
      <For each={props.items()} keyed={(item) => item.id}>
        {(item) => (
          <Focusable label={item().title} width={880} height={72} style={look}>
            <Text fontSize={28} lineHeight={36} color={p.text}>
              {item().title}
            </Text>
          </Focusable>
        )}
      </For>
    </List>
  );
}

function createRows() {
  let next = rows.length;
  const [items, setItems] = createSignal(rows.map((title, id) => ({ id, title })), { ownedWrite: true });
  const refresh = () =>
    new Promise<void>((resolve) =>
      setTimeout(() => {
        const id = next++;
        setItems((list) => [{ id, title: `New message ${id - rows.length + 1}` }, ...list]);
        resolve();
      }, 1500),
    );
  return { items, refresh };
}

export const usage = () => {
  const p = usePalette();
  const r = createRows();
  return (
    <PullToRefresh width={900} height={640} onRefresh={r.refresh} dot={{ color: p.text }}>
      <Rows items={r.items} />
    </PullToRefresh>
  );
};

export const customIndicator = () => {
  const p = usePalette();
  const r = createRows();
  // A bar that fills toward the threshold, and what the pull says under it.
  const indicator = (state: PullToRefreshState) => (
    <Box width={state.width()} height={state.height()} direction="column" justify="center" align="center" gap={12}>
      <Box width={300} height={8} color={p.fill}>
        <Box width={state.phase() === "refreshing" ? 300 : 300 * state.progress()} height={8} color={p.accent} />
      </Box>
      <Text fontSize={24} lineHeight={32} color={p.subtle}>
        {state.label()}
      </Text>
    </Box>
  );
  return (
    <PullToRefresh width={900} height={640} onRefresh={r.refresh} indicatorHeight={120} indicator={indicator}>
      <Rows items={r.items} />
    </PullToRefresh>
  );
};
