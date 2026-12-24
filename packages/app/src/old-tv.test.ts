import { createContext, runInContext, runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { classicPage, OLD_TV_BUILT_INS, OLD_TV_POLYFILLS, oldTv, wrapTopLevelAwait } from "./old-tv";

/** What the plugin makes of a built script. */
async function lowered(code: string) {
  const bundle = { "app.js": { type: "chunk", code }, "app.css": { type: "asset", source: "let a" } };
  await (oldTv().generateBundle as unknown as (options: unknown, bundle: unknown) => Promise<void>)({}, bundle);
  return bundle["app.js"].code;
}

test("a built script keeps none of the syntax an old TV's engine runs slowly, and does the same", async () => {
  const source = `(function () {
    const seen = [];
    let total = 0;
    const size = ([w, h], k = 2, ...more) => ({ area: w * h * k, more });
    for (const n of new Set([1, 2, 3])) { if (n > 2) break; total += n; seen.push(() => n); }
    for (const [key, { v }] of new Map([["a", { v: 4 }]])) seen.push(() => key + v);
    const [first, ...rest] = new Set([7, 8, 9]);
    return JSON.stringify([total, seen.map((f) => f()), size([2, 3]), size(...[[1, 2], 3, 4, 5]), first, rest, Math.max(...new Set([1, 5]))]);
  })()`;
  const out = await lowered(source);
  expect(out).not.toMatch(/\b(let|const)\b|\.\.\.| of /);
  expect(runInNewContext(out)).toBe(runInNewContext(source));
});

test("a classic script keeps no import(), which that browser cannot parse: it rejects when it runs", async () => {
  // As a library's loader for another platform: an address known only when it runs, which no bundler inlines.
  const out = await lowered(`globalThis.env = { load: (url) => import(url), text: "import(x)" };`);
  const page = createContext({}) as { env?: { load(url: string): Promise<unknown>; text: string } };
  runInContext(out, page);
  expect(out.replace(/"[^"]*"/g, "")).not.toMatch(/\bimport\b/);
  expect(page.env!.text).toBe("import(x)");
  await expect(page.env!.load("./x.js")).rejects.toThrow("no import()");
});

test("the build is for that browser, whatever the preset asked for", () => {
  const config = { build: { target: "es2022" } };
  (oldTv().configResolved as unknown as (config: unknown) => void)(config);
  expect(config.build.target).toBe("chrome53");
});

test("a function made a string runs where the script's helpers are not, as a worker's code does", async () => {
  // As @js-stack/renderer starts its image worker: the functions' source joined into one script.
  const source = `(function () {
    function decode(bytes, k = 1) {
      const [w, h] = size(bytes);
      function size(b) { return [b.length, 2]; }
      let sum = 0;
      for (const v of new Set(bytes)) sum += v;
      return [w, h, sum * k, ...bytes].join();
    }
    const main = async (run) => { const [r] = [run([1, 2, 2], 3)]; return r; };
    const named = function inner({ a }) { return a; };
    const tpl = \`(\${named})({ a: 4 })\`;
    const [x, ...rest] = [5, 6, 7];
    const script = "(" + main + ")(" + decode + ")";
    return { script, tpl, worker: String(decode), other: decode.toString(), here: decode([3, 4]) + x + rest.length };
  })()`;
  const out = await lowered(source);
  const kept = runInNewContext(out) as Record<string, string>;
  // Each runs alone, in a context with none of the script's names.
  expect(await runInNewContext(kept.script!)).toBe("3,2,9,1,2,2");
  expect(runInNewContext(kept.tpl!)).toBe(4);
  expect(runInNewContext(`(${kept.worker})([1, 1])`)).toBe("2,2,1,1,1");
  expect(kept.other).toBe(kept.worker);
  expect(kept.here).toBe("2,2,7,3,452");
  // The rest of the script is lowered, the functions made strings are not.
  const texts = [/function decode[\s\S]*?\n {4}\}/, /async \(run\) => \{[^\n]*?return r; \}/, /function inner\(\{ a \}\) \{ return a; \}/].map((re) => source.match(re)![0]);
  const outside = texts.reduce((rest, text) => rest.replace(text, ""), out);
  expect(texts.every((text) => out.includes(text))).toBe(true);
  expect(outside).not.toMatch(/\b(let|const)\b|\.\.\./);
  expect(kept.worker).toContain("const [w, h] = size(bytes);");
});

/** A context with none of OLD_TV_BUILT_INS (as Chrome 53), its polyfills run in it, and a fetch that never answers. */
function oldBrowser() {
  const context = createContext({ setTimeout, DOMException });
  runInContext("var self = this; self.fetch = function () { return new Promise(function () {}); };", context);
  for (const name of OLD_TV_BUILT_INS) runInContext(`delete ${name.includes(".") ? name : "self." + name}`, context);
  runInContext("delete this.globalThis", context);
  expect(runInContext(`[${OLD_TV_BUILT_INS.map((n) => `typeof ${n}`).join(",")}].filter(function (t) { return t !== "undefined"; }).length`, context)).toBe(0);
  runInContext(OLD_TV_POLYFILLS, context);
  return (code: string) => runInContext(code, context);
}

test("the polyfills define every built-in they name, as the newer browsers have them", async () => {
  const run = oldBrowser();
  for (const name of OLD_TV_BUILT_INS) expect(run(`typeof ${name}`), name).not.toBe("undefined");
  expect(run("[1, [2, [3, [4]]]].flat()")).toEqual([1, 2, [3, [4]]]);
  expect(run("[1, [2, [3, [4]]]].flat(Infinity)")).toEqual([1, 2, 3, 4]);
  expect(run("[1, 2].flatMap(function (x) { return [x, x * 2]; })")).toEqual([1, 2, 2, 4]);
  expect(run("[[1, [1, 2, 3].at(-1), [4].at(5)], Object.entries({ a: 1 }), Object.values({ a: 1, b: 2 }), Object.fromEntries([['k', 3]])]")).toEqual([[1, 3, undefined], [["a", 1]], [1, 2], { k: 3 }]);
  for (const [s, n, f] of [["5", 3, "0"], ["abc", 2, "0"], ["7", 6, "ab"], ["x", 4, undefined], ["x", 3, ""]] as const) {
    expect(run(`${JSON.stringify(s)}.padStart(${n}, ${JSON.stringify(f)})`)).toBe(s.padStart(n, f));
    expect(run(`${JSON.stringify(s)}.padEnd(${n}, ${JSON.stringify(f)})`)).toBe(s.padEnd(n, f));
  }
  expect(run('Array.from("a1b22c".matchAll(/\\d+/g), function (m) { return m[0] + "@" + m.index; })')).toEqual(["1@1", "22@3"]);
  expect(await run("Promise.resolve(4).finally(function () { return 9; })")).toBe(4);
  expect(await run('new Promise(function (r) { queueMicrotask(function () { r(globalThis === self); }); })')).toBe(true);
});

test("the polyfilled AbortController calls its listeners once, and a fetch given its signal rejects", async () => {
  const run = oldBrowser();
  const result = run(`(function () {
    var c = new AbortController(), calls = [], gone = function () { calls.push("removed"); };
    c.signal.onabort = function (e) { calls.push("onabort:" + e.type); };
    c.signal.addEventListener("abort", function (e) { calls.push("listener:" + (e.target === c.signal)); });
    c.signal.addEventListener("abort", gone);
    c.signal.removeEventListener("abort", gone);
    var fetched = fetch("x", { signal: c.signal }).then(null, function (e) { return "rejected:" + e.name; });
    c.abort();
    c.abort();
    var threw = ""; try { c.signal.throwIfAborted(); } catch (e) { threw = e.name; }
    return { calls: calls, aborted: c.signal.aborted, reason: c.signal.reason.name, threw: threw, fetched: fetched,
      early: fetch("x", { signal: c.signal }).then(null, function (e) { return "at once:" + e.name; }),
      own: new AbortController().abort("why") };
  })()`);
  expect(result.calls).toEqual(["onabort:abort", "listener:true"]);
  expect([result.aborted, result.reason, result.threw]).toEqual([true, "AbortError", "AbortError"]);
  expect(await result.fetched).toBe("rejected:AbortError");
  expect(await result.early).toBe("at once:AbortError");
});

test("a browser that has them keeps its own built-ins", () => {
  const context = createContext({ fetch: () => 0 });
  const native = runInContext("[AbortController = function Native() {}, Array.prototype.at, fetch]", context);
  runInContext("var self = this;" + OLD_TV_POLYFILLS, context);
  expect(runInContext("[AbortController, Array.prototype.at, fetch]", context)).toEqual(native);
});

test("an entry's top-level await runs in an async function after its imports", async () => {
  const code = 'import { a } from "./a";\nconst x = await a();\nfor await (const y of x) console.log(y);\nimport b from "./b";\nb(x);';
  const out = (await wrapTopLevelAwait(code))!;
  expect(out).toBe('import { a } from "./a";\nimport b from "./b";\n(async () => {\nconst x = await a();\nfor await (const y of x) console.log(y);\nb(x);\n})().catch((e) => setTimeout(() => { throw e; }));\n');
  expect(await wrapTopLevelAwait("async function f() { await g(); }\nf();")).toBeNull();
  expect(await wrapTopLevelAwait("const x = 1;")).toBeNull();
  await expect(wrapTopLevelAwait("export const x = await f();", "m.js")).rejects.toThrow(/m\.js exports/);
});

test("below Chrome 61 the page loads one classic script and preloads no module", () => {
  const html = '<head><script type="module" crossorigin src="./assets/index-1.js"></script>\n<link rel="modulepreload" crossorigin href="./assets/x.js"><script async type="module">go()</script></head>';
  expect(classicPage(html)).toBe('<head><script defer src="./assets/index-1.js"></script><script>go()</script></head>');
  const config = (target?: `chrome${number}`) => (oldTv({ target }).config as unknown as () => { build?: { rolldownOptions: unknown } } | undefined)();
  expect(config()!.build!.rolldownOptions).toEqual({ output: { format: "iife", codeSplitting: false } });
  expect(config("chrome69")).toBeUndefined();
});

test("the page's polyfills come first in its head, also with modules", () => {
  const html = '<head><script type="module" src="./a.js"></script></head>';
  for (const target of ["chrome53", "chrome69"] as const) {
    const out = (oldTv({ target }).transformIndexHtml as unknown as { handler: (html: string) => { html: string; tags: { children: string; injectTo: string }[] } }).handler(html);
    expect(out.tags).toEqual([{ tag: "script", children: OLD_TV_POLYFILLS, injectTo: "head-prepend" }]);
    expect(out.html.includes('type="module"')).toBe(target === "chrome69");
  }
});
