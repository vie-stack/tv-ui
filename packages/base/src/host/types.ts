import type { Accessor, Component, Element } from "solid-js";
import type { Color, Easing, FontWeight, Orientation, ScrollMargin, SpringScrollSettle, TextTruncate, ThemeTokens } from "@tv-ui/core";

/**
 * Where an adapter names its node type, through declaration merging:
 * `interface HostNodeType { node: ElementNode }` in @tv-ui/adapter-solidtv.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface HostNodeType {}

/**
 * A node an adapter's renderer draws, as `ref` hands it over: an `ElementNode` under
 * @tv-ui/adapter-solidtv, `object` when no adapter names one. Kit code treats it as opaque
 * and passes it back to the adapter.
 */
export type HostNode = HostNodeType extends { node: infer N } ? N : object;

/** A `ref`: a variable to assign the node to, or a function to call with it. */
export type HostRef = HostNode | ((node: HostNode) => void);

/**
 * `Omit` that keeps every other prop. TypeScript's `Omit` collapses a type with a string index
 * signature (which an adapter's merged props may bring) into the index signature alone.
 */
export type OmitProps<T, K extends PropertyKey> = { [P in keyof T as Exclude<P, K>]: T[P] };

/**
 * The states a component's style can react to. `$focus` is set by the adapter's focus engine;
 * `$hover` by its pointer, on the focusable under the mouse while it does not hold the focus;
 * `$active` by its pointer, on the enabled focusable a finger's (or a pen's) press is on, never the
 * mouse's, as CSS's `:active`: a moment after the finger comes down (core's `PRESS_DELAY`) until the
 * press ends, is cancelled or turns into a drag or a swipe, its look then easing out (`PRESS_FADE`). `$pressed` is a component's own on state (a Switch that is on), set through `states`.
 */
export type StateName = "$focus" | "$hover" | "$active" | "$pressed" | "$disabled";

/** Space inside a box: all sides, `[vertical, horizontal]`, or `[top, right, bottom, left]`. */
export type Padding = number | readonly [vertical: number, horizontal: number] | readonly [top: number, right: number, bottom: number, left: number];

/**
 * A border. Without `offset` it is drawn inside the box's edge. With `offset` it is an outer ring:
 * drawn outside the box, `offset` pixels away from its edge, its corners following the box's
 * `radius` (plus the offset). An outer ring takes no space: it changes neither the box's size nor
 * the place of anything around it, and a clipping parent cuts it off like any child.
 */
export interface Border {
  width: number;
  color: Color;
  /**
   * Draws the border outside the box, this many pixels from its edge. 0 touches it, but both edges are
   * smoothed, so a line of what is behind can show between them; below 0 the border lies that far over the box.
   */
  offset?: number;
}

/**
 * What every adapter can draw and lay out. Kept to what all of them share: one-line flex
 * (no wrap, no percentages), translate plus uniform scale, rectangular clips.
 */
export interface BoxStyle {
  /** Position in the parent, in stage pixels (1920x1080 by default). Ignored inside a flex parent on its main axis. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** Lays the children out in one line along this axis. Without it, children sit at their own `x`/`y`. Read once. */
  direction?: "row" | "column";
  /** Space between children in a line. */
  gap?: number;
  padding?: Padding;
  /** Placement of the children along the line. */
  justify?: "start" | "center" | "end" | "space-between";
  /** Placement of the children across the line. */
  align?: "start" | "center" | "end";
  /** Share of the parent line's free space this box takes; 0 keeps its own size. */
  grow?: number;
  /** Fill. */
  color?: Color;
  /** Corner radius, in pixels. */
  radius?: number;
  border?: Border;
  /** Opacity, 0 to 1. */
  alpha?: number;
  /** Uniform scale about the center. */
  scale?: number;
  /** Rotation about the center, in radians, clockwise. */
  rotation?: number;
  /** Cuts children off at the box's bounds. */
  clip?: boolean;
  hidden?: boolean;
}

/** The properties a transition can animate. */
export type TransitionProp = "x" | "y" | "width" | "height" | "scale" | "alpha" | "color" | "rotation";

export interface Motion {
  /** In milliseconds. */
  duration: number;
  /** Default: the adapter's own, usually `"ease-out"`. */
  easing?: Easing;
}

/** Look for every state at once: the base values plus one override per state. */
export type BoxStyleSheet = BoxStyle & { [S in StateName]?: BoxStyle };

/** A box's place in its parent and its size, in stage pixels, as the adapter laid it out. */
export interface HostLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Props an adapter adds to every box through declaration merging. Empty here; for example
 * @tv-ui/adapter-solidtv merges in @solidtv/solid's own node props. They are not portable.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface BoxPropsExtra {}

/** A rectangle: layout, fill, border, opacity, scale, state styles and transitions. */
export interface BoxProps extends BoxStyle, BoxPropsExtra {
  /**
   * With `color`: the box is a gradient from `color` (at its top, or its left with `gradient:
   * "horizontal"`) to this color (at its bottom or right), drawn by the renderer on the box's own
   * quad: one node, no bands, nothing more per frame. A fade into a background starts from that
   * background at alpha 0 (`withAlpha(background, 0)`), never `"#00000000"`, so the colors between
   * stay the background's. A prop of the box, not of its style sheet; it follows its value.
   */
  colorEnd?: Color;
  /** Which way `color` goes to `colorEnd`: `"vertical"` (top to bottom, the default) or `"horizontal"`. Read once. */
  gradient?: "vertical" | "horizontal";
  /** Base look plus `$focus`, `$hover`, `$active`, `$pressed` and `$disabled` overrides. Props set directly win over it. */
  style?: BoxStyleSheet;
  /** States set from outside; `$focus` is the focus engine's. */
  states?: { $pressed?: boolean; $disabled?: boolean };
  transition?: { [P in TransitionProp]?: Motion };
  /**
   * The box carries its children along a little on every frame (a line of text that runs): they are
   * drawn where they are, to a fraction of a pixel, so a slow move takes even steps. An adapter whose
   * text otherwise goes on whole pixels needs it (adapter-viestack: a translate layer, at most 63 at
   * once, so set it only while the box moves); text in it is on whole pixels again once it holds still.
   * Read once.
   */
  smooth?: boolean;
  /** Receives the adapter's {@link HostNode}. */
  ref?: HostRef;
  /**
   * Called with the box's place and size once the adapter has laid it out, and again when they
   * change: how a component learns the width a `grow` box got.
   */
  onLayout?: (layout: HostLayout) => void;
  children?: Element;
}

/** Props an adapter adds to every text through declaration merging. */
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface TextPropsExtra {}

