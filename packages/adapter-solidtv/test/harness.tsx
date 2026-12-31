// Test harness for the adapter. `host` renders kit components with the solidtv adapter and returns
// the ElementNode they made. `mountWithPointer`, for pointer input, runs the real pointer (through usePointer) and the focus
// manager against a stubbed window and document, on a tree laid out here instead of by a renderer.
import { vi } from "vitest";
import { children, createComponent, createRenderEffect, createRoot, flush, type Element } from "solid-js";
import { Config, ElementNode, activeElement, getRenderer, setActiveElement, type KeyEventTarget } from "@solidtv/solid";
import { useFocusManager } from "@solidtv/solid/primitives";
import { HostProvider, type HostAdapter, type PointerOptions } from "@tv-ui/base";
import { solidtv } from "../src";

/** The keyboard's modifiers a key event carries. */
type KeyModifiers = { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; shiftKey?: boolean };

class KeyboardEventStub extends Event {
  key: string;
  keyCode: number;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  constructor(type: string, init: { key?: string; keyCode?: number } & KeyModifiers & EventInit = {}) {
    super(type, init);
    this.key = init.key ?? "";
    this.keyCode = init.keyCode ?? 0;
    this.ctrlKey = !!init.ctrlKey;
    this.metaKey = !!init.metaKey;
    this.altKey = !!init.altKey;
    this.shiftKey = !!init.shiftKey;
  }
}

const stage = { root: { w: 1920, h: 1080 } };

/** Sets absolute positions the way a layout pass would: flex children in a line, others at their x/y. */
export function layout(node: ElementNode, absX: number, absY: number): void {
  node.rendered = true;
  // A list scrolling into place reads the stage size and asks the renderer node for an animation.
  // measure: a text whose content changes in a flex parent is measured after the change; its font is
  // always ready here, and a line is half the font size per character wide and its line height tall.
  const lng = node.lng as unknown as Record<string, unknown>;
  const measure = () => {
    if (typeof node.text === "string" && lng.w === undefined && lng.h === undefined) {
      const size = Number(node.fontSize ?? 30);
      Object.assign(lng, { w: [...node.text].length * size * 0.5, h: node.lineHeight !== undefined ? Number(node.lineHeight) : Math.round(size * 1.2) });
    }
    return true;
  };
  Object.assign(node.lng, { absX, absY, stage, animate: () => ({ start() {}, stop() {} }), insertBefore() {}, destroy() {}, measure });
  if (typeof node.text === "string" && !node.width) {
    measure();
    if (typeof lng.w === "number") {
      node.width = node.contain === "width" && node.maxWidth ? node.maxWidth : lng.w;
      node.height = lng.h as number;
    }
  }
  const vertical = node.flexDirection === "column";
  const pad = node.padding;
  const padTop = typeof pad === "number" ? pad : Array.isArray(pad) ? (pad[0] ?? 0) : 0;
  const padRight = typeof pad === "number" ? pad : Array.isArray(pad) ? (pad[1] ?? pad[0] ?? 0) : 0;
  const padBottom = typeof pad === "number" ? pad : Array.isArray(pad) ? (pad[2] ?? pad[0] ?? 0) : 0;
  const padLeft = typeof pad === "number" ? pad : Array.isArray(pad) ? (pad[3] ?? pad[1] ?? pad[0] ?? 0) : 0;
  let offset = vertical ? padTop : padLeft;
  const crossStart = vertical ? padLeft : padTop;
  const crossBox = (vertical ? node.width : node.height) - (vertical ? padLeft + padRight : padTop + padBottom);
  // A child with `flexGrow` takes its share of the line's free space, as the renderer's flex does.
  const main = vertical ? node.height : node.width;
  const kids = node.children.filter((c): c is ElementNode => c instanceof ElementNode);
  const growth = node.display === "flex" ? kids.reduce((sum, c) => sum + (Number(c.flexGrow) || 0), 0) : 0;
  if (growth > 0 && main > 0) {
    const used = kids.reduce((sum, c) => sum + (Number(c.flexGrow) ? 0 : ((vertical ? c.height : c.width) || 0)), 0) + (node.gap ?? 0) * Math.max(0, kids.length - 1);
    const free = Math.max(0, main - (vertical ? padTop + padBottom : padLeft + padRight) - used);
    for (const c of kids) {
      const g = Number(c.flexGrow) || 0;
      if (g > 0) {
        if (vertical) c.height = (free * g) / growth;
        else c.width = (free * g) / growth;
      }
    }
  }
  // The line's free space goes before, around or between the children as `justifyContent` says, as
  // the renderer's flex places them (a line with a growing child has none left).
  let between = 0;
  if (node.display === "flex" && growth === 0 && main > 0 && node.justifyContent && node.justifyContent !== "flexStart") {
    const used = kids.reduce((sum, c) => sum + ((vertical ? c.height : c.width) || 0), 0) + (node.gap ?? 0) * Math.max(0, kids.length - 1);
    const free = Math.max(0, main - (vertical ? padTop + padBottom : padLeft + padRight) - used);
    if (node.justifyContent === "flexEnd") offset += free;
    else if (node.justifyContent === "center") offset += free / 2;
    else if (node.justifyContent === "spaceBetween" && kids.length > 1) between = free / (kids.length - 1);
  }
  for (const child of node.children) {
    if (!(child instanceof ElementNode)) continue;
    if (node.display === "flex") {
      if (typeof child.text === "string" && !child.width) {
        const size = Number(child.fontSize ?? 30);
        child.width = child.contain === "width" && child.maxWidth ? child.maxWidth : [...child.text].length * size * 0.5;
        child.height = child.lineHeight !== undefined ? Number(child.lineHeight) : Math.round(size * 1.2);
      }
      const cross =
        node.alignItems === "center" && crossBox > 0 ? crossStart + (crossBox - (vertical ? child.width : child.height)) / 2 : crossStart;
      layout(child, absX + (vertical ? cross : offset), absY + (vertical ? offset : cross));
      offset += ((vertical ? child.height : child.width) || 0) + (node.gap ?? 0) + between;
    } else layout(child, absX + (child.x ?? 0), absY + (child.y ?? 0));
  }
  // A list given more children than it was laid out with is as long as they are, its end padding after
  // them, as the renderer's flex sizes it again: here there is no renderer to ask for one.
  const last = kids[kids.length - 1];
  const end = last ? (last.x ?? 0) + (last.width || 0) : 0;
  if (!vertical && (node as { scrollToIndex?: unknown }).scrollToIndex !== undefined && node.flexBoundary !== "fixed" && node.width > 0 && end > node.width) node.width = end + padRight;
}

