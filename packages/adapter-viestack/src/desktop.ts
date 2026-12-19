// The desktop extension: what an editor-like app with a mouse and a keyboard asks for and a TV app
// never does. A cursor held over hover's (`useCursor`), the input method's candidates beside the caret,
// and `FocusScope`'s `global`, `ignoreWhileEditing` and `onHoverWithin` (a Tooltip that shows on
// hover), as under adapter-solidtv. Opt-in: `render(app, renderer, { extensions: [focusScope,
// desktop] })`, from `@tv-ui/adapter-viestack/desktop`. It applies `focusScope` when that is not there.
import type { Node } from "@js-stack/renderer";
import { desktopAdapter, toHostKey, type HostAdapterExtension } from "@tv-ui/base";
import { focusScope } from "./focus-scope";
import { internalOf } from "./kit";

export const desktop: HostAdapterExtension = (base) => {
  const k = internalOf(base);
  const { adapter, hover, globalKey } = desktopAdapter(base.FocusScope ? base : focusScope(base), {
    holdCursor: (cursor) => k.cursor.hold(cursor),
    focused: k.focused,
    bounds(node) {
      const r = k.rect(node as Node);
      return { x: r.x, y: r.y, width: r.w, height: r.h };
    },
    toPage(rect) {
      const { width, height, canvas } = k.stage;
      const r = canvas?.getBoundingClientRect?.();
      const sx = (r?.width || width) / width;
      const sy = (r?.height || height) / height;
      return { x: (r?.left ?? 0) + rect.x * sx, y: (r?.top ?? 0) + rect.y * sy, width: rect.width * sx, height: rect.height * sy };
    },
    parent: (node) => (node as Node).parent,
    keys: () => k.addKeyLayer((e) => !k.focused() && globalKey(toHostKey(e))),
  });
  k.addLayer({
    order: 0,
    move(p) {
      // A held button is a drag; a finger does not hover.
      if (!p.buttons && p.type === "mouse") hover(k.pressableAt(p.x, p.y));
    },
    leave: () => hover(null),
  });
  return adapter;
};
