// The specs of the `virtualScrollMargin` extension, part of the shared feature suite (./features.tsx):
// a VirtualList with `scrollMargin` against the same List. Each script of keys runs on both, and after
// every key the focused node, where it shows and how far each list scrolled must be the same.
import { expect, vi } from "vitest";
import { For, Show, createSignal, flush, onCleanup, untrack, type Element } from "solid-js";
import { Avatar, Badge, Box, Button, Highlight, Image, Label, List, Marquee, Progress, Rating, Tag, Text, VirtualList, type HostNode } from "@tv-ui/base";
import { ScrollBar } from "@tv-ui/base/scroll-bar";
import { Card } from "@tv-ui/block/card";
import type { ScrollMargin } from "@tv-ui/core";
import { forgetFocus, useFocusMemory } from "@tv-ui/app/focus-memory";
import type { FeatureApp, FeatureName } from "./features";

interface Suite {
  spec(title: string, fn: () => Promise<void>, timeout?: number): void;
  mount(ui: () => Element, extensions?: readonly FeatureName[]): Promise<FeatureApp>;
  cleanup(): void;
}

const EXTENSIONS: readonly FeatureName[] = ["overlay", "focusScope", "scroll", "nearestVisible", "virtualScrollMargin"];
const CARD = 200;
const ROW = 300;
const GAP = 20;

/** A padding of `block` above and below and `inline` at the sides. */
const side = (block = 0, inline = 0): [number, number, number, number] => [block, inline, block, inline];

interface RowData {
  id: string;
  cards: readonly string[];
}
const row = (r: number, n: number): RowData => ({ id: `r${r}`, cards: Array.from({ length: n }, (_, c) => `${r}.${c}`) });
/** Rows of 12, 3, 30 and 7 cards, in turn: a far card, then a short row. */
const rowsOf = (count: number) => Array.from({ length: count }, (_, r) => row(r, [12, 3, 30, 7][r % 4]!));

interface HomeOptions {
  margin?: number | ScrollMargin;
  /** The rows' own margin. */
  cardMargin?: number | ScrollMargin;
  padding?: number;
  scroll?: "auto" | "edge";
  /** The VirtualLists' items read `item()` once, as they are made, so none is given another item. Default: read where drawn, so they are. */
  once?: boolean;
  /** How many cards the rows say they show. Default: 8. */
  displaySize?: number;
}

/** A screen of rows of cards, each a List or a VirtualList, under a header that takes `header()` of the stage. */
function home(kind: "list" | "virtual", initial: readonly RowData[], options: HomeOptions = {}) {
  const [rows, setRows] = createSignal(initial);
  const [header, setHeader] = createSignal(0);
  const refs = { page: undefined as HostNode | undefined, row: new Map<HostNode, () => RowData>() };
  const rowNode = (id: string) => [...refs.row].find(([, data]) => untrack(data).id === id)?.[0];
  const made = vi.fn();
  /** The cards that read their text at once, as they are made or given another item: one set for each time some did. */
  const drawn: Set<string>[] = [];
  let open = false;
  const draw = (id: string) => {
    if (!open) {
      drawn.push(new Set());
      open = true;
      void Promise.resolve().then(() => (open = false));
    }
    drawn[drawn.length - 1]!.add(id);
    return id;
  };
  const margin = () => options.margin ?? 60;
  const nodes = new Set<HostNode>();
  const card = (id: () => string) => {
    made();
    let node: HostNode | undefined;
    onCleanup(() => nodes.delete(node!));
    return (
      <Button ref={(n: HostNode) => void nodes.add((node = n))} label={id()} width={CARD} height={ROW - 40}>
        <Text>{draw(id())}</Text>
      </Button>
    );
  };
  // A row given another item is that item's row from then on.
  const own = (data: () => RowData, n: HostNode) => {
    refs.row.set(n, data);
    onCleanup(() => refs.row.delete(n));
  };
  const line = (data: () => RowData) => {
    let node: HostNode | undefined;
    const common = { ref: (n: HostNode) => (node = n), height: ROW, gap: GAP, padding: side(0, options.padding), scroll: options.scroll, scrollMargin: options.cardMargin ?? margin() } as const;
    const list =
      kind === "list" ? (
        <List {...common}>
          <For each={data().cards}>{(id) => card(() => id)}</For>
        </List>
      ) : (
        <VirtualList {...common} each={data().cards} displaySize={options.displaySize ?? 8}>
          {(id) => (options.once ? card(((it) => () => it)(id())) : card(id))}
        </VirtualList>
      );
    own(data, node!);
    return list;
  };
  const page = () => {
    const common = { ref: (n: HostNode) => (refs.page = n), orientation: "vertical", gap: GAP, padding: side(options.padding, 0), scroll: options.scroll, scrollMargin: margin(), autofocus: true } as const;
    return (
      <Box y={header()} width={1920} height={1080 - header()} clip>
        {kind === "list" ? (
          <List {...common}>
            <For each={rows()}>{(data) => line(() => data)}</For>
          </List>
        ) : (
          <VirtualList {...common} each={rows()} displaySize={4}>
            {(data) => (options.once ? line(((it) => () => it)(data())) : line(data))}
          </VirtualList>
        )}
      </Box>
    );
  };
  return { refs, nodes, rowNode, made, drawn, setRows, setHeader, ui: () => <Box width={1920} height={1080}>{page()}</Box> };
}
type Home = ReturnType<typeof home>;

/** Lets every layout and what it starts settle, before the next frame. */
const settle = async (a: FeatureApp) => {
  for (let i = 0; i < 4; i++) {
    await a.layout();
    await a.wait(0);
  }
};

/** Where the focused node shows, from the start of what cuts it, once every scroll got where it is going. */
const placeOf = (a: FeatureApp) => {
  const host = a.host();
  const node = host.activeNode!();
  return node ? { x: Math.round(-host.view!(node, "horizontal").start), y: Math.round(-host.view!(node, "vertical").start) } : null;
};

