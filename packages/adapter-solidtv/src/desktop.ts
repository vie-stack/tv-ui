// The desktop extension: what an editor-like app with a mouse and a keyboard asks for and a TV app
// never does. A cursor held over hover's (`useCursor`), the input method's candidates beside the caret,
// and `FocusScope`'s `global`, `ignoreWhileEditing` and `onHoverWithin` (a Tooltip that shows on
// hover). Opt-in: `createRendererWith([focusScope, desktop], options, target)`, from
// `@tv-ui/adapter-solidtv/desktop`. It applies `focusScope` when that is not there.
import { Config, activeElement, rootNode, type ElementNode } from "@solidtv/solid";
import { desktopAdapter, externalTarget, type HostAdapterExtension } from "@tv-ui/base";
import { holdCursor } from "./cursor";
import { activeNode, focusScope } from "./focus-scope";
import { bounds } from "./overlay";
import { pointerExtension } from "./pointer-extension";
import { hitPath, pressTarget } from "./press";
import { toHostKey } from "./text";
import { globalScope } from "@tv-ui/core";

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;
// The canvas the mouse was last over, else the page's.
let last: unknown;
const canvas = () => (last ?? globalScope.document?.querySelector?.("canvas")) as HTMLCanvasElement | undefined;
const external = externalTarget();

export const desktop: HostAdapterExtension = (base) => {
  const { adapter, hover, globalKey } = desktopAdapter(base.FocusScope ? base : focusScope(base), {
    holdCursor: (cursor) => holdCursor(canvas(), cursor),
    focused: activeNode,
    bounds,
    toPage(rect) {
      const r = ratio();
      const box = canvas()?.getBoundingClientRect?.();
      return { x: (box?.left ?? 0) + rect.x * r, y: (box?.top ?? 0) + rect.y * r, width: rect.width * r, height: rect.height * r };
    },
    parent: (node) => (node as ElementNode).parent,
    // The focus manager hears no key while nothing has the focus. It still routes one from a focused node
    // taken off the stage (through the parents it kept), so the global scopes take a key only while the
    // focus manager holds no node at all: never the same key twice.
    keys() {
      const on = (e: KeyboardEvent) => {
        if (!activeElement() && !external(e.target) && globalKey(toHostKey(e))) e.preventDefault();
      };
      globalScope.document?.addEventListener?.("keydown", on);
      return () => globalScope.document?.removeEventListener?.("keydown", on);
    },
  });
  return pointerExtension((root, options) => {
    const onMove = (e: MouseEvent) => {
      // A held button is a drag.
      if (e.buttons) return;
      if ((e.target as Element | null)?.tagName === "CANVAS") last = e.target;
      const path = options.ignoreTarget?.(e.target) ? [] : hitPath(root ?? rootNode, e.clientX / ratio(), e.clientY / ratio(), options.respectClipping ?? false);
      hover(path.reverse().find((n) => pressTarget(n) && !pressTarget(n)!.props.disabled) ?? null);
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) hover(null);
    };
    window.addEventListener("mousemove", onMove, { capture: true, passive: true });
    window.addEventListener("mouseout", onOut, true);
    return () => {
      window.removeEventListener("mousemove", onMove, true);
      window.removeEventListener("mouseout", onOut, true);
    };
  })(adapter);
};
