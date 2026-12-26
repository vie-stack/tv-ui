// The lineBreaks extension: text in a script that writes no spaces between words (Chinese, Japanese, Thai)
// wraps at its `width`, where the renderer alone breaks at spaces only. The breaks are core's
// (`@tv-ui/core/line-break`), found when the text, the font or the width changes, never per frame; the
// renderer gets lines that each fit. A text without those scripts is left as it was. Its font must hold the
// characters: the default font has none of these scripts. Opt-in: from `@tv-ui/adapter-solidtv/line-breaks`,
// after `truncate`.
import { lineRules, wrapText } from "@tv-ui/core";
import { breaksIn } from "@tv-ui/core/line-break";
import type { HostAdapterExtension } from "@tv-ui/base";
import { measureText } from "./text";
import { textHooks } from "./text-hooks";

/** Wraps Chinese, Japanese and Thai, which have no spaces to wrap at. */
export const lineBreaks: HostAdapterExtension = (adapter) => {
  const cut = textHooks.cut;
  lineRules.breaks = breaksIn;
  textHooks.cut = (props) => {
    const c = props.children;
    if (cut && (!props.width || (props.maxLines && props.truncate !== "word"))) return cut(props);
    if (!props.width || typeof c !== "string" || !breaksIn(c)) return c;
    const font = { fontFamily: props.fontFamily, fontWeight: props.fontWeight, fontSize: props.fontSize };
    return wrapText(c, props.width, (s) => measureText(s, font)).join("\n");
  };
  return adapter;
};
