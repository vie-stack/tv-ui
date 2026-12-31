// The page the held-key check drives: rows of picture cards with a title and a subtitle, as a home screen
// has, in a List of Lists or in a VirtualList of VirtualLists with the same `scrollMargin`.
import { For, createSignal, flush, onCleanup, untrack, type Element } from "solid-js";
import { Box, List, Text, VirtualList, useHost, usePointer, type HostAdapter, type HostNode } from "@tv-ui/base";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { Card } from "@tv-ui/block/card";

interface Film {
  id: string;
  title: string;
  subtitle: string;
  image: string;
}
interface Row {
  /** More room under the title, where the page's rows are of different heights. */
  extra: number;
  title: string;
  films: Film[];
}

/** Cards a row: no short row's cards are ever given to the row after as many again, as with an even number of lengths. */
const LENGTHS = [12, 6, 16, 9, 20, 14, 8, 24, 7, 18, 11];
const WIDTH = 150;
const TITLE = 50;
const GAP = 24;
const MARGIN = 60;
/** Room for the whole next row above and under the focused one, so a key moves the focus to a row that shows. */
const NEXT = 365;
/** From one row to the next. */
const PITCH = TITLE + 290 + GAP;
/** How much of a card shows before it is missed. */
const EDGE = 4;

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
      extra: [0, 40, 0, 90, 20][r % 5]!,
      films: Array.from({ length: LENGTHS[r % LENGTHS.length]! }, (_, c) => ({
        id: `${r}.${c}`,
        title: `Film ${c + 1} of row ${r + 1}`,
        subtitle: `Drama, ${1980 + ((r * 7 + c) % 45)}`,
        image: pictures[(r * 5 + c) % pictures.length]!,
      })),
    }));

  let host: HostAdapter;
  let uneven = false;
  let made = 0;
  let focused = "";
  // The longest time the focus stood still between two keys of a held one: a held key that waits for a row must go on.
  let [stood, since] = [0, 0];
  const moved = (now = performance.now()) => {
    if (since) stood = Math.max(stood, now - since);
    since = now;
  };
  // What is on the stage: each card and each row's title, with what it draws now.
  const cards = new Map<HostNode, () => Film>();
  const heads = new Map<HostNode, () => Row>();
  const on = <T,>(all: Map<HostNode, T>, node: HostNode, of: T) => {
    all.set(node, of);
    onCleanup(() => all.delete(node));
  };
  // The most cards made in one go (one task of the browser: no frame comes meanwhile) since the page's first frame.
  let most = 0;
  let go = 0;
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => (go = 0);
  const card = (film: () => Film) => {
    made++;
    if (!go++) {
      port2.postMessage(0);
      // A busy page may hold the message back for frames.
      requestAnimationFrame(() => (go = 0));
    }
    most = Math.max(most, go);
    let node: HostNode;
    const drawn = <Card ref={(n: HostNode) => (node = n)} item={film()} width={WIDTH} showText onFocusChange={(on) => void (on && ((focused = film().id), moved()))} />;
    on(cards, node!, film);
    return drawn;
  };
  const line = { orientation: "horizontal", gap: GAP, height: 290, scroll: "edge", scrollMargin: MARGIN } as const;
  const page = { orientation: "vertical", gap: GAP, scroll: "edge", scrollMargin: { start: NEXT, end: NEXT }, autofocus: true, x: 64 } as const;
  const head = (row: () => Row, cards: Element) => {
    let node: HostNode;
    const drawn = (
      <Box direction="column">
        <Box height={TITLE + (uneven ? row().extra : 0)} ref={(n: HostNode) => (node = n)}>
          <Text fontSize={32} lineHeight={40} color="#ffffffff">
            {row().title}
          </Text>
        </Box>
        {cards}
      </Box>
    );
    on(heads, node!, row);
    return drawn;
  };
  let pageList: HostNode | undefined;
  const listed = { ref: (n: HostNode) => (pageList = n) };
  const Home = (props: { kind: string; rows: Row[] }) => (
    <Box width={1920} height={1080} clip>
      {props.kind === "list" ? (
        <List {...page} {...listed}>
          <For each={props.rows}>
            {(row) =>
              head(
                () => row,
                <List {...line}>
                  <For each={row.films}>{(film) => card(() => film)}</For>
                </List>,
              )
            }
          </For>
        </List>
      ) : (
        <VirtualList {...page} {...listed} each={props.rows} displaySize={2} reuse={props.kind === "anew" ? false : undefined}>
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
      <ScrollBar target={() => pageList} show="never" />
    </Box>
  );

  const [scene, setScene] = createSignal<{ kind: string; rows: Row[] } | null>(null);
  render(() => {
    host = useHost();
    usePointer();
    return <For each={scene() ? [scene()!] : []}>{(s) => <Home kind={s.kind} rows={s.rows} />}</For>;
  });

  // Every frame since `watch(true)`: when it came, and whether the focused card showed whole then.
  let frames: { at: number; off: number; lost: boolean; holes: number }[] | undefined;
  /** How many cards of the rows on the screen are not there, or draw another film than their place's. */
  const holes = () =>
    untrack(() => {
      const rows = scene()?.rows ?? [];
      const drawn = new Map<string, number>();
      for (const [node, film] of cards) {
        const b = host.bounds?.(node);
        if (b && b.width > 0 && b.y < 1080 && b.y + b.height > 0) drawn.set(film().id, b.x);
      }
      let top: number | undefined;
      for (const [node, row] of heads) {
        const b = host.bounds?.(node);
        if (b && b.height > 0 && b.y < 1080 && b.y > -PITCH) top = b.y - rows.indexOf(row()) * PITCH;
      }
      if (top === undefined) return rows.length ? 1 : 0;
      let missing = 0;
      rows.forEach((row, r) => {
        const y = top! + r * PITCH + TITLE;
        if (y > 1080 - EDGE || y + 290 < EDGE) return;
        const from = row.films.map((film, c) => (drawn.has(film.id) ? drawn.get(film.id)! - c * (WIDTH + GAP) : undefined)).find((x) => x !== undefined) ?? 64;
        row.films.forEach((film, c) => {
          const x = from + c * (WIDTH + GAP);
          if (x < 1920 - EDGE && x + WIDTH > EDGE && Math.abs((drawn.get(film.id) ?? Infinity) - x) > 1) missing++;
        });
      });
      return missing;
    });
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
    frames.push({ at, off, lost: !node, holes: look ? holes() : 0 });
    requestAnimationFrame(tick);
  };
  let look = false;
  let keys = 0;
  let armed = false;
  // How long a key waited at most until the page heard it: a page at work hands none over.
  let late = 0;
  addEventListener(
    "keydown",
    (e) => {
      keys++;
      if (since) stood = Math.max(stood, performance.now() - since);
      late = Math.max(late, performance.now() - e.timeStamp);
      if (!armed) return;
      armed = false;
      frames = [];
      made = 0;
      [stood, since] = [0, performance.now()];
      requestAnimationFrame(tick);
    },
    true,
  );
  Object.assign(window, {
    /** Shows a page, and tells how long it took to make and to draw, and the cards made. */
    async start(kind: string, rows: number, differ = false) {
      uneven = differ;
      setScene(null);
      flush();
      await new Promise((r) => setTimeout(r, 300));
      made = 0;
      const data = { kind, rows: rowsOf(rows) };
      const from = performance.now();
      setScene(data);
      flush();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      most = 0;
      return { ms: performance.now() - from, made };
    },
    /** Follows every frame from the next key on; `missing`: and looks for cards that are missing, which takes time of its own. */
    watch(missing = false) {
      look = missing;
      frames = undefined;
      keys = late = 0;
      armed = true;
    },
    report() {
      const seen = frames!;
      frames = undefined;
      const long = seen.slice(1).map((f, i) => f.at - seen[i]!.at);
      const total = seen[seen.length - 1]!.at - seen[0]!.at;
      const cut = seen.slice(1).reduce((ms, f, i) => (f.off > 0.02 ? ms + long[i]! : ms), 0);
      // How long some card of a row on the screen was missing: the longest time in a row, and in all.
      let [hole, longest, all] = [0, 0, 0];
      seen.slice(1).forEach((f, i) => {
        hole = f.holes ? hole + long[i]! : 0;
        longest = Math.max(longest, hole);
        if (f.holes) all += long[i]!;
      });
      return {
        hole: longest,
        holes: all,
        most: Math.max(...seen.map((f) => f.holes)),
        fps: ((seen.length - 1) * 1000) / total,
        frames: seen.length - 1,
        worst: Math.max(...long),
        off: cut,
        lost: seen.filter((f) => f.lost).length,
        made,
        batch: most,
        late,
        stood,
        keys,
        focused,
      };
    },
    /** Where the page is scrolled to and how far it goes. */
    scrolled: () => host.listState?.(pageList!),
    /** The cards made since the last look began. */
    made: () => made,
  });

  // Opened with a page in the address: a cold start, the page as the first thing the tab does.
  const [kind, rows, missing] = location.hash.slice(1).split(",");
  const { start, watch } = window as unknown as { start(kind: string, rows: number): Promise<object>; watch(missing: boolean): void };
  if (kind)
    void start(kind, Number(rows)).then((at) => {
      Object.assign(window, { cold: at });
      watch(missing === "true");
      // Tells the check, which cannot ask while the page makes its next rows.
      console.log("first frame");
    });
}