// There is no renderer here: a node added after the first layout (a selection's highlight, say)
// is laid out where it sits instead of asking a renderer for its node.
const render = ElementNode.prototype.render;
ElementNode.prototype.render = function (this: ElementNode, topNode?: boolean) {
  if (getRenderer()) return render.call(this, topNode);
  const parent = this.parent;
  if (!parent?.rendered || this.rendered) return;
  layout(this, ((parent.lng.absX as number) || 0) + (this.x ?? 0), ((parent.lng.absY as number) || 0) + (this.y ?? 0));
};

/**
 * Stamps an event with the time it was made (`timeStamp`, on the page's clock, `performance.now`: the
 * frames' in the tests), as a browser does: `time`, else now.
 */
const stamped = <E extends Event>(e: E, time?: number): E => Object.defineProperty(e, "timeStamp", { value: time ?? performance.now() });

const at = (type: string, x: number, y: number, extra: object = {}, time?: number) =>
  stamped(Object.assign(new Event(type, { cancelable: true }), { pageX: x, pageY: y, clientX: x, clientY: y, button: 0, detail: 1 }, extra), time);

/** The fingers on the screen, by identifier: what a touch event's `touches` lists. */
const fingers = new Map<number, { identifier: number; clientX: number; clientY: number; pageX: number; pageY: number }>();
/** Whether two fingers were down at once since the screen was last bare: a browser then sends no tap's mouse events or click. */
let several = false;

/** A touch event of finger `id` (1 by default) at (x, y), made at `time`; `touches` holds every finger still down. */
const touchAt = (type: string, x: number, y: number, id = 1, time?: number) => {
  const touch = { identifier: id, clientX: x, clientY: y, pageX: x, pageY: y };
  const lifted = type === "touchend" || type === "touchcancel";
  if (lifted) fingers.delete(id);
  else fingers.set(id, touch);
  if (fingers.size > 1) several = true;
  return stamped(Object.assign(new Event(type, { cancelable: true }), { touches: [...fingers.values()], changedTouches: [touch] }), time);
};

/**
 * Renders `app` under the solidtv adapter (call it inside a root) and returns what it rendered.
 * The provider renders its children in a lazy memo; a renderer's insert observes it, and so does
 * the effect here, or Solid 2 would not update what is inside.
 */
