// Holds the arrow keys down a page of rows in headless Chrome with its CPU slowed down, on both renderers,
// in a List of Lists and in the same page as a VirtualList of VirtualLists with `scrollMargin`. A desktop's
// own speed hides what a TV shows: 60 frames a second for both. Run `pnpm build` first (CHROME_PATH if
// Chrome is not in a usual place).
//
//   node scripts/held-key-check.mjs           what a machine with no GPU can tell (CI runs it): a key held
//                                             right after a cold start (a new browser's first page) never
//                                             shows a row with a card missing nor loses the focus, and finds
//                                             the rows it comes to first there, so few cards are made under it
//                                             (12 and 40 rows, on a CPU 20 times slower); one held half a second
//                                             after it, as a page of 40 rows makes the others, is heard at once; one held
//                                             later makes no card, also along the longest row, where a frame runs about as
//                                             much script as in a List; both end where List's do, the wheel ends
//                                             where List's does, and the page starts no slower (one of 2 rows
//                                             too; one of 12 at most a quarter); right after a cold start, Down pressed every half second
//                                             (40 rows) never waits for more than a few rows' cards made in
//                                             one go, and Right held (12 rows) has none made but its own
//                                             row's: these two on that CPU too
//   node scripts/held-key-check.mjs --gpu     the frame rate too, on this machine's GPU, with nothing else
//                                             running (it waits for that): one page at a time, about 7
//                                             minutes for each page
//                                             (`--rows 12 --adapter viestack` for one); `--cards` looks for
//                                             missing cards too, which slows both
//
// Options: `--slow 40` (how many times slower the CPU is: 6, or 40 with --gpu, where a page of 40 rows in a
// List takes 3 s to start on a 2022 laptop), `--rows 12,40`, `--adapter viestack`,
// `--only cold,steps,along,start,row,down30` (some measures alone), `--after 500` (how long after the first frame of a cold start the key goes
// down: at once, and 500 ms after it too, 1000 with --gpu), `--runs 3` (how many times each page is measured: the middle one counts), `--table` (prints the numbers, checks nothing), `--anew`
// (`reuse={false}`).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";
import { solidJsx } from "../rolldown.shared.js";

const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("No Chrome found: set CHROME_PATH.");
const option = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const ROWS = option("rows", "12,40").split(",").map(Number);
const ADAPTERS = option("adapter", "viestack,solidtv").split(",");
const GPU = process.argv.includes("--gpu");
const SLOW = Number(option("slow", GPU ? "40" : "6"));
/** Where what is made ahead is counted: slow enough that a frame's share of it is a few cards. */
const SLOWER = Math.max(SLOW, 20);
// With no GPU the drawing is what is slow, whatever the page does: the first held key tells all there is.
const FIRST = !GPU || process.argv.includes("--first");
const ONLY = option("only", "") ? option("only", "").split(",") : undefined;
const wants = (name) => !ONLY || ONLY.includes(name);
const RUNS = Number(option("runs", GPU ? "3" : "1"));
const AFTER = option("after", GPU ? "0,1000" : "0,500").split(",").map(Number);
// Looking for missing cards in every frame takes time of its own: not where the frame rate is measured.
const LOOK = !GPU || process.argv.includes("--cards");
const TABLE = process.argv.includes("--table");

// The solidtv renderer takes numeric colors: "#rrggbbaa" becomes 0xrrggbbaa, as @tv-ui/app's preset does.
const hexColors = { name: "hex-colors", transform: (code, id) => (/\.(jsx?|tsx?)$/.test(id) ? { code: code.replace(/"#([0-9a-fA-F]{8})"/g, "0x$1") } : undefined) };

