/** @jsxImportSource @solidtv/solid */
// The backdrop extension: the kit's `Backdrop` host component (a box drawn as a blur of what is drawn
// behind it). Opt-in: `createRendererWith([backdrop], options, target)`, from
// `@tv-ui/adapter-solidtv/backdrop`. @solidtv/renderer draws a frame as a list of ops; this wraps its GL
// backend's `draw`: the ops before the box's own are drawn, the canvas under the box is copied into a
// texture, halved until it is small, blurred (a Gaussian, one pass each way) and tinted into the box's
// own texture, and the rest of the ops are drawn. A frame whose ops and vertices before the box are the
// same as when it was last blurred copies nothing and blurs nothing.
import { createRenderEffect, createSignal, omit, onCleanup, onSettled, untrack, type Element } from "solid-js";
import { getRenderer, type ElementNode, type NodeProps } from "@solidtv/solid";
import type { BackdropFallback, BoxProps, HostAdapterExtension, HostBackdropProps } from "@tv-ui/base";
import { microtask } from "@tv-ui/core";
import { toNodeProps } from "./translate";

/** A texture handle of @solidtv/renderer (`id` is its record in the store). */
interface Handle {
  id: number;
  readonly state: string;
  preventCleanup: boolean;
  on(event: "loaded", listener: () => void): void;
}

/** What this reads of @solidtv/renderer's op list (`OpList`) and vertex stream. */
interface Ops {
  program: Int32Array;
  texture: Int32Array;
  clip: Int32Array;
  node: Int32Array;
  start: Int32Array;
  count: Int32Array;
  params: (Float32Array | null)[];
  length: number;
}
interface Stream {
  f32: Float32Array;
  u32: Uint32Array;
  cursor: number;
}
/** The parts of @solidtv/renderer's GL backend and its state cache this reaches. */
interface Backend {
  ctx: { gl: WebGLRenderingContext; vao: unknown; vaoExt: { bindVertexArrayOES(v: unknown): void } | null; program: unknown; texture: unknown; arrayBuffer: unknown; scissorOn: boolean };
  textures: (WebGLTexture | undefined)[];
  pixelRatio: number;
  canvas: HTMLCanvasElement;
  draw(stream: Stream, ops: Ops, clips: unknown): void;
  beginFrame(): void;
  point(): void;
}
interface Stage {
  backend: Backend | object;
  createTexture(type: "ImageTexture", props: object): Handle;
  requestRender(): void;
}

/** One box drawn as a backdrop. */
interface Frost {
  node: ElementNode | undefined;
  handle: Handle | null;
  blur: number;
  tint: number[];
  enabled: boolean;
  fallback: BackdropFallback | null;
  /** The hash of what was behind it when last blurred (-1: never). */
  seen: number;
  probes: number;
  probeMs: number;
  /** Its targets: the copy, the levels it is halved to, one more for the blur, and their framebuffers. */
  targets: { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number }[];
  /** The framebuffer that draws into its own texture. */
  out: WebGLFramebuffer | null;
  outSize: string;
  fail(reason: BackdropFallback): void;
}

const VERTEX = `attribute vec2 a_p;uniform vec4 u_src;varying vec2 v_uv;
void main(){v_uv=mix(u_src.xy,u_src.zw,a_p*0.5+0.5);gl_Position=vec4(a_p,0.0,1.0);}`;
const HEAD = `precision mediump float;
#ifdef GL_FRAGMENT_PRECISION_HIGH
varying highp vec2 v_uv;
#else
varying vec2 v_uv;
#endif
uniform sampler2D u_t;uniform vec2 u_lo;uniform vec2 u_hi;
`;
const MIX = `uniform vec4 u_tint;void main(){vec4 c=texture2D(u_t,clamp(v_uv,u_lo,u_hi));gl_FragColor=vec4(mix(c.rgb,u_tint.rgb,u_tint.a),1.0);}`;
const BLUR = `uniform vec2 u_d;uniform float u_w[8];uniform float u_o[8];
void main(){vec4 c=texture2D(u_t,v_uv)*u_w[0];
for(int i=1;i<8;i++){vec2 d=u_d*u_o[i];c+=(texture2D(u_t,clamp(v_uv+d,u_lo,u_hi))+texture2D(u_t,clamp(v_uv-d,u_lo,u_hi)))*u_w[i];}
gl_FragColor=c;}`;
const UNIFORMS = ["u_src", "u_t", "u_lo", "u_hi", "u_tint", "u_d", "u_w", "u_o"];

