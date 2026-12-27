// What the adapter's core (./adapter) shares with its opt-in extensions (./scroll, ./image, …): the
// kit's meta of each node, the node classes, and the internal API an extension reaches through the
// adapter it is handed. Not a public entry: an app imports the extensions, never this module.
import { createContext, onCleanup, runWithOwner, type Accessor, type Element } from "solid-js";
import { Node, runLayout, type Renderer } from "@js-stack/renderer";
import type { Animator, SpringOptions } from "@js-stack/renderer/animation";
import type { HostKeyEvent, BoxProps, BoxStyle, HostAdapter, HostAdapterExtension, HostPointerEvent, HostPointerType, PointerOptions, TargetFilter } from "@tv-ui/base";
import type { Orientation } from "@tv-ui/core";
import { globalScope, microtask } from "@tv-ui/core";

/** What the adapter needs of a renderer: a {@link Renderer}, or a stand-in with these (tests run without WebGL). */
export type Stage = Pick<Renderer, "root" | "width" | "height" | "measureText" | "addTicker" | "onFrame" | "requestFrame"> & {
  readonly canvas?: HTMLCanvasElement;
  /** Device pixels per stage pixel (the renderer's); a stage without one reads the window's `devicePixelRatio`. */
  readonly ratio?: number;
};

export interface VieStackOptions {
  /** The font of a Text without one, and of `measureText`. Default `sans-serif` at 30. */
  fontFamily?: string;
  fontSize?: number;
  /** Speaks `announce` messages and focused labels with the browser's speech synthesis. Default `false`. */
  announcer?: boolean;
  /** Animates `transition`s and list scrolls with @js-stack/renderer/animation. Default `true`. */
  animate?: boolean;
  /** How long a list scrolls to its focused child, in ms. Default 250. */
  scrollDuration?: number;
  /**
   * The adapter's opt-in extensions, each from its own module, applied in order:
   * `render(app, renderer, { extensions: [overlay, focusScope, scroll, dragScroll] })`. An app that
   * uses none pays for none. Read by {@link render}.
   */
  extensions?: HostAdapterExtension[];
  /**
   * Ignores document `keydown` events whose DOM target matches this filter (e.g. an embedded DOM
   * code editor overlaid on the page). Read by {@link render}. Default off.
   */
  ignoreTarget?: TargetFilter;
}

export type Kind = "box" | "text" | "focusable" | "list" | "scope" | "overlay" | "image";

/** A virtual list's window: the item its first made child shows, and how many items there are. */
export interface VirtualWindow {
  start(): number;
  /** How long the items before the first one made are, which stand as room only. */
  lead(): number;
  count(): number;
  /** Makes item `index` (and those around it); returns its child once made. */
  show(index: number): Node | undefined;
}

export interface Meta {
  kind: Kind;
  props: Record<string, any>;
  focused: Accessor<boolean>;
  setFocused(on: boolean): void;
  hovered: Accessor<boolean>;
  setHovered(on: boolean): void;
  /** Whether a press is on it (the `$active` state); a focusable's only. */
  pressedOn?: Accessor<boolean>;
  setPressedOn?(on: boolean): void;
  /** A list: the node its children are in, the selected child, its scroll and its axis. */
  content?: Node;
  selected: number;
  /** Where the list's scroll is going: how far its content moves back from its start. */
  offset: number;
  vertical: boolean;
  /** Whether the kit gave the box a width or a height (a list without one takes its content's). */
  userW: boolean;
  userH: boolean;
  /** A list's content took a new size. */
  resized?(): void;
  /** A virtual list's window over its items. */
  virtual?: VirtualWindow;
  /** Takes the list's own padding (a virtual list adds the space of the items it has not made). */
  pad?(padding: [number, number, number, number]): void;
  /**
   * A plain box with a `src` (@solidtv/solid's image props): its `color` is the image's tint, as under
   * @solidtv/solid, so it draws no fill, before the image arrives or after. `fill` keeps the kit's
   * color for when the `src` goes.
   */
  picture?: boolean;
  fill?: string;
}

export const metas = new WeakMap<Node, Meta>();
/** The kit's meta of a node, for tests and probes. */
export const metaOf = (node: Node) => metas.get(node);
/** The kit children of a node: a list's are in its content node. */
export const kitChildren = (node: Node): Node[] => (metas.get(node)?.content ?? node).children;