/** One run of text. */
export interface TextProps extends TextPropsExtra {
  x?: number;
  y?: number;
  /** Wraps at this width. */
  width?: number;
  /** With `width`: at most this many lines, the last one cut short with an ellipsis. */
  maxLines?: number;
  /**
   * How text longer than `maxLines` is cut on its last line, with the adapter's `truncate` extension
   * (on in `@tv-ui/app`'s starts): `"char"` (its default) keeps every character that fits before the
   * ellipsis (`A Charlie Brown Chri…`), so no gap is left after it; `"word"` ends the line after its
   * last whole word (`A Charlie Brown…`), the renderer's own cut and the only one without the
   * extension. Lines before the last break between words either way, and a cut never splits a
   * character (an accent, an emoji). The cut is measured with the renderer's font when the text, the
   * font, the width or `maxLines` changes, never per frame.
   */
  truncate?: TextTruncate;
  fontFamily?: string;
  /**
   * The face the text is drawn in, by its weight: 400 (the default) regular, 500 medium, 600
   * semibold, 700 bold. A weight whose face the app did not load draws in the nearest lighter face
   * it did, else regular (`fontFace`); the text is measured, wrapped and cut in the face it draws in.
   */
  fontWeight?: FontWeight;
  fontSize?: number;
  lineHeight?: number;
  color?: Color;
  alpha?: number;
  ref?: HostRef;
  children?: string | number | Element;
}

/** Options of the adapters' opt-in `textSkeleton(theme, options)`: bars in the place of text that is not drawn yet. */
export interface TextSkeletonOptions {
  /** A soft sheen that sweeps over the bars, none under reduced motion. Default `true`; `false` keeps the bars still. */
  shimmer?: boolean;
}

/**
 * A key pressed while a focusable has focus. `key` is the keyboard event's `key`: a printable
 * character (`"a"`, `"é"`, `" "`) or a key name (`"Enter"`, `"Backspace"`, `"Delete"`,
 * `"ArrowLeft"`, `"Home"`, `"Escape"`…). A remote's Back key arrives as `"Back"`, whatever the
 * platform calls it; a key an input method is composing arrives as `"Process"`.
 */
export interface HostKeyEvent {
  key: string;
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
  meta: boolean;
  /** Sent again because the key is held down. */
  repeat: boolean;
}

/** What pressed: a mouse (or a TV remote's pointer), a finger, or a pen. */
export type HostPointerType = "mouse" | "touch" | "pen";

/**
 * A pointer press, move or release on a focusable, at a point in the focusable's own coordinates
 * (a move or release may lie outside its bounds).
 */
export interface HostPointerEvent {
  x: number;
  y: number;
  /** 1 for a single click or tap, 2 for a double, 3 for a triple; a move and a release carry the press's. */
  clicks: number;
  shift: boolean;
  /** Modifier keys held during the pointer event. */
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
  /** Mouse button that triggered a press or release (0 primary, 1 middle, 2 secondary). */
  button?: number;
  /** Bitmask of mouse buttons currently held (1 primary, 2 secondary, 4 middle). */
  buttons?: number;
  /** Default `"mouse"`: what an adapter that cannot tell reports. */
  pointerType?: HostPointerType;
  /** How many stage pixels one CSS pixel is, to count a finger's slop on the screen (`TOUCH_SLOP`). Default 1. */
  scale?: number;
}

/**
 * Extra details carried by a wheel event over a scroll/wheel target: the pointer position in stage
 * pixels, raw deltas, and modifier keys held (e.g. `ctrl` for pinch/zoom).
 */
export interface HostWheelEvent {
  x: number;
  y: number;
  deltaX: number;
  deltaY: number;
  ctrl: boolean;
  alt: boolean;
  meta: boolean;
  shift: boolean;
}

/**
 * Says whether a DOM event's target is an element of the page's own (an embedded code editor) that
 * the canvas app's listeners leave alone: `externalTarget()` makes one.
 */
export type TargetFilter = (target: EventTarget | null) => boolean;

/** The end of a press. */
export interface HostPointerUpEvent extends HostPointerEvent {
  /** The platform took the press away (a touch became a scroll or a pinch, the window lost focus). */
  canceled?: boolean;
}

/**
 * What a box made a pointer-only target gets ({@link HostAdapter.pointerTarget}): the presses that
 * land on it and on no focusable inside it, by mouse and by touch, and the cursor shown over it. It
 * never takes the focus, a key, a click's `onPress` or the hover look.
 */
export interface HostPointerTarget {
  /**
   * Called when a pointer presses the box where no focusable inside it is (a mouse button goes down,
   * a finger touches it), with the point in the box's own coordinates. Return `true` to take the
   * press: `onPointerMove` and `onPointerUp` then follow it until it ends, even outside the box.
   */
  onPointerDown(event: HostPointerEvent): boolean | void;
  /** Called while a press it took moves. */
  onPointerMove?(event: HostPointerEvent): void;
  /** Called when a press it took ends: the button or the finger goes up, or the platform cancels it. */
  onPointerUp?(event: HostPointerUpEvent): void;
  /** The CSS mouse cursor over the box where no focusable is; read each time the mouse moves over it. */
  readonly cursor?: string;
}

/** One pointer of a gesture: a finger, the mouse or a pen, at a point in the target box's own coordinates. */
export interface HostGesturePointer {
  /** Tells the fingers of one gesture apart: the same for a pointer from its press to its release. */
  id: number;
  x: number;
  y: number;
  pointerType: HostPointerType;
}

/**
 * What a box made a gesture target gets ({@link HostAdapter.gestureTarget}): every pointer that presses
 * it where no focusable inside it is, a second finger included, so it can tell a pinch from a drag,
 * and the wheel over it. It never takes the focus, a key or a click's `onPress`.
 */
export interface HostGestureTarget {
  /**
   * A pointer presses the box (a finger touches it, the mouse's main button goes down) where no
   * focusable inside it is, or another finger comes down anywhere while the target holds a press.
   * Return `true` to take it: its moves and its release then come here, even outside the box.
   */
  onDown(pointer: HostGesturePointer): boolean | void;
  /** A pointer it took moved. */
  onMove?(pointer: HostGesturePointer): void;
  /** A pointer it took lifted; `canceled` when the platform took it away (the window lost focus). */
  onUp?(pointer: HostGesturePointer, canceled: boolean): void;
  /**
   * The wheel or a trackpad turned over the box, with the point in its coordinates: a trackpad's
   * pinch comes with `ctrl`. Return `true` to take it: no list scrolls and the page does not zoom.
   */
  onWheel?(event: HostWheelEvent): boolean | void;
  /** The CSS mouse cursor over the box where no focusable is; read each time the mouse moves over it. */
  readonly cursor?: string;
}

/**
 * What a box made a pull target gets ({@link HostAdapter.pullTarget}): a drag that pulls the page down
 * from its top. A press that lands anywhere in the box (on a card, a button, between them) and moves
 * down, mostly up and down, while every vertical list under it inside the box is at its start, is
 * offered to it; once taken it presses nothing, no list scrolls with it and no overscroll pulls it.
 */
export interface HostPullTarget {
  /**
   * A pull begins: the pointer moved down past the drag's slop (`pointerType` says which pointer). Return
   * `true` to take it: its moves and its release then come here, even outside the box.
   */
  onPullStart(pointerType: HostPointerType): boolean | void;
  /**
   * The pointer is `pull` pixels (the box's own) below where the pull began: a finger's once a frame,
   * to where it was a moment ago, as a drag's list moves; less than 0 above it.
   */
  onPullMove(pull: number): void;
  /** The pull ended: the pointer let go, or the platform took it away (`canceled`). */
  onPullEnd(canceled: boolean): void;
}