async function bundle(name) {
  const b = await rolldown({ input: fileURLToPath(new URL(`./held-key/${name}.tsx`, import.meta.url)), plugins: [solidJsx(), ...(name === "solidtv" ? [hexColors] : [])], resolve: { alias: { "@js-stack/renderer": fileURLToPath(new URL("../vendor/stack/packages/renderer/dist/index.js", import.meta.url)) } }, platform: "browser", logLevel: "silent", transform: { define: { "process.env.NODE_ENV": '"production"' } } });
  const { output } = await b.generate({ format: "iife", codeSplitting: false });
  await b.close();
  return output[0].code;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** How many cores all that runs on this machine kept busy since `from` (what this returned before, as `at`). */
const cores = (from) => {
  const at = cpus().map(({ times }) => ({ idle: times.idle, all: Object.values(times).reduce((a, b) => a + b, 0) }));
  return { at, busy: from ? at.reduce((sum, c, i) => sum + 1 - (c.idle - from[i].idle) / Math.max(1, c.all - from[i].all), 0) : 0 };
};
/** With --gpu: until nothing else keeps more than `QUIET` cores busy, for a while; gives up after 5 minutes. */
async function quiet() {
  for (let i = 0; GPU && i < 100; i++) {
    const { at } = cores();
    await sleep(3000);
    if (cores(at).busy < QUIET) return;
  }
}
/** A page keeps itself, the GPU's process and the browser busy; more than that is another program's, and slows it. */
const QUIET = 1.5;
const OWN = 2.8;
let disturbed = 0;
/** Runs `measure` on a quiet machine: again, 6 times at most, where another program ran meanwhile. */
async function undisturbed(measure) {
  for (let i = 0; ; i++) {
    await quiet();
    const { at } = cores();
    const out = await measure();
    const { busy } = cores(at);
    if (!GPU || busy < OWN) return out;
    disturbed++;
    if (i === 6) return out;
  }
}

/** Opens `html` in a headless Chrome of its own, driven over the DevTools protocol. */
async function open(html, cold, slow = SLOW) {
  const server = createServer((_req, res) => res.writeHead(200, { "content-type": "text/html" }).end(html)).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const profile = mkdtempSync(join(tmpdir(), "held-key-"));
  const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--no-first-run", "--window-size=1000,800", `--user-data-dir=${profile}`, ...(GPU ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--remote-debugging-port=0", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const closed = new Promise((r) => chrome.once("close", r));
  // Neither Chrome nor its profile (up to 170 MB) is left behind when the check fails or is stopped: an exit waits for nothing,
  // so Chrome is killed at once, and the removal tried again while its last processes still write.
  const remove = () => rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  const stop = () => {
    chrome.kill("SIGKILL");
    remove();
  };
  process.once("exit", stop);
  const close = async () => {
    chrome.kill();
    server.close();
    await closed;
    remove();
    process.off("exit", stop);
  };
  try {
    const port = await new Promise((resolve, reject) => {
      let text = "";
      chrome.stderr.on("data", (d) => {
        const found = /ws:\/\/127\.0\.0\.1:(\d+)/.exec((text += d));
        if (found) resolve(found[1]);
      });
      setTimeout(() => reject(new Error("Chrome did not start.")), 30_000).unref();
    });
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const socket = new WebSocket(webSocketDebuggerUrl);
    await new Promise((r) => (socket.onopen = r));
    const waiting = new Map();
    let shown;
    const first = new Promise((r) => (shown = r));
    let id = 0;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      // An error in the page is the check's.
      if (message.method === "Runtime.exceptionThrown") console.error(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
      // The page's first frame is there: heard as it comes, where a question of ours would wait behind all the page makes next.
      if (message.method === "Runtime.consoleAPICalled" && message.params.args[0]?.value === "first frame") shown();
      waiting.get(message.id)?.(message);
      waiting.delete(message.id);
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => (waiting.set(++id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result))), socket.send(JSON.stringify({ id, method, params }))));
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    await send("Page.enable");
    await send("Runtime.enable");
    await send("Performance.enable");
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await send("Page.bringToFront");
    // A cold start: the slow CPU loads, reads and runs the page's code for the first time as it shows its rows.
    if (cold) await send("Emulation.setCPUThrottlingRate", { rate: slow });
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/${cold ? `#${cold}` : ""}` });
    if (cold) await Promise.race([first, sleep(120_000).then(() => Promise.reject(new Error("The page did not start.")))]);
    for (let i = 0; !cold && !(await evaluate("typeof window.start === 'function'")); i++) {
      if (i > 1200) throw new Error("The page did not start.");
      await sleep(100);
    }
    return { send, evaluate, close };
  } catch (error) {
    await close();
    throw error;
  }
}

const CODES = { Left: 37, Up: 38, Right: 39, Down: 40 };

/** Sends `count` trusted presses of an arrow by the clock, one every `gap` ms, as a held key's repeats, then lets it go. */
async function hold({ send }, name, count, gap) {
  const key = { key: `Arrow${name}`, code: `Arrow${name}`, windowsVirtualKeyCode: CODES[name] };
  const from = Date.now();
  for (let i = 0; i < count; i++) {
    void send("Input.dispatchKeyEvent", { type: "keyDown", autoRepeat: i > 0, ...key });
    await sleep(Math.max(0, from + (i + 1) * gap - Date.now()));
  }
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
}

/** Runs `keys` and tells what the page showed meanwhile. */
async function watched({ send, evaluate }, keys, after) {
  const metrics = async () => Object.fromEntries((await send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  if (after === undefined) await evaluate("watch()");
  // Not waited for: a page that makes its rows may answer only once it is done.
  const before = metrics();
  if (after) await sleep(after);
  await keys();
  const [from, to] = [await before, await metrics()];
  const seen = await evaluate("report()");
  return { ...seen, busy: (100 * (to.TaskDuration - from.TaskDuration)) / (to.Timestamp - from.Timestamp), script: (1000 * (to.ScriptDuration - from.ScriptDuration)) / seen.frames };
}

/** Until the page has made all it makes ahead: how long that takes is this machine's. */
async function settled({ evaluate }) {
  await sleep(1500);
  for (let made = -1, i = 0; i < 40 && made !== (made = await evaluate("made()")); i++) await sleep(600);
}

/**
 * Right and Left held along the page's longest row, which the focus comes to from row `now` a key at a time; each way
 * twice, the second time once the code is warm.
 */
async function rowKeys(page, rows, now) {
  const row = rows > LONGEST + LENGTHS ? LONGEST + 2 * LENGTHS : LONGEST;
  const out = { row };
  await hold(page, row > now ? "Down" : "Up", Math.abs(row - now), 300);
  await settled(page);
  for (const way of ["Right", "Left", "Right", "Left"]) {
    const seen = await watched(page, () => hold(page, way, 23, 100));
    const was = out[`row${way}`];
    out[`row${way}`] = was ? { ...seen, made: was.made + seen.made, lost: was.lost + seen.lost, script: Math.min(was.script, seen.script) } : seen;
    await sleep(600);
  }
  return out;
}

/** One page, start to end: every measure of the check but the cold start's. */
async function measure(page, kind, rows) {
  const { send, evaluate } = page;
  const out = {};
  const far = Math.min(rows - 1, 25);
  const run = async (name, key, count, gap) => {
    if (!wants(name)) return FIRST ? undefined : hold(page, key, count, gap);
    out[name] = await watched(page, () => hold(page, key, count, gap));
    await sleep(1200);
  };
  await send("Emulation.setCPUThrottlingRate", { rate: SLOW });
  out.start = await evaluate(`start(${JSON.stringify(kind)}, ${rows})`);
  await settled(page);
  // The first hold of a page just opened, its code still cold, then the same once more.
  await run("first", "Down", far, 100);
  if (wants("row")) {
    const { row, ...seen } = await rowKeys(page, rows, wants("first") || !FIRST ? far : 0);
    Object.assign(out, seen);
    await hold(page, row > far ? "Up" : "Down", Math.abs(row - far), 300);
    await settled(page);
  }
  if (FIRST) return out;
  await run("up10", "Up", far, 100);
  await run("down10", "Down", far, 100);
  await run("up30", "Up", far, 33);
  await run("down30", "Down", far, 33);
  return out;
}

/** The mouse's wheel turned over a page just settled, a notch at a time, to its end: where the page is then. */
async function wheel(page, kind, rows) {
  const { send, evaluate } = page;
  await evaluate(`start(${JSON.stringify(kind)}, ${rows}, true)`);
  await settled(page);
  for (let i = 0; i < 6 * rows; i++) {
    await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 400, y: 300, deltaX: 0, deltaY: 100 });
    await sleep(8);
  }
  await sleep(1000);
  return Math.round((await evaluate("scrolled()")).offset);
}

const held = (rows) => (page) => hold(page, "Down", Math.min(rows - 1, 25), 100);
/** Down pressed every half second, while the page still makes its rows. */
const steps = async (page) => {
  for (let i = 0; i < 8; i++) {
    await hold(page, "Down", 1, 20);
    await sleep(480);
  }
};
/** Right held along the first row, from its first card to its last. */
const along = (page) => hold(page, "Right", 11, 100);

/**
 * A page of its own, opened on a slow CPU, the `keys` pressed `after` ms once its first frame is there. The page watches
 * from its first frame by itself: asked to, it would answer only once it had made its rows, seconds after that.
 */
async function coldStart(page, keys, after) {
  const out = await watched(page, () => keys(page), after);
  return { ...out, start: await page.evaluate("window.cold") };
}

const NAMES = { first: "first held Down, 10/s", up10: "held Up, 10 keys/s", down10: "held Down, 10 keys/s", up30: "held Up, 30 keys/s", down30: "held Down, 30 keys/s", rowRight: "held Right along a row", rowLeft: "held Left along a row" };
const errors = [];

async function check(adapter, rows) {
  const code = (await bundle(adapter)).replaceAll("</script", "<\\/script");
  const html = `<!doctype html><body style="margin:0"><script>${code}</script>`;
  // A browser of its own for each, so neither runs on code the other warmed up. `run(page, kind)`.
  const both = async (run, cold, slow) => {
    const out = [];
    for (const kind of ["list", process.argv.includes("--anew") ? "anew" : "virtual"])
      out.push(
        await undisturbed(async () => {
          const page = await open(html, cold ? `${kind},${rows},${LOOK}` : undefined, slow);
          try {
            return await run(page, kind);
          } finally {
            await page.close();
          }
        }),
      );
    return out;
  };
  const show = (r) => `${r.each ?? r.fps.toFixed(0)} fps, worst ${r.worst.toFixed(0)} ms, busy ${r.busy.toFixed(0)}%, cut ${r.off.toFixed(0)} ms, ${r.made} made${r.holes ? `, a card missing for ${r.hole.toFixed(0)} ms` : ""}${r.lost ? `, ${r.lost} frames with no focus` : ""}`;
  const startOf = ({ start }) => `${start.ms.toFixed(0)} ms, ${start.made} cards`;
  const lines = [`${adapter}, ${rows} rows, CPU ${SLOW}x slower (List | VirtualList)`];
  const line = (title, a, b) => lines.push(`  ${title.padEnd(26)} ${a.padEnd(52)} | ${b}`);
  const fail = (what) => errors.push(`${adapter}, ${rows} rows: ${what}`);
  const same = (title, a, b) => {
    if (b.focused !== a.focused) fail(`${title}: the focus ends on ${b.focused}, List's on ${a.focused}`);
    if (b.lost) fail(`${title}: ${b.lost} frames without a focus`);
  };
  const starts = [];
  if (wants("cold")) {
    for (const after of AFTER) {
      // A page of 12 rows made them all in its first frame.
      if (after && !GPU && rows <= 12) continue;
      const runs = [];
      for (let i = 0; i < RUNS; i++) {
        const [a, b] = await both((page) => coldStart(page, held(rows), after), true, SLOWER);
        runs.push([a, b]);
        if (SLOWER === SLOW) starts.push([a.start, b.start]);
        line(`cold start, CPU ${SLOWER}x slower`, startOf(a), startOf(b));
        line(`  held ${after} ms later`, `${show(a)}, heard ${a.late.toFixed(0)} ms late`, `${show(b)}, heard ${b.late.toFixed(0)} ms late`);
        // A held key waits for a row that is not made yet: it may be a few rows behind List's, never past it nor in another column.
        const [[ra, ca], [rb, cb]] = [a, b].map((r) => r.focused.split(".").map(Number));
        if (ca !== cb || rb > ra || !rb) fail(`held after a cold start: the focus ends on ${b.focused}, List's on ${a.focused}`);
        if (b.stood > STOOD) fail(`held after a cold start: the focus stands still for ${b.stood.toFixed(0)} ms while the key is held, more than ${STOOD}`);
        if (b.lost) fail(`held after a cold start: ${b.lost} frames without a focus`);
        if (b.batch > BATCH) fail(`held after a cold start: ${b.batch} cards made in one go, more than ${BATCH}`);
        const most = after ? MADE.later : MADE.once;
        if (b.made > most) fail(`held ${after} ms after a cold start: ${b.made} cards made while it is held, more than ${most}`);
        if (b.start.made < THERE) fail(`the first frame of a cold start has ${b.start.made} cards, fewer than the ${THERE} a key held at once comes to first`);
        // A busy machine holds a key up now and then, a page that lets none in until its rows are made every time.
        let { late } = b;
        for (let i = 0; after && !GPU && i < 3 && late > LATE; i++) {
          late = Math.min(late, (await both((page) => coldStart(page, held(rows), after), true, SLOWER))[1].late);
          line("  held again", "", `heard ${late.toFixed(0)} ms late`);
        }
        if (after && !GPU && late > LATE) fail(`held ${after} ms after a cold start: a key is heard ${late.toFixed(0)} ms late, more than ${LATE}`);
        if (b.holes) fail(`held after a cold start: a card of a row on the screen is missing for ${b.hole.toFixed(0)} ms (${b.most} at most)`);
      }
      const [a, b] = [0, 1].map((k) => middle(runs.map((r) => r[k].fps)));
      if (GPU && b < a * SHARE.cold) fail(`held ${after} ms after a cold start: ${b.toFixed(0)} fps, List ${a.toFixed(0)}`);
    }
  }
  // While the page still makes its rows: single presses down a long page, and a key held along a row.
  for (const [name, title, keys, after, on] of [
    ["steps", "Down every 500 ms", steps, 300, rows > 12],
    ["along", "held Right at once", along, 0, rows === 12],
  ]) {
    if (!on || !wants(name)) continue;
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const [a, b] = await both((page) => coldStart(page, keys, after), true, SLOWER);
      runs.push([a, b]);
      line(`cold start, CPU ${SLOWER}x slower`, startOf(a), startOf(b));
      line(`  ${title}`, show(a), `${show(b)}, ${b.batch} in one go at most`);
      same(title, a, b);
      if (b.holes) fail(`${title}: a card of a row on the screen is missing for ${b.hole.toFixed(0)} ms (${b.most} at most)`);
      if (b.batch > BATCH) fail(`${title}: ${b.batch} cards made in one go, more than ${BATCH}`);
      if (name === "along" && b.made > ALONG) fail(`${title}: ${b.made} cards made while it is held, more than the ${ALONG} of its row`);
    }
    if (!GPU) continue;
    const [a, b] = [0, 1].map((k) => middle(runs.map((r) => r[k].fps)));
    if (b < a * SHARE.cold) fail(`${title}: ${b.toFixed(0)} fps, List ${a.toFixed(0)}`);
    const [c, d] = [0, 1].map((k) => middle(runs.map((r) => r[k].worst)));
    if (d > c * CUT + 100) fail(`${title}: the longest frame takes ${d.toFixed(0)} ms, List's ${c.toFixed(0)}`);
  }
  if (["row", ...Object.keys(NAMES)].some(wants)) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const [a, b] = await both((page, kind) => measure(page, kind, rows));
      line("start", startOf(a), startOf(b));
      starts.push([a.start, b.start]);
      runs.push([a, b]);
    }
    for (const [name, title] of Object.entries(NAMES)) {
      if (!runs[0][1][name]) continue;
      // The run in the middle, with every run's frames; a fault in any of them counts.
      const [a, b] = [0, 1].map((k) => {
        const all = runs.map((run) => run[k][name]);
        const each = all.map((r) => r.fps.toFixed(0)).join(", ");
        const mid = all.toSorted((x, y) => x.fps - y.fps)[all.length >> 1];
        return { ...mid, each, made: Math.max(...all.map((r) => r.made)), lost: Math.max(...all.map((r) => r.lost)) };
      });
      const along = name.startsWith("row");
      line(title, show(a) + (along ? `, ${a.script.toFixed(1)} ms a frame` : ""), show(b) + (along ? `, ${b.script.toFixed(1)} ms a frame` : ""));
      for (const run of runs) same(title, run[0][name], run[1][name]);
      if (b.made) fail(`${title}: ${b.made} cards made while it is held`);
      if (!GPU) continue;
      if (b.off > a.off * CUT + 200) fail(`${title}: the focused card is cut for ${b.off.toFixed(0)} ms, List's for ${a.off.toFixed(0)}`);
      if (b.fps < a.fps * SHARE[name === "first" ? "first" : "later"]) fail(`${title}: ${b.fps.toFixed(0)} fps, List ${a.fps.toFixed(0)}`);
    }
    // Both ways together: a frame's share is a millisecond or less, and one way alone too few of them to tell.
    if (runs[0][0].rowRight) {
      const script = (r) => (r.rowRight.script + r.rowLeft.script) / 2;
      let [a, b] = [0, 1].map((k) => Math.min(...runs.map((run) => script(run[k]))));
      // Over the limit, both are measured again, three times at most: more work stays over it, a busy moment does not.
      for (let i = 0; i < 3 && b > a * ROW + 0.1; i++) {
        const again = await both(async (page, kind) => {
          await page.send("Emulation.setCPUThrottlingRate", { rate: SLOW });
          await page.evaluate(`start(${JSON.stringify(kind)}, ${rows})`);
          await settled(page);
          return script(await rowKeys(page, rows, 0));
        });
        line("  its script again", `${again[0].toFixed(1)} ms a frame`, `${again[1].toFixed(1)} ms a frame`);
        [a, b] = [Math.min(a, again[0]), Math.min(b, again[1])];
      }
      if (b > a * ROW + 0.1) fail(`a key held along a row: ${b.toFixed(1)} ms of script a frame, List ${a.toFixed(1)}`);
    }
  }
  if (starts.length && rows > 12) {
    const [a, b] = [0, 1].map((k) => Math.min(...starts.map((s) => s[k].ms)));
    if (b > a * NOISE) fail(`the start takes ${b.toFixed(0)} ms, List's ${a.toFixed(0)}`);
  }
  if (wants("wheel")) {
    const [a, b] = await both((page, kind) => wheel(page, kind, rows));
    line("the wheel's end", `${a}`, `${b}`);
    if (a !== b) fail(`the wheel ends at ${b}, List's at ${a}`);
  }
  console.log(lines.join("\n"));
}