/** The states a focusable with `forwardStates` hands the boxes inside it. */
export const Forward = createContext<{ focused: Accessor<boolean>; hovered: Accessor<boolean>; active: Accessor<boolean> } | null>(null);

export const isDisabled = (m: Meta) => !!m.props.disabled || !!m.props.states?.$disabled;
// App callbacks run with no owner, as an ordinary event handler does: Solid 2 refuses signal writes under one.
export const call = <T>(fn: () => T): T => runWithOwner(null, fn) as T;

/** The top of each renderer's tree, by the owner its nodes have. The adapter sets it. */
export const roots = new WeakMap<object, Node>();

/**
 * The renderers whose rows and columns are to be laid out before their next frame. All of them: with the last one alone
 * kept, two stages on a page asked for each other's layout again and again, and the page stood still.
 */
const waiting = new Set<object>();

/**
 * Lays the tree `node` is in out once the update is in, to the outermost box: each pass of a layout tells one more box
 * around the one that changed, and the renderer's frame stops after 4 and forgets the rest, so a dialog's panel, a
 * dozen boxes around its content, kept its height as a part of the content came or went. A list's content asks for it
 * as a box does: asked for by the boxes around it alone, inside that frame, it came too late.
 */
function layOut(node: Node): void {
  const owner = node.owner;
  const root = owner && roots.get(owner);
  if (!root || waiting.has(owner)) return;
  waiting.add(owner);
  microtask(() => {
    runLayout(root, 64);
    waiting.delete(owner);
  });
}

/**
 * A list's content: a row or column the renderer lays out. A list given no size takes its
 * content's, so the content tells its list each size it takes.
 */
export class ListContent extends Node {
  override setSize(w: number, h: number): void {
    const changed = w !== this._w || h !== this._h;
    super.setSize(w, h);
    const outer = this.parent;
    const m = outer && metas.get(outer);
    if (!outer || !m) return;
    outer.setSize(m.userW ? outer._w : w, m.userH ? outer._h : h);
    if (changed) m.resized?.();
  }
  override markLayout(): void {
    super.markLayout();
    layOut(this);
  }
}

/** Where a node starts in its parent's space: where its parent's row or column puts it (`_lx`, `_ly`) plus its own `x`, `y`. */
export const startOf = (n: Node, vertical: boolean) => (vertical ? n._y + n._ly : n._x + n._lx);

/**
 * A node the kit made. The renderer's row or column puts a child at `_lx`/`_ly` and adds the
 * child's own `x`/`y` to it. The kit's contract keeps a box's own offset across the line only (a box
 * in a column keeps its `x`, one in a row its `y`); along the line the line alone places it. So the
 * kit's `x` and `y` are kept in `kitX`/`kitY`, and the node's own are set from them for its parent.
 */
export class KitNode extends Node {
  declare kitX: number;
  declare kitY: number;
  /** An outer ring (a border with an `offset`), and the node that draws it outside this one's box. */
  declare outer: BoxStyle["border"] | null;
  declare ring: Node | null;
  constructor() {
    super();
    this.kitX = this.kitY = 0;
    this.outer = this.ring = null;
  }
  /**
   * Draws a border: inside the box (the renderer's own), or outside it as a ring. The renderer
   * draws borders inside only, so an outer one is a child node outside the layout (`absolute`),
   * its own border drawn inside its box, which reaches `offset + width` past this node's edge. It is
   * not one of Solid's children (they are kept in the binding's own list), so JSX never moves it.
   */
  setBorder(border: BoxStyle["border"] | null): void {
    const outer = border?.offset !== undefined;
    this.border = outer ? null : (border ?? null);
    this.outer = outer ? border : null;
    if (outer && !this.ring) {
      this.ring = new Node();
      this.ring.absolute = true;
    }
    this.syncRing();
  }
  syncRing(): void {
    const ring = this.ring;
    if (!ring) return;
    const b = this.outer;
    ring.hidden = !b || !b.width;
    if (!b || !b.width) return;
    if (ring.parent !== this) this.insert(ring, this.children[0]);
    const out = b.offset! + b.width;
    ring.x = ring.y = -out;
    ring.setSize(this._w + 2 * out, this._h + 2 * out);
    ring.radius = this._radius ? this._radius + out : 0;
    ring.border = { width: b.width, color: b.color };
  }
  override setSize(w: number, h: number): void {
    super.setSize(w, h);
    if (this.ring) this.syncRing();
  }
  override markLayout(): void {
    super.markLayout();
    layOut(this);
  }
  override get radius(): number {
    return this._radius;
  }
  override set radius(v: number) {
    super.radius = v;
    if (this.ring) this.syncRing();
  }
  // In a row or column the node's own offset is the kit's across the line, none along it; elsewhere
  // it is the value set (a transition sets each step).
  override get x(): number {
    return this._x;
  }
  override set x(v: number) {
    const l = this.parent?._layout;
    super.x = l === 1 ? 0 : l === 2 ? this.kitX : v;
  }
  override get y(): number {
    return this._y;
  }
  override set y(v: number) {
    const l = this.parent?._layout;
    super.y = l === 2 ? 0 : l === 1 ? this.kitY : v;
  }
  /** A row or column puts the node (or a parent stops being one): its own offset follows (see `x`, `y`). */
  override place(x: number, y: number): void {
    super.place(x, y);
    this.x = this.kitX;
    this.y = this.kitY;
  }
}

