// Live versions of the examples on docs/base/list.
import { createSignal } from "solid-js";
import { Box, Button, List, Text, VirtualList } from "@tv-ui/base";
import { useLook, usePalette } from "./look";

const Item = (props: { label: string; width: number; height: number }) => {
  const p = usePalette();
  return (
    <Button label={props.label} width={props.width} height={props.height} style={useLook(p)}>
      <Text fontSize={30} color={p.text}>
        {props.label}
      </Text>
    </Button>
  );
};

export const usage = () => (
  <List orientation="vertical" gap={64} autofocus>
    <List gap={24} scroll="auto">
      <Item label="Home" width={200} height={64} />
      <Item label="Movies" width={200} height={64} />
      <Item label="Series" width={200} height={64} />
    </List>
    <List orientation="vertical" selected={1} wrap>
      <Item label="Profile" width={400} height={64} />
      <Item label="Settings" width={400} height={64} />
    </List>
  </List>
);

const page = (from: number) => Array.from({ length: 20 }, (_, i) => ({ title: `Movie ${from + i + 1}` }));

export const virtual = () => {
  const [movies, setMovies] = createSignal(page(0));
  const loadMore = () => setMovies((list) => [...list, ...page(list.length)]);
  return (
    <VirtualList each={movies()} displaySize={6} bufferSize={2} gap={24} width={1680} onEndReached={loadMore} autofocus>
      {(movie) => <Item label={movie().title} width={240} height={360} />}
    </VirtualList>
  );
};

/** A column of twelve rows in a clipping frame, 600 tall: it scrolls against the frame. */
const Column = (props: { title: string; margin?: number }) => {
  const p = usePalette();
  return (
    <Box direction="column" gap={16} width={584}>
      <Text fontSize={28} color={p.text}>
        {props.title}
      </Text>
      <Box width={584} height={600} clip>
        <List orientation="vertical" gap={16} width={584} scroll="edge" scrollMargin={props.margin}>
          {Array.from({ length: 12 }, (_, i) => (
            <Item label={`Row ${i + 1}`} width={584} height={120} />
          ))}
        </List>
      </Box>
    </Box>
  );
};

// Left: the plain edge scroll, the focused row at the frame's edge. Right: one row's room (136) kept
// above and below the focused row, so the next row always peeks in.
export const scrollMargin = () => (
  <List gap={48} x={0} autofocus>
    <Column title={`scroll="edge"`} />
    <Column title="scrollMargin={136}" margin={136} />
  </List>
);

const shelves = Array.from({ length: 30 }, (_, i) => ({ title: `Row ${i + 1}`, cards: Array.from({ length: i % 4 === 2 ? 3 : 24 }, (_c, j) => `${i + 1}.${j + 1}`) }));

// Thirty rows of up to 24 cards, only those near the view made: the focused row rests 64 below the
// frame's top and the focused card where its row starts, until a list reaches its end.
export const virtualScrollMargin = () => {
  const p = usePalette();
  return (
    <Box width={1760} height={900} clip>
      <VirtualList orientation="vertical" each={shelves} displaySize={3} gap={32} scrollMargin={{ start: 64, end: 900 - 64 - 260 }} autofocus>
        {(shelf) => (
          <Box direction="column" gap={12} height={260} width={1760}>
            <Text fontSize={28} lineHeight={36} color={p.text}>
              {shelf().title}
            </Text>
            <VirtualList each={shelf().cards} displaySize={7} gap={24} height={212} scrollMargin={{ start: 0, end: 1760 - 240 }}>
              {(card) => <Item label={card()} width={240} height={212} />}
            </VirtualList>
          </Box>
        )}
      </VirtualList>
    </Box>
  );
};