/** A box that takes focus and is pressed with Enter or a pointer click. */
export interface FocusableProps extends BoxProps {
  /** Called on Enter while it has focus, and on a pointer click. */
  onPress?: () => void;
  /** Ignores Enter, hover and click, is skipped by list navigation and gets the `$disabled` state. */
  disabled?: boolean;
  /** Spoken when it receives focus. */
  label?: string;
  /** Takes focus when it mounts. */
  autofocus?: boolean;
  /**
   * How far its focus look (an outer ring) reaches out of its box on each side, in stage pixels: a
   * list the keys scroll to it keeps that much room around it, so the whole ring shows. Under a theme
   * base `Focusable` gives a styled one `revealReach(theme)`, its ring and a small margin.
   */
  reach?: number;
  /** Called with `true` when it receives focus and `false` when it loses it. */
  onFocusChange?: (focused: boolean) => void;
  /**
   * Called for every key pressed while it has focus, before the adapter's own handling (Enter
   * calling `onPress`, the arrows moving focus in a list). Return `true` to consume the key: the
   * adapter then does nothing more with it.
   */
  onKeyDown?: (event: HostKeyEvent) => boolean | void;
  /**
   * Called when a pointer presses it (a mouse button goes down, a finger touches it), before
   * `onPress`, with the point pressed. Return `true` to take the press: `onPointerMove` and
   * `onPointerUp` then follow it until it ends, even outside the node, and `onPress` is not called.
   * Otherwise the press is a click that calls `onPress` as before. An adapter that only knows clicks
   * calls it on the click, followed at once by `onPointerUp`.
   */
  onPointerDown?: (event: HostPointerEvent) => boolean | void;
  /**
   * Called while a press it took moves. Return `true` to keep the move for yourself: a touch then
   * does not scroll the page, and hover does not move focus.
   */
  onPointerMove?: (event: HostPointerEvent) => boolean | void;
  /** Called when a press it took ends: the button or the finger goes up, or the platform cancels it. */
  onPointerUp?: (event: HostPointerUpEvent) => void;
  /**
   * Called for a secondary press on it: a right click (a mouse's or a trackpad's), at the point
   * pressed. Return `true` to take it: the platform's own menu is not shown. A touch's long press is
   * not one: it arrives through `onPointerDown`. An adapter without a secondary button never calls it.
   */
  onContextMenu?: (event: HostPointerEvent) => boolean | void;
  /**
   * Called while a pointer hovers it without pressing, with the point (in its own coordinates), and
   * with `null` when the pointer leaves it. An adapter without a hovering pointer never calls it.
   */
  onHover?: (event: HostPointerEvent | null) => void;
  /**
   * The address it leads to, which makes it a link: the adapter's `links` extension opens it in a new
   * tab on a middle click or Ctrl/Cmd+click, in a new window on Shift+click, and shows it in the link
   * chip while the pointer is over it, and an app's `ContextMenu` gets it on a right click. Nothing else reads it; OK and a plain click still call
   * `onPress`. A `Link` sets it; a card that is a link may set it too.
   */
  href?: string;
  /**
   * CSS mouse cursor shown while the pointer hovers this focusable (e.g. `"pointer"`, `"default"`,
   * `"text"`, `"col-resize"`, `"row-resize"`, `"ew-resize"`, `"ns-resize"`, `"grab"`, `"grabbing"`,
   * `"crosshair"`). Default `"pointer"` when unset. Ignored on a TV with no mouse.
   */
  cursor?: string;
}

export type ListScroll = "auto" | "edge" | "always" | "none";

/** A focus group: the arrow keys along `orientation` move focus between its children. */
export interface ListProps extends OmitProps<BoxProps, "direction"> {
  /** `horizontal` moves focus with Left/Right; `vertical` with Up/Down. Read once. Default `horizontal`. */
  orientation?: Orientation;
  /** Index of the child that takes focus when the list does. Default 0. */
  selected?: number;
  /** Past the last child, continue at the first, and the other way round. */
  wrap?: boolean;
  /** When the list scrolls to keep the focused child in view. Default `auto`. */
  scroll?: ListScroll;
  /**
   * The room the list keeps between its focused child and the ends of the part of it that shows,
   * as the remote's keys move the focus: a number for both ends, or `start` (the top of a vertical
   * list, the left of a horizontal one) and `end` apart. Moving down, the list scrolls as little as
   * it takes for the focused row to end `end` pixels before the view's end (a peek of the next row);
   * moving up, to start `start` pixels after the view's start (clear of a header over the page). On
   * top of `scroll`: with `auto` or `always` the focused child rests `start` from the view's start.
   * Focus that lands without a key (Back, `useFocus`, an arrow after the pointer scrolled) keeps the
   * room too; the wheel, a drag and a scroll bar scroll as they always do, and a click moves the list
   * only when it cuts the clicked child. A child longer than the room between the margins is held by
   * its focused node. With `align: "center"` each key puts the focused row (a rail, or a grid's row:
   * the innermost child of a list along the same axis) at the middle of the view instead, so Left and
   * Right in a row never move the page; it never scrolls before the list's start, nor further than the
   * margins would rest its last child, which keeps the room `end` asks for. A grid in it whose rows
   * all fit its own box does not scroll itself. Ignored with `fixedFocus`, whose place is the margin. Needs the adapter's
   * `scrollMargin` extension (`@tv-ui/adapter-<name>/scroll-margin`); without it the list scrolls as
   * `scroll` says. Default none.
   */
  scrollMargin?: number | ScrollMargin;
  /**
   * How the list scrolls as the remote's keys move the focus, when the app turns on the adapter's
   * `springScroll` extension (`@tv-ui/adapter-<name>/spring-scroll`): `true` with the app's settle
   * time, a number (ms a step takes to come to rest) or `"soft"`/`"firm"` for this list's own, `false`
   * for the default ease. A spring keeps its speed when a held key sends it on, so the list glides
   * instead of stopping and jumping per key on a slow TV. Without the extension it is ignored.
   * Default: on when the extension's `all` is on (its default), else off.
   */
  springScroll?: boolean | SpringScrollSettle;
  /**
   * Whether the pointer may pull the list past its start or end (a finger's or a mouse's drag, a
   * trackpad), showing empty room there and springing back when let go, as a rubber band does, when the
   * app turns on the adapter's `overscroll` extension (`@tv-ui/adapter-<name>/overscroll`): `false`
   * keeps this list at its ends, `true` lets it bounce when the extension's `all` is off. The remote's
   * keys never take a list past an end. Without the extension it is ignored. Default: on when the
   * extension's `all` is on (its default), else off.
   */
  overscroll?: boolean;
  /**
   * Keeps the focus at one place on screen while the list scrolls under it: `true` at the list's
   * first place, a number at the place of the child with that index when the list rests at its start
   * (`1`: the second place). The arrows then move the row, not the focus, except near the start and
   * the end, where the list cannot scroll further and the focus moves on along it (with
   * `scrollPastEnd`, only near the start). Focus that enters
   * the list, or comes back on Back, is brought to that place the same way. Over `scroll`. Read once.
   * Default off: the list scrolls as `scroll` says.
   */
  fixedFocus?: boolean | number;
  /**
   * With `fixedFocus`: the list scrolls past its end, so the focus keeps its place up to the last
   * child. Each arrow moves the row by one child to the very end (the last children come to the
   * fixed place too, with empty space after them), and the focus or its mask never moves along the
   * row; focus that enters the list or comes back on Back lands at the place the same way. The
   * wheel, a drag and a scroll bar reach as far as the keys: until the last child sits at the fixed
   * place, and the bar measures that length. A list that fits on screen scrolls too. Needs the
   * adapter's `scrollPastEnd` extension (`@tv-ui/adapter-<name>/scroll-past-end`, which applies
   * `fixedFocus`); without it the prop is ignored. Read once. Default off: the list stops at its end
   * and the focus moves on along it there.
   */
  scrollPastEnd?: boolean;
  /**
   * With `fixedFocus`: called with where the focused node will show once the list's scroll gets
   * where it is going, in the list's own box as it rests (before any scroll), each time that changes,
   * and with `null` when the focus leaves the list. It is the focused node's own box, wherever it is
   * in the list's child: a card in a grid's row (Left and Right move the place, Up and Down scroll the
   * rows under it), the thumbnail of a row that has its text beside it. It runs outside any reactive owner, so it can set
   * signals. A focus mask (`@tv-ui/base/list/focus-mask`)
   * follows it: it holds still while the place does.
   */
  onFocusPlace?: (place: FocusPlace | null) => void;
  autofocus?: boolean;
  /** Called with the index of the child that gets focus. */
  onSelectedChange?: (index: number) => void;
}