/** A pointer event at a stage point: what the input layers hear. */
export interface StagePoint {
  /** Stage pixels. */
  x: number;
  y: number;
  /** The page's (CSS) pixels: a finger's slop is counted in them. */
  clientX: number;
  clientY: number;
  /** Stage pixels per page pixel. Default 1. */
  scale?: number;
  type: HostPointerType;
  /** The browser's pointer id: tells the fingers of a pinch apart. */
  id?: number;
  /**
   * The browser's `isPrimary`: a finger that came down on a bare screen, the first of its touch. The
   * touch extension then forgets any finger whose lift it never heard (an app's own handler kept it).
   */
  primary?: boolean;
  /** Mouse button that triggered a press or release (0 primary, 1 middle, 2 secondary). */
  button?: number;
  /** Buttons held (a move with none is a hover). */
  buttons: number;
  shift: boolean;
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
  /**
   * The event's own `timeStamp` (when the browser made it, on `performance.now`'s clock in a browser
   * of today): a drag reads it through core's `eventTime`, so touches handed over late are still placed
   * by when the finger moved.
   */
  time?: number;
}

/**
 * One layer of the pointer: the core's presses and clicks are layers, and each extension adds its
 * own. A press, a move or a release goes through them by `order`, lowest first, until one returns
 * `true` (it took it). A layer with nothing to do leaves out the handler.
 */
export interface PointerLayer {
  order: number;
  /**
   * Hears every finger at once (a pinch: ./gestures). The others hear one, the one that drives (core's
   * `createFingers`, ./touch): when another takes over, the press of the one before ends for them as a cancel.
   */
  multi?: boolean;
  down?(p: StagePoint): boolean | void;
  move?(p: StagePoint): boolean | void;
  up?(p: StagePoint, canceled: boolean): boolean | void;
  /** The pointer left the stage. */
  leave?(): void;
  wheel?(p: StagePoint, e: WheelLike): boolean | void;
  /** A secondary press (a right click). True takes it: the page's own menu is not shown. */
  menu?(p: StagePoint): boolean | void;
}

/** What a wheel event carries. */
export interface WheelLike {
  deltaX: number;
  deltaY: number;
  deltaMode?: number;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  wheelDeltaX?: number;
  wheelDeltaY?: number;
  timeStamp?: number;
}

/** A key as the page hands it over: real (from the remote or a keyboard) unless `isTrusted` is false. */
export interface DomKey {
  key: string;
  isTrusted?: boolean;
  preventDefault?(): void;
}

