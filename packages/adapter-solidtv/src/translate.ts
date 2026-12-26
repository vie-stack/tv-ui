import { merge, omit, runWithOwner, untrack } from "solid-js";
import { easingToCss } from "@tv-ui/core";
import { themeSwitch, type Border, type BoxProps, type BoxStyle, type BoxStyleSheet, type HostLayout, type ImageFit, type Motion, type TransitionProp } from "@tv-ui/base";
import type { ElementNode, NodeProps, NodeStyles } from "@solidtv/solid";

const JUSTIFY = { start: "flexStart", center: "center", end: "flexEnd", "space-between": "spaceBetween" } as const;
const ALIGN = { start: "flexStart", center: "center", end: "flexEnd" } as const;

/** The kit names that @solidtv/solid spells differently; every other prop passes through as it is. */
const RENAMED = ["direction", "justify", "align", "grow", "radius", "clip", "border", "style", "transition", "onLayout"] as const;

type Out = Record<string, unknown>;

/**
 * A kit border as the renderer's: `align` 0 draws it inside the node's edge, 1 outside, with `gap`
 * between (an outer ring, which grows the node's quad and leaves its layout alone).
 */
const toBorder = (b: Border | undefined): object | undefined =>
  b && { width: b.width, color: b.color, align: b.offset === undefined ? 0 : 1, gap: b.offset ?? 0 };

/** Writes one kit style key onto `out` in @solidtv/solid's names. */
function assign(out: Out, key: string, value: unknown): void {
  switch (key) {
    case "direction":
      if (value !== undefined) out.display = "flex";
      out.flexDirection = value;
      break;
    case "justify":
      out.justifyContent = value === undefined ? undefined : JUSTIFY[value as keyof typeof JUSTIFY];
      break;
    case "align":
      out.alignItems = value === undefined ? undefined : ALIGN[value as keyof typeof ALIGN];
      break;
    case "grow":
      out.flexGrow = value;
      break;
    case "radius":
      out.borderRadius = value;
      break;
    case "clip":
      out.clipping = value;
      break;
    case "border":
      out.border = toBorder(value as Border | undefined);
      break;
    default:
      out[key] = value;
  }
}

/** A kit style sheet (base look plus `$state` overrides) as @solidtv/solid's `style`. */
export function toNodeStyle(sheet: BoxStyleSheet | undefined): NodeStyles | undefined {
  if (!sheet) return undefined;
  const out: Out = {};
  for (const key of Object.keys(sheet)) {
    const value = (sheet as Record<string, unknown>)[key];
    if (key.startsWith("$")) out[key] = toNodeStyle(value as BoxStyle);
    else assign(out, key, value);
  }
  return out as NodeStyles;
}

type Restyled = ElementNode & { _style?: NodeStyles; _applied?: Out; _stateChanged(): void } & Out;

/**
 * Draws a kit style sheet that replaced the first one on a node already made: @solidtv/solid takes a
 * node's `style` once (a second one is refused with "Style already set"), so a sheet that follows a
 * state of the kit's own (a selected tab's fill) would keep its first look. Each key that changed
 * is written to the node, except a key the box sets as a prop (it wins, as at first); the state
 * blocks (`$focus`) and the base the states fall back to are replaced, and the active states are
 * applied again over it, so a focus look stays and the new base shows once it leaves.
 */
export function restyle(node: ElementNode, props: BoxProps, sheet: BoxStyleSheet | undefined): void {
  const n = node as Restyled;
  const prev = (n._style ?? {}) as Out;
  const next = (n._style = (toNodeStyle(sheet) ?? {}) as NodeStyles) as Out;
  const own: Out = {};
  for (const key in sheet) if ((props as Out)[key] !== undefined) assign(own, key, 1);
  const write = (key: string) => {
    if (!(key in own) && next[key] !== prev[key]) n[key] = next[key];
  };
  for (const key in next) write(key);
  for (const key in prev) if (!(key in next)) write(key);
  if (n.states.length) {
    n._applied = {};
    n._stateChanged();
  }
}

/** Kit transitions as @solidtv/solid's: the same keys, the easing as a CSS timing function. */
export function toNodeTransition(transition: { [P in TransitionProp]?: Motion } | undefined): NodeProps["transition"] {
  if (!transition) return undefined;
  const out: Out = {};
  for (const key of Object.keys(transition)) {
    const motion = (transition as Record<string, Motion | undefined>)[key];
    if (!motion) continue;
    const setting = motion.easing === undefined ? { duration: motion.duration } : { duration: motion.duration, easing: easingToCss(motion.easing) };
    // Read at each write: a live theme's switch lands its colors at once.
    if (key === "color") Object.defineProperty(out, key, { enumerable: true, get: () => (themeSwitch.on ? undefined : setting) });
    else out[key] = setting;
  }
  return out as NodeProps["transition"];
}

