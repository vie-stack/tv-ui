// `#live`: the page's own pixels in boxes of the kit, with `LiveTexture`: a canvas drawn every frame
// (one source in three boxes, one GPU texture), a bitmap and a video. Mount and Unmount check
// that the textures are freed (the renderer's `stats.textureBytes`). The stage follows the window
// with no reload (`createViewport`).
import { For, Show, createSignal, onCleanup } from "solid-js";
import { createViewport } from "@tv-ui/app/viewport";
import { Box, Button, List, LiveTexture, Text, createLiveSource, useTheme, useViewport, type LiveTextureSource } from "@tv-ui/component";

/** A test picture that moves: `t` seconds in, with its corners marked so a crop shows. */
export function paint(g: CanvasRenderingContext2D, t: number) {
  const { width: w, height: h } = g.canvas;
  g.fillStyle = "#1e3a8a";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#f59e0b";
  for (const [x, y] of [[0, 0], [w - 60, 0], [0, h - 60], [w - 60, h - 60]]) g.fillRect(x, y, 60, 60);
  g.fillStyle = "#22c55e";
  g.beginPath();
  g.arc(w / 2 + Math.cos(t * 2) * w * 0.3, h / 2, h * 0.15, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#fff";
  g.font = `${h * 0.15}px sans-serif`;
  g.fillText(t.toFixed(1), w * 0.42, h * 0.3);
}

const makeCanvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

export function Live() {
  const theme = useTheme();
  createViewport();
  const viewport = useViewport();
  const [on, setOn] = createSignal(true);
  const canvas = makeCanvas(640, 360);
  const g = canvas.getContext("2d")!;
  const preview = createLiveSource(canvas);
  let frame = 0;
  const draw = (now: number) => {
    paint(g, now / 1000);
    preview.update();
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  onCleanup(() => cancelAnimationFrame(frame));

  const [bitmap, setBitmap] = createSignal<LiveTextureSource>();
  const still = makeCanvas(200, 400);
  paint(still.getContext("2d")!, 1);
  void createImageBitmap(still).then((b) => setBitmap(() => b));

  const video = document.createElement("video");
  video.muted = true;
  video.srcObject = canvas.captureStream(30);
  void video.play();

  return (
    <Box width={viewport().width} height={viewport().height} color={theme.colors.background} direction="column" gap={32} padding={64}>
      <List gap={24}>
        <Button autofocus onPress={() => setOn(!on())}>{on() ? "Unmount" : "Mount"}</Button>
        <Button onPress={() => void ((canvas.width = canvas.width === 640 ? 360 : 640), (canvas.height = canvas.width === 640 ? 360 : 640))}>Turn the canvas</Button>
        <Text fontSize={28} color={theme.colors.foreground}>{`${Math.round(viewport().width)} x ${Math.round(viewport().height)}`}</Text>
      </List>
      <Show when={on()}>
        <Box direction="row" gap={32}>
          <For each={["contain", "cover", "fill"] as const}>{(fit) => <LiveTexture source={preview} fit={fit} width={360} height={360} radius={48} />}</For>
        </Box>
        <Box direction="row" gap={32}>
          <LiveTexture source={bitmap()} width={360} height={270} radius={24} fit="cover" />
          <LiveTexture source={video} width={480} height={270} radius={24} />
          <LiveTexture width={360} height={270} fallback={<Text x={24} y={24} fontSize={28} color={theme.colors.mutedForeground}>No signal</Text>} />
        </Box>
      </Show>
    </Box>
  );
}
