// The truncate extension, as under adapter-solidtv: text cut by `maxLines` keeps every character that
// fits before the ellipsis (`A Charlie Brown Chri…`), where the renderer alone ends its last line
// after the last whole word and leaves the rest of the line empty (`A Charlie Brown…`). The cut is
// measured with the renderer's own measure (Canvas2D's `measureText`, cached) whenever the text, the
// font, the width or `maxLines` changes, never per frame; the renderer then gets lines that each fit,
// and wraps none of them again. A Text with `truncate="word"` keeps the renderer's cut. Opt-in:
// `render(app, renderer, { extensions: [truncate] })`, from `@tv-ui/adapter-viestack/truncate`;
// `startVieStack` of `@tv-ui/app` turns it on.
import { truncateText } from "@tv-ui/core";
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf } from "./kit";
import { measureOf } from "./measure";

/** Cuts text with `maxLines` after the last character that fits before the ellipsis. */
export const truncate: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  k.cut = (text, props) =>
    !props.width || !props.maxLines || props.truncate === "word" ? text : truncateText(text, props.width, props.maxLines, measureOf(k, props));
  return adapter;
};