function withHost(app: () => Element, adapter: HostAdapter = solidtv): unknown {
  const resolved = children(() =>
    createComponent(HostProvider, {
      adapter,
      get children() {
        return app();
      },
    }),
  );
  createRenderEffect(resolved, () => {});
  return resolved();
}

/**
 * Renders `app` under the solidtv adapter, in a root of its own, and returns its ElementNode. With
 * `adapter` (the adapter with extensions added, as an app's `createRendererWith`), that adapter.
 */
export function host(app: () => Element, adapter: HostAdapter = solidtv): ElementNode {
  return hostRoot(app, adapter).node;
}

/** {@link host}, with the root's `dispose`: what the app started (timers, overlays) stops with it. */
export function hostRoot(app: () => Element, adapter: HostAdapter = solidtv): { node: ElementNode; dispose: () => void } {
  return createRoot((dispose) => ({ node: withHost(app, adapter) as ElementNode, dispose }));
}

/**
 * Has `target` call its capturing listeners before the others, as a page's window does for an event of its
 * canvas: node's EventTarget has no phases, and calls them in the order they were added.
 */
function captureFirst<T extends EventTarget>(target: T): T {
  type Listener = Parameters<EventTarget["addEventListener"]>;
  const bubbling = new Set<Listener>();
  const add = target.addEventListener.bind(target);
  const remove = target.removeEventListener.bind(target);
  const captures = (options: Listener[2]) => (typeof options === "object" ? options?.capture === true : options === true);
  target.addEventListener = (...listener: Listener) => {
    const [type, , options] = listener;
    add(...listener);
    if (!captures(options)) return void bubbling.add(listener);
    for (const later of bubbling) {
      if (later[0] !== type) continue;
      remove(later[0], later[1], later[2]);
      add(...later);
    }
  };
  target.removeEventListener = (type, fn, options) => {
    if (!captures(options)) for (const l of bubbling) if (l[0] === type && l[1] === fn) bubbling.delete(l);
    remove(type, fn, options);
  };
  return target;
}

/**
 * Mounts `app` with the focus manager and `usePointer`, and returns ways to drive the pointer. With
 * `adapter` (the adapter with extensions added), that adapter's pointer and services.
 */