/**
 * A kit `onLayout` as @solidtv/solid's, which runs after the node's flex layout: reports the
 * node's place and size, only when they changed, with no owner (the layout pass runs under one,
 * where Solid refuses signal writes).
 */
export function toNodeLayout(onLayout: ((layout: HostLayout) => void) | undefined): ((this: ElementNode, node: ElementNode) => void) | undefined {
  if (!onLayout) return undefined;
  let last = "";
  const out = function (node: ElementNode) {
    const layout = { x: node.x ?? 0, y: node.y ?? 0, width: node.width ?? 0, height: node.height ?? 0 };
    const key = `${layout.x},${layout.y},${layout.width},${layout.height}`;
    if (key === last) return;
    last = key;
    runWithOwner(null, () => onLayout(layout));
  };
  kitLayouts.add(out);
  return out;
}

/**
 * The `onLayout`s translated from the kit's. @solidtv/solid lays a child out before its flex parent
 * places it, so a list calls its children's again once it has laid them out (`placeChildren`): each
 * reports only when its place or size changed.
 */
export const kitLayouts = new WeakSet<Function>();

/** Calls the kit `onLayout` of each child of `node`, after `node` placed them. */
export function placeChildren(node: ElementNode): void {
  for (const c of node.children as unknown as ElementNode[]) {
    const f = c._onLayout;
    if (f && kitLayouts.has(f)) f.call(c, c);
  }
}

/**
 * Kit box props as @solidtv/solid node props, staying reactive: each renamed prop present in
 * `props` becomes a getter for its @solidtv/solid name, and the rest pass through untouched.
 * `drop` names further kit props a host component handles itself; `axis` is the line of a list,
 * which has an orientation instead of a `direction`.
 */
export function toNodeProps(props: BoxProps, drop: readonly string[] = [], axis?: "row" | "column"): NodeProps {
  // Which props are present is read once, as the node is made; their values stay reactive (getters).
  return untrack(() => mapProps(props, drop, axis));
}

function mapProps(props: BoxProps, drop: readonly string[], axis?: "row" | "column"): NodeProps {
  const mapped: Out = {};
  const define = (key: string, get: () => unknown) => Object.defineProperty(mapped, key, { get, enumerable: true, configurable: true });
  const read = (key: string) => (props as Out)[key];
  // A size the kit sets is the box's size: @solidtv/solid's default boundary would shrink a flex box
  // to its children along its line. Without a size, the box still fits its children.
  if (!("flexBoundary" in props)) {
    define("flexBoundary", () => {
      const direction = axis ?? props.direction ?? props.style?.direction;
      if (direction === undefined) return undefined;
      const size = direction === "row" ? (props.width ?? props.style?.width) : (props.height ?? props.style?.height);
      return size === undefined ? undefined : "fixed";
    });
  }
  for (const key of RENAMED) {
    if (!(key in props)) continue;
    if (key === "style") {
      // @solidtv/solid takes a node's style once, and its props effect sets every prop again when one
      // changes: the node gets its first sheet, always the same object, and `restyle` the ones after it.
      const first = toNodeStyle(props.style);
      define("style", () => first);
    } else if (key === "onLayout") {
      // One wrapper per callback, so a re-read of the prop does not hand the node a new function.
      let cached: { fn: BoxProps["onLayout"]; out: ReturnType<typeof toNodeLayout> } | undefined;
      define("onLayout", () => {
        if (!cached || cached.fn !== props.onLayout) cached = { fn: props.onLayout, out: toNodeLayout(props.onLayout) };
        return cached.out;
      });
    } else if (key === "transition") define("transition", () => toNodeTransition(props.transition));
    else if (key === "direction") {
      define("display", () => (props.direction === undefined ? undefined : "flex"));
      define("flexDirection", () => props.direction);
    } else {
      const once: Out = {};
      assign(once, key, undefined);
      const [target] = Object.keys(once);
      define(target!, () => {
        const out: Out = {};
        assign(out, key, read(key));
        return out[target!];
      });
    }
  }
  // A gradient is the renderer's corner colors on the node's one quad: `color` at the start, `colorEnd`
  // at the end (the end falls back to the start, a plain fill). Set at creation after `color`, and on
  // their own after it, so a new color (a theme switched live) never flattens the gradient.
  if ("colorEnd" in props) {
    const h = props.gradient === "horizontal";
    define(h ? "colorLeft" : "colorTop", () => props.color);
    define(h ? "colorRight" : "colorBottom", () => props.colorEnd ?? props.color);
    drop = [...drop, "color", "colorEnd", "gradient"];
  }
  return merge(omit(props, ...RENAMED, ...drop), mapped) as NodeProps;
}

/** `fit` as the renderer's texture options: `contain` and `cover` are resize modes, `fill` is none. */
export function toTextureOptions(fit: ImageFit | undefined): NodeProps["textureOptions"] {
  return fit === "contain" || fit === "cover" ? { resizeMode: { type: fit } } : undefined;
}