/** The cold start alone, of a page too short for a window: it must cost about what a List does, `limit` times it at most. */
async function checkStart(adapter, rows, limit) {
  if (!wants("start")) return;
  const html = `<!doctype html><body style="margin:0"><script>${(await bundle(adapter)).replaceAll("</script", "<\\/script")}</script>`;
  const times = { list: [], virtual: [] };
  let a, b;
  let over = true;
  // In turn, the first one first every other time: what else runs on the machine slows both alike. Over the limit, both
  // are timed again and judged at 3, then at 8 times as many: a shared machine's starts differ by more than the limit
  // leaves, and a few of them tell a tenth from a fifth only by luck.
  for (let i = 0; over ? i < 8 * STARTS : ![1, 3].some((k) => i === k * STARTS); i++) {
    for (const kind of i % 2 ? ["virtual", "list"] : ["list", "virtual"])
      times[kind].push(
        await undisturbed(async () => {
          const page = await open(html, `${kind},${rows}`);
          try {
            return await page.evaluate("window.cold.ms");
          } finally {
            await page.close();
          }
        }),
      );
    const [c, d] = [times.list, times.virtual].map((all) => middle([...all]));
    [a, b] = GPU ? [c, d] : [times.list, times.virtual].map((all) => Math.min(...all));
    // By the fastest of each and by the middle ones: one lucky start of the List alone is no slower page.
    if ([1, 3, 8].some((k) => i + 1 === k * STARTS)) over = b > a * limit && d > c * limit;
  }
  console.log(`${adapter}, ${rows} rows, CPU ${SLOW}x slower: a cold start takes ${a.toFixed(0)} ms in a List, ${b.toFixed(0)} in a VirtualList (${times.list.length} of each)`);
  if (over) errors.push(`${adapter}, ${rows} rows: the start takes ${b.toFixed(0)} ms, List's ${a.toFixed(0)}`);
}

