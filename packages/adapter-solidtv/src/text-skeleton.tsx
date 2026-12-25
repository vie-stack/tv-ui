/** @jsxImportSource @solidtv/solid */
// The text skeleton extension, as under adapter-viestack: a rounded bar in the place of each line of text
// that is not drawn yet, in the theme's skeleton color, with a soft sheen. @solidtv/renderer draws a text
// as soon as its font is there and nothing before, so here the bars show while a font loads: an app that
// renders before its fonts are in, or a face loaded later. A text whose font is ready is the adapter's
// plain `<text>`, with nothing around it. Opt-in: `createRendererWith([textSkeleton(theme)], options,
// target)`, from `@tv-ui/adapter-solidtv/text-skeleton`.
import { For, Show, createMemo, createSignal, omit, runWithOwner, untrack, type Accessor, type Element } from "solid-js";
import { Config, getRenderer } from "@solidtv/solid";
import { createLoop, type BoxProps, type HostAdapterExtension, type TextProps, type TextSkeletonOptions } from "@tv-ui/base";
import { mixColor, skeletonColor, textSkeletonRadius, textSkeletonSheen, wrapText, type ThemeTokens } from "@tv-ui/core";
import { prefersReducedMotion } from "./motion";
import { faceOf, measureText } from "./text";

export type { TextSkeletonOptions } from "@tv-ui/base";

// Stage pixels from one sheen to the next, and the milliseconds a sweep takes: @js-stack/renderer's.
const WAVE = 1600;
const PERIOD = 1600;

/** The parts of @solidtv/renderer's font registry this reads: its own members, not typed for others. */
interface Fonts {
  get(name: string): { ready: boolean; font: unknown } | undefined;
  onChange: ((font: { names: string[]; ready: boolean; error: unknown }) => void) | null;
}

interface Watch {
  /** Goes up each time a font of the renderer changes: its description or its atlas arrived, or it failed. */
  changes: Accessor<number>;
  /** Fonts that failed for good: their text never comes, so nothing stands in for it. */
  failed: Set<string>;
}

const watches = new WeakMap<Fonts, Watch>();

function watch(fonts: Fonts): Watch {
  let w = watches.get(fonts);
  if (!w) {
    // Made outside any component: it outlives the text that asked first.
    const [changes, setChanges] = runWithOwner(null, () => createSignal(0))!;
    const failed = new Set<string>();
    const before = fonts.onChange;
    fonts.onChange = (font) => {
      before?.(font);
      for (const name of font.names) {
        if (font.error) failed.add(name);
        else failed.delete(name);
      }
      setChanges((n) => n + 1);
    };
    watches.set(fonts, (w = { changes, failed }));
  }
  return w;
}

const familyOf = (props: TextProps) => faceOf(props.fontFamily, props.fontWeight) ?? (Config.fontSettings.fontFamily as string | undefined) ?? "sans-serif";

/**
 * Bars in the place of text whose font is not there yet, in `theme`'s colors: give it the theme the app's
 * frame gets. A live theme (`liveTheme`) recolors the bars in place.
 */
export const textSkeleton =
  (theme: ThemeTokens, options: TextSkeletonOptions = {}): HostAdapterExtension =>
  (adapter) => {
    const Plain = adapter.Text;
    const Box = adapter.Box;

    function Bars(props: TextProps & { fonts: Watch; registry: Fonts }): Element {
      const box = omit(props, "fonts", "registry", "ref", "children", "width", "color", "maxLines", "truncate", "fontFamily", "fontWeight", "fontSize", "lineHeight");
      const fontSize = () => props.fontSize ?? (Config.fontSettings.fontSize as number | undefined) ?? 30;
      const lineHeight = () => props.lineHeight ?? Math.round(fontSize() * 1.2);
      // The widths of the lines as the text will wrap: exact once the font's description is in, close before.
      const lines = createMemo(() => {
        props.fonts.changes();
        const text = props.children;
        // Until then in the app's own font (a face that loads late is most often a sibling of it), else in one of
        // the browser's as wide as most: a canvas given a font it does not know keeps its own, a narrow serif.
        const name = familyOf(props);
        const known = [name, Config.fontSettings.fontFamily as string].filter((family) => props.registry.get(family)?.font)[0];
        const font = { fontFamily: known ?? `"${name}", sans-serif`, fontSize: fontSize() };
        const measure = (s: string) => measureText(s, font);
        const width = props.width ?? 0;
        const wrapped = wrapText(Array.isArray(text) ? text.join("") : text == null || text === false ? "" : String(text), width, measure);
        return (width && props.maxLines ? wrapped.slice(0, props.maxLines) : wrapped).map((line) => Math.ceil(width ? Math.min(width, measure(line)) : measure(line)));
      });
      const moves = () => options.shimmer !== false && !theme.motion.reduced && !prefersReducedMotion();
      const phase = createLoop(() => ({ period: PERIOD, running: moves() }));
      const at = (x: number) => (moves() ? mixColor(skeletonColor(theme), textSkeletonSheen(theme), 0.5 + 0.5 * Math.cos(2 * Math.PI * (x / WAVE - phase()))) : skeletonColor(theme));
      return (
        <Box {...(box as BoxProps)} width={props.width ?? Math.max(0, ...lines())} height={lines().length * lineHeight()}>
          <For each={lines()} keyed={false}>
            {(width, i) => (
              <Box
                x={0}
                y={i * lineHeight() + Math.round((lineHeight() - fontSize()) / 2)}
                width={width()}
                height={fontSize()}
                radius={Math.min(textSkeletonRadius(theme), fontSize() / 2)}
                color={at(0)}
                colorEnd={at(width())}
                gradient="horizontal"
              />
            )}
          </For>
        </Box>
      ) as unknown as Element;
    }

    function Text(props: TextProps): Element {
      const fonts = (getRenderer() as unknown as { fonts?: Fonts } | undefined)?.fonts;
      const ready = (w: Watch) => {
        w.changes();
        const name = familyOf(props);
        return !!fonts!.get(name)?.ready || w.failed.has(name);
      };
      // No registry (the renderer's DOM mode, a test with no screen): the text is drawn as it comes.
      if (!fonts || untrack(() => fonts.get(familyOf(props))?.ready)) return Plain(props);
      const w = watch(fonts);
      return (
        <Show when={ready(w)} fallback={<Bars {...props} fonts={w} registry={fonts} />}>
          <Plain {...props} />
        </Show>
      ) as unknown as Element;
    }
    return { ...adapter, Text };
  };