/** The internals of one adapter, which its extensions reach through `internalOf(adapter)`. */
export interface VieStackInternal {
  stage: Stage;
  options: VieStackOptions;
  app: Node;
  overlayRoot: Node;
  /** Stage size reported by `viewport()` (reactive when `liveViewport` is installed). */
  viewport: () => { width: number; height: number };
  /** Runs layout and notifies changed `onLayout` listeners. */
  flushLayout(): void;
  // --- focus ---
  focused(): Node | null;
  /** The focused node, reactive. */
  active: Accessor<Node | null>;
  /** A press under way is no click (a drag or a swipe took it): its release presses nothing, and its `$active` look goes. */
  cancelClick(): void;
  /**
   * Set by the touch extension, which shows the press look: the transition a box's style takes this
   * run, given whether `$active` is on and its `$active` look (the keys that look set ease out as it goes).
   */
  pressMotion?(node: Node, active: boolean, look: unknown, transition: unknown): unknown;
  /**
   * Set by touch: while a finger is down, the enabled focusable under `scope` (an overlay or the app)
   * nearest the point within reach, else null (none, or a disabled one is nearest; ./touch). The
   * overlay's `layerAt` asks it.
   */
  reach?(scope: Node, x: number, y: number): Node | null;
  /** Set by touch: the control a finger's press that landed on none goes to, found as it went down (./touch). */
  near?(): Node | null;
  /** Set by the extensions: forgets the focus last given, so a layout does not reveal it again (./reveal). */
  settle?(): void;
  /**
   * Set by scroll-past-end: `list`'s geometry without the run past its end that the keys alone take.
   * The pointer's scrolling (the wheel, a drag, a glide, a bar) reads it, so it stops before (./scroll).
   */
  ownGeometry?(list: Node): ListGeometry;
  /**
   * Set by overscroll: whether `list` is past an end now (pulled, held or springing back). Its offset
   * there is no place the keys took it, so the pointer's metrics do not stretch its end to it (./scroll).
   */
  overscrolled?(list: Node): boolean;
  /** Set by spring-scroll: the spring that moves a list's `content` now, if one does (./mask-slide). */
  spring?(content: Node): SpringOptions | undefined;
  /** Set by truncate: a Text's text as it shows; with a `width` and `maxLines`, cut to its lines (./truncate). */
  cut?(text: string, props: Record<string, any>): string;
  /**
   * Set by scroll-margin: the part of a list's view (on the stage, along its axis) its focused child
   * keeps to, its margins taken off; read by focus-entry, which then lands between them.
   */
  zone?(list: Node, view: { at: number; end: number }): { at: number; end: number };
  /** Set by focus-entry: what the first key after a pointer scroll does first (./scroll). */
  keyEntry?(moved: Set<Node>, e: DomKey): boolean | void;
  /**
   * Gives `node` the focus (where `entry` lands). `reveal`: `keys` scrolls each list around it as
   * its arrows do; `show` moves a list only when it leaves the node out of view; `none` (a click)
   * moves nothing here (the `reveal` extension scrolls a list that cuts the clicked node).
   */
  focusNode(node: Node, reveal?: Reveal, instant?: boolean): boolean;
  /** Moves the focus one step along `list`, as its arrow keys do. False when it does not move. */
  moveIn(list: Node, way: "left" | "right" | "up" | "down"): boolean;
  entry(node: Node): Node | null;
  kitParent(node: Node): Node | null;
  canTakeFocus(node: Node): boolean;
  /** Whether the focus look shows (the focus-visible extension turns it off while the pointer is in use). */
  focusLook: Accessor<boolean>;
  setFocusLook(on: boolean): void;
  // --- nodes ---
  made(kind: Kind, props: Record<string, any>, node: Node): Meta;
  styleBox(node: Node, m: Meta, props: BoxProps & Record<string, any>): void;
  boxOf(kind: Kind): (props: Record<string, any>) => Element;
  // --- lists ---
  /** Where a list shows along its axis (see {@link ListGeometry}). */
  geometry(list: Node): ListGeometry;
  /** Where `list` rests for `child` to show where its keys put it, or null when it shows in full. */
  restingOffset(list: Node, child: Node): number | null;
  /** Moves a list's content to `offset` at once (`animate` eases it as a key's scroll). */
  setOffset(list: Node, offset: number, animate?: boolean): void;
  /** The scroll a list shows now (mid-animation too). */
  position(list: Node): number;
  /** Where `node` starts on the stage along `o` once the lists around it get where they are going. */
  placeOf(node: Node, o: Orientation): number;
  /** The node's box on the stage, laid out now. */
  rect(node: Node): { x: number; y: number; w: number; h: number };
  // --- input ---
  /** Set by gestures: whether a gesture target holds the finger `id` (its pinch: no other layer's). */
  holds?(id: number): boolean;
  /**
   * Set by pull to refresh: the press under way was a pull whose finger went back above its start. It
   * scrolls the page from there: its axis is vertical, with no slop (./drag-scroll, ./overscroll).
   */
  handedBack?: boolean;
  /** Set by drag scrolling: a finger's press on a scroll bar drags the list under it, not the bar (./scroll). */
  fingerDrags?: boolean;
  /**
   * Sends a pointer event to the layers in order (`only` those it allows; else those `hooks.input` allows),
   * until one takes it: `extra` is an `up`'s `canceled`, a `wheel`'s event.
   */
  dispatch<K extends "down" | "move" | "up" | "wheel" | "menu">(kind: K, p: StagePoint, extra?: unknown, only?: (layer: PointerLayer) => boolean): boolean;
  addLayer(layer: PointerLayer): () => void;
  /** A key layer: runs before the focus engine on each real key. True keeps the key from the focus engine. */
  addKeyLayer(fn: (e: DomKey) => boolean | void): () => void;
  /** The deepest enabled focusable at a stage point (overlays first). */
  pressableAt(x: number, y: number): Node | null;
  /** The deepest enabled focusable at a stage point under `node` (an overlay), inert or not. */
  hitIn(node: Node, x: number, y: number): Node | null;
  /** A pointer event at `p` as a handler of `node` gets it. */
  eventAt(node: Node, p: StagePoint, clicks: number): HostPointerEvent;
  /** A stage point in `node`'s own coordinates. */
  local(node: Node, x: number, y: number): { x: number; y: number };
  cursor: {
    /** Hover's cursor ("" for the page's own), unless one is held. */
    set(cursor: string): void;
    /** Holds `cursor` over hover's (a bar under the mouse, a drag), until called with none. */
    hold(cursor?: string): void;
    clear(): void;
    /** The cursor over a point no pressable covers (drag-scroll's `grab`). */
    area?: (x: number, y: number) => string;
  };
  /** Whether the platform asks for less motion. */
  reduced: Accessor<boolean>;
  /** How many animations run now (tweens of the renderer's animator and the adapter's own): what tests count. */
  animations(): number;
  /** How many nodes hold a width, height or color tween of the adapter (none once they end): what tests count. */
  tweened(): number;
  /** Calls `callback` each frame with the time, until the returned function is called. */
  frames(callback: (time: number) => void): () => void;
  /** Hooks the extensions fill: the core calls each, when set. */
  hooks: {
    /** Set by arrows: a key the focused `node`'s own handler left, before OK presses it or its lists move. True ends it (./arrows). */
    key?(event: HostKeyEvent, node: Node): boolean;
    /** A list moved (a key's scroll, a reveal, the pointer) or was laid out. */
    scrolled?(list?: Node): void;
    /** A list's content took a new size. */
    laidOut?(list: Node): void;
    /** The focus moved to `node`; `byPointer` when a click or a tap gave it; `instant` when given at once. */
    focused?(node: Node | null, byPointer: boolean, instant?: boolean): void;
    /** The pointer's `usePointer` started, with its options. */
    pointer?(options: PointerOptions): void;
    /** A pointer event is about to go to the layers: what it returns says which hear it (./touch: one finger at a time). */
    input?(kind: string, p: StagePoint): ((layer: PointerLayer) => boolean) | void;
    /**
     * A focus change is about to ease a list's content (`content`) along `axis` from where it draws to
     * `next`; `previous` is its target before the change. An extension may move where it starts (the
     * reveal's `catchUp`). Called again, from the same start, when the change sends the list on further.
     */
    easing?(content: Node, axis: "x" | "y", previous: number, next: number): void;
    /**
     * An animated scroll of `list` is about to move its `content` along `axis` to `to`; `step` when a
     * focus change sends it. Returning true takes it over (springScroll runs it on `animator`): the
     * core then runs no tween of its own. Not called when motion is off.
     */
    scroll?(list: Node, content: Node, axis: "x" | "y", to: number, step: boolean, animator: Animator): boolean;
    /**
     * What the click that ends a press at (x, y) presses, in place of `pressableAt` (the overlay
     * extension: only in the layer the press went down on).
     */
    click?(x: number, y: number): Node | null;
    /** Where a list shows (see {@link ListGeometry}), as the core measured it: an extension may change it (springScroll). */
    geometry?(list: Node, g: ListGeometry): ListGeometry;
    /** The stage took another pixel ratio (`liveViewport`): what is drawn for one (an SVG's bitmap) is drawn again. */
    ratio?(): void;
  };
}