/** Gaussian weights for `s` texels, in pairs of taps (offset between the two, weight of both). */
function gauss(s: number, o: Float32Array, w: Float32Array): void {
  o.fill(0);
  w.fill(0);
  if (s < 0.2) return void (w[0] = 1);
  const n = Math.min(15, Math.ceil(s * 3));
  const g = (i: number) => (i <= n ? Math.exp((-i * i) / (2 * s * s)) : 0);
  let total = g(0);
  for (let i = 1; i <= n; i++) total += 2 * g(i);
  w[0] = 1 / total;
  for (let p = 1; p < 8; p++) {
    const a = g(2 * p - 1);
    const c = g(2 * p);
    w[p] = (a + c) / total;
    o[p] = a + c > 0 ? ((2 * p - 1) * a + 2 * p * c) / (a + c) : 0;
  }
}

const rgba = (c: string | number): number[] => {
  const v = typeof c === "number" ? c >>> 0 : parseInt(c.length === 7 ? c.slice(1) + "ff" : c.slice(1, 9), 16) >>> 0;
  return [(v >>> 24) / 255, ((v >>> 16) & 255) / 255, ((v >>> 8) & 255) / 255, (v & 255) / 255];
};

const now = () => performance.now();
const hosts = new WeakMap<object, (f: Frost) => () => void>();