/** Where a list with `fixedFocus` shows its focused child: see {@link ListProps.onFocusPlace}. */
export interface FocusPlace extends HostLayout {
  /** The move shows at once (focus given back on Back, `focus(node, { instant: true })`): nothing should animate to it. */
  instant: boolean;
}

/** A list that renders only the items near the selection. */
export interface VirtualListProps<T> extends OmitProps<ListProps, "children" | "fixedFocus" | "scrollPastEnd" | "onFocusPlace" | "scrollMargin"> {
  /**
   * The room the list keeps between its focused item and the ends of the part of it that shows, as a
   * List's `scrollMargin`: a number for both ends, `{ start, end }`, or `align: "center"`. Every item
   * rests where the same List would rest it, the first and the last too. The list then keeps one empty
   * box per item, as long as the item, and makes the items that show, `bufferSize` more on each side,
   * and the focused one with its neighbours; its scroll range, `listState` and `restoreList` cover every
   * item, and focus given to an item that is not made makes it. Until an item was made once, its box is
   * as long as the first item made. `scrollIndex` is not used. Needs the adapter's `virtualScrollMargin`
   * extension (`@tv-ui/adapter-<name>/virtual-scroll-margin`); without it the prop is ignored. Whether
   * it is set is read once. Default none: the list scrolls as `scroll` and `scrollIndex` say.
   */
  scrollMargin?: number | ScrollMargin;
  each: readonly T[] | undefined | null | false;
  /** How many items are on screen at once. */
  displaySize: number;
  /**
   * How many extra items are kept mounted on each side. With `scrollMargin`, a page's first frame makes `displaySize` plus this
   * many rows, at least 12: more make the page open later, and leave a key held from the start fewer rows to make.
   */
  bufferSize?: number;
  /**
   * With `scrollMargin`: whether what `children` made for an item that left the window is given the next
   * item that comes into it, instead of being made anew, which keeps a held key smooth on a slow TV:
   * `item()` and `index()` change, so read them where they are drawn, and reset any state of its own when
   * `item()` changes. Default: yes, unless `children` reads one of them once, as it is made. `true` says
   * such a read is fine to keep; `false` makes every item anew. Read once.
   */
  reuse?: boolean;
  /** With `scroll="auto"`: the slot the selection stays in while the list scrolls. */
  scrollIndex?: number;
  /** Called when the selection comes within `onEndReachedThreshold` items of the end. */
  onEndReached?: () => void;
  onEndReachedThreshold?: number;
  children: (item: Accessor<T>, index: Accessor<number>) => Element;
}

/** How {@link HostAdapter.focus} moves the focus. */
export interface FocusOptions {
  /**
   * Shows the focus where it lands at once: every list around the node rests where its keys would put
   * it before the next frame is drawn, and neither the scroll nor the focus look animates. Later moves
   * animate as usual.
   */
  instant?: boolean;
  /**
   * `false` moves no list: the focus lands where its node shows, as a click's does, and every list
   * around it stays where it is (a list with fixed focus reports the node's place without scrolling to
   * its slot). For focus given back to where it was (a closing layer's opener), which the user may
   * have scrolled away from with the wheel or a finger. Default `true`: the lists bring it into view.
   */
  scroll?: boolean;
}

export interface PointerOptions {
  /** `false` turns the pointer off for the whole app; an accessor turns it on and off at runtime. Default `true`. */
  enabled?: boolean | Accessor<boolean>;
  /** The node whose subtree the pointer hit-tests. Default: the app's root node. */
  root?: HostNode;
  /** At most one hover per this many milliseconds while the pointer moves. Default 100. */
  throttle?: number;
  /** Hit-test children drawn outside their parent's bounds as well; only a clipping box cuts a subtree off. Default `false`. */
  respectClipping?: boolean;
  /**
   * Leaves alone the pointer, wheel and key events this says belong to the page's own elements (a code
   * editor over the canvas): `externalTarget()`. Default none.
   */
  ignoreTarget?: TargetFilter;
}

/** The font a run of text is measured in. Unset fields take the adapter's defaults, as `Text` does. */
export interface TextFont {
  fontFamily?: string;
  /** The weight, as `Text`'s `fontWeight`: measured in the face it draws in. Default 400. */
  fontWeight?: FontWeight;
  fontSize?: number;
}

/**
 * A file the platform pasted (an image, a document), where it hands files over. `data` is the
 * platform's own object: a DOM `File` (a `Blob`) under @tv-ui/adapter-solidtv.
 */
export interface HostFile {
  name: string;
  /** Media type, e.g. `"image/png"`; `""` when the platform does not say. */
  type: string;
  /** Size in bytes. */
  size: number;
  data: unknown;
}

/** What a paste carries: its plain text (`""` when there is none) and any files. */
export interface HostPasteData {
  text: string;
  files: readonly HostFile[];
}

/**
 * The platform clipboard, for commands that do not come from the platform's own keys (a menu's
 * Copy and Paste). Either call may be refused (no permission, an insecure page): the kit then keeps
 * a clipboard of its own.
 */
export interface HostClipboard {
  /** Puts `text` on the clipboard. Resolves `false` when the platform refuses. */
  writeText(text: string): Promise<boolean>;
  /** The clipboard's text and files, or `null` when the platform refuses to read it. */
  read(): Promise<HostPasteData | null>;
}

/**
 * A box drawn above the whole app, at stage coordinates (the top-left of the app is 0, 0): a menu,
 * a popover. It is hit-tested before everything else; its size is the area the pointer can reach,
 * so give it the size of its content.
 */
