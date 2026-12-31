// The build of a tv-ui app for TVs with an old browser (Chrome 53, a 2018 TV): a Vite plugin beside
// the preset, `plugins: [tvApp(), oldTv()]`. Opt-in, its own module: no other build loads Babel.
//
// That browser runs `let` and `const`, destructuring, `for...of`, default parameters and spread, but
// its engine (V8 5.3) cannot give a function that uses them to its usual optimizing compiler. It hands them to
// a young one whose code it throws away at the next value of another shape, and starts over: in one
// held arrow the renderer's `writeNode` was compiled 8 times, each in the way of the keys. Written as
// `var`s and plain loops the same code is compiled once and kept.
//
// A function whose source becomes a string (`"(" + main + ")()"` for a worker, `String(f)`, `f.toString()`,
// a template) runs where nothing of the script is: Babel's helpers (`_slicedToArray`...) would be missing
// there, and every image of @js-stack/renderer is decoded in such a worker. Those functions keep their own
// text, untouched: that browser runs it, only without the speed-up.
//
// It also gives the page what that browser misses, so an app's TV package is its build alone:
// - the built-ins the bundle's libraries call (`OLD_TV_BUILT_INS`: `globalThis`, `queueMicrotask`,
//   `AbortController`...), each defined only where missing, by a classic script first in the page's
//   `<head>` (`OLD_TV_POLYFILLS`, plain ES5: it is not lowered);
// - below Chrome 61, which has no module scripts (and a packaged TV app, opened from file: URLs, could
//   not load them anyway), one classic script: the bundle is one IIFE with no chunks (a dynamic import is
//   in it), loaded with `<script defer>`; an entry's top-level await (an IIFE has none) runs in an async
//   function after its imports. An `import()` of an address known only when it runs (a library's, for a
//   platform the TV is not) cannot be inlined, and that browser refuses the whole script for the word
//   alone: it becomes a rejected promise;
// - the app's CSS as that browser reads it (`build.cssTarget`): the minifier would write `rgba(0, 0, 0, .5)`
//   as `#00000080` and four zero sides as `inset: 0`, which it drops.
// The kit's own code needs none of these (`pnpm legacy`): they are for the app's libraries.
import { transformAsync, type template as Template, type NodePath, type PluginObject, type types as t } from "@babel/core";
import presetEnv from "@babel/preset-env";
import type { Plugin } from "vite";

export interface OldTvOptions {
  /** The browser built for: Vite's `build.target`, its `build.cssTarget` unless the app sets one, and Babel's. Default `"chrome53"`. */
  target?: `chrome${number}`;
  /** One classic script instead of modules (see above). Default: for a target below Chrome 61. */
  classic?: boolean;
}

/** The built-ins `OLD_TV_POLYFILLS` defines where missing (Chrome 53 has none of them). */
export const OLD_TV_BUILT_INS = [
  "globalThis",
  "queueMicrotask",
  "AbortController",
  "AbortSignal",
  "Array.prototype.at",
  "Array.prototype.flat",
  "Array.prototype.flatMap",
  "Object.fromEntries",
  "Object.values",
  "Object.entries",
  "Promise.prototype.finally",
  "String.prototype.padStart",
  "String.prototype.padEnd",
  "String.prototype.matchAll",
];

/**
 * A classic script (ES5, run before the bundle) that defines each of `OLD_TV_BUILT_INS` where missing.
 * Its `AbortController` flags the signal and calls its listeners and `onabort`; that browser's `fetch`
 * knows no signal, so `fetch` given one that aborts rejects with its reason (an `AbortError`), and the
 * request itself runs to its end unseen.
 */
