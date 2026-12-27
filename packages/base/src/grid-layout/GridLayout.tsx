import { createContext, createMemo, createSignal, omit, untrack, useContext, type Element } from "solid-js";
import {
  createWayBack,
  gridAreaLabel,
  gridHeight,
  gridNeighbor,
  gridRect,
  gridReadingOrder,
  gridRowCount,
  type Direction,
  type GridArea,
  type GridMetrics,
  type GridRect,
} from "@tv-ui/core";
import {
  Box,
  Focusable,
  useAnnounce,
  useFocus,
  useHost,
  type BoxProps,
  type FocusableProps,
  type HostKeyEvent,
  type HostNode,
  type HostPointerEvent,
  type HostPointerUpEvent,
  type Motion,
  type OmitProps,
} from "../host";

/** What a grid layout hands its editor. */
export interface GridEditTarget {
  /** The committed layout. */
  areas: () => readonly GridArea[];
  metrics: () => GridMetrics;
  /** Whether the layout is being edited now. */
  editing: () => boolean;
  /** Saves an edited layout: `onAreasChange` hears it. */
  commit: (areas: GridArea[]) => void;
  /** The label of area `id`. */
  label: (id: string) => string | undefined;
  announce: (message: string) => void;
}

/** A pickup or a drag in progress. */
export interface GridEditActive {
  id: string;
  mode: "move" | "resize";
}

/** An editor at work on one grid layout: what it shows, and the input it takes from the items. */
export interface GridEditSession {
  /** The layout as the edit would leave it, while one is in progress. */
  preview: () => readonly GridArea[] | null;
  /** The area picked up (remote) or dragged (pointer), and how. */
  active: () => GridEditActive | null;
  /** The dragged area's box while the pointer holds it, in pixels: it follows the pointer. */
  drag: () => { id: string; rect: GridRect } | null;
  keyDown: (id: string, event: HostKeyEvent) => boolean;
  pointerDown: (id: string, event: HostPointerEvent) => boolean;
  pointerMove: (id: string, event: HostPointerEvent) => boolean;
  pointerUp: (id: string, event: HostPointerUpEvent) => void;
  /** Drops what is in progress, leaving the layout as it was. */
  cancel: () => void;
}

/**
 * Makes a grid layout editable: called once by the layout with its {@link GridEditTarget}. Create
 * one with `gridEditor()` from `@tv-ui/base/grid-layout/edit`; a layout that is only shown and
 * navigated does not ship the editing code.
 */
export type GridEditor = (target: GridEditTarget) => GridEditSession;

/** What a grid layout shares with its items. Read it with {@link useGridLayout}. */
export interface GridLayoutContextValue {
  /** The layout shown: an edit's preview while one is in progress, else the committed one. */
  areas: () => readonly GridArea[];
  metrics: () => GridMetrics;
  editing: () => boolean;
  /** The area being moved or resized, and how. */
  active: () => GridEditActive | null;
  /** Where item `id` is drawn, in pixels: its area's place, or where a pointer drags it. */
  rect: (id: string) => GridRect | null;
}

interface Internal extends GridLayoutContextValue {
  area: (id: string) => GridArea | undefined;
  dragging: (id: string) => boolean;
  register: (id: string, node: HostNode) => void;
  neighbor: (id: string, direction: Direction) => boolean;
  session: GridEditSession | null;
  /** The item that takes focus when it mounts. */
  autofocus: string | undefined;
  motion: () => Motion | undefined;
  label: (id: string, area: GridArea) => string | undefined;
  /** Each item's label, for the editor's announcements. */
  labels: Map<string, string | undefined>;
}

const GridLayoutContext = createContext<Internal | null>(null);

/** The nearest grid layout, for items of your own. Throws outside a {@link GridLayout}. */
export function useGridLayout(): GridLayoutContextValue {
  const context = useContext(GridLayoutContext);
  if (!context) throw new Error("useGridLayout: no GridLayout above this component");
  return context;
}

export interface GridLayoutProps extends OmitProps<BoxProps, "height"> {
  /** Where each item sits (controlled), by its `id`. */
  areas?: readonly GridArea[];
  /** The layout to start from (uncontrolled). Read once. */
  defaultAreas?: readonly GridArea[];
  /** Called with the layout an edit leaves. */
  onAreasChange?: (areas: GridArea[]) => void;
  /** Number of columns. Default 12. */
  cols?: number;
  /** Width of the whole grid. */
  width: number;
  /** Height of one row. */
  rowHeight: number;
  /** Space between columns and between rows. Default 0. */
  gap?: number;
  /** The grid is at least this many rows high. */
  minRows?: number;
  /** How items slide to a new place. Default 200 ms; `false` jumps. */
  motion?: Motion | false;
  /** Makes the layout editable: `gridEditor()` from `@tv-ui/base/grid-layout/edit`. Read once. */
  editor?: GridEditor;
  /** With an `editor`: items are moved and resized instead of pressed. */
  editing?: boolean;
  /** Draws where the area being edited will land (under the items). */
  placeholder?: (rect: GridRect) => Element;
  /** The first item, in reading order, takes focus when it mounts. */
  autofocus?: boolean;
}

/**
 * A dashboard of {@link GridItem}s placed on a grid of equal columns and fixed-height rows. The
 * arrows move focus to the item on that side, and leave the grid at its edges. With an `editor`
 * and `editing`, items are picked up with OK and moved, resized and dropped with the remote, or
 * dragged by the pointer. Layout and look come from the props you pass.
 */