export type Reveal = "keys" | "show" | "none";

/**
 * Where a list shows along its axis: its children's `start` (the first child's place) and `length`
 * (where the last ends, with the end padding), `view` (how much of it the keys scroll within) and
 * `max` (the furthest it scrolls). `origin` is where the list's box starts on the stage, `end` where
 * the part that shows ends (its clipping parent's end, else the stage's), `trail` the space it keeps
 * after its last child at its end (its inset from where its view starts: the stage's start, or for a
 * row its clipping ancestor's start).
 */
export interface ListGeometry {
  start: number;
  length: number;
  view: number;
  max: number;
  origin: number;
  end: number;
  trail: number;
  /** The view is cut by the stage or the clipping parent, not the list's own box. */
  cut: boolean;
  /** How far from the list's start what it draws shows: a ring may reach past `view`, its box or its last child, up to here. */
  room: number;
}

const internals = new WeakMap<object, VieStackInternal>();
const KEY = "__viestack";

/** Records the internals of an adapter (the core does, once). */
export function setInternal(adapter: HostAdapter, internal: VieStackInternal): void {
  internals.set(adapter, internal);
  (adapter as unknown as Record<string, unknown>)[KEY] = internal;
}

/** The internals of a viestack adapter, however many extensions copied it; throws for another adapter. */
export function internalOf(adapter: HostAdapter): VieStackInternal {
  const found = internals.get(adapter) ?? ((adapter as unknown as Record<string, unknown>)[KEY] as VieStackInternal | undefined);
  if (!found) throw new Error(`@tv-ui/adapter-viestack: an extension of this package was given the "${adapter.name}" adapter`);
  return found;
}

