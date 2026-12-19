// Checks in headless Chrome that a build lowered by `oldTv()` (@tv-ui/app/old-tv) still decodes its
// pictures in @js-stack/renderer's image worker. The worker runs the text of functions of the script
// (`"(" + main + ")(...)"`): lowered with Babel's helpers, which only the script has, it fails on every
// picture. The page is bundled and minified as an app's build is, lowered by the plugin, and draws one
// picture. Run `pnpm build` first (CHROME_PATH if Chrome is not in a usual place).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { rolldown } from "rolldown";
import { oldTv } from "../packages/app/dist/old-tv.js";

const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("No Chrome found: set CHROME_PATH.");

/** A PNG of `w` x `h` pixels, all of one color. */
function png(w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, "ascii");
    data.copy(out, 8);
    out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.alloc(h * (1 + 3 * w));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows.set([200, 120, 40], y * (1 + 3 * w) + 1 + 3 * x);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

const b = await rolldown({
  input: fileURLToPath(new URL("./old-tv/page.ts", import.meta.url)),
  resolve: { alias: { "@js-stack/renderer": fileURLToPath(new URL("../vendor/stack/packages/renderer/dist/index.js", import.meta.url)) } },
  platform: "browser",
  logLevel: "silent",
});
const { output } = await b.generate({ format: "esm", codeSplitting: false, minify: true });
await b.close();
const bundle = { "page.js": { type: "chunk", code: output[0].code } };
await oldTv().generateBundle({}, bundle);
const code = bundle["page.js"].code;

let done;
const result = new Promise((resolve, reject) => {
  done = resolve;
  setTimeout(() => reject(new Error("The page did not answer in 60 s.")), 60_000).unref();
});
const picture = png(256, 144);
const server = createServer((req, res) => {
  if (req.method === "POST") {
    let body = "";
    req.on("data", (d) => (body += d)).on("end", () => (res.end(), done(JSON.parse(body))));
    return;
  }
  if (req.url === "/picture.png") return void res.writeHead(200, { "content-type": "image/png" }).end(picture);
  if (req.url === "/page.js") return void res.writeHead(200, { "content-type": "text/javascript" }).end(code);
  res.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><body style="margin:0"><script>addEventListener("error",(e)=>fetch("/",{method:"POST",body:JSON.stringify({error:String(e.message)})}))</script><script type="module" src="/page.js"></script>`);
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const profile = mkdtempSync(join(tmpdir(), "old-tv-check-"));
const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--no-first-run", `--user-data-dir=${profile}`, "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
const closed = new Promise((r) => chrome.once("close", r));
let out;
try {
  out = await result;
} finally {
  chrome.kill();
  await closed;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  server.close();
}
if (out.error || !out.worker || out.loaded?.width !== 256) {
  console.error(`A build lowered by oldTv() lost its pictures: ${JSON.stringify(out)}`);
  process.exit(1);
}
console.log(`ok   a build lowered by oldTv() decodes its picture in the image worker (${out.loaded.width}x${out.loaded.height}).`);
