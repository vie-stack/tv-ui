// Gesture debug: what the fingers, the lists and the gesture extensions are doing now, written over the
// page, for a phone in someone's hand where a swipe does not do what it should: a screenshot of it says which
// layer took the press, which list it drags and which way, what still glides, and the last events the browser
// sent. Opt-in and for looking only: it changes nothing the app does, and takes no press itself. It watches
// from the outside (it wraps the layers the other extensions add), so none of them carries a line for it: load
// it with `import()` when asked for, and give it FIRST, before `scroll`, `dragScroll`, `touch` and the rest:
// `render(app, renderer, { extensions: [gestureDebug(), scroll, dragScroll, touch] })`, from
// `@tv-ui/adapter-viestack/gesture-debug`.
import type { Node } from "@js-stack/renderer";
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf, metas, onPointer, type PointerLayer, type StagePoint } from "./kit";

/** How the `gestureDebug` extension shows the state. */
export interface GestureDebugOptions {
  /** How many of the last events it lists. Default 30. */
  events?: number;
  /** A line of the app's own at the top (its version, its build). */
  note?: string;
}

/** The layers' names by their `order` (the lowest hears a press first). */
const NAMES: Record<number, string> = {
  0: "touch",
  1: "glide-stop",
  5: "overlay",
  10: "bar/gesture-target",
  15: "pointer-target",
  18.8: "pull",
  18.9: "overscroll",
  19: "drag",
  19.5: "press-look",
  20: "control",
  29.8: "pull",
  29.9: "overscroll",
  30: "drag",
};
/** A list that moved this short a time ago (in milliseconds) is one that moves now. */
const RECENT = 200;
/** A frame this late (in milliseconds) is listed: the page stood still, whatever the finger did. */
const STALL = 100;
const TYPES = ["pointerdown", "pointermove", "pointerup", "pointercancel", "gotpointercapture", "lostpointercapture", "touchstart", "touchmove", "touchend", "touchcancel", "gesturestart", "contextmenu", "blur", "pagehide", "pageshow"];