export interface OverlayProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** Drawn inside the box, at its own coordinates. */
  children?: Element;
  /** A pointer pressed anywhere outside the overlay's content (a click or a touch elsewhere). */
  onPressOutside?: () => void;
  /**
   * A node of the app it belongs to (the field that opened a menu), for an overlay made outside the
   * tree, by code. Default: the overlay's own place in the tree.
   */
  anchor?: HostNode;
  /**
   * Stacking among overlays: a higher layer is drawn above (and hit before) a lower one. Overlays on
   * the same layer stack in the order they open. Default 0.
   */
  layer?: number;
  /** The pointer goes through it to what is under it: a tooltip, a notice that is only read. */
  inert?: boolean;
  /**
   * While it is open the wheel, a drag and a swipe scroll no list under it, wherever the pointer is, so what
   * it hangs on (a menu's field) stays where it is. A press outside still reaches `onPressOutside` and what
   * it lands on. Default `false`: outside its box the pointer scrolls the app.
   */
  holdScroll?: boolean;
  /** Called once its content is on the stage and can take focus. */
  onMount?: () => void;
}

/**
 * A box that holds focus for a layer (a dialog, a popover): keys its focused descendants do not
 * consume reach it on their way out, and with `trap` the arrows cannot move focus out of it.
 */
export interface FocusScopeProps extends BoxProps {
  /** The arrow keys never move focus out of it: past its edges they do nothing. */
  trap?: boolean;
  /**
   * Also receives keys when nothing in the app has focus (`activeNode() === null`), as a root
   * keyboard shortcut scope. Skips firing while a text input is active unless `ignoreWhileEditing`
   * is `false`. Needs the adapter's `desktop` extension. Read once. Default `false`.
   */
  global?: boolean;
  /**
   * When `true` (the default for `global` scopes), skips `onKeyDown` while a platform text input or
   * DOM text field is actively being edited (`isEditingText()`), so app shortcuts do not hijack
   * typing. Needs the adapter's `desktop` extension.
   */
  ignoreWhileEditing?: boolean;
  /**
   * Called for a key a focused node inside it did not consume (Back, Escape, an arrow at a list's
   * end), or that it got while focused itself (or when nothing is focused with `global`). Return
   * `true` to consume it.
   */
  onKeyDown?: (event: HostKeyEvent) => boolean | void;
  /** Called with `true` when focus enters it (or a node inside it), `false` when focus leaves it. */
  onFocusWithin?: (focused: boolean) => void;
  /**
   * Called with `true` (and the hovered node) when a hovering pointer enters a focusable inside it,
   * and `false` when the pointer leaves. Needs the adapter's `desktop` extension.
   */
  onHoverWithin?: (hovered: boolean, target?: HostNode) => void;
}

/**
 * How an image fills its box: `fill` stretches it to the box, `contain` shows all of it (letterboxed),
 * `cover` fills the box and crops what overflows.
 */
export type ImageFit = "fill" | "contain" | "cover";

/** An image's own size, in pixels, once it has loaded. */
export interface ImageSize {
  width: number;
  height: number;
}

/**
 * A box that draws an image: a URL (`https:`, a path, a `data:` URL) the platform decodes. Give it a
 * size: an image does not size its box. The box's `color` tints the image (white keeps its colors),
 * so a single-color image, such as an icon, takes any color.
 */
export interface HostImageProps extends BoxProps {
  /** The image's address. `undefined` or `""` draws nothing. */
  src?: string;
  /** Default `"fill"`. */
  fit?: ImageFit;
  /** The source is an SVG, when its address does not end in `.svg` (a `data:` URL). */
  svg?: boolean;
  /** Called when the image has loaded, with its own size; again for each new `src`. */
  onLoad?: (size: ImageSize) => void;
  /** Called when the image cannot load (a bad address, a network error, an undecodable file). */
  onError?: (error: Error) => void;
}

/**
 * Pixels the page itself draws or decodes: a canvas, a bitmap, a video or a loaded image. What a
 * `LiveTexture` shows.
 */
export type LiveTextureSource = HTMLCanvasElement | OffscreenCanvas | ImageBitmap | HTMLVideoElement | HTMLImageElement;

/**
 * A pixel source and when it changed: made with `createLiveSource`, drawn by one or more
 * `LiveTexture` components. It knows nothing of the renderer; the adapter subscribes to it.
 */
export interface LiveSource {
  /** The pixels to draw now; `null` draws nothing and frees the GPU texture. */
  readonly source: LiveTextureSource | null;
  /**
   * Says the pixels changed: every box that shows the source draws them in the next frame. Pass
   * another source to swap it (the next `ImageBitmap`), or `null` to draw nothing. Several calls
   * before a frame make one upload.
   */
  update(source?: LiveTextureSource | null): void;
  /** Calls `listener` after each {@link LiveSource.update}; returns what stops it. For adapters. */
  subscribe(listener: () => void): () => void;
}

/** Props of the adapter's live texture: a box that draws a {@link LiveSource}, its corners following `radius`. */
export interface HostLiveTextureProps extends BoxProps {
  source: LiveSource;
  /** How the pixels fill the box. Default `"fill"`. */
  fit?: ImageFit;
}

/** Why a frosted box draws its own fill instead of the blur: the GPU cannot, is too slow, or the renderer has no way to. */
export type BackdropFallback = "unsupported" | "slow" | "subpixel";

/**
 * Props of the adapter's backdrop: a box drawn as a blurred copy of what is drawn behind it, with
 * `tint` mixed over it, its corners following `radius`. Its `color` is what it draws instead while
 * `enabled` is false or the adapter falls back.
 */
export interface HostBackdropProps extends BoxProps {
  /** The blur, in stage pixels: the Gaussian's standard deviation, as CSS `blur()` takes. */
  blur: number;
  /** Mixed over the blur; its alpha is how much. */
  tint: Color;
  /** Draws the blur (true, the default) or `color`. */
  enabled?: boolean;
  /** Called with whether the blur is drawn: once it is known, and each time it changes. */
  onActive?: (active: boolean, fallback: BackdropFallback | null) => void;
}

/** What the platform's text entry is asked to edit. */
export interface TextInputSession {
  value: string;
  selectionStart: number;
  selectionEnd: number;
  /** Hidden characters (a password): the platform may offer a password keyboard and refuse to copy. */
  masked?: boolean;
  multiline?: boolean;
  readOnly?: boolean;
  /** The keyboard to show. Default `"text"`. */
  inputMode?: "text" | "numeric" | "decimal" | "email" | "tel" | "url" | "search";
  /**
   * Where the caret is now, in the focused component's own pixels. Read by the adapters' opt-in
   * `desktop` extension, which keeps the hidden DOM input there so an input method's candidates open
   * beside the caret.
   */
  rect?: () => HostLayout;
  /**
   * The platform changed the text: an on-screen keyboard, an input method, a paste or a cut.
   * `composing` is true while an input method has not committed its text yet.
   */
  onInput(value: string, selectionStart: number, selectionEnd: number, composing: boolean): void;
  /**
   * The platform is about to paste `text`; `data` adds the files, where the platform hands them over
   * (a DOM paste's `clipboardData.files`). Return `true` to handle it yourself: nothing is inserted.
   */
  onPaste?(text: string, data?: HostPasteData): boolean | void;
  /** The platform's text entry closed by itself: its keyboard was dismissed, or the page lost focus. */
  onClose?(): void;
}