const middle = (all) => all.sort((a, b) => a - b)[all.length >> 1];
/**
 * The least share of List's frame rate a held key keeps: a second after a cold start, the first of a page that
 * settled, its code still cold, and later ones.
 */
const SHARE = { cold: 0.65, first: 0.7, later: 0.8 };
/**
 * The most cards made under a key held right after a cold start, whatever the page's length. Held at once it finds the
 * rows it comes to first there, then uses those left behind again. Later, the making may have come anywhere. The rows
 * made ahead would be a dozen cards each: they wait.
 */
const MADE = { once: 25, later: 40 };
/** The least cards a page's first frame has, for a key held at once: what 12 rows show of theirs. */
const THERE = 100;
/** How long, in ms, a key pressed while the page makes its rows may wait to be heard: 650 when they were made inside the frames. */
const LATE = 400;
/**
 * The longest time, in ms, the focus stands on one card while a key is held and the page still makes its rows: under the
 * 2 s after which a held key goes on without its row, so a row that is never made shows. How far it gets is only the machine's
 * speed: row 25 on a fast one, row 11 on a very slow one.
 */
const STOOD = 1500;
/** The most cards made in one go once the first frame is there: no frame comes, and no key is heard, until they are. */
const BATCH = 45;
/** The most cards made under a key held along a row right after a cold start: the row's own. */
const ALONG = 20;
/** The page's row with the most cards, 24, in every so many rows. */
const LONGEST = 7;
const LENGTHS = 11;
/** How much more script than List's a frame may run while a key is held along a row: a window that works at each key took 1.6 and 1.85 times. */
const ROW = 1.5;
/** How many cold starts of a short page are timed. */
const STARTS = GPU ? 7 : 4;
/** How much longer than List's the focused card may be cut by the screen's edge, plus 200 ms. */
const CUT = 1.5;
/** How much longer a start may measure than List's and still be as fast: the fastest of each, since what else runs only adds. */
const NOISE = 1.15;
/**
 * The same of a page of up to 12 rows, all made in the first frame: each row and card has a box of its own on top (about a
 * tenth more). Of 2 rows too long is what a page once took that made its window as it started: 1.24 and 1.38 times List's.
 */
