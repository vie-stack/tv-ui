// The truncate extension: text cut by `maxLines` keeps every character that fits before the ellipsis
// (`A Charlie Brown Chri…`), where the renderer alone ends its last line after the last whole word
// and leaves the rest of the line empty (`A Charlie Brown…`). The cut is measured with the renderer's
// font (`measureText`, which caches its layouts) whenever the text, the font, the width or `maxLines`
// changes, never per frame; the renderer then gets lines that each fit, and wraps none of them again.
// A Text with `truncate="word"` keeps the renderer's cut. Opt-in:
// `createRendererWith([truncate], options, target)`, from `@tv-ui/adapter-solidtv/truncate`;
// `startSolidTV` of `@tv-ui/app` turns it on.
import { truncateText } from "@tv-ui/core";
import type { HostAdapterExtension } from "@tv-ui/base";
import { measureText } from "./text";
import { textHooks } from "./text-hooks";

/** Cuts text with `maxLines` after the last character that fits before the ellipsis. */
export const truncate: HostAdapterExtension = (adapter) => {
  textHooks.cut = (props) => {
    const c = props.children;
    if (!props.width || !props.maxLines || props.truncate === "word" || (typeof c !== "string" && typeof c !== "number")) return c;
    const font = { fontFamily: props.fontFamily, fontWeight: props.fontWeight, fontSize: props.fontSize };
    return truncateText(String(c), props.width, props.maxLines, (s) => measureText(s, font));
  };
  return adapter;
};
