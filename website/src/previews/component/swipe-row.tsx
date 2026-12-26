// Live versions of the examples on docs/component/swipe-row. The site's stage turns on drag scrolling and
// touch for this page's previews: swipe a row to the left with a finger or the mouse, or press Right.
import { For, createSignal } from "solid-js";
import { Box, Button, List, Text, useTheme } from "@tv-ui/component";
import { SwipeRow } from "@tv-ui/component/swipe-row";

const shows = ["Northern Line", "Harbour Lights", "The Long Way", "Second Act"].map((name, id) => ({ id, name }));

/** A row's text, centered top to bottom, in the theme's look. */
const Name = (props: { children: string }) => {
  const theme = useTheme();
  return (
    <Box height={96} direction="row" align="center" padding={[0, theme.spacing.lg]}>
      <Text fontSize={theme.typography.md.fontSize} lineHeight={theme.typography.md.lineHeight} color={theme.colors.foreground}>
        {props.children}
      </Text>
    </Box>
  );
};

export const usage = () => {
  const [items, setItems] = createSignal(shows, { ownedWrite: true });
  return (
    <List orientation="vertical" gap={24}>
      <List orientation="vertical" gap={12} autofocus>
        <For each={items()} keyed={(item) => item.id}>
          {(item) => (
            <SwipeRow
              width={900}
              height={96}
              label={item().name}
              actionLabel="Delete"
              onAction={() => setItems((list) => list.filter((other) => other.id !== item().id))}
            >
              <Name>{item().name}</Name>
            </SwipeRow>
          )}
        </For>
      </List>
      <Button variant="secondary" onPress={() => setItems(shows)}>
        Undo
      </Button>
    </List>
  );
};

export const anotherAction = () => {
  const [watched, setWatched] = createSignal(false, { ownedWrite: true });
  return (
    <SwipeRow
      width={900}
      height={96}
      autofocus
      label="Northern Line"
      actionLabel={watched() ? "Mark as new" : "Mark as watched"}
      tone="primary"
      onAction={() => setWatched((on) => !on)}
    >
      <Name>{watched() ? "Northern Line, watched" : "Northern Line"}</Name>
    </SwipeRow>
  );
};