/** An open text entry: kept in step with the field, and closed when editing ends. */
export interface TextInputHandle {
  /** The field changed the text or the selection itself (a key, a click, an undo). */
  update(value: string, selectionStart: number, selectionEnd: number, options?: { masked?: boolean }): void;
  /** Ends the word an input method is building and gives it to the field (`onInput`), flushed: a key of a real keyboard edits next. */
  commit?(): void;
  close(): void;
}

/** How far a scroll container has scrolled along one axis, in stage pixels. */
export interface HostScrollMetrics {
  /** The length of everything the container holds. */
  content: number;
  /** The length of the part that shows: its parent's, from where the container starts in it. */
  viewport: number;
  /** How far the content has moved back from where it started: 0 at the start. */
  offset: number;
}

/**
 * What a scroll bar hears from the pointer, at a point along the bar (in its own coordinates: from
 * its top for a vertical bar, from its left for a horizontal one).
 */
export interface HostScrollBarInput {
  /** The pointer moved onto the bar (`true`) or off it (`false`), without pressing. */
  hover(over: boolean): void;
  /** A press on the bar. Return `true` to take it: `move` and `up` then follow it, even off the bar. */
  down(at: number): boolean;
  /** The press it took moved. */
  move(at: number): void;
  /** The press it took ended. */
  up(): void;
}

/**
 * Scrolling a container (a List) by its position rather than by focus: what a scroll bar reads,
 * moves, and hears from the pointer and the wheel. Lists still scroll by focus on their own.
 */
export interface HostScroll {
  /**
   * Follows `node`, a List's node from its `ref`, along `orientation`: calls `onChange` with its
   * metrics now and whenever they change (each frame it moves). Returns the function that stops.
   */
  watch(node: HostNode, orientation: Orientation, onChange: (metrics: HostScrollMetrics) => void): () => void;
  /**
   * Moves `node`'s content to `offset` along `orientation` on the next frame (the last offset asked
   * for in a frame wins). With `smooth`, it eases there (unless the platform asks for less motion);
   * otherwise it jumps. The caller clamps the offset.
   */
  scrollTo(node: HostNode, orientation: Orientation, offset: number, smooth?: boolean): void;
  /**
   * Hands the wheel and the trackpad, while the pointer is over `node`'s viewport, to `onWheel`: a
   * delta in stage pixels along `orientation` (lines and pages converted), whether it is a wheel's
   * notch to ease towards (`smooth`), and optional wheel details (`event`: stage pointer `(x, y)`,
   * raw deltas, modifier keys). Pass `{ ctrl: true }` in `options` to also receive `Ctrl+wheel`
   * (pinch/zoom) gestures. Return `true` to take it: lists then do not step through it as through
   * arrow keys. The innermost container under the pointer hears a gesture first and keeps it to its
   * end; at its own end, the next gesture goes to the container around it. Returns the function that
   * stops. Works while `usePointer` is on. When a remote key follows, the adapter first brings the
   * focused item back into view in the containers the pointer scrolled.
   */
  wheel(
    node: HostNode,
    orientation: Orientation,
    onWheel: (delta: number, smooth: boolean, event?: HostWheelEvent) => boolean,
    options?: { ctrl?: boolean },
  ): () => void;
  /**
   * Makes `node` a scroll bar for the pointer: hovering it and pressing it reach `input`, and
   * neither moves focus nor presses what is under it. Returns the function that stops. Works while
   * `usePointer` is on.
   */
  bar(node: HostNode, orientation: Orientation, input: HostScrollBarInput): () => void;
  /**
   * Lets the mouse, a finger or a pen drag `node`'s content along `orientation`: a press over its
   * viewport that moves more than a few pixels is a drag (it presses nothing and moves no focus),
   * the content follows it 1:1, and on release it glides on and slows down (or eases to the nearest
   * item's start with `snap`). Each move reaches `onDrag` as the wheel's do: a delta in stage pixels
   * and whether to ease there. Returns the function that stops. Only adapters with drag scrolling
   * have it (under @tv-ui/adapter-solidtv, its `dragScroll` extension); works while `usePointer` is on.
   */
  drag?(node: HostNode, orientation: Orientation, onDrag: (delta: number, smooth: boolean) => boolean, options?: { snap?: boolean }): () => void;
  /**
   * Whether the pointer is in use: `true` once a mouse moves or a wheel turns, `false` again after a
   * remote key. Read in a reactive scope, it follows the input.
   */
  pointerActive(): boolean;
}

/**
 * The part of a node the stage shows along one axis, in the node's own pixels from its start, once the
 * lists scrolling it get where they are going: from `start` to `end`. Neither is cut to the node's
 * size, so `start` is above 0 when the node's start is out of view, `end` below its length when its
 * end is, and `end` at or below 0 (or `start` at or past its length) when none of it shows.
 */
export interface HostView {
  start: number;
  end: number;
}

/** A list's scroll offset and remembered child, saved when leaving a screen and restored on Back. */
export interface HostListState {
  /** How far the list has scrolled from its start along its axis, in stage pixels (at its target). */
  offset: number;
  /** Maximum offset the list can currently scroll to, in stage pixels. */
  max: number;
  /** Index of the child the list remembers for focus entry. */
  selected: number;
}

export interface AnnounceOptions {
  /** Stop what is being spoken first. Default `false`: queue after it. */
  interrupt?: boolean;
}

/**
 * What the platform does with links: opens them in place, in a new tab or in a new window, shares
 * them, and tells which one the pointer is over. The adapter's `links` extension adds it.
 */
export interface HostLinks {
  /**
   * Opens `url` (absolute): `"self"` in place of the app, `"tab"` in a new tab, `"window"` in a new
   * window. Call it from a key or a click: a browser lets a page open a tab only then.
   */
  open(url: string, how: "self" | "tab" | "window"): void;
  /** Whether the platform opens new tabs and windows (a browser on a desktop or a phone; not a TV). */
  readonly windows: boolean;
  /** Whether {@link share} has a share sheet to show now (a phone's browser). */
  canShare(): boolean;
  /** Shows the platform's share sheet for a link. Resolves when it closes. */
  share(link: { url: string; title?: string }): Promise<void>;
  /** The `href` of the link the pointer is over, or `null`. Reactive: what the link chip shows. */
  hovered(): string | null;
}

/**
 * Where a node shows on the page, in the page's (CSS) pixels from the window's top left corner, as
 * {@link HostAdapter.pagePlace} reports it: what a DOM element laid over the canvas (an ad, an embed)
 * is placed at.
 */
export interface HostPagePlace {
  /** The node's whole box: where the element goes and its size. */
  box: HostLayout;
  /**
   * The part of the box that shows, cut by every clipping box around the node and by the stage: the
   * element is clipped to it. Never empty: a node that shows nothing is reported as `null`.
   */
  clip: HostLayout;
}

