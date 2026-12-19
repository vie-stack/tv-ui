// The page of `pnpm old-tv`: the renderer draws one picture, decoded in its image worker.
import { createRenderer } from "@js-stack/renderer";

const post = (body: unknown) => void fetch("/", { method: "POST", body: JSON.stringify(body) });
const renderer = createRenderer({ target: document.body, width: 320, height: 180 });
const node = renderer.createNode({
  x: 20,
  y: 20,
  w: 128,
  h: 72,
  src: "/picture.png",
  onLoad: (_node, size) => post({ loaded: size, worker: renderer.stats.imageWorker }),
  onError: (_node, error) => post({ error: String(error) }),
});
renderer.root.insert(node);
setTimeout(() => post({ error: "no picture in 20 s" }), 20_000);