export function GridLayout(props: GridLayoutProps) {
  const say = useAnnounce();
  const focus = useFocus();
  const host = useHost();
  const [own, setOwn] = createSignal<readonly GridArea[]>(untrack(() => props.defaultAreas ?? []));
  const committed = () => props.areas ?? own();
  const metrics = createMemo((): GridMetrics => ({ cols: props.cols ?? 12, width: props.width, rowHeight: props.rowHeight, gap: props.gap ?? 0 }));
  const nodes = new Map<string, HostNode>();
  const labels = new Map<string, string | undefined>();
  const editing = () => !!props.editing;
  const editor = untrack(() => props.editor);
  const session = editor
    ? editor({
        areas: committed,
        metrics,
        editing,
        commit: (areas) => {
          setOwn(areas);
          props.onAreasChange?.(areas);
        },
        label: (id) => labels.get(id),
        announce: (message) => say(message, { interrupt: true }),
      })
    : null;
  const shown = () => session?.preview() ?? committed();
  const step = createWayBack<string>((id) => shown().some((a) => a.id === id));
  const context: Internal = {
    areas: shown,
    metrics,
    editing,
    active: () => session?.active() ?? null,
    area: (id) => shown().find((a) => a.id === id),
    rect: (id) => {
      const drag = session?.drag();
      if (drag?.id === id) return drag.rect;
      const area = context.area(id);
      return area ? gridRect(metrics(), area) : null;
    },
    dragging: (id) => session?.drag()?.id === id,
    register: (id, node) => nodes.set(id, node),
    neighbor: (id, direction) => {
      if (host.drawnArrows) return false;
      const next = step(direction, id, () => gridNeighbor(shown(), id, direction));
      const node = next === null ? undefined : nodes.get(next);
      if (!node) return false;
      focus(node);
      return true;
    },
    session,
    motion: () => (props.motion === false ? undefined : (props.motion ?? { duration: 200 })),
    label: (id, area) => {
      const label = labels.get(id);
      return editing() ? gridAreaLabel(label, area) : label;
    },
    labels,
    autofocus: untrack(() => (props.autofocus ? gridReadingOrder(committed())[0]?.id : undefined)),
  };
  const height = () => gridHeight(metrics(), Math.max(props.minRows ?? 0, gridRowCount(shown())));
  const placeholder = () => {
    const active = session?.active();
    if (!active || !props.placeholder) return null;
    const area = context.area(active.id);
    return area ? gridRect(metrics(), area) : null;
  };
  const rest = omit(
    props,
    "areas",
    "defaultAreas",
    "onAreasChange",
    "cols",
    "width",
    "rowHeight",
    "gap",
    "minRows",
    "motion",
    "editor",
    "editing",
    "placeholder",
    "autofocus",
    "children",
  );
  return (
    <GridLayoutContext value={context}>
      <Box {...rest} width={props.width} height={height()}>
        {placeholder() && props.placeholder!(placeholder()!)}
        {props.children}
      </Box>
    </GridLayoutContext>
  );
}

export interface GridItemProps extends OmitProps<FocusableProps, "x" | "y" | "width" | "height"> {
  /** The area of the layout this item fills. */
  id: string;
}

/**
 * One item of a {@link GridLayout}: a focus stop placed and sized by its area. OK presses it;
 * while the layout is being edited, OK picks it up instead. Its `$pressed` state is on while it is
 * picked up or dragged.
 */
export function GridItem(props: GridItemProps) {
  const grid = useContext(GridLayoutContext);
  if (!grid) throw new Error("GridItem: no GridLayout above this component");
  const labels = grid.labels;
  labels.set(untrack(() => props.id), untrack(() => props.label));
  const rect = () => grid.rect(props.id);
  const active = () => grid.active()?.id === props.id;
  const motion = () => (grid.dragging(props.id) ? undefined : grid.motion());
  const transition = () => {
    const m = motion();
    return m ? { ...props.transition, x: m, y: m, width: m, height: m } : props.transition;
  };
  const rest = omit(props, "id", "label", "states", "transition", "onKeyDown", "onPointerDown", "onPointerMove", "onPointerUp", "ref");
  return (
    <Focusable
      {...rest}
      ref={(node: HostNode) => {
        grid.register(untrack(() => props.id), node);
        if (typeof props.ref === "function") (props.ref as (n: HostNode) => void)(node);
      }}
      x={rect()?.x ?? 0}
      y={rect()?.y ?? 0}
      width={rect()?.width ?? 0}
      height={rect()?.height ?? 0}
      hidden={!rect() || props.hidden}
      autofocus={props.autofocus ?? untrack(() => grid.autofocus === props.id)}
      label={(() => {
        labels.set(props.id, props.label);
        const area = grid.area(props.id);
        return area ? grid.label(props.id, area) : props.label;
      })()}
      states={{ ...props.states, $pressed: active() || !!props.states?.$pressed }}
      transition={transition()}
      onKeyDown={(e) => {
        if (props.onKeyDown?.(e) === true) return true;
        if (grid.session?.keyDown(props.id, e)) return true;
        const direction = DIRECTIONS[e.key];
        return direction ? grid.neighbor(props.id, direction) : false;
      }}
      onPointerDown={(e) => {
        if (props.onPointerDown?.(e) === true) return true;
        return grid.session?.pointerDown(props.id, e) ?? false;
      }}
      onPointerMove={(e) => {
        if (props.onPointerMove?.(e) === true) return true;
        return grid.session?.pointerMove(props.id, e) ?? false;
      }}
      onPointerUp={(e) => {
        props.onPointerUp?.(e);
        grid.session?.pointerUp(props.id, e);
      }}
    />
  );
}

const DIRECTIONS: Record<string, Direction> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