export const OLD_TV_POLYFILLS = `(function (g) {
  if (typeof globalThis === "undefined") g.globalThis = g;
  function def(o, k, v) { if (!o[k]) Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); }
  def(g, "queueMicrotask", function (cb) { Promise.resolve().then(cb).catch(function (e) { setTimeout(function () { throw e; }); }); });
  function flat(a, d) { return a.reduce(function (r, x) { return r.concat(Array.isArray(x) && d > 0 ? flat(x, d - 1) : [x]); }, []); }
  def(Array.prototype, "flat", function (d) { return flat(this, d === undefined ? 1 : Number(d)); });
  def(Array.prototype, "flatMap", function (f, t) { return flat(this.map(f, t), 1); });
  def(Array.prototype, "at", function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; });
  def(Object, "fromEntries", function (it) { var o = {}; Array.from(it, function (e) { o[e[0]] = e[1]; }); return o; });
  def(Object, "values", function (o) { return Object.keys(o).map(function (k) { return o[k]; }); });
  def(Object, "entries", function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); });
  def(Promise.prototype, "finally", function (f) {
    return this.then(function (v) { return Promise.resolve(f()).then(function () { return v; }); }, function (e) { return Promise.resolve(f()).then(function () { throw e; }); });
  });
  function pad(s, n, f, end) {
    s = String(s); f = f === undefined ? " " : String(f); n = n >> 0;
    if (s.length >= n || !f) return s;
    var p = ""; while (p.length < n - s.length) p += f;
    p = p.slice(0, n - s.length);
    return end ? s + p : p + s;
  }
  def(String.prototype, "padStart", function (n, f) { return pad(this, n, f, false); });
  def(String.prototype, "padEnd", function (n, f) { return pad(this, n, f, true); });
  def(String.prototype, "matchAll", function (re) {
    var r = new RegExp(re, re.flags === undefined ? "g" : re.flags.indexOf("g") < 0 ? re.flags + "g" : re.flags), s = String(this), all = [], m;
    while ((m = r.exec(s))) { all.push(m); if (!m[0]) r.lastIndex++; }
    return all[Symbol.iterator]();
  });
  if (typeof g.AbortController !== "function") {
    var Signal = function AbortSignal() { this.aborted = false; this.reason = undefined; this.onabort = null; this._on = []; };
    Signal.prototype.addEventListener = function (t, f) { if (t === "abort" && f && this._on.indexOf(f) < 0) this._on.push(f); };
    Signal.prototype.removeEventListener = function (t, f) { var i = this._on.indexOf(f); if (t === "abort" && i >= 0) this._on.splice(i, 1); };
    Signal.prototype.throwIfAborted = function () { if (this.aborted) throw this.reason; };
    var Controller = function AbortController() { this.signal = new Signal(); };
    Controller.prototype.abort = function (reason) {
      var s = this.signal;
      if (s.aborted) return;
      if (reason === undefined) {
        try { reason = new DOMException("signal is aborted without reason", "AbortError"); }
        catch (e) { reason = new Error("signal is aborted without reason"); reason.name = "AbortError"; }
      }
      s.aborted = true; s.reason = reason;
      var e = { type: "abort", target: s };
      if (typeof s.onabort === "function") s.onabort(e);
      s._on.slice().forEach(function (f) { f.call(s, e); });
    };
    g.AbortSignal = Signal; g.AbortController = Controller;
    var fetch = g.fetch;
    if (typeof fetch === "function")
      g.fetch = function (input, init) {
        var s = init && init.signal, p;
        if (!(s instanceof Signal)) return fetch.apply(this, arguments);
        if (s.aborted) return Promise.reject(s.reason);
        p = fetch.apply(this, arguments);
        return new Promise(function (resolve, reject) { s.addEventListener("abort", function () { reject(s.reason); }); p.then(resolve, reject); });
      };
  }
})(typeof self !== "undefined" ? self : window);`;

/** What the browser runs, but not fast. */
const SLOW = ["block-scoping", "destructuring", "for-of", "parameters", "spread"].map((name) => `transform-${name}`);