const BOXES = { 2: 1.2, 12: 1.25 };
const startsOf = async (adapter) => {
  await checkStart(adapter, 2, BOXES[2]);
  if (ROWS.includes(12)) await checkStart(adapter, 12, BOXES[12]);
};
const all = async (adapter) => {
  for (const rows of ROWS) await check(adapter, rows);
};
// Every time, not once: a second Ctrl-C (or pnpm's, which passes its own on) would end the check before its profiles are gone.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGPIPE"]) process.on(signal, () => process.exit(1));
// Pages side by side slow each other down: frame rates are measured one page at a time.
// So are the starts: a few hundred milliseconds, which another page beside them may double.
for (const adapter of ADAPTERS) await startsOf(adapter);
if (GPU) for (const adapter of ADAPTERS) await all(adapter);
else await Promise.all(ADAPTERS.map(all));
if (disturbed) console.log(`${disturbed} measures made again: another program kept the machine busy.`);
if (errors.length && !TABLE) {
  console.error(`\nA VirtualList with scrollMargin falls behind a List:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
if (!TABLE) console.log(GPU ? "\nHeld keys stay close to a List's frame rate, make no card and keep the focus." : "\nHeld keys show every card, make none once the page is made and keep the focus, the wheel ends where a List's does, and the pages start as fast.");
process.exit(0);