/** Writes the gestures' state and the last events over the page (see the module's comment). */
export function gestureDebug(options: GestureDebugOptions = {}): HostAdapterExtension {
  const most = options.events ?? 30;
  return (adapter) => {
    const k = internalOf(adapter);
    // The layer whose handler runs now, and the one that took the last press and the last move.
    let running = "";
    let press = "-";
    let move = "-";
    let took = "";
    // The axis of the first list the press moved.
    let lock = "-";
    let pressed = false;
    const loops = new Map<object, string>();
    const moved = new Map<Node, { at: number; from: number; to: number; steps: number; by: string }>();

    const addLayer = k.addLayer;
    const watch = <K extends "down" | "move" | "up">(layer: PointerLayer, kind: K, name: string): Partial<PointerLayer> => {
      const own = layer[kind] as ((p: StagePoint, canceled?: boolean) => boolean | void) | undefined;
      if (!own) return {};
      return {
        [kind](p: StagePoint, canceled?: boolean) {
          const outer = running;
          running = `${name}.${kind}`;
          try {
            const taken = own.call(layer, p, canceled as boolean);
            if (taken === true) took = name;
            return taken;
          } finally {
            running = outer;
          }
        },
      };
    };
    k.addLayer = (layer) => {
      const name = NAMES[layer.order] ?? `layer ${layer.order}`;
      return addLayer(Object.assign(Object.create(layer) as PointerLayer, { order: layer.order, multi: layer.multi }, watch(layer, "down", name), watch(layer, "move", name), watch(layer, "up", name)));
    };
    // The core's own presses (20) came before this: what reaches 19.9 and not 20.1 is a control's.
    let reached = 0;
    const reach = (at: number) => () => void (reached = at);
    addLayer({ order: 19.9, down: reach(1), move: reach(1) });
    addLayer({ order: 20.1, down: reach(2), move: reach(2) });

    const frames = k.frames;
    k.frames = (callback) => {
      const loop = {};
      const by = running || "scroll";
      const stop = frames((time) => {
        const outer = running;
        running = by;
        try {
          callback(time);
        } finally {
          running = outer;
        }
      });
      loops.set(loop, by);
      return () => {
        loops.delete(loop);
        stop();
      };
    };
    const setOffset = k.setOffset;
    k.setOffset = (list, offset, animated) => {
      const now = performance.now();
      const was = moved.get(list);
      const from = metas.get(list)?.offset ?? 0;
      if (from !== offset) {
        moved.set(list, was && now - was.at < RECENT ? { ...was, at: now, to: offset, steps: was.steps + 1 } : { at: now, from, to: offset, steps: 1, by: running || "focus" });
        if (pressed && lock === "-") lock = metas.get(list)?.vertical ? "vertical" : "horizontal";
      }
      setOffset(list, offset, animated);
    };

    onPointer(k, () => {
      if (typeof document === "undefined" || typeof window.addEventListener !== "function") return;
      const canvas = k.stage.canvas as HTMLCanvasElement | undefined;
      const began = performance.now();
      const events: { type: string; id: string; text: string; time: number; times: number }[] = [];
      const fingers = new Map<number, string>();
      const captured = new Set<number>();
      const log = (type: string, id: string, text: string) => {
        // A swipe's moves are one line, the last one's place and how many, though the pointer's, the touches' and another
        // finger's take turns: the lines before are looked through while they are moves too.
        const run = /move|resize|scroll/;
        for (let i = events.length - 1; run.test(type) && i >= 0 && run.test(events[i]!.type); i--) {
          const was = events[i]!;
          if (was.type === type && was.id === id) return void Object.assign(was, { text, times: was.times + 1, time: performance.now() });
        }
        events.push({ type, id, text, time: performance.now(), times: 1 });
        if (events.length > most) events.shift();
      };
      const at = (e: { clientX: number; clientY: number }) => `${Math.round(e.clientX)},${Math.round(e.clientY)}`;
      const before = (e: Event) => {
        if (e.type === "pointerdown" || e.type === "pointermove") {
          took = "";
          reached = 0;
        }
        if (e.type === "pointerdown") {
          pressed = true;
          lock = "-";
          move = "-";
        }
      };
      const after = (e: Event) => {
        const off = e.target !== canvas && e.target !== window ? ` on ${(e.target as Element).nodeName?.toLowerCase() ?? "?"}` : "";
        if ("touches" in e) {
          const t = e as TouchEvent;
          const changed = Array.from(t.changedTouches ?? [], (c) => at(c)).join(" ");
          return log(e.type, String(t.touches?.length ?? "?"), `${changed}${e.cancelable ? "" : " not cancelable"}${off}`);
        }
        if (!("pointerId" in e)) return log(e.type, "", off);
        const p = e as PointerEvent;
        const who = took || (reached === 1 ? "control" : "-");
        if (e.type === "pointerdown") {
          fingers.set(p.pointerId, at(p));
          press = who;
        } else if (e.type === "pointermove") {
          if (fingers.has(p.pointerId)) {
            fingers.set(p.pointerId, at(p));
            move = who;
          }
        } else if (e.type === "pointerup" || e.type === "pointercancel") {
          fingers.delete(p.pointerId);
          pressed = fingers.size > 0;
        } else if (e.type === "gotpointercapture") captured.add(p.pointerId);
        else if (e.type === "lostpointercapture") captured.delete(p.pointerId);
        const taken = /down|move$/.test(e.type) ? ` > ${who}` : "";
        log(e.type, `${p.pointerId}${p.isPrimary ? "*" : ""}`, `${at(p)}${taken}${off}`);
      };

      const box = document.createElement("pre");
      box.setAttribute("data-gesture-debug", "");
      Object.assign(box.style, {
        position: "fixed",
        left: "0",
        top: "0",
        margin: "0",
        padding: "4px",
        maxWidth: "100%",
        boxSizing: "border-box",
        overflow: "hidden",
        whiteSpace: "pre-wrap",
        font: "9px/11px ui-monospace, Menlo, monospace",
        color: "#ffffff",
        background: "rgba(0, 0, 0, 0.62)",
        pointerEvents: "none",
        zIndex: "2147483647",
      });
      document.body.appendChild(box);

      const nameOf = (n: Node) => {
        const m = metas.get(n);
        return `${m?.vertical ? "V" : "H"} ${Math.round(n._w)}x${Math.round(n._h)}`;
      };
      const draw = (now: number) => {
        const moving: string[] = [];
        moved.forEach((m, list) => {
          if (now - m.at >= RECENT) return void moved.delete(list);
          moving.push(`${nameOf(list)} @${Math.round(m.to)} (${Math.round((m.to - m.from) / m.steps)}/step, ${m.by})`);
        });
        const view = window.visualViewport;
        const running = Array.from(loops.values());
        const glides = running.filter((by) => /^drag\.(up|down)$/.test(by));
        const rest = running.filter((by) => !/^drag\.(up|down)$/.test(by));
        const lines = [
          `${options.note ?? ""} ${window.innerWidth}x${window.innerHeight} view ${view ? `${Math.round(view.height)}+${Math.round(view.offsetTop)}` : "-"} stage ${Math.round(k.stage.width)}x${Math.round(k.stage.height)}`.trim(),
          `fingers  ${Array.from(fingers, ([id, p]) => `${id}@${p}`).join("  ") || "none"}   captured ${Array.from(captured).join(",") || "none"}`,
          `owner    press ${press}   move ${move}   lock ${lock}`,
          `glide    ${glides.length || "none"}   loops ${rest.join(" ") || "none"}`,
          `moving   ${moving.join("\n         ") || "none"}`,
          `overlays ${k.overlayRoot.children.map((o) => `${Math.round(o._w)}x${Math.round(o._h)}${metas.get(o)?.props.inert ? " inert" : ""}`).join("  ") || "none"}`,
          ...events.map((e) => `${((e.time - began) / 1000).toFixed(2)} ${e.type.replace("pointer", "p.").replace("touch", "t.")} ${e.id}${e.times > 1 ? ` x${e.times}` : ""} ${e.text}`),
        ];
        const text = lines.join("\n");
        if (box.textContent !== text) box.textContent = text;
      };
      // Its own clock: it goes on where the stage draws no frame, and tells the frames that came late.
      let last = 0;
      let frame = requestAnimationFrame(function tick(now) {
        if (last && now - last > STALL && !document.hidden) log("stall", "", `${Math.round(now - last)} ms with no frame`);
        last = now;
        draw(performance.now());
        frame = requestAnimationFrame(tick);
      });

      const capture = { capture: true, passive: true };
      const view = window.visualViewport;
      const onView = (e: Event) => log(`view ${e.type}`, "", `${Math.round(view!.width)}x${Math.round(view!.height)}+${Math.round(view!.offsetTop)}`);
      window.addEventListener("pointerdown", before, capture);
      window.addEventListener("pointermove", before, capture);
      for (const type of TYPES) window.addEventListener(type, after, { passive: true });
      view?.addEventListener("resize", onView);
      view?.addEventListener("scroll", onView);
      return () => {
        cancelAnimationFrame(frame);
        box.remove();
        window.removeEventListener("pointerdown", before, capture);
        window.removeEventListener("pointermove", before, capture);
        for (const type of TYPES) window.removeEventListener(type, after);
        view?.removeEventListener("resize", onView);
        view?.removeEventListener("scroll", onView);
      };
    });
    return adapter;
  };
}
