// The lineBreaks extension, as under adapter-solidtv: text in a script that writes no spaces between words
// (Chinese, Japanese, Thai) wraps at its `width`, where the renderer alone, which breaks at spaces only, puts
// a sentence on one line and cuts it. The breaks are core's (`@tv-ui/core/line-break`), found when the text,
// the font or the width changes, never per frame; the renderer gets lines that each fit. A text without those
// scripts is left as it was. Opt-in: from `@tv-ui/adapter-viestack/line-breaks`, after `truncate`.
import { lineRules, wrapText } from "@tv-ui/core";
import { breaksIn } from "@tv-ui/core/line-break";
import type { HostAdapterExtension } from "@tv-ui/base";
import { internalOf } from "./kit";
import { measureOf } from "./measure";

/** Wraps Chinese, Japanese and Thai, which have no spaces to wrap at. */
export const lineBreaks: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  const cut = k.cut;
  lineRules.breaks = breaksIn;
  k.cut = (text, props) => {
    if (cut && (!props.width || (props.maxLines && props.truncate !== "word"))) return cut(text, props);
    return props.width && breaksIn(text) ? wrapText(text, props.width, measureOf(k, props)).join("\n") : text;
  };
  return adapter;
};
