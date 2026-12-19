// Checks in headless Chrome that a picture's focus ring touches the picture: a white picture with a white
// ring over a dark page must show no darker line between them, on both renderers, whether the Card or a
// FocusMask draws the ring, at the card sizes apps use, at rest, at fractions of a pixel and in every
// frame of a glide. It also checks what the ring hides of a picture. Run `pnpm build` first (CHROME_PATH
// if Chrome is not in a usual place). `--zoom <folder>` also saves each scene's top left corner, 16 times
// as large, at rest and where it is worst.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";
import { solidJsx } from "../rolldown.shared.js";

const CHROME = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
if (!CHROME) throw new Error("No Chrome found: set CHROME_PATH.");
const zoom = process.argv.includes("--zoom") ? process.argv[process.argv.indexOf("--zoom") + 1] : undefined;

/**
 * The canvas pixels per stage pixel (a 1080p screen, and a 720p one, where the ring lies over less than a
 * whole pixel of the picture), and the most a pixel between the ring and the picture may be darker than
 * both there, of 255: at rest, and between pixels or in a glide.
 */
const RATIOS = [
  { ratio: 1, rest: 4, moving: 8 },
  { ratio: 2 / 3, rest: 12, moving: 32 },
];
/** The theme's ring, in stage pixels, and how far off the one drawn may be. */
const RING = 4;
const RING_OFF = 0.4;
/** The cards: variant and width, as LinkFim's rails and grids draw them. */
const CARDS = [
  ["poster", 240],
  ["poster", 360],
  ["landscape", 240],
  ["landscape", 280],
  ["landscape", 400],
  ["landscape", 720],
];
const AT = [0, 0.25, 0.5, 0.75];

// The solidtv renderer takes numeric colors: "#rrggbbaa" becomes 0xrrggbbaa, as @tv-ui/app's preset does.
const hexColors = { name: "hex-colors", transform: (code, id) => (/\.(jsx?|tsx?)$/.test(id) ? { code: code.replace(/"#([0-9a-fA-F]{8})"/g, "0x$1") } : undefined) };

async function bundle(name) {
  const b = await rolldown({ input: fileURLToPath(new URL(`./ring/${name}.tsx`, import.meta.url)), plugins: [solidJsx(), ...(name === "solidtv" ? [hexColors] : [])], resolve: { alias: { "@js-stack/renderer": fileURLToPath(new URL("../vendor/stack/packages/renderer/dist/index.js", import.meta.url)) } }, platform: "browser", logLevel: "silent", transform: { define: { "process.env.NODE_ENV": '"production"' } } });
  const { output } = await b.generate({ format: "iife", codeSplitting: false });
  await b.close();
  return output[0].code;
}

// In the page: shows each scene, waits until it stands still, and measures it.
const RUN = `
// The canvas keeps its pixels after a frame, so they can be read.
const getContext = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (type, o) {
  return getContext.call(this, type, /webgl/.test(type) ? Object.assign({}, o, { preserveDrawingBuffer: true }) : o);
};
const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
const picture = (color) => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = color;
  x.fillRect(0, 0, 64, 64);
  return c.toDataURL();
};
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const still = async () => {
  for (let last = pixels().px, n = 0, i = 0; n < 12 && i < 300; i++) {
    await frame();
    const now = pixels().px;
    n = same(last, now) ? n + 1 : 0;
    last = now;
  }
  return pixels();
};
// The darkest line: how much darker a pixel is than brighter ones within 3 pixels on both sides of it.
const gap = ({ width: w, height: h, px }) => {
  let worst = 0, at = [0, 0];
  const g = (x, y) => px[((h - 1 - y) * w + x) * 4 + 1];
  for (let y = 3; y < h - 3; y++)
    for (let x = 3; x < w - 3; x++) {
      const v = g(x, y);
      if (v === 255) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        let a = 0, b = 0;
        for (let k = 1; k < 4; k++) {
          a = Math.max(a, g(x + k * dx, y + k * dy));
          b = Math.max(b, g(x - k * dx, y - k * dy));
        }
        const d = Math.min(a, b) - v;
        if (d > worst) (worst = d), (at = [x, y]);
      }
    }
  return { gap: worst, at };
};
// The ring's width in canvas pixels on the left edge, halfway down a black picture.
const thickness = ({ width: w, height: h, px }, y) => {
  let sum = 0;
  const page = px[((h - 1 - y) * w + 1) * 4 + 1];
  for (let x = 0; x < w / 4; x++) sum += Math.max(0, px[((h - 1 - y) * w + x) * 4 + 1] - page) / (255 - page);
  return sum;
};
const corner = ({ width: w, height: h, px }, [cx, cy]) => {
  const n = 24, k = 16, c = document.createElement("canvas");
  c.width = c.height = n * k;
  const x = c.getContext("2d");
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = ((h - 1 - (cy + j)) * w + cx + i) * 4;
      x.fillStyle = "rgb(" + px[o] + "," + px[o + 1] + "," + px[o + 2] + ")";
      x.fillRect(i * k, j * k, k, k);
    }
  return c.toDataURL();
};
window.run = async (scenes, zoom) => {
  const out = [];
  const white = picture("#ffffff"), black = picture("#000000");
  for (const s of scenes) {
    show({ ...s, image: white });
    await frame();
    const shot = await still();
    const r = { ...gap(shot), ...s };
    const tl = Math.floor((24 + s.at - 6) * RATIO);
    if (zoom) r.zoom = corner(shot, [tl, tl]);
    if (s.at === 0) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", code: "ArrowDown", keyCode: 40, bubbles: true }));
      r.glide = 0;
      r.frames = 0;
      let last = shot.px;
      for (let i = 0; i < 45; i++) {
        await frame();
        const p = pixels();
        if (same(last, p.px)) continue;
        last = p.px;
        r.frames++;
        const g = gap(p);
        if (g.gap > r.glide) {
          r.glide = g.gap;
          if (zoom) r.worst = corner(p, [Math.max(0, g.at[0] - 12), Math.max(0, Math.min(p.height - 24, g.at[1] - 12))]);
        }
      }
    }
    show(null);
    await frame();
    if (s.at === 0) {
      show({ ...s, image: black });
      await frame();
      r.thick = thickness(await still(), Math.round(100 * RATIO)) / RATIO;
      show(null);
      await frame();
    }
    out.push(r);
  }
  return out;
};`;