export function mountWithPointer(app: () => Element, options: Omit<PointerOptions, "root"> = {}, adapter: HostAdapter = solidtv) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  // The window stands in for the app's canvas too: mouse events carry it as their target, and the
  // pointer sets its cursor.
  const win = Object.assign(captureFirst(new EventTarget()), { tagName: "CANVAS", style: { cursor: "" } as Record<string, string> });
  const doc = new EventTarget() as EventTarget & { body: EventTarget };
  doc.body = doc; // keys useMouse sends to document.body reach the focus manager on document
  // The page's window, whose capturing key listeners (the app's own, such as the focus keeper's) hear a key first.
  (doc as EventTarget & { defaultView?: EventTarget }).defaultView = win;
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", doc);
  vi.stubGlobal("KeyboardEvent", KeyboardEventStub);

  // Transitions jump to their end values: the stubbed renderer nodes run no animations.
  const animations = Config.animationsEnabled;
  Config.animationsEnabled = false;

  fingers.clear();
  several = false;
  // A new app starts with nothing focused, as a page that has just loaded: not the last test's node.
  setActiveElement(undefined);
  let dispose!: () => void;
  const root = createRoot((d) => {
    dispose = d;
    useFocusManager(undefined, doc as unknown as KeyEventTarget);
    const node = withHost(app, adapter) as unknown as ElementNode;
    adapter.usePointer({ ...options, root: node });
    return node;
  });
  flush(); // lets components that fill in their children in an effect (the virtual lists) do so
  layout(root, 0, 0);

  const settle = () => vi.advanceTimersByTimeAsync(600);
  return {
    root,
    /** The canvas's cursor, as the pointer last set it ("" for the page's own). */
    cursor: () => win.style.cursor,
    /** The stubbed window and document the pointer and the focus manager listen on. */
    window: win,
    document: doc,
    active: () => activeElement(),
    /** Moves the pointer to (x, y) and waits out the hover throttle. */
    move: async (x: number, y: number) => {
      win.dispatchEvent(at("mousemove", x, y));
      await settle();
    },
    /** A mouse click: press, release and the click event, as a browser sends them. */
    click: async (x: number, y: number, extra: { detail?: number; shiftKey?: boolean } = {}) => {
      win.dispatchEvent(at("mousedown", x, y, extra));
      win.dispatchEvent(at("mouseup", x, y, extra));
      win.dispatchEvent(at("click", x, y, extra));
      await settle();
    },
    /** A mouse button goes down at (x, y). Returns the event, to read `defaultPrevented`. */
    mouseDown: (x: number, y: number, extra: { detail?: number; shiftKey?: boolean } = {}, time?: number) => {
      const e = at("mousedown", x, y, extra, time);
      win.dispatchEvent(e);
      flush();
      return e;
    },
    mouseMove: (x: number, y: number, time?: number) => {
      const e = at("mousemove", x, y, {}, time);
      win.dispatchEvent(e);
      flush();
      return e;
    },
    /** Releases the mouse button, and sends the click that follows. */
    mouseUp: async (x: number, y: number, time?: number) => {
      win.dispatchEvent(at("mouseup", x, y, {}, time));
      win.dispatchEvent(at("click", x, y));
      await settle();
    },
    /** A right click at (x, y): the `contextmenu` event a browser sends. Returns it, to read `defaultPrevented`. */
    contextMenu: (x: number, y: number) => {
      const e = at("contextmenu", x, y, { button: 2 });
      win.dispatchEvent(e);
      flush();
      return e;
    },
    /** The pointer leaves the page. */
    mouseOut: () => {
      win.dispatchEvent(Object.assign(new Event("mouseout"), { relatedTarget: null }));
      flush();
    },
    /** A finger touches (x, y). Returns the event. */
    touchStart: (x: number, y: number, finger?: number, time?: number) => {
      const e = touchAt("touchstart", x, y, finger, time);
      win.dispatchEvent(e);
      flush();
      return e;
    },
    /** The finger moves to (x, y). Returns the event, to read `defaultPrevented` (no page scroll). */
    touchMove: (x: number, y: number, finger?: number, time?: number) => {
      const e = touchAt("touchmove", x, y, finger, time);
      win.dispatchEvent(e);
      flush();
      return e;
    },
    /** The finger lifts at (x, y). Returns the event. */
    touchEnd: (x: number, y: number, finger?: number) => {
      const e = touchAt("touchend", x, y, finger);
      win.dispatchEvent(e);
      flush();
      return e;
    },
    /** The browser cancels the finger's touch at (x, y). Returns the event. */
    touchCancel: (x: number, y: number, finger?: number) => {
      const e = touchAt("touchcancel", x, y, finger);
      win.dispatchEvent(e);
      flush();
      return e;
    },
    /** The finger lifts, and an app's own handler keeps the touchend from the adapter: the browser forgets it. */
    touchLost: (finger: number) => {
      fingers.delete(finger);
    },
    /**
     * A finger lifts at (x, y), and the browser follows a tap with the mouse events it makes up
     * (move, down, up, click) unless the touchend was prevented. Returns the touchend.
     */
    tapEnd: async (x: number, y: number, finger?: number, time?: number, ms = 600) => {
      const e = touchAt("touchend", x, y, finger, time);
      win.dispatchEvent(e);
      flush();
      const tap = !several;
      if (fingers.size === 0) several = false;
      if (!e.defaultPrevented && tap) for (const type of ["mousemove", "mousedown", "mouseup", "click"]) win.dispatchEvent(at(type, x, y));
      await vi.advanceTimersByTimeAsync(ms);
      return e;
    },
    /** Lets `ms` pass on the fake clock (a long press). */
    wait: async (ms: number) => void (await vi.advanceTimersByTimeAsync(ms)),
    wheel: async (deltaX: number, deltaY: number) => {
      win.dispatchEvent(Object.assign(new Event("wheel"), { deltaX, deltaY }));
      await settle();
    },
    /** Presses and releases a remote key, through the focus manager. */
    key: async (key: string, keyCode: number, modifiers: KeyModifiers = {}) => {
      // A key from the remote, as the browser marks it (the wheel's synthetic arrows are not).
      doc.dispatchEvent(Object.defineProperty(new KeyboardEventStub("keydown", { key, keyCode, ...modifiers }), "isTrusted", { value: true }));
      doc.dispatchEvent(new KeyboardEventStub("keyup", { key, keyCode, ...modifiers }));
      await settle();
    },
    focus: async (node: ElementNode) => {
      node.setFocus();
      await settle();
    },
    cleanup: () => {
      dispose();
      Config.animationsEnabled = animations;
      vi.useRealTimers();
      vi.unstubAllGlobals();
    },
  };
}