type Fn = t.Function;
/** Whether `node` gives a string: a string, a template, or `+` with one in it. */
const stringy = (node: t.Node): boolean => node.type === "StringLiteral" || node.type === "TemplateLiteral" || (node.type === "BinaryExpression" && node.operator === "+" && (stringy(node.left) || stringy(node.right)));
/** The function `path` is, or the one the name it is refers to. */
function functionAt(path: NodePath): Fn | undefined {
  if (path.isFunction()) return path.node;
  if (!path.isIdentifier()) return undefined;
  const binding = path.scope.getBinding(path.node.name);
  if (binding?.path.isFunctionDeclaration()) return binding.path.node;
  const init = binding?.path.isVariableDeclarator() ? binding.path.get("init") : undefined;
  return init && !Array.isArray(init) && init.isFunction() ? init.node : undefined;
}
const isName = (node: t.Node, name: string) => node.type === "Identifier" && node.name === name;
/** Finds the functions whose source is made a string. */
function serialized(found: Set<Fn>): PluginObject {
  const add = (path: NodePath | NodePath[] | null | undefined) => {
    const fn = path && !Array.isArray(path) ? functionAt(path) : undefined;
    if (fn) found.add(fn);
  };
  return {
    visitor: {
      BinaryExpression(path: NodePath<t.BinaryExpression>) {
        if (path.node.operator !== "+") return;
        if (stringy(path.node.right)) add(path.get("left"));
        if (stringy(path.node.left)) add(path.get("right"));
      },
      TemplateLiteral(path: NodePath<t.TemplateLiteral>) {
        for (const e of path.get("expressions")) add(e);
      },
      CallExpression(path: NodePath<t.CallExpression>) {
        const callee = path.get("callee");
        if (callee.isIdentifier({ name: "String" })) add(path.get("arguments")[0]);
        if (callee.isMemberExpression() && !path.node.arguments.length && isName(callee.node.property, "toString")) add(callee.get("object"));
      },
    },
  };
}

/** An `import()` left in a classic script becomes a rejected promise: its browser cannot even read the word. */
const noImport = ({ template }: { template: typeof Template }): PluginObject => {
  const refused = (path: NodePath) => path.replaceWith(template.expression.ast`Promise.reject(new Error("This browser has no import()"))`);
  return {
    visitor: {
      ImportExpression: refused,
      CallExpression(path: NodePath<t.CallExpression>) {
        if (path.node.callee.type === "Import") refused(path);
      },
    },
  };
};

const KEEP = "__oldTvKeep";
/** Lowers `code`; the functions whose source is made a string keep their text. `classic`: it runs as a classic script. */
async function lower(code: string, target: string, classic: boolean): Promise<string> {
  const found = new Set<Fn>();
  await transformAsync(code, { configFile: false, babelrc: false, code: false, sourceType: "unambiguous", plugins: [() => serialized(found)] });
  // The outermost of them, in order: each is put aside, a stand-in left in its place.
  const kept: { prefix: string; name: string; tail: string; start: number; end: number }[] = [];
  for (const fn of [...found].sort((a, b) => a.start! - b.start!)) {
    if (kept.length && fn.start! < kept[kept.length - 1]!.end) continue;
    const named = "id" in fn && fn.id ? fn.id : undefined;
    const paren = named ? named.end! : code.indexOf("(", fn.start!);
    const arrow = fn.type === "ArrowFunctionExpression";
    // The keyword and what comes before the name (`async function* `), and the rest after the name.
    const prefix = arrow ? "" : code.slice(fn.start!, named ? named.start! : paren);
    kept.push({ prefix, name: named?.name ?? "", tail: code.slice(arrow ? fn.start! : paren, fn.end!), start: fn.start!, end: fn.end! });
  }
  let marked = "";
  let at = 0;
  kept.forEach((k, i) => {
    const stand = k.prefix ? `${k.prefix}${k.name}(){${KEEP}${i}()}` : `function(){${KEEP}${i}()}`;
    marked += code.slice(at, k.start) + stand;
    at = k.end;
  });
  marked += code.slice(at);
  const out = await transformAsync(marked, {
    configFile: false,
    babelrc: false,
    compact: true,
    comments: false,
    sourceType: "unambiguous",
    // A loop left early does not close its iterator (the kit's never need it): no `try` around each.
    assumptions: { skipForOfIteratorClosing: true, ignoreFunctionLength: true },
    plugins: classic ? [noImport] : [],
    presets: [[presetEnv, { targets: { chrome: target.slice("chrome".length) }, include: SLOW, modules: false }]],
  });
  let left = kept.length;
  const back = out!.code!.replace(new RegExp(`(async\\s*)?function\\s*(\\*\\s*)?([\\w$]*)\\s*\\(\\s*\\)\\s*\\{\\s*${KEEP}(\\d+)\\(\\)\\s*;?\\s*\\}`, "g"), (_all, _a, _g, name: string, i: string) => {
    left--;
    const k = kept[+i]!;
    return k.prefix ? `${k.prefix}${name}${k.tail}` : k.tail;
  });
  if (left) throw new Error(`oldTv: ${left} function(s) made a string could not be put back`);
  return back;
}