const pages = new Map();
let done;
const server = createServer((req, res) => {
  const path = req.url.slice(1);
  if (req.method === "POST") {
    let body = "";
    req.on("data", (d) => (body += d)).on("end", () => (res.end(), done(JSON.parse(body))));
    return;
  }
  const page = pages.get(path);
  if (page === undefined) return void res.writeHead(404).end();
  res.writeHead(200, { "content-type": "text/html" }).end(page);
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));

/** Opens `page` in headless Chrome and gives back what it posts. */
async function open(page) {
  pages.set("page", page);
  const profile = mkdtempSync(join(tmpdir(), "ring-check-"));
  const args = ["--headless=new", "--no-sandbox", "--no-first-run", "--window-size=1000,800", `--user-data-dir=${profile}`, "--use-angle=swiftshader", "--enable-unsafe-swiftshader", `http://127.0.0.1:${server.address().port}/page`];
  const result = new Promise((resolve, reject) => {
    done = resolve;
    setTimeout(() => reject(new Error("The page did not answer in 5 minutes.")), 300_000).unref();
  });
  const chrome = spawn(CHROME, args, { stdio: "ignore" });
  const closed = new Promise((r) => chrome.once("close", r));
  try {
    return await result;
  } finally {
    chrome.kill();
    await closed;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

const errors = [];
if (zoom) mkdirSync(zoom, { recursive: true });
for (const adapter of ["viestack", "solidtv"]) {
  const code = (await bundle(adapter)).replaceAll("</script", "<\\/script");
  for (const { ratio, rest: atRest, moving } of RATIOS) {
    const scenes = ["card", "mask"].flatMap((ring) => CARDS.flatMap(([variant, width]) => AT.map((at) => ({ ring, variant, width, at }))));
    const out = await open(
      `<!doctype html><body style="margin:0"><script>window.RATIO=${ratio};const fail=(e)=>fetch("/",{method:"POST",body:JSON.stringify({error:String(e&&e.stack||e)})});addEventListener("error",(e)=>fail(e.error||e.message));addEventListener("unhandledrejection",(e)=>fail(e.reason));${RUN}</script><script>${code}</script><script>run(${JSON.stringify(scenes)},${!!zoom}).then((r)=>fetch("/",{method:"POST",body:JSON.stringify(r)}),fail)</script>`,
    );
    if (out.error) throw new Error(`${adapter}: ${out.error}`);
    for (const ring of ["card", "mask"])
      for (const [variant, width] of CARDS) {
        const of = out.filter((r) => r.ring === ring && r.variant === variant && r.width === width);
        const rest = of[0];
        const between = Math.max(...of.slice(1).map((r) => r.gap));
        const name = `${adapter} ${ring} ${variant} ${width} at ${ratio.toFixed(2)}`;
        const ok = rest.gap <= atRest && between <= moving && rest.glide <= moving && rest.frames > 3 && Math.abs(rest.thick - RING) <= RING_OFF;
        console.log(`${ok ? "ok  " : "FAIL"} ${name}: darker by ${rest.gap} at rest, ${between} between pixels, ${rest.glide} in ${rest.frames} frames of a glide; ring ${rest.thick.toFixed(2)}`);
        if (!ok) errors.push(name);
        if (zoom)
          for (const r of of)
            for (const key of ["zoom", "worst"])
              if (r[key]) writeFileSync(join(zoom, `${adapter}-${ring}-${variant}-${width}-${ratio.toFixed(2)}-${key === "worst" ? "glide" : r.at}.png`), Buffer.from(r[key].split(",")[1], "base64"));
      }
  }
}
server.close();
if (errors.length) {
  console.error(`\nA line of the page shows between the ring and the picture, or the ring is not ${RING} wide:\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
console.log("\nEvery ring touches its picture.");
