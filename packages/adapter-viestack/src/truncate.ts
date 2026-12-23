// The truncate extension, as under adapter-solidtv: text cut by `maxLines` keeps every character that
// fits before the ellipsis (`A Charlie Brown Chri…`), where the renderer alone ends its last line
// after the last whole word and leaves the rest of the line empty (`A Charlie Brown…`). The cut is
// measured with the renderer's own measure (Canvas2D's `measureText`, cached) whenever the text, the
// font, the width or `maxLines` changes, never per frame; the renderer then gets lines that each fit,
// and wraps none of them again. A Text with `truncate="word"` keeps the renderer's cut. Opt-in:
// `render(app, renderer, { extensions: [truncate] })`, from `@tv-ui/adapter-viestack/truncate`;
// `startVieStack` of `@tv-ui/app` turns it on.
import { truncateText } from "@tv-ui/core";
import { fontFace, type HostAdapterExtension } from "@tv-ui/base";
import { internalOf } from "./kit";

/** Cuts text with `maxLines` after the last character that fits before the ellipsis. */
export const truncate: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const family = k.options.fontFamily ?? "sans-serif";
  const size = k.options.fontSize ?? 30;
  k.cut = (text, props) => {
    if (!props.width || !props.maxLines || props.truncate === "word") return text;
    const fontFamily = props.fontFamily ?? family;
    // Cut in the face it draws in (the adapter's Text: the loaded face, regular as "normal").
    const weight = fontFace(fontFamily, props.fontWeight);
    const style = { fontFamily, fontWeight: weight === 400 ? "normal" : weight, fontSize: props.fontSize ?? size };
    // A line's own width, as the renderer wraps by it (a layout's width is rounded up).
    const measure = (s: string) => (s === "" ? 0 : (k.stage.measureText(s, style).lines[0]?.width ?? 0));
    return truncateText(text, props.width, props.maxLines, measure);
  };
  return adapter;
};
