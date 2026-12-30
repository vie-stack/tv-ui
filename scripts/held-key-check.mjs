// Holds the arrow keys down a page of rows in headless Chrome with its CPU slowed down, on both renderers,
// in a List of Lists and in the same page as a VirtualList of VirtualLists with `scrollMargin`. A desktop's
// own speed hides what a TV shows: 60 frames a second for both. Run `pnpm build` first (CHROME_PATH if
// Chrome is not in a usual place).
//
//   node scripts/held-key-check.mjs           what a machine with no GPU can tell (CI runs it): a held key
//                                             makes no card, never loses the focus and ends where List's
//                                             does, and the page starts no slower than List's
//   node scripts/held-key-check.mjs --gpu     the frame rate too, on this machine's GPU, with nothing else
//                                             running: about 5 minutes, one page at a time
//
// Options: `--slow 40` (how many times slower the CPU is: 6, or 30 with --gpu, where List's own rate on
// a 2022 laptop comes near a 2018 TV's), `--rows 12,40`, `--adapter viestack`, `--table` (prints the numbers, checks nothing),
// `--first` (the start and the first held key only), `--anew` (`reuse={false}`).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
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
const SLOW = Number(option("slow", GPU ? "30" : "6"));
// With no GPU the drawing is what is slow, whatever the page does: the first held key tells all there is.
const FIRST = !GPU || process.argv.includes("--first");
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

