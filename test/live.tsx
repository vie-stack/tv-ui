// The live suite: live textures and a stage that resizes, on each browser adapter's real renderer
// over a WebGL canvas that records its calls (./fake-gl). The headless suites (./conformance,
// ./features) have no GPU to look at.
import { afterEach, describe, expect, test, vi } from "vitest";
import { For, Show, createSignal, flush, onCleanup, type Element } from "solid-js";
import { Backdrop, Box, Dialog, Focusable, List, LiveTexture, Marquee, Sheet, Text, ThemeProvider, createElapsed, createLiveSource, useHost, useViewport, type FocusPlace, type HostAdapter, type HostNode, type LiveTextureSource, type TextSkeletonOptions } from "@tv-ui/base";
import { FocusMask } from "@tv-ui/base/list/focus-mask";
import { dialogResize } from "@tv-ui/base/dialog/resize";
import { darkTheme, lightTheme } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { colorToNumber, easingToFunction, skeletonColor, type Color, type Easing, type ThemeTokens } from "@tv-ui/core";
import { fakeGl, fakePixels, fakeTextCanvas, type FakeGl } from "./fake-gl";

export interface LiveProbe {
  /** Starts the adapter's renderer on `canvas` with its `liveTexture`, `backdrop`, `liveViewport`, `reveal`, `fixedFocus`, `scrollMargin`, `springScroll`, `overlay` and (unless `motion: false`) `motion`, and renders `ui`. */
  mount(ui: () => Element, canvas: HTMLCanvasElement, options?: { motion?: boolean }): { dispose(): void };
  /**
   * The same with the `textSkeleton` extension in `theme`, and text that cannot be drawn at once: held back
   * until `ready` (a font that loads late, or a renderer with time for one line a frame).
   */
  mountSlowText(ui: () => Element, gl: FakeGl, theme: ThemeTokens, options?: TextSkeletonOptions): SlowText;
  /** How opaque the nodes `width` wide draw now, one in the other, in the tree `near` is in; undefined where there is none. */
  alpha(near: HostNode, width: number): number | undefined;
  /** Whether text is drawn here: an adapter whose renderer needs a font file first has none to load. */
  text: boolean;
}

/** A bar drawn in the place of a line of text, in stage pixels. */
export interface TextBar {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Its colors at its left and its right end. */
  colors: [Color, Color];
}

export interface SlowText {
  dispose(): void;
  /** The bars that show now, top to bottom. */
  bars(): TextBar[];
  /** Lets the text be drawn. */
  ready(): Promise<void> | void;
}