/**
 * An entry's top-level await (a page's script, `main.tsx`) run in an async function after its imports:
 * an IIFE has none. A module that also exports cannot be made so, and fails the build.
 */
export async function wrapTopLevelAwait(code: string, id = "a module"): Promise<string | null> {
  if (!/\bawait\b/.test(code)) return null;
  let found = false;
  let exported = false;
  const imports: string[] = [];
  const body: string[] = [];
  await transformAsync(code, {
    configFile: false,
    babelrc: false,
    code: false,
    sourceType: "module",
    plugins: [
      () => ({
        visitor: {
          Program(path: NodePath<t.Program>) {
            for (const node of path.node.body) {
              const text = code.slice(node.start!, node.end!);
              if (node.type === "ImportDeclaration") imports.push(text);
              else body.push(text);
              if (node.type.startsWith("Export")) exported = true;
            }
          },
          AwaitExpression(path: NodePath<t.AwaitExpression>) {
            if (!path.getFunctionParent()) found = true;
          },
          ForOfStatement(path: NodePath<t.ForOfStatement>) {
            if (path.node.await && !path.getFunctionParent()) found = true;
          },
        },
      }),
    ],
  });
  if (!found) return null;
  if (exported) throw new Error(`oldTv: ${id} exports and has a top-level await, which a classic script cannot run`);
  // An error thrown there is reported as any other uncaught one.
  return `${imports.join("\n")}\n(async () => {\n${body.join("\n")}\n})().catch((e) => setTimeout(() => { throw e; }));\n`;
}

/** The page's module scripts made one classic script, and its module preloads left out. */
export function classicPage(html: string): string {
  return html.replace(/<script\b([^>]*?)\stype=["']module["']([^>]*)>/g, (_all, before: string, after: string) => {
    const attrs = (before + after).replace(/\s(crossorigin|async)(=["'][^"']*["'])?(?=\s|$)/g, "");
    return /\ssrc=/.test(attrs) ? `<script defer${attrs}>` : `<script${attrs}>`;
  }).replace(/\s*<link rel=["']modulepreload["'][^>]*>/g, "");
}

/** Lowers the built scripts for an old TV's browser: see the module's comment. */
export function oldTv(options: OldTvOptions = {}): Plugin {
  const target = options.target ?? "chrome53";
  const classic = options.classic ?? Number(target.slice("chrome".length)) < 61;
  let ownCssTarget = false;
  return {
    name: "tv-ui:old-tv",
    apply: "build",
    enforce: "post",
    config(config) {
      ownCssTarget = config.build?.cssTarget != null;
      // One script, no chunks to load as modules.
      return classic ? { build: { modulePreload: false, rolldownOptions: { output: { format: "iife", codeSplitting: false } } } } : undefined;
    },
    // After the preset's own target, which Vite has given to an unset `cssTarget` by now.
    configResolved(config) {
      const build = config.build as { target: unknown; cssTarget: unknown };
      build.target = target;
      if (!ownCssTarget) build.cssTarget = target;
    },
    // Compiled to JavaScript by now (a post plugin): the page's inline scripts too.
    async transform(code, id) {
      const file = id.split("?")[0]!;
      const script = /\.[cm]?[jt]sx?$/.test(file) || (id.includes("html-proxy") && id.endsWith(".js"));
      if (!classic || !script || id.startsWith("\0") || file.includes("/node_modules/")) return null;
      const out = await wrapTopLevelAwait(code, id);
      return out === null ? null : { code: out, map: null };
    },
    transformIndexHtml: {
      order: "post",
      handler: (html) => ({
        html: classic ? classicPage(html) : html,
        tags: [{ tag: "script", children: OLD_TV_POLYFILLS, injectTo: "head-prepend" }],
      }),
    },
    // Once the chunks are whole and minified: the minifier would write the short forms back.
    async generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        chunk.code = await lower(chunk.code, target, classic);
      }
    },
  };
}