/** Options of {@link HostAdapter.pagePlace}, read in every frame (getters follow the app's state). */
export interface HostPagePlaceOptions {
  /**
   * Bands of the stage the element stays out of, in stage pixels from each edge: what the canvas draws
   * over the page there (a fixed menu bar at the top) is not covered by the element; the part of the
   * node under it is cut off.
   */
  inset?: { top?: number; right?: number; bottom?: number; left?: number };
}

/** How a stage is drawn in the window, as {@link HostAdapter.setViewport} takes it. What is left out stays as it is. */
export interface ViewportScale {
  /** CSS pixels per stage pixel. */
  ratio?: number;
  /** Device pixels per CSS pixel the canvas draws at. */
  pixelRatio?: number;
}

/**
 * A right click that nothing under it took ({@link FocusableProps.onContextMenu}), as
 * {@link HostAdapter.onRightClick} reports it.
 */
export interface HostRightClick {
  /** The point, in stage pixels. */
  readonly x: number;
  readonly y: number;
  /** The focusable under the point (it does not take the focus), or `null` over anything else. */
  readonly node: HostNode | null;
  /** That focusable's `href`: the link that was right-clicked. */
  readonly href?: string;
  /**
   * Presses again at the same point, for what is there now: call it after closing what covered it (an
   * open menu). Returns whether that was taken.
   */
  retry(): boolean;
}

/**
 * The contract between tv-ui and a TV UI library. An adapter supplies these host components
 * and services; every kit component is built from them and from nothing else.
 */
