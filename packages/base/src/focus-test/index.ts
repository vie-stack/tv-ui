// Walks an app's pages by the focus rules (the docs' "Focus rules" page), for its tests: from every item with
// all four arrows and back, with a key held, and at random with a seed, with what may happen meanwhile (rows
// that come, another language, a dialog over a dialog). For development only: import it in a test, never in an
// app (`@tv-ui/base/focus-test`; `@tv-ui/app/focus-test` adds a stage that needs no screen). It reads the
// page through the host contract and a small `FocusStage`, so it runs on every adapter.
import type { HostAdapter, HostLayout, HostNode } from "../host";

/** The rules, by number, as a fault names them. */
export const FOCUS_RULES = {
  1: "one thing has the focus: it shows, it can be pressed, nothing lies over it, and it shows its focus look",
  2: "the layer on top holds the focus, whatever happens",
  3: "an arrow goes to what lies that way as drawn, and stays only where nothing does",
  4: "the opposite arrow comes back",
  5: "everything is reached from everything with the arrows alone",
  6: "what has the focus shows whole with its ring; a page's first and last thing bring its very ends; no text is passed over",
  7: "a held key ends, and stays in its part of the screen",
  8: "when what has the focus goes or changes, the nearest thing still there has it",
  9: "OK acts only on what shows",
} as const;
export type FocusRule = keyof typeof FOCUS_RULES;

/** What the walk reads of one node. */
export interface FocusNode {
  kind: "focusable" | "list" | "scope" | "overlay" | "other";
  label: string;
  /** Hidden, or drawn at no opacity. */
  hidden: boolean;
  /** A focusable the arrows may stop on: enabled, not for the pointer alone. */
  stop: boolean;
  /** A focusable that draws something for its focus. */
  look: boolean;
  /** A scope that keeps the arrows, or an overlay that holds the page under it (a menu). */
  holds: boolean;
  /** An overlay that is on its way out. */
  leaving: boolean;
  /** A list's axis. */
  vertical?: boolean;
  /** A list the app chose an item of, which is where it is entered. */
  chosen?: HostNode;
  /** A virtual list: which of its items its first child is. */
  first?: number;
  /** A list that rests for the focus at a place of its own (a fixed focus, a centered row): its ends are not checked. */
  placed?: boolean;
  /** What lies in it is cut to its box. */
  clips: boolean;
  /** Its own fill hides what is under it. */
  opaque: boolean;
  /** The ring it draws now, on the stage. */
  ring: HostLayout | null;
  /** What it draws, as text: another one means that it changed (a slider's thumb, a counter). */
  drawn: string;
}

/** A mounted page, as the walk drives it. `mountHeadless` of `@tv-ui/adapter-viestack/headless` makes one. */
export interface FocusStage {
  host: HostAdapter;
  width: number;
  height: number;
  /** The app's top node. */
  app(): HostNode;
  /** The open overlays, the one on top last. */
  overlays(): readonly HostNode[];
  read(node: HostNode): FocusNode;
  /** One key as the remote sends it: heard by the window first, then by the adapter. `held`: a repeat of it. Whether what has the focus took it for itself (a slider). */
  press(key: string, held?: boolean): Promise<boolean>;
  /** Lets updates, layout and scrolls come to rest, and `ms` pass. */
  settle(ms?: number): Promise<void>;
  dispose(): void;
}

/** How a page is opened: a size, and whatever else your pages read (a language, a theme). */
export interface FocusSetting {
  width: number;
  height: number;
  [name: string]: unknown;
}

/** A fault the walk leaves alone, with why. The report counts how often each one was used, and names those that never were. */
export interface FocusException {
  reason: string;
  rule?: FocusRule;
  /** The page's name. Default every page. */
  page?: string | RegExp;
  /** The label of what had the focus as the fault came. Default any. */
  at?: string | RegExp;
  /** Only some random walks come to it (a tile dragged far off): one that never does is no fault. */
  sometimes?: boolean;
}

export interface FocusFault {
  rule: FocusRule;
  page: string;
  setting: FocusSetting;
  what: string;
  /** What had the focus. */
  at: string;
  /** The last keys and events up to it. */
  steps: string;
  /** The walk's seed; none in the graph. */
  seed?: number;
}

export interface FocusReport {
  faults: FocusFault[];
  /** How often each exception excused a fault. */
  excused: { reason: string; count: number; sometimes?: boolean }[];
  pages: number;
  /** The dialogs, menus and other layers it found by opening them. */
  layers: number;
  stops: number;
  presses: number;
}

