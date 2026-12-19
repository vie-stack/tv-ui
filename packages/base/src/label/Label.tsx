import { For, Show, createMemo, omit } from "solid-js";
import { ELLIPSIS, headBefore, highlightRuns, maskText, wrapLines, type Color } from "@tv-ui/core";
import { Box, Text, useMeasureText, type BoxProps, type OmitProps } from "../host";
import { useRound } from "../theme";

/** A piece of a drawn line: which part of the label it comes from, and whether it matched the highlight. */
export interface LabelPiece {
  text: string;
  part: "text" | "required" | "secondary";
  highlighted: boolean;
}

export interface LabelProps extends OmitProps<BoxProps, "children" | "direction" | "justify" | "align"> {
  /** The text. */
  children: string;
  /** Text after it in `secondaryColor`: `"(optional)"`, `"(minimum 8 characters)"`. */
  secondary?: string;
  /** Marks a required field: `requiredMark` right after the text, in `requiredColor`. */
  required?: boolean;
  /** Default `"*"`. */
  requiredMark?: string;
  /** Highlights every match of this in the text: what a search matched. */
  highlight?: string;
  /** Only a match at the start counts. */
  highlightPrefix?: boolean;
  /** Matches upper and lower case exactly. */
  caseSensitive?: boolean;
  /** Hides the text behind `maskChar`: a balance, an account number. The secondary text stays. */
  masked?: boolean;
  /** Default `"•"`. */
  maskChar?: string;
  /** Lines' alignment inside `width`. Default `"start"`. */
  align?: "start" | "center" | "end";
  /** Wraps at this width; also the width `align` places lines in. Without it, one line per `\n`. */
  width?: number;
  /** With `width`: at most this many lines, the last one cut short with `…`. */
  maxLines?: number;
  fontFamily?: string;
  /** Default 30. */
  fontSize?: number;
  /** Default `fontSize * 4 / 3`. */
  lineHeight?: number;
  textColor?: Color;
  secondaryColor?: Color;
  requiredColor?: Color;
  /** The color of highlighted text. Default `textColor`. */
  highlightColor?: Color;
  /** A fill behind highlighted text. */
  highlightBackground?: Color;
}

/** `full`'s ranges, in characters: each with its part and whether it is highlighted. */
function classify(main: string, mark: string, secondary: string, runs: { text: string; highlighted: boolean }[]) {
  const ranges: { end: number; part: LabelPiece["part"]; highlighted: boolean }[] = [];
  let at = 0;
  for (const run of runs) ranges.push({ end: (at += run.text.length), part: "text", highlighted: run.highlighted });
  if (!runs.length) at = main.length;
  if (mark) ranges.push({ end: (at += mark.length), part: "required", highlighted: false });
  if (secondary) ranges.push({ end: (at += secondary.length), part: "secondary", highlighted: false });
  return ranges;
}

/**
 * Text for forms, captions and lists: a secondary note, a required mark, search highlights, masking,
 * wrapping at `width` with alignment and a line limit. Not focusable: a control's own `label` is what
 * the announcer reads.
 */
export function Label(props: LabelProps) {
  const round = useRound();
  const measureText = useMeasureText();
  const fontSize = () => props.fontSize ?? 30;
  const lineHeight = () => props.lineHeight ?? Math.round((fontSize() * 4) / 3);
  const measure = (text: string) => measureText(text, { fontFamily: props.fontFamily, fontSize: fontSize() });
  const lines = createMemo(() => {
    const main = props.masked ? maskText(props.children, props.maskChar) : props.children;
    const mark = props.required ? (props.requiredMark ?? "*") : "";
    const secondary = props.secondary ? ` ${props.secondary}` : "";
    const full = main + mark + secondary;
    const runs = props.masked ? [{ text: main, highlighted: false }] : highlightRuns(main, props.highlight, { prefix: props.highlightPrefix, caseSensitive: props.caseSensitive });
    const ranges = classify(main, mark, secondary, runs);
    let wrapped = wrapLines(full, measure, props.width);
    let cut = -1;
    if (props.width && props.maxLines && wrapped.length > props.maxLines) {
      wrapped = wrapped.slice(0, props.maxLines);
      cut = wrapped.length - 1;
    }
    return wrapped.map((line, index) => {
      const pieces: LabelPiece[] = [];
      let from = line.start;
      let end = line.end;
      let ellipsis = "";
      if (index === cut) {
        // The last line takes the rest of its paragraph, cut after every character that fits beside
        // the ellipsis (never inside one), its trailing spaces dropped.
        ellipsis = ELLIPSIS;
        const para = full.indexOf("\n", from);
        end = from + headBefore(full.slice(from, para < 0 ? full.length : para), props.width!, measure).length;
      }
      for (const range of ranges) {
        if (range.end <= from) continue;
        const to = Math.min(range.end, end);
        if (to > from) pieces.push({ text: full.slice(from, to), part: range.part, highlighted: range.highlighted });
        from = to;
        if (from >= end) break;
      }
      if (ellipsis) {
        const last = pieces[pieces.length - 1];
        if (last && !last.highlighted) last.text += ellipsis;
        else pieces.push({ text: ellipsis, part: last?.part ?? "text", highlighted: false });
      }
      return pieces;
    });
  });
  const color = (piece: LabelPiece) =>
    piece.part === "secondary" ? (props.secondaryColor ?? props.textColor) : piece.part === "required" ? (props.requiredColor ?? props.textColor) : piece.highlighted ? (props.highlightColor ?? props.textColor) : props.textColor;
  const justify = () => (props.align === "center" ? "center" : props.align === "end" ? "end" : "start");
  const rest = omit(props, "children", "secondary", "required", "requiredMark", "highlight", "highlightPrefix", "caseSensitive", "masked", "maskChar", "align", "width", "maxLines", "fontFamily", "fontSize", "lineHeight", "textColor", "secondaryColor", "requiredColor", "highlightColor", "highlightBackground");
  const piece = (p: () => LabelPiece) => {
    const text = (
      <Text fontFamily={props.fontFamily} fontSize={fontSize()} lineHeight={lineHeight()} color={color(p())}>
        {p().text}
      </Text>
    );
    return (
      <Show when={p().highlighted && props.highlightBackground} fallback={text}>
        <Box direction="row" color={props.highlightBackground} radius={round(4)}>
          {text}
        </Box>
      </Show>
    );
  };
  return (
    <Box {...rest} direction="column" width={props.width}>
      <For each={lines()} keyed={false}>
        {(line) => (
          <Box direction="row" width={props.width} height={lineHeight()} justify={justify()} align="center">
            <For each={line()} keyed={false}>
              {(p) => piece(p)}
            </For>
          </Box>
        )}
      </For>
    </Box>
  );
}
