// Old-TV check: the kit's shipped code must run on the browser of `oldTv()`'s target, Chromium 53 (LG
// webOS 4.5; Samsung Tizen 5.5 has 69). `oldTv()` lowers syntax only, and no app should pay for a
// polyfill, so the kit calls none of the built-ins that browser lacks: core's `compat` module gives the
// few it needs (`microtask`, `globalScope`, `padStart`, `matchAll`), written with what every engine has.
//
// - APIs: every .js file of the packages' dist a browser gets (not the Node-only Vite preset and
//   `oldTv()` itself), comments left out, must call no built-in newer than Chromium 53. A text scan:
//   it may miss a use, and a method of the same name on another object fails it too (rename it, or
//   add its file and pattern to ALLOWED with the reason).
// - CSS: the page CSS the Vite preset writes (and any CSS text in shipped code) must not use `inset`
//   (Chromium 87), and a `dvh`, `svh` or `lvh` length (Chromium 108) needs a `vh` one for the same
//   property before it in the same rule, which an old browser keeps.
// - Polyfills: the built-ins an app's libraries call are `oldTv()`'s (OLD_TV_BUILT_INS), which the kit's
//   code may still not call (`AbortController` among the APIS below). Its script (OLD_TV_POLYFILLS,
//   from app/dist/old-tv.js) runs here in a context without them and must define each, and that list
//   must name every one of POLYFILLED: an app's check may count on those because they are in its build.
//
// Run `pnpm build` first.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const packages = join(root, "packages");
// Modules that run in Node only; their CSS text still ships, so the CSS check reads them.
const NODE_ONLY = /^app\/dist\/(vite|old-tv)\.js$/;
// Never shipped: the test adapter.
const SKIP = /^adapter-test\//;
// Built-ins newer than Chromium 53, with the version that added them.
const APIS = [
  [/\bqueueMicrotask\b/, "queueMicrotask (Chromium 71): use microtask from @tv-ui/core"],
  [/\bAbortController\b|\bAbortSignal\b/, "AbortController (Chromium 66): oldTv() polyfills it for an app's libraries, the kit uses none"],
  [/\bglobalThis\b/, "globalThis (Chromium 71): use globalScope from @tv-ui/core"],
  [/\.at\(/, "Array.prototype.at (Chromium 92): index from the length"],
  [/\.flat\(|\.flatMap\(/, "Array.prototype.flat/flatMap (Chromium 69): concat"],
  [/\.matchAll\(/, "String.prototype.matchAll (Chromium 73): use matchAll from @tv-ui/core"],
  [/\bObject\.fromEntries\b/, "Object.fromEntries (Chromium 73)"],
  [/\bObject\.(entries|values|getOwnPropertyDescriptors)\b/, "Object.entries/values (Chromium 54): Object.keys"],
  [/\.padStart\(|\.padEnd\(/, "String.prototype.padStart/padEnd (Chromium 57): use padStart from @tv-ui/core"],
  [/\.trimStart\(|\.trimEnd\(|\.trimLeft\(|\.trimRight\(/, "String.prototype.trimStart/trimEnd (Chromium 66): replace with a regex"],
  [/\.replaceAll\(/, "String.prototype.replaceAll (Chromium 85)"],
  [/\.finally\(/, "Promise.prototype.finally (Chromium 63)"],
  [/\bPromise\.(allSettled|any)\b/, "Promise.allSettled/any (Chromium 76, 85)"],
  [/\bstructuredClone\b/, "structuredClone (Chromium 98)"],
  [/\bObject\.hasOwn\b/, "Object.hasOwn (Chromium 93)"],
  [/\bWeakRef\b|\bFinalizationRegistry\b/, "WeakRef (Chromium 84)"],
  [/\.findLast(Index)?\(/, "Array.prototype.findLast (Chromium 97)"],
  [/\.toSorted\(|\.toReversed\(|\.toSpliced\(|\.with\(/, "the copying array methods (Chromium 110)"],
  [/\bString\.prototype\.at\b|\bIntl\.Segmenter\b/, "Intl.Segmenter (Chromium 87)"],
];
// Uses that are guarded or not the built-in: the file, and the start of the API's name above.
const ALLOWED = [
  // The one fallback: globalThis where the engine has it, else self.
  [/^core\/dist\/compat\.js$/, "globalThis"],
  // The drag's inertia path: its own `at(t)`, not Array.prototype.at.
  [/drag-scroll\.js$/, "Array.prototype.at"],
  // The Picture Viewer's glide of a zoomed picture: the same inertia's `at(t)`.
  [/picture-viewer\/PictureViewer\.js$/, "Array.prototype.at"],
];
// CSS text: a string holding a rule (`selector { ... }`).
const CSS_TEXT = /(["'`])([^"'`]*\{[^"'`]*\}[^"'`]*)\1/g;
const CSS_INSET = /(^|[{;\s])inset\s*:/;
const CSS_NEW_VH = /([a-z-]+)\s*:\s*[^;{}]*?\d(dvh|svh|lvh)\b/g;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === "node_modules") continue;
    if (statSync(path).isDirectory()) yield* files(path);
    else if (name.endsWith(".js")) yield path;
  }
}

/** The code without its comments, line by line (a rough cut: a `//` inside a string ends it there). */
function code(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1"));
}

const failures = [];
let count = 0;
for (const pkg of readdirSync(packages)) {
  const dist = join(packages, pkg, "dist");
  try {
    statSync(dist);
  } catch {
    continue;
  }
  for (const file of files(dist)) {
    const rel = relative(packages, file);
    if (SKIP.test(rel)) continue;
    count++;
    const text = readFileSync(file, "utf8");
    const lines = code(text);
    lines.forEach((line, i) => {
      const at = `packages/${rel}:${i + 1}`;
      for (const [, , css] of line.matchAll(CSS_TEXT)) {
        if (CSS_INSET.test(css)) failures.push(`${at}: CSS inset (Chromium 87): write top, right, bottom and left`);
        for (const m of css.matchAll(CSS_NEW_VH)) {
          const before = css.slice(0, m.index);
          const rule = before.slice(before.lastIndexOf("{") + 1);
          if (!new RegExp(`(^|[;\\s])${m[1]}\\s*:\\s*[^;]*\\d(\\.\\d+)?vh\\b`).test(rule))
            failures.push(`${at}: ${m[1]} in ${m[2]} (Chromium 108) with no vh fallback before it`);
        }
      }
      if (NODE_ONLY.test(rel)) return;
      for (const [re, name] of APIS) {
        if (!re.test(line)) continue;
        if (ALLOWED.some(([file, api]) => file.test(rel) && name.startsWith(api))) continue;
        failures.push(`${at}: ${name}`);
      }
    });
  }
}

// What an app built with oldTv() may count on (each in OLD_TV_BUILT_INS), and that the script defines.
const POLYFILLED = ["globalThis", "queueMicrotask", "AbortController", "Array.prototype.at", "Array.prototype.flat", "Object.fromEntries", "Object.values", "Promise.prototype.finally", "String.prototype.padStart", "String.prototype.matchAll"];
const { OLD_TV_BUILT_INS, OLD_TV_POLYFILLS } = await import(join(packages, "app/dist/old-tv.js"));
for (const name of POLYFILLED) if (!OLD_TV_BUILT_INS.includes(name)) failures.push(`oldTv(): OLD_TV_BUILT_INS does not name ${name}`);
const old = createContext({});
runInContext("var self = this; delete this.globalThis;", old);
for (const name of OLD_TV_BUILT_INS) runInContext(`delete ${name.includes(".") ? name : "self." + name}`, old);
runInContext(OLD_TV_POLYFILLS, old);
for (const name of OLD_TV_BUILT_INS)
  if (runInContext(`typeof ${name}`, old) === "undefined") failures.push(`oldTv(): OLD_TV_POLYFILLS does not define ${name}`);

if (!count) throw new Error("No built package found: run pnpm build first.");
if (failures.length) {
  console.error(`Old-TV check failed: ${failures.length} use(s) above Chromium 53 in shipped code.`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`Old-TV check passed: ${count} shipped files call no built-in, and write no CSS, above Chromium 53.`);