/** Registers the suite under `describe("live: <name>")`. */
export function runLive(name: string, probe: LiveProbe): void {
  describe(`live: ${name}`, () => {
    let stop: (() => void) | undefined;
    afterEach(() => {
      stop?.();
      stop = undefined;
      vi.unstubAllGlobals();
    });

    /** Mounts `ui` and lets frames run (and what waits for a frame or a timer). */
    async function mount(ui: () => Element, gpu: { noFramebuffer?: boolean } = {}) {
      const gl = fakeGl(gpu);
      vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 4));
      vi.stubGlobal("cancelAnimationFrame", (h: ReturnType<typeof setTimeout>) => clearTimeout(h));
      const page = Object.assign(new EventTarget(), { hidden: false, baseURI: "http://localhost/", createElement: () => fakePixels(0, 0), getElementById: () => null });
      vi.stubGlobal("document", page);
      vi.stubGlobal("window", new EventTarget());
      const app = probe.mount(ui, gl.canvas);
      stop = () => app.dispose();
      const frames = async (ms = 80) => {
        flush();
        await new Promise((r) => setTimeout(r, ms));
        flush();
      };
      await frames();
      return { gl, frames };
    }

    const uploads = (gl: FakeGl) => gl.whole.length + gl.inPlace.length;

    test("a canvas is uploaded once, then in place at each update, and not between", async () => {
      const canvas = fakePixels(640, 360);
      const live = createLiveSource(canvas);
      const { gl, frames } = await mount(() => <LiveTexture source={live} width={320} height={180} />);
      expect(gl.whole).toHaveLength(1);
      expect(gl.inPlace).toHaveLength(0);
      const made = gl.textures.size;
      await frames();
      expect(uploads(gl)).toBe(1);
      // Several updates before a frame: one upload.
      live.update();
      live.update();
      await frames();
      expect(gl.whole).toHaveLength(1);
      expect(gl.inPlace).toEqual([canvas]);
      expect(gl.textures.size).toBe(made);
    });

    for (const inList of [false, true]) {
      test(`a box a dozen boxes around a part of a ${inList ? "list" : "column"} that goes takes its new height, and gives it back as the part returns`, async () => {
        const [shown, setShown] = createSignal(true);
        let outer: HostNode | undefined;
        let host: HostAdapter;
        const nest = (depth: number, inside: () => Element): Element => (depth ? <Box direction="column" width={300}>{nest(depth - 1, inside)}</Box> : inside());
        const parts = () => (
          <>
            <Box width={300} height={200} />
            <Show when={shown()}>
              <Box width={300} height={80} />
            </Show>
          </>
        );
        const { frames } = await mount(() => {
          host = useHost();
          return (
            <Box width={600} height={1000}>
              <Box ref={(n: HostNode) => (outer = n)} direction="column" width={300}>
                {nest(12, () => (inList ? <List orientation="vertical" scroll="none" gap={0}>{parts()}</List> : <Box direction="column" width={300}>{parts()}</Box>))}
              </Box>
            </Box>
          );
        });
        const height = () => host!.bounds!(outer!)!.height;
        expect(height()).toBe(280);
        setShown(false);
        await frames();
        expect(height()).toBe(200);
        setShown(true);
        await frames();
        expect(height()).toBe(280);
      });
    }

    test("a column and a list whose height goes back to none are as tall as their children again, also when those changed meanwhile", async () => {
      const [cut, setCut] = createSignal<number | undefined>(100);
      const [row, setRow] = createSignal(200);
      const seen: Record<string, HostNode> = {};
      let host: HostAdapter;
      const { frames } = await mount(() => {
        host = useHost();
        return (
          <Box width={600} height={1000}>
            <Box ref={(n: HostNode) => (seen["column"] = n)} direction="column" width={300} height={cut()}>
              <Box width={300} height={row()} />
            </Box>
            <List ref={(n: HostNode) => (seen["list"] = n)} orientation="vertical" scroll="none" width={300} height={cut()}>
              <Box width={300} height={row()} />
            </List>
          </Box>
        );
      });
      const heights = () => ["column", "list"].map((k) => host!.bounds!(seen[k]!)!.height);
      expect(heights()).toEqual([100, 100]);
      setRow(150);
      setCut(undefined);
      await frames();
      expect(heights()).toEqual([150, 150]);
      setCut(100);
      await frames();
      expect(heights()).toEqual([100, 100]);
      setCut(undefined);
      await frames();
      expect(heights()).toEqual([150, 150]);
    });

    test("a backdrop blurs what is drawn behind it, again only when that changes, never what is drawn over it", async () => {
      // Colors as numbers, as the Vite preset makes the literals of an app (a renderer may not parse strings).
      const rgba = (n: number) => n as unknown as Color;
      const [x, setX] = createSignal(100);
      const [ink, setInk] = createSignal(0xffff00ff);
      const said: [boolean, string | null][] = [];
      const { gl, frames } = await mount(() => (
        <Box width={800} height={480}>
          <Box x={x()} y={100} width={80} height={80} color={rgba(0xff0000ff)} />
          <Box x={600} y={100} width={80} height={80} color={rgba(0x00ff00ff)} />
          <Backdrop width={300} height={480} blur={12} tint={rgba(0x00000080)} color={rgba(0xff00ffff)} onActive={(on, why) => said.push([on, why])} />
          <Box x={20} y={20} width={40} height={40} color={rgba(ink())} />
        </Box>
      ));
      expect(said).toEqual([[true, null]]);
      const passes = gl.passes;
      expect(passes).toBeGreaterThan(0);
      expect(gl.framebuffers.size).toBeGreaterThan(0);
      setInk(0x00ffffff);
      await frames();
      expect(gl.passes).toBe(passes);
      setX(120);
      await frames();
      expect(gl.passes).toBeGreaterThan(passes);
    });

    test("a GPU that cannot draw into a texture: the backdrop draws its color and says why", async () => {
      const said: [boolean, string | null][] = [];
      await mount(() => <Backdrop width={300} height={480} blur={12} tint="#00000080" color="#ff00ffff" onActive={(on, why) => said.push([on, why])} />, { noFramebuffer: true });
      expect(said.at(-1)).toEqual([false, "unsupported"]);
    });

    test("one source in two boxes is one texture, freed when the last of them unmounts", async () => {
      const live = createLiveSource(fakePixels(64, 64));
      const [first, setFirst] = createSignal(true);
      const [second, setSecond] = createSignal(true);
      const { gl, frames } = await mount(() => (
        <Box width={400} height={200}>
          <Show when={first()}>
            <LiveTexture source={live} width={100} height={100} />
          </Show>
          <Show when={second()}>
            <LiveTexture source={live} x={200} width={100} height={100} fit="cover" radius={12} />
          </Show>
        </Box>
      ));
      expect(gl.whole).toHaveLength(1);
      const made = gl.textures.size;
      setFirst(false);
      await frames();
      live.update();
      await frames();
      expect(gl.inPlace).toHaveLength(1);
      expect(gl.textures.size).toBe(made);
      setSecond(false);
      await frames(200);
      expect(gl.textures.size).toBe(made - 1);
      // Nothing listens to it any more; shown again, it is uploaded again.
      live.update();
      await frames();
      expect(uploads(gl)).toBe(2);
      setSecond(true);
      await frames();
      expect(gl.whole).toHaveLength(2);
      expect(gl.textures.size).toBe(made);
    });

    test("another source and another size replace the texture; null frees it", async () => {
      const live = createLiveSource(fakePixels(64, 64));
      const { gl, frames } = await mount(() => <LiveTexture source={live} width={100} height={100} />);
      const made = gl.textures.size;
      // The same size: in place. A bitmap is the app's: it is never closed.
      const bitmap = Object.assign(fakePixels(64, 64), { close: vi.fn() }) as unknown as LiveTextureSource;
      live.update(bitmap);
      await frames();
      expect(gl.inPlace).toEqual([bitmap]);
      live.update(fakePixels(128, 32));
      await frames(200);
      expect(gl.whole).toHaveLength(2);
      expect(gl.textures.size).toBe(made);
      live.update(null);
      await frames(200);
      expect(gl.textures.size).toBe(made - 1);
      live.update(bitmap);
      await frames();
      expect(gl.textures.size).toBe(made);
      expect((bitmap as ImageBitmap).close).not.toHaveBeenCalled();
    });

    test("a video draws once it has a frame, and then each frame it presents", async () => {
      let present: (() => void) | undefined;
      const video = Object.assign(new EventTarget(), {
        videoWidth: 0,
        videoHeight: 0,
        width: 0,
        height: 0,
        readyState: 0,
        requestVideoFrameCallback: (cb: () => void) => ((present = cb), 1),
        cancelVideoFrameCallback: () => void (present = undefined),
      });
      const [on, setOn] = createSignal(true);
      const { gl, frames } = await mount(() => (
        <Box width={400} height={200}>
          <Show when={on()}>
            <LiveTexture source={video as unknown as HTMLVideoElement} width={320} height={180} />
          </Show>
        </Box>
      ));
      expect(uploads(gl)).toBe(0);
      const before = gl.textures.size;
      Object.assign(video, { videoWidth: 1280, videoHeight: 720, readyState: 4 });
      video.dispatchEvent(new Event("loadeddata"));
      await frames();
      expect(gl.whole).toHaveLength(1);
      present!();
      await frames();
      expect(gl.inPlace).toEqual([video]);
      setOn(false);
      await frames(200);
      expect(present).toBeUndefined();
      expect(gl.textures.size).toBe(before);
    });

    test("`live` uploads a canvas at every frame with no update call", async () => {
      const { gl, frames } = await mount(() => <LiveTexture source={fakePixels(64, 64)} live width={100} height={100} />);
      await frames(100);
      expect(gl.whole).toHaveLength(1);
      expect(gl.inPlace.length).toBeGreaterThan(3);
    });

    /** An app on the stage's size, with a rounded box (a program of its own) and a live texture. */
    async function resizable() {
      let host!: HostAdapter;
      let size!: () => { width: number; height: number };
      const live = createLiveSource(fakePixels(64, 64));
      const [late, setLate] = createSignal(false);
      const app = await mount(() => {
        host = useHost();
        size = useViewport();
        return (
          <Box width={size().width} height={size().height} color="#101010ff">
            <Box width={200} height={100} radius={20} color="#2060ffff" border={{ width: 4, color: "#ffffffff" }} />
            <LiveTexture source={live} y={200} width={100} height={100} />
            <Show when={late()}>
              <Box y={400} width={200} height={100} radius={20} color="#ff6020ff" />
            </Show>
          </Box>
        );
      });
      return { ...app, host, size, live, setLate };
    }

    test("setViewport resizes the canvas and what is drawn on it, and loses no texture", async () => {
      const { gl, frames, host, size, live, setLate } = await resizable();
      const { canvas } = gl;
      expect([canvas.width, canvas.height]).toEqual([1920, 1080]);
      const textures = [...gl.textures];
      const draws = gl.draws;
      host.setViewport!(1280, 720, { ratio: 1, pixelRatio: 2 });
      await frames();
      expect(size()).toEqual({ width: 1280, height: 720 });
      expect([canvas.width, canvas.height]).toEqual([2560, 1440]);
      expect([canvas.style.width, canvas.style.height]).toEqual(["1280px", "720px"]);
      expect(gl.viewport).toEqual([0, 0, 2560, 1440]);
      expect(gl.draws).toBeGreaterThan(draws);
      for (const t of textures) expect(gl.textures.has(t)).toBe(true);
      expect(uploads(gl)).toBe(1);
      live.update();
      await frames();
      expect(gl.inPlace).toHaveLength(1);
      // No program still draws for the old size, nor one first used now.
      setLate(true);
      await frames();
      expect(gl.sources().filter((s) => /\b(1920|1080)\b/.test(s))).toEqual([]);
    });

    test("later resizes make no program; the scale left out stays; the same size does nothing", async () => {
      const { gl, frames, host } = await resizable();
      host.setViewport!(1600, 900, { ratio: 0.5, pixelRatio: 2 });
      await frames();
      const programs = gl.programs;
      for (let w = 1000; w < 1010; w++) host.setViewport!(w, 500);
      await frames();
      expect(gl.programs).toBe(programs);
      expect([gl.canvas.width, gl.canvas.height]).toEqual([1009, 500]);
      expect(gl.canvas.style.width).toBe("504.5px");
      // Another pixel ratio alone: the stage keeps its size.
      host.setViewport!(1009, 500, { pixelRatio: 4 });
      await frames();
      expect([gl.canvas.width, gl.canvas.height]).toEqual([2018, 1000]);
      expect(gl.canvas.style.width).toBe("504.5px");
      expect(gl.programs).toBe(programs);
      const draws = gl.draws;
      host.setViewport!(1009, 500, { ratio: 0.5, pixelRatio: 4 });
      await frames();
      expect(gl.draws).toBe(draws);
    });

    test("a list that keeps its size in a stage that grows tells what reads its view", async () => {
      let host!: HostAdapter;
      const { frames } = await mount(() => {
        host = useHost();
        return (
          <List orientation="vertical" width={200} height={4000} gap={0}>
            <Box width={200} height={4000} />
          </List>
        );
      });
      const seen = vi.fn();
      const off = host.onScroll!(seen);
      host.setViewport!(1920, 2000);
      await frames();
      expect(seen).toHaveBeenCalled();
      off();
    });

    test("a sheet comes in on its motion and leaves on its exitMotion, in every frame", async () => {
      let host!: HostAdapter;
      let inside: HostNode | undefined;
      let mounted = false;
      const [open, setOpen] = createSignal(false, { ownedWrite: true });
      const enter = { duration: 300, easing: [0.05, 0.7, 0.1, 1] as Easing };
      const exit = { duration: 200, easing: [0.3, 0, 0.8, 0.15] as Easing };
      const ui = () => {
        host = useHost();
        return (
          <Box width={1920} height={1080}>
            <Sheet
              open={open()}
              onOpenChange={setOpen}
              side="left"
              size={400}
              motion={enter}
              exitMotion={exit}
              scrimMotion={{ duration: 200, easing: "ease-in-out" }}
            >
              {(() => {
                mounted = true;
                onCleanup(() => (mounted = false));
                return (
                  <Focusable
                    ref={(n) => (inside = n)}
                    label="Inside"
                    width={400}
                    height={100}
                  />
                );
              })()}
            </Sheet>
          </Box>
        );
      };
      const { frames } = await mount(ui);
      let path: { t: number; x: number }[] = [];
      let start = 0;
      const unwatch = host.frames!(() => {
        if (inside && mounted)
          path.push({
            t: performance.now() - start,
            x: host.bounds!(inside).x,
          });
      });
      // Where the panel stands `t` ms into a slide from `from` to `to` on `motion`.
      const along = (
        motion: { duration: number; easing: Easing },
        from: number,
        to: number,
        t: number,
      ) =>
        from +
        (to - from) *
          easingToFunction(motion.easing)(
            Math.min(1, Math.max(0, t / motion.duration)),
          );
      // Each frame stands where the curve puts it, counted from when the slide began (between the last
      // frame that stood at `from` and the first that did not): at a time no earlier than the frame
      // before it and no later than its own, as a frame may draw what the renderer worked out at the
      // last one (and @solidtv/renderer's first step counts the time since its last frame: 40 ms more).
      const follows = (motion: { duration: number; easing: Easing }, from: number, to: number) => {
        const first = path.findIndex((f) => f.x !== from);
        expect(first).toBeGreaterThan(0);
        const [early, late] = [path[first - 1]!.t - 40, path[first]!.t + 5];
        expect(path.slice(first).filter((f) => f.x !== to).length).toBeGreaterThan(5);
        for (let i = first; i < path.length && path[i]!.x !== to; i++) {
          const f = path[i]!;
          const a = along(motion, from, to, f.t - early);
          const b = along(motion, from, to, path[i - 1]!.t - late);
          expect(f.x).toBeGreaterThanOrEqual(Math.min(a, b) - 1);
          expect(f.x).toBeLessThanOrEqual(Math.max(a, b) + 1);
        }
        return path[first - 1]!.t;
      };
      start = performance.now();
      setOpen(true);
      await frames(500);
      expect(host.bounds!(inside!).x).toBe(0);
      // In, on the enter: three quarters of the way within its first third.
      const began = follows(enter, -400, 0);
      for (const f of path.filter((f) => f.t >= began + 110))
        expect(f.x).toBeGreaterThan(-100);
      path = [];
      start = performance.now();
      setOpen(false);
      await frames(300);
      // Out, on the exit: slow at first, under a quarter of the way halfway through; then gone.
      const left = follows(exit, 0, -400);
      for (const f of path.filter((f) => f.t <= left + 90))
        expect(f.x).toBeGreaterThan(-100);
      expect(mounted).toBe(false);
      unwatch();
    });

    // How a docked panel gets its height: before it shows, after (a slow phone: its next frame comes later), or
    // short at first and whole only once its content was measured in turn (a dialog that fits its body).
    for (const measured of ["at once", "late", "short at first"] as const) {
      test(`a docked dialog measured ${measured} slides up from the stage's edge and back down, never from below it`, async () => {
        let host!: HostAdapter;
        let inside: HostNode | undefined;
        const [open, setOpen] = createSignal(false, { ownedWrite: true });
        const drag = { touch: true, pointer: false, pill: () => <Box width={72} height={8} /> };
        const Body = () => {
          onCleanup(() => (inside = undefined));
          // Each height is known once the one before it was laid out.
          const [tall, setTall] = createSignal(measured === "short at first" ? 60 : 300, { ownedWrite: true });
          return (
            <Box direction="column" width={560} onLayout={(l) => void (l.height > 0 && tall() < 300 && setTall(tall() + 120))}>
              <Focusable ref={(n) => (inside = n)} label="Inside" width={560} height={60} />
              <Box width={560} height={tall() - 60} />
            </Box>
          );
        };
        const ui = () => {
          host = useHost();
          return (
            <Box width={1920} height={1080}>
              <Dialog open={open()} drag={drag} padding={20} motion={{ duration: 400, easing: "ease-in-out" }}>
                <Body />
              </Dialog>
            </Box>
          );
        };
        const { frames } = await mount(ui);
        let path: number[] = [];
        const unwatch = host.frames!(() => void (inside && path.push(host.bounds!(inside).y)));
        if (measured === "late") vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 40));
        // Twice: the second time it knows its height from the first.
        for (const on of [true, false, true, false]) {
          path = [];
          setOpen(on);
          // On its way out it is read until just before it goes, 400 ms after.
          await frames(on ? 800 : 380);
          const seen = path;
          if (!on) await frames(200);
          // From the edge: the content lies under it by the panel's own padding and pill at most.
          for (const y of seen) expect(y).toBeLessThan(1080 + 100);
          const rest = on ? seen.at(-1)! : seen[0]!;
          expect(rest).toBeLessThan(800);
          // On its way in many frames, each one way, none far from the one before.
          expect(new Set(seen.filter((y) => y > rest + 10 && y < 1070)).size).toBeGreaterThan(3);
          const ways = seen.filter((y) => y < 1070);
          for (let i = 1; i < ways.length; i++) {
            const step = (ways[i]! - ways[i - 1]!) * (on ? -1 : 1);
            expect(step).toBeGreaterThan(-1);
            expect(step).toBeLessThan(250);
          }
        }
        unwatch();
      });
    }

    for (const reduced of [false, true]) {
      test(`a light dialog over a light page never goes dark as it comes in over its scrim and leaves${reduced ? ", under reduced motion" : ""}`, async () => {
        let host!: HostAdapter;
        let panel: HostNode | undefined;
        const [open, setOpen] = createSignal(false, { ownedWrite: true });
        const ui = () => {
          host = useHost();
          return (
            <ThemeProvider theme={{ ...lightTheme, motion: { ...lightTheme.motion, reduced } }}>
              <Box width={1900} height={1080}>
                <Dialog open={open()} width={600} height={300} color="#f0f0f0ff" scrim="#000000cc" entrance="scale" ref={(n: HostNode) => (panel = n)} motion={{ duration: 200, easing: "ease-out" }}>
                  <Focusable label="Inside" width={560} height={160} />
                </Dialog>
              </Box>
            </ThemeProvider>
          );
        };
        const { frames } = await mount(ui);
        let path: { panel: number; scrim: number; light: number }[] = [];
        const unwatch = host.frames!(() => {
          const [a, s] = panel ? [probe.alpha(panel, 600), probe.alpha(panel, 1920)] : [];
          if (a === undefined || s === undefined) return;
          // The white page under the scrim, and the panel over both.
          path.push({ panel: a, scrim: s, light: (1 - a) * 255 * (1 - 0.8 * s) + a * 240 });
        });
        for (const on of [true, false]) {
          path = [];
          setOpen(on);
          await frames(400);
          // Both on their way at once, each one way only, in many frames.
          expect(path.filter((f) => f.panel > 0 && f.panel < 1).length).toBeGreaterThan(5);
          expect(path.filter((f) => f.scrim > 0 && f.scrim < 1).length).toBeGreaterThan(5);
          for (const [i, f] of path.entries()) {
            expect(f.light).toBeGreaterThan(225);
            if (!i) continue;
            const before = path[i - 1]!;
            for (const key of ["panel", "scrim"] as const) expect((f[key] - before[key]) * (on ? 1 : -1)).toBeGreaterThan(-0.001);
          }
          if (on) expect(path.at(-1)).toMatchObject({ panel: 1, scrim: 1 });
        }
        unwatch();
      });

      test(`a dialog whose content grows while it is open ${reduced ? "takes its new height at once under reduced motion" : "eases to its new height, from its middle, in every frame"}`, async () => {
        let host!: HostAdapter;
        let panel: HostNode | undefined;
        const [tall, setTall] = createSignal(false, { ownedWrite: true });
        const ui = () => {
          host = useHost();
          return (
            <ThemeProvider
              theme={{ ...darkTheme, motion: { ...darkTheme.motion, reduced } }}
            >
              <Box width={1920} height={1080}>
                <Dialog
                  defaultOpen
                  width={600}
                  padding={20}
                  ref={(n: HostNode) => (panel = n)}
                  motion={{ duration: 200 }}
                  resize={dialogResize({ motion: { duration: 200, easing: "ease-out" } })}
                >
                  <Focusable
                    label="Inside"
                    width={560}
                    height={tall() ? 360 : 160}
                  />
                </Dialog>
              </Box>
            </ThemeProvider>
          );
        };
        const { frames } = await mount(ui);
        await frames(300);
        expect(host.bounds!(panel!)).toMatchObject({ y: 440, height: 200 });
        const path: { y: number; height: number }[] = [];
        const unwatch = host.frames!(() => {
          const b = host.bounds!(panel!);
          path.push({ y: b.y, height: b.height });
        });
        setTall(true);
        await frames(400);
        unwatch();
        expect(host.bounds!(panel!)).toMatchObject({ y: 340, height: 400 });
        // On its way: no jump from 200 to 400, every frame a little taller, and centred on the stage.
        const between = path.filter((f) => f.height > 200 && f.height < 400);
        if (reduced) return void expect(between).toEqual([]);
        expect(between.length).toBeGreaterThan(5);
        for (let i = 1; i < path.length; i++)
          expect(path[i]!.height).toBeGreaterThanOrEqual(path[i - 1]!.height);
        for (const f of path) expect(f.y + f.height / 2).toBeCloseTo(540, 0);
      });
    }

    for (const spring of [true, false]) {
      test(`a focus mask in a page that scrolls its list stays still on the stage in every frame the page glides (${spring ? "springScroll" : "the default ease"})`, async () => {
        let host!: HostAdapter;
        const refs = { page: undefined as HostNode | undefined, mask: undefined as HostNode | undefined, rows: [] as HostNode[] };
        const ui = () => {
          host = useHost();
          const [place, setPlace] = createSignal<FocusPlace | null>(null, { ownedWrite: true });
          return (
            <Box width={1920} height={1080}>
              <List ref={(n) => (refs.page = n)} orientation="vertical" width={1920} height={4300} scroll="edge" scrollMargin={{ start: 96, end: 160, align: "center" }} springScroll={spring}>
                <Box width={1920} height={4300}>
                  <List orientation="vertical" gap={30} width={1920} height={4300} fixedFocus onFocusPlace={setPlace}>
                    {Array.from({ length: 13 }, (_, i) => (
                      <Focusable ref={(n) => (refs.rows[i] = n)} label={`Row ${i}`} width={400} height={300} autofocus={i === 0} />
                    ))}
                  </List>
                  <FocusMask ref={(n: HostNode) => (refs.mask = n)} place={place()} />
                </Box>
              </List>
            </Box>
          );
        };
        const { frames } = await mount(ui);
        // Read between two steps of the frame, where the page and the mask stand at the same one.
        const path: { ring: number; page: number }[] = [];
        let reading = false;
        const unwatch = host.frames!(() => {
          if (reading) path.push({ ring: host.bounds!(refs.mask!).y, page: host.bounds!(refs.rows[0]!).y });
        });
        const press = (name: string) => {
          for (const target of [window, document]) {
            const e = Object.assign(new Event("keydown", { cancelable: true }), { key: name, keyCode: name === "ArrowDown" ? 40 : 38 });
            target.dispatchEvent(Object.defineProperty(e, "isTrusted", { value: true }));
          }
          flush();
        };
        for (let i = 0; i < 4; i++) {
          press("ArrowDown");
          await frames(100);
        }
        await frames(900);
        expect(refs.rows.indexOf(host.activeNode!() as HostNode)).toBe(4);
        expect(host.bounds!(refs.mask!).y).toBeCloseTo(390, 0);
        // Down at two paces, then a turn on the way.
        reading = true;
        for (const [name, gap] of [["ArrowDown", 120], ["ArrowDown", 60], ["ArrowDown", 60], ["ArrowUp", 100], ["ArrowUp", 900]] as const) {
          press(name);
          await frames(gap);
        }
        unwatch();
        const moved = new Set(path.map((f) => Math.round(f.page)));
        expect(moved.size).toBeGreaterThan(10);
        for (const f of path) expect(f.ring).toBeCloseTo(390, 1);
        expect(host.bounds!(refs.rows[5]!).y).toBeCloseTo(390, 0);
      });
    }
    describe("motion on every frame", () => {
      const FRAME = 1000 / 60;

      /** Mounts `ui` on animation frames the test steps itself: in the order they were asked for, promises settled after each, as a browser runs them. */
      async function stepped<A extends { dispose(): void }>(ui: () => Element, options?: { motion?: boolean }, start?: (gl: FakeGl) => A) {
        const gl = fakeGl();
        let queue: [number, (t: number) => void][] = [];
        let id = 0;
        let time = 1000;
        vi.stubGlobal("requestAnimationFrame", (cb: (t: number) => void) => (queue.push([++id, cb]), id));
        vi.stubGlobal("cancelAnimationFrame", (h: number) => void (queue = queue.filter(([i]) => i !== h)));
        vi.stubGlobal("document", Object.assign(new EventTarget(), { hidden: false, baseURI: "http://localhost/", createElement: () => fakeTextCanvas(), getElementById: () => null }));
        vi.stubGlobal("window", new EventTarget());
        const app = (start?.(gl) ?? probe.mount(ui, gl.canvas, options)) as A;
        stop = () => app.dispose();
        flush();
        const frame = async (after: number) => {
          time += after;
          const now = queue;
          queue = [];
          for (const [, cb] of now) {
            cb(time);
            await Promise.resolve();
          }
        };
        /** Runs `count` frames, `after(i)` ms after the one before: how many of them were drawn, and how far each moved the first quad. */
        const frames = async (count: number, after: (i: number) => number = () => FRAME) => {
          const before = gl.frames;
          const at: number[] = [];
          for (let i = 0; i < count; i++) {
            await frame(after(i));
            // Its own vertices, and what a translate layer adds to them.
            at.push(gl.vertices[0]! + (gl.uniforms.get("u_offset")?.[2] ?? 0));
          }
          return { drawn: gl.frames - before, steps: at.slice(1).map((x, i) => at[i]! - x) };
        };
        return { gl, frames, app };
      }

      // 45 pixels a second at 60 frames: 0.75 a frame, which whole pixels would make 1, 1, 1, 0.
      const SPEED = 45;
      const title = () => (
        <Marquee fontSize={20} lineHeight={30} width={200} x={10.3} speed={SPEED} delay={100}>
          The Hunger Games: Sunrise on the Reaping
        </Marquee>
      );

      for (const motion of [true, false])
        test(`a running Marquee is drawn on every frame, each ${SPEED / 60} px on${motion ? "" : ", without the motion extension too"}`, async () => {
          const { gl, frames } = await stepped(title, { motion });
          await frames(20);
          const made = gl.textures.size;
          const { drawn, steps } = await frames(60);
          expect(drawn).toBe(60);
          if (probe.text) for (const step of steps) expect(step).toBeCloseTo(SPEED / 60, 2);
          expect(gl.textures.size).toBe(made);
        });

      /** What a Marquee does with its line, on a box every adapter draws here. */
      function Mover() {
        const elapsed = createElapsed(() => true);
        return (
          <Box width={400} height={60} clip>
            <Box smooth x={(-elapsed() * SPEED) / 1000} width={900} height={60}>
              <Box width={300} height={30} color={0xff0000ff as unknown as Color} />
            </Box>
          </Box>
        );
      }

      test("a smooth box moves what is in it by even parts of a pixel, on every frame", async () => {
        const { frames } = await stepped(() => <Mover />);
        await frames(10);
        const { drawn, steps } = await frames(60);
        expect(drawn).toBe(60);
        for (const step of steps) expect(step).toBeCloseTo(SPEED / 60, 2);
      });

      test("a frame that comes late is drawn where it belongs at its own time, not one frame later", async () => {
        const { frames } = await stepped(() => <Mover />);
        await frames(10);
        const late = (i: number) => (i % 7 === 3 || i % 11 === 6 ? 2 * FRAME : FRAME);
        const { drawn, steps } = await frames(60, late);
        expect(drawn).toBe(60);
        steps.forEach((step, i) => expect(step, `frame ${i + 1}`).toBeCloseTo((late(i + 1) * SPEED) / 1000, 2));
      });

      test("a screen of 50 pictures a second, told at 60 (16.7, 16.7, 16.7, 16.7, 33.3 ms), gets even steps", async () => {
        const { frames } = await stepped(() => <Mover />);
        const told = (i: number) => (i % 5 === 4 ? 2 * FRAME : FRAME);
        await frames(20, told);
        const { drawn, steps } = await frames(250, told);
        expect(drawn).toBe(250);
        // 20 ms a picture, and at its own speed on the whole.
        for (const step of steps) expect(Math.abs(step - SPEED / 50)).toBeLessThan(0.03);
        expect(steps.reduce((a, b) => a + b) / steps.length).toBeCloseTo(SPEED / 50, 2);
      });

      test("on such a screen a frame told late and a lost picture are drawn in even steps too", async () => {
        const { frames } = await stepped(() => <Mover />);
        const told = (i: number) => (i % 5 === 4 ? 2 * FRAME : FRAME);
        await frames(40, told);
        // Frame 43 comes 15 ms late (the next one 1.7 ms after it); before frame 82 a picture is lost.
        const { steps } = await frames(200, (i) => told(i) + (i === 43 ? 15 : i === 44 ? -15 : i === 82 ? 20 : 0));
        for (const step of steps) expect(Math.abs(step - SPEED / 50)).toBeLessThan(0.05);
      });

      describe("text skeleton", () => {
        const LONG = "a man who lost his memory wakes up on an island and has to find the way home before the winter comes for good";
        const LINES = 14;
        // Colors as numbers, as the Vite preset makes an app's.
        const numbers = (theme: ThemeTokens): ThemeTokens => {
          const colors = { ...theme.colors } as Record<string, unknown>;
          for (const key of Object.keys(colors)) colors[key] = colorToNumber(colors[key] as Color);
          return { ...theme, colors: colors as unknown as ThemeTokens["colors"] };
        };
        const [dark, pale] = [numbers(darkTheme), numbers(lightTheme)];

        /** Titles, a text of two lines at most and a button under them, their text held back. */
        async function page(options?: TextSkeletonOptions) {
          const [light, setLight] = createSignal(false);
          const theme = liveTheme(() => (light() ? pale : dark));
          let host!: HostAdapter;
          let button!: HostNode;
          let made = 0;
          const ui = () => {
            host = useHost();
            return (
              <Box x={100} y={50} width={600} height={900} direction="column">
                <For each={Array.from({ length: LINES }, (_, i) => `title ${i}`)}>
                  {(title) => (
                    <Text fontSize={20} lineHeight={30}>
                      {title}
                    </Text>
                  )}
                </For>
                <Text width={300} maxLines={2} fontSize={20} lineHeight={30}>
                  {LONG}
                </Text>
                <Focusable autofocus label="Play" width={200} height={60} ref={(n: HostNode) => ((button = n), made++)} />
              </Box>
            );
          };
          const live = await stepped(ui, undefined, (gl) => probe.mountSlowText(ui, gl, theme, options));
          await live.frames(3);
          return { ...live, setLight, theme, place: () => host.bounds!(button), focused: () => host.activeNode?.() === button, made: () => made };
        }

        test("a bar shows in the place of each line not drawn yet, then the text, with no layout jump and the focus kept", async () => {
          const { app, frames, place, focused, made } = await page();
          const bars = app.bars();
          // The last text shows two lines at most: two bars, no wider than its width, as tall as its letters.
          const last = bars.slice(-2);
          expect(last.map((b) => [b.x, b.y, b.height])).toEqual([
            [100, 50 + LINES * 30 + 5, 20],
            [100, 50 + LINES * 30 + 35, 20],
          ]);
          for (const b of last) {
            expect(b.width).toBeGreaterThan(200);
            expect(b.width).toBeLessThanOrEqual(300);
          }
          // Each title still to come has its own.
          expect(bars.at(-3)).toMatchObject({ x: 100, y: 50 + (LINES - 1) * 30 + 5, height: 20 });
          const before = place();
          expect(before.y).toBe(50 + (LINES + 2) * 30);
          expect(focused()).toBe(true);
          await app.ready();
          await frames(LINES + 6);
          expect(app.bars()).toEqual([]);
          expect(place()).toEqual(before);
          expect(focused()).toBe(true);
          expect(made()).toBe(1);
        });

        test("its sheen moves; with shimmer false the bars hold still in the skeleton color, and a new theme recolors them in place", async () => {
          const moving = await page();
          const seen = new Set<string>();
          for (let i = 0; i < 6; i++) {
            await moving.frames(1);
            seen.add(moving.app.bars().at(-1)!.colors.join());
          }
          // A faint sheen: a frame may move it by less than one step of a color.
          expect(seen.size).toBeGreaterThan(1);
          stop?.();
          const { app, frames, setLight, focused, made } = await page({ shimmer: false });
          expect(app.bars().at(-1)!.colors).toEqual([skeletonColor(darkTheme), skeletonColor(darkTheme)]);
          setLight(true);
          flush();
          await frames(2);
          expect(app.bars().at(-1)!.colors).toEqual([skeletonColor(lightTheme), skeletonColor(lightTheme)]);
          expect(focused()).toBe(true);
          expect(made()).toBe(1);
        });

        test("under reduced motion the bars hold still", async () => {
          const theme = { ...dark, motion: { ...dark.motion, reduced: true } };
          const ui = () => (
            <Box width={600} height={600} direction="column">
              <For each={Array.from({ length: LINES }, (_, i) => `title ${i}`)}>{(title) => <Text fontSize={20} lineHeight={30}>{title}</Text>}</For>
            </Box>
          );
          const { app, frames } = await stepped(ui, undefined, (gl) => probe.mountSlowText(ui, gl, theme));
          await frames(3);
          expect(app.bars().at(-1)!.colors).toEqual([skeletonColor(darkTheme), skeletonColor(darkTheme)]);
        });
      });
    });
  });
}