/** Wraps the backend's draw once per stage; returns how a box joins it. */
function hostOf(stage: Stage, backend: Backend): (f: Frost) => () => void {
  const had = hosts.get(backend);
  if (had) return had;
  const gl = backend.ctx.gl;
  const list: Frost[] = [];
  let programs: { mix: WebGLProgram; blur: WebGLProgram; quad: WebGLBuffer; u: Map<WebGLProgram, Record<string, WebGLUniformLocation | null>> } | null = null;
  const weights = [new Float32Array(8), new Float32Array(8)] as const;
  const make = () => {
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vertex = shader(gl.VERTEX_SHADER, VERTEX);
    const u = new Map<WebGLProgram, Record<string, WebGLUniformLocation | null>>();
    const link = (f: string) => {
      const s = shader(gl.FRAGMENT_SHADER, HEAD + f);
      if (!vertex || !s) return null;
      const p = gl.createProgram()!;
      gl.attachShader(p, vertex);
      gl.attachShader(p, s);
      gl.bindAttribLocation(p, 0, "a_p");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const loc: Record<string, WebGLUniformLocation | null> = {};
      for (const name of UNIFORMS) loc[name] = gl.getUniformLocation(p, name);
      u.set(p, loc);
      return p;
    };
    const mix = link(MIX);
    const blur = link(BLUR);
    if (!mix || !blur) return null;
    const quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    backend.ctx.arrayBuffer = null;
    return { mix, blur, quad, u };
  };

  // What was drawn before the box this frame: a hash of the ops' keys and the vertices they read.
  let hash = 0;
  const { draw, beginFrame } = backend;
  backend.beginFrame = function () {
    hash = 0x811c9dc5;
    beginFrame.call(backend);
  };
  const add = (stream: Stream, ops: Ops, upTo: number) => {
    let h = hash;
    const words = stream.u32;
    const end = (upTo < ops.length ? ops.start[upTo]! : stream.cursor) * 24;
    for (let i = 0; i < end; i++) h = Math.imul(h ^ words[i]!, 16777619);
    for (let i = 0; i < upTo; i++) h = Math.imul(h ^ (ops.program[i]! * 131 + ops.texture[i]! * 31 + ops.clip[i]! * 7 + ops.count[i]!), 16777619);
    hash = h;
  };
  backend.draw = function (stream, ops, clips) {
    let at = -1;
    let frost: Frost | undefined;
    for (let k = 0; k < list.length && at < 0; k++) {
      const f = list[k]!;
      const id = (f.node?.lng as { id?: number } | undefined)?.id;
      if (!f.enabled || f.fallback || !f.handle || f.handle.state !== "loaded" || id === undefined) continue;
      for (let i = 0; i < ops.length; i++)
        if (ops.node[i] === id && ops.texture[i] === f.handle.id) {
          at = i;
          frost = f;
          break;
        }
    }
    if (!frost) {
      if (list.length) add(stream, ops, ops.length);
      return draw.call(backend, stream, ops, clips);
    }
    const n = ops.length;
    ops.length = at;
    draw.call(backend, stream, ops, clips);
    ops.length = n;
    add(stream, ops, at);
    // The box's place on the canvas, from its quad.
    const q = ops.start[at]! * 24;
    const f32 = stream.f32;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let v = 0; v < 4; v++) {
      const x = f32[q + v * 6]!;
      const y = f32[q + v * 6 + 1]!;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    const r = backend.pixelRatio;
    const canvas = backend.canvas;
    const rx = Math.max(0, Math.floor(x0 * r));
    const ry = Math.max(0, Math.floor(y0 * r));
    const rw = Math.min(canvas.width, Math.ceil(x1 * r)) - rx;
    const rh = Math.min(canvas.height, Math.ceil(y1 * r)) - ry;
    const key = Math.imul(hash ^ (rx * 7 + ry * 131 + rw * 8191 + rh * 524287), 16777619);
    if (rw > 0 && rh > 0 && key !== frost.seen) {
      frost.seen = key;
      blur(frost, rx, ry, rw, rh);
    }
    const rest: Ops = {
      program: ops.program.subarray(at),
      texture: ops.texture.subarray(at),
      clip: ops.clip.subarray(at),
      node: ops.node.subarray(at),
      start: ops.start.subarray(at),
      count: ops.count.subarray(at),
      params: ops.params.slice(at, n),
      length: n - at,
    };
    draw.call(backend, stream, rest, clips);
  };

  const target = () => ({ tex: gl.createTexture()!, fb: gl.createFramebuffer()!, w: 0, h: 0 });
  const size = (t: { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number }, w: number, h: number): boolean => {
    if (t.w === w && t.h === h) return true;
    t.w = w;
    t.h = h;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  };

  // Copies the canvas under the box, halves it `levels` times, blurs it and tints it into the box's texture.
  function blur(f: Frost, rx: number, ry: number, rw: number, rh: number): void {
    programs ??= make();
    const own = backend.textures[f.handle!.id];
    if (!programs || !own) return f.fail("unsupported");
    const canvas = backend.canvas;
    const sigma = f.blur * backend.pixelRatio;
    const step = Math.max(2, sigma / 3.5);
    const levels = Math.min(6, Math.ceil(Math.log2(step)));
    const scale = 1 << levels;
    const t0 = f.probes < 3 ? now() : 0;
    const ctx = backend.ctx;
    // Sized for the whole canvas, so the box may grow without new textures.
    while (f.targets.length < levels + 2) f.targets.push(target());
    let ok = true;
    for (let i = 0; i <= levels; i++) ok = size(f.targets[i]!, Math.ceil(canvas.width / (1 << i)) + 1, Math.ceil(canvas.height / (1 << i)) + 1) && ok;
    const last = f.targets[levels]!;
    const spare = f.targets[levels + 1]!;
    ok = size(spare, last.w, last.h) && ok;
    // The box's own texture, at the size of the last level.
    const outSize = last.w + "x" + last.h;
    if (f.outSize !== outSize) {
      f.outSize = outSize;
      gl.bindTexture(gl.TEXTURE_2D, own);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, last.w, last.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      f.out ??= gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.out);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, own, 0);
      ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && ok;
    }
    if (!ok) {
      restore();
      return f.fail("unsupported");
    }
    // The canvas under the box: its bottom row is row 0 of the copy.
    const copy = f.targets[0]!;
    gl.bindTexture(gl.TEXTURE_2D, copy.tex);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, rx, canvas.height - ry - rh, rw, rh);
    // The passes: one quad over each target, no blending, no scissor.
    if (ctx.vao !== null) bindVao(null);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, programs.quad);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // Off in the default vertex array the renderer's own leaves when it has one.
    gl.enableVertexAttribArray(0);
    const pass = (prog: WebGLProgram, from: { tex: WebGLTexture; w: number; h: number }, fb: WebGLFramebuffer | null, vw: number, vh: number, src: number[], lw: number, lh: number, d: number, tint: number[] | null) => {
      const u = programs!.u.get(prog)!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.viewport(0, 0, vw, vh);
      gl.useProgram(prog);
      gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform1i(u.u_t!, 0);
      gl.uniform4f(u.u_src!, src[0]!, src[1]!, src[2]!, src[3]!);
      gl.uniform2f(u.u_lo!, 0.5 / from.w, 0.5 / from.h);
      gl.uniform2f(u.u_hi!, (lw - 0.5) / from.w, (lh - 0.5) / from.h);
      if (prog === programs!.mix) gl.uniform4f(u.u_tint!, ...((tint ?? [0, 0, 0, 0]) as [number, number, number, number]));
      else {
        gl.uniform2f(u.u_d!, d ? 1 / from.w : 0, d ? 0 : 1 / from.h);
        gl.uniform1fv(u.u_w!, weights[1]);
        gl.uniform1fv(u.u_o!, weights[0]);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // Halved, `levels` times: each texel the mean of 2 x 2 of the level before.
    let w = rw;
    let h = rh;
    for (let i = 1; i <= levels; i++) {
      const from = f.targets[i - 1]!;
      const nw = Math.max(1, Math.ceil(w / 2));
      const nh = Math.max(1, Math.ceil(h / 2));
      pass(programs.mix, from, f.targets[i]!.fb, nw, nh, [0, 0, (2 * nw) / from.w, (2 * nh) / from.h], w, h, 0, null);
      w = nw;
      h = nh;
    }
    gauss(sigma / scale, weights[0], weights[1]);
    pass(programs.blur, last, spare.fb, w, h, [0, 0, w / last.w, h / last.h], w, h, 1, null);
    pass(programs.blur, spare, last.fb, w, h, [0, 0, w / spare.w, h / spare.h], w, h, 0, null);
    // Into the box's texture, its top row first as an image's.
    const exact = [rw / scale, rh / scale];
    pass(programs.mix, last, f.out, last.w, last.h, [0, exact[1]! / last.h, exact[0]! / last.w, 0], w, h, 0, f.tint);
    if (t0) {
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      f.probes++;
      f.probeMs = Math.min(f.probeMs, now() - t0);
    }
    restore();
    if (f.probes === 3 && f.probeMs > 8) f.fail("slow");
  }

  const bindVao = (vao: unknown) => {
    const ctx = backend.ctx;
    if (ctx.vaoExt) ctx.vaoExt.bindVertexArrayOES(vao);
    else (gl as unknown as WebGL2RenderingContext).bindVertexArray(vao as WebGLVertexArrayObject | null);
  };
  // The renderer's own state again: its cache of bindings says nothing is bound.
  function restore(): void {
    const ctx = backend.ctx;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, backend.canvas.width, backend.canvas.height);
    gl.enable(gl.BLEND);
    ctx.scissorOn = false;
    ctx.program = null;
    ctx.texture = null;
    ctx.arrayBuffer = null;
    if (ctx.vao !== null) bindVao(ctx.vao);
    else backend.point();
  }

  const join = (f: Frost) => {
    list.push(f);
    return () => {
      const i = list.indexOf(f);
      if (i >= 0) list.splice(i, 1);
      for (const t of f.targets) {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fb);
      }
      if (f.out) gl.deleteFramebuffer(f.out);
      f.targets.length = 0;
      backend.ctx.texture = null;
      stage.requestRender();
    };
  };
  hosts.set(backend, join);
  return join;
}