export const axisOf = (o: Orientation) => (o === "vertical" ? "y" : "x");
export const isVertical = (o: Orientation) => o === "vertical";

/** Loads `src` in the browser to learn its size, or that it fails: the renderer reports neither. */
export function probeImage(src: string, loaded: (img: HTMLImageElement) => void, failed: () => void): void {
  if (typeof globalScope.Image !== "function") return;
  const img = new globalScope.Image();
  img.crossOrigin = "anonymous";
  img.addEventListener("load", () => loaded(img), { once: true });
  img.addEventListener("error", failed, { once: true });
  img.src = src;
}

/** Whether `outer` is `node` or holds it. */
export const contains = (outer: Node, node: Node) => {
  for (let n: Node | null = node; n; n = n.parent) if (n === outer) return true;
  return false;
};

/** Drawn: neither it nor a parent is hidden or transparent. */
export function shown(node: Node): boolean {
  for (let n: Node | null = node; n; n = n.parent) if (n._hidden || n._alpha === 0) return false;
  return true;
}

/**
 * Runs `start` whenever the adapter's pointer starts (`usePointer`, under its owner, so what it
 * returns is cleaned up with it): how an extension adds listeners of its own beside the canvas's.
 */
export function onPointer(internal: VieStackInternal, start: (options: PointerOptions) => (() => void) | void): void {
  const previous = internal.hooks.pointer;
  internal.hooks.pointer = (options) => {
    previous?.(options);
    const stop = start(options);
    if (stop) onCleanup(stop);
  };
}

/**
 * Whether a list whose rows reach `length` along its axis leaves its scrolling to `outer`, the list
 * around it: its own box holds all its rows (a grid in a page, as tall as its rows), and no clip box
 * between the two is shorter than them. A list in such a clip box shows only some of its rows there: it
 * scrolls itself, and `outer` goes where its focused row shows.
 */
export function heldBy(list: Node, outer: Node, vertical: boolean, length: number): boolean {
  if (length > (vertical ? list._h : list._w) + 0.5) return false;
  for (let p = list.parent; p && p !== outer; p = p.parent) if (p._clip && length > (vertical ? p._h : p._w) + 0.5) return false;
  return true;
}