/** Opens `html` in a headless Chrome of its own, driven over the DevTools protocol. */
async function open(html) {
  const server = createServer((_req, res) => res.writeHead(200, { "content-type": "text/html" }).end(html)).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const profile = mkdtempSync(join(tmpdir(), "held-key-"));
  const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--no-first-run", "--window-size=1000,800", `--user-data-dir=${profile}`, ...(GPU ? [] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--remote-debugging-port=0", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const closed = new Promise((r) => chrome.once("close", r));
  const close = async () => {
    chrome.kill();
    server.close();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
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
    let id = 0;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      // An error in the page is the check's.
      if (message.method === "Runtime.exceptionThrown") console.error(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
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
    await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
    for (let i = 0; !(await evaluate("typeof window.start === 'function'")); i++) {
      if (i > 100) throw new Error("The page did not start.");
      await sleep(100);
    }
    await send("Page.bringToFront");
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

/** One page, start to end: every measure of the check. */
async function measure(page, kind, rows) {
  const { send, evaluate } = page;
  const watched = async (keys) => {
    const task = async () => (await send("Performance.getMetrics")).metrics.find((m) => m.name === "TaskDuration").value;
    await evaluate("watch()");
    const from = [await task(), Date.now()];
    await keys();
    const busy = ((await task()) - from[0]) / ((Date.now() - from[1]) / 1000);
    const r = { ...(await evaluate("report()")), busy: 100 * busy };
    return r;
  };
  const rest = 1200;
  const out = {};
  // Until the page has made all it makes ahead: how long that takes is this machine's. `early` holds before.
  const settled = async () => {
    await sleep(rest);
    for (let made = -1, i = 0; i < 40 && made !== (made = await evaluate("made()")); i++) await sleep(600);
  };
  await send("Emulation.setCPUThrottlingRate", { rate: SLOW });
  out.start = await evaluate(`start(${JSON.stringify(kind)}, ${rows})`);
  await settled();
  out.step = await watched(async () => {
    await hold(page, "Down", 1, 500);
    await sleep(500);
  });
  await hold(page, "Up", 1, 100);
  await settled();
  const down = Math.min(rows - 1, 25);
  // The first hold of a page just opened, its code still cold, then the same once more.
  out.first = await watched(() => hold(page, "Down", down, 100));
  if (FIRST) return out;
  await sleep(rest);
  out.up10 = await watched(() => hold(page, "Up", down, 100));
  await sleep(rest);
  out.down10 = await watched(() => hold(page, "Down", down, 100));
  await sleep(rest);
  await hold(page, "Up", down, 60);
  await sleep(rest);
  const some = Math.min(down, 12);
  out.down5 = await watched(() => hold(page, "Down", some, 200));
  await sleep(rest);
  out.right10 = await watched(() => hold(page, "Right", 7, 100));
  // The page opened again, and the key held at once: nothing was made ahead yet.
  await evaluate(`start(${JSON.stringify(kind)}, ${rows})`);
  out.early = await watched(() => hold(page, "Down", some, 100));
  await send("Emulation.setCPUThrottlingRate", { rate: 1 });
  return out;
}

const HELD = ["first", "down10", "up10", "down5"];
const NAMES = { step: "one step down", first: "first held Down, 10/s", up10: "held Up, 10 keys/s", down10: "held Down, 10 keys/s", down5: "held Down, 5 keys/s", right10: "held Right", early: "held Down as it opens" };
const errors = [];

async function check(adapter, rows) {
  const code = (await bundle(adapter)).replaceAll("</script", "<\\/script");
  // A page of its own for each, so neither runs on code the other warmed up.
  const alone = async (kind) => {
    const page = await open(`<!doctype html><body style="margin:0"><script>${code}</script>`);
    try {
      return await measure(page, kind, rows);
    } finally {
      await page.close();
    }
  };
  const [list, virtual] = [await alone("list"), await alone(process.argv.includes("--anew") ? "anew" : "virtual")];
  const show = (r) => `${r.fps.toFixed(0)} fps, worst ${r.worst.toFixed(0)} ms, busy ${r.busy.toFixed(0)}%, cut ${r.off.toFixed(0)} ms, ${r.made} made${r.lost ? `, ${r.lost} frames with no focus` : ""}`;
  const start = ({ ms, made }) => `${ms.toFixed(0)} ms, ${made} cards`;
  const line = (title, of) => `  ${title.padEnd(23)} ${of(list).padEnd(48)} | ${of(virtual)}`;
  console.log([`${adapter}, ${rows} rows, CPU ${SLOW}x slower (List | VirtualList)`, line("start", (r) => start(r.start)), ...Object.entries(NAMES).filter(([name]) => virtual[name]).map(([name, title]) => line(title, (r) => show(r[name])))].join("\n"));
  const fail = (what) => errors.push(`${adapter}, ${rows} rows: ${what}`);
  if (virtual.start.ms > list.start.ms * NOISE) fail("the start is slower than List's");
  for (const name of HELD.filter((name) => virtual[name])) {
    const [a, b] = [list[name], virtual[name]];
    if (b.focused !== a.focused) fail(`${NAMES[name]}: the focus ends on ${b.focused}, List's on ${a.focused}`);
    if (b.lost) fail(`${NAMES[name]}: ${b.lost} frames without a focus`);
    if (b.made) fail(`${NAMES[name]}: ${b.made} cards made while it is held`);
    if (!GPU) continue;
    if (b.off > a.off * CUT + 200) fail(`${NAMES[name]}: the focused card is cut for ${b.off.toFixed(0)} ms, List's for ${a.off.toFixed(0)}`);
    if (b.fps < a.fps * SHARE[name === "first" ? "first" : "later"]) fail(`${NAMES[name]}: ${b.fps.toFixed(0)} fps, List ${a.fps.toFixed(0)}`);
  }
}

/**
 * The least share of List's frame rate a held key keeps: the first of a page just opened, its code still
 * cold, and later ones. Measured, both keep 0.95 and more; a busy machine takes some of it. Rows made anew
 * whole kept 0.35 to 0.5.
 */
const SHARE = { first: 0.7, later: 0.8 };
/** How much longer than List's the focused card may be cut by the screen's edge, plus 200 ms. */
const CUT = 1.5;
/** How much longer a start may measure than List's and still be as fast. */
const NOISE = 1.15;
const all = async (adapter) => {
  for (const rows of ROWS) await check(adapter, rows);
};
// Pages side by side slow each other down: frame rates are measured one page at a time.
if (GPU) for (const adapter of ADAPTERS) await all(adapter);
else await Promise.all(ADAPTERS.map(all));
if (errors.length && !TABLE) {
  console.error(`\nA VirtualList with scrollMargin falls behind a List:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
if (!TABLE) console.log(GPU ? "\nHeld keys stay close to a List's frame rate, make no card and keep the focus." : "\nHeld keys make no card and keep the focus, and the pages start as fast as a List's.");
process.exit(0);
