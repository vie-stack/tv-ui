// The hover extension: a mouse (or a TV remote's pointer) that moves over a kit Focusable without
// pressing reaches its `onHover`, and `onHover(null)` when it leaves, as under adapter-solidtv.
// Opt-in: `render(app, renderer, { extensions: [hover] })`, from `@tv-ui/adapter-viestack/hover`.
import type { Node } from "@js-stack/renderer";
import type { FocusableProps, HostAdapterExtension } from "@tv-ui/base";
import { call, internalOf, metas } from "./kit";

export const hover: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  let over: Node | undefined;
  const leave = () => {
    const left = over;
    over = undefined;
    const props = left && (metas.get(left)?.props as FocusableProps | undefined);
    if (props) call(() => props.onHover?.(null));
  };
  k.addLayer({
    order: 0,
    move(p) {
      // A held button is a drag; a finger does not hover.
      if (p.buttons || p.type !== "mouse") return;
      const node = k.pressableAt(p.x, p.y);
      const props = node ? (metas.get(node)?.props as FocusableProps) : undefined;
      const hit = props?.onHover ? node! : undefined;
      if (hit !== over) leave();
      if (!hit) return;
      over = hit;
      call(() => props!.onHover!(k.eventAt(hit, p, 0)));
    },
    leave,
  });
  return adapter;
};