/** What shows: the focused card, where it shows on the stage, and where the page and its row are scrolled to. */
const snapshot = (a: FeatureApp, h: Home) => {
  const host = a.host();
  const label = a.focused();
  const r = label?.split(".")[0];
  const state = (list: HostNode | undefined) => {
    const s = list && host.listState!(list);
    return s ? { offset: Math.round(s.offset), max: Math.round(s.max), selected: s.selected } : null;
  };
  return { focused: label, at: placeOf(a), page: state(h.refs.page), row: r === undefined ? null : state(h.rowNode(`r${r}`)) };
};

/** Every card that shows, wholly or in part, in the rows that show is made. */
const expectShown = (a: FeatureApp, h: Home, rows: readonly RowData[]) => {
  const labels = new Set(a.labels());
  const host = a.host();
  const page = host.listState!(h.refs.page!)!.offset;
  rows.forEach((data, r) => {
    const top = r * (ROW + GAP) - page;
    if (top + ROW <= 0 || top >= 1080) return;
    const list = h.rowNode(data.id);
    expect(list, `row ${data.id} at ${top}`).toBeDefined();
    for (let n: HostNode | null = list!; n; n = host.parentNode!(n)) expect((n as { alpha?: number }).alpha, `row ${data.id} at ${top} is drawn`).not.toBe(0);
    const at = host.listState!(list!)!.offset;
    data.cards.forEach((id, c) => {
      const x = c * (CARD + GAP) - at;
      if (x + CARD > 0 && x < 1920) expect(labels.has(id), `card ${id} at ${x},${top}`).toBe(true);
    });
  });
};

const KEYS: Record<string, string> = { D: "ArrowDown", U: "ArrowUp", L: "ArrowLeft", R: "ArrowRight" };