/** Adds `Backdrop`: boxes drawn as a blurred, tinted copy of what is behind them; their `color` where the GPU cannot. */
export const backdrop: HostAdapterExtension = (adapter) => {
  function Backdrop(props: HostBackdropProps): Element {
    const stage = getRenderer() as unknown as Stage | undefined;
    const backend = stage?.backend as Backend | undefined;
    const rest = omit(props, "blur", "tint", "enabled", "onActive", "color");
    const native = toNodeProps(rest as BoxProps);
    // The Canvas2D build, or no stage: its color.
    if (!stage || !backend?.ctx?.gl || typeof backend.draw !== "function") {
      onSettled(() => void props.onActive?.(false, "unsupported"));
      return untrack(() => <view {...native} color={props.color as NodeProps["color"]} />);
    }
    const [shown, setShown] = createSignal<Handle | null>(null, { ownedWrite: true });
    const [fallback, setFallback] = createSignal<BackdropFallback | null>(null, { ownedWrite: true });
    const frost: Frost = {
      node: undefined,
      handle: null,
      blur: untrack(() => props.blur),
      tint: untrack(() => rgba(props.tint)),
      enabled: untrack(() => props.enabled !== false),
      fallback: null,
      seen: -1,
      probes: 0,
      probeMs: Infinity,
      targets: [],
      out: null,
      outSize: "",
      fail(reason) {
        if (frost.fallback) return;
        frost.fallback = reason;
        microtask(() => setFallback(reason));
      },
    };
    // Its own texture, kept out of the atlas and the renderer's cleanup; the blur is drawn into it.
    const pixels = document.createElement("canvas");
    pixels.width = pixels.height = 2;
    const handle = stage.createTexture("ImageTexture", { src: () => pixels, maxRetryCount: 0 });
    handle.preventCleanup = true;
    handle.on("loaded", () => {
      frost.handle = handle;
      setShown(handle);
    });
    const leave = hostOf(stage, backend)(frost);
    onCleanup(leave);
    createRenderEffect(
      () => [props.blur, props.tint, props.enabled !== false] as const,
      ([b, t, on]) => {
        frost.blur = b;
        frost.tint = rgba(t);
        frost.enabled = on;
        frost.seen = -1;
        stage.requestRender();
      },
    );
    const active = () => !!shown() && props.enabled !== false && !fallback();
    let said: boolean | null = null;
    let gone = false;
    onCleanup(() => void (gone = true));
    createRenderEffect(
      () => [props.enabled !== false && !fallback(), fallback()] as const,
      ([on, why]) => {
        if (on === said) return;
        said = on;
        // Told after the effects, so the app may write its own state in onActive.
        microtask(() => gone || props.onActive?.(on, why));
      },
    );
    return untrack(() => (
      <view
        {...native}
        ref={(n: ElementNode) => void (frost.node = n)}
        // The texture loads once a node draws it: until then it draws white, tinted the box's color.
        texture={(props.enabled !== false && !fallback() ? handle : null) as NodeProps["texture"]}
        // White keeps the blur's own colors; without it, the box's color.
        color={(active() ? "#ffffffff" : props.color) as NodeProps["color"]}
      />
    ));
  }
  return { ...adapter, Backdrop };
};
