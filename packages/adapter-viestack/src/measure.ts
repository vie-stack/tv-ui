// The width of a line of a Text as the renderer wraps it: for the extensions that break its lines themselves
// (./truncate, ./line-breaks).
import { fontFace } from "@tv-ui/base";
import type { internalOf } from "./kit";

/** Measures lines in the font a Text with `props` draws in. */
export function measureOf(k: ReturnType<typeof internalOf>, props: Record<string, any>): (line: string) => number {
  const fontFamily = props.fontFamily ?? k.options.fontFamily ?? "sans-serif";
  // In the face it draws in (the adapter's Text: the loaded face, regular as "normal").
  const weight = fontFace(fontFamily, props.fontWeight);
  const style = { fontFamily, fontWeight: weight === 400 ? "normal" : weight, fontSize: props.fontSize ?? k.options.fontSize ?? 30 };
  // A line's own width, as the renderer wraps by it (a layout's width is rounded up).
  return (s) => (s === "" ? 0 : (k.stage.measureText(s, style).lines[0]?.width ?? 0));
}
