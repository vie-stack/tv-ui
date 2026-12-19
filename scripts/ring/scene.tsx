// The scenes of scripts/ring-check.mjs, drawn by each adapter (./viestack.tsx, ./solidtv.tsx): a focused
// picture whose ring is drawn by the Card itself or by a FocusMask over its row, at rest, at a fraction
// of a pixel, and while the page glides. No text: only the ring, the picture and the page are drawn.
import { createSignal } from "solid-js";
import { Box, List, ThemeProvider, darkTheme } from "@tv-ui/component";
import { Card } from "@tv-ui/block/card";
import { ContentRail } from "@tv-ui/block/rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";

export interface Scene {
  ring: "card" | "mask";
  variant: "poster" | "landscape";
  width: number;
  /** Where the page stands, in fractions of a stage pixel. */
  at: number;
  /** The picture: its URL. */
  image: string;
}
export const STAGE = { width: 800, height: 620 };
/** Where a scene's first picture stands on the stage. */
export const PLACE = 24;

const theme = { ...darkTheme, colors: { ...darkTheme.colors, background: "#0b0e14ff", ring: "#ffffffff" } };

export function App(props: { scene: () => Scene | null }) {
  return (
    <ThemeProvider theme={theme}>
      <Box width={STAGE.width} height={STAGE.height} color={theme.colors.background}>
        {props.scene() && <Page {...props.scene()!} />}
      </Box>
    </ThemeProvider>
  );
}

/** Two rows, the first focused: Down glides the page to the second. */
function Page(props: Scene) {
  const items = (row: string) => [1, 2].map((n) => ({ id: `${row}${n}`, title: `${row}${n}`, image: props.image }));
  return (
    <Box x={PLACE + props.at} y={PLACE + props.at}>
      <List orientation="vertical" gap={32} scroll="always" height={STAGE.height} width={STAGE.width}>
        {["a", "b", "c", "d", "e", "f"].map((row) =>
          props.ring === "mask" ? (
            <ContentRail items={items(row)} variant={props.variant} cardWidth={props.width} showText={false} width={STAGE.width - 2 * PLACE} fixedFocus focusMask={focusMask()} autofocus={row === "a"} />
          ) : (
            <Card item={items(row)[0]!} variant={props.variant} width={props.width} showText={false} autofocus={row === "a"} />
          ),
        )}
      </List>
    </Box>
  );
}

/** What the page gives the check: shows a scene, and the canvas's pixels (RGBA, top row first). */
export function expose(mount: (app: () => any) => void, canvas: () => HTMLCanvasElement) {
  const [scene, setScene] = createSignal<Scene | null>(null, { ownedWrite: true });
  mount(() => <App scene={scene} />);
  Object.assign(window, {
    show: (s: Scene | null) => setScene(s),
    pixels: () => {
      const gl = (canvas() as any).getContext("webgl") as WebGLRenderingContext;
      const { width, height } = canvas();
      const px = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { width, height, px };
    },
  });
}