/** The specs. `spec` skips what the adapter cannot do; `mount` mounts with the pointer on. */
export function virtualMarginSpecs({ spec, mount, cleanup }: Suite): void {
  /** Runs `script` on the List and on the VirtualList: after each key they must show the same. */
  const compare = async (rows: readonly RowData[], options: HomeOptions, script: (a: FeatureApp, h: Home, note: (step: string) => Promise<void>) => Promise<void>, extensions = EXTENSIONS) => {
    const runs: { step: string; at: ReturnType<typeof snapshot> }[][] = [];
    // The VirtualList twice where it is short: its items given others as they leave, then made anew.
    for (const [kind, once] of [["list", false], ["virtual", false], ...(rows.length < 20 ? [["virtual", true] as const] : [])] as const) {
      const h = home(kind, rows, { ...options, once });
      const a = await mount(h.ui, extensions);
      await settle(a);
      const log: (typeof runs)[number] = [];
      const note = async (step: string) => {
        // The focus is never lost, not even before the next layout.
        expect(a.focused(), `${kind}: ${step}`).toBeDefined();
        await settle(a);
        log.push({ step, at: snapshot(a, h) });
      };
      await note("start");
      await script(a, h, note);
      runs.push(log);
      cleanup();
    }
    for (const run of runs.slice(1)) expect(run).toEqual(runs[0]);
    return runs[0]!;
  };
  /** Presses each key of `keys` (D, U, L, R), noting what shows after each. */
  const press = async (a: FeatureApp, keys: string, note: (step: string) => Promise<void>, check?: () => void) => {
    let i = 0;
    for (const k of keys) {
      await a.key(KEYS[k]!);
      await note(`${i++} ${k}`);
      check?.();
    }
  };
  const times = (k: string, n: number) => k.repeat(n);

  /** Has each card take 5 ms to make, as on a slow TV, for as long as `use` runs: on the page's clock, which `mount` sets. */
  const slowCards = async (h: Home, use: () => Promise<void>) => {
    const now = performance.now;
    let spent = 0;
    h.made.mockImplementation(() => void (spent += 5));
    performance.now = () => now.call(performance) + spent;
    try {
      await use();
    } finally {
      performance.now = now;
    }
  };

  for (const count of [12, 40]) {
    for (const [name, options] of [
      ["a number", { margin: 60 }],
      ["start and end", { margin: { start: 120, end: 200 }, cardMargin: { start: 90, end: 260 } }],
      ["scroll edge with padding", { margin: { start: 80, end: 40 }, scroll: "edge", padding: 48 }],
      ['align "center"', { margin: { align: "center", start: 60, end: 60 }, padding: 32 }],
    ] as const) {
      spec(`virtualScrollMargin: ${count} rows, ${name}: every key focuses the same card at the same place as in a List, both ways, ends included`, async () => {
        const rows = rowsOf(count);
        const log = await compare(rows, options, async (a, _h, note) => {
          // Along a long row and back, into short rows from a far card, down the page and up again.
          await press(a, times("R", 13) + times("L", 4) + "D" + times("R", 4) + "D" + times("R", 31), note);
          await press(a, times("D", count) + times("U", count) + "DD" + times("L", 12), note);
        });
        expect(log.some((s) => s.at.focused === `${count - 1}.0`)).toBe(true);
      }, 60_000);
    }
  }

  spec("virtualScrollMargin: the focused row rests `start` from the view's start going up and `end` before its end going down, and so does each card in its row", async () => {
    const P = 60;
    const h = home("virtual", rowsOf(16), { margin: P, scroll: "edge" });
    const a = await mount(h.ui, EXTENSIONS);
    await settle(a);
    const go = async (k: string, n: number) => {
      for (let i = 0; i < n; i++) {
        await a.key(KEYS[k]!);
        await settle(a);
      }
      return placeOf(a)!;
    };
    // Rows of 300 in a view of 1080, cards of 200 in a view of 1920.
    expect((await go("D", 6)).y).toBeCloseTo(1080 - P - ROW, 0);
    expect((await go("R", 12)).x).toBeCloseTo(1920 - P - CARD, 0);
    expect((await go("L", 10)).x).toBeCloseTo(P, 0);
    expect((await go("U", 4)).y).toBeCloseTo(P, 0);
    // The list's ends win: the first row at the view's top.
    expect((await go("U", 2)).y).toBeCloseTo(0, 0);
    cleanup();
  });

  spec("virtualScrollMargin: with the default scroll every key rests the focused row and card at `start`, both ways, in a List and in a VirtualList", async () => {
    // Read as places, not only against each other: a list that never scrolls would match one that does not either.
    const P = 64;
    const margin = (size: number, view: number) => ({ start: P, end: view - P - size });
    for (const kind of ["list", "virtual"] as const) {
      const h = home(kind, rowsOf(16), { margin: margin(ROW, 1080), cardMargin: margin(CARD, 1920) });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      const go = async (k: string, n: number) => {
        for (let i = 0; i < n; i++) {
          await a.key(KEYS[k]!);
          await settle(a);
          const at = placeOf(a)!;
          expect(k === "D" || k === "U" ? at.y : at.x, `${kind}: ${k} ${i}`).toBeCloseTo(P, 0);
        }
      };
      await go("D", 6);
      await go("R", 10);
      await go("L", 8);
      await go("U", 4);
      cleanup();
    }
  });

  /**
   * The keys as the window hears them first, before the adapter. `press` gives the list one more keydown `ms` after the last
   * (and with `up` its keyup), and tells whether it reached the adapter.
   */
  const windowKeys = (a: FeatureApp) => {
    const heard = new Map<string, Set<(e: unknown) => void>>([["keydown", new Set()], ["keyup", new Set()]]);
    vi.stubGlobal("addEventListener", (type: string, listener: (e: unknown) => void) => void heard.get(type)?.add(listener));
    vi.stubGlobal("removeEventListener", (type: string, listener: (e: unknown) => void) => void heard.get(type)?.delete(listener));
    let time = 1000;
    const send = (type: string, key: string, repeat: boolean) => {
      let taken = false;
      const e = { type, key, repeat, timeStamp: time, preventDefault() {}, stopImmediatePropagation: () => void (taken = true) };
      for (const listener of heard.get(type)!) listener(e);
      return !taken;
    };
    return {
      heard,
      async press(key: string, { ms = 100, repeat = false, up = false } = {}) {
        time += ms;
        const goes = send("keydown", key, repeat);
        if (goes) await (repeat ? a.repeat(key, 0) : a.key(key));
        if (up) send("keyup", key, false);
        flush();
        return goes;
      },
    };
  };

  for (const motion of [true, false])
    spec(`virtualScrollMargin: a held key goes on to a row once it has its cards, made a few at a time, and never shows one without them${motion ? "" : ", also without the motion extension"}`, async () => {
      const rows = rowsOf(40);
      const h = home("virtual", rows, { margin: 60 });
      let a!: FeatureApp;
      const keys = windowKeys({ key: (k: string) => a.key(k), repeat: (k: string, ms?: number) => a.repeat(k, ms) } as FeatureApp);
      a = await mount(h.ui, motion ? [...EXTENSIONS, "motion"] : EXTENSIONS);
      await slowCards(h, async () => {
        await settle(a);
        await keys.press("ArrowDown");
        const passed: boolean[] = [];
        for (let i = 0; i < 200 && a.focused() !== "39.0"; i++) {
          const [made, at] = [h.made.mock.calls.length, Number(a.focused()!.split(".")[0])];
          passed.push(await keys.press("ArrowDown", { ms: 33, repeat: true }));
          // The key itself makes no card: they were there.
          expect(h.made.mock.calls.length - made, `row ${at}`).toBe(0);
          expect(Number(a.focused()!.split(".")[0]) - at).toBe(passed[passed.length - 1] ? 1 : 0);
          await a.layout();
          expectShown(a, h, rows);
          await a.wait(33);
        }
        // It got to the end, and waited on its way there.
        expect(a.focused()).toBe("39.0");
        expect(passed).toContain(false);
      });
      cleanup();
      expect(keys.heard.get("keydown")!.size).toBe(0);
      expect(keys.heard.get("keyup")!.size).toBe(0);
      vi.unstubAllGlobals();
    });

  spec("virtualScrollMargin: every press of a key let go in between is heard, also those that come together after a long frame", async () => {
    const rows = rowsOf(40);
    const h = home("virtual", rows, { margin: 60 });
    let a!: FeatureApp;
    const keys = windowKeys({ key: (k: string) => a.key(k) } as FeatureApp);
    a = await mount(h.ui, [...EXTENSIONS, "motion"]);
    await settle(a);
    // No frame between them: no row is made ahead.
    for (const k of "DDDDRDDDDRDDDDRDDDD") expect(await keys.press(KEYS[k]!, { up: true })).toBe(true);
    await a.layout();
    expect(a.focused()).toMatch(/^16\./);
    expectShown(a, h, rows);
    cleanup();
    vi.unstubAllGlobals();
  });

  spec("virtualScrollMargin: a card made of the kit's pictures and texts is given the next item, not made anew", async () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ name: `I ${i}`, src: `/${i}.jpg` }));
    type Item = () => (typeof items)[number];
    for (const [name, draw] of [
      ["Image", (item: Item) => <Image src={item().src} width={300} height={150} fadeIn={{ duration: 100 }} placeholder={<Text>{item().name}</Text>} fallback={<Text>{item().name}</Text>} />],
      ["Avatar", (item: Item) => <Avatar src={item().src} name={item().name} size={80} />],
      ["Marquee", (item: Item) => <Marquee width={200} fontSize={20} lineHeight={24}>{item().name}</Marquee>],
      ["Highlight", (item: Item) => <Highlight>{item().name}</Highlight>],
      ["Badge", (item: Item) => <Badge>{item().name}</Badge>],
      ["Card", (item: Item) => <Card item={{ id: item().name, title: item().name, image: item().src }} width={200} />],
      ["Tag", (item: Item) => <Tag interactive={false}>{item().name}</Tag>],
      ["Label", (item: Item) => <Label>{item().name}</Label>],
      ["Rating", (item: Item) => <Rating value={item().name.length} readOnly />],
      ["Progress", (item: Item) => <Progress value={item().name.length} width={200} />],
    ] as const) {
      const made = vi.fn();
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <VirtualList orientation="vertical" gap={10} scrollMargin={40} autofocus each={items} displaySize={5}>
              {(item) => {
                made();
                if (name === "Card") return draw(item);
                return (
                  <Button label={item().name} width={1000} height={200}>
                    {draw(item)}
                  </Button>
                );
              }}
            </VirtualList>
          </Box>
        ),
        [...EXTENSIONS, "image"],
      );
      await settle(a);
      await a.wait(2000);
      const before = made.mock.calls.length;
      for (let i = 1; i < 40; i++) {
        await a.key("ArrowDown");
        await settle(a);
      }
      expect(a.focused(), name).toBe("I 39");
      expect.soft(made.mock.calls.length, name).toBe(before);
      cleanup();
    }
  });

  spec("virtualScrollMargin: a row that comes onto the screen as it is made has every card that shows, also where displaySize says fewer", async () => {
    const rows = Array.from({ length: 40 }, (_, r) => row(r, 30));
    const h = home("virtual", rows, { margin: 60, displaySize: 4 });
    const a = await mount(h.ui, EXTENSIONS);
    await settle(a);
    // No wait between: each row is made for the key that shows it.
    for (let i = 0; i < 30; i++) {
      await a.key("ArrowDown");
      const labels = new Set(a.labels());
      // Before any layout tells how long its cards are.
      for (let c = 0; c < 8; c++) expect(labels.has(`${i + 1}.${c}`), `card ${i + 1}.${c}`).toBe(true);
    }
    cleanup();
  });

  spec("virtualScrollMargin: a held key, turned round while the list moves, focuses the same cards as a List, with every card that shows made", async () => {
    const rows = rowsOf(40);
    const run = async (kind: "list" | "virtual") => {
      const h = home(kind, rows, { margin: 60 });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      a.ease?.();
      const seen: (string | undefined)[] = [];
      const held = async (k: string, n: number) => {
        await a.key(KEYS[k]!);
        seen.push(a.focused());
        for (let i = 0; i < n; i++) {
          await a.repeat(KEYS[k]!, 32);
          seen.push(a.focused());
          expect(a.focused(), `${kind} ${k} ${i}`).toBeDefined();
          await a.layout();
          expectShown(a, h, rows);
        }
        await a.wait(300);
      };
      for (const [k, n] of [["D", 1], ["R", 1], ["D", 25], ["U", 9], ["D", 5], ["R", 20], ["L", 6], ["R", 12], ["U", 30], ["D", 60], ["U", 60]] as const) await held(k, n);
      await a.wait(600);
      await settle(a);
      const end = snapshot(a, h);
      const count = a.labels().length;
      cleanup();
      return { seen, end, count };
    };
    const list = await run("list");
    const virtual = await run("virtual");
    expect(virtual.seen).toEqual(list.seen);
    expect(virtual.end).toEqual(list.end);
    expect(list.count).toBe(rows.reduce((sum, r) => sum + r.cards.length, 0));
    // A page of up to 48 rows has them all once it rests, about 32 cards of each at most: no key held later makes any.
    expect(virtual.count).toBeGreaterThanOrEqual(rows.reduce((sum, r) => sum + Math.min(32, r.cards.length), 0));
    // A few more wait out of sight, where a longer row's cards went to a shorter one while a key was held.
    expect(virtual.count).toBeLessThan(list.count + 30);
  });

  // `gap`: from one key to the next; a slow repeat (5 keys a second, as some remotes do) leaves room for all that is made in between.
  for (const gap of [100, 200])
    spec(`virtualScrollMargin: a key held at ${1000 / gap} a second makes no card, also from a page's first: a short row given a longer one has the cards for it, and each row is back where it was`, async () => {
      // Five lengths in turn: a row is given the items of a shorter or a longer one. More rows than keep their own.
      const rows = Array.from({ length: 53 }, (_, r) => row(r, [12, 3, 30, 7, 9][r % 5]!));
      const last = rows.length - 1;
      const h = home("virtual", rows, { margin: 60 });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      // A far card in the first row, remembered while its row holds others.
      for (let i = 0; i < 9; i++) await a.key("ArrowRight");
      await settle(a);
      const first = snapshot(a, h);
      expect(first.focused).toBe("0.9");
      await a.wait(4000);
      h.made.mockClear();
      const held = async (k: string) => {
        await a.key(k);
        for (let i = 1; i < last; i++) {
          for (let at = 0; at < gap - 50; at += 50) {
            await a.wait(50);
            expectShown(a, h, rows);
          }
          await a.repeat(k, 50);
          await a.layout();
          expect(a.focused(), `${k} ${i}`).toBeDefined();
          expectShown(a, h, rows);
        }
        await a.wait(1500);
      };
      await held("ArrowDown");
      expect(a.focused()).toBe(`${last}.0`);
      await held("ArrowUp");
      expect(snapshot(a, h)).toEqual(first);
      expect(h.made).not.toHaveBeenCalled();
      cleanup();
    }, 60_000);

  spec("virtualScrollMargin: a held key finds the next row ready: its cards are given their items a few a frame before the key that shows it", async () => {
    const rows = Array.from({ length: 64 }, (_, r) => row(r, 12));
    const h = home("virtual", rows, { margin: 60, scroll: "edge" });
    const a = await mount(h.ui, EXTENSIONS);
    await settle(a);
    await a.wait(4000);
    for (const k of ["ArrowDown", "ArrowUp"]) {
      h.drawn.length = 0;
      await a.key(k);
      for (let i = 1; i < 63; i++) await a.repeat(k, 100);
      // The rows made while the page rested first, then those given others' items.
      expect(h.drawn.length, k).toBeGreaterThan(10);
      expect(Math.max(...h.drawn.map((cards) => cards.size)), k).toBeLessThanOrEqual(3);
      await a.wait(1000);
    }
    cleanup();
  });

  spec("virtualScrollMargin: the first frame makes no card out of view, and a key held at once never shows a row with a card missing, and makes no row before the keys need it", async () => {
    for (const once of [false, true])
      for (const gap of [32, 200]) {
        // Ten cards of a row show: a short row first, whose cards are too few for the next.
        const rows = Array.from({ length: 40 }, (_, r) => row(r, [3, 12, 7, 30, 9][r % 5]!));
        const h = home("virtual", rows, { margin: 60, once });
        const a = await mount(h.ui, EXTENSIONS);
        // Of 12 rows at most, for the first keys.
        expect(h.made.mock.calls.length).toBeLessThan(once ? 60 : 100);
        // Cards slow to make: what is made ahead takes many goes.
        await slowCards(h, async () => {
          const start = h.made.mock.calls.length;
          for (let r = 1; r < 40; r++) {
            await a.repeat("ArrowDown", gap);
            expect(a.focused(), `row ${r}`).toBe(`${r}.0`);
            await a.layout();
            expectShown(a, h, rows);
          }
          const held = h.made.mock.calls.length;
          if (once) return;
          // The rows left behind are used again; once the keys rest, the page makes the others.
          expect(held - start).toBeLessThan(100);
          await a.wait(20_000);
          expect(h.made.mock.calls.length).toBeGreaterThan(held + 100);
        });
        cleanup();
      }
  }, 60_000);

  spec("virtualScrollMargin: a card a shorter row has no item for stays on the stage, where a renderer does not free it", async () => {
    // Rows of 24 cards, given at once to rows of 6, and those to rows of 16.
    const h = home("virtual", Array.from({ length: 60 }, (_, r) => row(r, r < 14 ? 24 : r < 34 ? 6 : 16)), { margin: 60 });
    const a = await mount(h.ui, EXTENSIONS);
    const { childNodes, parentNode } = a.host();
    for (let r = 1; r < 60; r++) {
      await a.repeat("ArrowDown", 100);
      for (const card of h.nodes)
        for (let n = card; n !== h.refs.page; n = parentNode!(n)!) {
          const around = parentNode!(n);
          if (!around || !childNodes!(around).includes(n)) throw new Error(`row ${r}: a card, or a box around it, is off the stage`);
        }
    }
    expect(h.nodes.size).toBeGreaterThan(50);
  }, 60_000);

  spec("virtualScrollMargin: the rows far from the view may be left out of the drawing, and are back before they show, however the page moves", async () => {
    for (const count of [12, 40, 60]) {
      const rows = Array.from({ length: count }, (_, r) => row(r, 5));
      const h = home("virtual", rows, { margin: 60 });
      const a = await mount(h.ui, EXTENSIONS);
      await a.wait(4000);
      await settle(a);
      const host = a.host();
      const out = () => rows.filter((data) => {
        for (let n: HostNode | null = h.rowNode(data.id) ?? null; n; n = host.parentNode!(n)) if ((n as { alpha?: number }).alpha === 0) return true;
        return false;
      }).length;
      const left = out();
      // @solidtv/renderer passes by what is off the screen itself.
      if (left) expect(left).toBeGreaterThanOrEqual(Math.min(count, 48) - 9);
      expectShown(a, h, rows);
      for (let i = 0; i < count; i++) {
        await a.repeat("ArrowDown", 32);
        expectShown(a, h, rows);
      }
      // Back to the first row at once, over all the rows between.
      host.restoreList!(h.refs.page!, { offset: 0, selected: 0 });
      await a.layout();
      expectShown(a, h, rows);
      for (let i = 0; i < 30; i++) {
        await a.wheel(400, 300, 0, 400);
        expectShown(a, h, rows);
      }
      await a.wait(3000);
      expectShown(a, h, rows);
      // Those left behind are out again.
      expect(out()).toBeGreaterThanOrEqual(left && Math.min(count, 48) - 9);
      cleanup();
    }
  }, 60_000);

  spec("virtualScrollMargin: rows are made ahead a few cards at a time, no frame waits for more than a row or two, and Right held along a row stops it as Down does", async () => {
    const rows = Array.from({ length: 40 }, (_, r) => row(r, 12));
    const h = home("virtual", rows, { margin: 60 });
    const a = await mount(h.ui, EXTENSIONS);
    await slowCards(h, async () => {
      const count = () => h.made.mock.calls.length;
      let was = count();
      let most = 0;
      const frame = async () => {
        await a.wait(16);
        most = Math.max(most, count() - was);
        was = count();
      };
      for (let i = 0; i < 12; i++) await frame();
      expect(was).toBeGreaterThan(60);
      // 50 ms of making, and the row begun in it.
      expect(most).toBeLessThanOrEqual(10 + 12);
      expect(was).toBeLessThan(40 * 12);
      await a.repeat("ArrowRight", 16);
      const held = count();
      for (let i = 0; i < 9; i++) await a.repeat("ArrowRight", 100);
      expect(a.focused()).toBe("0.10");
      expect(count()).toBe(held);
      // Presses that follow one another keep their frames too, while the next rows are there.
      await a.wait(700);
      expect(count()).toBe(held);
      // It goes on once the keys rest, in shorter goes.
      await a.wait(500);
      was = count();
      most = 0;
      for (let i = 0; i < 30; i++) await frame();
      expect(was).toBeGreaterThan(held);
      expect(most).toBeLessThanOrEqual(3 + 12);
    });
    cleanup();
  });

  spec("virtualScrollMargin: a list of a few items, all made at once, keeps them and the focus as it grows into a long one", async () => {
    for (const first of [2, 0]) {
      const all = Array.from({ length: 30 }, (_, r) => row(r, [12, 3, 30][r % 3]!));
      const h = home("virtual", all.slice(0, first), { margin: 60 });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      expect(h.made).toHaveBeenCalledTimes(first ? 15 : 0);
      if (!first) h.setRows(all.slice(0, 2));
      await settle(a);
      expect(h.made).toHaveBeenCalledTimes(15);
      if (!a.focused()) a.host().focus(h.refs.page!);
      await a.key("ArrowRight");
      await a.key("ArrowRight");
      await a.key("ArrowDown");
      await settle(a);
      const node = a.host().activeNode!();
      const at = snapshot(a, h);
      const labels = a.labels();
      h.setRows(all);
      await settle(a);
      expect(a.host().activeNode!()).toBe(node);
      expect(snapshot(a, h).at).toEqual(at.at);
      expect(a.labels()).toEqual(expect.arrayContaining([...labels]));
      await a.wait(6000);
      for (let r = 2; r < 30; r++) {
        await a.key("ArrowDown");
        await settle(a);
        expect(a.focused()!.split(".")[0]).toBe(`${r}`);
        expectShown(a, h, all);
      }
      // Items put in front of the focused one leave it where it is.
      h.setRows([row(100, 4), ...all]);
      await settle(a);
      expect(a.focused()!.split(".")[0]).toBe("29");
      cleanup();
    }
  });

  spec("virtualScrollMargin: an item read once as it is made, or `reuse={false}`, is made anew; read where it is drawn, or with `reuse`, it is given the next item", async () => {
    const items = Array.from({ length: 60 }, (_, i) => `I ${i}`);
    for (const [name, reuse, once, anew] of [
      ["read where drawn", undefined, false, false],
      ["read once", undefined, true, true],
      ["reuse={false}", false, false, true],
    ] as const) {
      const made = vi.fn();
      const gone = vi.fn();
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <VirtualList orientation="vertical" gap={10} scrollMargin={40} autofocus each={items} displaySize={5} reuse={reuse}>
              {(item, index) => {
                made();
                onCleanup(gone);
                const label = once ? ((it) => () => it)(item()) : item;
                return <Button label={`${label()} at ${index()}`} width={1000} height={200} />;
              }}
            </VirtualList>
          </Box>
        ),
        EXTENSIONS,
      );
      await settle(a);
      await a.wait(2000);
      const before = made.mock.calls.length;
      for (let i = 1; i < 40; i++) {
        await a.key("ArrowDown");
        await settle(a);
        expect(a.focused(), name).toBe(`I ${i} at ${i}`);
      }
      if (anew) expect(made.mock.calls.length, name).toBeGreaterThan(38);
      else {
        expect(made.mock.calls.length, name).toBe(before);
        expect(gone, name).not.toHaveBeenCalled();
      }
      cleanup();
    }
  });

  spec("virtualScrollMargin: rows fetched again as new objects keep the focused card, and a row that goes gives up the focus as in a List", async () => {
    // A page made whole, which takes its window as its items change, and one with a window.
    for (const count of [12, 16]) {
      const rows = rowsOf(count);
      const h = home("virtual", rows, { margin: 60 });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      for (const k of "DDRRRR") await a.key(KEYS[k]!);
      await settle(a);
      const before = snapshot(a, h);
      expect(before.focused).toBe("2.4");
      const node = a.host().activeNode!();
      h.setRows(rowsOf(count));
      await settle(a);
      expect(snapshot(a, h)).toEqual(before);
      expect(a.host().activeNode!()).toBe(node);
      // The focused row goes as a new one comes at the end: its focus is not handed to that one.
      h.setRows((all) => [...all.filter((r) => r.id !== "r2"), rowsOf(count + 1)[count]!]);
      await settle(a);
      expect(a.focused() ?? "").not.toMatch(new RegExp(`^${count}\\.`));
      cleanup();
    }
  });

  spec("virtualScrollMargin: a key makes the next items only: none for a key that scrolls nothing", async () => {
    const h = home("virtual", rowsOf(16), { margin: 60, scroll: "edge" });
    const a = await mount(h.ui, EXTENSIONS);
    await settle(a);
    // The rows and cards for the next keys are made at rest, one a frame.
    await a.wait(4000);
    h.made.mockClear();
    for (let i = 0; i < 4; i++) await a.key("ArrowRight");
    await a.wait(1000);
    expect(h.made).not.toHaveBeenCalled();
    cleanup();
  });

  spec("virtualScrollMargin: listState and restoreList count every item, as a List's do", async () => {
    const states: unknown[] = [];
    for (const kind of ["list", "virtual"] as const) {
      const h = home(kind, rowsOf(16), { margin: 60, padding: 30 });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      const host = a.host();
      const out: unknown[] = [host.listState!(h.refs.page!)];
      for (const state of [{ offset: 1700, selected: 7 }, { offset: 99999, selected: 11 }, { offset: 0, selected: 0 }]) {
        out.push(host.restoreList!(h.refs.page!, state));
        await settle(a);
        out.push(host.listState!(h.refs.page!));
        // The list hands the focus to the item it remembers, also one that was never made.
        host.focus(h.refs.page!, { instant: true });
        await settle(a);
        out.push(a.focused(), host.listState!(h.refs.page!));
      }
      states.push(out);
      cleanup();
    }
    expect(states[1]).toEqual(states[0]);
  });

  spec("virtualScrollMargin: Back gives the focus to the same card of a lower row, no longer made, with both lists where they were", async () => {
    const results: unknown[] = [];
    for (const kind of ["list", "virtual"] as const) {
      const [entry, setEntry] = createSignal("home");
      forgetFocus("home");
      forgetFocus("player");
      const rows = rowsOf(40);
      let h!: Home;
      let frame: HostNode | undefined;
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box ref={(n: HostNode) => (frame = n)} width={1920} height={1080}>
            <Show when={entry()} keyed>
              {(screen) => (screen === "home" ? (h = home(kind, rows, { margin: 60 })).ui() : <Button autofocus label="Player" width={200} height={80} />)}
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, EXTENSIONS);
      await settle(a);
      for (const k of times("D", 22) + times("R", 17) + "LL") {
        await a.key(KEYS[k]!);
        await settle(a);
      }
      const before = snapshot(a, h);
      expect(before.focused).toBe("22.15");
      setEntry("player");
      await settle(a);
      expect(a.focused()).toBe("Player");
      setEntry("home");
      await settle(a);
      expect(snapshot(a, h)).toEqual(before);
      expectShown(a, h, rows);
      // The keys go on from there.
      await a.key("ArrowRight");
      await settle(a);
      results.push(before, snapshot(a, h));
      cleanup();
    }
    expect(results.slice(2)).toEqual(results.slice(0, 2));
    forgetFocus("home");
    forgetFocus("player");
  });

  spec("virtualScrollMargin: OK and Back, one after the other, from any row leave the focus on its card where it showed, by the same way through the tree", async () => {
    const rows = rowsOf(60);
    const ways = new Set<string>();
    for (const down of [2, 11, 12, 13, 14, 15, 18, 30, 52]) {
      const [entry, setEntry] = createSignal("home");
      forgetFocus("home");
      forgetFocus("player");
      let h!: Home;
      let frame: HostNode | undefined;
      const ui = () => {
        useFocusMemory(() => frame, entry);
        return (
          <Box ref={(n: HostNode) => (frame = n)} width={1920} height={1080}>
            <Show when={entry()} keyed>
              {(screen) => (screen === "home" ? (h = home("virtual", rows, { margin: 60 })).ui() : <Button autofocus label="Player" width={200} height={80} />)}
            </Show>
          </Box>
        );
      };
      const a = await mount(ui, EXTENSIONS);
      await settle(a);
      const { activeNode, parentNode, childNodes } = a.host();
      const way = () => {
        const path: number[] = [];
        for (let n = activeNode!()!, p = parentNode!(n); p; n = p, p = parentNode!(p)) path.unshift(childNodes!(p).indexOf(n));
        expect(path).not.toContain(-1);
        return path;
      };
      for (let i = 0; i < down; i++) await a.repeat("ArrowDown", 100);
      await a.key("ArrowRight");
      // Some rows are made by now, some hold what another row had.
      await a.wait(down % 2 ? 100 : 5000);
      await settle(a);
      const [before, at] = [snapshot(a, h), way()];
      expect(before.focused).toBe(`${down}.1`);
      // However a row or a card was made, the way to it differs from another's by its place alone.
      const [r, c] = [at.indexOf(down, 1), at.lastIndexOf(1)];
      ways.add(at.map((n, i) => (i === r ? "row" : i === c ? "card" : n)).join(" "));
      for (let i = 0; i < 6; i++) {
        setEntry("player");
        await settle(a);
        expect(a.focused()).toBe("Player");
        setEntry("home");
        await settle(a);
        expect(snapshot(a, h), `Back ${i} to row ${down}`).toEqual(before);
        expect(way()).toEqual(at);
        expectShown(a, h, rows);
      }
      cleanup();
    }
    expect([...ways]).toHaveLength(1);
    forgetFocus("home");
    forgetFocus("player");
  }, 60_000);

  spec("virtualScrollMargin: focus given to a card in a row that is not made, by its lists, lands on it at once", async () => {
    const runs: unknown[] = [];
    for (const kind of ["list", "virtual"] as const) {
      const h = home(kind, rowsOf(40), { margin: 60 });
      const a = await mount(h.ui, EXTENSIONS);
      await settle(a);
      const host = a.host();
      if (kind === "virtual") expect(h.rowNode("r30")).toBeUndefined();
      host.restoreList!(h.refs.page!, { selected: 30 });
      host.focus(h.refs.page!, { instant: true });
      await settle(a);
      expect(a.focused()).toBe("30.0");
      const first = snapshot(a, h);
      host.restoreList!(h.rowNode("r30")!, { selected: 25 });
      host.focus(h.rowNode("r30")!, { instant: true });
      await settle(a);
      expect(a.focused()).toBe("30.25");
      runs.push([first, snapshot(a, h)]);
      cleanup();
    }
    expect(runs[1]).toEqual(runs[0]);
  });

  spec("virtualScrollMargin: a header above the list that collapses while a key is held keeps the focus and the places of a List", async () => {
    await compare(rowsOf(16), { margin: 60 }, async (a, h, note) => {
      h.setHeader(400);
      await note("header");
      for (let i = 0; i < 3; i++) {
        await a.repeat("ArrowDown");
        await note(`down ${i}`);
      }
      const host = a.host();
      const { offset } = host.listState!(h.refs.page!)!;
      h.setHeader(0);
      host.restoreList!(h.refs.page!, { offset: Math.max(0, offset - 400) });
      await note("collapsed");
      for (let i = 0; i < 6; i++) {
        await a.repeat("ArrowDown");
        await note(`down again ${i}`);
      }
      h.setHeader(400);
      await a.repeat("ArrowUp");
      await note("back");
      await press(a, "UUUUUUUUU", note);
    });
  });

  spec("virtualScrollMargin: empty rows are passed, as in a List, and rows that come, go or change keep the focus", async () => {
    const rows = rowsOf(14).map((r, i) => (i === 2 || i === 3 || i === 9 ? { ...r, cards: [] } : r));
    const h = home("virtual", rows, { margin: 60 });
    const a = await mount(h.ui, EXTENSIONS);
    await settle(a);
    const seen: (string | undefined)[] = [];
    const go = async (keys: string) => {
      for (const k of keys) {
        await a.key(KEYS[k]!);
        await settle(a);
        seen.push(a.focused());
      }
    };
    await go("DDDDDDD");
    expect(seen).toEqual(["1.0", "4.0", "5.0", "6.0", "7.0", "8.0", "10.0"]);
    await go("UU");
    expect(a.focused()).toBe("7.0");
    // Rows in front of the focused one, then a page more at the end, then rows taken out.
    const node = a.host().activeNode!();
    const extra = Array.from({ length: 12 }, (_, i) => row(100 + i, 5));
    h.setRows((r) => [...extra, ...r]);
    await settle(a);
    expect(a.focused()).toBe("7.0");
    h.setRows((r) => [...r, row(200, 4), row(201, 4)]);
    await settle(a);
    h.setRows((r) => r.filter((d) => !extra.includes(d)));
    await settle(a);
    expect(a.focused()).toBe("7.0");
    expect(a.host().activeNode!()).toBe(node);
    cleanup();
  });

  spec("virtualScrollMargin: disabled items are passed, one after another, past the items that are made", async () => {
    const runs: unknown[] = [];
    for (const kind of ["list", "virtual"] as const) {
      const items = Array.from({ length: 30 }, (_, i) => i);
      const button = (i: number) => <Button label={`I ${i}`} width={1000} height={200} disabled={(i > 3 && i < 12) || i === 29} />;
      const common = { orientation: "vertical", gap: 10, scrollMargin: 40, autofocus: true } as const;
      const ui = () => (
        <Box width={1920} height={1080}>
          {kind === "list" ? <List {...common}>{items.map(button)}</List> : <VirtualList {...common} each={items} displaySize={5}>{(i) => button(i())}</VirtualList>}
        </Box>
      );
      const a = await mount(ui, EXTENSIONS);
      await settle(a);
      const log: unknown[] = [];
      for (const k of times("D", 5) + times("U", 3) + times("D", 25)) {
        await a.key(KEYS[k]!);
        await settle(a);
        log.push(a.focused());
        const { y } = placeOf(a)!;
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y + 200).toBeLessThanOrEqual(1080);
      }
      runs.push(log);
      cleanup();
    }
    expect(runs[1]).toEqual(runs[0]);
  });

  spec("virtualScrollMargin: the wheel scrolls every item by, and the arrow after it goes on as in a List", async () => {
    await compare(rowsOf(16), { margin: 60 }, async (a, h, note) => {
      await a.mouseMove(900, 500);
      await a.wheel(900, 500, 0, 1500);
      await settle(a);
      expectShown(a, h, rowsOf(16));
      await note("wheel down");
      await press(a, "DDU", note);
      await a.wheel(900, 500, 0, -700);
      await note("wheel up");
      await press(a, "URR", note);
      await a.click(900, 500);
      await note("click");
      await press(a, "RDLU", note);
    });
  });

  spec("virtualScrollMargin: rows of different heights end where a List's do, for the wheel and the keys", async () => {
    for (const count of [12, 40]) {
      const ends: unknown[] = [];
      for (const kind of ["list", "virtual"] as const) {
        let list: HostNode | undefined;
        const items = Array.from({ length: count }, (_, i) => i);
        const button = (i: () => number) => <Button label={`I ${i()}`} width={1000} height={[200, 340, 260, 340, 340][i() % 5]!} />;
        const common = { ref: (n: HostNode) => (list = n), orientation: "vertical", gap: 10, scrollMargin: 60, autofocus: true } as const;
        const a = await mount(
          () => (
            <Box width={1920} height={1080} clip>
              {kind === "list" ? <List {...common}>{items.map((i) => button(() => i))}</List> : <VirtualList {...common} each={items} displaySize={4}>{button}</VirtualList>}
              <ScrollBar target={() => list} show="never" />
            </Box>
          ),
          EXTENSIONS,
        );
        await settle(a);
        for (let i = 0; i < 30; i++) {
          await a.wait(100);
          await settle(a);
        }
        const max = Math.round(a.host().listState!(list!)!.max);
        await a.mouseMove(900, 500);
        await a.wheel(900, 500, 0, 20_000);
        await settle(a);
        await a.wait(1000);
        ends.push([count, max, Math.round(a.host().listState!(list!)!.offset)]);
        cleanup();
      }
      expect(ends[1]).toEqual(ends[0]);
    }
  });

  spec("virtualScrollMargin: a row that scrolls out of the made ones and back keeps its card and its scroll", async () => {
    await compare(rowsOf(16), { margin: 60 }, async (a, _h, note) => {
      await press(a, times("R", 11) + times("D", 10) + times("U", 10), note);
    });
  });

  spec("virtualScrollMargin: a list that starts at a far item shows it at once, and items of different lengths rest as in a List", async () => {
    const runs: unknown[] = [];
    for (const kind of ["list", "virtual"] as const) {
      let list: HostNode | undefined;
      const items = Array.from({ length: 24 }, (_, i) => i);
      const button = (i: number) => <Button label={`I ${i}`} width={1000} height={i % 3 ? 200 : 340} />;
      const common = { ref: (n: HostNode) => (list = n), orientation: "vertical", gap: 10, scrollMargin: { start: 70, end: 90 }, autofocus: true } as const;
      const ui = () => (
        <Box width={1920} height={1080}>
          {kind === "list" ? <List {...common}>{items.map(button)}</List> : <VirtualList {...common} each={items} displaySize={4}>{(i) => button(i())}</VirtualList>}
        </Box>
      );
      const a = await mount(ui, EXTENSIONS);
      await settle(a);
      const log: unknown[] = [];
      for (const k of times("D", 24) + times("U", 24)) {
        await a.key(KEYS[k]!);
        await settle(a);
        log.push([a.focused(), Math.round(a.host().listState!(list!)!.offset)]);
      }
      runs.push(log);
      cleanup();
    }
    expect(runs[1]).toEqual(runs[0]);
    const seen: (string | undefined)[] = [];
    const made = vi.fn();
    const items = Array.from({ length: 200 }, (_, i) => i);
    const a = await mount(
      () => (
        <Box width={1920} height={1080}>
          <VirtualList orientation="vertical" gap={10} selected={150} scrollMargin={40} autofocus each={items} displaySize={5}>
            {(i) => {
              made();
              return <Button label={`I ${i()}`} width={1000} height={200} />;
            }}
          </VirtualList>
        </Box>
      ),
      EXTENSIONS,
    );
    await settle(a);
    seen.push(a.focused());
    expect(seen).toEqual(["I 150"]);
    expect(made.mock.calls.length).toBeLessThan(30);
    cleanup();
  });

  spec("virtualScrollMargin: a VirtualList without scrollMargin is the adapter's own, with the same places and items made", async () => {
    const runs: unknown[] = [];
    for (const extensions of [["overlay", "focusScope", "scroll"], ["overlay", "focusScope", "scroll", "virtualScrollMargin"]] as const) {
      const made = vi.fn();
      let list: HostNode | undefined;
      const items = Array.from({ length: 30 }, (_, i) => i);
      const a = await mount(
        () => (
          <Box width={1920} height={1080}>
            <VirtualList ref={(n: HostNode) => (list = n)} gap={10} autofocus each={items} displaySize={8}>
              {(i) => {
                made(i());
                return <Button label={`I ${i()}`} width={200} height={200} />;
              }}
            </VirtualList>
          </Box>
        ),
        extensions,
      );
      await settle(a);
      const log: unknown[] = [];
      for (const k of times("R", 15) + times("L", 6)) {
        await a.key(KEYS[k]!);
        await settle(a);
        log.push([a.focused(), a.host().bounds!(a.host().activeNode!()!), a.host().bounds!(list!), a.labels()]);
      }
      runs.push([log, made.mock.calls]);
      cleanup();
    }
    expect(runs[1]).toEqual(runs[0]);
  });
}