export interface FocusTestOptions {
  /** The sizes, languages and themes each page is opened in. Default 1920x1080 alone. */
  settings?: readonly FocusSetting[];
  exceptions?: readonly FocusException[];
  /** Goes through the whole graph: every item, every arrow and back. Default `true`. */
  graph?: boolean;
  /** Keys and events of the random walk on each page; 0 walks none. Default 60. */
  steps?: number;
  /** The first page's seed, one more for each next. A fault tells its own. Default 1. */
  seed?: number;
  /** What may happen during a walk, by name: rows renewed, another language, the page behind made again. One that opens the page anew returns {@link OPENED}. */
  events?: Record<string, (stage: FocusStage) => unknown>;
  /** The most items of a page the graph starts from: a grid without end. Default 120. */
  most?: number;
  /** Pixels at the cut edges of a page that scrolled which its fades take: a ring keeps clear of them. Default 0. */
  fade?: number;
}

/** The pages, by name: each opens itself in a setting. */
export type FocusPages = Record<string, (setting: FocusSetting) => FocusStage | Promise<FocusStage>>;

const WAYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] as const;
type Way = (typeof WAYS)[number];
const BACK: Record<Way, Way> = { ArrowUp: "ArrowDown", ArrowDown: "ArrowUp", ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" };
/** Pixels two boxes may share and still stand beside each other. */
const TOUCH = 4;

const right = (r: HostLayout) => r.x + r.width;
const foot = (r: HostLayout) => r.y + r.height;
const across = (a: HostLayout, b: HostLayout) => Math.min(right(a), right(b)) - Math.max(a.x, b.x);
const along = (a: HostLayout, b: HostLayout) => Math.min(foot(a), foot(b)) - Math.max(a.y, b.y);
const meets = (a: HostLayout, b: HostLayout) => across(a, b) > TOUCH && along(a, b) > TOUCH;
const covers = (a: HostLayout, b: HostLayout) => b.x >= a.x - 0.5 && b.y >= a.y - 0.5 && right(b) <= right(a) + 0.5 && foot(b) <= foot(a) + 0.5;
/** How far `b` is from `a` on the way. */
const gap = (way: Way, a: HostLayout, b: HostLayout) => (way === "ArrowRight" ? b.x - right(a) : way === "ArrowLeft" ? a.x - right(b) : way === "ArrowDown" ? b.y - foot(a) : a.y - foot(b));
const inRow = (a: HostLayout, b: HostLayout) => along(a, b) >= Math.min(a.height, b.height) / 2;
const cut = (r: HostLayout, by: HostLayout): HostLayout => {
  const x = Math.max(r.x, by.x);
  const y = Math.max(r.y, by.y);
  return { x, y, width: Math.min(right(r), right(by)) - x, height: Math.min(foot(r), foot(by)) - y };
};
const NONE: HostLayout = { x: 0, y: 0, width: 0, height: 0 };
const some = (r: HostLayout) => r.width > 0.5 && r.height > 0.5;
const show = (r: HostLayout) => `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;

/** Numbers from 0 to 1 that the same seed gives again. */
const numbers = (seed: number) => () => {
  let t = (seed = (seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Run {
  report: FocusReport;
  page: string;
  setting: FocusSetting;
  options: FocusTestOptions;
  seed?: number;
}

/** What both ways through a page look at. */
function walker(stage: FocusStage, run: Run) {
  const { host } = stage;
  const { report, options } = run;
  const parent = host.parentNode!;
  const kids = host.childNodes!;
  const focused = () => host.activeNode!();
  const inside = (node: HostNode, outer: HostNode) => {
    for (let n: HostNode | null = node; n; n = parent(n)) if (n === outer) return true;
    return false;
  };
  const rect = (node: HostNode): HostLayout => {
    const r = host.bounds!(node) ?? { x: 0, y: 0, width: 0, height: 0 };
    const up = parent(node);
    // The stand-in of a row not made yet takes the place of its box; one right in a page or a layer has none.
    return r.width || r.height || !up || /scope|overlay/.test(stage.read(up).kind) ? r : (host.bounds!(up) ?? r);
  };
  const steps: string[] = [];
  const label = (node: HostNode | null) => (node ? stage.read(node).label || "(no label)" : "(nothing)");
  const said = new Set<string>();
  let wrong = 0;
  const say = (rule: FocusRule, what: string, at = label(focused())) => {
    const fault: FocusFault = { rule, page: run.page, setting: run.setting, what, at, steps: steps.slice(-6).join(" > "), seed: run.seed };
    const is = (want: string | RegExp | undefined, text: string) => want === undefined || (typeof want === "string" ? want === text : want.test(text));
    const all = options.exceptions ?? [];
    const i = all.findIndex((e) => (e.rule === undefined || e.rule === rule) && is(e.page, run.page) && is(e.at, at));
    if (i >= 0) return void report.excused[i]!.count++;
    wrong++;
    const key = `${rule} ${what} ${at}`;
    if (said.has(key)) return;
    said.add(key);
    report.faults.push(fault);
  };

  /** Every node that shows under `under`, in the order they are drawn. */
  const all = (under: HostNode, out: HostNode[] = []): HostNode[] => {
    const n = stage.read(under);
    if (n.hidden || (n.kind === "overlay" && n.leaving)) return out;
    out.push(under);
    for (const kid of kids(under)) all(kid, out);
    return out;
  };
  /** The layer that holds the keys now, else the app. */
  const place = (): HostNode => {
    const layers = stage.overlays();
    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i]!;
      if (stage.read(layer).leaving || !all(layer).some((n) => stage.read(n).holds)) continue;
      for (let n = focused(); n && inside(n, layer); n = parent(n)) if (stage.read(n).kind === "scope" && stage.read(n).holds) return n;
      // A menu's submenu keeps the arrows apart from the menu: each panel is a list. One with a field over its list is one page.
      let panel: HostNode | undefined;
      if (stage.read(layer).holds) for (let n = focused(); n && n !== layer && inside(n, layer); n = parent(n)) if (stage.read(n).vertical) panel = n;
      if (panel) return panel;
      return layer;
    }
    // A part of the page that keeps the arrows while it has the focus: a menu open over it.
    for (let n = focused(); n; n = parent(n)) if (stage.read(n).kind === "scope" && stage.read(n).holds) return n;
    return stage.app();
  };
  /** What the arrows may stop on: not what shows nothing of the focus (for a finger alone). One that holds others (a surface a finger swipes) is theirs. */
  const stops = (under = place()): HostNode[] => {
    // What keeps the arrows for itself while it has the focus (a menu open over the page) is a page of its own.
    const apart = (node: HostNode) => {
      for (let n = parent(node); n && n !== under; n = parent(n)) if (stage.read(n).kind === "scope" && stage.read(n).holds) return true;
      return false;
    };
    const found = all(under).filter((n) => stage.read(n).stop && (stage.read(n).look || !some(host.bounds!(n) ?? NONE)) && some(rect(n)) && !apart(n));
    const boxes = found.map(rect);
    return found.filter((n, i) => !found.some((o, j) => j !== i && (inside(o, n) || (j > i && !inside(n, o) && covers(boxes[i]!, boxes[j]!)))));
  };
  /** The lists around `node` that have more than they show, the innermost first. */
  const scrollers = (node: HostNode, vertical?: boolean) => {
    const out: { node: HostNode; at: number; max: number; vertical: boolean; placed: boolean }[] = [];
    for (let n = parent(node); n; n = parent(n)) {
      const { vertical: axis, placed } = stage.read(n);
      const state = axis === undefined || (vertical !== undefined && axis !== vertical) ? null : host.listState?.(n);
      if (state && state.max >= 1) out.push({ node: n, at: state.offset, max: state.max, vertical: axis!, placed: !!placed });
    }
    return out;
  };
  const screen: HostLayout = { x: 0, y: 0, width: stage.width, height: stage.height };
  /** What shows of `node`: less what the boxes around it cut, those around `from` left out (they scroll to it). */
  const shown = (node: HostNode, from?: HostNode): HostLayout => {
    let r = rect(node);
    // The axes a list around both scrolls along: it brings what lies past the screen's edge there.
    const open = new Set<boolean>();
    for (let n = parent(node); n; n = parent(n)) {
      const { clips } = stage.read(n);
      if (from && inside(from, n)) scrollers(node).forEach((s) => s.node === n && open.add(s.vertical));
      else if (clips) r = cut(r, rect(n));
    }
    return cut(r, { x: open.has(false) ? r.x : 0, y: open.has(true) ? r.y : 0, width: open.has(false) ? r.width : stage.width, height: open.has(true) ? r.height : stage.height });
  };
  /** What is drawn over `under` at a point, the topmost. */
  const topAt = (under: HostNode, x: number, y: number): HostNode | undefined => {
    let top: HostNode | undefined;
    const visit = (node: HostNode) => {
      const n = stage.read(node);
      const r = host.bounds!(node);
      const over = !!r && x >= r.x && x <= right(r) && y >= r.y && y <= foot(r);
      if (n.hidden || (n.clips && !over)) return;
      if (node === under) top = undefined;
      else if (over && n.opaque) top = node;
      for (const kid of kids(node)) visit(kid);
    };
    visit(stage.app());
    for (const layer of stage.overlays()) if (!stage.read(layer).leaving) visit(layer);
    return top;
  };

  /** Text is being read: the last arrow moved the page and not the focus, which waits where it was. */
  let reading = false;
  /** What had the focus took the last key for itself. */
  let taken = false;
  /** It drew something else for it: a slider's thumb, a text it scrolls. */
  let drew = false;
  /** Rules 1, 2 and 6 for what has the focus now. */
  const check = () => {
    const node = focused();
    if (!node) return stops().length ? say(1, "nothing has the focus") : undefined;
    const at = place();
    if (!inside(node, at)) {
      const layer = host.layerOf?.(node);
      // Something of its own over the layer (a field's menu) has what it took.
      if (!layer || stage.overlays().indexOf(layer) < stage.overlays().indexOf(at)) return say(2, "the focus is behind the layer on top");
      return;
    }
    const n = stage.read(node);
    // A layer with nothing to focus has the keys itself.
    if (n.kind !== "focusable") return stops().length ? say(1, "the focus is on a box, with something in it to focus") : undefined;
    // All is off for a while (a question that waits for its answer): what was pressed keeps the focus.
    if (!n.stop) return stops().length ? say(1, "what has the focus cannot be pressed") : undefined;
    if (!all(at).includes(node)) return say(1, "what has the focus does not show");
    const box = rect(node);
    // A focusable of no size takes the keys of a whole layer.
    if (!some(host.bounds!(node) ?? box)) return;
    if (!n.look) say(1, "what has the focus shows nothing of it");
    if (reading) return;
    // Its middle and its corners: what lies over all of them hides it.
    const over = [
      [0.5, 0.5],
      [0.04, 0.1],
      [0.96, 0.1],
      [0.04, 0.9],
      [0.96, 0.9],
    ].map(([x, y]) => topAt(node, box.x + box.width * x!, box.y + box.height * y!));
    const top = over[0];
    if (top && over.every((o) => o && !inside(o, node) && !inside(node, o))) say(1, `something lies over it: ${label(top)} at ${show(rect(top))}`);
    const ring = all(node).reduce<HostLayout>((r, o) => {
      const own = stage.read(o).ring;
      if (!own) return r;
      const x = Math.min(r.x, own.x);
      const y = Math.min(r.y, own.y);
      return { x, y, width: Math.max(right(r), right(own)) - x, height: Math.max(foot(r), foot(own)) - y };
    }, box);
    // Larger than the box, it shows whole only where a list between the two scrolls along it.
    const whole = (within: HostLayout, what: string, moves: (vertical: boolean) => boolean) => {
      const wide = ring.width <= within.width || !moves(false);
      const tall = ring.height <= within.height || !moves(true);
      if ((wide && (ring.x < within.x - 1 || right(ring) > right(within) + 1)) || (tall && (ring.y < within.y - 1 || foot(ring) > foot(within) + 1))) say(6, `it does not show whole: ${show(ring)} in ${what} ${show(within)}`);
    };
    const lists = scrollers(node);
    whole(screen, "the screen", (vertical) => lists.some((l) => l.vertical === vertical));
    for (let p = parent(node); p; p = parent(p)) if (stage.read(p).clips) whole(rect(p), "the box", (vertical) => lists.some((l) => l.vertical === vertical && inside(l.node, p)));
    if (options.fade)
      for (const s of scrollers(node, true)) {
        const area = cut(rect(s.node), screen);
        if (box.height + 2 * options.fade > area.height) continue;
        if (s.at > 0.5 && ring.y < area.y + Math.min(options.fade, s.at) - 1) say(6, "its ring lies in the fade at the top");
        if (s.at < s.max - 0.5 && foot(ring) > foot(area) - Math.min(options.fade, s.max - s.at) + 1) say(6, "its ring lies in the fade at the end");
      }
  };

  const drawnIn = (node: HostNode) => {
    const at = rect(node);
    // A text's focus stop lies over the list it scrolls (a dialog's body), in one part of the page.
    let part: HostNode | null | undefined = node;
    while (part && stage.read(part).kind !== "scope" && stage.read(part).kind !== "overlay") part = parent(part);
    const under = part
      ? all(part)
          .filter((n) => stage.read(n).vertical !== undefined && !inside(node, n) && !inside(n, node) && meets(rect(n), at))
          .map((n) => Math.round(host.listState!(n)?.offset ?? 0))
      : [];
    return all(node)
      .map((n) => {
        const r = host.bounds!(n);
        return `${stage.read(n).drawn}${r ? show({ ...r, x: r.x - at.x, y: r.y - at.y }) : ""}`;
      })
      .concat(under.join())
      .join("|");
  };
  /** Presses `key`; returns whether the focus or a page moved. */
  const press = async (key: string, held = false): Promise<boolean> => {
    const before = focused();
    const lists = before ? scrollers(before) : [];
    const looked = before && drawnIn(before);
    taken = await stage.press(key, held);
    drew = taken && before === focused() && !!before && drawnIn(before) !== looked;
    report.presses++;
    const now = focused();
    steps.push(`${held ? "held " : ""}${key.replace("Arrow", "")} ${label(now).slice(0, 32)}`);
    const moved = now !== before || lists.some((l) => Math.abs((host.listState!(l.node)?.offset ?? l.at) - l.at) > 0.5);
    // OK or Back that moves nothing leaves the page where it is read.
    if (now !== before || (moved && !key.startsWith("Arrow"))) reading = false;
    else if (moved) reading = true;
    return moved;
  };
  /** In one column. */
  const together = (a: HostNode, b: HostNode) => {
    for (let n = parent(a); n; n = parent(n)) if (stage.read(n).vertical) return inside(b, n);
    return false;
  };
  /** `to` is the item its list is entered at from outside (the chosen one of a group), wherever `from` stands. */
  const entered = (to: HostNode, from: HostNode) => {
    for (let n = parent(to); n && !inside(from, n); n = parent(n)) {
      const { chosen } = stage.read(n);
      if (chosen && inside(to, chosen)) return true;
    }
    return false;
  };
  const give = async (node: HostNode) => {
    host.focus(node, { instant: true });
    await stage.settle();
    reading = false;
    steps.length = 0;
    steps.push(label(focused()).slice(0, 32));
  };
  /** A page that gives nothing the focus as it opens gives it at the first key, which does nothing else. */
  const open = async () => {
    // Nothing to press: a page of text, or one that did not come up. An exception tells which.
    if (!stops().length && !focused()) return say(5, "nothing on the page takes the focus"), false;
    for (let n = 0; n < 2 && !focused(); n++) await stage.press("ArrowDown");
    check();
    return true;
  };
  return { stage, open, focused, inside, rect, label, steps, say, all, place, stops, scrollers, shown, check, press, give, together, entered, drawnIn, wrong: () => wrong, isReading: () => reading, taken: () => taken, drew: () => drew };
}
type Walker = ReturnType<typeof walker>;

/** Where a node stands in the tree: what a card or a row made again in the same place is told by. */
const trailOf = (w: Walker, node: HostNode): string => {
  const { host } = w.stage;
  const out: number[] = [];
  for (let n = node, p = host.parentNode!(n); p; n = p, p = host.parentNode!(p)) out.push(host.childNodes!(p).indexOf(n) + (w.stage.read(p).first ?? 0));
  return out.reverse().join(".");
};

/** What stands at a place in the tree now. */
const nodeAt = (w: Walker, id: string): HostNode | null => {
  const { host } = w.stage;
  let node: HostNode | undefined = w.place();
  for (let n = host.parentNode!(node); n; n = host.parentNode!(n)) node = n;
  for (const i of id.split(".")) node = node && host.childNodes!(node)[Number(i) - (w.stage.read(node).first ?? 0)];
  return node ?? null;
};

/** A key pressed on an item that opened something over the page: a dialog, a menu, a submenu. */
interface Opener {
  id: string;
  key: string;
}

/** From every item of the page, or of the layer on top, all four arrows and back; then each key held. Returns what the arrows opened.
 * `enter` opens that layer again, from the page it is `over`, once an arrow or a key closed it. */
export async function focusGraph(stage: FocusStage, run: Run, layer?: { over: HostNode; enter(): Promise<void> }): Promise<Opener[]> {
  const w = walker(stage, run);
  const openers: Opener[] = [];
  const { focused, rect, label, say, check, press, give, stops, scrollers, shown, inside, drawnIn } = w;
  const most = run.options.most ?? 120;
  if (!(await w.open())) return openers;
  const start = focused();
  if (!start || !stops().length) return openers;
  let root = w.place();
  // Read again by its place each time: a long grid makes and reuses its rows as the focus goes through them.
  const at = (id: string) => nodeAt(w, id);
  const first = trailOf(w, start);
  const names = new Map<string, string>();
  /** How each was reached: one that is there only then (a submenu's) is gone to the same way. */
  const ways = new Map<string, { from: string; way: Way }>();
  const visit = async (id: string, deep = 0): Promise<HostNode | null> => {
    if (layer && w.place() !== root) {
      await layer.enter();
      root = w.place();
    }
    const here = at(id);
    if (here && inside(here, root) && stops(root).some((n) => n === here || inside(here, n) || inside(n, here))) {
      await give(here);
      return here;
    }
    const by = ways.get(id);
    if (!by || deep > 4 || !(await visit(by.from, deep + 1))) return null;
    const to = await go(by.way);
    return to && to === at(id) ? to : null;
  };
  const leads = new Map<string, Set<string>>();
  const queue: string[] = [];
  const add = (node: HostNode) => {
    const id = trailOf(w, node);
    if (!leads.has(id) && leads.size < most) {
      leads.set(id, new Set());
      names.set(id, label(node));
      queue.push(id);
    }
    return id;
  };
  add(start);
  // A row not made yet is met on the way.
  stops().filter((n) => some(stage.host.bounds!(n) ?? rect(n))).forEach(add);
  run.report.stops += queue.length;

  /** The item used the last way itself before it let go of it: a branch opened, a slider's thumb. */
  let used = false;
  /** Presses `way` until the focus is elsewhere or nothing more moves. */
  const go = async (way: Way): Promise<HostNode | null> => {
    const from = focused();
    used = false;
    // The last step of a text may be less than a pixel: the key after it goes on.
    let idle = 0;
    for (let n = 0; n < 80; n++) {
      const before = from ? scrollers(from, true) : [];
      const moved = await press(way);
      for (const l of before) {
        const by = Math.abs((stage.host.listState!(l.node)?.offset ?? l.at) - l.at);
        const view = Math.min(rect(l.node).height, stage.height);
        if (!l.placed && (way === "ArrowUp" || way === "ArrowDown") && by > view + TOUCH) say(6, `${way} passed over ${Math.round(by - view)} pixels of the page`);
      }
      if (focused() !== from) return focused();
      used ||= w.drew();
      idle = moved || w.drew() ? 0 : idle + 1;
      if (idle > (w.taken() ? 1 : 0)) return from;
    }
    // One that moves something of its own: a long slider, a value that goes round.
    if (w.taken()) return focused();
    say(6, `${way} never ends`);
    return focused();
  };

  /** What was there as the page opened and is no more (another season's episodes, once its tab had the focus). */
  const gone = new Set<string>();
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]!;
    /** The axes the control moves something of its own along (a slider, a stepper). */
    const own = new Set<boolean>();
    for (const way of WAYS) {
      const vertical = way === "ArrowUp" || way === "ArrowDown";
      if (own.has(vertical)) continue;
      const here = await visit(id);
      if (!here) {
        gone.add(id);
        continue;
      }
      // A row not made yet is made as the focus comes to it.
      const node = focused();
      if (!node || (node !== here && !inside(node, stage.host.parentNode!(here) ?? here))) {
        if (stops().includes(here)) say(1, `“${names.get(id)}” does not take the focus`);
        gone.add(id);
        break;
      }
      check();
      const box = rect(node);
      const looked = drawnIn(node);
      const others = stops()
        .filter((o) => o !== node && !inside(o, node) && !inside(node, o))
        .map((o) => ({ node: o, r: shown(o, node) }))
        // One that shows by less than half is not aimed at, only scrolled to.
        .filter((o) => some(o.r) && 2 * o.r.width >= Math.min(rect(o.node).width, stage.width) - 1 && 2 * o.r.height >= Math.min(rect(o.node).height, stage.height) - 1 && !meets(o.r, box));
      const there = others.filter((o) => gap(way, box, o.r) > -TOUCH);
      const to = await go(way);
      if (!to) {
        check();
        continue;
      }
      if (to === node) {
        const kept = w.taken();
        if (kept && drawnIn(node) !== looked) {
          own.add(vertical);
          await press(BACK[way]);
          continue;
        }
        if (there.length) {
          // At the end of what it moves, it shows only the other way.
          await press(BACK[way]);
          if (kept && focused() === node && drawnIn(node) !== looked) own.add(vertical);
          else say(3, `${way} stays, with “${label(there[0]!.node)}” on that side`, names.get(id));
          continue;
        }
        if (vertical)
          for (const l of scrollers(node, true)) {
            const left = way === "ArrowUp" ? l.at : l.max - l.at;
            if (!l.placed && left > 1) say(6, `the page stops ${Math.round(left)} pixels before its ${way === "ArrowUp" ? "top" : "end"}`);
          }
        continue;
      }
      check();
      // It closed the layer.
      if (layer && w.place() === layer.over) continue;
      if (w.place() !== root) {
        // It opened a layer (a submenu), which is a page of its own.
        openers.push({ id, key: way });
        for (let n = 0; n < 4 && w.place() !== root; n++) await press("Escape");
        continue;
      }
      const next = add(to);
      if (!ways.has(next)) ways.set(next, { from: id, way });
      leads.get(id)!.add(next);
      // Left and Right of an item that go to what it is part of, or into it: a tree's branch.
      if (!vertical && w.taken() && w.together(node, to)) continue;
      const goal = others.find((o) => o.node === to)?.r;
      if (goal && !w.entered(to, node)) {
        if (!there.some((o) => o.node === to)) say(3, `${way} went the other way, to “${label(to)}”`, names.get(id));
        else if (!vertical) {
          const row = there.filter((o) => inRow(o.r, box) && (o.node === to || !covers(o.r, goal)));
          if (row.length) {
            const least = Math.min(...row.map((o) => gap(way, box, o.r)));
            if (!row.some((o) => o.node === to)) say(3, `${way} left the row, where “${label(row[0]!.node)}” stands, for “${label(to)}”`, names.get(id));
            else if (gap(way, box, goal) > least + TOUCH) say(3, `${way} passed over one of its row, to “${label(to)}”`, names.get(id));
          }
        } else {
          // In a page that scrolls both, what is fixed over the page (a menu bar) is not on the way.
          const page = scrollers(node, true).find((l) => inside(to, l.node));
          const between = there.find((o) => o.node !== to && (!page || inside(o.node, page.node)) && !meets(o.r, goal) && gap(way, o.r, goal) >= 0 && across(o.r, box) > TOUCH && across(o.r, goal) > TOUCH);
          if (between) say(3, `${way} left out “${label(between.node)}” on its way to “${label(to)}”`, names.get(id));
        }
      }
      const back = await go(BACK[way]);
      // It uses that arrow itself (a slider, a carousel).
      if ((back === to && w.taken()) || (!vertical && used)) continue;
      if (back !== node && (!back || trailOf(w, back) !== id)) say(4, `${way} and ${BACK[way]} do not come back: they end on “${label(back)}”`, names.get(id));
      else check();
    }
  }

  // Everything from everything: all from where it starts, and that from all.
  const reached = (next: (id: string) => Iterable<string>) => {
    const met = new Set([first]);
    for (const id of met) for (const to of next(id)) met.add(to);
    return met;
  };
  const on = reached((id) => leads.get(id) ?? []);
  const home = reached((id) => [...leads].filter(([, to]) => to.has(id)).map(([from]) => from));
  if (leads.size < most) {
    const list = (ids: string[]) => ids.slice(0, 6).map((id) => `“${names.get(id)}”`).join(", ");
    const out = [...leads.keys()].filter((id) => !on.has(id) && !gone.has(id));
    if (out.length) say(5, `out of reach: ${list(out)}`, "");
    const lost = [...leads.keys()].filter((id) => on.has(id) && !home.has(id) && !gone.has(id));
    if (lost.length) say(5, `no way back from: ${list(lost)}`, "");
  }

  // Each key held, from the first, the middle and the last.
  const ids = [...leads.keys()];
  for (const id of new Set([ids[0]!, ids[ids.length >> 1]!, ids[ids.length - 1]!]))
    for (const way of WAYS) {
      if (!(await visit(id))) continue;
      const from = focused();
      const page = from && scrollers(from, true).pop()?.node;
      // Where it has been: there again, it goes round and round.
      const been = new Set<string>();
      const place = () => {
        const node = focused();
        return node ? `${trailOf(w, node)} ${label(node)} ${scrollers(node).map((l) => Math.round(l.at))} ${drawnIn(node)}` : "";
      };
      for (let n = 0; n < 400 && ((await press(way, true)) || w.drew()); n++) {
        if (w.taken()) continue;
        if (been.has(place())) {
          say(7, `${way} held never ends`, names.get(id));
          break;
        }
        been.add(place());
      }
      const now = focused();
      if (page && now && !inside(now, page) && (way === "ArrowLeft" || way === "ArrowRight" || !w.together(page, now))) say(7, `${way} held left its page, for “${label(now)}”`, names.get(id));
      check();
    }
  return openers;
}

/** Finds what OK, on each item, and the arrows (`openers`) open over the page, and goes through the graph of each: the dialogs, and those they open. */
async function focusLayers(open: () => Promise<FocusStage>, run: Run, openers: Opener[]): Promise<void> {
  const seen = new Set<string>();
  const paths: { path: Opener[]; openers: Opener[] }[] = [{ path: [], openers }];
  for (const { path, openers } of paths) {
    let stage = await open();
    try {
      let w = walker(stage, run);
      const start = async () => {
        w = walker(stage, run);
        if (!(await w.open())) return false;
        for (const { id, key } of path) {
          const node = nodeAt(w, id);
          if (!node) return false;
          await w.give(node);
          await w.press(key);
        }
        return true;
      };
      const looks = () => w.stops().map((n) => `${trailOf(w, n)} ${w.label(n)}`).join("|");
      if (!(await start())) continue;
      const was = looks();
      const tries = [...w.stops().slice(0, run.options.most ?? 120).map((n) => ({ id: trailOf(w, n), key: "Enter" })), ...openers];
      for (const next of tries) {
        if (looks() !== was) {
          stage.dispose();
          stage = await open();
          if (!(await start())) break;
        }
        const node = nodeAt(w, next.id);
        if (!node) continue;
        const root = w.place();
        await w.give(node);
        await w.press(next.key);
        if (w.place() === root || !w.focused() || !w.stops().length) continue;
        const name = w.stops().map(w.label).join("|");
        // The same key on the same item, with as much in the same places: a list with another of its options chosen.
        const shape = `${next.id} ${next.key} ${w.stops().map((n) => trailOf(w, n)).join("|")}`;
        if (seen.has(name) || seen.has(shape) || name === was.replace(/(^|\|)[\d.]+ /g, "$1")) continue;
        seen.add(name).add(shape);
        run.report.layers++;
        const more = await focusGraph(stage, run, {
          over: root,
          async enter() {
            const from = nodeAt(w, next.id);
            if (!from) return;
            await w.give(from);
            await w.press(next.key);
          },
        });
        if (path.length < 2) paths.push({ path: [...path, next], openers: more });
      }
    } finally {
      stage.dispose();
    }
  }
}

/** What an event gives back when the page opened anew: the focus is then where the page itself puts it. */
export const OPENED = "opened";

/** Keys and events at random, `run.options.steps` of them, the rules checked after each. */
export async function focusWalk(stage: FocusStage, run: Run): Promise<void> {
  const w = walker(stage, run);
  const { focused, rect, label, say, check, press, stops, all, place, steps } = w;
  const chance = numbers(run.seed ?? 1);
  const one = <T>(of: readonly T[]): T => of[Math.floor(chance() * of.length)]!;
  const named = run.options.events ?? {};
  const events = Object.keys(named).map((name) => [name, named[name]!] as const);
  const works = () => {
    const node = focused();
    return !!node && (stage.read(node).stop || !stops().length) && all(place()).includes(node);
  };
  if (!(await w.open())) return;
  for (let step = 0; step < (run.options.steps ?? 60) && w.wrong() < 4; step++) {
    const luck = chance();
    const before = focused();
    const box = before && rect(before);
    const layer = place();
    let event: string | undefined;
    if (luck < 0.62) await press(one(WAYS));
    else if (luck < 0.7) {
      const way = one(WAYS);
      for (let n = 0; n < 6; n++) await press(way, n > 0);
    } else if (luck < 0.82) {
      const seen = before && !w.isReading();
      const looked = before && w.drawnIn(before);
      await press("Enter");
      if (before && !seen && (focused() !== before || place() !== layer || w.drawnIn(before) !== looked)) say(9, "OK pressed what did not show");
    } else if (luck < 0.87 || !events.length) await press("Escape");
    else {
      const [name, happen] = one(events);
      event = name;
      steps.push(`(${name})`);
      if ((await happen(stage)) === OPENED) event = undefined;
      await stage.settle(20);
    }
    // What left gives its focus on within a moment.
    for (let n = 0; n < 40 && !works(); n++) await stage.settle(20);
    const now = focused();
    if (event && before && box && now && now !== before && place() === layer && !all(layer).includes(before)) {
      const far = (n: HostNode) => {
        const r = rect(n);
        return Math.hypot(Math.max(0, -across(r, box)), Math.max(0, -along(r, box)));
      };
      const least = Math.min(...stops().map(far));
      if (far(now) > least + 2 * box.height + 60) say(8, `${event} left the focus ${Math.round(far(now))} pixels away, on “${label(now)}”, with something ${Math.round(least)} away`);
    }
    check();
  }
}

/**
 * Opens each page in each setting, goes through its whole graph and walks it at random. Give the report to
 * {@link focusFaults} in a test: `expect(focusFaults(await testFocus(pages, options))).toBe("")`.
 */
export async function testFocus(pages: FocusPages, options: FocusTestOptions = {}): Promise<FocusReport> {
  const report: FocusReport = { faults: [], excused: (options.exceptions ?? []).map((e) => ({ reason: e.reason, count: 0, sometimes: e.sometimes })), pages: 0, layers: 0, stops: 0, presses: 0 };
  let seed = options.seed ?? 1;
  for (const setting of options.settings ?? [{ width: 1920, height: 1080 }])
    for (const page of Object.keys(pages)) {
      report.pages++;
      const run = { report, page, setting, options };
      for (const way of [options.graph !== false && "graph", options.steps !== 0 && "walk"] as const) {
        if (!way) continue;
        const open = async () => pages[page]!(setting);
        const stage = await open();
        try {
          if (way === "graph") await focusLayers(open, run, await focusGraph(stage, run));
          else await focusWalk(stage, { ...run, seed: seed++ });
        } finally {
          stage.dispose();
        }
      }
    }
  return report;
}

/** The report's faults as text, one a line, and the exceptions nothing needed any more; empty when all is well. */
export function focusFaults(report: FocusReport): string {
  const lines = report.faults.map((f) => {
    const { width, height, ...more } = f.setting;
    const extra = Object.keys(more).length ? ` ${JSON.stringify(more)}` : "";
    return `${f.page}, ${width}x${height}${extra}${f.seed === undefined ? "" : `, seed ${f.seed}`}: rule ${f.rule}: ${f.what} (at “${f.at}”, after ${f.steps})`;
  });
  for (const e of report.excused) if (!e.count && !e.sometimes) lines.push(`an exception that nothing needs: ${e.reason}`);
  return lines.join("\n");
}