export interface HostAdapter {
  /** For messages and diagnostics, e.g. `"solidtv"`. */
  readonly name: string;
  Box: Component<BoxProps>;
  Text: Component<TextProps>;
  Focusable: Component<FocusableProps>;
  List: Component<ListProps>;
  VirtualList: <T>(props: VirtualListProps<T>) => Element;
  /**
   * Turns on pointer input (hover shows `$hover` and never moves focus, a click focuses and presses,
   * the wheel steps lists, a focusable's `onPointerDown` takes presses and drags, by mouse and by
   * touch). Called under an owner.
   */
  usePointer(options: PointerOptions): void;
  /** Speaks `message` through the platform's screen reader, when one is on. */
  announce(message: string, options?: AnnounceOptions): void;
  /**
   * Moves focus to `node`, a {@link HostNode} from a `ref`, and brings it into view in the lists
   * around it where the adapter does. With `instant`, the move shows at once: every list around the
   * node is placed where its keys would rest it, and no scroll or focus transition runs (focus given
   * back on Back shows the screen as it was).
   */
  focus(node: HostNode, options?: FocusOptions): void;
  /** The width of `text` in `font`, in stage pixels, as `Text` would draw it on one line. */
  measureText(text: string, font: TextFont): number;
  /**
   * Opens the platform's text entry for a field that starts editing: the on-screen keyboard on a
   * TV or a phone, input-method composition, paste. Call it from the key or click that starts
   * editing (a platform may only show its keyboard then). Returns `null` when there is none: the
   * field then takes its text from `onKeyDown` alone.
   */
  openTextInput(session: TextInputSession): TextInputHandle | null;
  /**
   * Draws its children above the whole app, at stage coordinates: menus and popovers. Optional: the
   * features that need it (an Input's menus) draw nothing without it.
   */
  Overlay?: Component<OverlayProps>;
  /** Where `node` is on the stage, in stage pixels, as last laid out. Optional, with `Overlay`. */
  bounds?(node: HostNode): HostLayout;
  /** The platform clipboard. Optional: without it, menus use the kit's own clipboard. */
  clipboard?: HostClipboard;
  /**
   * Links: opening a URL in place, in a new tab or a new window, the share sheet, the link under the
   * pointer. Optional: without it, a Link navigates inside the app only (or through its provider's
   * `open`), and its menu offers no new tab, window or share.
   */
  links?: HostLinks;
  /**
   * Hears the right clicks (a mouse's or a trackpad's) that no focusable under them took, anywhere on
   * the stage. A listener that returns `true` takes one: the platform's own menu is not shown. Returns
   * the function that stops it. Optional, from the adapter's `rightClick` extension; without it none come.
   */
  onRightClick?(listener: (event: HostRightClick) => boolean | void): () => void;
  /**
   * A box that holds focus for a layer: hears the keys left over inside it and keeps the arrows in.
   * Optional (with `Overlay`): dialogs, sheets and popovers close with Back through it; without it
   * they draw, but Back does not reach them.
   */
  FocusScope?: Component<FocusScopeProps>;
  /**
   * The stage's size, in stage pixels: the area overlays are placed in, so a menu flips and stays on
   * screen and a dialog centers, and the size full-screen blocks default to. Optional; the kit
   * assumes 1920x1080 without it.
   */
  viewport?(): { width: number; height: number };
  /**
   * Gives the stage another size, and with `scale` another scale and pixel ratio, with no page
   * reload: the canvas, its drawing buffer and {@link viewport} follow; textures, nodes and the focus
   * stay. The adapters' opt-in `liveViewport` extension adds it, and `createViewport`
   * (`@tv-ui/app/viewport`) calls it as the window changes. Absent without the extension.
   */
  setViewport?(width: number, height: number, scale?: ViewportScale): void;
  /**
   * The node that has focus now, to give it back when a layer closes; null once the focused node is
   * taken off the stage. Optional: without it, focus is not given back.
   */
  activeNode?(): HostNode | null;
  /**
   * Whether giving `node` focus lands on something that takes it: the node itself, or a focusable
   * inside it. Read at once, without moving focus (an adapter may apply focus later). Optional:
   * without it, the kit assumes it does.
   */
  hasFocusable?(node: HostNode): boolean;
  /**
   * The node above `node` in the kit's tree: the nearest node a host component made (a list's item's
   * parent is the list, whatever the renderer puts between them). `null` at the root, which an overlay's way up reaches as the
   * app's does; a node taken off the stage no longer reaches it. Optional,
   * with {@link childNodes}: without them, an app's focus memory cannot give focus back on Back.
   */
  parentNode?(node: HostNode): HostNode | null;
  /** The nodes under `node` in the kit's tree, in order: a list's items, a box's children. Optional, with {@link parentNode}. */
  childNodes?(node: HostNode): readonly HostNode[];
  /**
   * Whether `node` itself is `hidden` (a page kept behind the one shown). The nodes above it are not
   * read: walk them with {@link parentNode}. Optional, with it: without it, a focus given back
   * (`focusFallback`) takes every node as shown.
   */
  isHidden?(node: HostNode): boolean;
  /**
   * Whether the focus look shows now: `false` while the pointer (a mouse, a finger, a pointer remote)
   * is in use, `true` again at the next key. Reactive. The adapter hides the `$focus` style itself;
   * a component that draws a focus look from its own focus state reads this through
   * `useFocusVisible`. Optional: without it, the focus look always shows (a TV).
   */
  focusVisible?(): boolean;
  /**
   * The finger's press look, added by the adapter's `touch` extension (core's `pressStyle`): under a
   * theme, a {@link Focusable}'s style sheet without an `$active` of its own goes through it, and a
   * picture draws its press shade only when it is there. Without it (a TV, a desktop with no touch
   * screen) nothing shows a press and the app carries none of its code.
   */
  pressLook?(style: BoxStyleSheet, theme: ThemeTokens, alpha?: number): BoxStyleSheet;
  /**
   * Draws an image in a box. Optional: the components that show images (Image, Avatar, Icon) draw
   * their fallback without it.
   */
  Image?: Component<HostImageProps>;
  /**
   * Draws live pixels (a canvas, a bitmap, a video) in a box, uploading them again each time their
   * {@link LiveSource} says they changed, and frees the GPU texture when the last box that shows them
   * unmounts. Optional, from the adapter's `liveTexture` extension: without it, `LiveTexture` draws
   * its fallback.
   */
  LiveTexture?: Component<HostLiveTextureProps>;
  /**
   * Draws a box as a blur of what is drawn behind it (a frosted panel), drawn again only when that
   * changes, and its `color` where the GPU cannot. Optional, from the adapter's `backdrop` extension:
   * without it, `Backdrop` draws its `color`.
   */
  Backdrop?: Component<HostBackdropProps>;
  /**
   * Calls `callback` before every frame the platform draws, with the time in milliseconds, until the
   * returned function is called: the clock of looping animations (a spinner, a shimmer). Optional:
   * without it, the kit steps them on a timer of its own.
   */
  frames?(callback: (time: number) => void): () => void;
  /**
   * Whether the platform asks for less motion (an accessibility setting). Read in a reactive scope,
   * it follows the setting where the adapter can watch it. Optional: without it, motion is on.
   */
  reducedMotion?(): boolean;
  /**
   * Scrolling by position, for scroll bars: reads and moves a container's scroll, and gives the bar
   * the pointer and the wheel. Optional: without it, a ScrollBar draws nothing.
   */
  scroll?: HostScroll;
  /**
   * The part of `node` the stage shows along `orientation`, once the lists scrolling it get where
   * they are going (a remote key's scroll counts at its end), cut by its clipping parents and the
   * stage. Read when asked: what a grid that creates only the rows near the view reads. Optional,
   * with `onScroll`: without them, such a grid creates every row.
   */
  view?(node: HostNode, orientation: Orientation): HostView;
  /**
   * Calls `callback` after a list moves to a new place or is laid out: once for a remote key's
   * scroll (as it starts), and for each frame the pointer scrolls one. Passes the lists that moved
   * or laid out when known. Nothing runs per frame for it otherwise. Returns the function that stops
   * it. Optional, with `view`.
   */
  onScroll?(callback: (lists?: readonly HostNode[]) => void): () => void;
  /**
   * Reads a list's scroll offset, maximum scrollable offset and remembered child index, or `null`
   * when `node` is not a list. Optional, with {@link restoreList}: without them, focus memory
   * restores only the focused item and its ancestor lists, not the scroll of other lists on the screen.
   */
  listState?(node: HostNode): HostListState | null;
  /**
   * Places a list at `state` (`offset` and `selected`) at once, with no scroll animation, and notifies
   * `onScroll` listeners when its offset changed so windowed rails and grids build the items there.
   * Clamps `offset` to the list's current scrollable range and returns `true` when the list was long
   * enough to reach `offset` and `selected`, or `false` when it still awaits layout or more pages.
   * A list whose `selected` prop the app sets keeps the app's index (a grid's rows following one
   * column): only its offset is placed. Optional, with {@link listState}.
   */
  restoreList?(node: HostNode, state: { offset?: number; selected?: number }): boolean;
  /**
   * Moves a focus mask (a node in a list's box, {@link FocusPlace}) to `to`, in its parent: with
   * `motion`, or, while a list around it scrolls it along that axis, with that scroll's own motion, so
   * on the stage the mask moves only by the difference between where it was and where it will show: not
   * at all when that is the same place. A `duration` of 0 puts it there at once. Optional, from the
   * adapter's `fixedFocus` extension; without it the mask slides in its parent with `motion`.
   */
  slideMask?(node: HostNode, to: { x: number; y: number }, motion: Motion): void;
  /**
   * Follows where `node` shows on the page, for a DOM element laid over the canvas at its place (an ad,
   * a web embed): calls `callback` with its {@link HostPagePlace} at once and again in every frame it
   * changes (a scroll, its glide and ease, a transition, a resize), and with `null` while it shows
   * nothing: hidden, scrolled off the stage or out of a clipping box, or under an overlay layer above
   * it (a dialog, a menu), cut by `options.inset`. Nothing is called while it stays where it was. Returns the function that
   * stops it. Optional, from the adapter's `pagePlace` extension: without it, nothing can lay a DOM
   * element over a node.
   */
  pagePlace?(node: HostNode, callback: (place: HostPagePlace | null) => void, options?: HostPagePlaceOptions): () => void;
  /**
   * Holds a CSS mouse cursor on the app's canvas over whatever hover asks for (e.g. `"col-resize"`,
   * `"ew-resize"`, `"grabbing"` during a drag), or releases it back to hover when called with
   * `undefined`. Optional, from the adapter's `desktop` extension.
   */
  setCursor?(cursor?: string): void;
  /**
   * Makes `node`, a box, a pointer-only target: a press on it that lands on no focusable inside it
   * goes to `target` (a dialog's title region that drags the dialog), and the mouse shows
   * `target.cursor` over it; a press on a focusable inside it (a button) stays the focusable's. The
   * box takes no focus. Returns the function that ends it. Optional, from the adapter's
   * `pointerTarget` extension; without it the box takes no press.
   */
  pointerTarget?(node: HostNode, target: HostPointerTarget): () => void;
  /**
   * Makes `node`, a box, a gesture target: the fingers, the mouse and the wheel over it that land on
   * no focusable inside it go to `target`, every finger of a pinch on its own, and the mouse shows
   * `target.cursor` over it. While it holds a press, a finger no longer moves the page (no page zoom
   * or scroll). Returns the function that ends it. Optional, from the adapter's `gestures`
   * extension; without it the box takes no press (a picture viewer then answers only its keys).
   */
  gestureTarget?(node: HostNode, target: HostGestureTarget): () => void;
  /**
   * Makes `node`, a box around a page, a pull target: a finger's (or a mouse's) drag down that starts in
   * it while every vertical list under the press inside it is at its start goes to `target` instead of
   * scrolling (pull to refresh). A drag up, sideways (a rail), from a list scrolled down, or one the
   * target refuses scrolls as before. Returns the function that ends it. Optional, from the adapter's
   * `pullToRefresh` extension; without it no pull begins (a remote has no pull: an app refreshes from
   * a key of its own).
   */
  pullTarget?(node: HostNode, target: HostPullTarget): () => void;
  /**
   * Whether a platform text input (or an external DOM text control) is currently active for text
   * editing, so global keyboard shortcuts can avoid hijacking typing. Optional.
   */
  isEditingText?(): boolean;
}

/**
 * An opt-in piece of an adapter (its overlay, its clipboard, right clicks): takes the adapter and
 * returns it with the piece added. Each comes from its own module of the adapter's package, so an
 * app pays only for those it uses. See {@link extendAdapter}.
 */
export type HostAdapterExtension = (adapter: HostAdapter) => HostAdapter;
