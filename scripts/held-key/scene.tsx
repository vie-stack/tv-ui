// The page the held-key check drives: rows of picture cards with a title and a subtitle, as a home screen
// has, in a List of Lists or in a VirtualList of VirtualLists with the same `scrollMargin`.
import { For, createSignal, flush, type Element } from "solid-js";
import { Box, List, Text, VirtualList, useHost, type HostAdapter, type HostNode } from "@tv-ui/base";
import { Card } from "@tv-ui/block/card";

interface Film {
  id: string;
  title: string;
  subtitle: string;
  image: string;
}
interface Row {
  title: string;
  films: Film[];
}

const LENGTHS = [12, 6, 16, 9, 20, 14, 8, 24];
const WIDTH = 150;
const TITLE = 50;
const GAP = 24;
const MARGIN = 60;
/** Room for the whole next row above and under the focused one, so a key moves the focus to a row that shows. */
const NEXT = 365;

const picture = (n: number) => {
  const c = document.createElement("canvas");
  c.width = 40;
  c.height = 60;
  const x = c.getContext("2d")!;
  x.fillStyle = `hsl(${(n * 47) % 360} 50% 45%)`;
  x.fillRect(0, 0, 40, 60);
  return c.toDataURL();
};

export function expose(render: (app: () => Element) => void) {
  const pictures = Array.from({ length: 24 }, (_, n) => picture(n));
  const rowsOf = (count: number): Row[] =>
    Array.from({ length: count }, (_, r) => ({
      title: `Row ${r + 1}`,
      films: Array.from({ length: LENGTHS[r % LENGTHS.length]! }, (_, c) => ({ id: `${r}.${c}`, title: `Film ${c + 1} of row ${r + 1}`, subtitle: `Drama, ${1980 + ((r * 7 + c) % 45)}`, image: pictures[(r * 5 + c) % pictures.length]! })),
    }));

  let host: HostAdapter;
  let made = 0;
  let focused = "";
  const card = (film: () => Film) => {
    made++;
    return <Card item={film()} width={WIDTH} showText onFocusChange={(on) => void (on && (focused = film().id))} />;
  };
  const line = { orientation: "horizontal", gap: GAP, height: 290, scroll: "edge", scrollMargin: MARGIN } as const;
  const page = { orientation: "vertical", gap: GAP, scroll: "edge", scrollMargin: { start: NEXT, end: NEXT }, autofocus: true, x: 64 } as const;
  const head = (row: () => Row, cards: Element) => (
    <Box direction="column">
      <Box height={TITLE}>
        <Text fontSize={32} lineHeight={40} color="#ffffffff">
          {row().title}
        </Text>
      </Box>
      {cards}
    </Box>
  );
  const Home = (props: { kind: string; rows: Row[] }) => (
    <Box width={1920} height={1080} clip>
      {props.kind === "list" ? (
        <List {...page}>
          <For each={props.rows}>{(row) => head(() => row, <List {...line}><For each={row.films}>{(film) => card(() => film)}</For></List>)}</For>
        </List>
      ) : (
        <VirtualList {...page} each={props.rows} displaySize={2} reuse={props.kind === "anew" ? false : undefined}>
          {(row) =>
            head(
              row,
              <VirtualList {...line} each={row().films} displaySize={8} reuse={props.kind === "anew" ? false : undefined}>
                {card}
              </VirtualList>,
            )
          }
        </VirtualList>
      )}
    </Box>
  );

  const [scene, setScene] = createSignal<{ kind: string; rows: Row[] } | null>(null);
  render(() => {
    host = useHost();
    return <For each={scene() ? [scene()!] : []}>{(s) => <Home kind={s.kind} rows={s.rows} />}</For>;
  });

  // Every frame since `watch(true)`: when it came, and whether the focused card showed whole then.
  let frames: { at: number; off: number; lost: boolean }[] | undefined;
  const tick = (at: number) => {
    if (!frames) return;
    const node = host.activeNode?.() as HostNode | null;
    const b = node && host.bounds?.(node);
    // How much of the card is off the screen, of 1. A focused stand-in, not a card yet, is all of it.
    let off = 1;
    if (b && b.width > 0 && b.height > 0) {
      const w = Math.min(1920, b.x + b.width) - Math.max(0, b.x);
      const h = Math.min(1080, b.y + b.height) - Math.max(0, b.y);
      off = 1 - (Math.max(0, w) * Math.max(0, h)) / (b.width * b.height);
    }
    frames.push({ at, off, lost: !node });
    requestAnimationFrame(tick);
  };
  let keys = 0;
  addEventListener("keydown", () => keys++, true);
  Object.assign(window, {
    /** Shows a page, and tells how long it took to make and to draw, and the cards made. */
    async start(kind: string, rows: number) {
      setScene(null);
      flush();
      await new Promise((r) => setTimeout(r, 300));
      made = 0;
      const data = { kind, rows: rowsOf(rows) };
      const from = performance.now();
      setScene(data);
      flush();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      return { ms: performance.now() - from, made };
    },
    watch() {
      frames = [];
      made = 0;
      keys = 0;
      requestAnimationFrame(tick);
    },
    report() {
      const seen = frames!;
      frames = undefined;
      const long = seen.slice(1).map((f, i) => f.at - seen[i]!.at);
      const total = seen[seen.length - 1]!.at - seen[0]!.at;
      const cut = seen.slice(1).reduce((ms, f, i) => (f.off > 0.02 ? ms + long[i]! : ms), 0);
      return { fps: ((seen.length - 1) * 1000) / total, worst: Math.max(...long), off: cut, lost: seen.filter((f) => f.lost).length, made, keys, focused };
    },
    /** The cards made since the last look began. */
    made: () => made,
  });
}
